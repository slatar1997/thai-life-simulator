import { z } from 'zod';
import { computeCanonicalChecksum, verifyEnvelopeIntegrity } from './checksum.ts';
import { CURRENT_SAVE_SCHEMA_VERSION, SaveEnvelope } from './db.ts';
import { SaveMigratorRegistry } from './migrations.ts';

export const MAX_IMPORT_JSON_BYTES = 15 * 1024 * 1024; // 15 MB guard

export const ExportedSaveBundleSchema = z.object({
  format: z.literal('thai-life-simulator-save'),
  exportVersion: z.literal(1),
  exportedAtISO: z.string().min(1),
  envelope: z.object({
    envelopeVersion: z.literal(1),
    slotId: z.string().min(1),
    lifeId: z.string().min(1),
    savedAtISO: z.string().min(1),
    checkpointReason: z.string().min(1),
    versions: z.object({
      schemaVersion: z.number().int().min(0),
      eventCatalogVersion: z.string().min(1),
      ruleSetVersion: z.string().min(1),
      rngVersion: z.string().min(1),
      aiContractVersion: z.string().min(1),
    }),
    checksum: z.string().min(1),
    state: z.record(z.unknown()),
  }),
});
export type ExportedSaveBundle = z.infer<typeof ExportedSaveBundleSchema>;

export function serializeEnvelopeForExport(envelope: SaveEnvelope): string {
  const bundle: ExportedSaveBundle = {
    format: 'thai-life-simulator-save',
    exportVersion: 1,
    exportedAtISO: new Date().toISOString(),
    envelope: {
      ...envelope,
      state: envelope.state as unknown as Record<string, unknown>,
    },
  };
  return JSON.stringify(bundle, null, 2);
}

export function parseAndValidateImportedJson(
  jsonText: string,
  migrator = new SaveMigratorRegistry(),
): { ok: true; envelope: SaveEnvelope; migratedFromVersion?: number } | { ok: false; errorCode: string } {
  if (jsonText.length > MAX_IMPORT_JSON_BYTES) {
    return { ok: false, errorCode: 'PAYLOAD_TOO_LARGE' };
  }

  let parsedRaw: unknown;
  try {
    parsedRaw = JSON.parse(jsonText);
  } catch {
    return { ok: false, errorCode: 'INVALID_JSON' };
  }

  const bundleCheck = ExportedSaveBundleSchema.safeParse(parsedRaw);
  if (!bundleCheck.success) {
    return { ok: false, errorCode: 'INVALID_EXPORT_BUNDLE_SCHEMA' };
  }

  const rawEnv = bundleCheck.data.envelope;
  const schemaVer = rawEnv.versions.schemaVersion;

  if (schemaVer > CURRENT_SAVE_SCHEMA_VERSION) {
    return { ok: false, errorCode: 'UNSUPPORTED_FUTURE_VERSION' };
  }

  if (schemaVer < CURRENT_SAVE_SCHEMA_VERSION) {
    const mig = migrator.migrateToCurrent(rawEnv as unknown as Record<string, unknown>, schemaVer);
    if (!mig.ok) {
      return { ok: false, errorCode: mig.error };
    }
    const integrity = verifyEnvelopeIntegrity(mig.envelope);
    if (!integrity.ok) {
      return { ok: false, errorCode: integrity.reason };
    }
    return { ok: true, envelope: integrity.envelope, migratedFromVersion: schemaVer };
  }

  const integrity = verifyEnvelopeIntegrity(rawEnv);
  if (!integrity.ok) {
    return { ok: false, errorCode: integrity.reason };
  }

  // Ensure checksum matches state
  if (computeCanonicalChecksum(integrity.envelope.state) !== integrity.envelope.checksum) {
    return { ok: false, errorCode: 'CHECKSUM_MISMATCH' };
  }

  return { ok: true, envelope: integrity.envelope };
}

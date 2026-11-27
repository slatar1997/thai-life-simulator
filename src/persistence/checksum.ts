import { GameState, GameStateSchema } from '../domain/index.ts';
import { cyrb128 } from '../rng/index.ts';
import type { SaveEnvelope } from './db.ts';

export function canonicalStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => (item === undefined ? 'null' : canonicalStringify(item))).join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  const parts: string[] = [];
  for (const key of keys) {
    const val = obj[key];
    if (val === undefined) continue;
    parts.push(`${JSON.stringify(key)}:${canonicalStringify(val)}`);
  }
  return `{${parts.join(',')}}`;
}

export function computeCanonicalChecksum(state: unknown): string {
  const canonical = canonicalStringify(state);
  const [h1, h2, h3, h4] = cyrb128(canonical);
  return [h1, h2, h3, h4].map((n) => n.toString(16).padStart(8, '0')).join('');
}

export function verifyEnvelopeIntegrity(
  envelope: unknown,
): { ok: true; envelope: SaveEnvelope } | { ok: false; reason: string } {
  if (!envelope || typeof envelope !== 'object') {
    return { ok: false, reason: 'INVALID_ENVELOPE_STRUCTURE' };
  }
  const env = envelope as Partial<SaveEnvelope>;
  if (
    typeof env.checksum !== 'string' ||
    !env.versions ||
    typeof env.versions.schemaVersion !== 'number' ||
    !env.state
  ) {
    return { ok: false, reason: 'MISSING_ENVELOPE_FIELDS' };
  }

  const expected = computeCanonicalChecksum(env.state);
  if (expected !== env.checksum) {
    return { ok: false, reason: 'CHECKSUM_MISMATCH' };
  }

  const parsed = GameStateSchema.safeParse(env.state);
  if (!parsed.success) {
    return { ok: false, reason: 'SCHEMA_VALIDATION_FAILED' };
  }

  const state: GameState = parsed.data;
  if (!state.people[state.protagonistId]) {
    return { ok: false, reason: 'MISSING_PROTAGONIST' };
  }

  return { ok: true, envelope: env as SaveEnvelope };
}

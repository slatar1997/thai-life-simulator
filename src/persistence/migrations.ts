import { fromBuddhistEraYear, GameState, GameStateSchema } from '../domain/index.ts';
import { computeCanonicalChecksum } from './checksum.ts';
import { CURRENT_SAVE_SCHEMA_VERSION, DEFAULT_VERSION_BUNDLE, SaveEnvelope } from './db.ts';

export type SaveStepMigrator = (rawEnvelope: Record<string, unknown>) => Record<string, unknown>;

export function migrateV0ToV1(rawEnvelope: Record<string, unknown>): Record<string, unknown> {
  const rawState = (rawEnvelope.state ?? {}) as Record<string, unknown>;
  const rawMeta = (rawState.meta ?? {}) as Record<string, unknown>;
  const rawPeople = (rawState.people ?? {}) as Record<string, Record<string, unknown>>;
  const rawProtagonistId = String(rawState.protagonistId ?? 'p_protagonist_1');
  const rawProt = rawPeople[rawProtagonistId] ?? {};

  const rawYear = Number(rawMeta.calendarYearCE ?? rawMeta.year ?? 2000);
  const calendarYearCE = rawYear >= 2400 ? fromBuddhistEraYear(rawYear) : rawYear;
  const rawBirthYear = Number(rawProt.birthYearCE ?? calendarYearCE);
  const birthYearCE = rawBirthYear >= 2400 ? fromBuddhistEraYear(rawBirthYear) : rawBirthYear;
  const saveId = String(rawMeta.saveId ?? rawEnvelope.lifeId ?? 'migrated_v0_life');

  // Deterministic lifeSeed backfill (Sec 83 L769)
  const lifeSeed =
    typeof rawMeta.lifeSeed === 'string' && rawMeta.lifeSeed.trim().length > 0
      ? rawMeta.lifeSeed
      : `migrated-v0-${saveId}-${birthYearCE}`;

  const existingNotes = Array.isArray(rawMeta.migrationNotes)
    ? (rawMeta.migrationNotes as string[])
    : [];
  const migrationNotes = existingNotes.includes('migrated_from_v0_deterministic_rng_backfill')
    ? existingNotes
    : [...existingNotes, 'migrated_from_v0_deterministic_rng_backfill'];

  const updatedMeta = {
    ...rawMeta,
    schemaVersion: 1,
    saveId,
    lifeSeed,
    mode: rawMeta.mode ?? 'normal',
    creationMethod: rawMeta.creationMethod ?? 'random',
    fantasyEnabled: Boolean(rawMeta.fantasyEnabled ?? false),
    outdoorEnabled: Boolean(rawMeta.outdoorEnabled ?? false),
    isSandboxTagged: Boolean(rawMeta.isSandboxTagged ?? false),
    timeRewindUsed: Boolean(rawMeta.timeRewindUsed ?? false),
    calendarYearCE,
    subMonth: Number(rawMeta.subMonth ?? 1),
    remainingTimePoints: Number(rawMeta.remainingTimePoints ?? 12),
    generationIndex: Number(rawMeta.generationIndex ?? 1),
    turnLock: rawMeta.turnLock ?? null,
    migrationNotes,
  };

  // Migrate events & safely retire deprecated effects while preserving financial rewards/debts (Sec 83 L770)
  const rawEvents = (rawState.events ?? {}) as Record<string, unknown>;
  const rawInstances = (rawEvents.instances ?? {}) as Record<string, Record<string, unknown>>;
  const updatedInstances: Record<string, unknown> = {};
  const rawDynasty = (rawState.dynasty ?? {}) as Record<string, unknown>;
  const lifeLog = Array.isArray(rawDynasty.lifeLog) ? [...(rawDynasty.lifeLog as unknown[])] : [];

  for (const [evId, ev] of Object.entries(rawInstances)) {
    const choices = Array.isArray(ev.choices) ? (ev.choices as Array<Record<string, unknown>>) : [];
    let hasUnmigratableRetiredEffect = false;

    const migratedChoices = choices.map((ch) => {
      const outcomes = Array.isArray(ch.outcomes)
        ? (ch.outcomes as Array<Record<string, unknown>>)
        : [];
      const migratedOutcomes = outcomes.map((out) => {
        const effects = Array.isArray(out.effects)
          ? (out.effects as Array<Record<string, unknown>>)
          : [];
        const migratedEffects = effects.map((eff) => {
          if (eff.op === 'legacy_add_money') {
            return {
              domain: 'finance',
              op: 'grant_cash',
              amount: Number(eff.amount ?? 0),
            };
          }
          if (eff.op === 'retired_unsupported_mechanic') {
            hasUnmigratableRetiredEffect = true;
          }
          return eff;
        });
        return { ...out, effects: migratedEffects };
      });
      return { ...ch, outcomes: migratedOutcomes };
    });

    if (hasUnmigratableRetiredEffect && ev.status !== 'completed') {
      updatedInstances[evId] = {
        ...ev,
        choices: migratedChoices,
        status: 'cancelled',
        cancelReason: 'retired_in_schema_migration_v1',
      };
      lifeLog.push({
        id: `log_mig_${evId}`,
        yearCE: calendarYearCE,
        subMonth: 1,
        age: Number(rawProt.age ?? 0),
        category: 'migration',
        textTH: `ยุติเหตุการณ์เก่า (${String(ev.titleTH ?? evId)}) อย่างปลอดภัยหลังอัปเดตเวอร์ชันเซฟ`,
      });
    } else {
      updatedInstances[evId] = {
        ...ev,
        choices: migratedChoices,
      };
    }
  }

  const migratedState: Record<string, unknown> = {
    ...rawState,
    meta: updatedMeta,
    events: {
      instances: updatedInstances,
      chains: rawEvents.chains ?? {},
      cooldownsByTemplateId: rawEvents.cooldownsByTemplateId ?? {},
      memories: rawEvents.memories ?? [],
      appliedTransactionIds: rawEvents.appliedTransactionIds ?? [],
      rngRecords: rawEvents.rngRecords ?? [],
      rngCursors: rawEvents.rngCursors ?? {},
      aiRecords: rawEvents.aiRecords ?? [],
      annualActivityCounts: rawEvents.annualActivityCounts ?? {},
    },
    dynasty: {
      deceasedAncestorIds: rawDynasty.deceasedAncestorIds ?? [],
      wills: rawDynasty.wills ?? {},
      estates: rawDynasty.estates ?? {},
      unlockedAchievementIds: rawDynasty.unlockedAchievementIds ?? [],
      ribbonIds: rawDynasty.ribbonIds ?? [],
      compendiumIds: rawDynasty.compendiumIds ?? [],
      lifeLog,
    },
  };

  const validatedState: GameState = GameStateSchema.parse(migratedState);
  const checksum = computeCanonicalChecksum(validatedState);

  return {
    envelopeVersion: 1,
    slotId: String(rawEnvelope.slotId ?? saveId),
    lifeId: saveId,
    savedAtISO: String(rawEnvelope.savedAtISO ?? new Date().toISOString()),
    checkpointReason: rawEnvelope.checkpointReason ?? 'manual',
    versions: {
      ...DEFAULT_VERSION_BUNDLE,
      schemaVersion: 1,
    },
    checksum,
    state: validatedState,
  };
}

export class SaveMigratorRegistry {
  private steps = new Map<number, SaveStepMigrator>();

  constructor() {
    this.register(0, migrateV0ToV1);
  }

  public register(fromVersion: number, migrator: SaveStepMigrator): void {
    this.steps.set(fromVersion, migrator);
  }

  public migrateToCurrent(
    rawEnvelope: Record<string, unknown>,
    fromVersion: number,
  ): { ok: true; envelope: SaveEnvelope; migratedFromVersion: number } | { ok: false; error: string } {
    if (fromVersion > CURRENT_SAVE_SCHEMA_VERSION) {
      return { ok: false, error: 'UNSUPPORTED_FUTURE_VERSION' };
    }
    let current = rawEnvelope;
    let v = fromVersion;
    while (v < CURRENT_SAVE_SCHEMA_VERSION) {
      const step = this.steps.get(v);
      if (!step) {
        return { ok: false, error: `MISSING_MIGRATOR_FROM_V${v}` };
      }
      current = step(current);
      v += 1;
    }
    return {
      ok: true,
      envelope: current as unknown as SaveEnvelope,
      migratedFromVersion: fromVersion,
    };
  }
}

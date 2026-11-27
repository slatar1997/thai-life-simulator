import type { IDBPDatabase } from 'idb';
import {
  GameState,
  GameStateSchema,
  MetaAccountProfile,
  toBuddhistEraYear,
} from '../domain/index.ts';
import { formatThaiFullName, isStandardAchievementEligible } from '../engine/core/index.ts';
import { computeCanonicalChecksum, verifyEnvelopeIntegrity } from './checksum.ts';
import {
  AICacheRecord,
  CheckpointReason,
  CURRENT_SAVE_SCHEMA_VERSION,
  DB_NAME,
  DEFAULT_VERSION_BUNDLE,
  openThaiLifeDB,
  SaveEnvelope,
  SaveSlotRecord,
  SaveSlotSummary,
  SaveSnapshotRecord,
  ThaiLifeDBSchema,
} from './db.ts';
import { parseAndValidateImportedJson, serializeEnvelopeForExport } from './exportImport.ts';
import { SaveMigratorRegistry } from './migrations.ts';

export const MAX_PRE_TURN_SNAPSHOTS_PER_SLOT = 20;

export function createDefaultMetaProfile(): MetaAccountProfile {
  return {
    profileKey: 'global',
    schemaVersion: 1,
    unlockedAchievementIds: [],
    sandboxAchievementIds: [],
    completedChallenges: {},
    compendium: {
      discoveredOccupationIds: [],
      discoveredEventTemplateIds: [],
      discoveredCollectibleIds: [],
    },
    hallOfFame: [],
    settings: {
      theme: 'light',
      fontScale: 'md',
      reducedMotion: false,
      minigameAutoResolve: false,
      aiMode: 'offline_only',
    },
    updatedAtISO: new Date().toISOString(),
  };
}

function buildSlotSummary(slotId: string, state: GameState, updatedAtISO: string): SaveSlotSummary {
  const prot = state.people[state.protagonistId];
  return {
    slotId,
    lifeId: state.meta.saveId,
    protagonistFullNameTH: prot ? formatThaiFullName(prot) : 'ไม่ทราบชื่อ',
    age: prot?.age ?? 0,
    calendarYearCE: state.meta.calendarYearCE,
    yearBE: toBuddhistEraYear(state.meta.calendarYearCE),
    provinceId: state.world.currentLocationId,
    cashTHB: state.finance.cashTHB,
    mode: state.meta.mode,
    isSandboxTagged: state.meta.isSandboxTagged,
    hasPendingTurnLock: state.meta.turnLock !== null,
    updatedAtISO,
  };
}

export type LoadSlotResult =
  | {
      status: 'ok' | 'migrated';
      state: GameState;
      envelope: SaveEnvelope;
      migratedFromVersion?: number;
    }
  | {
      status: 'recovered_from_backup';
      state: GameState;
      envelope: SaveEnvelope;
      warningThai: string;
    }
  | {
      status: 'unsupported_future_version';
      errorThai: string;
    }
  | {
      status: 'corrupt_unrecoverable';
      errorThai: string;
    }
  | {
      status: 'not_found';
      errorThai: string;
    };

export class SaveManager {
  private dbPromise: Promise<IDBPDatabase<ThaiLifeDBSchema>> | null = null;
  private readonly dbName: string;
  private readonly migrator = new SaveMigratorRegistry();

  constructor(dbName = DB_NAME) {
    this.dbName = dbName;
  }

  public async getDB(): Promise<IDBPDatabase<ThaiLifeDBSchema>> {
    if (!this.dbPromise) {
      this.dbPromise = openThaiLifeDB(this.dbName);
    }
    return this.dbPromise;
  }

  public async close(): Promise<void> {
    if (this.dbPromise) {
      const db = await this.dbPromise;
      db.close();
      this.dbPromise = null;
    }
  }

  public async saveCheckpoint(
    slotId: string,
    state: GameState,
    options?: {
      reason?: CheckpointReason;
      confirmOverwrite?: boolean;
      createPreTurnSnapshot?: boolean;
      snapshotLabelThai?: string;
    },
  ): Promise<{ ok: true; envelope: SaveEnvelope } | { ok: false; errorCode: string }> {
    const parsed = GameStateSchema.safeParse(state);
    if (!parsed.success) {
      return { ok: false, errorCode: 'INVALID_GAME_STATE' };
    }
    const validState = parsed.data;
    const nowISO = new Date().toISOString();
    const clonedState = structuredClone(validState);
    const envelope: SaveEnvelope = {
      envelopeVersion: 1,
      slotId,
      lifeId: validState.meta.saveId,
      savedAtISO: nowISO,
      checkpointReason: options?.reason ?? 'manual',
      versions: {
        ...DEFAULT_VERSION_BUNDLE,
        schemaVersion: validState.meta.schemaVersion,
      },
      checksum: computeCanonicalChecksum(clonedState),
      state: clonedState,
    };

    const db = await this.getDB();
    const tx = db.transaction(['saves', 'snapshots', 'meta_profile'], 'readwrite');
    const savesStore = tx.objectStore('saves');
    const snapshotsStore = tx.objectStore('snapshots');
    const metaStore = tx.objectStore('meta_profile');

    const existing = await savesStore.get(slotId);
    if (existing && existing.lifeId !== validState.meta.saveId && !options?.confirmOverwrite) {
      tx.done.catch(() => undefined);
      tx.abort();
      return { ok: false, errorCode: 'CONFIRM_OVERWRITE_REQUIRED' };
    }

    let previousGoodEnvelope: SaveEnvelope | null = existing?.previousGoodEnvelope ?? null;
    if (existing?.activeEnvelope && verifyEnvelopeIntegrity(existing.activeEnvelope).ok) {
      previousGoodEnvelope = existing.activeEnvelope;
    }

    const record: SaveSlotRecord = {
      slotId,
      lifeId: validState.meta.saveId,
      updatedAtISO: nowISO,
      mode: validState.meta.mode,
      summary: buildSlotSummary(slotId, validState, nowISO),
      activeEnvelope: envelope,
      previousGoodEnvelope,
    };
    await savesStore.put(record);

    if (options?.createPreTurnSnapshot) {
      const prot = validState.people[validState.protagonistId];
      const snapId = `snap_${slotId}_${validState.meta.calendarYearCE}_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
      const snap: SaveSnapshotRecord = {
        snapshotId: snapId,
        slotId,
        lifeId: validState.meta.saveId,
        reason: 'pre_turn',
        calendarYearCE: validState.meta.calendarYearCE,
        protagonistAge: prot?.age ?? 0,
        labelThai: options.snapshotLabelThai ?? `ปี พ.ศ. ${toBuddhistEraYear(validState.meta.calendarYearCE)}`,
        envelope: structuredClone(envelope),
        createdAtISO: nowISO,
      };
      await snapshotsStore.put(snap);

      // Prune oldest pre_turn snapshots beyond ring buffer limit
      const slotSnaps = await snapshotsStore.index('by_slotId').getAll(slotId);
      const preTurnSnaps = slotSnaps
        .filter((s) => s.reason === 'pre_turn')
        .sort((a, b) => a.createdAtISO.localeCompare(b.createdAtISO));
      if (preTurnSnaps.length > MAX_PRE_TURN_SNAPSHOTS_PER_SLOT) {
        const excess = preTurnSnaps.length - MAX_PRE_TURN_SNAPSHOTS_PER_SLOT;
        for (let i = 0; i < excess; i += 1) {
          await snapshotsStore.delete(preTurnSnaps[i]!.snapshotId);
        }
      }
    }

    // Sync achievements to meta_profile respecting Sandbox / Time-Rewind isolation
    const existingMeta = (await metaStore.get('global')) ?? createDefaultMetaProfile();
    const eligibleNormal = isStandardAchievementEligible(validState.meta);
    const unlockedSet = new Set(existingMeta.unlockedAchievementIds);
    const sandboxSet = new Set(existingMeta.sandboxAchievementIds);
    for (const achId of validState.dynasty.unlockedAchievementIds) {
      if (eligibleNormal) {
        unlockedSet.add(achId);
      } else {
        sandboxSet.add(achId);
      }
    }
    await metaStore.put({
      ...existingMeta,
      unlockedAchievementIds: [...unlockedSet],
      sandboxAchievementIds: [...sandboxSet],
      updatedAtISO: nowISO,
    });

    await tx.done;
    return { ok: true, envelope };
  }

  public async loadAndRecoverSlot(slotId: string): Promise<LoadSlotResult> {
    const db = await this.getDB();
    const record = await db.get('saves', slotId);
    if (!record) {
      return {
        status: 'not_found',
        errorThai: 'ไม่พบข้อมูลช่องเซฟที่ระบุ',
      };
    }

    const activeRaw = record.activeEnvelope as unknown as Record<string, unknown> | undefined;
    const versions = (activeRaw?.versions ?? {}) as { schemaVersion?: number };
    const schemaVer = typeof versions.schemaVersion === 'number' ? versions.schemaVersion : 0;

    if (schemaVer > CURRENT_SAVE_SCHEMA_VERSION) {
      return {
        status: 'unsupported_future_version',
        errorThai: 'เซฟนี้มาจากเกมเวอร์ชันใหม่กว่าที่รองรับ ข้อมูลต้นฉบับยังคงปลอดภัยและไม่ถูกเขียนทับ',
      };
    }

    if (schemaVer < CURRENT_SAVE_SCHEMA_VERSION && activeRaw) {
      // Write pre_migration backup snapshot before migrating
      const preMigSnap: SaveSnapshotRecord = {
        snapshotId: `snap_premig_${slotId}_${Date.now()}`,
        slotId,
        lifeId: record.lifeId,
        reason: 'pre_migration',
        calendarYearCE: 0,
        protagonistAge: 0,
        labelThai: `สำรองข้อมูลก่อนอัปเกรดจากเวอร์ชัน ${schemaVer}`,
        envelope: structuredClone(record.activeEnvelope),
        createdAtISO: new Date().toISOString(),
      };
      await db.put('snapshots', preMigSnap);

      const mig = this.migrator.migrateToCurrent(activeRaw, schemaVer);
      if (mig.ok && verifyEnvelopeIntegrity(mig.envelope).ok) {
        const nowISO = new Date().toISOString();
        const updatedRecord: SaveSlotRecord = {
          ...record,
          updatedAtISO: nowISO,
          summary: buildSlotSummary(slotId, mig.envelope.state, nowISO),
          activeEnvelope: mig.envelope,
          previousGoodEnvelope: record.previousGoodEnvelope ?? record.activeEnvelope,
        };
        await db.put('saves', updatedRecord);
        return {
          status: 'migrated',
          state: mig.envelope.state,
          envelope: mig.envelope,
          migratedFromVersion: schemaVer,
        };
      }
    }

    const activeCheck = verifyEnvelopeIntegrity(record.activeEnvelope);
    if (activeCheck.ok) {
      return {
        status: 'ok',
        state: activeCheck.envelope.state,
        envelope: activeCheck.envelope,
      };
    }

    // Fallback to previousGoodEnvelope if active is corrupted
    if (record.previousGoodEnvelope) {
      const backupCheck = verifyEnvelopeIntegrity(record.previousGoodEnvelope);
      if (backupCheck.ok) {
        return {
          status: 'recovered_from_backup',
          state: backupCheck.envelope.state,
          envelope: backupCheck.envelope,
          warningThai: 'ตรวจพบข้อมูลเซฟล่าสุดเสียหาย ระบบได้กู้คืนข้อมูลจากจุดปลอดภัยก่อนหน้าเรียบร้อยแล้ว',
        };
      }
    }

    return {
      status: 'corrupt_unrecoverable',
      errorThai: 'ไฟล์เซฟเสียหายและไม่มีข้อมูลสำรองที่ใช้กู้คืนได้ ช่องเซฟอื่นยังใช้งานได้ตามปกติ',
    };
  }

  public async listSlots(): Promise<SaveSlotSummary[]> {
    const db = await this.getDB();
    const all = await db.getAll('saves');
    return all
      .map((r) => r.summary)
      .sort((a, b) => b.updatedAtISO.localeCompare(a.updatedAtISO));
  }

  public async deleteSlot(
    slotId: string,
    options: { confirmed: boolean },
  ): Promise<{ ok: boolean; errorCode?: string }> {
    if (!options.confirmed) {
      return { ok: false, errorCode: 'CONFIRMATION_REQUIRED' };
    }
    const db = await this.getDB();
    const tx = db.transaction(['saves', 'snapshots', 'ai_cache'], 'readwrite');
    const savesStore = tx.objectStore('saves');
    const snapStore = tx.objectStore('snapshots');
    const cacheStore = tx.objectStore('ai_cache');

    const slot = await savesStore.get(slotId);
    if (!slot) {
      await tx.done;
      return { ok: true };
    }

    const lifeId = slot.lifeId;
    await savesStore.delete(slotId);

    // Delete all snapshots for slotId
    const slotSnapKeys = await snapStore.index('by_slotId').getAllKeys(slotId);
    for (const k of slotSnapKeys) {
      await snapStore.delete(k);
    }

    // Delete all ai_cache entries for slotId
    const slotCacheKeys = await cacheStore.index('by_slotId').getAllKeys(slotId);
    for (const k of slotCacheKeys) {
      await cacheStore.delete(k);
    }

    // Check if any other branched slot shares lifeId; if not, purge all life_bound ai_cache for lifeId
    const remainingForLife = await savesStore.index('by_lifeId').getAllKeys(lifeId);
    if (remainingForLife.length === 0) {
      const lifeCaches = await cacheStore.index('by_lifeId').getAll(lifeId);
      for (const c of lifeCaches) {
        if (c.scope === 'life_bound') {
          await cacheStore.delete(c.cacheKey);
        }
      }
    }

    await tx.done;
    return { ok: true };
  }

  public async resetGlobalProfile(options: { confirmed: boolean }): Promise<{ ok: boolean; errorCode?: string }> {
    if (!options.confirmed) {
      return { ok: false, errorCode: 'CONFIRMATION_REQUIRED' };
    }
    const db = await this.getDB();
    await db.put('meta_profile', createDefaultMetaProfile());
    return { ok: true };
  }

  public async getMetaProfile(): Promise<MetaAccountProfile> {
    const db = await this.getDB();
    return (await db.get('meta_profile', 'global')) ?? createDefaultMetaProfile();
  }

  public async createSnapshot(
    slotId: string,
    reason: SaveSnapshotRecord['reason'],
    labelThai?: string,
  ): Promise<{ ok: true; snapshot: SaveSnapshotRecord } | { ok: false; errorCode: string }> {
    const db = await this.getDB();
    const slot = await db.get('saves', slotId);
    if (!slot) {
      return { ok: false, errorCode: 'SLOT_NOT_FOUND' };
    }
    const state = slot.activeEnvelope.state;
    const prot = state.people[state.protagonistId];
    const nowISO = new Date().toISOString();
    const snapshot: SaveSnapshotRecord = {
      snapshotId: `snap_${slotId}_${state.meta.calendarYearCE}_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
      slotId,
      lifeId: slot.lifeId,
      reason,
      calendarYearCE: state.meta.calendarYearCE,
      protagonistAge: prot?.age ?? 0,
      labelThai: labelThai ?? `จุดบันทึก พ.ศ. ${toBuddhistEraYear(state.meta.calendarYearCE)}`,
      envelope: structuredClone(slot.activeEnvelope),
      createdAtISO: nowISO,
    };
    await db.put('snapshots', snapshot);
    return { ok: true, snapshot };
  }

  public async listSnapshotsForSlot(slotId: string): Promise<SaveSnapshotRecord[]> {
    const db = await this.getDB();
    const list = await db.getAllFromIndex('snapshots', 'by_slotId', slotId);
    return list.sort((a, b) => b.createdAtISO.localeCompare(a.createdAtISO));
  }

  public async rewindFromSnapshot(
    snapshotId: string,
    options?: {
      targetMode?: 'branch_new_slot' | 'overwrite_sandbox_slot';
      newSlotId?: string;
    },
  ): Promise<{ ok: true; slotId: string; state: GameState } | { ok: false; errorCode: string }> {
    const db = await this.getDB();
    const snap = await db.get('snapshots', snapshotId);
    if (!snap) {
      return { ok: false, errorCode: 'SNAPSHOT_NOT_FOUND' };
    }

    const integrity = verifyEnvelopeIntegrity(snap.envelope);
    if (!integrity.ok) {
      return { ok: false, errorCode: integrity.reason };
    }

    const targetMode = options?.targetMode ?? 'branch_new_slot';
    if (targetMode === 'overwrite_sandbox_slot' && snap.envelope.state.meta.mode !== 'sandbox') {
      return { ok: false, errorCode: 'OVERWRITE_REWIND_ONLY_IN_SANDBOX' };
    }

    const targetSlotId =
      targetMode === 'overwrite_sandbox_slot'
        ? snap.slotId
        : (options?.newSlotId ?? `${snap.slotId}_rewind_${Date.now()}`);

    const restoredState: GameState = structuredClone(integrity.envelope.state);
    restoredState.meta.timeRewindUsed = true;
    restoredState.meta.rewoundFromSnapshotId = snapshotId;

    const saveRes = await this.saveCheckpoint(targetSlotId, restoredState, {
      reason: 'time_rewind_branch',
      confirmOverwrite: true,
    });
    if (!saveRes.ok) {
      return saveRes;
    }

    return { ok: true, slotId: targetSlotId, state: restoredState };
  }

  public async exportSlotToJson(slotId: string): Promise<{ ok: true; json: string } | { ok: false; errorCode: string }> {
    const db = await this.getDB();
    const record = await db.get('saves', slotId);
    if (!record) {
      return { ok: false, errorCode: 'SLOT_NOT_FOUND' };
    }
    const integrity = verifyEnvelopeIntegrity(record.activeEnvelope);
    if (!integrity.ok) {
      return { ok: false, errorCode: integrity.reason };
    }
    return { ok: true, json: serializeEnvelopeForExport(integrity.envelope) };
  }

  public async importSlotFromJson(
    jsonText: string,
    options?: {
      targetSlotId?: string;
      onConflict?: 'fork_new_slot' | 'reject' | 'overwrite_confirmed';
    },
  ): Promise<
    | { ok: true; slotId: string; state: GameState; forked: boolean }
    | { ok: false; errorCode: string }
  > {
    const parsed = parseAndValidateImportedJson(jsonText, this.migrator);
    if (!parsed.ok) {
      return parsed;
    }

    const db = await this.getDB();
    const existingWithLife = await db.getAllFromIndex('saves', 'by_lifeId', parsed.envelope.lifeId);
    const onConflict = options?.onConflict ?? 'fork_new_slot';

    let targetSlotId = options?.targetSlotId ?? parsed.envelope.slotId;
    let forked = false;

    if (existingWithLife.length > 0) {
      if (onConflict === 'reject') {
        return { ok: false, errorCode: 'LIFE_CONFLICT_REJECTED' };
      }
      if (onConflict === 'fork_new_slot') {
        targetSlotId = `${parsed.envelope.slotId}_import_${Date.now()}`;
        forked = true;
      }
    }

    const saveRes = await this.saveCheckpoint(targetSlotId, parsed.envelope.state, {
      reason: 'imported',
      confirmOverwrite: onConflict === 'overwrite_confirmed',
    });
    if (!saveRes.ok) {
      return saveRes;
    }

    return {
      ok: true,
      slotId: targetSlotId,
      state: parsed.envelope.state,
      forked,
    };
  }

  public async putAICacheRecord(record: AICacheRecord): Promise<void> {
    const db = await this.getDB();
    await db.put('ai_cache', record);
  }

  public async listAICacheRecords(): Promise<AICacheRecord[]> {
    const db = await this.getDB();
    return db.getAll('ai_cache');
  }
}

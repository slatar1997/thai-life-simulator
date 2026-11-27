import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { EventInstance } from '../../../src/domain/index.ts';
import {
  createNewLife,
  isStandardAchievementEligible,
  TurnProcessor,
} from '../../../src/engine/core/index.ts';
import {
  DEFAULT_VERSION_BUNDLE,
  SaveManager,
} from '../../../src/persistence/index.ts';

const managers: SaveManager[] = [];

function createTestManager(): SaveManager {
  const dbName = `tls_test_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
  const mgr = new SaveManager(dbName);
  managers.push(mgr);
  return mgr;
}

afterEach(async () => {
  while (managers.length > 0) {
    const m = managers.pop()!;
    await m.close();
  }
});

describe('Crash-Safe IndexedDB Persistence (F07)', () => {
  it('saves, lists, and guards against silent overwrite of a different lifeId', async () => {
    const mgr = createTestManager();
    const lifeA = createNewLife({ saveId: 'life_a', firstNameTH: 'กิตติ', lifeSeed: 'seed-a' });
    const lifeB = createNewLife({ saveId: 'life_b', firstNameTH: 'มานี', lifeSeed: 'seed-b' });

    const resA = await mgr.saveCheckpoint('slot_1', lifeA, { reason: 'birth' });
    expect(resA.ok).toBe(true);

    const overwriteBlocked = await mgr.saveCheckpoint('slot_1', lifeB, { reason: 'birth' });
    expect(overwriteBlocked.ok).toBe(false);
    if (!overwriteBlocked.ok) {
      expect(overwriteBlocked.errorCode).toBe('CONFIRM_OVERWRITE_REQUIRED');
    }

    const resB = await mgr.saveCheckpoint('slot_2', lifeB, { reason: 'birth' });
    expect(resB.ok).toBe(true);

    const slots = await mgr.listSlots();
    expect(slots).toHaveLength(2);
    expect(slots.map((s) => s.lifeId).sort()).toEqual(['life_a', 'life_b']);
  });

  it('recovers mid-turn awaiting_event_choice and awaiting_ai without reroll or duplicate payout', async () => {
    const mgr = createTestManager();
    const processor = new TurnProcessor();
    const initial = createNewLife({ saveId: 'life_mid', birthYearCE: 2000, lifeSeed: 'mid-seed' });

    const ev: EventInstance = {
      id: 'ev_mid_1',
      version: 1,
      status: 'queued',
      startDate: { year: 2001, subMonth: 1 },
      endDate: null,
      ownerId: initial.protagonistId,
      templateId: 'tpl_mid',
      source: 'approved_catalog',
      yearCE: 2001,
      subMonth: 1,
      titleTH: 'เหตุการณ์กลางเทิร์น',
      narrativeTH: 'ทดสอบการกู้คืนหลังปิดเบราว์เซอร์',
      rarity: 'common',
      choices: [
        {
          id: 'c_take',
          labelTH: 'รับรางวัล',
          isDisabled: false,
          timePointsCost: 0,
          outcomes: [
            {
              id: 'o_take',
              tier: 'success',
              weight: 1,
              narrativeTH: 'ได้รับ 2,500 บาท',
              effects: [{ domain: 'finance', op: 'grant_cash', amount: 2500 }],
            },
          ],
        },
      ],
      rngRecordIds: [],
    };

    const paused = processor.startAnnualTurn(initial, { buildAnnualEvents: () => [ev] });
    expect(paused.status).toBe('awaiting_event_choice');

    await mgr.saveCheckpoint('slot_mid', paused.state, { reason: 'mid_turn_event' });
    const loaded = await mgr.loadAndRecoverSlot('slot_mid');
    expect(loaded.status).toBe('ok');
    if (loaded.status === 'ok') {
      const resumed = processor.resumeInterruptedTurn(loaded.state);
      expect(resumed.status).toBe('awaiting_event_choice');
      expect(resumed.activeEvent?.id).toBe('ev_mid_1');

      const resolved = processor.resolveEventChoice(resumed.state, 'ev_mid_1', 'c_take');
      expect(resolved.status).toBe('completed');
      expect(resolved.state.finance.cashTHB).toBe(2500);
      expect(resolved.state.meta.calendarYearCE).toBe(2001);
    }

    // Mid-AI recovery
    const aiPausedState = {
      ...paused.state,
      meta: {
        ...paused.state.meta,
        turnLock: {
          ...paused.state.meta.turnLock!,
          phase: 'awaiting_ai' as const,
          activeEventInstanceId: null,
        },
      },
    };
    await mgr.saveCheckpoint('slot_ai', aiPausedState, { reason: 'turn_lock' });
    const loadedAi = await mgr.loadAndRecoverSlot('slot_ai');
    expect(loadedAi.status).toBe('ok');
    if (loadedAi.status === 'ok') {
      const resumedAi = processor.resumeInterruptedTurn(loadedAi.state);
      expect(resumedAi.status).toBe('awaiting_event_choice');
      expect(resumedAi.state.meta.turnLock?.recoveredViaOfflineFallback).toBe(true);
      expect(resumedAi.state.meta.calendarYearCE).toBe(2001);
    }
  });

  it('creates Time-Rewind snapshots and branches atomically while isolating achievements', async () => {
    const mgr = createTestManager();
    const processor = new TurnProcessor();
    const s0 = createNewLife({ saveId: 'life_rewind', birthYearCE: 2000, lifeSeed: 'rewind-seed' });
    await mgr.saveCheckpoint('slot_rw', s0, { reason: 'birth', createPreTurnSnapshot: true });

    const snaps = await mgr.listSnapshotsForSlot('slot_rw');
    expect(snaps).toHaveLength(1);
    const snapId = snaps[0]!.snapshotId;

    // Advance 2 years and add cash
    let s1 = processor.startAnnualTurn(s0).state;
    s1 = processor.startAnnualTurn(s1).state;
    s1 = {
      ...s1,
      finance: { ...s1.finance, cashTHB: 99999 },
      dynasty: { ...s1.dynasty, unlockedAchievementIds: ['ach_normal_1'] },
    };
    await mgr.saveCheckpoint('slot_rw', s1, { reason: 'turn_complete' });

    const rewound = await mgr.rewindFromSnapshot(snapId, {
      targetMode: 'branch_new_slot',
      newSlotId: 'slot_rw_branch',
    });
    expect(rewound.ok).toBe(true);
    if (rewound.ok) {
      expect(rewound.state.meta.calendarYearCE).toBe(2000);
      expect(rewound.state.finance.cashTHB).toBe(0);
      expect(rewound.state.meta.timeRewindUsed).toBe(true);
      expect(rewound.state.meta.rewoundFromSnapshotId).toBe(snapId);
      expect(isStandardAchievementEligible(rewound.state.meta)).toBe(false);
    }

    // Original slot remains at 2002
    const orig = await mgr.loadAndRecoverSlot('slot_rw');
    expect(orig.status).toBe('ok');
    if (orig.status === 'ok') {
      expect(orig.state.meta.calendarYearCE).toBe(2002);
    }
  });

  it('detects corrupt activeEnvelope and safely falls back to previousGoodEnvelope', async () => {
    const mgr = createTestManager();
    const s1 = createNewLife({ saveId: 'life_corrupt', birthYearCE: 2000, lifeSeed: 'corrupt-seed' });
    await mgr.saveCheckpoint('slot_c', s1, { reason: 'birth' });

    const s2 = { ...s1, finance: { ...s1.finance, cashTHB: 5000 } };
    await mgr.saveCheckpoint('slot_c', s2, { reason: 'player_action' });

    // Tamper activeEnvelope in IndexedDB without updating checksum
    const db = await mgr.getDB();
    const rec = (await db.get('saves', 'slot_c'))!;
    rec.activeEnvelope.state.finance.cashTHB = 99999999;
    await db.put('saves', rec);

    const recovered = await mgr.loadAndRecoverSlot('slot_c');
    expect(recovered.status).toBe('recovered_from_backup');
    if (recovered.status === 'recovered_from_backup') {
      expect(recovered.state.finance.cashTHB).toBe(0);
      expect(recovered.warningThai).toContain('กู้คืน');
    }
  });

  it('migrates v0 legacy saves to v1 deterministically and guards future versions', async () => {
    const mgr = createTestManager();
    const base = createNewLife({ saveId: 'life_v0', birthYearCE: 2000, lifeSeed: 'v0-seed' });

    // Craft raw v0 record with BE year 2543, missing lifeSeed, legacy_add_money, and retired mechanic
    const v0State = structuredClone(base) as unknown as Record<string, unknown>;
    const v0Meta = v0State.meta as Record<string, unknown>;
    v0Meta.schemaVersion = 0;
    v0Meta.calendarYearCE = 2543; // Buddhist Era in legacy data
    delete v0Meta.lifeSeed;
    const v0Events = v0State.events as Record<string, unknown>;
    v0Events.instances = {
      ev_legacy_money: {
        id: 'ev_legacy_money',
        version: 1,
        status: 'queued',
        startDate: { year: 2000, subMonth: 1 },
        endDate: null,
        ownerId: base.protagonistId,
        templateId: 'tpl_old',
        source: 'approved_catalog',
        yearCE: 2000,
        subMonth: 1,
        titleTH: 'รางวัลเก่า',
        narrativeTH: 'ทดสอบเงินเก่า',
        rarity: 'common',
        choices: [
          {
            id: 'c1',
            labelTH: 'รับ',
            isDisabled: false,
            timePointsCost: 0,
            outcomes: [
              {
                id: 'o1',
                tier: 'success',
                weight: 1,
                narrativeTH: 'ได้เงิน',
                effects: [{ domain: 'finance', op: 'legacy_add_money', amount: 1500 }],
              },
            ],
          },
        ],
        rngRecordIds: [],
      },
      ev_retired: {
        id: 'ev_retired',
        version: 1,
        status: 'queued',
        startDate: { year: 2000, subMonth: 1 },
        endDate: null,
        ownerId: base.protagonistId,
        templateId: 'tpl_retired',
        source: 'approved_catalog',
        yearCE: 2000,
        subMonth: 1,
        titleTH: 'เหตุการณ์ที่ถูกยกเลิก',
        narrativeTH: 'ทดสอบระบบเก่าที่ยกเลิก',
        rarity: 'common',
        choices: [
          {
            id: 'c1',
            labelTH: 'ตกลง',
            isDisabled: false,
            timePointsCost: 0,
            outcomes: [
              {
                id: 'o1',
                tier: 'success',
                weight: 1,
                narrativeTH: 'ยกเลิก',
                effects: [{ domain: 'world_flag', op: 'retired_unsupported_mechanic' }],
              },
            ],
          },
        ],
        rngRecordIds: [],
      },
    };

    const db = await mgr.getDB();
    await db.put('saves', {
      slotId: 'slot_v0',
      lifeId: 'life_v0',
      updatedAtISO: new Date().toISOString(),
      mode: 'normal',
      summary: {
        slotId: 'slot_v0',
        lifeId: 'life_v0',
        protagonistFullNameTH: 'ทดสอบ',
        age: 0,
        calendarYearCE: 2000,
        yearBE: 2543,
        provinceId: 'TH-10',
        cashTHB: 0,
        mode: 'normal',
        isSandboxTagged: false,
        hasPendingTurnLock: false,
        updatedAtISO: new Date().toISOString(),
      },
      activeEnvelope: {
        envelopeVersion: 1,
        slotId: 'slot_v0',
        lifeId: 'life_v0',
        savedAtISO: new Date().toISOString(),
        checkpointReason: 'manual',
        versions: { ...DEFAULT_VERSION_BUNDLE, schemaVersion: 0 },
        checksum: 'legacy-checksum',
        state: v0State as unknown as typeof base,
      },
      previousGoodEnvelope: null,
    });

    const migRes = await mgr.loadAndRecoverSlot('slot_v0');
    expect(migRes.status).toBe('migrated');
    if (migRes.status === 'migrated') {
      expect(migRes.state.meta.schemaVersion).toBe(1);
      expect(migRes.state.meta.calendarYearCE).toBe(2000);
      expect(migRes.state.meta.lifeSeed).toBe('migrated-v0-life_v0-2000');
      expect(migRes.state.events.instances['ev_legacy_money']?.choices[0]?.outcomes[0]?.effects[0]?.op).toBe(
        'grant_cash',
      );
      expect(migRes.state.events.instances['ev_retired']?.status).toBe('cancelled');
      expect(migRes.state.events.instances['ev_retired']?.cancelReason).toBe(
        'retired_in_schema_migration_v1',
      );
    }

    // Future version guard
    const futureEnv = (await db.get('saves', 'slot_v0'))!;
    futureEnv.activeEnvelope.versions.schemaVersion = 99;
    await db.put('saves', { ...futureEnv, slotId: 'slot_future' });
    const futureRes = await mgr.loadAndRecoverSlot('slot_future');
    expect(futureRes.status).toBe('unsupported_future_version');
  });

  it('supports JSON export/import with fork-on-conflict and atomic cascade ai_cache purge on delete', async () => {
    const mgr = createTestManager();
    const s1 = createNewLife({ saveId: 'life_exp', birthYearCE: 2000, lifeSeed: 'exp-seed' });
    s1.dynasty.unlockedAchievementIds.push('ach_global_keep');
    await mgr.saveCheckpoint('slot_exp', s1, { reason: 'birth', createPreTurnSnapshot: true });

    await mgr.putAICacheRecord({
      cacheKey: 'cache_life_1',
      scope: 'life_bound',
      slotId: 'slot_exp',
      lifeId: 'life_exp',
      category: 'event',
      payload: { text: 'hello' },
      versionBundle: DEFAULT_VERSION_BUNDLE,
      createdAtISO: new Date().toISOString(),
      expiresAtISO: new Date(Date.now() + 86400000).toISOString(),
    });
    await mgr.putAICacheRecord({
      cacheKey: 'cache_general_1',
      scope: 'general',
      slotId: null,
      lifeId: null,
      category: 'ambient',
      payload: { text: 'world' },
      versionBundle: DEFAULT_VERSION_BUNDLE,
      createdAtISO: new Date().toISOString(),
      expiresAtISO: new Date(Date.now() + 86400000).toISOString(),
    });

    const exported = await mgr.exportSlotToJson('slot_exp');
    expect(exported.ok).toBe(true);
    if (exported.ok) {
      // Tampered JSON rejected
      const tampered = exported.json.replace('"cashTHB": 0', '"cashTHB": 999999');
      const badImport = await mgr.importSlotFromJson(tampered);
      expect(badImport.ok).toBe(false);

      // Valid import with same lifeId forks into a new slot
      const imported = await mgr.importSlotFromJson(exported.json);
      expect(imported.ok).toBe(true);
      if (imported.ok) {
        expect(imported.forked).toBe(true);
        expect(imported.slotId).not.toBe('slot_exp');

        // Delete forked slot first, then original slot -> life_bound ai_cache purged, general cache & meta_profile kept
        await mgr.deleteSlot(imported.slotId, { confirmed: true });
        await mgr.deleteSlot('slot_exp', { confirmed: true });

        const remainingCaches = await mgr.listAICacheRecords();
        expect(remainingCaches.map((c) => c.cacheKey)).toEqual(['cache_general_1']);

        const meta = await mgr.getMetaProfile();
        expect(meta.unlockedAchievementIds).toContain('ach_global_keep');
      }
    }
  });
});

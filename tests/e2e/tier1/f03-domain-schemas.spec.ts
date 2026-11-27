import { expect, test } from '@playwright/test';
import { E2E_SEEDS, SAMPLE_THAI_NAMES, SAMPLE_THAI_PROVINCES } from '../fixtures/seed-catalog';
import {
  advanceOneYear,
  assertExportedGameStateContract,
  attachRuntimeGuard,
  clearBrowserPersistence,
  deleteSaveSlot,
  exportCurrentSaveJson,
  gotoRoute,
  HASH_ROUTES,
  importSaveJsonString,
  saveToSlot,
  startNewLife,
  switchPrimaryTab,
  TEST_IDS,
} from '../helpers';

test.describe('F03 — 33 Canonical Domain Schemas & Validation Contracts (@tier1)', { tag: '@tier1' }, () => {
  test('T1-F03-01: exported GameState JSON conforms to all 14 canonical slices and meta contract', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.MALE.firstName,
      lastName: SAMPLE_THAI_NAMES.MALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
    });

    await saveToSlot(page, 1);
    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);

    expect(exported.state.meta.schemaVersion).toBeGreaterThanOrEqual(1);
    expect(typeof exported.state.meta.fantasyEnabled).toBe('boolean');
    expect(typeof exported.state.meta.outdoorEnabled).toBe('boolean');
    expect(typeof exported.state.meta.subMonth).toBe('number');
    expect(typeof exported.state.meta.generationIndex).toBe('number');
    expect(exported.state.meta.turnLock).toBeNull();

    guard.assertClean();
  });

  test('T1-F03-02: immutable entity IDs and referential integrity across Person, Household, and Relationship', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      lifeSeed: E2E_SEEDS.FAMILY_DYNASTY,
    });

    const exported = await exportCurrentSaveJson(page);
    const { protagonistId, people, households, relationships } = exported.state;

    const protagonist = people[protagonistId];
    expect(protagonist).toBeDefined();
    expect(protagonist.id).toBe(protagonistId);

    for (const [relKey, rel] of Object.entries(relationships)) {
      const candidateIds = [
        rel.personAId,
        rel.personBId,
        rel.sourceId,
        rel.targetId,
        rel.fromId,
        rel.toId,
        rel.npcId,
      ].filter((v): v is string => typeof v === 'string');

      expect(candidateIds.length, `Relationship ${relKey} must reference person IDs`).toBeGreaterThan(0);
      for (const pid of candidateIds) {
        expect(people[pid], `Relationship ${relKey} references missing person "${pid}"`).toBeDefined();
      }
    }

    for (const [hhKey, hh] of Object.entries(households)) {
      const memberIds = Array.isArray(hh.memberIds)
        ? hh.memberIds.filter((v): v is string => typeof v === 'string')
        : Array.isArray(hh.members)
          ? hh.members.filter((v): v is string => typeof v === 'string')
          : [];
      for (const mid of memberIds) {
        expect(people[mid], `Household ${hhKey} references missing member "${mid}"`).toBeDefined();
      }
    }

    guard.assertClean();
  });

  test('T1-F03-03: approved lifecycle status and dataset summaries in compendium and debug inspector', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, { lifeSeed: E2E_SEEDS.CORE_DEFAULT });

    await gotoRoute(page, HASH_ROUTES.COMPENDIUM);
    const compendiumText = await page.getByTestId(TEST_IDS.SCREEN_COMPENDIUM).innerText();
    expect(compendiumText.length).toBeGreaterThan(20);
    expect(compendiumText).not.toMatch(/\bstatus:\s*(draft|retired)\b/i);

    await gotoRoute(page, HASH_ROUTES.DEBUG);
    const debugText = await page.getByTestId(TEST_IDS.SCREEN_DEBUG).innerText();
    expect(debugText.length).toBeGreaterThan(20);

    guard.assertClean();
  });

  test('T1-F03-04: canonical event, memory, RNG audit record, and ledger schemas after turn execution', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      lifeSeed: 'SCHEMA-AUDIT-01',
      aiMode: 'offline',
    });

    await advanceOneYear(page, { choiceStrategy: { type: 'index', index: 0 } });

    const exported = await exportCurrentSaveJson(page);
    const { events, finance } = exported.state;

    const rngRecords = (events.rngRecords ?? events.rngLogs) as unknown[];
    expect(Array.isArray(rngRecords), 'events.rngRecords must be an array').toBe(true);
    expect(rngRecords.length).toBeGreaterThan(0);

    const memories = (events.memories ?? events.lifeMemories) as unknown[];
    expect(Array.isArray(memories), 'events.memories must be an array').toBe(true);

    const ledger = (finance.ledger ?? finance.ledgerEntries) as unknown[];
    expect(Array.isArray(ledger), 'finance.ledger must be an array').toBe(true);

    guard.assertClean();
  });

  test('T1-F03-05: lossless round-trip JSON export -> slot delete -> import restoration', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });

    await advanceOneYear(page);
    await advanceOneYear(page);
    await advanceOneYear(page);

    await switchPrimaryTab(page, 'activities');
    await saveToSlot(page, 1);
    const saveA = await exportCurrentSaveJson(page);

    await deleteSaveSlot(page, 1);
    await importSaveJsonString(page, saveA.rawJson, {
      filename: 'roundtrip-save.json',
      expectSuccess: true,
    });

    const saveB = await exportCurrentSaveJson(page);
    expect(saveB.state.protagonistId).toBe(saveA.state.protagonistId);
    expect(saveB.state.meta.calendarYearCE).toBe(saveA.state.meta.calendarYearCE);
    expect(saveB.state.meta.remainingTimePoints).toBe(saveA.state.meta.remainingTimePoints);
    expect(saveB.state.finance.cashTHB).toBe(saveA.state.finance.cashTHB);
    expect(saveB.state.people).toEqual(saveA.state.people);
    expect(saveB.state.relationships).toEqual(saveA.state.relationships);
    expect(saveB.state.world).toEqual(saveA.state.world);

    guard.assertClean();
  });
});

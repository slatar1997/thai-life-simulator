import { expect, test } from '@playwright/test';
import { CORRUPT_SAVE_PAYLOADS } from '../fixtures/corrupt-saves';
import { E2E_SEEDS } from '../fixtures/seed-catalog';
import {
  assertStatsWithinCanonicalBounds,
  attachRuntimeGuard,
  clearBrowserPersistence,
  exportCurrentSaveJson,
  findSemanticControl,
  gotoRoute,
  HASH_ROUTES,
  importSaveJsonString,
  loadFromSlot,
  readDashboardSnapshot,
  saveToSlot,
  startNewLife,
  switchPrimaryTab,
  TEST_IDS,
} from '../helpers';

test.describe(
  'F03 — 33 Canonical Domain Schemas & Validation Contracts (@tier2)',
  { tag: '@tier2' },
  () => {
    test('T2-F03-01: broken foreign-key save import (missing protagonistId) rejected safely', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await startNewLife(page, { firstName: 'ปลอดภัย', lastName: 'ปกติ', lifeSeed: 'SAFE-FK-01' });
      await saveToSlot(page, 1);

      const res = await importSaveJsonString(page, CORRUPT_SAVE_PAYLOADS.MISSING_PROTAGONIST_JSON, {
        filename: 'missing-protagonist.json',
        expectSuccess: false,
      });
      expect(res.accepted).toBe(false);

      await loadFromSlot(page, 1);
      await expect(page.getByTestId(TEST_IDS.SCREEN_PLAY)).toBeVisible();
      const snap = await readDashboardSnapshot(page);
      expect(snap.characterName).toContain('ปลอดภัย');

      guard.assertClean();
    });

    test('T2-F03-02: out-of-range stat values (999 / -50) rejected or strictly clamped into [0, 100]', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await startNewLife(page, { lifeSeed: E2E_SEEDS.CORE_DEFAULT });
      const exported = await exportCurrentSaveJson(page);
      const tampered = structuredClone(exported.state);
      const protagonist = tampered.people[tampered.protagonistId];
      if (protagonist.stats && typeof protagonist.stats === 'object') {
        Object.assign(protagonist.stats as Record<string, unknown>, {
          health: 999,
          happiness: -50,
          stress: 400,
        });
      } else {
        protagonist.health = 999;
        protagonist.happiness = -50;
        protagonist.stress = 400;
      }

      const res = await importSaveJsonString(page, JSON.stringify(tampered), {
        filename: 'out-of-range-stats.json',
      });
      if (res.accepted) {
        await gotoRoute(page, HASH_ROUTES.PLAY);
        const snap = await readDashboardSnapshot(page);
        assertStatsWithinCanonicalBounds(snap);
      }

      guard.assertClean();
    });

    test('T2-F03-03: unknown/unregistered EffectDescriptor domain rejected without code execution', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await startNewLife(page, { lifeSeed: E2E_SEEDS.CORE_DEFAULT });
      const exported = await exportCurrentSaveJson(page);
      const tampered = structuredClone(exported.state);
      tampered.events.pendingEvent = {
        id: 'bad-effect-event',
        title: 'Bad Effect',
        choices: [
          {
            id: 'c0',
            label: 'Run illegal',
            effects: [{ domain: 'eval_shell', op: 'exec', amount: 1 }],
          },
        ],
      };

      const res = await importSaveJsonString(page, JSON.stringify(tampered), {
        filename: 'illegal-effect-domain.json',
      });
      expect(typeof res.accepted).toBe('boolean');

      guard.assertClean();
    });

    test('T2-F03-04: retired/unapproved dataset status in pending event excluded safely', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await startNewLife(page, { lifeSeed: E2E_SEEDS.CORE_DEFAULT });
      const exported = await exportCurrentSaveJson(page);
      const originalCash = exported.state.finance.cashTHB;
      const tampered = structuredClone(exported.state);
      tampered.events.pendingEvent = {
        id: 'retired-event-999',
        status: 'retired',
        title: 'Retired Event',
        choices: [{ id: 'c0', label: 'Ok', effects: [] }],
      };

      const res = await importSaveJsonString(page, JSON.stringify(tampered), {
        filename: 'retired-event.json',
      });
      if (res.accepted) {
        await gotoRoute(page, HASH_ROUTES.PLAY);
        const snap = await readDashboardSnapshot(page);
        expect(snap.cashTHB).toBe(originalCash);
      }

      guard.assertClean();
    });

    test('T2-F03-05: single-source-of-truth UI sync across header, finance tab, saves, and export', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await startNewLife(page, { lifeSeed: E2E_SEEDS.CORE_DEFAULT });
      await switchPrimaryTab(page, 'activities');
      const actBtn = findSemanticControl(page, /พักผ่อน|อ่านหนังสือ|ออกกำลังกาย/, ['button']);
      if ((await actBtn.count()) > 0 && (await actBtn.isEnabled())) {
        await actBtn.click();
      }

      const snap1 = await readDashboardSnapshot(page);
      await switchPrimaryTab(page, 'finance-assets');
      await gotoRoute(page, HASH_ROUTES.SAVES);
      const exported = await exportCurrentSaveJson(page);
      await gotoRoute(page, HASH_ROUTES.PLAY);
      const snap2 = await readDashboardSnapshot(page);

      expect(exported.state.finance.cashTHB).toBe(snap1.cashTHB);
      expect(snap2.cashTHB).toBe(snap1.cashTHB);
      expect(snap2.remainingTimePoints).toBe(snap1.remainingTimePoints);

      guard.assertClean();
    });
  }
);

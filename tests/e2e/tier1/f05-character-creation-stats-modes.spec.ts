import { expect, test } from '@playwright/test';
import { SAMPLE_THAI_PROVINCES } from '../fixtures/seed-catalog';
import {
  advanceOneYear,
  assertBuddhistEraMatchesCE,
  assertStatsWithinCanonicalBounds,
  attachRuntimeGuard,
  clearBrowserPersistence,
  exportCurrentSaveJson,
  gotoRoute,
  HASH_ROUTES,
  openCharacterStudio,
  randomizeCharacter,
  readDashboardSnapshot,
  startNewLife,
  switchPrimaryTab,
  TEST_IDS,
} from '../helpers';

test.describe(
  'F05 — Character Creation, Stats, Personality & Modes State (@tier1)',
  { tag: '@tier1' },
  () => {
    test('T1-F05-01: full random character creation initializes coherent Thai protagonist and family', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await openCharacterStudio(page);
      const randomized = await randomizeCharacter(page);
      expect(randomized.firstName.trim().length).toBeGreaterThan(0);
      expect(randomized.lastName.trim().length).toBeGreaterThan(0);

      await page.getByTestId(TEST_IDS.BTN_START_LIFE).click();
      await expect(page.getByTestId(TEST_IDS.SCREEN_PLAY)).toBeVisible();

      const snap = await readDashboardSnapshot(page);
      expect(snap.characterName).toMatch(/[\u0E00-\u0E7F]/);
      expect(snap.age).toBe(0);
      expect(snap.location.length).toBeGreaterThan(0);

      await switchPrimaryTab(page, 'relationships');
      const relText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
      expect(relText).toMatch(/พ่อ|แม่|บิดา|มารดา|ผู้ปกครอง|ครอบครัว/);

      guard.assertClean();
    });

    test('T1-F05-02: custom identity creation preserves chosen name, gender, province, and seed', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      const snap = await startNewLife(page, {
        firstName: 'อารยา',
        lastName: 'สุขสวัสดิ์',
        birthProvince: SAMPLE_THAI_PROVINCES.CHIANG_MAI,
        lifeSeed: 'CUSTOM-CHIANGMAI-01',
      });

      expect(snap.characterName).toContain('อารยา');
      expect(snap.characterName).toContain('สุขสวัสดิ์');
      expect(snap.location).toContain(SAMPLE_THAI_PROVINCES.CHIANG_MAI);

      const exported = await exportCurrentSaveJson(page);
      expect(exported.state.meta.lifeSeed).toBe('CUSTOM-CHIANGMAI-01');
      assertStatsWithinCanonicalBounds(snap);

      guard.assertClean();
    });

    test('T1-F05-03: Thai Buddhist Era (พ.ศ. = CE + 543) display backed by internal CE year', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      const birthSnap = await startNewLife(page, { lifeSeed: 'BE-CHECK-01' });
      const birthExport = await exportCurrentSaveJson(page);
      assertBuddhistEraMatchesCE(birthSnap.yearBE, birthExport.state.meta.calendarYearCE);

      await gotoRoute(page, HASH_ROUTES.PLAY);
      const turn = await advanceOneYear(page);
      expect(turn.after).not.toBeNull();
      const afterExport = await exportCurrentSaveJson(page);

      if (turn.after) {
        assertBuddhistEraMatchesCE(turn.after.yearBE, afterExport.state.meta.calendarYearCE);
        expect(turn.after.yearBE).toBe(birthSnap.yearBE + 1);
      }

      guard.assertClean();
    });

    test('T1-F05-04: all 4 game modes plus fantasy and outdoor toggles persist in GameState', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await openCharacterStudio(page);
      const modeSelect = page.getByTestId(TEST_IDS.SELECT_GAME_MODE);
      const optionsText = await modeSelect
        .locator('option')
        .evaluateAll((els) => els.map((e) => (e as HTMLOptionElement).value));

      for (const expectedMode of ['normal', 'scenario', 'sandbox', 'challenge']) {
        expect(optionsText, `Missing game mode "${expectedMode}"`).toContain(expectedMode);
      }

      await startNewLife(page, {
        mode: 'sandbox',
        fantasyEnabled: true,
        outdoorEnabled: true,
        lifeSeed: 'MODES-TOGGLE-01',
      });

      const exported = await exportCurrentSaveJson(page);
      expect(exported.state.meta.mode).toBe('sandbox');
      expect(exported.state.meta.fantasyEnabled).toBe(true);
      expect(exported.state.meta.outdoorEnabled).toBe(true);

      guard.assertClean();
    });

    test('T1-F05-05: complete primary stats, secondary stats, 7 personality axes, and 7 aptitudes', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      const snap = await startNewLife(page, { lifeSeed: 'STATS-PERSONALITY-01' });
      assertStatsWithinCanonicalBounds(snap);

      await switchPrimaryTab(page, 'life');
      const lifeTabText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
      expect(lifeTabText.length).toBeGreaterThan(20);

      const exported = await exportCurrentSaveJson(page);
      const protagonist = exported.state.people[exported.state.protagonistId];
      expect(protagonist).toBeDefined();

      const personality = (protagonist.personality ?? protagonist.personalityAxes) as
        | Record<string, unknown>
        | undefined;
      expect(personality && typeof personality === 'object').toBe(true);
      if (personality) {
        expect(Object.keys(personality).length).toBeGreaterThanOrEqual(7);
      }

      const aptitudes = (protagonist.aptitudes ?? protagonist.talents) as
        | Record<string, unknown>
        | undefined;
      expect(aptitudes && typeof aptitudes === 'object').toBe(true);
      if (aptitudes) {
        expect(Object.keys(aptitudes).length).toBeGreaterThanOrEqual(7);
      }

      guard.assertClean();
    });
  }
);

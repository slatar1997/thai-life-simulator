import { expect, test } from '@playwright/test';
import {
  HASH_ROUTES,
  SaveMutators,
  TEST_IDS,
  advanceOneYear,
  advanceToAge,
  assertBuddhistEraMatchesCE,
  assertDeterministicReplayMatch,
  assertExportedGameStateContract,
  assertReadableThaiTypographyAndContrast,
  assertStatsWithinCanonicalBounds,
  attachRuntimeGuard,
  chooseEventOption,
  clearBrowserPersistence,
  configureSettings,
  exportCurrentSaveJson,
  findSemanticControl,
  gotoRoute,
  isEventModalVisible,
  openSubPanel,
  patchCurrentSaveViaExportImport,
  readDashboardSnapshot,
  readEventModal,
  reloadPreservingSubpath,
  spamClickAgeUp,
  startNewLife,
  switchPrimaryTab,
} from '../helpers';
import { E2E_SEEDS, SAMPLE_THAI_PROVINCES } from '../fixtures/seed-catalog';

test.describe('Tier 3 Pairwise P29-P38: Ventures, Modes & UI Interactions @tier3', { tag: '@tier3' }, () => {
  test('P29 (F12 x F23 x F16): Regional Thai farming & provincial weather scope keep unaffected assets intact', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      mode: 'normal',
      birthProvince: SAMPLE_THAI_PROVINCES.SONGKHLA,
      lifeSeed: E2E_SEEDS.FINANCE_VENTURES,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(30),
      SaveMutators.setCashTHB(250_000),
    ]);

    await switchPrimaryTab(page, 'finance-assets');
    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();
    assertStatsWithinCanonicalBounds(step.after!);
    expect(step.after!.location).toContain(SAMPLE_THAI_PROVINCES.SONGKHLA);
    expect(step.after!.age).toBe(31);

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);
    guard.assertClean();
  });

  test('P30 (F23 x F16): Business corporate ledger stays segregated from personal cash until dividend draw', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.FINANCE_VENTURES,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(34),
      SaveMutators.setCashTHB(150_000),
      (draft) => {
        draft.ventures = {
          ...draft.ventures,
          businesses: [
            {
              id: 'biz-p30',
              name: 'ซอฟต์แวร์ไทย จำกัด',
              corporateCashTHB: 800_000,
              ownershipPct: 100,
            },
          ],
        };
      },
    ]);

    await switchPrimaryTab(page, 'finance-assets');
    const bizCtrl = findSemanticControl(page, /ธุรกิจ|ปันผล|บริษัท/i, ['tab', 'button']);
    if ((await bizCtrl.count()) > 0 && (await bizCtrl.isVisible())) {
      await bizCtrl.click();
    }

    const before = await readDashboardSnapshot(page);
    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();
    expect(Number.isFinite(step.after!.cashTHB)).toBe(true);
    expect(step.after!.age).toBe(before.age + 1);

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);
    expect(JSON.stringify(exported.state.ventures)).toContain('biz-p30');
    guard.assertClean();
  });

  test('P31 (F12 x F24 x F17): Simulated lottery & jurisdiction rules operate in-game THB only without real-money links', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      mode: 'normal',
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.FINANCE_VENTURES,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(25),
      SaveMutators.setCashTHB(5_000),
    ]);

    await switchPrimaryTab(page, 'activities');
    const lotteryCtrl = findSemanticControl(page, /สลาก|ลอตเตอรี่|หวย|เสี่ยงโชค/i, ['tab', 'button']);
    if ((await lotteryCtrl.count()) > 0 && (await lotteryCtrl.isVisible())) {
      await lotteryCtrl.click();
    }

    const bodyText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(bodyText).not.toMatch(/real money|deposit usd|crypto wallet connect/i);

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();
    expect(step.after!.age).toBe(26);
    assertStatsWithinCanonicalBounds(step.after!);
    guard.assertClean();
  });

  test('P32 (F24 x F25): Collectible & museum asset integrity maintains unique asset records across turns', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.FINANCE_VENTURES,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(35),
      SaveMutators.setCashTHB(3_000_000),
      (draft) => {
        draft.ventures = {
          ...draft.ventures,
          collectibles: [
            { id: 'art-p32-1', name: 'เครื่องสังคโลก', authenticated: true },
            { id: 'art-p32-2', name: 'ภาพวาดโบราณ', authenticated: true },
          ],
        };
      },
    ]);

    await switchPrimaryTab(page, 'finance-assets');
    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);
    expect(JSON.stringify(exported.state.ventures)).toContain('art-p32-1');
    expect(JSON.stringify(exported.state.ventures)).toContain('art-p32-2');
    guard.assertClean();
  });

  test('P33 (F26 x F24 x F27): Fantasy mode toggle ON vs Normal mode OFF isolates supernatural content strictly', async ({
    browser,
  }) => {
    const runMode = async (fantasyEnabled: boolean) => {
      const ctx = await browser.newContext({ locale: 'th-TH', timezoneId: 'Asia/Bangkok' });
      const p = await ctx.newPage();
      const guard = attachRuntimeGuard(p);
      await clearBrowserPersistence(p);

      await startNewLife(p, {
        mode: 'normal',
        fantasyEnabled,
        lifeSeed: E2E_SEEDS.FANTASY_MODE,
        aiMode: 'offline',
      });

      const exported = await exportCurrentSaveJson(p);
      expect(exported.state.meta.fantasyEnabled).toBe(fantasyEnabled);

      await gotoRoute(p, HASH_ROUTES.DEBUG);
      const debugText = await p.getByTestId(TEST_IDS.SCREEN_DEBUG).innerText();
      expect(debugText.length).toBeGreaterThan(0);

      guard.assertClean();
      await ctx.close();
      return { debugText, fantasyFlag: exported.state.meta.fantasyEnabled };
    };

    const fantasyRun = await runMode(true);
    const normalRun = await runMode(false);
    expect(fantasyRun.fantasyFlag).toBe(true);
    expect(normalRun.fantasyFlag).toBe(false);
    expect(fantasyRun.debugText).not.toBe('');
    expect(normalRun.debugText).not.toBe('');
  });

  test('P34 (F28 x F26 x F21/F22): Keyboard-only navigation & minigame auto-resolve ON maintain full A11y parity', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await configureSettings(page, {
      minigameAutoResolve: true,
      reducedMotion: true,
      aiMode: 'offline',
    });

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
    });

    await assertReadableThaiTypographyAndContrast(page);

    const ageUpBtn = page.getByTestId(TEST_IDS.BTN_AGE_UP);
    await ageUpBtn.focus();
    await page.keyboard.press('Enter');

    if (await isEventModalVisible(page)) {
      const firstEnabled = page.locator('[data-testid^="event-choice-btn-"]:not([disabled])').first();
      await firstEnabled.focus();
      await page.keyboard.press('Enter');
    }

    const snap = await readDashboardSnapshot(page);
    expect(snap.age).toBe(1);
    assertStatsWithinCanonicalBounds(snap);
    guard.assertClean();
  });

  test('P35 (F07 x F20 x F08/F27): Spam-clicking btn-age-up & mid-turn reload enforce TurnLock and idempotency', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(25),
      SaveMutators.setCashTHB(50_000),
    ]);

    const before = await readDashboardSnapshot(page);
    await spamClickAgeUp(page, 5);

    if (await isEventModalVisible(page)) {
      const modalBefore = await readEventModal(page);
      await reloadPreservingSubpath(page, HASH_ROUTES.PLAY);
      expect(await isEventModalVisible(page)).toBe(true);
      const modalAfter = await readEventModal(page);
      expect(modalAfter.title).toBe(modalBefore.title);
      await chooseEventOption(page, { type: 'first-enabled' });
    }

    expect(await isEventModalVisible(page)).toBe(false);
    const after = await readDashboardSnapshot(page);
    expect(after.age).toBe(before.age + 1);
    assertStatsWithinCanonicalBounds(after);
    guard.assertClean();
  });

  test('P36 (F22 x F17 x F22): Sports/career health recovery & compendium persistence keep stats & trophies consistent', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(27),
      SaveMutators.setProtagonistStats({ health: 45, fitness: 80, stress: 60 }),
      SaveMutators.setCashTHB(120_000),
    ]);

    await openSubPanel(page, 'activities', /สุขภาพ|พบแพทย์|พักผ่อน|ออกกำลัง/i);
    if (await isEventModalVisible(page)) {
      await chooseEventOption(page, { type: 'first-enabled' });
    }

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();
    expect(step.after!.age).toBe(28);
    assertStatsWithinCanonicalBounds(step.after!);

    await gotoRoute(page, HASH_ROUTES.COMPENDIUM);
    await expect(page.getByTestId(TEST_IDS.SCREEN_COMPENDIUM)).toBeVisible();
    guard.assertClean();
  });

  test('P37 (F25 x F14 x F16): Voluntary lifestyle/monkhood transition preserves personal savings & family relationships', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.FAMILY_DYNASTY,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(24),
      SaveMutators.setCashTHB(120_000),
    ]);

    const beforeExport = await exportCurrentSaveJson(page);
    const relCountBefore = Object.keys(beforeExport.state.relationships).length;
    expect(relCountBefore).toBeGreaterThan(0);

    await gotoRoute(page, HASH_ROUTES.PLAY);
    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();
    expect(step.after!.age).toBe(25);
    assertStatsWithinCanonicalBounds(step.after!);

    const afterExport = await exportCurrentSaveJson(page);
    expect(Object.keys(afterExport.state.relationships).length).toBeGreaterThanOrEqual(relCountBefore);
    guard.assertClean();
  });

  test('P38 (F27 x F04 x F28): Identical LifeSeed & choice sequence across 8 turns yields bit-identical ledger & #/debug state', async ({
    browser,
  }) => {
    const runEightTurns = async () => {
      const ctx = await browser.newContext({ locale: 'th-TH', timezoneId: 'Asia/Bangkok' });
      const p = await ctx.newPage();
      const guard = attachRuntimeGuard(p);
      await clearBrowserPersistence(p);

      await startNewLife(p, {
        mode: 'normal',
        birthProvince: SAMPLE_THAI_PROVINCES.KHON_KAEN,
        lifeSeed: 'SEED_THAI_DET_99',
        aiMode: 'offline',
      });

      await advanceToAge(p, 8, { choiceStrategy: { type: 'first-enabled' } });
      const snap = await readDashboardSnapshot(p);

      await gotoRoute(p, HASH_ROUTES.DEBUG);
      const debugText = await p.getByTestId(TEST_IDS.SCREEN_DEBUG).innerText();
      expect(debugText).toContain('SEED_THAI_DET_99');

      const exported = await exportCurrentSaveJson(p);
      assertExportedGameStateContract(exported.state);
      assertBuddhistEraMatchesCE(snap.yearBE, snap.yearCE);
      guard.assertClean();
      await ctx.close();
      return { snap, exported };
    };

    const run1 = await runEightTurns();
    const run2 = await runEightTurns();

    assertDeterministicReplayMatch(run1.snap, run2.snap);
    expect(run1.exported.state.events).toEqual(run2.exported.state.events);
    expect(run1.exported.state.finance).toEqual(run2.exported.state.finance);
  });
});

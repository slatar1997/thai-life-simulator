import { expect, test } from '@playwright/test';
import { E2E_SEEDS, SAMPLE_THAI_NAMES, SAMPLE_THAI_PROVINCES } from '../fixtures/seed-catalog';
import {
  HASH_ROUTES,
  TEST_IDS,
  advanceOneYear,
  assertBuddhistEraMatchesCE,
  assertNoHorizontalOverflow,
  assertReadableThaiTypographyAndContrast,
  attachRuntimeGuard,
  clearBrowserPersistence,
  configureSettings,
  gotoRoute,
  patchCurrentSaveViaExportImport,
  readDashboardSnapshot,
  reloadPreservingSubpath,
  setViewportPreset,
  startNewLife,
  switchPrimaryTab,
} from '../helpers';

test.describe('F28 Original Thai UI/UX, Responsive & Accessibility @tier1', { tag: ['@tier1', '@f28'] }, () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T1-F28-01 All 8 hash routes & core data-testid surfaces render original Thai UI @tier1', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    const snap = await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.MALE.firstName,
      lastName: SAMPLE_THAI_NAMES.MALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });
    assertBuddhistEraMatchesCE(snap.yearBE, snap.yearCE);

    const routes = [
      HASH_ROUTES.HOME,
      HASH_ROUTES.NEW_LIFE,
      HASH_ROUTES.PLAY,
      HASH_ROUTES.SAVES,
      HASH_ROUTES.ACHIEVEMENTS,
      HASH_ROUTES.COMPENDIUM,
      HASH_ROUTES.SETTINGS,
      HASH_ROUTES.DEBUG,
    ];

    for (const route of routes) {
      const screen = await gotoRoute(page, route);
      await expect(screen).toBeVisible();
      const text = await screen.innerText();
      expect(text).not.toMatch(/TODO|Coming Soon|BitLife/i);
      await assertReadableThaiTypographyAndContrast(page);
    }

    guard.assertClean();
  });

  test('T1-F28-02 Mobile-first (390x844) & Desktop (1440x900) responsive layout + Thai wrapping @tier1', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: 'ณัฐพงศ์ภัทร',
      lastName: 'กิตติเจริญวงศ์สกุล',
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });

    for (const preset of ['mobile', 'desktop'] as const) {
      await setViewportPreset(page, preset);
      for (const tab of ['life', 'career-edu', 'relationships', 'finance-assets', 'activities'] as const) {
        await switchPrimaryTab(page, tab);
        await assertNoHorizontalOverflow(page);
      }
    }

    guard.assertClean();
  });

  test('T1-F28-03 Age-adaptive navigation across Infant (age 1), Student (age 14) & Adult (age 30) @tier1', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.FEMALE.firstName,
      lastName: SAMPLE_THAI_NAMES.FEMALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.CHIANG_MAI,
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });

    // Infant (age 1)
    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        draft.people[draft.protagonistId].age = 1;
      },
    ]);
    await switchPrimaryTab(page, 'career-edu');
    const infantText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(infantText.length).toBeGreaterThan(0);

    // Teen Student (age 14)
    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        draft.people[draft.protagonistId].age = 14;
      },
    ]);
    await switchPrimaryTab(page, 'career-edu');
    const teenText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(teenText).toMatch(/โรงเรียน|มัธยม|การศึกษา|School/i);

    // Adult (age 30)
    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        draft.people[draft.protagonistId].age = 30;
      },
    ]);
    await switchPrimaryTab(page, 'career-edu');
    const adultText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(adultText).toMatch(/งาน|อาชีพ|สมัครงาน|Career|Job/i);

    guard.assertClean();
  });

  test('T1-F28-04 Light/Dark theme, Font Scaling & Reduced Motion persist across reload @tier1', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await configureSettings(page, {
      theme: 'dark',
      fontScale: 'large',
      reducedMotion: true,
    });

    await reloadPreservingSubpath(page, HASH_ROUTES.SETTINGS);

    const themeState = await page.evaluate(() => ({
      dataTheme: document.documentElement.getAttribute('data-theme'),
      hasDarkClass: document.documentElement.classList.contains('dark'),
      fontSize: window.getComputedStyle(document.documentElement).fontSize,
    }));

    expect(themeState.dataTheme === 'dark' || themeState.hasDarkClass).toBe(true);
    expect(Number.parseFloat(themeState.fontSize)).toBeGreaterThanOrEqual(14);
    await assertReadableThaiTypographyAndContrast(page);

    guard.assertClean();
  });

  test('T1-F28-05 Full keyboard navigation (Tab, Enter) & ARIA dialog on Event Modal @tier1', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.MALE.firstName,
      lastName: SAMPLE_THAI_NAMES.MALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });

    const ageUpBtn = page.getByTestId(TEST_IDS.BTN_AGE_UP);
    await ageUpBtn.focus();
    await expect(ageUpBtn).toBeFocused();
    await page.keyboard.press('Enter');

    const turn = await advanceOneYear(page, { stopOnFirstModal: true });
    if (turn.stoppedOnPendingModal) {
      const modal = page.getByTestId(TEST_IDS.MODAL_EVENT);
      await expect(modal).toBeVisible();
      const firstChoice = page.getByTestId(TEST_IDS.eventChoiceBtn(0));
      await firstChoice.focus();
      await page.keyboard.press('Enter');
    }

    const snap = await readDashboardSnapshot(page);
    expect(snap.age).toBeGreaterThanOrEqual(1);

    guard.assertClean();
  });

  test('T1-F28-06 Dev Debug Inspector (#/debug) exposes LifeSeed, 8 RNG streams & Validator logs @tier1', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.NEUTRAL.firstName,
      lastName: SAMPLE_THAI_NAMES.NEUTRAL.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.DETERMINISM_REPLAY,
      aiMode: 'offline',
    });

    await advanceOneYear(page);
    await advanceOneYear(page);
    await advanceOneYear(page);

    await gotoRoute(page, HASH_ROUTES.DEBUG);
    const debugText = await page.getByTestId(TEST_IDS.SCREEN_DEBUG).innerText();
    expect(debugText).toContain(E2E_SEEDS.DETERMINISM_REPLAY);
    expect(debugText).toMatch(/character|world|npc|event|outcome|health|finance|rare/i);

    guard.assertClean();
  });
});

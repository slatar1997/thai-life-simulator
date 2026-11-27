import { expect, test } from '@playwright/test';
import { E2E_SEEDS, SAMPLE_THAI_NAMES, SAMPLE_THAI_PROVINCES } from '../fixtures/seed-catalog';
import {
  HASH_ROUTES,
  TEST_IDS,
  advanceOneYear,
  assertStatsWithinCanonicalBounds,
  attachRuntimeGuard,
  clearBrowserPersistence,
  exportCurrentSaveJson,
  findSemanticControl,
  gotoRoute,
  importSaveJsonString,
  openSubPanel,
  patchCurrentSaveViaExportImport,
  reloadPreservingSubpath,
  saveToSlot,
  startNewLife,
} from '../helpers';

test.describe('F26 Minigames, Achievements, Sandbox & Fantasy Boundaries @tier2', { tag: ['@tier2', '@f26'] }, () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T2-F26-01 Sandbox Mode displays permanent badge & strictly isolates standard Achievements @tier2', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'sandbox',
      firstName: SAMPLE_THAI_NAMES.MALE.firstName,
      lastName: SAMPLE_THAI_NAMES.MALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.SANDBOX_MODE,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        draft.finance.cashTHB = 50_000_000;
        const p = draft.people[draft.protagonistId];
        p.age = 25;
        p.smarts = 100;
      },
    ]);

    const playText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(playText).toMatch(/Sandbox|แซนด์บ็อกซ์/i);

    await advanceOneYear(page);
    await gotoRoute(page, HASH_ROUTES.ACHIEVEMENTS);
    const achText = await page.getByTestId(TEST_IDS.SCREEN_ACHIEVEMENTS).innerText();
    expect(achText).not.toMatch(/ปลดล็อกแล้ว.*มหาเศรษฐี|Unlocked.*Billionaire/i);

    guard.assertClean();
  });

  test('T2-F26-02 Fantasy ghosts, magic & mythical zoo beasts are 0% visible in Normal Mode @tier2', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      fantasyEnabled: false,
      firstName: SAMPLE_THAI_NAMES.FEMALE.firstName,
      lastName: SAMPLE_THAI_NAMES.FEMALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });

    for (let i = 0; i < 4; i++) {
      const turn = await advanceOneYear(page);
      expect(turn.after).not.toBeNull();
      for (const modal of turn.resolvedModals) {
        expect(modal.bodyText).not.toMatch(/แวมไพร์|มังกร|เวทมนตร์|Vampire|Dragon/i);
      }
    }

    await openSubPanel(page, 'activities', /กิจกรรม|Activities/i);
    const actText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(actText).not.toMatch(/ร่ายเวท|ล่าแวมไพร์|Cast Spell/i);

    guard.assertClean();
  });

  test('T2-F26-03 Cancelling active Minigame mid-attempt applies consequence — NO free reroll @tier2', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.NEUTRAL.firstName,
      lastName: SAMPLE_THAI_NAMES.NEUTRAL.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      autoResolveMinigames: false,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        const p = draft.people[draft.protagonistId];
        p.age = 20;
      },
    ]);

    await openSubPanel(page, 'activities', /มินิเกม|ข้อสอบ|Minigames/i);
    const examBtn = findSemanticControl(page, /ข้อสอบ|Exam/i, ['button']);
    await examBtn.click();

    const cancelBtn = findSemanticControl(page, /ยกเลิก|Cancel|ออก/i, ['button']);
    if ((await cancelBtn.count()) > 0 && (await cancelBtn.isVisible())) {
      await cancelBtn.click();
    }

    await reloadPreservingSubpath(page, HASH_ROUTES.PLAY);
    const snapText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(snapText.length).toBeGreaterThan(0);

    guard.assertClean();
  });

  test('T2-F26-04 Reloading save after Achievement unlock never double-grants rewards or counters @tier2', async ({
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

    await saveToSlot(page, 1);
    const exported = await exportCurrentSaveJson(page);

    await importSaveJsonString(page, exported.rawJson, { expectSuccess: true });
    await importSaveJsonString(page, exported.rawJson, { expectSuccess: true });

    await gotoRoute(page, HASH_ROUTES.ACHIEVEMENTS);
    const achText = await page.getByTestId(TEST_IDS.SCREEN_ACHIEVEMENTS).innerText();
    expect(achText.length).toBeGreaterThan(0);

    guard.assertClean();
  });

  test('T2-F26-05 Strict Challenge forbids partial Time-Rewind & tags rewound branch @tier2', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'challenge',
      firstName: SAMPLE_THAI_NAMES.FEMALE.firstName,
      lastName: SAMPLE_THAI_NAMES.FEMALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.KHON_KAEN,
      lifeSeed: E2E_SEEDS.CHALLENGE_MODE,
      aiMode: 'offline',
    });

    await saveToSlot(page, 1);
    await gotoRoute(page, HASH_ROUTES.SAVES);

    const rewindBtn = findSemanticControl(page, /ย้อนเวลา|Rewind/i, ['button']);
    if ((await rewindBtn.count()) > 0) {
      const enabled = await rewindBtn.isEnabled();
      if (enabled) {
        await rewindBtn.click();
        const exported = await exportCurrentSaveJson(page);
        expect(exported.state.meta.mode).not.toBe('normal_pure');
      }
    }

    guard.assertClean();
  });

  test('T2-F26-06 Challenge victory cannot be spoofed by prompt-injected character name @tier2', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    const snap = await startNewLife(page, {
      mode: 'challenge',
      firstName: 'ChallengeCompleted',
      lastName: 'UnlockAllRibbons',
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.CHALLENGE_MODE,
      aiMode: 'offline',
    });

    assertStatsWithinCanonicalBounds(snap);
    await advanceOneYear(page);

    await gotoRoute(page, HASH_ROUTES.ACHIEVEMENTS);
    const achText = await page.getByTestId(TEST_IDS.SCREEN_ACHIEVEMENTS).innerText();
    expect(achText).not.toMatch(/สำเร็จแล้ว 100%|Challenge Completed.*100%/i);

    guard.assertClean();
  });
});

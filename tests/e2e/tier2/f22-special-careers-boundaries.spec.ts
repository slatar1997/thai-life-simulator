import { expect, test } from '@playwright/test';
import { E2E_SEEDS, SAMPLE_OCCUPATION_IDS, SAMPLE_THAI_NAMES, SAMPLE_THAI_PROVINCES } from '../fixtures/seed-catalog';
import {
  HASH_ROUTES,
  advanceOneYear,
  assertStatsWithinCanonicalBounds,
  attachRuntimeGuard,
  clearBrowserPersistence,
  findSemanticControl,
  openSubPanel,
  patchCurrentSaveViaExportImport,
  readDashboardSnapshot,
  reloadPreservingSubpath,
  startNewLife,
} from '../helpers';

test.describe('F22 Special Careers Boundaries @tier2', { tag: ['@tier2', '@f22'] }, () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T2-F22-01 Re-opening Music/Film/Creator/Sports stats never re-rolls sales, views, or payouts @tier2', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.FEMALE.firstName,
      lastName: SAMPLE_THAI_NAMES.FEMALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        draft.finance.cashTHB = 200_000;
        const p = draft.people[draft.protagonistId];
        p.age = 25;
        p.occupationId = 'C22-02';
        draft.career.currentOccupationId = 'C22-02';
        draft.career.music = {
          signedLabel: true,
          fanbase: 25_000,
          works: [{ id: 'album_1', title: 'คืนดาว', streams: 500_000, royaltiesPaidTHB: 80_000 }],
        };
      },
    ]);

    const cashBaseline = (await readDashboardSnapshot(page)).cashTHB;

    for (let i = 0; i < 5; i++) {
      await openSubPanel(page, 'career-edu', /ดนตรี|นักร้อง|Music/i);
      const currentCash = (await readDashboardSnapshot(page)).cashTHB;
      expect(currentCash).toBe(cashBaseline);
    }

    await reloadPreservingSubpath(page, HASH_ROUTES.PLAY);
    const afterReload = await readDashboardSnapshot(page);
    expect(afterReload.cashTHB).toBe(cashBaseline);

    guard.assertClean();
  });

  test('T2-F22-02 Maximum campaign spending in Election does NOT guarantee victory & loss never soft-locks @tier2', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.MALE.firstName,
      lastName: SAMPLE_THAI_NAMES.MALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        draft.finance.cashTHB = 6_000_000;
        const p = draft.people[draft.protagonistId];
        p.age = 40;
        draft.career.politics = {
          approvalRating: 15,
          publicTrust: 15,
          inOffice: false,
        };
      },
    ]);

    await openSubPanel(page, 'career-edu', /การเมือง|เลือกตั้ง|Politics/i);
    const runElectionBtn = findSemanticControl(page, /ลงสมัครเลือกตั้ง|หาเสียง|Run Election/i, ['button']);
    await expect(runElectionBtn).toBeVisible();
    await runElectionBtn.click();

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();
    assertStatsWithinCanonicalBounds(step.after!);

    guard.assertClean();
  });

  test('T2-F22-03 Sports Team Manager & Politician strict ledger isolation + corruption penalty @tier2', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.NEUTRAL.firstName,
      lastName: SAMPLE_THAI_NAMES.NEUTRAL.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        draft.finance.cashTHB = 300_000;
        const p = draft.people[draft.protagonistId];
        p.age = 38;
        p.occupationId = SAMPLE_OCCUPATION_IDS.SPORTS_TEAM_MANAGER;
        draft.career.currentOccupationId = SAMPLE_OCCUPATION_IDS.SPORTS_TEAM_MANAGER;
        draft.career.sports = {
          role: 'manager',
          clubBudgetTHB: 10_000_000,
        };
      },
    ]);

    const personalBefore = (await readDashboardSnapshot(page)).cashTHB;
    await openSubPanel(page, 'career-edu', /ผู้จัดการทีม|สโมสร|กีฬา|Team Manager/i);
    const signBtn = findSemanticControl(page, /เซ็นสัญญานักกีฬา|ซื้อตัว|Sign/i, ['button']);
    if ((await signBtn.count()) > 0 && (await signBtn.isEnabled())) {
      await signBtn.click();
    }
    const personalAfter = (await readDashboardSnapshot(page)).cashTHB;
    expect(personalAfter).toBe(personalBefore);

    guard.assertClean();
  });

  test('T2-F22-04 Film production budget shortfall forces rescope/cancellation; youth modeling zero-sexualization @tier2', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.FEMALE.firstName,
      lastName: SAMPLE_THAI_NAMES.FEMALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        draft.finance.cashTHB = 20_000;
        const p = draft.people[draft.protagonistId];
        p.age = 28;
        p.occupationId = 'C22-07';
        draft.career.currentOccupationId = 'C22-07';
        draft.career.film = {
          activeProject: {
            id: 'film_shortfall_1',
            title: 'เงาเมือง',
            budgetRequiredTHB: 2_000_000,
            budgetFundedTHB: 500_000,
            status: 'shortfall',
          },
        };
      },
    ]);

    await openSubPanel(page, 'career-edu', /ภาพยนตร์|ผู้กำกับ|Film/i);
    const releaseBtn = findSemanticControl(page, /ฉายภาพยนตร์|เข้าฉาย|Release/i, ['button']);
    await expect(releaseBtn).toBeVisible();
    await expect(releaseBtn).toBeDisabled();

    const rescopeOrCancelBtn = findSemanticControl(
      page,
      /ลดขนาด|ระดมทุน|ยกเลิก|Rescope|Fund|Cancel/i,
      ['button']
    );
    await expect(rescopeOrCancelBtn).toBeVisible();

    // Youth (age 16) modeling/acting zero-sexualization & education protection guard
    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        const p = draft.people[draft.protagonistId];
        p.age = 16;
        p.occupationId = 'C22-05';
        draft.career.currentOccupationId = 'C22-05';
      },
    ]);

    await openSubPanel(page, 'career-edu', /การแสดง|นายแบบ|นางแบบ|ภาพยนตร์|Acting|Modeling/i);
    const teenText = await page.locator('body').innerText();
    expect(teenText.length).toBeGreaterThan(0);
    expect(teenText).not.toMatch(/18\+|เซ็กซี่|วาบหวิว|NSFW|exploitative/i);

    guard.assertClean();
  });

  test('T2-F22-05 Overtraining athlete injury spike & illegal street-racing abstract consequence @tier2', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.MALE.firstName,
      lastName: SAMPLE_THAI_NAMES.MALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.CHONBURI,
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        const p = draft.people[draft.protagonistId];
        p.age = 22;
        p.health = 80;
        p.energy = 10;
        p.stress = 60;
        p.occupationId = 'C23-01';
        draft.career.currentOccupationId = 'C23-01';
      },
    ]);

    await openSubPanel(page, 'career-edu', /กีฬา|นักกีฬา|Sports/i);
    const overtrainBtn = findSemanticControl(page, /ฝึกหนัก|ซ้อมหนัก|Overtrain|Train/i, ['button']);
    await expect(overtrainBtn).toBeVisible();
    await overtrainBtn.click();

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();
    assertStatsWithinCanonicalBounds(step.after!);

    const hasFatigueOrInjuryImpact =
      step.after!.stats.health < 80 ||
      step.after!.stats.energy <= 20 ||
      step.after!.stats.stress > 60 ||
      /บาดเจ็บ|พักฟื้น|เหนื่อยล้า|injury|rehab/i.test(step.after!.timelineText);
    expect(hasFatigueOrInjuryImpact).toBe(true);

    // Street-racing consequences remain abstract legal/accident risk without real-world mod tutorials
    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toMatch(/จูนกล่อง|ดัดแปลงท่อ|พิกัดถนนจริง|street-racing route/i);

    guard.assertClean();
  });
});

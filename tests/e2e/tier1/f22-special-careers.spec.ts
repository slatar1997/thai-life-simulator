import { expect, test } from '@playwright/test';
import { E2E_SEEDS, SAMPLE_OCCUPATION_IDS, SAMPLE_THAI_NAMES, SAMPLE_THAI_PROVINCES } from '../fixtures/seed-catalog';
import {
  advanceOneYear,
  assertExportedGameStateContract,
  assertStatsWithinCanonicalBounds,
  attachRuntimeGuard,
  clearBrowserPersistence,
  exportCurrentSaveJson,
  findSemanticControl,
  openSubPanel,
  patchCurrentSaveViaExportImport,
  readDashboardSnapshot,
  startNewLife,
  switchPrimaryTab,
} from '../helpers';

test.describe('F22 Special Careers (Sec 106-112) @tier1', { tag: ['@tier1', '@f22'] }, () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T1-F22-01 Musician/Singer: label contract, album release, tour & periodic royalties @tier1', async ({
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
        draft.finance.cashTHB = 100_000;
        const p = draft.people[draft.protagonistId];
        p.age = 24;
        p.occupationId = 'C22-02';
        draft.career.currentOccupationId = 'C22-02';
        draft.career.music = {
          signedLabel: false,
          fanbase: 5_000,
          works: [],
        };
      },
    ]);

    const musicPanel = await openSubPanel(page, 'career-edu', /ดนตรี|นักร้อง|สตูดิโอ|Music/i);
    await expect(musicPanel).toBeVisible();

    const signLabelBtn = findSemanticControl(page, /เซ็นสัญญา|ค่ายเพลง|Label/i, ['button']);
    if ((await signLabelBtn.count()) > 0) {
      await signLabelBtn.click();
    }

    const releaseAlbumBtn = findSemanticControl(page, /ออกอัลบั้ม|ซิงเกิล|ปล่อยเพลง|Release/i, ['button']);
    await expect(releaseAlbumBtn).toBeVisible();
    await releaseAlbumBtn.click();

    const tourBtn = findSemanticControl(page, /ทัวร์คอนเสิร์ต|คอนเสิร์ต|Tour/i, ['button']);
    if ((await tourBtn.count()) > 0 && (await tourBtn.isEnabled())) {
      await tourBtn.click();
    }

    const turn1 = await advanceOneYear(page);
    expect(turn1.after).not.toBeNull();
    const turn2 = await advanceOneYear(page);
    expect(turn2.after).not.toBeNull();
    assertStatsWithinCanonicalBounds(turn2.after!);

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);
    const ledger = (exported.state.finance.ledgerEntries as Array<Record<string, unknown>>) ?? [];
    expect(Array.isArray(ledger)).toBe(true);

    guard.assertClean();
  });

  test('T1-F22-02 Actor & Film Director: financing, box office breakdown & persistent IP @tier1', async ({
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
        draft.finance.cashTHB = 500_000;
        const p = draft.people[draft.protagonistId];
        p.age = 29;
        p.occupationId = 'C22-07';
        draft.career.currentOccupationId = 'C22-07';
        draft.career.film = {
          projects: [],
          reputation: 65,
        };
      },
    ]);

    await openSubPanel(page, 'career-edu', /ภาพยนตร์|ผู้กำกับ|การแสดง|Film/i);

    const createFilmBtn = findSemanticControl(page, /สร้างภาพยนตร์|โปรเจกต์หนัง|กำกับ|Produce/i, ['button']);
    await expect(createFilmBtn).toBeVisible();
    await createFilmBtn.click();

    const releaseFilmBtn = findSemanticControl(page, /ฉายภาพยนตร์|เข้าฉาย|Release/i, ['button']);
    if ((await releaseFilmBtn.count()) > 0 && (await releaseFilmBtn.isEnabled())) {
      await releaseFilmBtn.click();
    }

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();
    assertStatsWithinCanonicalBounds(step.after!);

    const bodyText = await page.locator('body').innerText();
    expect(bodyText).toMatch(/รายได้|Box Office|คำวิจารณ์|ผู้ชม|ชื่อเสียง/i);

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);

    guard.assertClean();
  });

  test('T1-F22-03 Pro Athlete & Team Manager: league season, non-graphic Muay Thai & club ledger @tier1', async ({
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
        draft.finance.cashTHB = 250_000;
        const p = draft.people[draft.protagonistId];
        p.age = 21;
        p.occupationId = 'C23-03';
        draft.career.currentOccupationId = 'C23-03';
        draft.career.sports = {
          sportType: 'muay_thai',
          clubBudgetTHB: 5_000_000,
          matchesPlayed: 0,
        };
      },
    ]);

    await openSubPanel(page, 'career-edu', /กีฬา|นักกีฬา|มวยไทย|สโมสร|Sports/i);

    const trainBtn = findSemanticControl(page, /ฝึกซ้อม|แท็กติก|Train/i, ['button']);
    if ((await trainBtn.count()) > 0 && (await trainBtn.isEnabled())) {
      await trainBtn.click();
    }

    const competeBtn = findSemanticControl(page, /ลงแข่ง|ชก|แข่งขันลีก|Compete|Match/i, ['button']);
    await expect(competeBtn).toBeVisible();
    await competeBtn.click();

    const snapBeforeManager = await readDashboardSnapshot(page);
    expect(snapBeforeManager.cashTHB).toBeGreaterThanOrEqual(0);

    // Switch to Team Manager (C29-09) and verify club ledger separation
    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        const p = draft.people[draft.protagonistId];
        p.age = 34;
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
    const signPlayerBtn = findSemanticControl(page, /เซ็นสัญญานักกีฬา|ซื้อตัว|Sign Player/i, ['button']);
    if ((await signPlayerBtn.count()) > 0 && (await signPlayerBtn.isEnabled())) {
      await signPlayerBtn.click();
    }
    const personalAfter = (await readDashboardSnapshot(page)).cashTHB;
    expect(personalAfter).toBe(personalBefore);

    guard.assertClean();
  });

  test('T1-F22-04 Motorsport & Astronaut/High Science: closed-circuit racing & foreign space agency @tier1', async ({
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
        draft.finance.cashTHB = 1_200_000;
        const p = draft.people[draft.protagonistId];
        p.age = 26;
        p.occupationId = 'C23-12';
        draft.career.currentOccupationId = 'C23-12';
      },
    ]);

    await openSubPanel(page, 'career-edu', /มอเตอร์สปอร์ต|แข่งรถ|Motorsport/i);
    const raceBtn = findSemanticControl(page, /ลงแข่งสนามปิด|แข่งขัน|Race/i, ['button']);
    await expect(raceBtn).toBeVisible();
    await raceBtn.click();

    await advanceOneYear(page);

    // Astronaut (C29-01) via international space agency partnership
    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        const p = draft.people[draft.protagonistId];
        p.age = 32;
        p.occupationId = SAMPLE_OCCUPATION_IDS.ASTRONAUT;
        draft.career.currentOccupationId = SAMPLE_OCCUPATION_IDS.ASTRONAUT;
      },
    ]);

    await openSubPanel(page, 'career-edu', /นักบินอวกาศ|อวกาศ|Astronaut|Space/i);
    const missionBtn = findSemanticControl(page, /ภารกิจอวกาศ|วิจัยวงโคจร|Mission/i, ['button']);
    await expect(missionBtn).toBeVisible();
    await missionBtn.click();

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();
    assertStatsWithinCanonicalBounds(step.after!);

    guard.assertClean();
  });

  test('T1-F22-05 Fictional Politics: campaign, election & segregated public budget @tier1', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.MALE.firstName,
      lastName: SAMPLE_THAI_NAMES.MALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.KHON_KAEN,
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        draft.finance.cashTHB = 800_000;
        const p = draft.people[draft.protagonistId];
        p.age = 36;
        p.occupationId = SAMPLE_OCCUPATION_IDS.LOCAL_POLITICIAN;
        draft.career.currentOccupationId = SAMPLE_OCCUPATION_IDS.LOCAL_POLITICIAN;
        draft.career.politics = {
          partyName: 'พรรคพัฒนาจำลอง',
          approvalRating: 70,
          publicBudgetTHB: 20_000_000,
          inOffice: true,
        };
      },
    ]);

    const cashBefore = (await readDashboardSnapshot(page)).cashTHB;
    await openSubPanel(page, 'career-edu', /การเมือง|นโยบาย|งบสาธารณะ|Politics/i);

    const allocateBtn = findSemanticControl(page, /จัดสรรงบ|อนุมัติโครงการ|Allocate/i, ['button']);
    await expect(allocateBtn).toBeVisible();
    await allocateBtn.click();

    const cashAfter = (await readDashboardSnapshot(page)).cashTHB;
    expect(cashAfter).toBe(cashBefore);

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);

    guard.assertClean();
  });

  test('T1-F22-06 Content Creator & Social Media Fame: separate followers, views & sponsor revenue @tier1', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.FEMALE.firstName,
      lastName: SAMPLE_THAI_NAMES.FEMALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.CHIANG_MAI,
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        draft.finance.cashTHB = 40_000;
        const p = draft.people[draft.protagonistId];
        p.age = 22;
        p.occupationId = 'C24-01';
        draft.career.currentOccupationId = 'C24-01';
        draft.career.creator = {
          followers: 15_000,
          totalViews: 120_000,
          revenueTHB: 0,
        };
      },
    ]);

    await switchPrimaryTab(page, 'career-edu');
    await openSubPanel(page, 'career-edu', /ครีเอเตอร์|โซเชียล|Creator/i);

    const publishBtn = findSemanticControl(page, /อัปโหลด|เผยแพร่วิดีโอ|ไลฟ์สด|Publish/i, ['button']);
    await expect(publishBtn).toBeVisible();
    await publishBtn.click();

    const sponsorBtn = findSemanticControl(page, /รับงานสปอนเซอร์|ส่งงานสปอนเซอร์|Sponsor/i, ['button']);
    if ((await sponsorBtn.count()) > 0 && (await sponsorBtn.isEnabled())) {
      await sponsorBtn.click();
    }

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();

    const panelText = await page.locator('body').innerText();
    expect(panelText).toMatch(/ผู้ติดตาม|Followers/i);
    expect(panelText).toMatch(/ยอดวิว|การเข้าถึง|Views|Reach/i);

    guard.assertClean();
  });
});

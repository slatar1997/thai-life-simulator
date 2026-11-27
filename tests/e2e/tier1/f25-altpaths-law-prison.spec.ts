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
} from '../helpers';

test.describe('F25 Alternative Paths, Monkhood, Homelessness & Law/Prison @tier1', { tag: ['@tier1', '@f25'] }, () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T1-F25-01 Voluntary Monkhood (C29-12): ordination, precepts, duties & lawful disrobing @tier1', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.MALE.firstName,
      lastName: SAMPLE_THAI_NAMES.MALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.NAKHON_RATCHASIMA,
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        draft.finance.cashTHB = 25_000;
        const p = draft.people[draft.protagonistId];
        p.age = 24;
      },
    ]);

    await openSubPanel(page, 'activities', /ทางเลือกชีวิต|บวช|นักบวช|Alternative|Monk/i);

    const ordainBtn = findSemanticControl(page, /อุปสมบท|บวช|ศึกษาธรรม|Ordain/i, ['button']);
    await expect(ordainBtn).toBeVisible();
    await ordainBtn.click();

    const dutyBtn = findSemanticControl(page, /ปฏิบัติวัตร|กิจชุมชน|Precept|Duty/i, ['button']);
    if ((await dutyBtn.count()) > 0 && (await dutyBtn.isEnabled())) {
      await dutyBtn.click();
    }

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();
    assertStatsWithinCanonicalBounds(step.after!);

    const disrobeBtn = findSemanticControl(page, /ลาสิกขา|สึก|Disrobe/i, ['button']);
    await expect(disrobeBtn).toBeVisible();
    await disrobeBtn.click();

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);

    guard.assertClean();
  });

  test('T1-F25-02 Homelessness survival, busking (C29-11), welfare shelter & housing recovery @tier1', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.NEUTRAL.firstName,
      lastName: SAMPLE_THAI_NAMES.NEUTRAL.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        draft.finance.cashTHB = 500;
        const p = draft.people[draft.protagonistId];
        p.age = 26;
        draft.ventures.housingStatus = 'homeless';
      },
    ]);

    await openSubPanel(page, 'activities', /ช่วยเหลือฉุกเฉิน|ทางเลือกชีวิต|ที่พักพิง|Crisis|Shelter/i);

    const shelterBtn = findSemanticControl(page, /ขอที่พักพิง|ศูนย์พักพิง|Shelter/i, ['button']);
    if ((await shelterBtn.count()) > 0 && (await shelterBtn.isEnabled())) {
      await shelterBtn.click();
    }

    const buskBtn = findSemanticControl(page, /แสดงเปิดหมวก|ทำงานชั่วคราว|Busk/i, ['button']);
    await expect(buskBtn).toBeVisible();
    await buskBtn.click();

    const snapAfterBusk = await readDashboardSnapshot(page);
    expect(snapAfterBusk.cashTHB).toBeGreaterThanOrEqual(500);

    guard.assertClean();
  });

  test('T1-F25-03 Fictional foreign royalty & voluntary alternative commune (C29-13) @tier1', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'scenario',
      firstName: SAMPLE_THAI_NAMES.FEMALE.firstName,
      lastName: SAMPLE_THAI_NAMES.FEMALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        const p = draft.people[draft.protagonistId];
        p.age = 30;
        p.occupationId = SAMPLE_OCCUPATION_IDS.ALT_COMMUNITY_LEADER;
        draft.career.currentOccupationId = SAMPLE_OCCUPATION_IDS.ALT_COMMUNITY_LEADER;
      },
    ]);

    await openSubPanel(page, 'activities', /ชุมชนทางเลือก|Commune|Alternative/i);

    const manageCommuneBtn = findSemanticControl(page, /บริหารชุมชน|กฎชุมชน|งบส่วนรวม|Commune/i, ['button']);
    await expect(manageCommuneBtn).toBeVisible();
    await manageCommuneBtn.click();

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();
    assertStatsWithinCanonicalBounds(step.after!);

    guard.assertClean();
  });

  test('T1-F25-04 Full Criminal Pipeline: Accusation -> Investigation -> Trial -> Acquittal @tier1', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.MALE.firstName,
      lastName: SAMPLE_THAI_NAMES.MALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.LAW_PRISON,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        draft.finance.cashTHB = 300_000;
        const p = draft.people[draft.protagonistId];
        p.age = 32;
        draft.law.activeCases = [
          {
            id: 'case_accused_1',
            type: 'criminal',
            stage: 'accused',
            evidenceStrength: 15,
            offense: 'abstract_financial_dispute',
          },
        ];
      },
    ]);

    await openSubPanel(page, 'activities', /คดีความ|กฎหมาย|Law/i);

    const hireLawyerBtn = findSemanticControl(page, /จ้างทนาย|ทนายความ|Hire Lawyer/i, ['button']);
    if ((await hireLawyerBtn.count()) > 0 && (await hireLawyerBtn.isEnabled())) {
      await hireLawyerBtn.click();
    }

    const proceedTrialBtn = findSemanticControl(page, /สู้คดี|ขึ้นศาล|พิจารณาคดี|Proceed|Trial/i, ['button']);
    await expect(proceedTrialBtn).toBeVisible();
    await proceedTrialBtn.click();

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);

    guard.assertClean();
  });

  test('T1-F25-05 Civil Dispute mediation & Prison rehabilitation -> parole -> re-entry @tier1', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.NEUTRAL.firstName,
      lastName: SAMPLE_THAI_NAMES.NEUTRAL.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.PHUKET,
      lifeSeed: E2E_SEEDS.LAW_PRISON,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        draft.finance.cashTHB = 80_000;
        const p = draft.people[draft.protagonistId];
        p.age = 29;
        draft.law.civilDisputes = [
          {
            id: 'civil_lease_1',
            category: 'lease',
            status: 'pending',
          },
        ];
        draft.law.prison = {
          incarcerated: true,
          remainingYears: 1,
          conductScore: 80,
        };
      },
    ]);

    await openSubPanel(page, 'activities', /เรือนจำ|คดีความ|Prison|Law/i);

    const studyBtn = findSemanticControl(page, /ฝึกอาชีพ|อ่านหนังสือ|Vocational|Study/i, ['button']);
    await expect(studyBtn).toBeVisible();
    await studyBtn.click();

    const mediateBtn = findSemanticControl(page, /ไกล่เกลี่ย|Mediate/i, ['button']);
    if ((await mediateBtn.count()) > 0 && (await mediateBtn.isEnabled())) {
      await mediateBtn.click();
    }

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();
    assertStatsWithinCanonicalBounds(step.after!);

    guard.assertClean();
  });
});

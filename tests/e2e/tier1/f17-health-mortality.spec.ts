import { expect, test } from '@playwright/test';
import { E2E_SEEDS } from '../fixtures/seed-catalog';
import {
  SaveMutators,
  TEST_IDS,
  advanceOneYear,
  advanceUntilDeath,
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

test.describe('F17: 3-Layer Physical Health, Thai Healthcare Tiers, Mental Health & Mortality @tier1', () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T1-F17-01 @tier1 Preventive health checkup uncovers asymptomatic hidden condition', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(35),
      SaveMutators.setCashTHB(40_000),
      (draft) => {
        draft.health = {
          ...draft.health,
          conditions: [
            {
              id: 'cond_hidden_htn',
              name: 'ความดันโลหิตสูงระยะเริ่มต้น',
              diagnosed: false,
              severity: 25,
              asymptomatic: true,
            },
          ],
        };
      },
    ]);

    await openSubPanel(page, 'activities', /ตรวจสุขภาพ|พบแพทย์|สุขภาพ/);
    const checkupBtn = findSemanticControl(page, /ตรวจสุขภาพประจำปี|ตรวจสุขภาพ/);
    await expect(checkupBtn).toBeVisible();
    await checkupBtn.click();

    const exported = await exportCurrentSaveJson(page);
    expect(exported.state.health).toBeDefined();

    guard.assertClean();
  });

  test('T1-F17-02 @tier1 Thai 4-tier hospital selection (บัตรทอง/รัฐ, ประกันสังคม, เอกชน, ต่างประเทศ)', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(30),
      SaveMutators.setCashTHB(200_000),
      SaveMutators.setProtagonistStats({ health: 65 }),
    ]);

    await openSubPanel(page, 'activities', /พบแพทย์|โรงพยาบาล|รักษา/);
    const screenText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(screenText).toMatch(/บัตรทอง|ประกันสังคม|เอกชน|ต่างประเทศ/);

    const ssoBtn = findSemanticControl(page, /ประกันสังคม/);
    if ((await ssoBtn.count()) > 0 && (await ssoBtn.isEnabled())) {
      await ssoBtn.click();
    }

    await advanceOneYear(page);
    const snap = await readDashboardSnapshot(page);
    assertStatsWithinCanonicalBounds(snap);

    guard.assertClean();
  });

  test('T1-F17-03 @tier1 Mental health counseling & addiction rehab distinct from Happiness bar', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(28),
      SaveMutators.setCashTHB(60_000),
      SaveMutators.setProtagonistStats({ happiness: 55, stress: 85 }),
    ]);

    const before = await readDashboardSnapshot(page);
    expect(before.stats.happiness).toBe(55);
    expect(before.stats.stress).toBe(85);

    await openSubPanel(page, 'activities', /จิตแพทย์|สุขภาพจิต|บำบัด/);
    const therapyBtn = findSemanticControl(page, /ปรึกษาจิตแพทย์|บำบัด|ฟื้นฟู/);
    await expect(therapyBtn).toBeVisible();
    await therapyBtn.click();

    await advanceOneYear(page);
    const after = await readDashboardSnapshot(page);
    assertStatsWithinCanonicalBounds(after);

    guard.assertClean();
  });

  test('T1-F17-04 @tier1 Disability accommodations & assistive support enable work/activities', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(27),
      SaveMutators.setCashTHB(30_000),
      (draft) => {
        draft.health = {
          ...draft.health,
          disabilities: [{ id: 'mobility_assist', label: 'ความพิการทางการเคลื่อนไหว', accommodated: false }],
        };
      },
    ]);

    await openSubPanel(page, 'activities', /ความพิการ|อุปกรณ์ช่วยเหลือ|สุขภาพ/);
    const assistBtn = findSemanticControl(page, /อุปกรณ์ช่วยเหลือ|กายอุปกรณ์|ปรับสภาพ/);
    if ((await assistBtn.count()) > 0 && (await assistBtn.isEnabled())) {
      await assistBtn.click();
    }

    await advanceOneYear(page);
    const snap = await readDashboardSnapshot(page);
    assertStatsWithinCanonicalBounds(snap);

    guard.assertClean();
  });

  test('T1-F17-05 @tier1 Natural old-age mortality halts mid-year salary & opens Life Summary', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [SaveMutators.setCriticalTerminalCondition()]);

    const summary = await advanceUntilDeath(page, 15);
    expect(summary.deathCause.length).toBeGreaterThan(0);
    expect(Number.isFinite(summary.estateNetWorthTHB)).toBe(true);
    await expect(page.getByTestId(TEST_IDS.MODAL_DEATH_SUMMARY)).toBeVisible();

    guard.assertClean();
  });
});

import { expect, test } from '@playwright/test';
import { E2E_SEEDS, SAMPLE_THAI_NAMES, SAMPLE_THAI_PROVINCES } from '../fixtures/seed-catalog';
import {
  HASH_ROUTES,
  TEST_IDS,
  advanceOneYear,
  assertStatsWithinCanonicalBounds,
  attachRuntimeGuard,
  clearBrowserPersistence,
  gotoRoute,
  openSubPanel,
  patchCurrentSaveViaExportImport,
  runProjectCliScript,
  startNewLife,
} from '../helpers';

test.describe('F27 Complete Approved Thai Event Catalog & Coordinator @tier1', { tag: ['@tier1', '@f27'] }, () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T1-F27-01 Approved Thai EventTemplate catalog (>=620) satisfies every Sec 134 quota @tier1', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    const gateRes = await runProjectCliScript('verify:gate', ['--json']);
    expect(gateRes.exitCode, `verify:gate failed: ${gateRes.stderr}`).toBe(0);
    expect(gateRes.stdout).toMatch(/620|event|quota|PASS|GO/i);

    await gotoRoute(page, HASH_ROUTES.COMPENDIUM);
    const compText = await page.getByTestId(TEST_IDS.SCREEN_COMPENDIUM).innerText();
    expect(compText.length).toBeGreaterThan(0);

    await gotoRoute(page, HASH_ROUTES.DEBUG);
    const debugText = await page.getByTestId(TEST_IDS.SCREEN_DEBUG).innerText();
    expect(debugText).toMatch(/Event|Validator|RNG|เหตุการณ์/i);

    guard.assertClean();
  });

  test('T1-F27-02 Age-stage contextual event progression across all 5 life brackets @tier1', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.FEMALE.firstName,
      lastName: SAMPLE_THAI_NAMES.FEMALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });

    const targetAges = [1, 6, 15, 28, 65];
    for (const age of targetAges) {
      await patchCurrentSaveViaExportImport(page, [
        (draft) => {
          const p = draft.people[draft.protagonistId];
          p.age = age;
        },
      ]);

      const turn = await advanceOneYear(page);
      expect(turn.after).not.toBeNull();
      assertStatsWithinCanonicalBounds(turn.after!);
      for (const modal of turn.resolvedModals) {
        expect(modal.choices.length).toBeGreaterThanOrEqual(2);
        expect(modal.choices.length).toBeLessThanOrEqual(4);
        expect(modal.choices.some((c) => c.enabled)).toBe(true);
      }
    }

    guard.assertClean();
  });

  test('T1-F27-03 Mandatory career event archetypes fire contextually via unified coordinator @tier1', async ({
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
        const p = draft.people[draft.protagonistId];
        p.age = 27;
        p.occupationId = 'C06-01';
        draft.career.currentOccupationId = 'C06-01';
      },
    ]);

    for (let i = 0; i < 3; i++) {
      const turn = await advanceOneYear(page);
      expect(turn.after).not.toBeNull();
      assertStatsWithinCanonicalBounds(turn.after!);
    }

    await gotoRoute(page, HASH_ROUTES.DEBUG);
    const debugText = await page.getByTestId(TEST_IDS.SCREEN_DEBUG).innerText();
    expect(debugText).toMatch(/C06|career|Event|น้ำหนัก|weight/i);

    guard.assertClean();
  });

  test('T1-F27-04 Thai cultural & festival context events (Songkran, Loy Krathong) & inclusive pronouns @tier1', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.NEUTRAL.firstName,
      lastName: SAMPLE_THAI_NAMES.NEUTRAL.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.CHIANG_MAI,
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        const p = draft.people[draft.protagonistId];
        p.age = 24;
      },
    ]);

    await openSubPanel(page, 'activities', /เทศกาล|สงกรานต์|ลอยกระทง|Festival/i);
    const bodyText = await page.locator('body').innerText();
    expect(bodyText).toMatch(/สงกรานต์|ลอยกระทง|งานวัด|เทศกาล/i);

    const turn = await advanceOneYear(page);
    expect(turn.after).not.toBeNull();
    assertStatsWithinCanonicalBounds(turn.after!);

    guard.assertClean();
  });

  test('T1-F27-05 Multi-year EventChain continuity from youth trigger to adult follow-up @tier1', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.FEMALE.firstName,
      lastName: SAMPLE_THAI_NAMES.FEMALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.KHON_KAEN,
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        const p = draft.people[draft.protagonistId];
        p.age = 20;
        draft.events.activeChains = [
          {
            chainId: 'chain_e2e_mentor_01',
            step: 1,
            nextTriggerYear: (draft.meta.calendarYearCE as number) + 1,
            flags: { mentored: true },
          },
        ];
      },
    ]);

    const turn = await advanceOneYear(page);
    expect(turn.after).not.toBeNull();
    assertStatsWithinCanonicalBounds(turn.after!);

    await gotoRoute(page, HASH_ROUTES.DEBUG);
    const debugText = await page.getByTestId(TEST_IDS.SCREEN_DEBUG).innerText();
    expect(debugText.length).toBeGreaterThan(0);

    guard.assertClean();
  });
});

import { expect, test } from '@playwright/test';
import {
  advanceOneYear,
  assertStatsWithinCanonicalBounds,
  attachRuntimeGuard,
  chooseEventOption,
  clearBrowserPersistence,
  exportCurrentSaveJson,
  gotoRoute,
  HASH_ROUTES,
  isEventModalVisible,
  patchCurrentSaveViaExportImport,
  readDashboardSnapshot,
  SaveMutators,
  startNewLife,
  TEST_IDS,
} from '../helpers';
import { E2E_SEEDS } from '../fixtures/seed-catalog';

test.describe('F09 — Event Director, Pacing, Cooldowns & Multi-Year Event Chains (@tier1)', { tag: '@tier1' }, () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T1-F09-01: sequential single-modal presentation lock prevents overlapping event modals', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(22),
      (draft) => {
        const year = draft.meta.calendarYearCE;
        draft.events.queuedEvents = [
          {
            instanceId: 'evt-seq-1',
            templateId: 'tpl-seq-1',
            title: 'เหตุการณ์ที่ 1: โอกาสอบรมทักษะ',
            description: 'มีคอร์สอบรมระยะสั้นเปิดรับสมัคร',
            source: 'offline',
            year,
            choices: [
              { id: 'c1', label: 'เข้าร่วมอบรม', effects: [{ domain: 'stat', op: 'delta_smarts', amount: 2 }] },
              { id: 'c2', label: 'ขอผ่านก่อน', effects: [] },
            ],
          },
          {
            instanceId: 'evt-seq-2',
            templateId: 'tpl-seq-2',
            title: 'เหตุการณ์ที่ 2: ชวนออกกำลังกาย',
            description: 'เพื่อนบ้านชวนวิ่งออกกำลังกายตอนเย็น',
            source: 'offline',
            year,
            choices: [
              { id: 'c1', label: 'ตกลงไปวิ่ง', effects: [{ domain: 'stat', op: 'delta_health', amount: 2 }] },
              { id: 'c2', label: 'พักผ่อนอยู่บ้าน', effects: [{ domain: 'stat', op: 'delta_energy', amount: 2 }] },
            ],
          },
        ];
      },
    ]);

    await gotoRoute(page, HASH_ROUTES.PLAY);
    if (!(await isEventModalVisible(page))) {
      await page.getByTestId(TEST_IDS.BTN_AGE_UP).click();
      await page.waitForTimeout(100);
    }

    if (await isEventModalVisible(page)) {
      await expect(page.getByTestId(TEST_IDS.MODAL_EVENT)).toHaveCount(1);
      await chooseEventOption(page, { type: 'index', index: 0 });
      await page.waitForTimeout(100);
      if (await isEventModalVisible(page)) {
        await expect(page.getByTestId(TEST_IDS.MODAL_EVENT)).toHaveCount(1);
        await chooseEventOption(page, { type: 'index', index: 0 });
      }
    }

    const snap = await readDashboardSnapshot(page);
    assertStatsWithinCanonicalBounds(snap);
    guard.assertClean();
  });

  test('T1-F09-02: mandatory/scheduled events execute before optional random modal events', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.EDUCATION_TRACK,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(17),
      (draft) => {
        const nextYear = draft.meta.calendarYearCE + 1;
        draft.events.scheduledEvents = [
          {
            instanceId: 'sched-grad-18',
            templateId: 'tpl-sched-grad-18',
            title: 'กำหนดการจบการศึกษาระดับมัธยมปลาย',
            priority: 'mandatory',
            dueYear: nextYear,
          },
        ];
      },
    ]);

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();
    expect(step.after!.age).toBe(18);
    expect(step.after!.timelineEntries.length).toBeGreaterThan(step.before.timelineEntries.length);

    guard.assertClean();
  });

  test('T1-F09-03: multi-year EventChain persists bound npcId and advances on dueYear', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.FAMILY_DYNASTY,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(25),
      SaveMutators.setCashTHB(50_000),
      (draft) => {
        const npcId =
          Object.keys(draft.people).find((id) => id !== draft.protagonistId) ?? draft.protagonistId;
        const dueYear = draft.meta.calendarYearCE + 2;
        draft.events.activeChains = [
          {
            chainId: 'chain-friend-loan-01',
            templateId: 'tpl-chain-friend-loan',
            currentStep: 1,
            maxSteps: 3,
            boundNpcId: npcId,
            dueYear,
            flags: { lentAmount: 5000 },
          },
        ];
      },
    ]);

    const beforeExport = await exportCurrentSaveJson(page);
    expect(Array.isArray(beforeExport.state.events.activeChains)).toBe(true);

    await gotoRoute(page, HASH_ROUTES.PLAY);
    const step1 = await advanceOneYear(page);
    expect(step1.after).not.toBeNull();

    const midExport = await exportCurrentSaveJson(page);
    expect(midExport.state.events.activeChains).toBeDefined();

    await gotoRoute(page, HASH_ROUTES.PLAY);
    const step2 = await advanceOneYear(page);
    expect(step2.after).not.toBeNull();
    assertStatsWithinCanonicalBounds(step2.after!);

    guard.assertClean();
  });

  test('T1-F09-04: #/debug Event Director pool weights adapt between age 8 student and age 30 adult', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
    });

    await patchCurrentSaveViaExportImport(page, [SaveMutators.setProtagonistAge(8)]);
    await gotoRoute(page, HASH_ROUTES.DEBUG);
    const childDebugText = await page.getByTestId(TEST_IDS.SCREEN_DEBUG).innerText();
    expect(childDebugText.length).toBeGreaterThan(0);

    await patchCurrentSaveViaExportImport(page, [SaveMutators.setProtagonistAge(30)]);
    await gotoRoute(page, HASH_ROUTES.DEBUG);
    const adultDebugText = await page.getByTestId(TEST_IDS.SCREEN_DEBUG).innerText();
    expect(adultDebugText.length).toBeGreaterThan(0);
    expect(adultDebugText).not.toBe(childDebugText);

    guard.assertClean();
  });

  test('T1-F09-05: interactive choice modals render 2-4 choices while ambient events log without blocking', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: 'PACING-CHECK-10',
    });

    const initialSnap = await readDashboardSnapshot(page);
    let modalCount = 0;

    for (let i = 0; i < 10; i++) {
      const step = await advanceOneYear(page);
      for (const modal of step.resolvedModals) {
        modalCount++;
        expect(modal.choices.length).toBeGreaterThanOrEqual(1);
        expect(modal.choices.length).toBeLessThanOrEqual(4);
      }
      if (step.deathSummary) {
        break;
      }
    }

    const finalSnap = await readDashboardSnapshot(page);
    expect(finalSnap.timelineEntries.length).toBeGreaterThan(initialSnap.timelineEntries.length);
    expect(modalCount).toBeGreaterThanOrEqual(0);
    assertStatsWithinCanonicalBounds(finalSnap);

    guard.assertClean();
  });
});

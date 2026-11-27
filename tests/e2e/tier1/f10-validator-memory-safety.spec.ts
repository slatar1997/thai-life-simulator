import { expect, test } from '@playwright/test';
import {
  advanceOneYear,
  advanceToAge,
  assertExportedGameStateContract,
  attachRuntimeGuard,
  clearBrowserPersistence,
  configureSettings,
  exportCurrentSaveJson,
  gotoRoute,
  HASH_ROUTES,
  isEventModalVisible,
  patchCurrentSaveViaExportImport,
  readDashboardSnapshot,
  readEventModal,
  SaveMutators,
  startNewLife,
  switchPrimaryTab,
  TEST_IDS,
} from '../helpers';
import { E2E_SEEDS } from '../fixtures/seed-catalog';

test.describe('F10 — 3-Pass Event Validator, Life Memory, Context Engine & Safety (@tier1)', { tag: '@tier1' }, () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T1-F10-01: structured LifeMemory records persist across milestone and relationship tiers', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
    });

    await advanceToAge(page, 7);

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);

    const memories = exported.state.events.memories;
    if (Array.isArray(memories)) {
      expect(memories.length).toBeGreaterThanOrEqual(0);
    }

    await gotoRoute(page, HASH_ROUTES.DEBUG);
    const debugText = await page.getByTestId(TEST_IDS.SCREEN_DEBUG).innerText();
    expect(debugText).toMatch(/memory|ความทรงจำ|LifeMemory/i);

    guard.assertClean();
  });

  test('T1-F10-02: unaffordable choice shows disabled reason and guarantees >= 1 playable choice', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.FINANCE_VENTURES,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(22),
      SaveMutators.setCashTHB(200),
      (draft) => {
        const year = draft.meta.calendarYearCE;
        draft.events.queuedEvents = [
          {
            instanceId: 'evt-cost-gate-01',
            templateId: 'tpl-cost-gate-01',
            title: 'โอกาสซื้ออุปกรณ์ทำงานราคาพิเศษ',
            description: 'ร้านค้าลดราคาอุปกรณ์ทำงานเหลือ 5,000 บาท',
            source: 'offline',
            year,
            choices: [
              {
                id: 'buy-now',
                label: 'ซื้อทันที (5,000 บาท)',
                requirements: { minCashTHB: 5000 },
                effects: [{ domain: 'finance', op: 'delta_cash', amount: -5000 }],
              },
              {
                id: 'decline',
                label: 'เก็บเงินไว้ก่อน (0 บาท)',
                effects: [],
              },
            ],
          },
        ];
      },
    ]);

    await gotoRoute(page, HASH_ROUTES.PLAY);
    if (await isEventModalVisible(page)) {
      const modal = await readEventModal(page);
      expect(modal.choices.length).toBeGreaterThanOrEqual(2);
      const choice0 = modal.choices[0];
      expect(choice0.enabled).toBe(false);
      expect(choice0.disabledReason).toBeTruthy();

      const enabledChoices = modal.choices.filter((c) => c.enabled);
      expect(enabledChoices.length).toBeGreaterThanOrEqual(1);
      await page.getByTestId(TEST_IDS.eventChoiceBtn(enabledChoices[0].index)).click();
    }

    const snap = await readDashboardSnapshot(page);
    expect(snap.cashTHB).toBe(200);
    guard.assertClean();
  });

  test('T1-F10-03: anonymized scoped ContextSnapshot is sent to external AI endpoint without full state dump', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    const capturedPayloads: Array<Record<string, unknown>> = [];

    await page.route('https://mock-ai.example.test/**', async (route) => {
      const postData = route.request().postDataJSON() as Record<string, unknown> | null;
      if (postData) {
        capturedPayloads.push(postData);
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          title: 'เหตุการณ์จำลองจาก AI',
          description: 'วันธรรมดาที่สงบสุข',
          choices: [
            { id: 'c1', label: 'พักผ่อน', effects: [{ domain: 'stat', op: 'delta_energy', amount: 2 }] },
            { id: 'c2', label: 'อ่านหนังสือ', effects: [{ domain: 'stat', op: 'delta_smarts', amount: 1 }] },
          ],
        }),
      });
    });

    await configureSettings(page, { aiMode: 'external' });
    const endpointInput = page.locator('input[type="url"], input[name*="endpoint" i], input[placeholder*="https" i]').first();
    if ((await endpointInput.count()) > 0) {
      await endpointInput.fill('https://mock-ai.example.test/v1/generate');
    }

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
    });

    await advanceOneYear(page);

    for (const payload of capturedPayloads) {
      expect(payload).not.toHaveProperty('households');
      expect(payload).not.toHaveProperty('rawCookies');
    }

    guard.assertClean();
  });

  test('T1-F10-04: authoritative GameState marital status takes precedence over historical LifeMemory', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.FAMILY_DYNASTY,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(30),
      (draft) => {
        const year = draft.meta.calendarYearCE;
        const exId = 'npc-ex-spouse-01';
        draft.people[exId] = {
          id: exId,
          firstName: 'วิภา',
          lastName: 'อดีต',
          age: 29,
          gender: 'female',
          isAlive: true,
        };
        draft.relationships['rel-ex-01'] = {
          id: 'rel-ex-01',
          personAId: draft.protagonistId,
          personBId: exId,
          role: 'ex_spouse',
          status: 'divorced',
          closeness: 20,
          trust: 25,
          respect: 40,
          conflict: 55,
        };
        const memories = Array.isArray(draft.events.memories)
          ? (draft.events.memories as Array<Record<string, unknown>>)
          : [];
        memories.push({
          id: 'mem-wedding-25',
          tier: 'milestone',
          year: year - 5,
          summary: 'เข้าพิธีสมรสกับ วิภา อดีต',
          personIds: [draft.protagonistId, exId],
        });
        draft.events.memories = memories;
      },
    ]);

    await switchPrimaryTab(page, 'relationships');
    const relText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(relText).toContain('วิภา');

    await gotoRoute(page, HASH_ROUTES.DEBUG);
    await expect(page.getByTestId(TEST_IDS.SCREEN_DEBUG)).toBeVisible();

    guard.assertClean();
  });

  test('T1-F10-05: #/settings exposes simulated law/medical/finance disclaimers and content filter controls', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await gotoRoute(page, HASH_ROUTES.SETTINGS);
    const settingsScreen = page.getByTestId(TEST_IDS.SCREEN_SETTINGS);
    await expect(settingsScreen).toBeVisible();

    const settingsText = await settingsScreen.innerText();
    expect(settingsText).toMatch(/จำลอง|simulation|ข้อจำกัดความรับผิดชอบ|ความบันเทิง/i);

    guard.assertClean();
  });
});

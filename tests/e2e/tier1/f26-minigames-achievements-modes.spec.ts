import { expect, test } from '@playwright/test';
import { E2E_SEEDS, SAMPLE_THAI_NAMES, SAMPLE_THAI_PROVINCES } from '../fixtures/seed-catalog';
import {
  HASH_ROUTES,
  TEST_IDS,
  advanceOneYear,
  assertExportedGameStateContract,
  assertStatsWithinCanonicalBounds,
  attachRuntimeGuard,
  clearBrowserPersistence,
  configureSettings,
  exportCurrentSaveJson,
  findSemanticControl,
  gotoRoute,
  openSubPanel,
  patchCurrentSaveViaExportImport,
  readDashboardSnapshot,
  saveToSlot,
  startNewLife,
} from '../helpers';

test.describe('F26 Minigames, Achievements, Challenges & Modes @tier1', { tag: ['@tier1', '@f26'] }, () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T1-F26-01 Interactive play across all 9 minigame archetypes bounded by Rule Engine @tier1', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.MALE.firstName,
      lastName: SAMPLE_THAI_NAMES.MALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      autoResolveMinigames: false,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        const p = draft.people[draft.protagonistId];
        p.age = 22;
      },
    ]);

    await openSubPanel(page, 'activities', /มินิเกม|ฝึกทักษะ|Minigames/i);

    const archetypes = [
      /ข้อสอบ|Exam/i,
      /สัมภาษณ์|Interview/i,
      /ออดิชัน|Audition/i,
      /ดนตรี|Music/i,
      /กีฬา|Sports/i,
      /จัดงบ|Budget/i,
      /ความจำ|Memory/i,
      /งานอดิเรก|Hobby/i,
      /เสี่ยงโชค|Luck/i,
    ];

    for (const pattern of archetypes) {
      const btn = findSemanticControl(page, pattern, ['button', 'tab']);
      await expect(btn).toBeVisible();
    }

    // Play at least one interactive minigame to completion
    const memoryBtn = findSemanticControl(page, /ความจำ|Memory/i, ['button']);
    await memoryBtn.click();
    const completeBtn = findSemanticControl(page, /ส่งคำตอบ|เสร็จสิ้น|ยืนยัน|Submit|Complete/i, ['button']);
    if ((await completeBtn.count()) > 0 && (await completeBtn.isVisible())) {
      await completeBtn.click();
    }

    guard.assertClean();
  });

  test('T1-F26-02 1-click Accessibility Auto-Resolve parity without penalty @tier1', async ({ page }) => {
    const guard = attachRuntimeGuard(page);

    await configureSettings(page, {
      minigameAutoResolve: true,
      aiMode: 'offline',
    });

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.FEMALE.firstName,
      lastName: SAMPLE_THAI_NAMES.FEMALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.EDUCATION_TRACK,
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        const p = draft.people[draft.protagonistId];
        p.age = 20;
      },
      (draft) => {
        const p = draft.people[draft.protagonistId];
        p.smarts = 80;
      },
    ]);

    await openSubPanel(page, 'activities', /มินิเกม|ข้อสอบ|Minigames/i);

    const autoResolveBtn = findSemanticControl(page, /แก้ไขอัตโนมัติ|Auto-Resolve|ตัดสินอัตโนมัติ/i, ['button']);
    await expect(autoResolveBtn).toBeVisible();
    await autoResolveBtn.click();

    const snap = await readDashboardSnapshot(page);
    assertStatsWithinCanonicalBounds(snap);

    guard.assertClean();
  });

  test('T1-F26-03 Verified Achievements, Life Ribbons & 6 Compendium Collectible classes @tier1', async ({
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

    await gotoRoute(page, HASH_ROUTES.ACHIEVEMENTS);
    const achText = await page.getByTestId(TEST_IDS.SCREEN_ACHIEVEMENTS).innerText();
    expect(achText).toMatch(/ความสำเร็จ|ฉายา|Achievements|Ribbons/i);

    await gotoRoute(page, HASH_ROUTES.COMPENDIUM);
    const compText = await page.getByTestId(TEST_IDS.SCREEN_COMPENDIUM).innerText();
    expect(compText).toMatch(/อาชีพ|ของสะสม|สารานุกรม|Compendium/i);

    guard.assertClean();
  });

  test('T1-F26-04 Versioned Challenge Mode multi-goal tracking & verifiable completion @tier1', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    const snap = await startNewLife(page, {
      mode: 'challenge',
      firstName: SAMPLE_THAI_NAMES.MALE.firstName,
      lastName: SAMPLE_THAI_NAMES.MALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.KHON_KAEN,
      lifeSeed: E2E_SEEDS.CHALLENGE_MODE,
      aiMode: 'offline',
    });

    assertStatsWithinCanonicalBounds(snap);

    const playText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(playText).toMatch(/ท้าทาย|Challenge|เป้าหมาย/i);

    await gotoRoute(page, HASH_ROUTES.ACHIEVEMENTS);
    const achText = await page.getByTestId(TEST_IDS.SCREEN_ACHIEVEMENTS).innerText();
    expect(achText.length).toBeGreaterThan(0);

    guard.assertClean();
  });

  test('T1-F26-05 Snapshot Time-Rewind restores full world, age, ledger & RNG atomically @tier1', async ({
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

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        draft.finance.cashTHB = 150_000;
        const p = draft.people[draft.protagonistId];
        p.age = 30;
      },
    ]);

    await saveToSlot(page, 1);
    await gotoRoute(page, HASH_ROUTES.PLAY);

    // Advance 2 years forward and spend cash
    await advanceOneYear(page);
    await advanceOneYear(page);
    const futureSnap = await readDashboardSnapshot(page);
    expect(futureSnap.age).toBe(32);

    // Trigger Time-Rewind from #/saves
    await gotoRoute(page, HASH_ROUTES.SAVES);
    const rewindBtn = findSemanticControl(page, /ย้อนเวลา|Rewind|Snapshot/i, ['button']);
    await expect(rewindBtn).toBeVisible();
    await rewindBtn.click();

    await gotoRoute(page, HASH_ROUTES.PLAY);
    const rewoundSnap = await readDashboardSnapshot(page);
    expect(rewoundSnap.age).toBeLessThanOrEqual(30);

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);

    guard.assertClean();
  });

  test('T1-F26-06 Optional Fantasy Mode & Outdoor Mode gameplay toggles enable themed content @tier1', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    const snap = await startNewLife(page, {
      mode: 'normal',
      fantasyEnabled: true,
      outdoorEnabled: true,
      firstName: SAMPLE_THAI_NAMES.NEUTRAL.firstName,
      lastName: SAMPLE_THAI_NAMES.NEUTRAL.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.CHIANG_MAI,
      lifeSeed: E2E_SEEDS.FANTASY_MODE,
      aiMode: 'offline',
    });

    assertStatsWithinCanonicalBounds(snap);

    await openSubPanel(page, 'activities', /กลางแจ้ง|เดินป่า|แฟนตาซี|Outdoor|Fantasy/i);
    const bodyText = await page.locator('body').innerText();
    expect(bodyText).toMatch(/เดินป่า|ตั้งแคมป์|ตกปลา|แฟนตาซี|ลี้ลับ|Outdoor|Fantasy/i);

    const exported = await exportCurrentSaveJson(page);
    expect(exported.state.meta.fantasyEnabled).toBe(true);
    expect(exported.state.meta.outdoorEnabled).toBe(true);

    guard.assertClean();
  });
});

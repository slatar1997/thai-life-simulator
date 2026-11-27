import { expect, test } from '@playwright/test';

test('playable UI loads, customizes new life, advances years, resolves events, plays minigame, switches tabs, saves/loads', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  await page.goto('./');
  await expect(page.getByText('พ.ศ.').first()).toBeVisible();
  await expect(page.getByRole('button', { name: /\+1 ปี/ })).toBeVisible();

  // Test New Life Modal
  await page.getByRole('button', { name: 'ชีวิตใหม่', exact: true }).click();
  await expect(page.getByText('เริ่มต้นชีวิตใหม่ในประเทศไทย')).toBeVisible();
  await page.getByPlaceholder('เช่น สมชาย').fill('ทดสอบ');
  await page.getByRole('button', { name: 'เริ่มชีวิตใหม่', exact: true }).click();
  await expect(page.getByRole('heading', { name: /ทดสอบ/ })).toBeVisible();

  // Advance years & resolve event modals
  let resolvedEvents = 0;
  for (let i = 0; i < 8; i++) {
    const nextBtn = page.getByRole('button', { name: /\+1 ปี/ });
    if (await nextBtn.isEnabled()) await nextBtn.click();
    while (await page.getByRole('dialog').isVisible().catch(() => false)) {
      await page.getByRole('dialog').locator('button:not([disabled])').first().click();
      resolvedEvents++;
    }
  }
  expect(resolvedEvents).toBeGreaterThan(0);

  // Switch across all 6 tabs and play a minigame
  for (const label of ['ครอบครัว', 'เรียน/อาชีพ', 'การเงิน', 'สุขภาพ/เมือง', 'ธุรกิจ/มินิเกม']) {
    await page.getByRole('button', { name: label, exact: true }).click();
  }
  await expect(page.getByText('มินิเกม (9 ประเภท)')).toBeVisible();
  await page.getByRole('button', { name: /ทดสอบความจำ/ }).click();
  await expect(page.getByText(/เล่นมินิเกม/)).toBeVisible();

  await page.getByRole('button', { name: 'ชีวิต', exact: true }).click();
  await expect(page.getByText('บันทึกชีวิต (Life Log)')).toBeVisible();

  // Dark mode toggle
  await page.getByRole('button', { name: 'มืด', exact: true }).click();
  await expect(page.getByRole('button', { name: 'สว่าง', exact: true })).toBeVisible();

  // Save & Load
  await page.getByRole('button', { name: 'บันทึก', exact: true }).click();
  await expect(page.getByText('บันทึกเกมลง Slot 1 เรียบร้อยแล้ว')).toBeVisible();
  await page.getByRole('button', { name: 'โหลด', exact: true }).click();
  await expect(page.getByText('โหลดเกมจาก Slot 1 เรียบร้อยแล้ว')).toBeVisible();

  expect(errors).toEqual([]);
});

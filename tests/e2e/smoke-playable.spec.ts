import { expect, test } from '@playwright/test';

test('playable UI: auto-enrolls school, study_hard works, Thai job names (no raw Cxx-xx IDs), events, minigames, save/load', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  await page.goto('./');
  await expect(page.getByText('พ.ศ.').first()).toBeVisible();

  // Advance 5 years to age 5 (kindergarten auto-enrolled at age 3)
  let resolvedEvents = 0;
  const advanceYears = async (n: number) => {
    for (let i = 0; i < n; i++) {
      const nextBtn = page.getByRole('button', { name: /\+1 ปี/ });
      if (await nextBtn.isEnabled()) await nextBtn.click();
      while (await page.getByRole('dialog').isVisible().catch(() => false)) {
        await page.getByRole('dialog').locator('button:not([disabled])').first().click();
        resolvedEvents++;
      }
    }
  };

  await advanceYears(5);
  expect(resolvedEvents).toBeGreaterThan(0);

  // Check เรียน/อาชีพ tab: must be auto-enrolled and ตั้งใจเรียน must work
  await page.getByRole('button', { name: 'เรียน/อาชีพ', exact: true }).click();
  await expect(page.getByText(/ระดับอนุบาล/)).toBeVisible();
  await page.getByRole('button', { name: /ตั้งใจเรียน/ }).click();
  await expect(page.getByText(/ไม่พบ|ไม่ได้ลงทะเบียน|ไม่รองรับ/)).toHaveCount(0);

  // Advance to age 18 and verify no raw Cxx-xx IDs in job buttons
  await advanceYears(13);
  const careerText = await page.locator('main').innerText();
  expect(careerText).not.toMatch(/สมัคร C\d{2}-\d{2}/);

  // Switch tabs, play minigame, save & load
  await page.getByRole('button', { name: 'ธุรกิจ/มินิเกม', exact: true }).click();
  await page.getByRole('button', { name: /ทดสอบความจำ/ }).click();
  await page.getByRole('button', { name: '2025' }).click();
  await expect(page.getByText(/เล่นมินิเกม/)).toBeVisible();

  await page.getByRole('button', { name: 'บันทึก', exact: true }).click();
  await expect(page.getByText('บันทึกเกมลง Slot 1 เรียบร้อยแล้ว')).toBeVisible();
  await page.getByRole('button', { name: 'โหลด', exact: true }).click();
  await expect(page.getByText('โหลดเกมจาก Slot 1 เรียบร้อยแล้ว')).toBeVisible();

  expect(errors).toEqual([]);
});

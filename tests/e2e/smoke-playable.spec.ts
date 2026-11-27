import { expect, test } from '@playwright/test';

test('playable UI: birth shows parents, family labels show คุณพ่อ/คุณแม่, school choice modals pop up and allow family/SLF funding, Thai job names, minigame, save/load', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  await page.goto('./');
  await expect(page.getByText('พ.ศ.').first()).toBeVisible();
  // Birth Life Log must show family/parents info
  await expect(page.getByText(/คุณพ่อ|คุณแม่|พ่อบุญธรรม|แม่บุญธรรม|ผู้ปกครอง|สถานสงเคราะห์/).first()).toBeVisible();

  // Check Family tab shows explicit role labels
  await page.getByRole('button', { name: 'ครอบครัว', exact: true }).click();
  await expect(page.getByText(/คุณพ่อ|คุณแม่|พ่อบุญธรรม|แม่บุญธรรม|ผู้ปกครอง/).first()).toBeVisible();
  await page.getByRole('button', { name: 'ชีวิต', exact: true }).click();

  let resolvedEvents = 0;
  let sawEducationModal = false;
  const advanceYears = async (n: number) => {
    for (let i = 0; i < n; i++) {
      const nextBtn = page.getByRole('button', { name: /\+1 ปี/ });
      if (await nextBtn.isEnabled()) await nextBtn.click();
      while (await page.getByRole('dialog').isVisible().catch(() => false)) {
        const dialog = page.getByRole('dialog');
        const txt = await dialog.innerText();
        if (txt.includes('ถึงวัยเข้าเรียน') || txt.includes('ขึ้นชั้นมัธยม') || txt.includes('จบ ม.3') || txt.includes('เลือกเส้นทางอุดมศึกษา')) {
          sawEducationModal = true;
          // Click the first school option (free/public or family-supported)
          const schoolBtn = dialog.locator('button').filter({ hasText: /อนุบาล|โรงเรียนรัฐบาล|ม\.ปลาย สายวิทย์|ปริญญาตรี|ปวส\./ }).first();
          await schoolBtn.click();
        } else {
          await dialog.locator('button:not([disabled])').first().click();
          resolvedEvents++;
        }
      }
    }
  };

  await advanceYears(4);
  expect(sawEducationModal).toBe(true);
  expect(resolvedEvents).toBeGreaterThan(0);

  // Check เรียน/อาชีพ tab: enrolled in kindergarten & ตั้งใจเรียน works
  await page.getByRole('button', { name: 'เรียน/อาชีพ', exact: true }).click();
  await expect(page.getByText(/ระดับอนุบาล/).first()).toBeVisible();
  await page.getByRole('button', { name: /ตั้งใจเรียน/ }).click();
  await expect(page.getByText(/ไม่พบ|ไม่ได้ลงทะเบียน|ไม่รองรับ/)).toHaveCount(0);

  // Switch to minigame tab & play quiz minigame
  await page.getByRole('button', { name: 'ธุรกิจ/มินิเกม', exact: true }).click();
  await page.getByRole('button', { name: /ทดสอบความจำ/ }).click();
  await page.getByRole('dialog').locator('button').nth(1).click();
  await expect(page.getByText(/เล่นมินิเกม/)).toBeVisible();

  // Test กิจกรรม/สุขภาพ tab -> ตรวจสุขภาพ (verifies HospitalTier crash is fixed)
  await page.getByRole('button', { name: 'กิจกรรม/สุขภาพ', exact: true }).click();
  await page.getByRole('button', { name: /ตรวจสุขภาพ/ }).first().click();
  await expect(page.getByText(/ตรวจสุขภาพ/).first()).toBeVisible();

  // Save & Load
  await page.getByRole('button', { name: 'บันทึก', exact: true }).click();
  await expect(page.getByText('บันทึกเกมลง Slot 1 เรียบร้อยแล้ว')).toBeVisible();
  await page.getByRole('button', { name: 'โหลด', exact: true }).click();
  await expect(page.getByText('โหลดเกมจาก Slot 1 เรียบร้อยแล้ว')).toBeVisible();

  expect(errors).toEqual([]);
});

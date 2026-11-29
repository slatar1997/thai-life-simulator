import { expect, test } from '@playwright/test';

test('playable BitLife UI: birth, family, age up, school modal, career/politics/mafia/monastic, finance/market/tax/empire, activities/minigame, god mode, time machine, save/load', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  await page.goto('./');
  await expect(page.getByText('พ.ศ.').first()).toBeVisible();
  await expect(page.getByText(/คุณพ่อ|คุณแม่|พ่อบุญธรรม|แม่บุญธรรม|ผู้ปกครอง|สถานสงเคราะห์/).first()).toBeVisible();

  // Check Family sheet + Pet shop
  await page.getByRole('button', { name: 'ครอบครัว', exact: true }).click();
  await expect(page.getByText(/คุณพ่อ|คุณแม่|พ่อบุญธรรม|แม่บุญธรรม|ผู้ปกครอง/).first()).toBeVisible();
  await page.getByRole('button', { name: 'ปิด', exact: true }).click();

  let sawEducationModal = false;
  const advanceYears = async (n: number) => {
    for (let i = 0; i < n; i++) {
      const nextBtn = page.getByRole('button', { name: '+1 ปี (อายุถัดไป)' });
      if (await nextBtn.isEnabled()) await nextBtn.click();
      while (await page.getByRole('dialog').isVisible().catch(() => false)) {
        const dialog = page.getByRole('dialog').last();
        const txt = await dialog.innerText();
        if (txt.includes('ถึงวัยเข้าเรียน') || txt.includes('ขึ้นชั้นมัธยม') || txt.includes('จบ ม.3') || txt.includes('เลือกคณะ') || txt.includes('เรียนจบ ป.ตรี')) {
          sawEducationModal = true;
          const schoolBtn = dialog.locator('button').filter({ hasText: /อนุบาล|โรงเรียนรัฐบาล|ม\.ปลาย|ปริญญาตรี|ปวส\.|ปริญญาโท/ }).first();
          await schoolBtn.click();
        } else {
          await dialog.locator('button:not([disabled])').first().click();
        }
      }
    }
  };

  await advanceYears(4);
  expect(sawEducationModal).toBe(true);
  await expect(page.getByRole('banner').getByText(/พ\.ศ\. 2547/)).toBeVisible();

  // Check Time Machine button
  await page.getByRole('button', { name: 'Time Machine' }).click();
  await expect(page.getByText(/ย้อนเวลากลับไป/).first()).toBeVisible();

  // Check God Mode modal
  await page.getByRole('button', { name: 'God Mode' }).click();
  await page.getByRole('button', { name: /ปรับสถานะเต็ม 100%/ }).click();
  await expect(page.getByText(/God Mode/).first()).toBeVisible();

  // Check เรียน/อาชีพ sheet + Politics/Mafia/Monastic sub-tabs
  await page.getByRole('button', { name: 'เรียน/อาชีพ', exact: true }).click();
  await page.getByRole('button', { name: /การเมือง\/นายกฯ/ }).click();
  await expect(page.getByText('ลงสมัครรับตำแหน่ง', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /มาเฟีย\/ใต้ดิน/ }).click();
  await page.getByRole('button', { name: /บวช\/เส้นทางธรรม/ }).click();
  await page.getByRole('button', { name: 'ปิด', exact: true }).click();

  // Check การเงิน sheet + Market + Tax/Launder + Empire sub-tabs
  await page.getByRole('button', { name: 'การเงิน', exact: true }).click();
  await expect(page.getByText(/ฝาก-ถอนเงินธนาคาร/).first()).toBeVisible();
  await page.getByRole('button', { name: /หุ้น\/คริปโต/ }).click();
  await expect(page.getByText(/มูลค่าพอร์ตลงทุนรวม/).first()).toBeVisible();
  await page.getByRole('button', { name: /ภาษี\/ฟอกเงิน/ }).click();
  await expect(page.getByText(/สรุปภาษีเงินได้/).first()).toBeVisible();
  await page.getByRole('button', { name: /ตลาดมืด\/ลัทธิ\/บ่อน/ }).click();
  await expect(page.getByText(/พิพิธภัณฑ์ส่วนตัว/).first()).toBeVisible();
  await page.getByRole('button', { name: 'ปิด', exact: true }).click();

  // Check กิจกรรม sheet -> สุขภาพ -> ตรวจสุขภาพ + ธุรกิจ/มินิเกม
  await page.getByRole('button', { name: /กิจกรรม/ }).click();
  await page.getByRole('button', { name: /ตรวจสุขภาพ/ }).first().click();
  await page.getByRole('button', { name: '🎮 ธุรกิจ/มินิเกม' }).click();
  await page.getByRole('button', { name: /ทดสอบความจำ/ }).click();
  await page.getByRole('dialog').last().locator('button').nth(1).click();
  await page.getByRole('button', { name: 'ปิด', exact: true }).click();

  // Menu -> Save & Load
  await page.getByRole('button', { name: 'เมนู', exact: true }).click();
  await page.getByRole('button', { name: /บันทึก/ }).first().click();
  await expect(page.getByText('บันทึกเกมลง Slot 1 เรียบร้อยแล้ว')).toBeVisible();
  await page.getByRole('button', { name: 'เมนู', exact: true }).click();
  await page.getByRole('button', { name: /โหลด/ }).first().click();
  await expect(page.getByText('โหลดเกมจาก Slot 1 เรียบร้อยแล้ว')).toBeVisible();

  // Reload prompts before resuming a saved life.
  await page.reload();
  const resumePrompt = page.getByRole('dialog', { name: 'เล่นต่อจากเซฟเดิมไหม?' });
  await expect(resumePrompt).toBeVisible();
  await expect(page.getByRole('button', { name: '+1 ปี (อายุถัดไป)' })).toHaveCount(0);
  await resumePrompt.getByRole('button', { name: /เล่นต่อ Slot 1/ }).click();
  await expect(resumePrompt).toBeHidden();
  await expect(page.getByText('โหลดเกมจาก Slot 1 เรียบร้อยแล้ว')).toBeVisible();

  await page.reload();
  const deleteButton = resumePrompt.getByRole('button', { name: /ลบเซฟ Slot 1/ });
  page.once('dialog', (dialog) => dialog.dismiss());
  await deleteButton.click();
  await expect(deleteButton).toBeVisible();

  page.once('dialog', (dialog) => dialog.accept());
  await deleteButton.click();
  await expect(resumePrompt).toBeHidden();
  await page.reload();
  await expect(page.getByRole('button', { name: '+1 ปี (อายุถัดไป)' })).toBeVisible();
  await expect(resumePrompt).toBeHidden();

  expect(errors).toEqual([]);
});

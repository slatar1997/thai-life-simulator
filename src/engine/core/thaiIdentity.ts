import type { Person } from '../../domain/index.ts';

export const THAI_GIVEN_NAMES_MALE = [
  'กิตติพงษ์', 'ณัฐพล', 'ธนากร', 'ปิยะ', 'ภูมิ', 'วรากร', 'สมชาย', 'สุรชัย', 'อานนท์', 'เอกชัย',
  'ชนาธิป', 'ธีรภัทร', 'นพดล', 'พีรพล', 'ภาคิน', 'รชต', 'ศิริชัย', 'อธิป', 'จิรายุ', 'ธนวัฒน์',
] as const;

export const THAI_GIVEN_NAMES_FEMALE = [
  'กนกวรรณ', 'ชุติมา', 'ณัฐธิดา', 'ธิดารัตน์', 'นภา', 'ปวีณา', 'พรทิพย์', 'พิมพ์ชนก', 'มณีรัตน์', 'ศิริพร',
  'สุภาพร', 'อรุณี', 'กัญญา', 'จิราพร', 'ดารารัตน์', 'นันทนา', 'เบญจมาศ', 'พัชรา', 'ลลิตา', 'อัญชลี',
] as const;

export const THAI_GIVEN_NAMES_NEUTRAL = [
  'ต้นน้ำ', 'สายลม', 'ฟ้าใส', 'ใบเฟิร์น', 'น้ำหนึ่ง', 'ตะวัน', 'ปลายฟ้า', 'มีน', 'พราว', 'ขุนเขา',
  'นับดาว', 'แสงเหนือ', 'ไท', 'ขวัญ', 'กานต์', 'ปัน', 'พลอย', 'ณิชา', 'ธีร์', 'ภีม',
] as const;

export const THAI_SURNAMES = [
  'ใจดี', 'สุขสันต์', 'ศรีสุข', 'รักไทย', 'วงศ์สวัสดิ์', 'เจริญสุข', 'บุญมี', 'ทองคำ', 'มั่นคง', 'พงษ์ไพบูลย์',
  'รัตนากร', 'วัฒนากูล', 'แสงจันทร์', 'รุ่งเรือง', 'สุวรรณภูมิ', 'พิทักษ์ไทย', 'อัครเดช', 'กิตติคุณ', 'นรเศรษฐ์', 'จันทรัตน์',
] as const;

export function sanitizeThaiUserText(input: string, maxLen = 60): string {
  // Remove ASCII control characters (0x00-0x1F, 0x7F) and normalize Unicode NFC
  let cleaned = '';
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    if ((code >= 0 && code <= 31) || code === 127) continue;
    cleaned += input[i];
  }
  return cleaned.trim().normalize('NFC').slice(0, maxLen);
}

export function getThaiTitle(
  genderIdentity: Person['genderIdentity'],
  age: number,
  marriedTitlePreference: 'miss' | 'mrs' | 'neutral' = 'miss',
): string {
  if (age < 15) {
    if (genderIdentity === 'male' || genderIdentity === 'trans_male') return 'ด.ช.';
    if (genderIdentity === 'female' || genderIdentity === 'trans_female') return 'ด.ญ.';
    return 'คุณ';
  }
  if (genderIdentity === 'male' || genderIdentity === 'trans_male') return 'นาย';
  if (genderIdentity === 'female' || genderIdentity === 'trans_female') {
    if (marriedTitlePreference === 'mrs') return 'นาง';
    if (marriedTitlePreference === 'neutral') return 'คุณ';
    return 'น.ส.';
  }
  return 'คุณ';
}

export function getDefaultPronounCode(
  genderIdentity: Person['genderIdentity'],
): Person['pronounCode'] {
  if (genderIdentity === 'male' || genderIdentity === 'trans_male') return 'phom';
  if (genderIdentity === 'female' || genderIdentity === 'trans_female') return 'chan';
  return 'rao';
}

export function formatThaiFullName(person: Pick<Person, 'firstNameTH' | 'lastNameTH' | 'genderIdentity' | 'age'>): string {
  const title = getThaiTitle(person.genderIdentity, person.age);
  return `${title}${person.firstNameTH} ${person.lastNameTH}`.trim();
}

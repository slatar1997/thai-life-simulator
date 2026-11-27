import type { SocioeconomicTier } from '../engine/core/statsAndPersonality.ts';

export interface FamilyOccupationDef {
  occupationTH: string;
  /** น้ำหนักการสุ่มภายในชั้นฐานะ */
  weight: number;
  /** รายได้ต่อปี (บาท) ช่วง min–max */
  incomeTHB: [number, number];
  /** เงินสดสะสมของผู้ปกครอง (บาท) ช่วง min–max */
  cashTHB: [number, number];
  /** ตำแหน่งระดับสูง/การเมือง (ใช้แสดงผลพิเศษ) */
  prestige?: boolean;
}

export const FAMILY_OCCUPATIONS_BY_TIER: Record<SocioeconomicTier, readonly FamilyOccupationDef[]> = {
  destitute: [
    { occupationTH: 'ไม่มีงานประจำ / รับจ้างรายวันไม่แน่นอน', weight: 5, incomeTHB: [24000, 60000], cashTHB: [0, 800] },
    { occupationTH: 'เก็บของเก่าขาย', weight: 3, incomeTHB: [30000, 70000], cashTHB: [0, 600] },
    { occupationTH: 'ขอทาน / ไร้ที่อยู่ประจำ', weight: 1, incomeTHB: [6000, 24000], cashTHB: [0, 200] },
    { occupationTH: 'กรรมกรก่อสร้างรายวัน', weight: 3, incomeTHB: [50000, 90000], cashTHB: [0, 1500] },
  ],
  poor: [
    { occupationTH: 'เกษตรกรรายย่อย (ทำนา/ทำไร่)', weight: 6, incomeTHB: [60000, 130000], cashTHB: [500, 8000] },
    { occupationTH: 'แม่บ้าน / รับจ้างทั่วไป', weight: 4, incomeTHB: [70000, 120000], cashTHB: [300, 6000] },
    { occupationTH: 'คนงานโรงงาน', weight: 4, incomeTHB: [100000, 170000], cashTHB: [1000, 12000] },
    { occupationTH: 'แม่ค้าหาบเร่/ขายของริมทาง', weight: 3, incomeTHB: [70000, 140000], cashTHB: [500, 9000] },
    { occupationTH: 'พนักงานขับรถรับจ้าง/วินมอเตอร์ไซค์', weight: 3, incomeTHB: [90000, 160000], cashTHB: [500, 9000] },
    { occupationTH: 'แม่บ้านทำความสะอาด', weight: 2, incomeTHB: [80000, 130000], cashTHB: [300, 7000] },
  ],
  working_class: [
    { occupationTH: 'พนักงานบริษัทเอกชนระดับปฏิบัติการ', weight: 5, incomeTHB: [150000, 260000], cashTHB: [5000, 40000] },
    { occupationTH: 'พนักงานโรงงาน/หัวหน้าไลน์ผลิต', weight: 4, incomeTHB: [150000, 250000], cashTHB: [4000, 35000] },
    { occupationTH: 'เจ้าของร้านค้า/ร้านอาหารเล็กๆ', weight: 4, incomeTHB: [150000, 320000], cashTHB: [8000, 70000] },
    { occupationTH: 'ช่างซ่อมรถ / ช่างไฟ / ช่างประปา', weight: 3, incomeTHB: [160000, 280000], cashTHB: [5000, 45000] },
    { occupationTH: 'คนขับรถบรรทุก/แท็กซี่', weight: 3, incomeTHB: [150000, 270000], cashTHB: [4000, 40000] },
    { occupationTH: 'เกษตรกรเจ้าของที่ดินเอง', weight: 3, incomeTHB: [140000, 300000], cashTHB: [8000, 80000] },
    { occupationTH: 'ลูกจ้างภาครัฐ / พนักงานราชการ', weight: 2, incomeTHB: [150000, 240000], cashTHB: [6000, 50000] },
  ],
  middle_class: [
    { occupationTH: 'ข้าราชการระดับปฏิบัติการ/ชำนาญการ', weight: 5, incomeTHB: [260000, 480000], cashTHB: [30000, 250000] },
    { occupationTH: 'ครู/อาจารย์', weight: 5, incomeTHB: [300000, 520000], cashTHB: [30000, 220000] },
    { occupationTH: 'พยาบาล/เจ้าหน้าที่สาธารณสุข', weight: 3, incomeTHB: [300000, 520000], cashTHB: [30000, 200000] },
    { occupationTH: 'วิศวกร/โปรแกรมเมอร์บริษัทเอกชน', weight: 4, incomeTHB: [360000, 720000], cashTHB: [50000, 400000] },
    { occupationTH: 'เจ้าของกิจการ SME', weight: 4, incomeTHB: [350000, 800000], cashTHB: [80000, 500000] },
    { occupationTH: 'ตำรวจ/ทหารชั้นประทวน-สัญญาบัตรต้น', weight: 3, incomeTHB: [280000, 480000], cashTHB: [30000, 220000] },
    { occupationTH: 'นักบัญชี/พนักงานธนาคาร', weight: 3, incomeTHB: [320000, 600000], cashTHB: [40000, 300000] },
    { occupationTH: 'ผู้ใหญ่บ้าน/กำนัน', weight: 1, incomeTHB: [200000, 400000], cashTHB: [30000, 250000], prestige: true },
  ],
  upper_middle: [
    { occupationTH: 'แพทย์/ทันตแพทย์/เภสัชกร', weight: 5, incomeTHB: [900000, 2200000], cashTHB: [300000, 2500000] },
    { occupationTH: 'ผู้บริหารบริษัทเอกชน/ผู้จัดการอาวุโส', weight: 5, incomeTHB: [1000000, 2500000], cashTHB: [400000, 3000000] },
    { occupationTH: 'ทนายความ/อัยการ', weight: 3, incomeTHB: [800000, 2000000], cashTHB: [300000, 2500000] },
    { occupationTH: 'ผู้พิพากษา', weight: 2, incomeTHB: [900000, 1800000], cashTHB: [300000, 2000000], prestige: true },
    { occupationTH: 'นายอำเภอ / ปลัดจังหวัด', weight: 2, incomeTHB: [700000, 1300000], cashTHB: [250000, 1800000], prestige: true },
    { occupationTH: 'นายกเทศมนตรี / นายก อบจ.', weight: 2, incomeTHB: [800000, 2000000], cashTHB: [400000, 3000000], prestige: true },
    { occupationTH: 'ตำรวจระดับพันตำรวจเอก-พลตำรวจตรี', weight: 2, incomeTHB: [800000, 1500000], cashTHB: [300000, 2500000], prestige: true },
    { occupationTH: 'เจ้าของโรงงาน/ธุรกิจครอบครัวขนาดกลาง', weight: 4, incomeTHB: [1200000, 3500000], cashTHB: [800000, 6000000] },
    { occupationTH: 'วิศวกรโยธา/สถาปนิกอาวุโส', weight: 3, incomeTHB: [800000, 1800000], cashTHB: [300000, 2500000] },
  ],
  wealthy: [
    { occupationTH: 'ผู้ว่าราชการจังหวัด', weight: 5, incomeTHB: [1500000, 3000000], cashTHB: [2000000, 15000000], prestige: true },
    { occupationTH: 'สมาชิกสภาผู้แทนราษฎร (ส.ส.)', weight: 6, incomeTHB: [1800000, 4500000], cashTHB: [3000000, 30000000], prestige: true },
    { occupationTH: 'วุฒิสมาชิก (ส.ว.)', weight: 2, incomeTHB: [1800000, 3500000], cashTHB: [3000000, 25000000], prestige: true },
    { occupationTH: 'เจ้าของโรงแรม/รีสอร์ต/ห้างสรรพสินค้า', weight: 6, incomeTHB: [4000000, 15000000], cashTHB: [10000000, 80000000] },
    { occupationTH: 'นายพลทหาร/ตำรวจ (พลตำรวจโท-พลเอก)', weight: 4, incomeTHB: [1500000, 3500000], cashTHB: [3000000, 25000000], prestige: true },
    { occupationTH: 'ศัลยแพทย์ชื่อดัง/เจ้าของโรงพยาบาลเอกชน', weight: 4, incomeTHB: [4000000, 12000000], cashTHB: [8000000, 60000000] },
    { occupationTH: 'อธิบดี/ปลัดกระทรวง', weight: 3, incomeTHB: [1500000, 2800000], cashTHB: [2500000, 20000000], prestige: true },
    { occupationTH: 'ประธานศาลฎีกา/ผู้พิพากษาอาวุโส', weight: 1, incomeTHB: [1500000, 2800000], cashTHB: [3000000, 20000000], prestige: true },
    { occupationTH: 'รัฐมนตรี', weight: 2, incomeTHB: [3000000, 8000000], cashTHB: [10000000, 120000000], prestige: true },
    { occupationTH: 'เจ้าของธุรกิจส่งออกขนาดใหญ่', weight: 5, incomeTHB: [6000000, 25000000], cashTHB: [20000000, 150000000] },
    { occupationTH: 'นักการเมืองท้องถิ่นเจ้าพ่อ/ผู้มีอิทธิพลประจำจังหวัด', weight: 2, incomeTHB: [3000000, 12000000], cashTHB: [10000000, 90000000], prestige: true },
  ],
  billionaire_heir: [
    { occupationTH: 'ประธานกรรมการกลุ่มบริษัทมหาชน', weight: 6, incomeTHB: [50000000, 400000000], cashTHB: [300000000, 5000000000] },
    { occupationTH: 'นายกรัฐมนตรี', weight: 2, incomeTHB: [6000000, 30000000], cashTHB: [100000000, 2000000000], prestige: true },
    { occupationTH: 'รองนายกรัฐมนตรี/รัฐมนตรีว่าการกระทรวง', weight: 2, incomeTHB: [5000000, 25000000], cashTHB: [100000000, 1500000000], prestige: true },
    { occupationTH: 'ผู้นำตระกูลอสังหาริมทรัพย์ระดับประเทศ', weight: 5, incomeTHB: [80000000, 500000000], cashTHB: [500000000, 8000000000] },
    { occupationTH: 'เจ้าของกลุ่มธุรกิจค้าปลีก/พลังงานข้ามชาติ', weight: 5, incomeTHB: [100000000, 800000000], cashTHB: [800000000, 10000000000] },
    { occupationTH: 'ผู้บัญชาการทหารสูงสุด / ผู้บัญชาการตำรวจแห่งชาติ', weight: 1, incomeTHB: [4000000, 12000000], cashTHB: [80000000, 800000000], prestige: true },
  ],
};

export function formatTHBShort(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toLocaleString('th-TH', { maximumFractionDigits: 1 })} ล้านบาท`;
  return `${n.toLocaleString('th-TH')} บาท`;
}

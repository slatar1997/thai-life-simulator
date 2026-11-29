import type { SkillCode } from '../../domain/index.ts';

interface WorkAssignment {
  titleTH: string;
  routineTH: string;
  scenarioTH: string;
  carefulTH: string;
  ambitiousTH: string;
  skill: SkillCode;
  specialistTH: string;
  leadTH: string;
}

const software: WorkAssignment = {
  titleTH: 'พัฒนาซอฟต์แวร์', routineTH: 'ตรวจโค้ดและแก้บั๊ก',
  scenarioTH: 'เจอบั๊กก่อนส่งงานลูกค้า',
  carefulTH: 'ขอเลื่อนส่งเพื่อทดสอบให้ครบ', ambitiousTH: 'ส่งเฉพาะส่วนที่พร้อมและนัดอัปเดต',
  skill: 'computing', specialistTH: 'นักพัฒนาอาวุโส', leadTH: 'หัวหน้าทีมพัฒนา',
};

const support: WorkAssignment = {
  titleTH: 'ไอทีซัพพอร์ตและระบบ', routineTH: 'แก้ปัญหาเครื่องพนักงานและตรวจสำรองข้อมูล',
  scenarioTH: 'ระบบบริการภายในล่มระหว่างวัน',
  carefulTH: 'เปิดบริการสำรองแล้วค่อยตรวจระบบหลัก', ambitiousTH: 'รับแก้และกู้บริการให้ทันกะนี้',
  skill: 'computing', specialistTH: 'ผู้เชี่ยวชาญระบบและคลาวด์', leadTH: 'หัวหน้าทีมซัพพอร์ต',
};

const data: WorkAssignment = {
  titleTH: 'ข้อมูลและ AI', routineTH: 'ตรวจคุณภาพข้อมูลและทำรายงาน',
  scenarioTH: 'โมเดลทดลองให้ผลดีแต่ข้อมูลบางกลุ่มยังน้อย',
  carefulTH: 'เก็บข้อมูลเพิ่มและทดสอบแยกกลุ่ม', ambitiousTH: 'เสนอผลทดลองแบบจำกัดขอบเขต',
  skill: 'calculation', specialistTH: 'ผู้เชี่ยวชาญข้อมูล', leadTH: 'หัวหน้าทีมข้อมูล',
};

const security: WorkAssignment = {
  titleTH: 'ความปลอดภัยไซเบอร์', routineTH: 'ตรวจแจ้งเตือนและทบทวนสิทธิ์บัญชี',
  scenarioTH: 'บริษัทสงสัยว่าข้อมูลภายในรั่ว',
  carefulTH: 'แจ้งทีมรับมือเหตุและเก็บหลักฐาน', ambitiousTH: 'ประสานกู้บริการและแจ้งผู้รับผิดชอบพร้อมกัน',
  skill: 'computing', specialistTH: 'ผู้ตรวจสอบความปลอดภัย', leadTH: 'หัวหน้าทีมรับมือเหตุ',
};

const medicine: WorkAssignment = {
  titleTH: 'งานคลินิก', routineTH: 'ทบทวนเคสประจำแผนกตามสาขา',
  scenarioTH: 'แผนกมีผู้ป่วยเพิ่มและขาดคนขึ้นเวร',
  carefulTH: 'จัดคิวตามความเร่งด่วนและประสานส่งต่อ', ambitiousTH: 'รับเวรเพิ่มพร้อมทีมสำรอง',
  skill: 'medical_care', specialistTH: 'แพทย์สายคลินิก', leadTH: 'หัวหน้าทีมดูแลผู้ป่วย',
};

const teaching: WorkAssignment = {
  titleTH: 'การสอน', routineTH: 'เตรียมบทเรียนและติดตามนักเรียน',
  scenarioTH: 'ผลประเมินของนักเรียนหลายคนลดลง',
  carefulTH: 'ปรับแผนสอนและช่วยนักเรียนเป็นรายคน', ambitiousTH: 'จัดค่ายเสริมความรู้ในเวลาจำกัด',
  skill: 'teaching_academics', specialistTH: 'ครูสายวิชาการ', leadTH: 'ผู้ประสานงานวิชาการ',
};

const trades: WorkAssignment = {
  titleTH: 'ช่างและงานติดตั้ง', routineTH: 'ตรวจเครื่องมือและทำงานบำรุงรักษา',
  scenarioTH: 'ลูกค้าต้องการซ่อมหรือติดตั้งให้เสร็จเร็วขึ้น',
  carefulTH: 'เสนอคิวใหม่พร้อมตรวจมาตรฐาน', ambitiousTH: 'รับงานด่วนพร้อมทดสอบก่อนส่งมอบ',
  skill: 'craft_trades', specialistTH: 'ช่างชำนาญงาน', leadTH: 'หัวหน้าทีมช่าง',
};

const law: WorkAssignment = {
  titleTH: 'กฎหมาย', routineTH: 'ตรวจเอกสารและจัดทำสำนวน',
  scenarioTH: 'หลักฐานใหม่อาจเปลี่ยนแนวทางของคดี',
  carefulTH: 'ขอเวลาตรวจสอบหลักฐานและประเมินทางเลือก', ambitiousTH: 'เร่งสรุปข้อเท็จจริงเพื่อเสนอแนวทางในรอบนี้',
  skill: 'law_justice', specialistTH: 'ผู้เชี่ยวชาญงานกฎหมาย', leadTH: 'หัวหน้าทีมกฎหมาย',
};

const farming: WorkAssignment = {
  titleTH: 'เกษตรและประมง', routineTH: 'สำรวจผลผลิตและบันทึกต้นทุน',
  scenarioTH: 'ราคาผลผลิตเปลี่ยนก่อนรอบส่งขาย',
  carefulTH: 'ขายผ่านสหกรณ์เพื่อลดความผันผวน', ambitiousTH: 'รับคำสั่งซื้อโดยตรงและจัดส่งเอง',
  skill: 'farming_agri', specialistTH: 'ผู้ชำนาญการผลิต', leadTH: 'ผู้ดูแลกิจการเกษตร',
};

const transport: WorkAssignment = {
  titleTH: 'ขนส่งและโลจิสติกส์', routineTH: 'ตรวจตารางและสภาพอุปกรณ์',
  scenarioTH: 'มีงานขนส่งเพิ่มและเวลาในกะเหลือน้อย',
  carefulTH: 'แบ่งงานตามเที่ยวและตารางปกติ', ambitiousTH: 'รับกะเพิ่มตามเวลาพักที่กำหนด',
  skill: 'driving', specialistTH: 'ผู้ชำนาญงานเดินรถ', leadTH: 'หัวหน้าทีมเดินรถ',
};

const service: WorkAssignment = {
  titleTH: 'บริการลูกค้า', routineTH: 'ดูแลลูกค้าและจัดความพร้อมก่อนเปิดกะ',
  scenarioTH: 'ลูกค้าเข้ามาพร้อมกันเกินกว่าที่ทีมเตรียมไว้',
  carefulTH: 'จัดคิวและแจ้งเวลารอล่วงหน้า', ambitiousTH: 'เปิดจุดบริการเสริมพร้อมทีมสำรอง',
  skill: 'service', specialistTH: 'ผู้เชี่ยวชาญงานบริการ', leadTH: 'หัวหน้ากะ',
};

const assignmentsByGroup: Partial<Record<string, WorkAssignment>> = {
  C01: service, C02: service, C04: service, C08: trades, C13: law,
  C16: transport, C17: transport, C18: farming, C19: service, C20: service, C25: service,
};

export const SOFTWARE_PORTFOLIO_OCCUPATIONS: readonly string[] = ['C06-03', 'C06-04', 'C06-05', 'C06-06'];
export const SOFTWARE_PORTFOLIO_REQUIRED_SUCCESSES = 3;

export function getWorkAssignment(occupationId: string): WorkAssignment | undefined {
  if (occupationId.startsWith('EXT-MED-') || /^C10-0[1-5]$/.test(occupationId)) return medicine;
  if (/^C11-0[1-9]$/.test(occupationId)) return teaching;
  if (occupationId === 'C14-02') return support;
  if (occupationId === 'C06-12' || occupationId === 'C13-08') return security;
  if (/^C06-1[3-5]$/.test(occupationId)) return data;
  if (/^C06-0[3-8]$/.test(occupationId)) return software;
  if (occupationId.startsWith('C06-')) return support;
  return assignmentsByGroup[occupationId.split('-')[0]!];
}

import {
  DEFAULT_RANK_MULTIPLIERS,
  RankSchema,
  type Occupation,
  type Rank,
} from '../../domain/index.ts';

function makeRank(params: {
  id: string;
  occupationId: string;
  titleTH: string;
  titleEN: string;
  ladderFamily: Rank['ladderFamily'];
  tierIndex: number;
  salaryMultiplier: number;
  monthlySalaryCeilingTHB: number;
  nextRankIds: string[];
  minYearsInRank: number;
  minTotalRelevantExpYears: number;
  minPerformanceScore: number;
  requiresPromotionExam?: boolean;
  examPassScore?: number;
  requiredCredentialCodes?: string[];
  requiredEducationLevel?: Rank['promotionGate']['requiredEducationLevel'];
  requiresOpenHeadcountSlot?: boolean;
  dutiesTH: string;
  authorityPermissions?: Rank['authorityPermissions'];
}): Rank {
  return RankSchema.parse({
    id: params.id,
    version: 1,
    status: 'approved',
    ownerId: 'system',
    sourceVerification: {
      isSimulated: true,
      sourceName: 'Thai_Life_Simulator_Master_GDD_v3.0',
    },
    occupationId: params.occupationId,
    titleTH: params.titleTH,
    titleEN: params.titleEN,
    ladderFamily: params.ladderFamily,
    tierIndex: params.tierIndex,
    salaryMultiplier: params.salaryMultiplier,
    monthlySalaryCeilingTHB: params.monthlySalaryCeilingTHB,
    nextRankIds: params.nextRankIds,
    promotionGate: {
      minYearsInRank: params.minYearsInRank,
      minTotalRelevantExpYears: params.minTotalRelevantExpYears,
      minPerformanceScore: params.minPerformanceScore,
      requiresPromotionExam: params.requiresPromotionExam ?? false,
      examPassScore: params.examPassScore,
      requiredCredentialCodes: params.requiredCredentialCodes ?? [],
      requiredEducationLevel: params.requiredEducationLevel ?? null,
      requiresOpenHeadcountSlot: params.requiresOpenHeadcountSlot ?? true,
    },
    dutiesTH: params.dutiesTH,
    authorityPermissions: params.authorityPermissions ?? [],
  });
}

function buildRanksForOccupation(occ: Occupation): Rank[] {
  const baseMax = Math.max(occ.baseMonthlySalaryRangeTHB.max, 18000);
  const id = occ.id;
  const r = (idx: number) => `RANK-${id}-${idx}`;

  // 1. Clergy (C29-12)
  if (id === 'C29-12') {
    return [
      makeRank({ id: r(1), occupationId: id, titleTH: 'สามเณร / ผู้ปฏิบัติธรรม', titleEN: 'Novice / Practitioner', ladderFamily: 'clergy_vocation', tierIndex: 1, salaryMultiplier: 0.75, monthlySalaryCeilingTHB: 0, nextRankIds: [r(2)], minYearsInRank: 1, minTotalRelevantExpYears: 0, minPerformanceScore: 40, dutiesTH: 'ศึกษาพระธรรมวินัยและปฏิบัติศาสนกิจพื้นฐาน', requiresOpenHeadcountSlot: false }),
      makeRank({ id: r(2), occupationId: id, titleTH: 'พระภิกษุ / นักบวช', titleEN: 'Ordained Monk / Clergy', ladderFamily: 'clergy_vocation', tierIndex: 2, salaryMultiplier: 1.0, monthlySalaryCeilingTHB: 0, nextRankIds: [r(3)], minYearsInRank: 3, minTotalRelevantExpYears: 1, minPerformanceScore: 55, dutiesTH: 'รักษาศีล ปฏิบัติธรรม และเผยแผ่คำสอนแก่ชุมชน', requiresOpenHeadcountSlot: false }),
      makeRank({ id: r(3), occupationId: id, titleTH: 'พระครู / ผู้ช่วยเจ้าอาวาส', titleEN: 'Assistant Abbot', ladderFamily: 'clergy_vocation', tierIndex: 3, salaryMultiplier: 1.35, monthlySalaryCeilingTHB: 0, nextRankIds: [r(4)], minYearsInRank: 5, minTotalRelevantExpYears: 4, minPerformanceScore: 65, dutiesTH: 'ดูแลกิจกรรมวัดและอบรมพระภิกษุสามเณร' }),
      makeRank({ id: r(4), occupationId: id, titleTH: 'เจ้าอาวาส / ผู้นำชุมชนศาสนา', titleEN: 'Abbot / Religious Leader', ladderFamily: 'clergy_vocation', tierIndex: 4, salaryMultiplier: 1.8, monthlySalaryCeilingTHB: 0, nextRankIds: [], minYearsInRank: 5, minTotalRelevantExpYears: 9, minPerformanceScore: 75, dutiesTH: 'บริหารกิจการศาสนสถานและงบบริจาคของวัดอย่างโปร่งใส' }),
    ];
  }

  // 2. University Academic (C11-05)
  if (id === 'C11-05') {
    return [
      makeRank({ id: r(1), occupationId: id, titleTH: 'อาจารย์', titleEN: 'Lecturer', ladderFamily: 'academic_rank', tierIndex: 2, salaryMultiplier: 1.0, monthlySalaryCeilingTHB: Math.round(baseMax * 1.2), nextRankIds: [r(2)], minYearsInRank: 2, minTotalRelevantExpYears: 0, minPerformanceScore: 60, dutiesTH: 'สอนระดับอุดมศึกษาและทำวิจัยเบื้องต้น' }),
      makeRank({ id: r(2), occupationId: id, titleTH: 'ผู้ช่วยศาสตราจารย์', titleEN: 'Assistant Professor', ladderFamily: 'academic_rank', tierIndex: 3, salaryMultiplier: 1.35, monthlySalaryCeilingTHB: Math.round(baseMax * 1.6), nextRankIds: [r(3)], minYearsInRank: 3, minTotalRelevantExpYears: 2, minPerformanceScore: 70, dutiesTH: 'สอนและตีพิมพ์ผลงานวิจัยระดับชาติ/นานาชาติ' }),
      makeRank({ id: r(3), occupationId: id, titleTH: 'รองศาสตราจารย์', titleEN: 'Associate Professor', ladderFamily: 'academic_rank', tierIndex: 4, salaryMultiplier: 1.8, monthlySalaryCeilingTHB: Math.round(baseMax * 2.1), nextRankIds: [r(4)], minYearsInRank: 4, minTotalRelevantExpYears: 5, minPerformanceScore: 80, dutiesTH: 'นำทีมวิจัยและเป็นอาจารย์ที่ปรึกษาวิทยานิพนธ์' }),
      makeRank({ id: r(4), occupationId: id, titleTH: 'ศาสตราจารย์', titleEN: 'Professor', ladderFamily: 'academic_rank', tierIndex: 5, salaryMultiplier: 2.5, monthlySalaryCeilingTHB: Math.round(baseMax * 2.8), nextRankIds: [], minYearsInRank: 5, minTotalRelevantExpYears: 9, minPerformanceScore: 88, dutiesTH: 'กำหนดทิศทางวิชาการและงานวิจัยขั้นสูง', authorityPermissions: ['hire_fire'] }),
    ];
  }

  // 3. Police (C15-01..04)
  if (occ.civilServiceSubTrack === 'police') {
    return [
      makeRank({ id: r(1), occupationId: id, titleTH: 'พลตำรวจ / นักเรียนนายสิบ', titleEN: 'Police Constable / Cadet', ladderFamily: 'police_rank', tierIndex: 1, salaryMultiplier: 0.75, monthlySalaryCeilingTHB: Math.round(baseMax * 0.9), nextRankIds: [r(2)], minYearsInRank: 1, minTotalRelevantExpYears: 0, minPerformanceScore: 50, dutiesTH: 'ฝึกอบรมระเบียบวินัยและปฏิบัติหน้าที่พื้นฐาน' }),
      makeRank({ id: r(2), occupationId: id, titleTH: 'สิบตำรวจตรี (ส.ต.ต.)', titleEN: 'Police Lance Corporal', ladderFamily: 'police_rank', tierIndex: 2, salaryMultiplier: 1.0, monthlySalaryCeilingTHB: Math.round(baseMax * 1.2), nextRankIds: [r(3)], minYearsInRank: 2, minTotalRelevantExpYears: 1, minPerformanceScore: 60, dutiesTH: 'ปฏิบัติงานสายตรวจหรือธุรการสถานีตำรวจ' }),
      makeRank({ id: r(3), occupationId: id, titleTH: 'จ่าสิบตำรวจ (จ.ส.ต.)', titleEN: 'Police Sergeant Major', ladderFamily: 'police_rank', tierIndex: 3, salaryMultiplier: 1.35, monthlySalaryCeilingTHB: Math.round(baseMax * 1.5), nextRankIds: [r(4)], minYearsInRank: 3, minTotalRelevantExpYears: 3, minPerformanceScore: 68, requiresPromotionExam: true, examPassScore: 65, dutiesTH: 'หัวหน้าชุดปฏิบัติการชั้นประทวน' }),
      makeRank({ id: r(4), occupationId: id, titleTH: 'ร้อยตำรวจตรี (ร.ต.ต.)', titleEN: 'Police Sub-Lieutenant', ladderFamily: 'police_rank', tierIndex: 4, salaryMultiplier: 1.8, monthlySalaryCeilingTHB: Math.round(baseMax * 2.0), nextRankIds: [r(5)], minYearsInRank: 3, minTotalRelevantExpYears: 6, minPerformanceScore: 75, requiresPromotionExam: true, examPassScore: 70, dutiesTH: 'นายตำรวจสัญญาบัตรและควบคุมสำนวนงาน', authorityPermissions: ['command_unit'] }),
      makeRank({ id: r(5), occupationId: id, titleTH: 'พันตำรวจเอก (พ.ต.อ.) / ผู้กำกับ', titleEN: 'Police Colonel / Superintendent', ladderFamily: 'police_rank', tierIndex: 5, salaryMultiplier: 2.5, monthlySalaryCeilingTHB: Math.round(baseMax * 2.8), nextRankIds: [r(6)], minYearsInRank: 4, minTotalRelevantExpYears: 10, minPerformanceScore: 82, dutiesTH: 'บังคับบัญชาสถานีตำรวจหรือกองกำกับการ', authorityPermissions: ['command_unit', 'hire_fire'] }),
      makeRank({ id: r(6), occupationId: id, titleTH: 'พลตำรวจเอก / ผู้บัญชาการตำรวจแห่งชาติ (ผบ.ตร.)', titleEN: 'Police Commissioner-General', ladderFamily: 'police_rank', tierIndex: 6, salaryMultiplier: 3.2, monthlySalaryCeilingTHB: Math.round(baseMax * 3.6), nextRankIds: [], minYearsInRank: 4, minTotalRelevantExpYears: 22, minPerformanceScore: 90, requiresPromotionExam: true, examPassScore: 78, dutiesTH: 'กำกับนโยบายและการบริหารสำนักงานตำรวจแห่งชาติ', authorityPermissions: ['command_unit', 'manage_public_budget'] }),
    ];
  }

  // 4. Military (C15-05..07)
  if (occ.civilServiceSubTrack === 'military') {
    return [
      makeRank({ id: r(1), occupationId: id, titleTH: 'พลทหาร', titleEN: 'Private / Seaman / Airman', ladderFamily: 'military_rank', tierIndex: 1, salaryMultiplier: 0.75, monthlySalaryCeilingTHB: Math.round(baseMax * 0.85), nextRankIds: [r(2)], minYearsInRank: 1, minTotalRelevantExpYears: 0, minPerformanceScore: 50, dutiesTH: 'ฝึกทหารใหม่และปฏิบัติภารกิจตามคำสั่งหน่วย' }),
      makeRank({ id: r(2), occupationId: id, titleTH: 'สิบตรี / จ่าตรี', titleEN: 'Corporal / Petty Officer', ladderFamily: 'military_rank', tierIndex: 2, salaryMultiplier: 1.0, monthlySalaryCeilingTHB: Math.round(baseMax * 1.15), nextRankIds: [r(3)], minYearsInRank: 2, minTotalRelevantExpYears: 1, minPerformanceScore: 60, dutiesTH: 'นายทหารชั้นประทวนปฏิบัติการ' }),
      makeRank({ id: r(3), occupationId: id, titleTH: 'จ่าสิบเอก / พันจ่าเอก', titleEN: 'Sergeant Major / Chief Petty Officer', ladderFamily: 'military_rank', tierIndex: 3, salaryMultiplier: 1.35, monthlySalaryCeilingTHB: Math.round(baseMax * 1.5), nextRankIds: [r(4)], minYearsInRank: 3, minTotalRelevantExpYears: 3, minPerformanceScore: 68, requiresPromotionExam: true, examPassScore: 65, dutiesTH: 'ผู้บังคับหมู่และครูฝึกประจำหน่วย' }),
      makeRank({ id: r(4), occupationId: id, titleTH: 'ร้อยตรี / เรือตรี', titleEN: 'Second Lieutenant / Ensign', ladderFamily: 'military_rank', tierIndex: 4, salaryMultiplier: 1.8, monthlySalaryCeilingTHB: Math.round(baseMax * 2.0), nextRankIds: [r(5)], minYearsInRank: 3, minTotalRelevantExpYears: 6, minPerformanceScore: 75, requiresPromotionExam: true, examPassScore: 70, dutiesTH: 'นายทหารสัญญาบัตร ผู้บังคับหมวด', authorityPermissions: ['command_unit'] }),
      makeRank({ id: r(5), occupationId: id, titleTH: 'พันเอก / นาวาเอก', titleEN: 'Colonel / Captain', ladderFamily: 'military_rank', tierIndex: 5, salaryMultiplier: 2.2, monthlySalaryCeilingTHB: Math.round(baseMax * 2.6), nextRankIds: [r(6)], minYearsInRank: 4, minTotalRelevantExpYears: 10, minPerformanceScore: 82, dutiesTH: 'ผู้บังคับการกรมและวางแผนยุทธศาสตร์หน่วย', authorityPermissions: ['command_unit'] }),
      makeRank({ id: r(6), occupationId: id, titleTH: 'พลตรี / พลเรือตรี / พลอากาศตรี', titleEN: 'Major General / Rear Admiral', ladderFamily: 'military_rank', tierIndex: 6, salaryMultiplier: 2.5, monthlySalaryCeilingTHB: Math.round(baseMax * 3.2), nextRankIds: [r(7)], minYearsInRank: 4, minTotalRelevantExpYears: 14, minPerformanceScore: 88, dutiesTH: 'ผู้บัญชาการระดับกองพลและผู้บริหารเหล่าทัพ', authorityPermissions: ['command_unit', 'manage_public_budget'] }),
      makeRank({ id: r(7), occupationId: id, titleTH: 'ผู้บัญชาการเหล่าทัพ', titleEN: 'Service Chief', ladderFamily: 'military_rank', tierIndex: 7, salaryMultiplier: 3.2, monthlySalaryCeilingTHB: Math.round(baseMax * 3.8), nextRankIds: [], minYearsInRank: 4, minTotalRelevantExpYears: 22, minPerformanceScore: 90, requiresPromotionExam: true, examPassScore: 78, dutiesTH: 'บริหารงานและกำหนดนโยบายของเหล่าทัพ', authorityPermissions: ['command_unit', 'manage_public_budget'] }),
    ];
  }

  // 5. Thai Civil Service (C14) — branching IC (เชี่ยวชาญ) vs Management (อำนวยการ)
  if (occ.groupId === 'C14') {
    return [
      makeRank({ id: r(1), occupationId: id, titleTH: 'ระดับปฏิบัติการ / ปฏิบัติงาน', titleEN: 'Practitioner Level', ladderFamily: 'civil_service_level', tierIndex: 2, salaryMultiplier: 1.0, monthlySalaryCeilingTHB: Math.round(baseMax * 1.25), nextRankIds: [r(2)], minYearsInRank: 2, minTotalRelevantExpYears: 0, minPerformanceScore: 60, dutiesTH: 'ปฏิบัติงานราชการตามสายงานและให้บริการประชาชน' }),
      makeRank({ id: r(2), occupationId: id, titleTH: 'ระดับชำนาญการ', titleEN: 'Professional Level', ladderFamily: 'civil_service_level', tierIndex: 3, salaryMultiplier: 1.35, monthlySalaryCeilingTHB: Math.round(baseMax * 1.7), nextRankIds: [r(3), r(4)], minYearsInRank: 3, minTotalRelevantExpYears: 2, minPerformanceScore: 70, requiresPromotionExam: true, examPassScore: 65, dutiesTH: 'วิเคราะห์และจัดทำโครงการภาครัฐระดับชำนาญการ' }),
      makeRank({ id: r(3), occupationId: id, titleTH: 'ระดับชำนาญการพิเศษ (สายเชี่ยวชาญ)', titleEN: 'Senior Professional (Specialist)', ladderFamily: 'civil_service_level', tierIndex: 4, salaryMultiplier: 1.8, monthlySalaryCeilingTHB: Math.round(baseMax * 2.2), nextRankIds: [], minYearsInRank: 4, minTotalRelevantExpYears: 5, minPerformanceScore: 78, dutiesTH: 'ผู้เชี่ยวชาญเฉพาะด้านและที่ปรึกษาเชิงนโยบาย' }),
      makeRank({ id: r(4), occupationId: id, titleTH: 'ระดับอำนวยการ / บริหาร', titleEN: 'Director / Executive Civil Service', ladderFamily: 'civil_service_level', tierIndex: 5, salaryMultiplier: 2.5, monthlySalaryCeilingTHB: Math.round(baseMax * 2.9), nextRankIds: [], minYearsInRank: 4, minTotalRelevantExpYears: 7, minPerformanceScore: 84, dutiesTH: 'บริหารหน่วยงานภาครัฐและงบประมาณสาธารณะ', authorityPermissions: ['manage_public_budget', 'hire_fire'] }),
    ];
  }

  // 6. Judicial & Prosecutor (C13-03, C13-04)
  if (id === 'C13-03' || id === 'C13-04') {
    const isJudge = id === 'C13-04';
    const perm: Rank['authorityPermissions'] = isJudge ? ['judicial_ruling'] : ['prosecute_case'];
    return [
      makeRank({ id: r(1), occupationId: id, titleTH: isJudge ? 'ผู้ช่วยผู้พิพากษา' : 'อัยการผู้ช่วย', titleEN: isJudge ? 'Judge Trainee' : 'Assistant Prosecutor', ladderFamily: 'judicial_rank', tierIndex: 2, salaryMultiplier: 1.0, monthlySalaryCeilingTHB: Math.round(baseMax * 1.2), nextRankIds: [r(2)], minYearsInRank: 1, minTotalRelevantExpYears: 0, minPerformanceScore: 65, dutiesTH: 'ฝึกอบรมและปฏิบัติงานสำนวนคดีภายใต้การกำกับ', authorityPermissions: perm }),
      makeRank({ id: r(2), occupationId: id, titleTH: isJudge ? 'ผู้พิพากษาศาลชั้นต้น' : 'อัยการประจำกอง', titleEN: isJudge ? 'Trial Court Judge' : 'Public Prosecutor', ladderFamily: 'judicial_rank', tierIndex: 3, salaryMultiplier: 1.35, monthlySalaryCeilingTHB: Math.round(baseMax * 1.65), nextRankIds: [r(3)], minYearsInRank: 3, minTotalRelevantExpYears: 1, minPerformanceScore: 75, dutiesTH: isJudge ? 'พิจารณาพิพากษาคดีศาลชั้นต้น' : 'พิจารณาสำนวนและสั่งฟ้องคดี', authorityPermissions: perm }),
      makeRank({ id: r(3), occupationId: id, titleTH: isJudge ? 'ผู้พิพากษาศาลอุทธรณ์' : 'อัยการผู้เชี่ยวชาญ', titleEN: isJudge ? 'Appellate Judge' : 'Senior Prosecutor', ladderFamily: 'judicial_rank', tierIndex: 4, salaryMultiplier: 1.8, monthlySalaryCeilingTHB: Math.round(baseMax * 2.2), nextRankIds: [r(4)], minYearsInRank: 4, minTotalRelevantExpYears: 5, minPerformanceScore: 82, dutiesTH: isJudge ? 'พิจารณาคดีชั้นอุทธรณ์' : 'กำกับดูแลคดีสำคัญระดับเชี่ยวชาญ', authorityPermissions: perm }),
      makeRank({ id: r(4), occupationId: id, titleTH: isJudge ? 'ผู้พิพากษาศาลฎีกา / อธิบดีศาล' : 'อธิบดีอัยการ', titleEN: isJudge ? 'Supreme Court / Chief Judge' : 'Chief Prosecutor', ladderFamily: 'judicial_rank', tierIndex: 5, salaryMultiplier: 2.5, monthlySalaryCeilingTHB: Math.round(baseMax * 3.0), nextRankIds: [], minYearsInRank: 5, minTotalRelevantExpYears: 10, minPerformanceScore: 88, dutiesTH: 'บริหารงานยุติธรรมระดับสูงสุด', authorityPermissions: perm }),
    ];
  }

  // 7. Regulated Medical Doctors (C10-01..06)
  if (occ.groupId === 'C10' && (id.startsWith('EXT-MED-') || ['C10-01', 'C10-02', 'C10-03', 'C10-04', 'C10-05', 'C10-06'].includes(id))) {
    return [
      makeRank({ id: r(1), occupationId: id, titleTH: `${occ.nameTH} (ใช้ทุน/ปฏิบัติการ)`, titleEN: `Junior ${occ.nameEN}`, ladderFamily: 'medical_clinical', tierIndex: 2, salaryMultiplier: 1.0, monthlySalaryCeilingTHB: Math.round(baseMax * 1.2), nextRankIds: [r(2)], minYearsInRank: 2, minTotalRelevantExpYears: 0, minPerformanceScore: 65, dutiesTH: 'ตรวจรักษาผู้ป่วยภายใต้มาตรฐานวิชาชีพเวชกรรม', authorityPermissions: ['medical_signoff'] }),
      makeRank({ id: r(2), occupationId: id, titleTH: `${occ.nameTH} ชำนาญการ`, titleEN: `Staff ${occ.nameEN}`, ladderFamily: 'medical_clinical', tierIndex: 3, salaryMultiplier: 1.35, monthlySalaryCeilingTHB: Math.round(baseMax * 1.7), nextRankIds: [r(3), r(4)], minYearsInRank: 3, minTotalRelevantExpYears: 2, minPerformanceScore: 72, dutiesTH: 'ดูแลเคสซับซ้อนและให้คำปรึกษาแพทย์รุ่นน้อง', authorityPermissions: ['medical_signoff'] }),
      makeRank({ id: r(3), occupationId: id, titleTH: `${occ.nameTH} อาวุโส (สายคลินิก)`, titleEN: `Senior Clinical ${occ.nameEN}`, ladderFamily: 'medical_clinical', tierIndex: 4, salaryMultiplier: 1.8, monthlySalaryCeilingTHB: Math.round(baseMax * 2.3), nextRankIds: [], minYearsInRank: 4, minTotalRelevantExpYears: 6, minPerformanceScore: 80, dutiesTH: 'ผู้เชี่ยวชาญเฉพาะทางระดับสูง', authorityPermissions: ['medical_signoff'] }),
      makeRank({ id: r(4), occupationId: id, titleTH: `หัวหน้าแผนก / ผู้อำนวยการแพทย์ (${occ.nameTH})`, titleEN: `Medical Director (${occ.nameEN})`, ladderFamily: 'medical_clinical', tierIndex: 5, salaryMultiplier: 2.5, monthlySalaryCeilingTHB: Math.round(baseMax * 3.0), nextRankIds: [], minYearsInRank: 4, minTotalRelevantExpYears: 8, minPerformanceScore: 84, dutiesTH: 'บริหารทีมแพทย์และคุณภาพโรงพยาบาล', authorityPermissions: ['medical_signoff', 'hire_fire'] }),
    ];
  }

  // 8. Aviation & Maritime (C16)
  if (occ.groupId === 'C16') {
    const isPilot = id === 'C16-01' || id === 'C16-07';
    const perm: Rank['authorityPermissions'] = isPilot ? ['pilot_in_command'] : [];
    return [
      makeRank({ id: r(1), occupationId: id, titleTH: `${occ.nameTH} ฝึกหัด`, titleEN: `Trainee ${occ.nameEN}`, ladderFamily: 'aviation_maritime', tierIndex: 1, salaryMultiplier: 0.75, monthlySalaryCeilingTHB: Math.round(baseMax * 0.9), nextRankIds: [r(2)], minYearsInRank: 1, minTotalRelevantExpYears: 0, minPerformanceScore: 55, dutiesTH: 'ฝึกซ้อมในเครื่องจำลองและสะสมชั่วโมงปฏิบัติงาน' }),
      makeRank({ id: r(2), occupationId: id, titleTH: `${occ.nameTH} (ผู้ช่วย)`, titleEN: `First Officer / ${occ.nameEN}`, ladderFamily: 'aviation_maritime', tierIndex: 2, salaryMultiplier: 1.0, monthlySalaryCeilingTHB: Math.round(baseMax * 1.3), nextRankIds: [r(3)], minYearsInRank: 3, minTotalRelevantExpYears: 1, minPerformanceScore: 68, dutiesTH: 'ปฏิบัติการบินหรือเดินเรือตามมาตรฐานความปลอดภัย' }),
      makeRank({ id: r(3), occupationId: id, titleTH: `${occ.nameTH} อาวุโส / กัปตัน`, titleEN: `Captain / Senior ${occ.nameEN}`, ladderFamily: 'aviation_maritime', tierIndex: 4, salaryMultiplier: 1.8, monthlySalaryCeilingTHB: Math.round(baseMax * 2.2), nextRankIds: [r(4)], minYearsInRank: 4, minTotalRelevantExpYears: 5, minPerformanceScore: 78, requiresPromotionExam: true, examPassScore: 75, dutiesTH: 'ผู้บังคับอากาศยาน/เรือและรับผิดชอบความปลอดภัยสูงสุด', authorityPermissions: perm }),
      makeRank({ id: r(4), occupationId: id, titleTH: `หัวหน้าฝ่ายปฏิบัติการ (${occ.nameTH})`, titleEN: `Chief ${occ.nameEN}`, ladderFamily: 'aviation_maritime', tierIndex: 5, salaryMultiplier: 2.5, monthlySalaryCeilingTHB: Math.round(baseMax * 2.9), nextRankIds: [], minYearsInRank: 4, minTotalRelevantExpYears: 9, minPerformanceScore: 85, dutiesTH: 'กำกับมาตรฐานการบิน/เดินเรือทั้งกองเรือ', authorityPermissions: [...perm, 'hire_fire'] }),
    ];
  }

  // 9. Pro Sports (C23)
  if (occ.groupId === 'C23') {
    return [
      makeRank({ id: r(1), occupationId: id, titleTH: `${occ.nameTH} เยาวชน/ฝึกหัด`, titleEN: `Academy ${occ.nameEN}`, ladderFamily: 'sports_tier', tierIndex: 1, salaryMultiplier: 0.75, monthlySalaryCeilingTHB: Math.round(baseMax * 0.8), nextRankIds: [r(2)], minYearsInRank: 1, minTotalRelevantExpYears: 0, minPerformanceScore: 50, dutiesTH: 'ฝึกซ้อมพื้นฐานและลงแข่งระดับเยาวชน' }),
      makeRank({ id: r(2), occupationId: id, titleTH: `${occ.nameTH} อาชีพ`, titleEN: `Pro ${occ.nameEN}`, ladderFamily: 'sports_tier', tierIndex: 2, salaryMultiplier: 1.0, monthlySalaryCeilingTHB: Math.round(baseMax * 1.4), nextRankIds: [r(3)], minYearsInRank: 2, minTotalRelevantExpYears: 1, minPerformanceScore: 65, dutiesTH: 'ลงแข่งขันระดับอาชีพภายใต้สัญญาสโมสร' }),
      makeRank({ id: r(3), occupationId: id, titleTH: `${occ.nameTH} ระดับทีมชาติ/ดาวเด่น`, titleEN: `National Star ${occ.nameEN}`, ladderFamily: 'sports_tier', tierIndex: 4, salaryMultiplier: 1.8, monthlySalaryCeilingTHB: Math.round(baseMax * 2.4), nextRankIds: [r(4)], minYearsInRank: 2, minTotalRelevantExpYears: 3, minPerformanceScore: 78, dutiesTH: 'เป็นตัวหลักของสโมสรและทีมชาติ' }),
      makeRank({ id: r(4), occupationId: id, titleTH: `ตำนานกีฬา / ผู้ฝึกสอนอาวุโส (${occ.nameTH})`, titleEN: `Legend / Head Coach (${occ.nameEN})`, ladderFamily: 'sports_tier', tierIndex: 5, salaryMultiplier: 2.5, monthlySalaryCeilingTHB: Math.round(baseMax * 3.0), nextRankIds: [], minYearsInRank: 3, minTotalRelevantExpYears: 6, minPerformanceScore: 80, dutiesTH: 'ถ่ายทอดประสบการณ์และวางแผนการฝึกซ้อม' }),
    ];
  }

  // 10. Default Non-Linear Directed Graph Progression (3-5 ranks per occupation)
  // Supports branching at Tier 2 -> Tier 3 (IC Specialist) OR Tier 4 (Management)
  const count = occ.rankIds.length;
  const ladderFamily: Rank['ladderFamily'] =
    occ.groupId === 'C08'
      ? 'skilled_trade'
      : occ.groupId === 'C22' || occ.groupId === 'C24'
        ? 'creative_tier'
        : occ.groupId === 'C29' && ['C29-03', 'C29-04', 'C29-05'].includes(id)
          ? 'public_elected'
          : 'corporate_ic';

  if (count === 3) {
    return [
      makeRank({ id: r(1), occupationId: id, titleTH: `${occ.nameTH} ฝึกหัด`, titleEN: `Trainee ${occ.nameEN}`, ladderFamily, tierIndex: 1, salaryMultiplier: DEFAULT_RANK_MULTIPLIERS.intern, monthlySalaryCeilingTHB: Math.round(baseMax * 0.9), nextRankIds: [r(2)], minYearsInRank: 1, minTotalRelevantExpYears: 0, minPerformanceScore: 50, dutiesTH: `เรียนรู้และปฏิบัติงาน${occ.nameTH}ขั้นต้น` }),
      makeRank({ id: r(2), occupationId: id, titleTH: `${occ.nameTH}`, titleEN: occ.nameEN, ladderFamily, tierIndex: 2, salaryMultiplier: DEFAULT_RANK_MULTIPLIERS.entry, monthlySalaryCeilingTHB: Math.round(baseMax * 1.25), nextRankIds: [r(3)], minYearsInRank: 2, minTotalRelevantExpYears: 1, minPerformanceScore: 62, dutiesTH: `ปฏิบัติหน้าที่${occ.nameTH}ตามมาตรฐานองค์กร` }),
      makeRank({ id: r(3), occupationId: id, titleTH: `หัวหน้า${occ.nameTH}`, titleEN: `Lead ${occ.nameEN}`, ladderFamily: 'corporate_management', tierIndex: 3, salaryMultiplier: DEFAULT_RANK_MULTIPLIERS.skilled, monthlySalaryCeilingTHB: Math.round(baseMax * 1.7), nextRankIds: [], minYearsInRank: 2, minTotalRelevantExpYears: 3, minPerformanceScore: 72, dutiesTH: `ดูแลทีมงาน${occ.nameTH}และประสานงานประจำวัน`, authorityPermissions: ['hire_fire'] }),
    ];
  }

  const ranks: Rank[] = [
    makeRank({ id: r(1), occupationId: id, titleTH: `${occ.nameTH} ฝึกงาน/เริ่มต้น`, titleEN: `Junior ${occ.nameEN}`, ladderFamily, tierIndex: 1, salaryMultiplier: DEFAULT_RANK_MULTIPLIERS.intern, monthlySalaryCeilingTHB: Math.round(baseMax * 0.9), nextRankIds: [r(2)], minYearsInRank: 1, minTotalRelevantExpYears: 0, minPerformanceScore: 50, dutiesTH: `ปฏิบัติงาน${occ.nameTH}ระดับเริ่มต้นภายใต้การแนะนำ` }),
    makeRank({ id: r(2), occupationId: id, titleTH: `${occ.nameTH} ชำนาญการ`, titleEN: `Mid-Level ${occ.nameEN}`, ladderFamily, tierIndex: 2, salaryMultiplier: DEFAULT_RANK_MULTIPLIERS.entry, monthlySalaryCeilingTHB: Math.round(baseMax * 1.35), nextRankIds: [r(3), r(4)], minYearsInRank: 2, minTotalRelevantExpYears: 1, minPerformanceScore: 62, dutiesTH: `รับผิดชอบงาน${occ.nameTH}หลักอย่างอิสระ` }),
    makeRank({ id: r(3), occupationId: id, titleTH: `${occ.nameTH} อาวุโส (สายเชี่ยวชาญ IC)`, titleEN: `Senior Specialist ${occ.nameEN}`, ladderFamily, tierIndex: 3, salaryMultiplier: DEFAULT_RANK_MULTIPLIERS.senior, monthlySalaryCeilingTHB: Math.round(baseMax * 2.0), nextRankIds: count >= 5 ? [r(5)] : [], minYearsInRank: 3, minTotalRelevantExpYears: 3, minPerformanceScore: 74, dutiesTH: `เชี่ยวชาญเฉพาะทางระดับอาวุโสในสาย${occ.nameTH}` }),
    makeRank({ id: r(4), occupationId: id, titleTH: `ผู้จัดการฝ่าย${occ.nameTH}`, titleEN: `${occ.nameEN} Manager`, ladderFamily: 'corporate_management', tierIndex: 4, salaryMultiplier: DEFAULT_RANK_MULTIPLIERS.executive, monthlySalaryCeilingTHB: Math.round(baseMax * 2.8), nextRankIds: count >= 5 ? [r(5)] : [], minYearsInRank: 3, minTotalRelevantExpYears: 4, minPerformanceScore: 78, dutiesTH: `บริหารทีมและงบประมาณสายงาน${occ.nameTH}`, authorityPermissions: ['hire_fire'] }),
  ];

  if (count >= 5) {
    ranks.push(
      makeRank({ id: r(5), occupationId: id, titleTH: `ผู้อำนวยการสายงาน${occ.nameTH}`, titleEN: `Director of ${occ.nameEN}`, ladderFamily: 'corporate_management', tierIndex: 5, salaryMultiplier: 2.8, monthlySalaryCeilingTHB: Math.round(baseMax * 3.5), nextRankIds: [], minYearsInRank: 4, minTotalRelevantExpYears: 8, minPerformanceScore: 85, dutiesTH: `กำหนดกลยุทธ์ระดับองค์กรในสายงาน${occ.nameTH}`, authorityPermissions: ['hire_fire'] }),
    );
  }

  return ranks;
}

export function buildAllRanks(occupations: Occupation[]): Rank[] {
  const all: Rank[] = [];
  for (const occ of occupations) {
    all.push(...buildRanksForOccupation(occ));
  }
  return all;
}

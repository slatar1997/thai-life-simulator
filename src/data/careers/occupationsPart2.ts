import type { Occupation } from '../../domain/index.ts';
import { buildOccupation, type OccupationSpec } from './occupationBuilder.ts';

const SPECS_PART_2: OccupationSpec[] = [
  // C11: การศึกษา (12)
  { id: 'C11-01', groupId: 'C11', nameTH: 'ครูอนุบาล', nameEN: 'Kindergarten Teacher', salaryBaseTier: 'E2', baseMonthlySalaryRangeTHB: { min: 15000, max: 25000 }, acceptedMajorIds: ['education_teaching'], requiredCredentialCodes: ['LIC_TEACHER'], specialCareerModule: 'regulated_teaching', civilServiceSubTrack: 'public_teacher' },
  { id: 'C11-02', groupId: 'C11', nameTH: 'ครูประถม', nameEN: 'Primary School Teacher', acceptedMajorIds: ['education_teaching'], requiredCredentialCodes: ['LIC_TEACHER'], specialCareerModule: 'regulated_teaching', civilServiceSubTrack: 'public_teacher' },
  { id: 'C11-03', groupId: 'C11', nameTH: 'ครูมัธยม', nameEN: 'Secondary School Teacher', acceptedMajorIds: ['education_teaching', 'science_math', 'arts_language'], requiredCredentialCodes: ['LIC_TEACHER'], specialCareerModule: 'regulated_teaching', civilServiceSubTrack: 'public_teacher' },
  { id: 'C11-04', groupId: 'C11', nameTH: 'ครูอาชีวศึกษา', nameEN: 'Vocational Teacher', acceptedMajorIds: ['education_teaching', 'engineering', 'industrial_trades'], requiredCredentialCodes: ['LIC_TEACHER'], specialCareerModule: 'regulated_teaching', civilServiceSubTrack: 'public_teacher' },
  { id: 'C11-05', groupId: 'C11', nameTH: 'อาจารย์มหาวิทยาลัย', nameEN: 'University Lecturer', salaryBaseTier: 'E4', baseMonthlySalaryRangeTHB: { min: 30000, max: 68000 }, requiredEducationLevels: ['master', 'doctorate'], requiredCredentialCodes: [], minSkillLevels: { teaching_academics: 60, science_research: 55 }, specialCareerModule: 'regulated_teaching' },
  { id: 'C11-06', groupId: 'C11', nameTH: 'ครูสอนพิเศษ', nameEN: 'Private Tutor', salaryBaseTier: 'E2', baseMonthlySalaryRangeTHB: { min: 15000, max: 35000 }, requiredEducationLevels: ['bachelor'], requiredCredentialCodes: [], allowedContractKinds: ['freelance_deliverable', 'part_time_hourly_or_shift'], specialCareerModule: 'regulated_teaching' },
  { id: 'C11-07', groupId: 'C11', nameTH: 'ครูสอนภาษา', nameEN: 'Language Teacher', requiredCredentialCodes: ['LIC_TEACHER'], minSkillLevels: { language: 60, teaching_academics: 40 }, specialCareerModule: 'regulated_teaching' },
  { id: 'C11-08', groupId: 'C11', nameTH: 'ครูสอนดนตรี', nameEN: 'Music Teacher', requiredCredentialCodes: ['LIC_TEACHER'], minSkillLevels: { music: 55, teaching_academics: 35 }, specialCareerModule: 'regulated_teaching' },
  { id: 'C11-09', groupId: 'C11', nameTH: 'ครูพลศึกษา', nameEN: 'Physical Education Teacher', requiredCredentialCodes: ['LIC_TEACHER'], minFitness: 50, minSkillLevels: { sports: 50, teaching_academics: 35 }, specialCareerModule: 'regulated_teaching', civilServiceSubTrack: 'public_teacher' },
  { id: 'C11-10', groupId: 'C11', nameTH: 'บรรณารักษ์', nameEN: 'Librarian', salaryBaseTier: 'E2', baseMonthlySalaryRangeTHB: { min: 15000, max: 25000 } },
  { id: 'C11-11', groupId: 'C11', nameTH: 'นักแนะแนว', nameEN: 'School Counselor', requiredCredentialCodes: ['LIC_TEACHER'], minSkillLevels: { communication: 50, teaching_academics: 40 }, specialCareerModule: 'regulated_teaching' },
  { id: 'C11-12', groupId: 'C11', nameTH: 'นักวิชาการศึกษา', nameEN: 'Education Academician', civilServiceSubTrack: 'civilian_korkor', specialCareerModule: 'regulated_teaching' },

  // C12: วิทยาศาสตร์และสิ่งแวดล้อม (10)
  { id: 'C12-01', groupId: 'C12', nameTH: 'นักชีววิทยา', nameEN: 'Biologist', acceptedMajorIds: ['natural_sciences'] },
  { id: 'C12-02', groupId: 'C12', nameTH: 'นักเคมี', nameEN: 'Chemist', acceptedMajorIds: ['natural_sciences'] },
  { id: 'C12-03', groupId: 'C12', nameTH: 'นักฟิสิกส์', nameEN: 'Physicist', acceptedMajorIds: ['natural_sciences', 'science_math'], minSkillLevels: { science_research: 60, calculation: 55 } },
  { id: 'C12-04', groupId: 'C12', nameTH: 'นักธรณีวิทยา', nameEN: 'Geologist', acceptedMajorIds: ['natural_sciences'] },
  { id: 'C12-05', groupId: 'C12', nameTH: 'นักอุตุนิยมวิทยา', nameEN: 'Meteorologist', acceptedMajorIds: ['natural_sciences', 'science_math'] },
  { id: 'C12-06', groupId: 'C12', nameTH: 'นักดาราศาสตร์', nameEN: 'Astronomer', requiredEducationLevels: ['master', 'doctorate'], acceptedMajorIds: ['natural_sciences', 'science_math'], minSkillLevels: { science_research: 65, calculation: 60 }, specialCareerModule: 'astronaut_high_science' },
  { id: 'C12-07', groupId: 'C12', nameTH: 'นักวิทยาศาสตร์อาหาร', nameEN: 'Food Scientist', acceptedMajorIds: ['natural_sciences', 'agriculture_fisheries'] },
  { id: 'C12-08', groupId: 'C12', nameTH: 'นักวิจัยวัสดุ', nameEN: 'Materials Scientist', acceptedMajorIds: ['natural_sciences', 'engineering'] },
  { id: 'C12-09', groupId: 'C12', nameTH: 'นักสิ่งแวดล้อม', nameEN: 'Environmental Scientist', acceptedMajorIds: ['natural_sciences', 'agriculture_fisheries'] },
  { id: 'C12-10', groupId: 'C12', nameTH: 'นักอนุรักษ์ธรรมชาติ', nameEN: 'Conservationist', salaryBaseTier: 'E2', baseMonthlySalaryRangeTHB: { min: 16000, max: 25000 }, minSkillLevels: { animal_conservation: 40, science_research: 30 } },

  // C13: กฎหมายและยุติธรรม (10)
  { id: 'C13-01', groupId: 'C13', nameTH: 'ทนายความ', nameEN: 'Lawyer', requiredCredentialCodes: ['LIC_LAWYER'], disqualifyingCriminalCategories: ['fraud', 'corruption', 'violent'], requiresCleanEthicsRecord: true, specialCareerModule: 'regulated_legal' },
  { id: 'C13-02', groupId: 'C13', nameTH: 'นิติกร', nameEN: 'Legal Officer', civilServiceSubTrack: 'civilian_korkor', specialCareerModule: 'regulated_legal' },
  { id: 'C13-03', groupId: 'C13', nameTH: 'อัยการ', nameEN: 'Public Prosecutor', salaryBaseTier: 'E4', baseMonthlySalaryRangeTHB: { min: 35000, max: 70000 }, minAge: 25, requiredCredentialCodes: ['LIC_PROSECUTOR_EXAM'], disqualifyingCriminalCategories: ['fraud', 'corruption', 'violent', 'theft'], requiresWorkCountryCitizenship: true, requiresCleanEthicsRecord: true, specialCareerModule: 'regulated_legal', civilServiceSubTrack: 'civilian_korkor' },
  { id: 'C13-04', groupId: 'C13', nameTH: 'ผู้พิพากษา', nameEN: 'Judge', salaryBaseTier: 'E4', baseMonthlySalaryRangeTHB: { min: 40000, max: 70000 }, minAge: 25, requiredCredentialCodes: ['LIC_JUDGE_EXAM'], disqualifyingCriminalCategories: ['fraud', 'corruption', 'violent', 'theft'], requiresWorkCountryCitizenship: true, requiresCleanEthicsRecord: true, specialCareerModule: 'regulated_legal', civilServiceSubTrack: 'civilian_korkor' },
  { id: 'C13-05', groupId: 'C13', nameTH: 'เจ้าหน้าที่ศาล', nameEN: 'Court Officer', salaryBaseTier: 'E2', baseMonthlySalaryRangeTHB: { min: 15000, max: 25000 }, civilServiceSubTrack: 'civilian_korkor', rankCountHint: 3 },
  { id: 'C13-06', groupId: 'C13', nameTH: 'เจ้าหน้าที่บังคับคดี', nameEN: 'Legal Execution Officer', civilServiceSubTrack: 'civilian_korkor', specialCareerModule: 'regulated_legal' },
  { id: 'C13-07', groupId: 'C13', nameTH: 'ผู้ไกล่เกลี่ย', nameEN: 'Mediator', minSkillLevels: { law_justice: 40, sales_negotiation: 50 }, specialCareerModule: 'regulated_legal' },
  { id: 'C13-08', groupId: 'C13', nameTH: 'เจ้าหน้าที่คุ้มครองข้อมูล', nameEN: 'Data Protection Officer', acceptedMajorIds: ['law', 'information_technology'], minSkillLevels: { law_justice: 40, computing: 40 } },
  { id: 'C13-09', groupId: 'C13', nameTH: 'ที่ปรึกษากฎหมาย', nameEN: 'Legal Consultant', salaryBaseTier: 'E4', baseMonthlySalaryRangeTHB: { min: 30000, max: 65000 }, specialCareerModule: 'regulated_legal' },
  { id: 'C13-10', groupId: 'C13', nameTH: 'เจ้าหน้าที่คุมประพฤติ', nameEN: 'Probation Officer', salaryBaseTier: 'E2', baseMonthlySalaryRangeTHB: { min: 15000, max: 25000 }, civilServiceSubTrack: 'civilian_korkor' },

  // C14: ราชการและสาธารณะ (12)
  { id: 'C14-01', groupId: 'C14', nameTH: 'เจ้าพนักงานธุรการ', nameEN: 'Civil Admin Clerk', requiredEducationLevels: ['vocational_diploma_pws', 'bachelor'], civilServiceSubTrack: 'civilian_korkor', specialCareerModule: 'civil_service_track' },
  { id: 'C14-02', groupId: 'C14', nameTH: 'นักวิชาการคอมพิวเตอร์', nameEN: 'Public Sector IT Officer', salaryBaseTier: 'E3', baseMonthlySalaryRangeTHB: { min: 20000, max: 36000 }, acceptedMajorIds: ['computer_science', 'information_technology'], civilServiceSubTrack: 'civilian_korkor', specialCareerModule: 'civil_service_track' },
  { id: 'C14-03', groupId: 'C14', nameTH: 'นักทรัพยากรบุคคลภาครัฐ', nameEN: 'Public HR Officer', civilServiceSubTrack: 'civilian_korkor', specialCareerModule: 'civil_service_track' },
  { id: 'C14-04', groupId: 'C14', nameTH: 'เจ้าหน้าที่ทะเบียน', nameEN: 'Civil Registrar', civilServiceSubTrack: 'civilian_korkor', specialCareerModule: 'civil_service_track' },
  { id: 'C14-05', groupId: 'C14', nameTH: 'ปลัดอำเภอ', nameEN: 'District Chief Officer', salaryBaseTier: 'E3', baseMonthlySalaryRangeTHB: { min: 20000, max: 40000 }, acceptedMajorIds: ['political_science', 'law'], requiresWorkCountryCitizenship: true, civilServiceSubTrack: 'civilian_korkor', specialCareerModule: 'civil_service_track' },
  { id: 'C14-06', groupId: 'C14', nameTH: 'นักพัฒนาชุมชน', nameEN: 'Community Development Officer', civilServiceSubTrack: 'civilian_korkor', specialCareerModule: 'civil_service_track' },
  { id: 'C14-07', groupId: 'C14', nameTH: 'นักวิเคราะห์นโยบายและแผน', nameEN: 'Policy & Plan Analyst', salaryBaseTier: 'E3', baseMonthlySalaryRangeTHB: { min: 20000, max: 38000 }, civilServiceSubTrack: 'civilian_korkor', specialCareerModule: 'civil_service_track' },
  { id: 'C14-08', groupId: 'C14', nameTH: 'เจ้าพนักงานภาษี', nameEN: 'Tax Officer', acceptedMajorIds: ['accounting', 'law', 'business_admin'], civilServiceSubTrack: 'civilian_korkor', specialCareerModule: 'civil_service_track' },
  { id: 'C14-09', groupId: 'C14', nameTH: 'เจ้าหน้าที่ศุลกากร', nameEN: 'Customs Officer', salaryBaseTier: 'E3', baseMonthlySalaryRangeTHB: { min: 20000, max: 38000 }, civilServiceSubTrack: 'civilian_korkor', specialCareerModule: 'civil_service_track', requiresCleanEthicsRecord: true },
  { id: 'C14-10', groupId: 'C14', nameTH: 'เจ้าหน้าที่การทูต', nameEN: 'Diplomat', salaryBaseTier: 'E3', baseMonthlySalaryRangeTHB: { min: 22000, max: 45000 }, minSkillLevels: { language: 65, public_admin: 40 }, requiresWorkCountryCitizenship: true, civilServiceSubTrack: 'civilian_korkor', specialCareerModule: 'civil_service_track' },
  { id: 'C14-11', groupId: 'C14', nameTH: 'เจ้าหน้าที่เทศบาล', nameEN: 'Municipal Officer', civilServiceSubTrack: 'local_admin', specialCareerModule: 'civil_service_track' },
  { id: 'C14-12', groupId: 'C14', nameTH: 'เจ้าหน้าที่รัฐวิสาหกิจ', nameEN: 'State Enterprise Officer', salaryBaseTier: 'E3', baseMonthlySalaryRangeTHB: { min: 20000, max: 38000 }, civilServiceSubTrack: 'state_enterprise', specialCareerModule: 'civil_service_track' },

  // C15: ความปลอดภัยและกู้ภัย (10)
  { id: 'C15-01', groupId: 'C15', nameTH: 'ตำรวจสายตรวจ', nameEN: 'Patrol Police Officer', minFitness: 50, disqualifyingCriminalCategories: ['violent', 'theft', 'fraud', 'corruption'], requiresWorkCountryCitizenship: true, requiresCleanEthicsRecord: true, civilServiceSubTrack: 'police', specialCareerModule: 'police_and_rescue', rankCountHint: 5 },
  { id: 'C15-02', groupId: 'C15', nameTH: 'ตำรวจจราจร', nameEN: 'Traffic Police Officer', minFitness: 45, disqualifyingCriminalCategories: ['violent', 'theft', 'fraud', 'corruption'], requiresWorkCountryCitizenship: true, requiresCleanEthicsRecord: true, civilServiceSubTrack: 'police', specialCareerModule: 'police_and_rescue', rankCountHint: 5 },
  { id: 'C15-03', groupId: 'C15', nameTH: 'ตำรวจสืบสวน', nameEN: 'Detective Police Officer', salaryBaseTier: 'E3', baseMonthlySalaryRangeTHB: { min: 20000, max: 38000 }, requiredEducationLevels: ['bachelor'], minFitness: 50, minSkillLevels: { tactical_rescue: 45, law_justice: 40 }, disqualifyingCriminalCategories: ['violent', 'theft', 'fraud', 'corruption'], requiresWorkCountryCitizenship: true, requiresCleanEthicsRecord: true, civilServiceSubTrack: 'police', specialCareerModule: 'police_and_rescue', rankCountHint: 5 },
  { id: 'C15-04', groupId: 'C15', nameTH: 'ตำรวจตรวจคนเข้าเมือง', nameEN: 'Immigration Police Officer', minFitness: 45, minSkillLevels: { language: 45, tactical_rescue: 35 }, disqualifyingCriminalCategories: ['violent', 'theft', 'fraud', 'corruption'], requiresWorkCountryCitizenship: true, requiresCleanEthicsRecord: true, civilServiceSubTrack: 'police', specialCareerModule: 'police_and_rescue', rankCountHint: 5 },
  { id: 'C15-05', groupId: 'C15', nameTH: 'ทหารบก', nameEN: 'Royal Thai Army Personnel', minFitness: 55, requiresWorkCountryCitizenship: true, civilServiceSubTrack: 'military', specialCareerModule: 'military_and_conscription', rankCountHint: 6 },
  { id: 'C15-06', groupId: 'C15', nameTH: 'ทหารเรือ', nameEN: 'Royal Thai Navy Personnel', minFitness: 55, requiresWorkCountryCitizenship: true, civilServiceSubTrack: 'military', specialCareerModule: 'military_and_conscription', rankCountHint: 6 },
  { id: 'C15-07', groupId: 'C15', nameTH: 'ทหารอากาศ', nameEN: 'Royal Thai Air Force Personnel', minFitness: 55, requiresWorkCountryCitizenship: true, civilServiceSubTrack: 'military', specialCareerModule: 'military_and_conscription', rankCountHint: 6 },
  { id: 'C15-08', groupId: 'C15', nameTH: 'เจ้าหน้าที่ดับเพลิง', nameEN: 'Firefighter', minFitness: 55, annualInjuryRisk: 0.16, civilServiceSubTrack: 'local_admin', specialCareerModule: 'police_and_rescue' },
  { id: 'C15-09', groupId: 'C15', nameTH: 'เจ้าหน้าที่กู้ภัย', nameEN: 'Rescue Worker', salaryBaseTier: 'E1', baseMonthlySalaryRangeTHB: { min: 12000, max: 20000 }, requiredEducationLevels: [], minFitness: 50, annualInjuryRisk: 0.14, specialCareerModule: 'police_and_rescue' },
  { id: 'C15-10', groupId: 'C15', nameTH: 'เจ้าหน้าที่ราชทัณฑ์', nameEN: 'Corrections Officer', disqualifyingCriminalCategories: ['violent', 'theft', 'fraud', 'corruption'], requiresCleanEthicsRecord: true, civilServiceSubTrack: 'civilian_korkor', specialCareerModule: 'police_and_rescue' },

  // C16: การบินและเดินเรือ (10)
  { id: 'C16-01', groupId: 'C16', nameTH: 'นักบินพาณิชย์', nameEN: 'Commercial Pilot', requiredCredentialCodes: ['LIC_PILOT_CPL'], minHealth: 70, minSkillLevels: { aviation_marine: 65, language: 55 }, specialCareerModule: 'regulated_aviation' },
  { id: 'C16-02', groupId: 'C16', nameTH: 'ลูกเรือสายการบิน', nameEN: 'Flight Attendant', salaryBaseTier: 'E3', baseMonthlySalaryRangeTHB: { min: 22000, max: 40000 }, minHealth: 60, minSkillLevels: { language: 55, service: 45 }, specialCareerModule: 'regulated_aviation' },
  { id: 'C16-03', groupId: 'C16', nameTH: 'เจ้าหน้าที่ภาคพื้น', nameEN: 'Airline Ground Staff', salaryBaseTier: 'E2', baseMonthlySalaryRangeTHB: { min: 16000, max: 25000 }, minSkillLevels: { service: 40, language: 40 }, specialCareerModule: 'regulated_aviation' },
  { id: 'C16-04', groupId: 'C16', nameTH: 'ผู้ควบคุมจราจรทางอากาศ', nameEN: 'Air Traffic Controller', requiredCredentialCodes: ['LIC_ATC'], minHealth: 65, minSkillLevels: { aviation_marine: 60, language: 65 }, baseAnnualStressDelta: 12, specialCareerModule: 'regulated_aviation' },
  { id: 'C16-05', groupId: 'C16', nameTH: 'ช่างอากาศยาน', nameEN: 'Aircraft Maintenance Engineer', salaryBaseTier: 'E3', baseMonthlySalaryRangeTHB: { min: 25000, max: 45000 }, requiredCredentialCodes: ['LIC_AIRCRAFT_MECH'], specialCareerModule: 'regulated_aviation' },
  { id: 'C16-06', groupId: 'C16', nameTH: 'เจ้าหน้าที่จัดตารางบิน', nameEN: 'Flight Dispatcher', salaryBaseTier: 'E3', baseMonthlySalaryRangeTHB: { min: 22000, max: 38000 }, requiredCredentialCodes: ['LIC_FLIGHT_DISPATCH'], specialCareerModule: 'regulated_aviation' },
  { id: 'C16-07', groupId: 'C16', nameTH: 'กัปตันเรือพาณิชย์', nameEN: 'Merchant Marine Captain', requiredCredentialCodes: ['LIC_MARITIME_MASTER'], minHealth: 60, minSkillLevels: { aviation_marine: 65 }, specialCareerModule: 'regulated_aviation' },
  { id: 'C16-08', groupId: 'C16', nameTH: 'นายประจำเรือ', nameEN: 'Ship Officer', salaryBaseTier: 'E3', baseMonthlySalaryRangeTHB: { min: 25000, max: 45000 }, requiredCredentialCodes: ['LIC_MARITIME_OFFICER'], specialCareerModule: 'regulated_aviation' },
  { id: 'C16-09', groupId: 'C16', nameTH: 'ช่างเครื่องเรือ', nameEN: 'Marine Engineer', salaryBaseTier: 'E3', baseMonthlySalaryRangeTHB: { min: 25000, max: 45000 }, requiredCredentialCodes: ['LIC_MARINE_ENG'], specialCareerModule: 'regulated_aviation' },
  { id: 'C16-10', groupId: 'C16', nameTH: 'เจ้าหน้าที่ท่าเรือ', nameEN: 'Port Operations Officer', salaryBaseTier: 'E2', baseMonthlySalaryRangeTHB: { min: 16000, max: 26000 } },

  // C17: ขนส่งและโลจิสติกส์ (10)
  { id: 'C17-01', groupId: 'C17', nameTH: 'คนขับแท็กซี่', nameEN: 'Taxi Driver', minAge: 20, requiredCredentialCodes: ['LIC_DRIVER_PUBLIC'], disqualifyingCriminalCategories: ['violent'] },
  { id: 'C17-02', groupId: 'C17', nameTH: 'คนขับรถโดยสาร', nameEN: 'Bus Driver', minAge: 22, requiredCredentialCodes: ['LIC_DRIVER_HEAVY_PUBLIC'], disqualifyingCriminalCategories: ['violent'] },
  { id: 'C17-03', groupId: 'C17', nameTH: 'คนขับรถบรรทุก', nameEN: 'Truck Driver', minAge: 22, requiredCredentialCodes: ['LIC_DRIVER_TRUCK'] },
  { id: 'C17-04', groupId: 'C17', nameTH: 'คนขับรถไฟ', nameEN: 'Train Driver', salaryBaseTier: 'E3', baseMonthlySalaryRangeTHB: { min: 20000, max: 35000 }, minHealth: 60, civilServiceSubTrack: 'state_enterprise' },
  { id: 'C17-05', groupId: 'C17', nameTH: 'พนักงานเดินรถ', nameEN: 'Transit Conductor', salaryBaseTier: 'E1', baseMonthlySalaryRangeTHB: { min: 12000, max: 18000 } },
  { id: 'C17-06', groupId: 'C17', nameTH: 'พนักงานส่งพัสดุ', nameEN: 'Parcel Courier', salaryBaseTier: 'E1', baseMonthlySalaryRangeTHB: { min: 12000, max: 20000 }, requiredCredentialCodes: ['LIC_DRIVER_MOTO'] },
  { id: 'C17-07', groupId: 'C17', nameTH: 'ไรเดอร์ส่งอาหาร', nameEN: 'Food Delivery Rider', salaryBaseTier: 'E1', baseMonthlySalaryRangeTHB: { min: 12000, max: 22000 }, payModel: 'daily_wage', requiredCredentialCodes: ['LIC_DRIVER_MOTO'] },
  { id: 'C17-08', groupId: 'C17', nameTH: 'พนักงานขับรถรับจ้าง', nameEN: 'Private Hire Driver', requiredCredentialCodes: ['LIC_DRIVER_CAR'], disqualifyingCriminalCategories: ['violent'] },
  { id: 'C17-09', groupId: 'C17', nameTH: 'เจ้าหน้าที่โลจิสติกส์', nameEN: 'Logistics Coordinator', salaryBaseTier: 'E3', baseMonthlySalaryRangeTHB: { min: 20000, max: 35000 }, requiredEducationLevels: ['bachelor'] },
  { id: 'C17-10', groupId: 'C17', nameTH: 'เจ้าหน้าที่นำเข้าส่งออก', nameEN: 'Import-Export Specialist', salaryBaseTier: 'E3', baseMonthlySalaryRangeTHB: { min: 20000, max: 36000 }, requiredEducationLevels: ['bachelor'] },

  // C18: เกษตรและประมง (14)
  { id: 'C18-01', groupId: 'C18', nameTH: 'ชาวนา', nameEN: 'Rice Farmer' },
  { id: 'C18-02', groupId: 'C18', nameTH: 'ชาวสวนยาง', nameEN: 'Rubber Farmer' },
  { id: 'C18-03', groupId: 'C18', nameTH: 'ชาวสวนปาล์ม', nameEN: 'Oil Palm Farmer' },
  { id: 'C18-04', groupId: 'C18', nameTH: 'ชาวสวนผลไม้', nameEN: 'Fruit Orchard Farmer' },
  { id: 'C18-05', groupId: 'C18', nameTH: 'เกษตรกรปลูกผัก', nameEN: 'Vegetable Farmer' },
  { id: 'C18-06', groupId: 'C18', nameTH: 'เกษตรกรปลูกอ้อย', nameEN: 'Sugarcane Farmer' },
  { id: 'C18-07', groupId: 'C18', nameTH: 'เกษตรกรปลูกกาแฟ', nameEN: 'Coffee Grower' },
  { id: 'C18-08', groupId: 'C18', nameTH: 'ผู้เพาะเห็ด', nameEN: 'Mushroom Grower' },
  { id: 'C18-09', groupId: 'C18', nameTH: 'ผู้เลี้ยงไก่', nameEN: 'Poultry Farmer' },
  { id: 'C18-10', groupId: 'C18', nameTH: 'ผู้เลี้ยงโค', nameEN: 'Cattle Farmer' },
  { id: 'C18-11', groupId: 'C18', nameTH: 'ผู้เลี้ยงปลา', nameEN: 'Fish Farmer' },
  { id: 'C18-12', groupId: 'C18', nameTH: 'ชาวประมง', nameEN: 'Fisherman', annualInjuryRisk: 0.12 },
  { id: 'C18-13', groupId: 'C18', nameTH: 'ผู้เพาะเลี้ยงกุ้ง', nameEN: 'Shrimp Farmer' },
  { id: 'C18-14', groupId: 'C18', nameTH: 'นักส่งเสริมการเกษตร', nameEN: 'Agricultural Extension Officer', salaryBaseTier: 'E2', baseMonthlySalaryRangeTHB: { min: 15000, max: 25000 }, payModel: 'monthly_salary', requiredEducationLevels: ['bachelor'], acceptedMajorIds: ['agriculture_fisheries'], civilServiceSubTrack: 'civilian_korkor' },

  // C19: อาหารและเครื่องดื่ม (10)
  { id: 'C19-01', groupId: 'C19', nameTH: 'พ่อครัวแม่ครัว', nameEN: 'Cook', minSkillLevels: { cooking: 25 } },
  { id: 'C19-02', groupId: 'C19', nameTH: 'เชฟ', nameEN: 'Chef', salaryBaseTier: 'E3', baseMonthlySalaryRangeTHB: { min: 20000, max: 40000 }, minSkillLevels: { cooking: 50, management: 30 } },
  { id: 'C19-03', groupId: 'C19', nameTH: 'เชฟขนมหวาน', nameEN: 'Pastry Chef', salaryBaseTier: 'E2', baseMonthlySalaryRangeTHB: { min: 15000, max: 28000 }, minSkillLevels: { cooking: 45 } },
  { id: 'C19-04', groupId: 'C19', nameTH: 'คนทำขนมปัง', nameEN: 'Baker', minSkillLevels: { cooking: 30 } },
  { id: 'C19-05', groupId: 'C19', nameTH: 'บาริสต้า', nameEN: 'Barista', minSkillLevels: { cooking: 25, service: 25 } },
  { id: 'C19-06', groupId: 'C19', nameTH: 'พนักงานเสิร์ฟ', nameEN: 'Waiter / Server' },
  { id: 'C19-07', groupId: 'C19', nameTH: 'พนักงานล้างจาน', nameEN: 'Dishwasher', rankCountHint: 3 },
  { id: 'C19-08', groupId: 'C19', nameTH: 'พ่อค้าแม่ค้าอาหารริมทาง', nameEN: 'Street Food Vendor', salaryBaseTier: 'S', payModel: 'business_owner_draw', allowedContractKinds: ['freelance_deliverable'] },
  { id: 'C19-09', groupId: 'C19', nameTH: 'ผู้จัดเลี้ยง', nameEN: 'Caterer', salaryBaseTier: 'E2', baseMonthlySalaryRangeTHB: { min: 15000, max: 30000 }, payModel: 'per_project_deliverable' },
  { id: 'C19-10', groupId: 'C19', nameTH: 'นักพัฒนาสูตรอาหาร', nameEN: 'Food R&D Specialist', salaryBaseTier: 'E3', baseMonthlySalaryRangeTHB: { min: 20000, max: 36000 }, requiredEducationLevels: ['bachelor'], acceptedMajorIds: ['hospitality_culinary', 'natural_sciences'] },

  // C20: โรงแรมและท่องเที่ยว (10)
  { id: 'C20-01', groupId: 'C20', nameTH: 'พนักงานโรงแรม', nameEN: 'Hotel Staff', minSkillLevels: { hospitality_tourism: 30, language: 35 } },
  { id: 'C20-02', groupId: 'C20', nameTH: 'พนักงานสำรองห้องพัก', nameEN: 'Reservation Agent', minSkillLevels: { computing: 30, language: 35 } },
  { id: 'C20-03', groupId: 'C20', nameTH: 'มัคคุเทศก์', nameEN: 'Tour Guide', requiredCredentialCodes: ['LIC_TOUR_GUIDE'], minSkillLevels: { language: 50, hospitality_tourism: 40 } },
  { id: 'C20-04', groupId: 'C20', nameTH: 'เจ้าหน้าที่บริษัททัวร์', nameEN: 'Travel Agency Officer', minSkillLevels: { hospitality_tourism: 35, language: 40 } },
  { id: 'C20-05', groupId: 'C20', nameTH: 'ผู้จัดงานอีเวนต์', nameEN: 'Event Organizer', salaryBaseTier: 'E3', baseMonthlySalaryRangeTHB: { min: 20000, max: 38000 }, baseAnnualStressDelta: 8 },
  { id: 'C20-06', groupId: 'C20', nameTH: 'พนักงานรีสอร์ต', nameEN: 'Resort Staff' },
  { id: 'C20-07', groupId: 'C20', nameTH: 'ผู้ประสานงานท่องเที่ยว', nameEN: 'Tourism Coordinator', minSkillLevels: { hospitality_tourism: 35, language: 40 } },
  { id: 'C20-08', groupId: 'C20', nameTH: 'พนักงานเรือท่องเที่ยว', nameEN: 'Tour Boat Crew', minFitness: 40, annualInjuryRisk: 0.06 },
  { id: 'C20-09', groupId: 'C20', nameTH: 'ผู้ดูแลสถานที่ท่องเที่ยว', nameEN: 'Tourist Attraction Caretaker' },
  { id: 'C20-10', groupId: 'C20', nameTH: 'เจ้าหน้าที่ศูนย์ประชุม', nameEN: 'Convention Center Officer' },
];

export const OCCUPATIONS_PART_2: Occupation[] = SPECS_PART_2.map(buildOccupation);

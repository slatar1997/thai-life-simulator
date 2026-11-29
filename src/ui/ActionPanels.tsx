import { useState } from 'react';
import type { CareerGroupId, GameState, HospitalTier, MinigameType, Person, Relationship } from '../domain/index.ts';
import { ACTIVITIES_CATALOG } from '../data/activities/index.ts';
import { HOUSING_CATALOG, INSURANCE_CATALOG, VEHICLE_CATALOG } from '../data/assets/index.ts';
import { ALL_LOCATIONS } from '../data/locations/index.ts';
import {
  CAREER_GROUPS,
  FREELANCE_SERVICES,
  getOccupationById,
  getRankById,
  LICENSE_CATALOG,
  OCCUPATIONS,
  OCCUPATIONS_BY_GROUP,
  PART_TIME_JOBS,
} from '../data/careers/index.ts';
import {
  ALL_EDUCATION_PROGRAMS,
  CORE_DECAYABLE_SKILLS,
  EDUCATION_PROGRAM_BY_ID,
  EDUCATION_UI_CATEGORY_LABELS,
  THAI_UNIVERSITIES,
  universityOffersProgram,
  UNIVERSITY_TIER_LABELS,
  type UniversityTierId,
  getEducationProgramCategory,
  SKILL_META_BY_CODE,
} from '../data/education/index.ts';
import { evaluateHardRequirements, getSalaryRaiseBlockTH } from '../engine/career/index.ts';
import { getWorkAssignment } from '../data/careers/workAssignments.ts';
import { WORK_TRACK_REQUIRED_SUCCESSES } from '../engine/career/workAssignments.ts';
import { MedicalTrainingPanel } from './MedicalTrainingPanel.tsx';
import { getEducationAdmissionAgeBlockTH, getEducationReturnBlockTH } from '../engine/education/index.ts';
import { THAI_PROVINCES_77 } from '../engine/core/index.ts';
import { ALL_MINIGAME_TYPES, evaluateAchievements } from '../engine/meta/index.ts';
import { generateOfflineNpcDialogue } from '../engine/world/index.ts';

export type TabId = 'life' | 'family' | 'career' | 'finance' | 'health' | 'ventures';

interface ActionPanelsProps {
  tab: TabId;
  state: GameState;
  onAction: (moduleId: string, actionId: string, cost: number, payload?: Record<string, unknown>) => void;
  onOpenPolitics?: () => void;
  onOpenMinigame: (minigameId: MinigameType, nameTH: string) => void;
}

const THAI_REGION_TH: Record<string, string> = {
  bangkok: 'กรุงเทพมหานคร',
  central: 'ภาคกลาง',
  east: 'ภาคตะวันออก',
  northeast: 'ภาคตะวันออกเฉียงเหนือ',
  north: 'ภาคเหนือ',
  west: 'ภาคตะวันตก',
  south: 'ภาคใต้',
};

const FREELANCE_STATUS_TH: Record<string, string> = {
  in_production: 'กำลังดำเนินการ',
  revision_requested: 'รอแก้ไขงาน',
  disputed: 'ข้อพิพาท',
  funding_or_quoted: 'เสนอราคาแล้ว',
};

const ROMANTIC_STAGE_TH: Record<string, string> = {
  talking: 'คนคุย',
  dating: 'คบหาดูใจ',
  exclusive: 'แฟนจริงจัง',
  cohabiting: 'อยู่ด้วยกัน',
  engaged: 'คู่หมั้น',
  married: 'คู่สมรส',
};

const RELATION_TH: Record<string, string> = {
  family: 'ครอบครัว',
  romantic: 'คนรัก',
  social: 'เพื่อน/สังคม',
  school: 'เพื่อนโรงเรียน',
  workplace: 'คอนเนกชันที่ทำงาน',
};

const APP_STAGE_TH: Record<string, string> = {
  submitted: 'ยื่นใบสมัครแล้ว',
  screening: 'รอคัดกรองเอกสาร',
  interview: 'นัดสัมภาษณ์',
  exam_called: 'เรียกสอบคัดเลือก',
  pending_result: 'รอประกาศผล',
  skill_test: 'ทดสอบทักษะ',
  offer_received: 'ได้รับข้อเสนองาน!',
  rejected: 'ไม่ผ่านคัดเลือก',
  withdrawn: 'ถอนใบสมัคร',
};

const ACHIEVEMENT_TH: Record<string, string> = {
  achievement_starter: 'ก้าวแรกของชีวิต',
  achievement_coming_of_age: 'บรรลุนิติภาวะ (18 ปี)',
  achievement_senior_citizen: 'ผู้สูงวัยทรงคุณค่า (60 ปี)',
  achievement_scholar: 'นักปราชญ์ (สติปัญญา 85+)',
  achievement_famous: 'คนดังระดับประเทศ',
  achievement_millionaire: 'เศรษฐีเงินล้าน',
  achievement_entrepreneur: 'เจ้าของกิจการ',
  achievement_dynasty_heir: 'ผู้สืบทอดตระกูล',
};

function getRoleLabelTH(rel: Relationship, protagonist: Person | undefined, other: Person): string {
  const roleOfOther = rel.personAId === other.id ? rel.roleAtoB : rel.roleBtoA;
  const isMale = other.birthSex === 'male';
  switch (roleOfOther) {
    case 'biological_parent':
      return isMale ? 'คุณพ่อ' : 'คุณแม่';
    case 'adoptive_parent':
      return isMale ? 'พ่อบุญธรรม' : 'แม่บุญธรรม';
    case 'step_parent':
      return isMale ? 'พ่อเลี้ยง' : 'แม่เลี้ยง';
    case 'guardian':
      return isMale ? 'ผู้ปกครอง (ปู่/ตา/ลุง)' : 'ผู้ปกครอง (ย่า/ยาย/ป้า)';
    case 'grandparent':
      return isMale ? 'คุณปู่/คุณตา' : 'คุณย่า/คุณยาย';
    case 'sibling': {
      const older = protagonist ? other.age >= protagonist.age : true;
      if (older) return isMale ? 'พี่ชาย' : 'พี่สาว';
      return isMale ? 'น้องชาย' : 'น้องสาว';
    }
    case 'child':
      return isMale ? 'ลูกชาย' : 'ลูกสาว';
    case 'spouse':
      return isMale ? 'สามี (คู่สมรส)' : 'ภรรยา (คู่สมรส)';
    case 'classmate':
      return 'เพื่อนร่วมห้อง';
    case 'coworker':
      return 'คอนเนกชันที่ทำงาน';
    case 'friend':
    case 'best_friend':
      return roleOfOther === 'best_friend' ? 'เพื่อนสนิท' : 'เพื่อน';
    default: {
      const base = RELATION_TH[rel.relationCategory] ?? rel.relationCategory;
      return rel.romanticAxes?.stage
        ? `${base} (${ROMANTIC_STAGE_TH[rel.romanticAxes.stage] ?? rel.romanticAxes.stage})`
        : base;
    }
  }
}

const PRACTICE_SKILLS: readonly { code: string; label: string }[] = CORE_DECAYABLE_SKILLS.map((s) => ({
  code: s.skillCode,
  label: s.nameTH,
}));

const CAREER_GROUP_LIST = Object.values(CAREER_GROUPS);

export function ActionPanels({ tab, state, onAction, onOpenMinigame, onOpenPolitics }: ActionPanelsProps) {
  const [relFilter, setRelFilter] = useState<'all' | 'family' | 'friends' | 'workplace' | 'romantic' | 'inactive'>('all');
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null);
  const [selectedSkill, setSelectedSkill] = useState('communication');
  const [eduFunding, setEduFunding] = useState<'family' | 'loan_scholarship' | 'self'>('family');
  const [eduCategory, setEduCategory] = useState<string>('all');
  const [eduSearch, setEduSearch] = useState('');
  const [eduUniTier, setEduUniTier] = useState<UniversityTierId | 'all' | 'vocational'>('all');
  const [eduUniId, setEduUniId] = useState<string>('uni_cu');
  const [showTransferPicker, setShowTransferPicker] = useState(false);
  const [careerGroup, setCareerGroup] = useState<'all' | CareerGroupId>('all');
  const [careerSearch, setCareerSearch] = useState('');
  const [careerEligibilityFilter, setCareerEligibilityFilter] = useState<'all' | 'eligible' | 'vacancies'>('all');
  const [careerVisibleCount, setCareerVisibleCount] = useState(20);
  const [showAllPartTime, setShowAllPartTime] = useState(false);
  const [showLicenses, setShowLicenses] = useState(false);
  const [selectedFreelanceId, setSelectedFreelanceId] = useState(FREELANCE_SERVICES[0]?.id ?? 'FL-01');
  const [hospitalTier, setHospitalTier] = useState<HospitalTier>('universal_gold_card');
  const [assetShopTab, setAssetShopTab] = useState<'real_estate' | 'vehicles' | 'insurance'>('real_estate');
  const [buyWithLoan, setBuyWithLoan] = useState(false);
  const [buyUsedCar, setBuyUsedCar] = useState(false);
  const [careerSubTab, setCareerSubTab] = useState<'education' | 'jobs'>('education');
  const [financeSubTab, setFinanceSubTab] = useState<'bank' | 'shop' | 'ledger'>('bank');
  const [healthSubTab, setHealthSubTab] = useState<'medical' | 'hobbies' | 'travel'>('medical');
  const [selectedForeignId, setSelectedForeignId] = useState<string>('JP-TYO');
  const [showPetShop, setShowPetShop] = useState(false);
  const [bankAmountInput, setBankAmountInput] = useState('10000');
  const [selectedProvinceDraft, setSelectedProvince] = useState<string | null>(null);
  const currentThaiProvince = THAI_PROVINCES_77.some((p) => p.id === state.world.currentLocationId)
    ? state.world.currentLocationId
    : 'TH-10';
  const selectedProvince = selectedProvinceDraft ?? currentThaiProvince;

  const prot = state.people[state.protagonistId];
  const age = prot?.age ?? 0;

  if (tab === 'life') {
    const categoryIcon: Record<string, string> = {
      birth: '👶',
      education: '🎓',
      career: '💼',
      finance: '💰',
      family: '❤️',
      health: '🏥',
      law: '⚖️',
      activity: '🎯',
      meta: '⭐',
      death: '🪦',
    };
    const recent = [...state.dynasty.lifeLog].slice(-80);
    const grouped: Array<{ key: string; age: number; yearCE: number; items: typeof recent }> = [];
    for (const entry of recent) {
      const k = `${entry.yearCE}_${entry.age}`;
      const last = grouped[grouped.length - 1];
      if (last && last.key === k) {
        last.items.push(entry);
      } else {
        grouped.push({ key: k, age: entry.age, yearCE: entry.yearCE, items: [entry] });
      }
    }
    const blocks = [...grouped].reverse();

    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wide text-rose-700 dark:text-rose-300">บันทึกชีวิต (Life Log)</h3>
          <span className="text-[11px] text-slate-500">ทั้งหมด {state.dynasty.lifeLog.length} เหตุการณ์</span>
        </div>
        <div className="space-y-3 text-sm">
          {blocks.length === 0 ? (
            <p className="rounded-2xl bg-white p-4 text-center text-slate-500 shadow-sm dark:bg-slate-900">
              ยังไม่มีบันทึกเหตุการณ์ กด &quot;+1 ปี&quot; เพื่อเริ่มใช้ชีวิต
            </p>
          ) : (
            blocks.map((block) => (
              <div key={block.key}>
                <div className="mb-1.5 flex items-center gap-2">
                  <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 dark:bg-rose-950/70 dark:text-rose-300">
                    อายุ {block.age} ปี · พ.ศ. {block.yearCE + 543}
                  </span>
                  <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                </div>
                <div className="space-y-1.5 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                  {block.items.map((e) => (
                    <div key={e.id} className="flex items-start gap-2 text-[13px] leading-relaxed text-slate-800 dark:text-slate-100">
                      <span className="mt-0.5 shrink-0 text-sm">{categoryIcon[e.category] ?? '📌'}</span>
                      <div>{e.textTH}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  if (tab === 'family') {
    const allRels = Object.values(state.relationships).filter(
      (r) => r.personAId === state.protagonistId || r.personBId === state.protagonistId,
    );
    const isInactiveRel = (r: (typeof allRels)[number]): boolean => {
      if (r.relationCategory === 'family') return false;
      const oid = r.personAId === state.protagonistId ? r.personBId : r.personAId;
      const o = state.people[oid];
      return (
        r.status === 'distant' ||
        r.status === 'estranged' ||
        r.status === 'blocked' ||
        r.status === 'divorced_ended' ||
        r.status === 'deceased_historical' ||
        (o ? !o.isAlive : false)
      );
    };
    const inactiveCount = allRels.filter(isInactiveRel).length;
    const rels = allRels.filter((r) => {
      if (relFilter === 'inactive') return isInactiveRel(r);
      if (isInactiveRel(r)) return false;
      if (relFilter === 'all') return true;
      if (relFilter === 'friends') return r.relationCategory === 'school' || r.relationCategory === 'social';
      return r.relationCategory === relFilter;
    });
    const pets = Object.values(state.ventures.pets).filter((p) => p.status === 'alive');
    const spouse = prot?.spouseId ? state.people[prot.spouseId] : null;

    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-rose-700 dark:text-rose-300">ครอบครัว เพื่อน และคอนเนกชัน ({allRels.length - inactiveCount})</h3>
          <div className="flex flex-wrap gap-1.5">
            {state.education.enrolledProgramIds.length > 0 && (
              <button
                type="button"
                onClick={() => onAction('family', 'make_friend', 1, { channel: 'school' })}
                className="rounded-lg bg-sky-600 px-3 py-2 text-[13px] font-medium text-white hover:bg-sky-700 disabled:opacity-40"
              >
                หาเพื่อนโรงเรียน
              </button>
            )}
            {age >= 6 && (
              <button
                type="button"
                onClick={() => onAction('family', 'make_friend', 1, { channel: 'social' })}
                className="rounded-lg bg-teal-600 px-3 py-2 text-[13px] font-medium text-white hover:bg-teal-700 disabled:opacity-40"
              >
                หาเพื่อนใหม่
              </button>
            )}
            {age >= 15 && (
              <button
                type="button"
                onClick={() => onAction('family', 'make_friend', 1, { channel: 'workplace' })}
                className="rounded-lg bg-indigo-600 px-3 py-2 text-[13px] font-medium text-white hover:bg-indigo-700 disabled:opacity-40"
              >
                สร้างคอนเนกชัน
              </button>
            )}
            {age >= 15 && (
              <button
                type="button"
                onClick={() => onAction('family', 'meet_romantic_partner', 1, { channel: 'activity' })}
                className="rounded-lg bg-rose-600 px-3 py-2 text-[13px] font-medium text-white hover:bg-rose-700 disabled:opacity-40"
              >
                หาคนคุย/คนรัก
              </button>
            )}
            {age >= 18 && (
              <button
                type="button"
                onClick={() => onAction('family', 'meet_romantic_partner', 1, { channel: 'dating_app' })}
                className="rounded-lg bg-pink-600 px-3 py-2 text-[13px] font-medium text-white hover:bg-pink-700 disabled:opacity-40"
              >
                📱 แอปหาคู่ (18+)
              </button>
            )}
            {age >= 10 && (
              <button
                type="button"
                onClick={() => setShowPetShop((v) => !v)}
                className="rounded-lg bg-amber-600 px-3 py-2 text-[13px] font-medium text-white hover:bg-amber-700"
              >
                🐾 ร้านสัตว์เลี้ยง
              </button>
            )}
            {age >= 25 && (
              <button
                type="button"
                onClick={() => onAction('family', 'adopt_child', 0, { childAge: 3 })}
                className="rounded-lg bg-emerald-600 px-3 py-2 text-[13px] font-medium text-white hover:bg-emerald-700"
              >
                👶 รับบุตรบุญธรรม
              </button>
            )}
            {age >= 20 && age <= 45 && (
              <button
                type="button"
                onClick={() => onAction('family', 'conceive_pregnancy', 0, { coParentPersonId: spouse?.id ?? null, isIVF: true })}
                className="rounded-lg bg-pink-600 px-3 py-2 text-[13px] font-medium text-white hover:bg-pink-700"
              >
                🧬 ทำ IVF (฿180K)
              </button>
            )}
            {age >= 18 && (
              <button
                type="button"
                onClick={() => onAction('family', 'move_out_household', 1, { housingType: 'rented_room' })}
                className="rounded-lg bg-slate-700 px-3 py-2 text-[13px] font-medium text-white hover:bg-slate-600 disabled:opacity-40"
              >
                ย้ายออกแยกบ้าน
              </button>
            )}
          </div>
        </div>

        {/* Filter pills */}
        <div className="flex flex-wrap gap-1">
          {(
            [
              ['all', 'ทั้งหมด'],
              ['family', 'ครอบครัว'],
              ['friends', 'เพื่อน'],
              ['workplace', 'คอนเนกชัน'],
              ['romantic', 'คนรัก'],
              ['inactive', `ห่างเหิน/เลิกคบ (${inactiveCount})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setRelFilter(id)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                relFilter === id
                  ? 'bg-rose-600 text-white'
                  : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {showPetShop && (
          <div className="space-y-2 rounded-xl border border-amber-300 bg-amber-50/70 p-3 text-xs dark:border-amber-800 dark:bg-amber-950/30">
            <div className="font-bold text-amber-800 dark:text-amber-300">🐾 เลือกรับเลี้ยง / ซื้อสัตว์เลี้ยง</div>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  ['dog', '🐕 สุนัขคอร์กี้', 'น้องคอร์กี้', false],
                  ['cat', '🐈 แมวส้ม', 'ส้ม', false],
                  ['bird', '🦜 นกแก้วมาคอว์', 'แก้ว', false],
                  ['fish', '🐠 ปลาคาร์ป', 'ทองคำ', false],
                  ['exotic', '🐅 สัตว์แปลกหายาก', 'ขาว', false],
                  ['dog', '🏠 รับเลี้ยงจากศูนย์ (ฟรี)', 'บุญรอด', true],
                ] as const
              ).map(([species, label, nameTH, fromShelter]) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => onAction('family', 'adopt_pet', 0, { species, nameTH, fromShelter })}
                  className="rounded-lg bg-white px-2.5 py-2 text-left font-semibold shadow-xs hover:bg-amber-100 dark:bg-slate-800 dark:hover:bg-slate-700"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {spouse && spouse.isAlive && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50/70 p-2.5 text-xs dark:border-rose-900 dark:bg-rose-950/30">
            <span className="font-semibold">คู่สมรส: {spouse.firstNameTH} {spouse.lastNameTH}</span>
            <div className="flex flex-wrap gap-1.5">
              {age >= 20 && age <= 45 && (
                <button
                  type="button"
                  onClick={() => onAction('family', 'conceive_pregnancy', 1, { coParentPersonId: spouse.id })}
                  className="rounded-lg bg-emerald-600 px-2.5 py-1 text-white hover:bg-emerald-700 disabled:opacity-40"
                >
                  วางแผนมีบุตร
                </button>
              )}
              <button
                type="button"
                onClick={() => onAction('family', 'divorce_spouse', 1, { partnerId: spouse.id })}
                className="rounded-lg bg-slate-600 px-2.5 py-1 text-white hover:bg-slate-700 disabled:opacity-40"
              >
                หย่าร้าง
              </button>
            </div>
          </div>
        )}

        {pets.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {pets.map((pet) => (
              <button
                key={pet.id}
                type="button"
                onClick={() => onAction('family', 'care_pet', 1, { petId: pet.id })}
                className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[13px] text-amber-900 hover:bg-amber-100 disabled:opacity-40 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
              >
                🐾 ดูแล {pet.nameTH} (สุขภาพ {pet.health}%)
              </button>
            ))}
          </div>
        )}

        <div className="grid gap-2">
          {rels.map((rel) => {
            const otherId = rel.personAId === state.protagonistId ? rel.personBId : rel.personAId;
            const other = state.people[otherId];
            if (!other) return null;
            const isExpanded = selectedPersonId === other.id;
                        const dialogue = isExpanded && other.isAlive ? generateOfflineNpcDialogue(state, other.id, 'greeting') : null;
            return (
              <div
                key={rel.id}
                className={`rounded-xl border p-3 text-sm transition ${
                  isExpanded
                    ? 'border-rose-400 bg-white shadow dark:border-rose-700 dark:bg-slate-900'
                    : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedPersonId(isExpanded ? null : other.id)}
                    className="text-left font-semibold text-slate-900 hover:text-rose-700 dark:text-white dark:hover:text-rose-300"
                  >
                    {other.firstNameTH} {other.lastNameTH} {!other.isAlive ? '(ล่วงลับ)' : `(${other.age} ปี)`}{' '}
                    <span className="text-[11px] font-normal text-slate-400">{isExpanded ? '▲ ซ่อนเมนู' : '▼ เลือกคุย/โต้ตอบ'}</span>
                  </button>
                  <span className="shrink-0 rounded bg-slate-200 px-2 py-0.5 text-xs dark:bg-slate-800">
                    {getRoleLabelTH(rel, prot, other)}
                  </span>
                </div>
                {other.npcAutonomy?.occupationTH && (
                  <div className="mt-1 text-[13px] text-slate-600 dark:text-slate-300">
                    {other.npcAutonomy.isPrestigeOccupation ? '🏛️' : '💼'} อาชีพ: {other.npcAutonomy.occupationTH}
                  </div>
                )}
                <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[13px] text-slate-600 dark:text-slate-300">
                  <span>❤️ สนิท {rel.closeness}%</span>
                  <span>🤝 ไว้ใจ {rel.trust}%</span>
                  <span>🙏 นับถือ {rel.respect}%</span>
                  {rel.conflict > 0 ? <span className="font-medium text-rose-600">⚡ ขัดแย้ง {rel.conflict}%</span> : <span className="text-emerald-600">☮️ ไม่มีข้อขัดแย้ง</span>}
                  {rel.status !== 'active' && <span className="col-span-2 text-slate-500">สถานะ: {rel.status === 'distant' ? 'ห่างเหิน' : rel.status === 'estranged' ? 'เลิกคบ' : rel.status === 'blocked' ? 'บล็อก' : rel.status === 'divorced_ended' ? 'จบความสัมพันธ์' : 'ล่วงลับ'}</span>}
                </div>
                {dialogue && (
                  <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] italic text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                    💬 “{dialogue.lineTH}”
                  </div>
                )}
                {other.isAlive && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onAction('family', 'interpersonal', 1, { interpersonalAction: 'talk_chat', targetPersonId: other.id })
                      }
                      className="rounded-lg bg-teal-600 px-3 py-2 text-[13px] text-white hover:bg-teal-700 disabled:opacity-40"
                    >
                      พูดคุย
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onAction('family', 'interpersonal', 1, { interpersonalAction: 'spend_time', targetPersonId: other.id })
                      }
                      className="rounded-lg bg-sky-600 px-3 py-2 text-[13px] text-white hover:bg-sky-700 disabled:opacity-40"
                    >
                      {age >= 15 ? 'ใช้เวลาร่วมกัน (฿200)' : 'ใช้เวลาร่วมกัน'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onAction('family', 'interpersonal', 1, { interpersonalAction: 'ask_advice', targetPersonId: other.id })
                      }
                      className="rounded-lg bg-indigo-600 px-3 py-2 text-[13px] text-white hover:bg-indigo-700 disabled:opacity-40"
                    >
                      ขอคำปรึกษา
                    </button>
                    {(prot?.guardianIds.includes(other.id) || prot?.biologicalParentIds.includes(other.id)) && (
                      <button
                        type="button"
                        onClick={() =>
                          onAction('family', 'interpersonal', 1, {
                            interpersonalAction: 'ask_money',
                            targetPersonId: other.id,
                            amountTHB: age < 15 ? 300 : 1000,
                          })
                        }
                        className="rounded-lg bg-emerald-600 px-3 py-2 text-[13px] text-white hover:bg-emerald-700 disabled:opacity-40"
                      >
                        ขอเงินช่วยเหลือ (฿{age < 15 ? '300' : '1,000'})
                      </button>
                    )}
                    {state.finance.cashTHB >= 500 && (
                      <button
                        type="button"
                        onClick={() =>
                          onAction('family', 'interpersonal', 1, {
                            interpersonalAction: 'give_money',
                            targetPersonId: other.id,
                            amountTHB: 500,
                          })
                        }
                        className="rounded-lg bg-emerald-700 px-3 py-2 text-[13px] text-white hover:bg-emerald-800 disabled:opacity-40"
                      >
                        ให้เงิน ฿500
                      </button>
                    )}
                    {isExpanded && state.finance.cashTHB >= 2000 && (
                      <button
                        type="button"
                        onClick={() =>
                          onAction('family', 'interpersonal', 1, {
                            interpersonalAction: 'give_money',
                            targetPersonId: other.id,
                            amountTHB: 2000,
                          })
                        }
                        className="rounded-lg bg-emerald-800 px-3 py-2 text-[13px] text-white hover:bg-emerald-900 disabled:opacity-40"
                      >
                        ให้เงิน ฿2,000
                      </button>
                    )}
                    {state.finance.cashTHB >= 300 && (
                      <button
                        type="button"
                        onClick={() =>
                          onAction('family', 'interpersonal', 1, {
                            interpersonalAction: 'give_gift',
                            targetPersonId: other.id,
                            amountTHB: 300,
                          })
                        }
                        className="rounded-lg bg-amber-600 px-3 py-2 text-[13px] text-white hover:bg-amber-700 disabled:opacity-40"
                      >
                        ให้ของขวัญ (฿300)
                      </button>
                    )}
                    {isExpanded && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            onAction('family', 'interpersonal', 1, {
                              interpersonalAction: 'help_or_care',
                              targetPersonId: other.id,
                            })
                          }
                          className="rounded-lg bg-cyan-600 px-3 py-2 text-[13px] text-white hover:bg-cyan-700"
                        >
                          ช่วยเหลือ/ดูแล
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onAction('family', 'interpersonal', 1, {
                              interpersonalAction: 'argue',
                              targetPersonId: other.id,
                            })
                          }
                          className="rounded-lg bg-orange-600 px-3 py-2 text-[13px] text-white hover:bg-orange-700"
                        >
                          โต้เถียง
                        </button>
                        {rel.conflict > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              onAction('family', 'interpersonal', 1, {
                                interpersonalAction: 'apologize_reconcile',
                                targetPersonId: other.id,
                              })
                            }
                            className="rounded-lg bg-lime-600 px-3 py-2 text-[13px] text-white hover:bg-lime-700"
                          >
                            ขอโทษ/คืนดี
                          </button>
                        )}
                        {rel.relationCategory === 'romantic' && rel.conflict >= 10 && (
                          <button
                            type="button"
                            onClick={() => onAction('family', 'couples_counseling', 1, { partnerId: other.id })}
                            className="rounded-lg bg-violet-600 px-3 py-2 text-[13px] text-white hover:bg-violet-700"
                          >
                            ปรึกษาชีวิตคู่
                          </button>
                        )}
                        {rel.status === 'blocked' || rel.status === 'estranged' ? (
                          <button
                            type="button"
                            onClick={() =>
                              onAction('family', 'interpersonal', 1, {
                                interpersonalAction: 'reconnect',
                                targetPersonId: other.id,
                              })
                            }
                            className="rounded-lg bg-slate-600 px-3 py-2 text-[13px] text-white hover:bg-slate-700"
                          >
                            กลับมาติดต่อใหม่
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              onAction('family', 'interpersonal', 1, {
                                interpersonalAction: 'cut_or_block',
                                targetPersonId: other.id,
                              })
                            }
                            className="rounded-lg bg-slate-500 px-3 py-2 text-[13px] text-white hover:bg-slate-600"
                          >
                            ห่างเหิน/บล็อก
                          </button>
                        )}
                      </>
                    )}
                    {rel.relationCategory !== 'family' && age >= 18 && other.age >= 18 && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            onAction('family', 'romantic_intimacy', 1, {
                              targetPersonId: other.id,
                              protectedIntimacy: true,
                            })
                          }
                          className="rounded-lg bg-fuchsia-600 px-3 py-2 text-[13px] text-white hover:bg-fuchsia-700"
                        >
                          ❤️ ใกล้ชิด (18+ ป้องกัน)
                        </button>
                        {isExpanded && (
                          <button
                            type="button"
                            onClick={() =>
                              onAction('family', 'romantic_intimacy', 1, {
                                targetPersonId: other.id,
                                protectedIntimacy: false,
                              })
                            }
                            className="rounded-lg bg-fuchsia-800 px-3 py-2 text-[13px] text-white hover:bg-fuchsia-900"
                          >
                            ❤️ ใกล้ชิด (18+ ไม่ป้องกัน)
                          </button>
                        )}
                      </>
                    )}
                    {rel.relationCategory !== 'family' &&
                      age >= 15 &&
                      other.age >= 15 &&
                      ((age < 18 && other.age < 18) || (age >= 18 && other.age >= 18)) && (
                        <button
                          type="button"
                          onClick={() => onAction('family', 'flirt_person', 1, { targetPersonId: other.id })}
                          className="rounded-lg bg-pink-500 px-3 py-2 text-[13px] text-white hover:bg-pink-600 disabled:opacity-40"
                        >
                          💕 {rel.relationCategory === 'romantic' ? 'จีบ/ชวนเดต' : 'จีบ'}
                        </button>
                      )}
                    {rel.relationCategory === 'romantic' && rel.romanticAxes?.stage === 'talking' && (
                      <button
                        type="button"
                        onClick={() =>
                          onAction('family', 'advance_romantic_stage', 1, { partnerId: other.id, targetStage: 'dating' })
                        }
                        className="rounded-lg bg-pink-600 px-3 py-2 text-[13px] text-white hover:bg-pink-700 disabled:opacity-40"
                      >
                        ขอคบเป็นแฟน
                      </button>
                    )}
                    {rel.relationCategory === 'romantic' && rel.romanticAxes?.stage === 'dating' && (
                      <button
                        type="button"
                        onClick={() =>
                          onAction('family', 'advance_romantic_stage', 1, { partnerId: other.id, targetStage: 'exclusive' })
                        }
                        className="rounded-lg bg-pink-700 px-3 py-2 text-[13px] text-white hover:bg-pink-800 disabled:opacity-40"
                      >
                        คบจริงจัง
                      </button>
                    )}
                    {rel.relationCategory === 'romantic' && rel.romanticAxes?.stage === 'exclusive' && age >= 18 && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            onAction('family', 'advance_romantic_stage', 1, { partnerId: other.id, targetStage: 'cohabiting' })
                          }
                          className="rounded-lg bg-purple-600 px-3 py-2 text-[13px] text-white hover:bg-purple-700 disabled:opacity-40"
                        >
                          ชวนอยู่ด้วยกัน
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onAction('family', 'advance_romantic_stage', 1, { partnerId: other.id, targetStage: 'engaged' })
                          }
                          className="rounded-lg bg-rose-500 px-3 py-2 text-[13px] text-white hover:bg-rose-600 disabled:opacity-40"
                        >
                          ขอหมั้น
                        </button>
                      </>
                    )}
                    {rel.relationCategory === 'romantic' && rel.romanticAxes?.stage === 'cohabiting' && age >= 18 && (
                      <button
                        type="button"
                        onClick={() =>
                          onAction('family', 'advance_romantic_stage', 1, { partnerId: other.id, targetStage: 'engaged' })
                        }
                        className="rounded-lg bg-rose-500 px-3 py-2 text-[13px] text-white hover:bg-rose-600 disabled:opacity-40"
                      >
                        ขอหมั้น
                      </button>
                    )}
                    {rel.relationCategory === 'romantic' && age >= 18 && prot?.spouseId !== other.id && (
                      <button
                        type="button"
                        onClick={() => onAction('family', 'marry_partner', 2, { partnerId: other.id })}
                        className="rounded-lg bg-rose-600 px-3 py-2 text-[13px] text-white hover:bg-rose-700 disabled:opacity-40"
                      >
                        💍 แต่งงาน
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (tab === 'career') {
    const enrolledPrograms = state.education.enrolledProgramIds
      .map((id) => EDUCATION_PROGRAM_BY_ID.get(id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
    const isEnrolled = enrolledPrograms.length > 0;
    const completedLevels = new Set(
      Object.values(state.education.credentials)
        .filter((c) => c.status === 'active' && c.educationLevel)
        .map((c) => c.educationLevel!),
    );
    const completedProgramIds = new Set(
      Object.values(state.education.credentials)
        .filter((c) => c.status === 'active' && c.programId)
        .map((c) => c.programId!),
    );
    const academicCredentials = Object.values(state.education.credentials).filter(
      (c) => c.status === 'active' && c.credentialType === 'academic_degree',
    );
    const activeLicenseCodes = new Set(
      Object.values(state.education.credentials)
        .filter((c) => c.status === 'active' && c.credentialType !== 'academic_degree')
        .map((c) => c.code),
    );

    const isTransferMode = isEnrolled && showTransferPicker;
    const canBrowseEducation = age >= 3 && !state.education.medicalResidency && (!isEnrolled || isTransferMode);
    const returnBlockTH = age >= 3 && !isEnrolled ? getEducationReturnBlockTH(state) : null;
    const eligiblePrograms = canBrowseEducation
      ? ALL_EDUCATION_PROGRAMS.filter((p) => {
          if (state.education.enrolledProgramIds.includes(p.id)) return false;
          if (
            getEducationAdmissionAgeBlockTH(state, p) &&
            !THAI_UNIVERSITIES.some((u) =>
              u.tier === 'open' && !getEducationAdmissionAgeBlockTH(state, p, u.id),
            )
          ) return false;
          // Allow second bachelor's / different track; only skip exact same program already completed,
          // and skip lower compulsory levels once completed
          if (completedProgramIds.has(p.id)) return false;
          if (
            (p.level === 'preschool' || p.level === 'primary' || p.level === 'lower_secondary') &&
            completedLevels.has(p.level)
          ) {
            return false;
          }
          if (p.prerequisiteLevels.length > 0 && !p.prerequisiteLevels.some((req) => completedLevels.has(req))) {
            return false;
          }
          return true;
        })
      : [];

    const hasUniEligiblePrograms = eligiblePrograms.some(
      (p) => p.level === 'bachelor' || p.level === 'master' || p.level === 'doctorate',
    );
    const hasNonUniEligiblePrograms = eligiblePrograms.some(
      (p) => p.level !== 'bachelor' && p.level !== 'master' && p.level !== 'doctorate',
    );
    const isEduVocationalMode = hasUniEligiblePrograms && hasNonUniEligiblePrograms && eduUniTier === 'vocational';
    const availableUniversities = hasUniEligiblePrograms
      ? THAI_UNIVERSITIES.filter((u) => eligiblePrograms.some((p) =>
          (p.level === 'bachelor' || p.level === 'master' || p.level === 'doctorate') &&
          universityOffersProgram(u, p) &&
          !getEducationAdmissionAgeBlockTH(state, p, u.id),
        ))
      : [];
    const universitiesInTier = availableUniversities.filter((u) => u.tier === eduUniTier);
    const selectableUniversities = universitiesInTier.length ? universitiesInTier : availableUniversities;
    const pickedUni = isEduVocationalMode ? undefined :
      selectableUniversities.find((u) => u.id === eduUniId) ?? selectableUniversities[0];

    const scopedEligiblePrograms = eligiblePrograms.filter((p) => {
      if (!hasUniEligiblePrograms) return true;
      const isUniProg = p.level === 'bachelor' || p.level === 'master' || p.level === 'doctorate';
      if (isEduVocationalMode) return !isUniProg;
      if (!isUniProg) return false;
      if (pickedUni) {
        return universityOffersProgram(pickedUni, p) &&
          !getEducationAdmissionAgeBlockTH(state, p, pickedUni.id);
      }
      return true;
    });

    const eduCategoriesMap = new Map<string, { id: string; label: string; count: number }>();
    for (const p of scopedEligiblePrograms) {
      const catId = getEducationProgramCategory(p);
      const prev = eduCategoriesMap.get(catId);
      if (prev) prev.count += 1;
      else eduCategoriesMap.set(catId, { id: catId, label: EDUCATION_UI_CATEGORY_LABELS[catId], count: 1 });
    }
    const eduCategories = [...eduCategoriesMap.values()];
    const activeEduCat =
      eduCategory !== 'all' && eduCategoriesMap.has(eduCategory) ? eduCategory : 'all';
    const eduQuery = eduSearch.trim().toLowerCase();
    const filteredEduPrograms = scopedEligiblePrograms.filter((p) => {
      if (activeEduCat !== 'all' && getEducationProgramCategory(p) !== activeEduCat) return false;
      if (eduQuery) {
        const skillsText = p.primarySkillGains
          .map((s) => SKILL_META_BY_CODE.get(s.skillCode)?.nameTH ?? s.skillCode)
          .join(' ');
        if (!`${p.nameTH} ${p.nameEN} ${skillsText}`.toLowerCase().includes(eduQuery)) return false;
      }
      return true;
    });

    const activeContracts = Object.values(state.career.contracts).filter(
      (c) => c.status === 'active' || c.status === 'probation',
    );
    const activeFreelanceProjects = Object.values(state.career.workProjects).filter(
      (wp) =>
        wp.projectType === 'freelance_client_job' &&
        wp.status !== 'completed_archived' &&
        wp.status !== 'cancelled',
    );
    const activeApps = Object.values(state.career.applications).filter(
      (a) => a.status !== 'rejected' && a.status !== 'withdrawn',
    );
    const openVacancyByOccId = new Map(
      Object.values(state.career.vacancies)
        .filter((v) => v.status === 'open')
        .map((v) => [v.occupationId, v]),
    );

    const eligiblePartTime = PART_TIME_JOBS.filter((pt) => age >= pt.minAge);
    const displayedPartTime = showAllPartTime ? eligiblePartTime : eligiblePartTime.slice(0, 6);

    const baseCareerPool =
      careerGroup === 'all' ? OCCUPATIONS : (OCCUPATIONS_BY_GROUP[careerGroup] ?? []);
    const careerQuery = careerSearch.trim().toLowerCase();
    const evaluatedCareers =
      age >= 18
        ? baseCareerPool
            .filter((occ) => {
              if (careerEligibilityFilter === 'vacancies' && !openVacancyByOccId.has(occ.id)) {
                return false;
              }
              if (careerQuery) {
                const hay = `${occ.nameTH} ${occ.nameEN} ${occ.groupNameTH} ${occ.searchKeywords.join(' ')}`.toLowerCase();
                if (!hay.includes(careerQuery)) return false;
              }
              return true;
            })
            .map((occ) => ({
              occ,
              openVacancy: openVacancyByOccId.get(occ.id),
              gate: evaluateHardRequirements(state, occ),
            }))
            .filter((item) => (careerEligibilityFilter === 'eligible' ? item.gate.passed : true))
            .sort((a, b) => Number(b.gate.passed) - Number(a.gate.passed))
        : [];
    const visibleCareers = evaluatedCareers.slice(0, careerVisibleCount);

    const skills = Object.values(state.skills);

    return (
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setCareerSubTab('education')}
            className={`rounded-xl py-2 text-xs font-bold transition ${
              careerSubTab === 'education'
                ? 'bg-sky-600 text-white shadow-sm'
                : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            🎓 การศึกษา & ทักษะ
          </button>
          <button
            type="button"
            onClick={() => setCareerSubTab('jobs')}
            className={`rounded-xl py-2 text-xs font-bold transition ${
              careerSubTab === 'jobs'
                ? 'bg-sky-600 text-white shadow-sm'
                : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            💼 อาชีพ & ใบอนุญาต ({OCCUPATIONS.length})
          </button>
        </div>

        {careerSubTab === 'education' && (
        <div>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-bold text-rose-700 dark:text-rose-300">การศึกษา (เลือกสาย/คณะได้อย่างอิสระ)</h3>
          </div>
          <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-950">
            <div>
              <div className="font-semibold">
                {isEnrolled
                  ? enrolledPrograms.map((p) => p.nameTH).join(', ')
                  : age < 3
                    ? 'ยังไม่ถึงวัยเข้าเรียน (เริ่มอนุบาลอายุ 3 ปี)'
                    : 'ไม่ได้ลงทะเบียนเรียนในขณะนี้'}
              </div>
              <div className="text-xs text-slate-500">
                เกรดเฉลี่ย (GPA): {state.education.currentGPA !== null ? state.education.currentGPA.toFixed(2) : '-'} · วุฒิการศึกษา:{' '}
                {academicCredentials.length} รายการ
              </div>
              {enrolledPrograms.map((program) => program.primarySkillGains.length > 0 && (
                <p key={program.id} className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  เมื่อผ่านปีการศึกษา จะเพิ่มทักษะตามผลการเรียน ({program.primarySkillGains
                    .map(({ skillCode, annualBaseGain }) => `${SKILL_META_BY_CODE.get(skillCode)?.nameTH ?? skillCode} +${annualBaseGain} พื้นฐาน`)
                    .join(' · ')})
                </p>
              ))}
              {academicCredentials.length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {academicCredentials.map((cred) => (
                    <span
                      key={cred.id}
                      className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-medium text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
                    >
                      🎓 {cred.nameTH}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {isEnrolled && (
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => onAction('education', 'school_action', 1, { schoolAction: 'study_hard' })}
                  className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-40"
                >
                  ตั้งใจเรียน
                </button>
                <button
                  type="button"
                  onClick={() => onAction('education', 'school_action', 1, { schoolAction: 'read_books' })}
                  className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-700 disabled:opacity-40"
                >
                  อ่านหนังสือ
                </button>
                <button
                  type="button"
                  onClick={() => onAction('education', 'school_action', 1, { schoolAction: 'do_homework' })}
                  className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-700 disabled:opacity-40"
                >
                  ทำการบ้าน
                </button>
                <button
                  type="button"
                  onClick={() => onAction('education', 'school_action', 1, { schoolAction: 'take_exam' })}
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-40"
                >
                  สอบวัดผล
                </button>
                {state.finance.cashTHB >= 1500 && (
                  <button
                    type="button"
                    onClick={() => onAction('education', 'school_action', 1, { schoolAction: 'tutor_cram' })}
                    className="rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-purple-700 disabled:opacity-40"
                  >
                    เรียนพิเศษ (฿1,500)
                  </button>
                )}
                {age >= 15 && (
                  <button
                    type="button"
                    onClick={() => setShowTransferPicker((v) => !v)}
                    className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-700"
                  >
                    {showTransferPicker ? 'ปิดเมนูย้ายสาย/คณะ' : '🔄 ย้ายสาย/ย้ายคณะ'}
                  </button>
                )}
                {age >= 15 && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowTransferPicker(false);
                      onAction('education', 'school_action', 0, { schoolAction: 'drop_out' });
                    }}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-700"
                  >
                    ลาออกจากการเรียน
                  </button>
                )}
              </div>
            )}

            <MedicalTrainingPanel
              state={state}
              onAction={onAction}
              onBrowseJob={(occupationId) => {
                setCareerSubTab('jobs');
                setCareerGroup('C10');
                setCareerSearch(occupationId);
                setCareerEligibilityFilter('all');
              }}
            />

            {returnBlockTH && !state.education.medicalResidency && !scopedEligiblePrograms.some((p) =>
              p.level === 'master' || p.level === 'doctorate',
            ) && (
              <p className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                🎓 {availableUniversities.some((u) => u.tier === 'open')
                  ? 'ยังสมัครหลักสูตรของมหาวิทยาลัยเปิดที่มีคุณสมบัติครบได้ โดยไม่จำกัดอายุสูงสุด'
                  : returnBlockTH}
              </p>
            )}
            {canBrowseEducation && eligiblePrograms.length > 0 && (
              <div className="space-y-2 rounded-xl border border-indigo-200/70 bg-white p-2.5 dark:border-indigo-900/50 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
                  <span className="font-semibold text-indigo-800 dark:text-indigo-300">
                    {isTransferMode
                      ? `🔄 เลือกสายการเรียน / คณะที่ต้องการย้ายไป (${eligiblePrograms.length} หลักสูตร)`
                      : `📚 สมัครเรียนต่อ — เลือกได้อิสระ (${eligiblePrograms.length} หลักสูตร)`}
                  </span>
                  <select
                    aria-label="วิธีชำระค่าเล่าเรียน"
                    value={eduFunding}
                    onChange={(e) => setEduFunding(e.target.value as 'family' | 'loan_scholarship' | 'self')}
                    className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="family">👨‍👩‍👧 ผู้ปกครอง/รัฐสนับสนุน</option>
                    <option value="loan_scholarship">🎓 ขอทุน + กู้ กยศ.</option>
                    <option value="self">💵 จ่ายด้วยเงินตัวเอง</option>
                  </select>
                </div>

                {eduCategories.length > 1 && (
                  <div className="flex flex-wrap gap-1">
                    <button
                      type="button"
                      onClick={() => setEduCategory('all')}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        activeEduCat === 'all'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      ทั้งหมด ({eligiblePrograms.length})
                    </button>
                    {eduCategories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setEduCategory(cat.id)}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          activeEduCat === cat.id
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {cat.label} ({cat.count})
                      </button>
                    ))}
                  </div>
                )}

                {hasUniEligiblePrograms && (
                  <div className="space-y-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 p-2.5 text-xs dark:border-indigo-800 dark:bg-indigo-950/30">
                    <div className="font-bold text-indigo-800 dark:text-indigo-200">
                      {isEduVocationalMode
                        ? '🔧 สายอาชีวะ/มัธยม (ไม่ต้องเลือกมหาวิทยาลัย)'
                        : '🏛️ เลือกมหาวิทยาลัย (แสดงเฉพาะ ป.ตรี / ป.โท / ป.เอก ที่คณะเปิดสอนจริง)'}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEduUniTier('all');
                          setEduCategory('all');
                        }}
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          eduUniTier === 'all' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        ทั้งหมด ({THAI_UNIVERSITIES.length})
                      </button>
                      {(Object.entries(UNIVERSITY_TIER_LABELS) as Array<[UniversityTierId, string]>).map(([tid, lbl]) => (
                        <button
                          key={tid}
                          type="button"
                          disabled={!availableUniversities.some((u) => u.tier === tid)}
                          onClick={() => {
                            setEduUniTier(tid);
                            setEduCategory('all');
                            const first = availableUniversities.find((u) => u.tier === tid);
                            if (first) setEduUniId(first.id);
                          }}
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            eduUniTier === tid ? 'bg-indigo-600 text-white' : 'bg-white text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                      {hasNonUniEligiblePrograms && (
                        <button
                          type="button"
                          onClick={() => {
                            setEduUniTier('vocational');
                            setEduCategory('all');
                          }}
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            eduUniTier === 'vocational' ? 'bg-amber-600 text-white' : 'bg-white text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          🔧 สายอาชีวะ/อื่นๆ
                        </button>
                      )}
                    </div>
                    {!isEduVocationalMode && (
                      <select
                        aria-label="เลือกมหาวิทยาลัยที่ต้องการสมัคร"
                        value={pickedUni?.id ?? ''}
                        onChange={(e) => {
                          setEduUniId(e.target.value);
                          setEduCategory('all');
                        }}
                        className="w-full rounded-lg border border-indigo-300 bg-white px-2.5 py-1.5 text-xs font-semibold dark:border-indigo-700 dark:bg-slate-900 dark:text-white"
                      >
                        {selectableUniversities.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.nameTH} ({u.provinceTH} · เปิด {u.majors.length} คณะ)
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                )}
                {scopedEligiblePrograms.length > 5 && (
                  <input
                    type="search"
                    value={eduSearch}
                    onChange={(e) => setEduSearch(e.target.value)}
                    placeholder="ค้นหาสาย ม.ปลาย, ปวช., ปวส. หรือคณะมหาวิทยาลัย..."
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-[13px] focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
                  />
                )}

                <div className="grid max-h-60 gap-1.5 overflow-y-auto pr-0.5 sm:grid-cols-2">
                  {filteredEduPrograms.map((prog) => {
                    const isUniProg = prog.level === 'bachelor' || prog.level === 'master' || prog.level === 'doctorate';
                    const effectiveTuition =
                      isUniProg && pickedUni ? Math.round(prog.tuitionPerTermTHB * pickedUni.tuitionMultiplier) : prog.tuitionPerTermTHB;
                    const skillNames = prog.primarySkillGains
                      .map((s) => SKILL_META_BY_CODE.get(s.skillCode)?.nameTH ?? s.skillCode)
                      .join(', ');
                    return (
                      <button
                        key={prog.id}
                        type="button"
                        onClick={() => {
                          setShowTransferPicker(false);
                          onAction('education', 'enroll_program', 0, {
                            programId: prog.id,
                            familySupport: eduFunding === 'family',
                            applyScholarship: eduFunding === 'loan_scholarship',
                            useStudentLoan: eduFunding === 'loan_scholarship',
                            isTransfer: isTransferMode,
                            universityId: isUniProg && pickedUni ? pickedUni.id : undefined,
                          });
                        }}
                        className="rounded-lg border border-indigo-200 bg-indigo-50/70 px-2.5 py-2 text-left text-xs transition hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/60"
                      >
                        <div className="flex items-start justify-between gap-1 font-semibold text-slate-900 dark:text-white">
                          <span className="leading-snug">{prog.nameTH}</span>
                          <span className="shrink-0 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                            {effectiveTuition === 0 ? 'ฟรี' : `฿${effectiveTuition.toLocaleString()}`}
                          </span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] text-slate-600 dark:text-slate-400">
                          {isUniProg && pickedUni && (
                            <span className="rounded bg-indigo-100 px-1 py-0.5 font-bold text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-200">
                              🏛️ {pickedUni.shortTH}
                            </span>
                          )}
                          <span>
                            {prog.durationYears} ปี{skillNames ? ` · ${skillNames}` : ''}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {age >= 6 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <select
                  aria-label="เลือกทักษะ"
                  value={selectedSkill}
                  onChange={(e) => setSelectedSkill(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                >
                  {PRACTICE_SKILLS.map((sk) => (
                    <option key={sk.code} value={sk.code}>
                      {sk.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => onAction('education', 'practice_skill', 1, { skillCode: selectedSkill })}
                  className="rounded-lg bg-slate-700 px-3 py-1 text-xs font-medium text-white hover:bg-slate-600 disabled:opacity-40"
                >
                  ฝึกทักษะ
                </button>
              </div>
            )}
          </div>

          {skills.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {skills.map((s) => (
                <span key={s.id} className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs dark:bg-slate-800">
                  {s.nameTH}: Lv.{s.level}
                </span>
              ))}
            </div>
          )}
        </div>
        )}

        {careerSubTab === 'jobs' && (
        <div>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-bold text-rose-700 dark:text-rose-300">อาชีพและการทำงาน ({OCCUPATIONS.length} อาชีพ · {CAREER_GROUP_LIST.length} หมวดหมู่)</h3>
          </div>

          {prot?.birthSex === 'male' &&
            age >= 21 &&
            age <= 26 &&
            (!state.career.conscriptionStatus ||
              state.career.conscriptionStatus === 'deferred' ||
              state.career.conscriptionStatus === 'deferred_student') && (
              <div className="mb-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs dark:border-amber-800 dark:bg-amber-950/40">
                <div className="mb-1.5 font-bold text-amber-900 dark:text-amber-200">
                  เกณฑ์ทหาร (อายุ {age} ปี)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => onAction('career', 'resolve_conscription', 1, { choice: 'lottery_draw' })}
                    className="rounded-lg bg-amber-600 px-2.5 py-1 text-white hover:bg-amber-700 disabled:opacity-40"
                  >
                    จับใบดำ-ใบแดง
                  </button>
                  <button
                    type="button"
                    onClick={() => onAction('career', 'resolve_conscription', 1, { choice: 'voluntary_enlistment' })}
                    className="rounded-lg bg-emerald-600 px-2.5 py-1 text-white hover:bg-emerald-700 disabled:opacity-40"
                  >
                    สมัครใจรับราชการทหาร
                  </button>
                  <button
                    type="button"
                    onClick={() => onAction('career', 'resolve_conscription', 1, { choice: 'student_or_rotc_deferment' })}
                    className="rounded-lg bg-slate-600 px-2.5 py-1 text-white hover:bg-slate-700 disabled:opacity-40"
                  >
                    ขอผ่อนผันการเรียน
                  </button>
                </div>
              </div>
            )}

          {activeContracts.length > 0 && (
            <div className="mb-3 space-y-2">
              {activeContracts.map((c) => {
                const occName = getOccupationById(c.occupationId)?.nameTH ?? c.occupationId;
                const raiseBlock = getSalaryRaiseBlockTH(c, state.meta.calendarYearCE);
                const rank = c.rankId ? getRankById(c.rankId) : undefined;
                const serviceRank = rank?.ladderFamily === 'police_rank' || rank?.ladderFamily === 'military_rank';
                const assignment = getWorkAssignment(c.occupationId);
                const progress = c.workAssignmentProgress;
                const year = state.meta.calendarYearCE;
                const canWork = !state.law.isIncarcerated && (c.status === 'active' || c.status === 'probation');
                const doAssignment = (choice: string) => onAction('career', 'work_assignment', 0, { contractId: c.id, choice });

                return (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-sm dark:border-emerald-900 dark:bg-emerald-950/40"
                  >
                    <div>
                      <div className="font-semibold">{occName}</div>
                      <div className="text-xs text-slate-600 dark:text-slate-400">
                        {serviceRank && rank ? `${rank.titleTH} · ` : ''}รายได้ ฿{c.payRateTHB.toLocaleString()} · ผลงาน {c.currentPerformance ?? c.lastYearPerformance}%
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => onAction('career', 'work_hard', 2, { contractId: c.id })}
                        className="rounded-lg bg-emerald-600 px-3 py-2 text-[13px] font-medium text-white hover:bg-emerald-700 disabled:opacity-40"
                      >
                        ทำงานเต็มที่
                      </button>
                      <button
                        type="button"
                        onClick={() => onAction('career', 'request_promotion', 1, { contractId: c.id })}
                        className="rounded-lg bg-sky-600 px-3 py-2 text-[13px] font-medium text-white hover:bg-sky-700 disabled:opacity-40"
                      >
                        {serviceRank ? 'สอบเลื่อนยศ' : 'ขอเลื่อนตำแหน่ง'}
                      </button>
                      {serviceRank && !!rank?.nextRankIds.length && (
                        <>
                          <button type="button"
                            onClick={() => onAction('career', 'request_promotion', 1, { contractId: c.id, serviceAssignment: 'community' })}
                            className="rounded-lg border border-emerald-600 px-3 py-2 text-[13px]">
                            ผลงานบริการชุมชน (เสี่ยงต่ำ)
                          </button>
                          <button type="button"
                            onClick={() => onAction('career', 'request_promotion', 1, { contractId: c.id, serviceAssignment: 'fast_track' })}
                            className="rounded-lg border border-rose-600 px-3 py-2 text-[13px]">
                            ลัดขั้นตอนประเมิน (เสี่ยงสอบวินัย)
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        disabled={raiseBlock !== null}
                        onClick={() => onAction('career', 'request_raise', 1, { contractId: c.id })}
                        className="rounded-lg bg-amber-600 px-3 py-2 text-[13px] font-medium text-white hover:bg-amber-700 disabled:opacity-40"
                      >
                        {raiseBlock ?? 'ขอขึ้นเงินเดือน'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onAction('career', 'resign', 0, { contractId: c.id })}
                        className="rounded-lg bg-rose-600 px-3 py-2 text-[13px] font-medium text-white hover:bg-rose-700"
                      >
                        ลาออก
                      </button>
                    </div>
                    {assignment && (
                      <details className="w-full rounded-lg border border-emerald-300 p-2.5 text-xs dark:border-emerald-800">
                        <summary className="cursor-pointer font-semibold">กิจกรรมเฉพาะอาชีพ · {assignment.titleTH}</summary>
                        <div className="mt-2 space-y-2">
                          <button type="button" onClick={() => doAssignment('routine')}
                            disabled={!canWork || progress?.lastRoutineYearCE === year}
                            className="rounded-md border border-slate-400 px-3 py-2 text-left disabled:opacity-50">
                            {assignment.routineTH}
                          </button>
                          <fieldset className="space-y-1.5">
                            <legend className="py-1 font-semibold">{assignment.scenarioTH}</legend>
                            {progress?.lastScenarioYearCE === year ? (
                              <p>ทำภารกิจปีนี้แล้ว</p>
                            ) : (
                              <div className="flex flex-wrap gap-2">
                                <button type="button" onClick={() => doAssignment('careful')} disabled={!canWork}
                                  className="rounded-md border border-sky-500 px-3 py-2 text-left disabled:opacity-50">
                                  {assignment.carefulTH}
                                </button>
                                <button type="button" onClick={() => doAssignment('ambitious')} disabled={!canWork}
                                  className="rounded-md border border-amber-600 px-3 py-2 text-left disabled:opacity-50">
                                  {assignment.ambitiousTH} · ลุ้นโบนัสและเครียดเพิ่ม
                                </button>
                              </div>
                            )}
                          </fieldset>
                          {progress?.track ? (
                            <p>เส้นทาง {progress.track === 'specialist' ? assignment.specialistTH : assignment.leadTH}</p>
                          ) : (progress?.successes ?? 0) >= WORK_TRACK_REQUIRED_SUCCESSES ? (
                            <div className="flex flex-wrap gap-2">
                              <button type="button" onClick={() => doAssignment('specialist')} disabled={!canWork}
                                className="rounded-md border border-emerald-600 px-3 py-2 text-left disabled:opacity-50">
                                {assignment.specialistTH} · เพิ่มโอกาสสำเร็จ
                              </button>
                              <button type="button" onClick={() => doAssignment('lead')} disabled={!canWork}
                                className="rounded-md border border-emerald-600 px-3 py-2 text-left disabled:opacity-50">
                                {assignment.leadTH} · ลดความเครียดจากภารกิจ
                              </button>
                            </div>
                          ) : (
                            <p>ทำภารกิจสำเร็จ {progress?.successes ?? 0}/{WORK_TRACK_REQUIRED_SUCCESSES} ครั้งเพื่อเลือกเส้นทางเติบโต</p>
                          )}
                          {progress?.lastResultTH && <p role="status">{progress.lastResultTH}</p>}
                        </div>
                      </details>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {activeApps.length > 0 && (
            <div className="mb-3 space-y-2 rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-xs dark:border-amber-900 dark:bg-amber-950/30">
              <div className="font-semibold text-amber-900 dark:text-amber-200">ใบสมัครงานที่กำลังดำเนินการ ({activeApps.length})</div>
              {activeApps.map((app) => {
                const occName = getOccupationById(app.occupationId)?.nameTH ?? app.occupationId;
                return (
                  <div key={app.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-amber-200/60 pt-2 dark:border-amber-900/60">
                    <div>
                      <span className="font-semibold">{occName}</span> · {APP_STAGE_TH[app.status] ?? app.status}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {app.status === 'offer_received' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => onAction('career', 'accept_offer', 0, { applicationId: app.id })}
                            className="rounded-lg bg-emerald-600 px-2.5 py-1 text-white hover:bg-emerald-700"
                          >
                            รับข้อเสนองาน
                          </button>
                          <button
                            type="button"
                            onClick={() => onAction('career', 'negotiate_offer', 0, { applicationId: app.id, requestedIncreasePct: 10 })}
                            className="rounded-lg bg-amber-600 px-2.5 py-1 text-white hover:bg-amber-700"
                          >
                            ต่อรอง +10%
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onAction('career', 'advance_application', 0, { applicationId: app.id })}
                          className="rounded-lg bg-sky-600 px-2.5 py-1 text-white hover:bg-sky-700"
                        >
                          เข้าสัมภาษณ์/ติดตามผล
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onAction('career', 'withdraw_application', 0, { applicationId: app.id })}
                        className="rounded-lg bg-slate-500 px-2 py-1 text-white hover:bg-slate-600"
                      >
                        ยกเลิก
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-950">
            {age < 15 ? (
              <div className="text-slate-600 dark:text-slate-400">ยังอยู่ในวัยเรียน (เริ่มทำงานพาร์ตไทม์ได้ตั้งแต่อายุ 15 ปี)</div>
            ) : (
              <div className="space-y-4">
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-600 dark:text-slate-400">
                      งานพาร์ตไทม์ ({eligiblePartTime.length} งาน · เริ่มได้ตั้งแต่อายุ 15 ปี):
                    </span>
                    {eligiblePartTime.length > 6 && (
                      <button
                        type="button"
                        onClick={() => setShowAllPartTime((v) => !v)}
                        className="font-semibold text-emerald-700 hover:underline dark:text-emerald-300"
                      >
                        {showAllPartTime ? 'ย่อรายการ' : `ดูทั้งหมด (${eligiblePartTime.length})`}
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {displayedPartTime.map((pt) => (
                      <button
                        key={pt.id}
                        type="button"
                        onClick={() => onAction('career', 'start_part_time', pt.timePointsCost, { partTimeJobId: pt.id })}
                        className="rounded-lg bg-emerald-600 px-3 py-2 text-[13px] font-medium text-white hover:bg-emerald-700 disabled:opacity-40"
                      >
                        {pt.nameTH} (฿{pt.hourlyOrShiftPayTHB}/วัน)
                      </button>
                    ))}
                  </div>
                </div>

                {age >= 18 && (
                  <div className="space-y-2.5 rounded-xl border border-teal-200/80 bg-white p-2.5 dark:border-teal-900/50 dark:bg-slate-900">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-teal-800 dark:text-teal-300">
                        🗂️ สารบัญอาชีพประจำตามหมวดหมู่ ({evaluatedCareers.length} อาชีพ)
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {(
                          [
                            ['all', 'ทั้งหมด'],
                            ['eligible', '✅ สมัครได้ตอนนี้'],
                            ['vacancies', '📋 เปิดรับปีนี้'],
                          ] as const
                        ).map(([id, label]) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => {
                              setCareerEligibilityFilter(id);
                              setCareerVisibleCount(20);
                            }}
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              careerEligibilityFilter === id
                                ? 'bg-teal-600 text-white'
                                : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid gap-1.5 sm:grid-cols-2">
                      <select
                        aria-label="เลือกหมวดหมู่อาชีพ"
                        value={careerGroup}
                        onChange={(e) => {
                          setCareerGroup(e.target.value as 'all' | CareerGroupId);
                          setCareerVisibleCount(20);
                        }}
                        className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-[13px] font-medium dark:border-slate-700 dark:bg-slate-950"
                      >
                        <option value="all">ทุกหมวดหมู่ ({OCCUPATIONS.length} อาชีพ)</option>
                        {CAREER_GROUP_LIST.map((grp) => (
                          <option key={grp.groupId} value={grp.groupId}>
                            {grp.groupNameTH} ({OCCUPATIONS_BY_GROUP[grp.groupId]?.length ?? 0})
                          </option>
                        ))}
                      </select>
                      <input
                        type="search"
                        value={careerSearch}
                        onChange={(e) => {
                          setCareerSearch(e.target.value);
                          setCareerVisibleCount(20);
                        }}
                        placeholder="ค้นหาอาชีพ เช่น แพทย์, โปรแกรมเมอร์, เชฟ, ทนาย..."
                        className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-[13px] focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
                      />
                    </div>

                    <div className="flex gap-1 overflow-x-auto pb-1">
                      <button
                        type="button"
                        onClick={() => {
                          setCareerGroup('all');
                          setCareerVisibleCount(20);
                        }}
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          careerGroup === 'all'
                            ? 'bg-rose-600 text-white'
                            : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        ทั้งหมด
                      </button>
                      {CAREER_GROUP_LIST.map((grp) => (
                        <button
                          key={grp.groupId}
                          type="button"
                          onClick={() => {
                            setCareerGroup(grp.groupId);
                            setCareerVisibleCount(20);
                          }}
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            careerGroup === grp.groupId
                              ? 'bg-rose-600 text-white'
                              : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {grp.groupNameTH}
                        </button>
                      ))}
                    </div>

                    {visibleCareers.length === 0 ? (
                      <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950">
                        ไม่พบอาชีพที่ตรงกับตัวกรอง (ลองเปลี่ยนหมวดหมู่หรือเลือก “ทั้งหมด”)
                      </div>
                    ) : (
                      <div className="grid max-h-80 gap-1.5 overflow-y-auto pr-0.5 sm:grid-cols-2">
                        {visibleCareers.map(({ occ, openVacancy, gate }) => {
                          const minPay = openVacancy
                            ? openVacancy.offeredMonthlySalaryRangeTHB.min
                            : occ.baseMonthlySalaryRangeTHB.min;
                          const maxPay = openVacancy
                            ? openVacancy.offeredMonthlySalaryRangeTHB.max
                            : occ.baseMonthlySalaryRangeTHB.max;
                          return (
                            <div
                              key={occ.id}
                              className={`flex flex-col justify-between gap-1.5 rounded-lg border p-2.5 text-xs ${
                                gate.passed
                                  ? 'border-teal-200 bg-teal-50/70 dark:border-teal-900 dark:bg-teal-950/40'
                                  : 'border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-950/60'
                              }`}
                            >
                              <div>
                                <div className="flex items-start justify-between gap-1">
                                  <span className="font-semibold text-slate-900 dark:text-white">{occ.nameTH}</span>
                                  <span
                                    className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                      gate.passed
                                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
                                        : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                    }`}
                                  >
                                    {gate.passed ? '✅ พร้อมสมัคร' : '🔒 ขาดเกณฑ์'}
                                  </span>
                                </div>
                                <div className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                                  {occ.groupNameTH} · ฿{minPay.toLocaleString()}–฿{maxPay.toLocaleString()}/เดือน
                                </div>
                                {!gate.passed && gate.missingReasonsTH[0] && (
                                  <div className="mt-1 text-[10px] text-amber-700 dark:text-amber-300">
                                    • {gate.missingReasonsTH[0]}
                                  </div>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  openVacancy
                                    ? onAction('career', 'apply_vacancy', 1, { vacancyId: openVacancy.id })
                                    : onAction('career', 'apply_occupation', 1, { occupationId: occ.id })
                                }
                                className={`w-full rounded-md px-2 py-1 text-[11px] font-semibold text-white transition ${
                                  gate.passed
                                    ? 'bg-teal-600 hover:bg-teal-700'
                                    : 'bg-slate-500 hover:bg-slate-600'
                                }`}
                              >
                                {gate.passed ? 'ยื่นใบสมัครงาน' : 'ดูเงื่อนไข / ลองสมัคร'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {evaluatedCareers.length > careerVisibleCount && (
                      <button
                        type="button"
                        onClick={() => setCareerVisibleCount((c) => c + 24)}
                        className="w-full rounded-lg border border-teal-300 bg-teal-50 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/50 dark:text-teal-200"
                      >
                        แสดงอาชีพเพิ่มเติม (เหลืออีก {evaluatedCareers.length - careerVisibleCount} อาชีพ)
                      </button>
                    )}

                    <div className="border-t border-slate-200 pt-2 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => setShowLicenses((v) => !v)}
                        className="text-xs font-semibold text-indigo-700 hover:underline dark:text-indigo-300"
                      >
                        {showLicenses
                          ? '▲ ซ่อนรายการสอบใบอนุญาตวิชาชีพ'
                          : `📜 สอบใบอนุญาตวิชาชีพ / ใบขับขี่ (${LICENSE_CATALOG.length} รายการ)`}
                      </button>
                      {showLicenses && (
                        <div className="mt-2 grid max-h-52 gap-1.5 overflow-y-auto sm:grid-cols-2">
                          {LICENSE_CATALOG.map((lic) => {
                            const owned = activeLicenseCodes.has(lic.code);
                            if (lic.code === 'LIC_MEDICAL_SPEC' && !owned) return null;
                            return (
                              <button
                                key={lic.code}
                                type="button"
                                onClick={() =>
                                  onAction('career', 'issue_or_renew_license', 1, { licenseCode: lic.code })
                                }
                                className={`rounded-lg border px-2.5 py-1.5 text-left text-[11px] transition ${
                                  owned
                                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                                    : 'border-indigo-200 bg-indigo-50/70 text-slate-800 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/30 dark:text-slate-200'
                                }`}
                              >
                                <div className="font-semibold">
                                  {owned ? '✅ ' : '📝 '}
                                  {lic.nameTH}
                                </div>
                                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                  ค่าธรรมเนียม ฿{lic.renewalFeeTHB.toLocaleString()}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {age >= 15 && (
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">เส้นทางอาชีพพิเศษและฟรีแลนซ์:</div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onAction('specialCareers', 'publish_creator_content', 1, {
                            platformNameTH: 'YouTube/TikTok',
                            niche: 'lifestyle',
                          })
                        }
                        className="rounded-lg bg-pink-600 px-3 py-2 text-[13px] text-white hover:bg-pink-700 disabled:opacity-40"
                      >
                        🎬 ทำคอนเทนต์
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onAction('specialCareers', 'release_music_project', 1, {
                            titleTH: 'ซิงเกิลแรก',
                            projectType: 'music_single',
                          })
                        }
                        className="rounded-lg bg-purple-600 px-3 py-2 text-[13px] text-white hover:bg-purple-700 disabled:opacity-40"
                      >
                        🎵 ออกเพลง
                      </button>
                      <button
                        type="button"
                        onClick={() => onAction('specialCareers', 'train_athlete', 1, { regime: 'balanced' })}
                        className="rounded-lg bg-sky-600 px-3 py-2 text-[13px] text-white hover:bg-sky-700 disabled:opacity-40"
                      >
                        ⚽ ฝึกนักกีฬา
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onAction('specialCareers', 'produce_film_or_acting', 0, {
                            titleTH: `ภาพยนตร์ปี ${state.meta.calendarYearCE + 543}`,
                            productionBudgetTHB: 20000,
                            useStudioFunding: true,
                          })
                        }
                        className="rounded-lg bg-pink-600 px-3 py-2 text-[13px] text-white hover:bg-pink-700"
                      >
                        🎬 ถ่ายหนัง/ซีรีส์
                      </button>
                      <button
                        type="button"
                        onClick={() => onAction('specialCareers', 'play_sports_match', 0, {})}
                        className="rounded-lg bg-teal-600 px-3 py-2 text-[13px] text-white hover:bg-teal-700"
                      >
                        🏆 แข่งขันกีฬา
                      </button>
                      <button
                        type="button"
                        onClick={() => onAction('specialCareers', 'run_motorsport_race', 0, {})}
                        className="rounded-lg bg-red-600 px-3 py-2 text-[13px] text-white hover:bg-red-700"
                      >
                        🏎️ แข่งรถสนามปิด
                      </button>
                      <button
                        type="button"
                        onClick={() => onAction('specialCareers', 'run_space_or_science_mission', 0, {})}
                        className="rounded-lg bg-indigo-600 px-3 py-2 text-[13px] text-white hover:bg-indigo-700"
                      >
                        🚀 ภารกิจอวกาศ/วิจัย
                      </button>
                      {age >= 25 && onOpenPolitics && (
                        <button
                          type="button"
                          onClick={onOpenPolitics}
                          className="rounded-lg bg-amber-600 px-3 py-2 text-[13px] text-white hover:bg-amber-700 disabled:opacity-40"
                        >
                          🏛️ เปิดเมนูการเมือง
                        </button>
                      )}
                    </div>
                    {age >= 18 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <select
                          aria-label="เลือกงานฟรีแลนซ์"
                          value={selectedFreelanceId}
                          onChange={(e) => setSelectedFreelanceId(e.target.value)}
                          className="max-w-xs rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                        >
                          {FREELANCE_SERVICES.map((fl) => (
                            <option key={fl.id} value={fl.id}>
                              {fl.nameTH} (฿{fl.baseFeeTHB.toLocaleString()})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            onAction('specialCareers', 'create_freelance_quote', 1, { serviceId: selectedFreelanceId })
                          }
                          className="rounded-lg bg-indigo-600 px-3 py-2 text-[13px] text-white hover:bg-indigo-700 disabled:opacity-40"
                        >
                          💻 รับงานฟรีแลนซ์
                        </button>
                      </div>
                    )}
                    {activeFreelanceProjects.length > 0 && (
                      <div className="space-y-1.5 rounded-lg border border-indigo-200 bg-indigo-50/60 p-2 text-xs dark:border-indigo-900 dark:bg-indigo-950/30">
                        <div className="font-semibold text-indigo-900 dark:text-indigo-200">
                          งานฟรีแลนซ์ที่ค้างส่งมอบ ({activeFreelanceProjects.length})
                        </div>
                        {activeFreelanceProjects.map((wp) => (
                          <div key={wp.id} className="flex flex-wrap items-center justify-between gap-2">
                            <span>
                              {wp.titleTH} (฿{wp.budgetTHB.toLocaleString()} · {FREELANCE_STATUS_TH[wp.status] ?? wp.status})
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onAction('specialCareers', 'deliver_freelance_project', 1, { projectId: wp.id })
                              }
                              className="rounded-lg bg-indigo-600 px-2.5 py-1 text-white hover:bg-indigo-700 disabled:opacity-40"
                            >
                              ส่งงานฟรีแลนซ์
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        )}
      </div>
    );
  }

  if (tab === 'finance') {
    const assets = Object.values(state.finance.assets).filter((a) => a.status === 'owned' || a.status === 'mortgaged');
    const recentLedger = [...state.finance.ledger].reverse().slice(0, 12);
    const activeContracts = Object.values(state.career.contracts).filter(
      (c) => c.status === 'active' || c.status === 'probation',
    );
    const monthlyIncomeTHB = activeContracts.reduce(
      (sum, c) => sum + (c.payUnit === 'daily' ? c.payRateTHB * 22 : c.payRateTHB),
      0,
    );
    const buildWillPayload = (): { beneficiaryShares: Record<string, number>; charityShare: number } => {
      const candidateIds = new Set<string>();
      if (prot?.spouseId) candidateIds.add(prot.spouseId);
      for (const cid of prot?.childIds ?? []) candidateIds.add(cid);
      for (const pid of prot?.biologicalParentIds ?? []) candidateIds.add(pid);
      for (const pid of prot?.adoptiveParentIds ?? []) candidateIds.add(pid);

      const livingBeneficiaries = [...candidateIds].filter((id) => {
        if (id === state.protagonistId) return false;
        const p = state.people[id];
        return Boolean(p && p.isAlive);
      });

      if (livingBeneficiaries.length === 0) {
        return { beneficiaryShares: {}, charityShare: 1.0 };
      }

      const charityShare = 0.1;
      const distributable = 0.9;
      const n = livingBeneficiaries.length;
      const baseShare = Math.floor((distributable / n) * 10000) / 10000;
      const beneficiaryShares: Record<string, number> = {};
      let assigned = 0;
      for (let i = 1; i < n; i += 1) {
        beneficiaryShares[livingBeneficiaries[i]!] = baseShare;
        assigned += baseShare;
      }
      beneficiaryShares[livingBeneficiaries[0]!] = Number((distributable - assigned).toFixed(4));
      return { beneficiaryShares, charityShare };
    };

    return (
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              ['bank', '🏦 บัญชี/สินเชื่อ'],
              ['shop', '🏡 บ้าน/รถ/ประกัน'],
              ['ledger', '📜 เดินบัญชี'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFinanceSubTab(id)}
              className={`rounded-xl py-2 text-xs font-bold transition ${
                financeSubTab === id
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
            <div className="text-xs text-slate-500">เงินสด</div>
            <div className="font-bold text-emerald-600">฿{state.finance.cashTHB.toLocaleString()}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
            <div className="text-xs text-slate-500">เงินฝากธนาคาร</div>
            <div className="font-bold text-sky-600">฿{state.finance.bankBalanceTHB.toLocaleString()}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
            <div className="text-xs text-slate-500">คะแนนเครดิต</div>
            <div className="font-bold text-amber-600">{state.finance.creditScore}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
            <div className="text-xs text-slate-500">ทรัพย์สิน</div>
            <div className="font-bold text-purple-600">{assets.length} รายการ</div>
          </div>
        </div>

        {financeSubTab === 'bank' && (
        <div className="space-y-2.5">
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950">
            <div className="font-bold text-slate-700 dark:text-slate-200">💳 ฝาก-ถอนเงินธนาคาร (กำหนดจำนวนเอง)</div>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min={100}
                step={1000}
                aria-label="จำนวนเงินฝากถอน"
                value={bankAmountInput}
                onChange={(e) => setBankAmountInput(e.target.value)}
                className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <button
                type="button"
                onClick={() => setBankAmountInput(String(Math.max(0, Math.floor(state.finance.cashTHB))))}
                className="rounded-lg bg-slate-200 px-2 py-1.5 text-[11px] font-bold dark:bg-slate-700"
              >
                เงินสดทั้งหมด
              </button>
              <button
                type="button"
                onClick={() => setBankAmountInput(String(Math.max(0, Math.floor(state.finance.bankBalanceTHB))))}
                className="rounded-lg bg-slate-200 px-2 py-1.5 text-[11px] font-bold dark:bg-slate-700"
              >
                บัญชีทั้งหมด
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={state.finance.cashTHB <= 0 || Number(bankAmountInput) <= 0}
                onClick={() => onAction('finance', 'transfer_to_bank', 0, { amountTHB: Math.min(state.finance.cashTHB, Math.max(1, Number(bankAmountInput) || 0)) })}
                className="rounded-lg bg-sky-600 py-2 font-bold text-white hover:bg-sky-700 disabled:opacity-40"
              >
                ⬆️ ฝากเข้าบัญชี
              </button>
              <button
                type="button"
                disabled={state.finance.bankBalanceTHB <= 0 || Number(bankAmountInput) <= 0}
                onClick={() => onAction('finance', 'withdraw_from_bank', 0, { amountTHB: Math.min(state.finance.bankBalanceTHB, Math.max(1, Number(bankAmountInput) || 0)) })}
                className="rounded-lg bg-slate-700 py-2 font-bold text-white hover:bg-slate-600 disabled:opacity-40"
              >
                ⬇️ ถอนเป็นเงินสด
              </button>
            </div>
          </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            disabled={state.finance.cashTHB < 1000}
            onClick={() => onAction('finance', 'transfer_to_bank', 0, { amountTHB: 1000 })}
            className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-700 disabled:opacity-40"
          >
            ฝากธนาคาร ฿1,000
          </button>
          <button
            type="button"
            disabled={state.finance.bankBalanceTHB < 1000}
            onClick={() => onAction('finance', 'withdraw_from_bank', 0, { amountTHB: 1000 })}
            className="rounded-lg bg-slate-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700 disabled:opacity-40"
          >
            ถอนเงิน ฿1,000
          </button>
          {age >= 18 && (
            <>
              <button
                type="button"
                onClick={() => onAction('finance', 'obtain_driver_license', 1, { licenseCode: 'LIC_CAR' })}
                className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-700 disabled:opacity-40"
              >
                ทำใบขับขี่รถยนต์
              </button>
              {age >= 20 && (
                <button
                  type="button"
                  onClick={() =>
                    onAction('finance', 'apply_loan', 0, {
                      liabilityType: 'personal_loan',
                      principalTHB: 20000,
                      termMonths: 24,
                      monthlyIncomeTHB,
                    })
                  }
                  className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-700"
                >
                  กู้สินเชื่อ ฿20,000
                </button>
              )}
              <button
                type="button"
                onClick={() => onAction('legacy', 'write_will', 1, buildWillPayload())}
                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-40"
              >
                เขียนพินัยกรรม
              </button>
            </>
          )}
        </div>
        </div>
        )}

        {financeSubTab === 'shop' && (age >= 18 ? (
          <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-slate-700 dark:text-slate-200">🏡 ตลาดอสังหาฯ · ยานพาหนะ · ประกัน</div>
              <div className="flex gap-1">
                {(
                  [
                    ['real_estate', '🏠 อสังหาฯ'],
                    ['vehicles', '🚗 ยานพาหนะ'],
                    ['insurance', '🛡️ ประกัน'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setAssetShopTab(id)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      assetShopTab === id
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {assetShopTab === 'real_estate' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5 dark:bg-slate-900">
                  <span className="text-[11px] text-slate-600 dark:text-slate-400">รูปแบบการซื้อ:</span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => setBuyWithLoan(false)}
                      className={`rounded px-2 py-0.5 text-[11px] font-bold ${!buyWithLoan ? 'bg-teal-600 text-white' : 'bg-slate-200 dark:bg-slate-700'}`}
                    >
                      ซื้อเงินสด
                    </button>
                    <button
                      type="button"
                      onClick={() => setBuyWithLoan(true)}
                      className={`rounded px-2 py-0.5 text-[11px] font-bold ${buyWithLoan ? 'bg-teal-600 text-white' : 'bg-slate-200 dark:bg-slate-700'}`}
                    >
                      ผ่อนธนาคาร (ดาวน์ 15%)
                    </button>
                  </div>
                </div>
                <div className="max-h-64 space-y-1.5 overflow-y-auto pr-1">
                  {[...HOUSING_CATALOG]
                    .filter((h) => h.purchasePriceTHB > 0)
                    .sort((a, b) => a.purchasePriceTHB - b.purchasePriceTHB)
                    .map((h) => {
                      const estRent = Math.round(Math.max(2500, h.purchasePriceTHB * 0.0055));
                      return (
                        <div
                          key={h.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-900"
                        >
                          <div className="min-w-0">
                            <div className="truncate font-bold">🏠 {h.nameTH}</div>
                            <div className="text-[11px] text-slate-500">
                              ฿{h.purchasePriceTHB.toLocaleString()} · ปล่อยเช่าได้ ~฿{estRent.toLocaleString()}/ด.
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              onAction('finance', 'buy_real_estate', 0, {
                                templateId: h.id,
                                useMortgage: buyWithLoan,
                                downPaymentRatio: buyWithLoan ? 0.15 : 1.0,
                                termMonths: 240,
                                monthlyIncomeTHB,
                              })
                            }
                            className="shrink-0 rounded-lg bg-teal-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-teal-700"
                          >
                            {buyWithLoan ? 'กู้ซื้อ' : 'ซื้อสด'}
                          </button>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {assetShopTab === 'vehicles' && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-lg bg-white px-2.5 py-1.5 dark:bg-slate-900">
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => setBuyUsedCar(false)}
                      className={`rounded px-2 py-0.5 text-[11px] font-bold ${!buyUsedCar ? 'bg-sky-600 text-white' : 'bg-slate-200 dark:bg-slate-700'}`}
                    >
                      ✨ มือหนึ่ง
                    </button>
                    <button
                      type="button"
                      onClick={() => setBuyUsedCar(true)}
                      className={`rounded px-2 py-0.5 text-[11px] font-bold ${buyUsedCar ? 'bg-amber-600 text-white' : 'bg-slate-200 dark:bg-slate-700'}`}
                    >
                      🔧 มือสอง (-40%)
                    </button>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => setBuyWithLoan(false)}
                      className={`rounded px-2 py-0.5 text-[11px] font-bold ${!buyWithLoan ? 'bg-slate-800 text-white' : 'bg-slate-200 dark:bg-slate-700'}`}
                    >
                      เงินสด
                    </button>
                    <button
                      type="button"
                      onClick={() => setBuyWithLoan(true)}
                      className={`rounded px-2 py-0.5 text-[11px] font-bold ${buyWithLoan ? 'bg-slate-800 text-white' : 'bg-slate-200 dark:bg-slate-700'}`}
                    >
                      ผ่อน (ดาวน์ 20%)
                    </button>
                  </div>
                </div>
                <div className="max-h-64 space-y-1.5 overflow-y-auto pr-1">
                  {[...VEHICLE_CATALOG]
                    .sort((a, b) => a.purchasePriceTHB - b.purchasePriceTHB)
                    .map((v) => {
                      const applyUsed = buyUsedCar && v.conditionTier !== 'used';
                      const displayPrice = applyUsed ? Math.round(v.purchasePriceTHB * 0.6) : v.purchasePriceTHB;
                      return (
                        <div
                          key={v.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-900"
                        >
                          <div className="min-w-0">
                            <div className="truncate font-bold">
                              🚗 {v.nameTH} {applyUsed ? '(มือสอง)' : ''}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              ฿{displayPrice.toLocaleString()} · ค่าดูแล ฿{v.annualMaintenanceCostTHB.toLocaleString()}/ปี
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              onAction('finance', 'buy_vehicle', 0, {
                                templateId: v.id,
                                useAutoLoan: buyWithLoan,
                                downPaymentRatio: buyWithLoan ? 0.2 : 1.0,
                                termMonths: 48,
                                monthlyIncomeTHB,
                                isUsed: applyUsed,
                              })
                            }
                            className="shrink-0 rounded-lg bg-slate-700 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-slate-600"
                          >
                            {buyWithLoan ? 'ผ่อนซื้อ' : 'ซื้อสด'}
                          </button>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {assetShopTab === 'insurance' && (
              <div className="flex flex-wrap gap-1.5">
                {INSURANCE_CATALOG.map((ins) => (
                  <button
                    key={ins.insuranceType}
                    type="button"
                    onClick={() => onAction('finance', 'purchase_insurance', 0, { insuranceType: ins.insuranceType })}
                    className="rounded-lg bg-emerald-700 px-2.5 py-1.5 text-white hover:bg-emerald-600"
                  >
                    🛡️ {ins.nameTH} (฿{ins.baseAnnualPremiumTHB.toLocaleString()}/ปี)
                  </button>
                ))}
              </div>
            )}

            {assets.length > 0 && (
              <div className="space-y-1.5 border-t border-slate-200 pt-2 dark:border-slate-800">
                <div className="font-bold text-slate-600 dark:text-slate-300">ทรัพย์สินที่ถือครอง ({assets.length})</div>
                {assets.map((a) => (
                  <div
                    key={a.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white p-2 dark:bg-slate-900"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold">{a.nameTH}</div>
                      <div className="text-[11px] text-slate-500">
                        มูลค่า ฿{a.currentMarketValueTHB.toLocaleString()}
                        {a.monthlyRentalIncomeTHB > 0 && (
                          <span className="ml-1.5 font-semibold text-emerald-600">
                            · ปล่อยเช่าอยู่ (+฿{a.monthlyRentalIncomeTHB.toLocaleString()}/ด.)
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-1.5">
                      {a.assetType === 'real_estate' && (
                        <button
                          type="button"
                          onClick={() => onAction('finance', 'toggle_rent_asset', 0, { assetId: a.id })}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold text-white ${
                            a.monthlyRentalIncomeTHB > 0 ? 'bg-amber-600 hover:bg-amber-700' : 'bg-emerald-600 hover:bg-emerald-700'
                          }`}
                        >
                          {a.monthlyRentalIncomeTHB > 0 ? 'หยุดปล่อยเช่า' : '🔑 ปล่อยเช่า'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onAction('finance', 'renovate_or_repair_asset', 0, { assetId: a.id })}
                        className="rounded-lg bg-sky-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-sky-700"
                      >
                        {a.assetType === 'real_estate' ? '🔨 รีโนเวต' : '🔧 ซ่อมบำรุง'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onAction('finance', 'sell_asset', 0, { assetId: a.id })}
                        className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-700"
                      >
                        ขาย
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <p className="rounded-xl bg-slate-100 p-3 text-xs text-slate-500 dark:bg-slate-800">ต้องอายุ 18 ปีขึ้นไปจึงจะซื้ออสังหาฯ ยานพาหนะ หรือประกันได้</p>
        ))}

        {financeSubTab === 'ledger' && (
        <div>
          <h4 className="mb-1.5 text-sm font-semibold text-slate-700 dark:text-slate-300">บัญชีรายรับ-รายจ่ายล่าสุด</h4>
          <div className="max-h-44 space-y-1 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-950">
            {recentLedger.length === 0 ? (
              <div className="text-slate-500">ยังไม่มีรายการเดินบัญชี</div>
            ) : (
              recentLedger.map((l) => (
                <div key={l.id} className="flex justify-between gap-2">
                  <span className="truncate">{l.descriptionTH}</span>
                  <span className={l.direction === 'inflow' ? 'font-mono text-emerald-600' : 'font-mono text-rose-600'}>
                    {l.direction === 'inflow' ? '+' : '-'}฿{l.amountTHB.toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
        )}
      </div>
    );
  }

  if (tab === 'ventures') {
    const businesses = Object.values(state.ventures.businesses);
    const cases = Object.values(state.law.cases);
    const activeCases = cases.filter((c) => c.status !== 'closed' && c.status !== 'acquitted');
    const achievements = evaluateAchievements(state);
    return (
      <div className="space-y-4">
        <div>
          <h3 className="mb-2 font-bold text-rose-700 dark:text-rose-300">ธุรกิจและการเกษตร</h3>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={state.finance.cashTHB < 30000 || age < 18}
              onClick={() => onAction('ventures', 'found_business', 2, { nameTH: 'ร้านอาหารไทย' })}
              className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-700 disabled:opacity-40"
            >
              เปิดกิจการ (฿30,000)
            </button>
            <button
              type="button"
              disabled={state.finance.cashTHB < 25000 || age < 18}
              onClick={() => onAction('ventures', 'buy_farm_plot', 2, {})}
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-40"
            >
              ซื้อแปลงเกษตร (฿25,000)
            </button>
          </div>
          <div className="mt-2 text-xs text-slate-600 dark:text-slate-400">
            ธุรกิจ: {businesses.length} แห่ง · แปลงเกษตร: {state.ventures.farmPlots.length} แปลง
          </div>
        </div>

        <div>
          <h3 className="mb-2 font-bold text-rose-700 dark:text-rose-300">
            กฎหมายและศาล ({activeCases.length} คดีค้างพิจารณา / ทั้งหมด {cases.length} คดี)
          </h3>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={state.finance.cashTHB < 500 || age < 18}
              onClick={() => onAction('law', 'sue', 1, {})}
              className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-40"
            >
              ยื่นฟ้องคดีแพ่ง (฿500)
            </button>
            <button
              type="button"
              disabled={activeCases.length === 0 || state.finance.cashTHB < 2000 || age < 18}
              onClick={() => onAction('law', 'defend', 1, {})}
              className="rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-600 disabled:opacity-40"
            >
              ต่อสู้คดี (฿2,000)
            </button>
          </div>
        </div>

        <div>
          <h3 className="mb-2 font-bold text-rose-700 dark:text-rose-300">มินิเกมโต้ตอบ (9 ประเภท)</h3>
          <div className="grid gap-1.5 sm:grid-cols-3">
            {ALL_MINIGAME_TYPES.map((mg) => (
              <button
                key={mg.id}
                type="button"
                onClick={() => onOpenMinigame(mg.id, mg.nameTH)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-left text-xs hover:bg-rose-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-950 dark:hover:bg-rose-950"
              >
                <div className="font-semibold">{mg.nameTH}</div>
                <div className="text-[11px] text-slate-500">
                  สถิติ: {(state.world.flags.minigameBestScores as Record<string, number> | undefined)?.[mg.id] ?? 0}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div>
          <h3 className="mb-1 font-bold text-rose-700 dark:text-rose-300">ความสำเร็จ ({achievements.length})</h3>
          <div className="flex flex-wrap gap-1.5">
            {achievements.map((a) => (
              <span key={a} className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">
                {ACHIEVEMENT_TH[a] ?? a}
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const conditions = Object.values(state.health.conditions).filter((c) => c.status !== 'cured');
  const eligibleActivities = ACTIVITIES_CATALOG.filter(
    (a) => age >= a.gates.minAge && (a.gates.maxAge == null || age <= a.gates.maxAge),
  );
  const exerciseActivityId =
    age < 3 ? 'act_infant_play_toys' : age < 12 ? 'act_child_play_friends' : 'act_adult_exercise_fitness';
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-1.5">
        {(
          [
            ['medical', '🏥 สุขภาพ/รพ.'],
            ['hobbies', '🎯 งานอดิเรก'],
            ['travel', '✈️ ย้ายจังหวัด'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setHealthSubTab(id)}
            className={`rounded-xl py-2 text-xs font-bold transition ${
              healthSubTab === id
                ? 'bg-purple-600 text-white shadow-sm'
                : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {healthSubTab === 'hobbies' && (
      <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-950">
        <div className="font-bold text-rose-700 dark:text-rose-300">🎯 กิจกรรมและงานอดิเรกตามช่วงวัย ({eligibleActivities.length})</div>
        <div className="grid gap-1.5 sm:grid-cols-2">
          {eligibleActivities.map((act) => {
            const costCash = act.gates.minCashTHB ?? 0;
                        const disabled = state.finance.cashTHB + state.finance.bankBalanceTHB < costCash;
            return (
              <button
                key={act.id}
                type="button"
                disabled={disabled}
                onClick={() =>
                  onAction('education', 'perform_activity', 0, {
                    activityId: act.id,
                    guardianConsented: true,
                    playerConsented: true,
                  })
                }
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-left text-xs transition hover:bg-rose-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-rose-950"
              >
                <div className="font-semibold text-slate-900 dark:text-white">{act.nameTH}</div>
                <div className="text-[11px] text-slate-500">
                  {costCash > 0 ? `฿${costCash.toLocaleString()}` : 'ฟรี'}
                </div>
              </button>
            );
          })}
        </div>
      </div>
      )}

      {healthSubTab === 'medical' && (
      <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-950">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-semibold">สุขภาพจิต: {state.health.mentalHealthScore}%</div>
            <div className="text-xs text-slate-500">
              โรค/อาการปัจจุบัน: {conditions.length === 0 ? 'แข็งแรงดี' : conditions.map((c) => c.nameTH).join(', ')}
            </div>
          </div>
          <select
            aria-label="ระดับโรงพยาบาลและสิทธิการรักษา"
            value={hospitalTier}
            onChange={(e) => setHospitalTier(e.target.value as HospitalTier)}
            className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="universal_gold_card">บัตรทอง (รพ.รัฐ)</option>
            <option value="social_security">ประกันสังคม</option>
            <option value="private_hospital">โรงพยาบาลเอกชน</option>
          </select>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onAction('health', 'medical_checkup', 1, { hospitalTier })}
            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-40"
          >
            ตรวจสุขภาพ
          </button>
          <button
            type="button"
            onClick={() => onAction('health', 'mental_health_therapy', 0, {})}
            className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-700"
          >
            บำบัดสุขภาพจิต
          </button>
          <button
            type="button"
            onClick={() => onAction('health', 'rehab_addiction', 0, {})}
            className="rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-purple-700"
          >
            💊 ศูนย์บำบัดเสพติด Rehab (฿50K)
          </button>
          <button
            type="button"
            onClick={() => onAction('education', 'perform_activity', 1, { activityId: exerciseActivityId, guardianConsented: true, playerConsented: true })}
            className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-700 disabled:opacity-40"
          >
            {age >= 12 ? 'ออกกำลังกาย' : 'เล่นสนุก/ออกกำลัง'}
          </button>
          {age >= 18 && (
            <button
              type="button"
              onClick={() => onAction('education', 'perform_activity', 1, { activityId: 'act_adult_rest_relax', playerConsented: true })}
              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-40"
            >
              พักผ่อนคลายเครียด
            </button>
          )}
        </div>
        {conditions.length > 0 && (
          <div className="space-y-1.5 border-t border-slate-200 pt-2 dark:border-slate-800">
            <div className="text-xs font-semibold text-rose-600">เข้ารับการรักษาโรค:</div>
            <div className="flex flex-wrap gap-1.5">
              {conditions.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onAction('health', 'start_treatment', 1, { conditionId: c.id, hospitalTier })}
                  className="rounded-lg bg-rose-600 px-3 py-2 text-[13px] text-white hover:bg-rose-700 disabled:opacity-40"
                >
                  รักษา {c.nameTH}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      )}

      {healthSubTab === 'travel' && (
      <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-950">
        <div className="font-semibold">ย้ายจังหวัดที่อยู่อาศัย (ค่าขนย้าย ฿12,000 · หักจากบัญชีก่อนเงินสด)</div>
        <div className="flex flex-wrap gap-2">
          <select
            aria-label="ย้ายจังหวัด"
            value={selectedProvince}
            onChange={(e) => setSelectedProvince(e.target.value)}
            className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            {THAI_PROVINCES_77.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nameTH} ({THAI_REGION_TH[p.region] ?? p.region})
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={
              age < 18 ||
              state.finance.cashTHB + state.finance.bankBalanceTHB < 12000 ||
              selectedProvince === state.world.currentLocationId
            }
            onClick={() => onAction('world', 'world:relocate_province', 0, { targetProvinceId: selectedProvince })}
            className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-40"
          >
            ย้ายจังหวัด (฿12,000)
          </button>
        </div>
        {age >= 18 && (
          <div className="space-y-2.5 border-t border-slate-200 pt-2.5 dark:border-slate-800">
            <div className="font-semibold">🌏 เดินทาง / ขอวีซ่า / ย้ายประเทศ / โอนสัญชาติ</div>
            <select
              aria-label="เลือกประเทศปลายทาง"
              value={selectedForeignId}
              onChange={(e) => setSelectedForeignId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {ALL_LOCATIONS.filter((l) => !l.isThailand).map((l) => (
                <option key={l.id} value={l.id}>
                  {l.countryNameTH} ({l.provinceOrStateNameTH})
                </option>
              ))}
            </select>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => onAction('world', 'world:travel_domestic', 0, { destinationLocationId: 'TH-50' })}
                className="rounded-lg bg-amber-600 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-700"
              >
                ✈️ เที่ยวเชียงใหม่
              </button>
              <button
                type="button"
                onClick={() => onAction('world', 'world:travel_abroad', 0, { destinationLocationId: selectedForeignId })}
                className="rounded-lg bg-sky-600 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-700"
              >
                🌏 เที่ยวต่างประเทศ
              </button>
              <button
                type="button"
                onClick={() => onAction('world', 'world:apply_visa', 0, { targetLocationId: selectedForeignId, visaType: 'work_permit' })}
                className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                🛂 ขอวีซ่าทำงาน
              </button>
              <button
                type="button"
                onClick={() => onAction('world', 'world:migrate_abroad', 0, { targetLocationId: selectedForeignId, movingCostTHB: 45000 })}
                className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                🛫 ย้ายประเทศ (฿45K)
              </button>
              <button
                type="button"
                onClick={() => onAction('world', 'world:apply_naturalization', 0, { targetLocationId: selectedForeignId })}
                className="rounded-lg bg-purple-600 px-3 py-2 text-xs font-semibold text-white hover:bg-purple-700"
              >
                📜 ขอโอนสัญชาติ
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5 border-t border-slate-200 pt-2 dark:border-slate-800">
              <button
                type="button"
                onClick={() => onAction('world', 'world:convert_currency', 0, { fromCurrency: 'THB', toCurrency: 'USD', amount: 35000 })}
                className="rounded-lg bg-slate-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-600"
              >
                💱 แลก ฿35K → USD
              </button>
              <button
                type="button"
                onClick={() => onAction('world', 'world:convert_currency', 0, { fromCurrency: 'THB', toCurrency: 'JPY', amount: 25000 })}
                className="rounded-lg bg-slate-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-600"
              >
                💱 แลก ฿25K → JPY
              </button>
            </div>
          </div>
        )}
      </div>
      )}
    </div>
  );
}

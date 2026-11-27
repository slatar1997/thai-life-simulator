import { useState } from 'react';
import type { GameState, HospitalTier, MinigameType, Person, Relationship } from '../domain/index.ts';
import { ACTIVITIES_CATALOG } from '../data/activities/index.ts';
import { HOUSING_CATALOG, INSURANCE_CATALOG, VEHICLE_CATALOG } from '../data/assets/index.ts';
import { getOccupationById, PART_TIME_JOBS } from '../data/careers/index.ts';
import { EDUCATION_PROGRAM_BY_ID, EDUCATION_PROGRAMS_CATALOG } from '../data/education/index.ts';
import { THAI_PROVINCES_77 } from '../engine/core/index.ts';
import { ALL_MINIGAME_TYPES, evaluateAchievements } from '../engine/meta/index.ts';
import { generateOfflineNpcDialogue } from '../engine/world/index.ts';
import { getRemainingAnnualActionCount } from '../game/GameController.ts';

export type TabId = 'life' | 'family' | 'career' | 'finance' | 'health' | 'ventures';

interface ActionPanelsProps {
  tab: TabId;
  state: GameState;
  onAction: (moduleId: string, actionId: string, cost: number, payload?: Record<string, unknown>) => void;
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

const PRACTICE_SKILLS: readonly { code: string; label: string }[] = [
  { code: 'communication', label: 'การสื่อสาร' },
  { code: 'language', label: 'ภาษาต่างประเทศ' },
  { code: 'computing', label: 'คอมพิวเตอร์และไอที' },
  { code: 'accounting_finance', label: 'การเงินและบัญชี' },
  { code: 'management', label: 'การบริหารจัดการ' },
  { code: 'music', label: 'ดนตรี' },
  { code: 'sports', label: 'กีฬา' },
  { code: 'cooking', label: 'ทำอาหาร' },
];

export function ActionPanels({ tab, state, onAction, onOpenMinigame }: ActionPanelsProps) {
  const [relFilter, setRelFilter] = useState<'all' | 'family' | 'friends' | 'workplace' | 'romantic'>('all');
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null);
  const [selectedSkill, setSelectedSkill] = useState('communication');
  const [eduFunding, setEduFunding] = useState<'family' | 'loan_scholarship' | 'self'>('family');
  const [hospitalTier, setHospitalTier] = useState<HospitalTier>('universal_gold_card');
  const [selectedProvinceDraft, setSelectedProvince] = useState<string | null>(null);
  const currentThaiProvince = THAI_PROVINCES_77.some((p) => p.id === state.world.currentLocationId)
    ? state.world.currentLocationId
    : 'TH-10';
  const selectedProvince = selectedProvinceDraft ?? currentThaiProvince;

  const prot = state.people[state.protagonistId];
  const age = prot?.age ?? 0;

  if (tab === 'life') {
    const entries = [...state.dynasty.lifeLog].reverse().slice(0, 60);
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-rose-700 dark:text-rose-300">บันทึกชีวิต (Life Log)</h3>
          <span className="text-xs text-slate-500">ทั้งหมด {state.dynasty.lifeLog.length} เหตุการณ์</span>
        </div>
        <div className="max-h-80 space-y-1.5 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-950">
          {entries.length === 0 ? (
            <p className="text-slate-500">ยังไม่มีบันทึกเหตุการณ์ กด "+1 ปี" เพื่อเริ่มใช้ชีวิต</p>
          ) : (
            entries.map((e) => (
              <div key={e.id} className="border-b border-slate-200/70 pb-1.5 last:border-0 dark:border-slate-800">
                <span className="mr-2 font-mono text-xs text-rose-700 dark:text-rose-400">
                  [พ.ศ. {e.yearCE + 543} · อายุ {e.age}]
                </span>
                <span className="text-slate-800 dark:text-slate-200">{e.textTH}</span>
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
    const rels = allRels.filter((r) => {
      if (relFilter === 'all') return true;
      if (relFilter === 'friends') return r.relationCategory === 'school' || r.relationCategory === 'social';
      return r.relationCategory === relFilter;
    });
    const pets = Object.values(state.ventures.pets).filter((p) => p.status === 'alive');
    const spouse = prot?.spouseId ? state.people[prot.spouseId] : null;

    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-rose-700 dark:text-rose-300">ครอบครัว เพื่อน และคอนเนกชัน ({allRels.length})</h3>
          <div className="flex flex-wrap gap-1.5">
            {state.education.enrolledProgramIds.length > 0 && (
              <button
                type="button"
                onClick={() => onAction('family', 'make_friend', 1, { channel: 'school' })}
                className="rounded-lg bg-sky-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-sky-700 disabled:opacity-40"
              >
                หาเพื่อนโรงเรียน
              </button>
            )}
            {age >= 6 && (
              <button
                type="button"
                onClick={() => onAction('family', 'make_friend', 1, { channel: 'social' })}
                className="rounded-lg bg-teal-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-teal-700 disabled:opacity-40"
              >
                หาเพื่อนใหม่
              </button>
            )}
            {age >= 15 && (
              <button
                type="button"
                onClick={() => onAction('family', 'make_friend', 1, { channel: 'workplace' })}
                className="rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-40"
              >
                สร้างคอนเนกชัน
              </button>
            )}
            {age >= 15 && (
              <button
                type="button"
                onClick={() => onAction('family', 'meet_romantic_partner', 1, { channel: 'activity' })}
                className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-40"
              >
                หาคนคุย/คนรัก
              </button>
            )}
            {age >= 18 && (
              <button
                type="button"
                onClick={() => onAction('family', 'meet_romantic_partner', 1, { channel: 'dating_app' })}
                className="rounded-lg bg-pink-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-pink-700 disabled:opacity-40"
              >
                📱 แอปหาคู่ (18+)
              </button>
            )}
            {age >= 10 && (
              <button
                type="button"
                onClick={() => onAction('family', 'adopt_pet', 1, { species: 'cat', nameTH: 'ส้ม' })}
                className="rounded-lg bg-amber-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-40"
              >
                รับเลี้ยงสัตว์
              </button>
            )}
            {age >= 18 && (
              <button
                type="button"
                onClick={() => onAction('family', 'move_out_household', 1, { housingType: 'rented_room' })}
                className="rounded-lg bg-slate-700 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-slate-600 disabled:opacity-40"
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
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setRelFilter(id)}
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                relFilter === id
                  ? 'bg-rose-600 text-white'
                  : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {spouse && spouse.isAlive && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50/70 p-2.5 text-xs dark:border-rose-900 dark:bg-rose-950/30">
            <span className="font-semibold">คู่สมรส: {spouse.firstNameTH} {spouse.lastNameTH}</span>
            <div className="flex flex-wrap gap-1.5">
              {age >= 20 && age <= 45 && (
                <button
                  type="button"
                  onClick={() => onAction('family', 'conceive_pregnancy', 1, { coParentPersonId: spouse.id })}
                  className="rounded bg-emerald-600 px-2.5 py-1 text-white hover:bg-emerald-700 disabled:opacity-40"
                >
                  วางแผนมีบุตร
                </button>
              )}
              <button
                type="button"
                onClick={() => onAction('family', 'divorce_spouse', 1, { partnerId: spouse.id })}
                className="rounded bg-slate-600 px-2.5 py-1 text-white hover:bg-slate-700 disabled:opacity-40"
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
                className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs text-amber-900 hover:bg-amber-100 disabled:opacity-40 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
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
            const npcCap = getRemainingAnnualActionCount(state, 'family', 'interpersonal', { targetPersonId: other.id });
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
                <div className="mt-1.5 flex flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-400">
                  <span>สนิท {rel.closeness}%</span>
                  <span>ไว้ใจ {rel.trust}%</span>
                  <span>นับถือ {rel.respect}%</span>
                  {rel.conflict > 0 && <span className="text-rose-600">ขัดแย้ง {rel.conflict}%</span>}
                  {npcCap && <span className="text-slate-400">โต้ตอบปีนี้ {npcCap.remaining}/{npcCap.limit}</span>}
                </div>
                {dialogue && (
                  <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs italic text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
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
                      className="rounded bg-teal-600 px-2.5 py-1 text-xs text-white hover:bg-teal-700 disabled:opacity-40"
                    >
                      พูดคุย
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onAction('family', 'interpersonal', 1, { interpersonalAction: 'spend_time', targetPersonId: other.id })
                      }
                      className="rounded bg-sky-600 px-2.5 py-1 text-xs text-white hover:bg-sky-700 disabled:opacity-40"
                    >
                      {age >= 15 ? 'ใช้เวลาร่วมกัน (฿200)' : 'ใช้เวลาร่วมกัน'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onAction('family', 'interpersonal', 1, { interpersonalAction: 'ask_advice', targetPersonId: other.id })
                      }
                      className="rounded bg-indigo-600 px-2.5 py-1 text-xs text-white hover:bg-indigo-700 disabled:opacity-40"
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
                        className="rounded bg-emerald-600 px-2.5 py-1 text-xs text-white hover:bg-emerald-700 disabled:opacity-40"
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
                        className="rounded bg-emerald-700 px-2.5 py-1 text-xs text-white hover:bg-emerald-800 disabled:opacity-40"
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
                        className="rounded bg-emerald-800 px-2.5 py-1 text-xs text-white hover:bg-emerald-900 disabled:opacity-40"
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
                        className="rounded bg-amber-600 px-2.5 py-1 text-xs text-white hover:bg-amber-700 disabled:opacity-40"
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
                          className="rounded bg-cyan-600 px-2.5 py-1 text-xs text-white hover:bg-cyan-700"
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
                          className="rounded bg-orange-600 px-2.5 py-1 text-xs text-white hover:bg-orange-700"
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
                            className="rounded bg-lime-600 px-2.5 py-1 text-xs text-white hover:bg-lime-700"
                          >
                            ขอโทษ/คืนดี
                          </button>
                        )}
                        {rel.relationCategory === 'romantic' && rel.conflict >= 10 && (
                          <button
                            type="button"
                            onClick={() => onAction('family', 'couples_counseling', 1, { partnerId: other.id })}
                            className="rounded bg-violet-600 px-2.5 py-1 text-xs text-white hover:bg-violet-700"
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
                            className="rounded bg-slate-600 px-2.5 py-1 text-xs text-white hover:bg-slate-700"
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
                            className="rounded bg-slate-500 px-2.5 py-1 text-xs text-white hover:bg-slate-600"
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
                          className="rounded bg-fuchsia-600 px-2.5 py-1 text-xs text-white hover:bg-fuchsia-700"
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
                            className="rounded bg-fuchsia-800 px-2.5 py-1 text-xs text-white hover:bg-fuchsia-900"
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
                          className="rounded bg-pink-500 px-2.5 py-1 text-xs text-white hover:bg-pink-600 disabled:opacity-40"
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
                        className="rounded bg-pink-600 px-2.5 py-1 text-xs text-white hover:bg-pink-700 disabled:opacity-40"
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
                        className="rounded bg-pink-700 px-2.5 py-1 text-xs text-white hover:bg-pink-800 disabled:opacity-40"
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
                          className="rounded bg-purple-600 px-2.5 py-1 text-xs text-white hover:bg-purple-700 disabled:opacity-40"
                        >
                          ชวนอยู่ด้วยกัน
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onAction('family', 'advance_romantic_stage', 1, { partnerId: other.id, targetStage: 'engaged' })
                          }
                          className="rounded bg-rose-500 px-2.5 py-1 text-xs text-white hover:bg-rose-600 disabled:opacity-40"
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
                        className="rounded bg-rose-500 px-2.5 py-1 text-xs text-white hover:bg-rose-600 disabled:opacity-40"
                      >
                        ขอหมั้น
                      </button>
                    )}
                    {rel.relationCategory === 'romantic' && age >= 18 && prot?.spouseId !== other.id && (
                      <button
                        type="button"
                        onClick={() => onAction('family', 'marry_partner', 2, { partnerId: other.id })}
                        className="rounded bg-rose-600 px-2.5 py-1 text-xs text-white hover:bg-rose-700 disabled:opacity-40"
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
    const enrollablePrograms = !isEnrolled && age >= 3
      ? EDUCATION_PROGRAMS_CATALOG.filter(
          (p) =>
            age >= p.minAge &&
            (p.maxAge == null || age <= p.maxAge) &&
            !completedLevels.has(p.level) &&
            (p.prerequisiteLevels.length === 0 || p.prerequisiteLevels.some((req) => completedLevels.has(req))),
        ).slice(0, 8)
      : [];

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
    const vacancies = Object.values(state.career.vacancies)
      .filter((v) => v.status === 'open')
      .slice(0, 8);
    const skills = Object.values(state.skills);

    return (
      <div className="space-y-4">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-bold text-rose-700 dark:text-rose-300">การศึกษา</h3>
            <span className="text-[11px] text-slate-500">
              เรียน {getRemainingAnnualActionCount(state, 'education', 'school_action')?.remaining ?? 4}/4 · ฝึกทักษะ {getRemainingAnnualActionCount(state, 'education', 'practice_skill')?.remaining ?? 4}/4 ครั้งปีนี้
            </span>
          </div>
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-950">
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
                {state.education.credentialIds.length} รายการ
              </div>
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
              </div>
            )}

            {enrollablePrograms.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                  <span className="font-semibold text-slate-600 dark:text-slate-400">สมัครเรียนต่อ:</span>
                  <select
                    aria-label="วิธีชำระค่าเล่าเรียน"
                    value={eduFunding}
                    onChange={(e) => setEduFunding(e.target.value as 'family' | 'loan_scholarship' | 'self')}
                    className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="family">ผู้ปกครอง/รัฐสนับสนุน</option>
                    <option value="loan_scholarship">ขอทุน + กู้ กยศ.</option>
                    <option value="self">จ่ายด้วยเงินตัวเอง</option>
                  </select>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {enrollablePrograms.map((prog) => (
                    <button
                      key={prog.id}
                      type="button"
                      onClick={() =>
                        onAction('education', 'enroll_program', 1, {
                          programId: prog.id,
                          familySupport: eduFunding === 'family',
                          applyScholarship: eduFunding === 'loan_scholarship',
                          useStudentLoan: eduFunding === 'loan_scholarship',
                        })
                      }
                      className="rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-40"
                    >
                      สมัคร {prog.nameTH} ({prog.tuitionPerTermTHB === 0 ? 'ฟรี' : `฿${prog.tuitionPerTermTHB.toLocaleString()}`})
                    </button>
                  ))}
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

        <div>
          <h3 className="mb-2 font-bold text-rose-700 dark:text-rose-300">อาชีพและการทำงาน</h3>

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
                    className="rounded bg-amber-600 px-2.5 py-1 text-white hover:bg-amber-700 disabled:opacity-40"
                  >
                    จับใบดำ-ใบแดง
                  </button>
                  <button
                    type="button"
                    onClick={() => onAction('career', 'resolve_conscription', 1, { choice: 'voluntary_enlistment' })}
                    className="rounded bg-emerald-600 px-2.5 py-1 text-white hover:bg-emerald-700 disabled:opacity-40"
                  >
                    สมัครใจรับราชการทหาร
                  </button>
                  <button
                    type="button"
                    onClick={() => onAction('career', 'resolve_conscription', 1, { choice: 'student_or_rotc_deferment' })}
                    className="rounded bg-slate-600 px-2.5 py-1 text-white hover:bg-slate-700 disabled:opacity-40"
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
                return (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-sm dark:border-emerald-900 dark:bg-emerald-950/40"
                  >
                    <div>
                      <div className="font-semibold">{occName}</div>
                      <div className="text-xs text-slate-600 dark:text-slate-400">
                        รายได้ ฿{c.payRateTHB.toLocaleString()} · ผลงาน {c.currentPerformance ?? c.lastYearPerformance}%
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => onAction('career', 'work_hard', 2, { contractId: c.id })}
                        className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-40"
                      >
                        ทำงานเต็มที่
                      </button>
                      <button
                        type="button"
                        onClick={() => onAction('career', 'request_raise', 1, { contractId: c.id })}
                        className="rounded-lg bg-amber-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-40"
                      >
                        ขอขึ้นเงินเดือน
                      </button>
                      <button
                        type="button"
                        onClick={() => onAction('career', 'resign', 0, { contractId: c.id })}
                        className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-rose-700"
                      >
                        ลาออก
                      </button>
                    </div>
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
                            className="rounded bg-emerald-600 px-2.5 py-1 text-white hover:bg-emerald-700"
                          >
                            รับข้อเสนองาน
                          </button>
                          <button
                            type="button"
                            onClick={() => onAction('career', 'negotiate_offer', 0, { applicationId: app.id, requestedIncreasePct: 10 })}
                            className="rounded bg-amber-600 px-2.5 py-1 text-white hover:bg-amber-700"
                          >
                            ต่อรอง +10%
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onAction('career', 'advance_application', 0, { applicationId: app.id })}
                          className="rounded bg-sky-600 px-2.5 py-1 text-white hover:bg-sky-700"
                        >
                          เข้าสัมภาษณ์/ติดตามผล
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onAction('career', 'withdraw_application', 0, { applicationId: app.id })}
                        className="rounded bg-slate-500 px-2 py-1 text-white hover:bg-slate-600"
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
              <div className="space-y-3">
                <div>
                  <div className="mb-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">งานพาร์ตไทม์ (เริ่มได้ตั้งแต่อายุ 15 ปี):</div>
                  <div className="flex flex-wrap gap-1.5">
                    {PART_TIME_JOBS.filter((pt) => age >= pt.minAge)
                      .slice(0, 5)
                      .map((pt) => (
                        <button
                          key={pt.id}
                          type="button"
                          onClick={() => onAction('career', 'start_part_time', pt.timePointsCost, { partTimeJobId: pt.id })}
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-40"
                        >
                          {pt.nameTH} (฿{pt.hourlyOrShiftPayTHB}/วัน)
                        </button>
                      ))}
                  </div>
                </div>

                {age >= 18 && vacancies.length > 0 && (
                  <div>
                    <div className="mb-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">ตำแหน่งงานประจำที่เปิดรับสมัคร:</div>
                    <div className="grid gap-1.5 sm:grid-cols-2">
                      {vacancies.map((v) => {
                        const occ = getOccupationById(v.occupationId);
                        const occName = occ?.nameTH ?? v.occupationId;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => onAction('career', 'apply_vacancy', 1, { vacancyId: v.id })}
                            className="rounded-lg bg-teal-600 px-3 py-2 text-left text-xs font-medium text-white hover:bg-teal-700 disabled:opacity-40"
                          >
                            <div className="truncate font-semibold">{occName}</div>
                            <div className="text-[11px] text-teal-100">
                              ฿{v.offeredMonthlySalaryRangeTHB.min.toLocaleString()}–฿{v.offeredMonthlySalaryRangeTHB.max.toLocaleString()}/เดือน
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {age >= 15 && (
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">เส้นทางอาชีพพิเศษ:</div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onAction('specialCareers', 'publish_creator_content', 1, {
                            platformNameTH: 'YouTube/TikTok',
                            niche: 'lifestyle',
                          })
                        }
                        className="rounded-lg bg-pink-600 px-2.5 py-1.5 text-xs text-white hover:bg-pink-700 disabled:opacity-40"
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
                        className="rounded-lg bg-purple-600 px-2.5 py-1.5 text-xs text-white hover:bg-purple-700 disabled:opacity-40"
                      >
                        🎵 ออกเพลง
                      </button>
                      <button
                        type="button"
                        onClick={() => onAction('specialCareers', 'train_athlete', 1, { regime: 'balanced' })}
                        className="rounded-lg bg-sky-600 px-2.5 py-1.5 text-xs text-white hover:bg-sky-700 disabled:opacity-40"
                      >
                        ⚽ ฝึกนักกีฬา
                      </button>
                      {age >= 18 && (
                        <button
                          type="button"
                          onClick={() =>
                            onAction('specialCareers', 'create_freelance_quote', 1, { serviceId: 'FL-01' })
                          }
                          className="rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs text-white hover:bg-indigo-700 disabled:opacity-40"
                        >
                          💻 รับงานฟรีแลนซ์
                        </button>
                      )}
                      {age >= 25 && (
                        <button
                          type="button"
                          onClick={() =>
                            onAction('specialCareers', 'run_political_election', 2, {
                              officeTier: 'local_politician',
                            })
                          }
                          className="rounded-lg bg-amber-600 px-2.5 py-1.5 text-xs text-white hover:bg-amber-700 disabled:opacity-40"
                        >
                          🏛️ ลงเลือกตั้งท้องถิ่น (฿50,000)
                        </button>
                      )}
                    </div>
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
                              className="rounded bg-indigo-600 px-2.5 py-1 text-white hover:bg-indigo-700 disabled:opacity-40"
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
      <div className="space-y-4">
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

        {age >= 18 && (
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950">
            <div className="font-semibold text-slate-700 dark:text-slate-300">ซื้อทรัพย์สินและประกัน</div>
            <div className="flex flex-wrap gap-1.5">
              {VEHICLE_CATALOG.slice(0, 2).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() =>
                    onAction('finance', 'buy_vehicle', 1, {
                      templateId: v.id,
                      useAutoLoan: true,
                      downPaymentRatio: 0.2,
                      termMonths: 48,
                      monthlyIncomeTHB,
                    })
                  }
                  className="rounded bg-slate-700 px-2.5 py-1 text-white hover:bg-slate-600 disabled:opacity-40"
                >
                  🚗 {v.nameTH} (฿{v.purchasePriceTHB.toLocaleString()})
                </button>
              ))}
              {HOUSING_CATALOG.filter((h) => h.purchasePriceTHB > 0).slice(0, 2).map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() =>
                    onAction('finance', 'buy_real_estate', 1, {
                      templateId: h.id,
                      useMortgage: true,
                      downPaymentRatio: 0.15,
                      termMonths: 240,
                      monthlyIncomeTHB,
                    })
                  }
                  className="rounded bg-teal-700 px-2.5 py-1 text-white hover:bg-teal-600 disabled:opacity-40"
                >
                  🏠 {h.nameTH} (฿{h.purchasePriceTHB.toLocaleString()})
                </button>
              ))}
              {INSURANCE_CATALOG.slice(0, 2).map((ins) => (
                <button
                  key={ins.insuranceType}
                  type="button"
                  onClick={() => onAction('finance', 'purchase_insurance', 0, { insuranceType: ins.insuranceType })}
                  className="rounded bg-emerald-700 px-2.5 py-1 text-white hover:bg-emerald-600"
                >
                  🛡️ {ins.nameTH}
                </button>
              ))}
            </div>
            {assets.length > 0 && (
              <div className="space-y-1 border-t border-slate-200 pt-2 dark:border-slate-800">
                {assets.map((a) => (
                  <div key={a.id} className="flex items-center justify-between">
                    <span>{a.nameTH} (฿{a.currentMarketValueTHB.toLocaleString()})</span>
                    <button
                      type="button"
                      onClick={() => onAction('finance', 'sell_asset', 1, { assetId: a.id })}
                      className="rounded bg-rose-600 px-2 py-0.5 text-white hover:bg-rose-700 disabled:opacity-40"
                    >
                      ขาย
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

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
          <h3 className="mb-2 font-bold text-rose-700 dark:text-rose-300">มินิเกมโต้ตอบ (9 ประเภท) · เหลือ {getRemainingAnnualActionCount(state, 'meta', 'play_minigame')?.remaining ?? 4}/4 ครั้งปีนี้</h3>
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
    <div className="space-y-4">
      <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-950">
        <div className="font-bold text-rose-700 dark:text-rose-300">🎯 กิจกรรมและงานอดิเรกตามช่วงวัย ({eligibleActivities.length}) · เหลือ {getRemainingAnnualActionCount(state, 'education', 'perform_activity')?.remaining ?? 5}/5 ครั้งปีนี้</div>
        <div className="grid gap-1.5 sm:grid-cols-2">
          {eligibleActivities.map((act) => {
            const costCash = act.gates.minCashTHB ?? 0;
                        const disabled = state.finance.cashTHB < costCash;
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
            onClick={() => onAction('health', 'mental_health_therapy', 1, {})}
            className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-700 disabled:opacity-40"
          >
            บำบัดสุขภาพจิต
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
                  className="rounded bg-rose-600 px-2.5 py-1 text-xs text-white hover:bg-rose-700 disabled:opacity-40"
                >
                  รักษา {c.nameTH}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-950">
        <div className="font-semibold">ย้ายจังหวัดที่อยู่อาศัย (1 AP · ค่าขนย้าย ฿12,000)</div>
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
              state.finance.cashTHB < 12000 ||
              selectedProvince === state.world.currentLocationId
            }
            onClick={() => onAction('world', 'world:relocate_province', 1, { targetProvinceId: selectedProvince })}
            className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-40"
          >
            ย้ายจังหวัด (฿12,000)
          </button>
        </div>
        {age >= 18 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => onAction('world', 'world:travel_domestic', 1, { destinationLocationId: 'TH-50' })}
              className="rounded-lg bg-amber-600 px-2.5 py-1 text-xs text-white hover:bg-amber-700 disabled:opacity-40"
            >
              ✈️ เที่ยวเชียงใหม่
            </button>
            <button
              type="button"
              onClick={() => onAction('world', 'world:travel_abroad', 2, { destinationLocationId: 'JP-TYO' })}
              className="rounded-lg bg-sky-600 px-2.5 py-1 text-xs text-white hover:bg-sky-700 disabled:opacity-40"
            >
              🌏 เที่ยวญี่ปุ่น
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

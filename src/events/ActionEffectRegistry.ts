import {
  type Asset,
  clampStat,
  type EffectDescriptor,
  type EffectDomain,
  type GameState,
  type LedgerEntry,
  type LegalCase,
  roundTHB,
} from '../domain/index.ts';
import { getRankById } from '../data/careers/index.ts';

export const HIGH_PRIVILEGE_EXCLUDED_OPS = new Set<string>([
  'mortality',
  'kill_person',
  'revive_person',
  'birth_person',
  'citizenship_change',
  'settle_estate',
  'lottery_jackpot',
  'advance_calendar_year',
]);

export interface EffectOpSpec {
  domain: EffectDomain;
  op: string;
  minAmount: number;
  maxAmount: number;
  requiresTargetId?: boolean;
}

export const WHITELISTED_EFFECT_SPECS: readonly EffectOpSpec[] = [
  // 1. stat
  { domain: 'stat', op: 'add_stat', minAmount: -50, maxAmount: 50, requiresTargetId: true },
  { domain: 'stat', op: 'set_stat', minAmount: 0, maxAmount: 100, requiresTargetId: true },
  // 2. skill
  { domain: 'skill', op: 'add_skill_xp', minAmount: -50, maxAmount: 50, requiresTargetId: true },
  { domain: 'skill', op: 'add_skill_level', minAmount: -20, maxAmount: 20, requiresTargetId: true },
  // 3. finance
  { domain: 'finance', op: 'add_cash', minAmount: 0, maxAmount: 5_000_000 },
  { domain: 'finance', op: 'deduct_cash', minAmount: 0, maxAmount: 5_000_000 },
  { domain: 'finance', op: 'add_bank', minAmount: 0, maxAmount: 10_000_000 },
  { domain: 'finance', op: 'deduct_bank', minAmount: 0, maxAmount: 10_000_000 },
  { domain: 'finance', op: 'create_liability', minAmount: 1, maxAmount: 10_000_000 },
  { domain: 'finance', op: 'pay_liability', minAmount: 1, maxAmount: 10_000_000 },
  { domain: 'finance', op: 'add_asset', minAmount: 0, maxAmount: 20_000_000 },
  { domain: 'finance', op: 'remove_asset', minAmount: 0, maxAmount: 20_000_000, requiresTargetId: true },
  // 4. relationship
  { domain: 'relationship', op: 'adjust_closeness', minAmount: -50, maxAmount: 50, requiresTargetId: true },
  { domain: 'relationship', op: 'adjust_trust', minAmount: -50, maxAmount: 50, requiresTargetId: true },
  { domain: 'relationship', op: 'adjust_respect', minAmount: -50, maxAmount: 50, requiresTargetId: true },
  { domain: 'relationship', op: 'adjust_conflict', minAmount: -50, maxAmount: 50, requiresTargetId: true },
  { domain: 'relationship', op: 'set_last_contact', minAmount: 0, maxAmount: 0, requiresTargetId: true },
  { domain: 'relationship', op: 'end_relationship', minAmount: 0, maxAmount: 0, requiresTargetId: true },
  { domain: 'relationship', op: 'block_npc', minAmount: 0, maxAmount: 0, requiresTargetId: true },
  // 5. education
  { domain: 'education', op: 'gain_study_xp', minAmount: 0, maxAmount: 50 },
  { domain: 'education', op: 'adjust_gpa', minAmount: -1.0, maxAmount: 1.0 },
  { domain: 'education', op: 'grant_scholarship', minAmount: 0, maxAmount: 500_000 },
  { domain: 'education', op: 'drop_program', minAmount: 0, maxAmount: 0, requiresTargetId: true },
  // 6. career
  { domain: 'career', op: 'adjust_performance', minAmount: -40, maxAmount: 40 },
  { domain: 'career', op: 'negotiate_pay', minAmount: -0.3, maxAmount: 0.5 },
  { domain: 'career', op: 'promote', minAmount: 0, maxAmount: 1 },
  { domain: 'career', op: 'resign', minAmount: 0, maxAmount: 0 },
  { domain: 'career', op: 'terminate', minAmount: 0, maxAmount: 0 },
  // 7. health
  { domain: 'health', op: 'open_risk_flag', minAmount: 0, maxAmount: 100, requiresTargetId: true },
  { domain: 'health', op: 'diagnose_condition', minAmount: 0, maxAmount: 100, requiresTargetId: true },
  { domain: 'health', op: 'recover_condition', minAmount: 0, maxAmount: 0, requiresTargetId: true },
  { domain: 'health', op: 'adjust_mental_health', minAmount: -40, maxAmount: 40 },
  // 8. law
  { domain: 'law', op: 'file_case', minAmount: 0, maxAmount: 1_000_000 },
  { domain: 'law', op: 'record_offense', minAmount: 0, maxAmount: 0, requiresTargetId: true },
  { domain: 'law', op: 'impose_fine', minAmount: 0, maxAmount: 1_000_000 },
  { domain: 'law', op: 'set_probation', minAmount: 0, maxAmount: 1 },
  // 9. world_flag
  { domain: 'world_flag', op: 'set_flag', minAmount: -1000, maxAmount: 1000, requiresTargetId: true },
  { domain: 'world_flag', op: 'append_memory', minAmount: -100, maxAmount: 100 },
  { domain: 'world_flag', op: 'append_log', minAmount: 0, maxAmount: 0 },
  { domain: 'world_flag', op: 'increment_cumulative', minAmount: 1, maxAmount: 100, requiresTargetId: true },
];

const SPEC_BY_KEY = new Map<string, EffectOpSpec>(
  WHITELISTED_EFFECT_SPECS.map((s) => [`${s.domain}:${s.op}`, s]),
);

export function getEffectSpec(domain: EffectDomain, op: string): EffectOpSpec | undefined {
  return SPEC_BY_KEY.get(`${domain}:${op}`);
}

export function isHighPrivilegeExcluded(op: string): boolean {
  return HIGH_PRIVILEGE_EXCLUDED_OPS.has(op);
}

export interface EffectApplicationContext {
  transactionId: string;
  yearCE: number;
  subMonth: number;
  fromUntrustedSource?: boolean;
}

export interface EffectApplicationResult {
  ok: boolean;
  state: GameState;
  errorCode?: string;
  messageTH?: string;
}

function appendLedgerEntry(
  state: GameState,
  ctx: EffectApplicationContext,
  accountScope: LedgerEntry['accountScope'],
  direction: LedgerEntry['direction'],
  category: string,
  amountTHB: number,
  balanceAfterTHB: number,
  descriptionTH: string,
): GameState {
  const entry: LedgerEntry = {
    id: `led_${ctx.yearCE}_${ctx.subMonth}_${state.finance.ledger.length + 1}`,
    version: 1,
    status: 'posted',
    startDate: { year: ctx.yearCE, subMonth: ctx.subMonth },
    endDate: null,
    ownerId: state.protagonistId,
    yearCE: ctx.yearCE,
    subMonth: ctx.subMonth,
    accountScope,
    direction,
    category,
    amountTHB: roundTHB(Math.abs(amountTHB)),
    balanceAfterTHB: roundTHB(balanceAfterTHB),
    descriptionTH,
    transactionId: ctx.transactionId,
  };
  return {
    ...state,
    finance: {
      ...state.finance,
      ledger: [...state.finance.ledger, entry],
    },
  };
}

export class ActionEffectRegistry {
  public validateEffectDescriptor(
    eff: EffectDescriptor,
    options?: { clampOutOfBounds?: boolean },
  ): { ok: boolean; normalized?: EffectDescriptor; errorCode?: string; messageTH?: string } {
    if (isHighPrivilegeExcluded(eff.op)) {
      return {
        ok: false,
        errorCode: 'HIGH_PRIVILEGE_OP_EXCLUDED',
        messageTH: `ไม่อนุญาตให้เหตุการณ์เรียกใช้คำสั่งสิทธิ์สูง (${eff.op})`,
      };
    }

    const spec = getEffectSpec(eff.domain, eff.op);
    if (!spec) {
      return {
        ok: false,
        errorCode: 'UNWHITELISTED_EFFECT_OP',
        messageTH: `คำสั่งผลลัพธ์ไม่อยู่ในรายการที่อนุญาต (${eff.domain}:${eff.op})`,
      };
    }

    if (spec.requiresTargetId && (!eff.targetId || eff.targetId.trim().length === 0)) {
      return {
        ok: false,
        errorCode: 'MISSING_TARGET_ID',
        messageTH: `คำสั่ง ${eff.domain}:${eff.op} จำเป็นต้องระบุ targetId`,
      };
    }

    let amount = eff.amount;
    if (amount !== undefined) {
      if (!Number.isFinite(amount)) {
        return { ok: false, errorCode: 'INVALID_AMOUNT', messageTH: 'จำนวนเงินหรือค่าพลังไม่ถูกต้อง' };
      }
      if (amount < spec.minAmount || amount > spec.maxAmount) {
        if (options?.clampOutOfBounds) {
          amount = Math.max(spec.minAmount, Math.min(spec.maxAmount, amount));
        } else {
          return {
            ok: false,
            errorCode: 'EFFECT_AMOUNT_OUT_OF_BOUNDS',
            messageTH: `ค่า ${amount} ของ ${eff.domain}:${eff.op} อยู่นอกกรอบ [${spec.minAmount}, ${spec.maxAmount}]`,
          };
        }
      }
    }

    return {
      ok: true,
      normalized: {
        ...eff,
        amount,
      },
    };
  }

  public applyImmediateEffect(
    state: GameState,
    eff: EffectDescriptor,
    ctx: EffectApplicationContext,
  ): EffectApplicationResult {
    const check = this.validateEffectDescriptor(eff, {
      clampOutOfBounds: Boolean(ctx.fromUntrustedSource),
    });
    if (!check.ok || !check.normalized) {
      return {
        ok: false,
        state,
        errorCode: check.errorCode,
        messageTH: check.messageTH,
      };
    }
    const normalized = check.normalized;
    const prot = state.people[state.protagonistId];
    if (!prot || !prot.isAlive) {
      return { ok: false, state, errorCode: 'PROTAGONIST_DECEASED', messageTH: 'ตัวละครหลักเสียชีวิตแล้ว' };
    }

    switch (normalized.domain) {
      case 'stat': {
        const key = normalized.targetId!;
        const amt = normalized.amount ?? 0;
        if (key === 'happiness' || key === 'health' || key === 'smarts' || key === 'looks') {
          const val = normalized.op === 'set_stat' ? clampStat(amt) : clampStat(prot.stats[key] + amt);
          return {
            ok: true,
            state: {
              ...state,
              people: {
                ...state.people,
                [prot.id]: { ...prot, stats: { ...prot.stats, [key]: val } },
              },
            },
          };
        }
        if (
          key === 'stress' ||
          key === 'energy' ||
          key === 'fitness' ||
          key === 'conduct' ||
          key === 'fame' ||
          key === 'lifeSatisfaction'
        ) {
          const val =
            normalized.op === 'set_stat' ? clampStat(amt) : clampStat(prot.secondaryStats[key] + amt);
          return {
            ok: true,
            state: {
              ...state,
              people: {
                ...state.people,
                [prot.id]: { ...prot, secondaryStats: { ...prot.secondaryStats, [key]: val } },
              },
            },
          };
        }
        return { ok: false, state, errorCode: 'UNKNOWN_STAT_KEY', messageTH: `ไม่พบค่าสถานะ ${key}` };
      }

      case 'skill': {
        const skillId = normalized.targetId!;
        const existing = state.skills[skillId] ?? {
          id: skillId,
          version: 1,
          status: 'active' as const,
          startDate: { year: ctx.yearCE, subMonth: ctx.subMonth },
          endDate: null,
          ownerId: prot.id,
          skillCode: 'communication' as const,
          nameTH: String(normalized.payload?.nameTH ?? skillId),
          nameEN: String(normalized.payload?.nameEN ?? skillId),
          category: 'core' as const,
          level: 10,
          practiceCountCurrentYear: 0,
          lastPracticedYearCE: ctx.yearCE,
          annualIdleDecayPoints: 1,
        };
        const amt = normalized.amount ?? 0;
        const levelDelta = normalized.op === 'add_skill_level' ? amt : Math.round(amt / 10);
        const nextLevel = clampStat(existing.level + levelDelta);
        return {
          ok: true,
          state: {
            ...state,
            skills: {
              ...state.skills,
              [skillId]: {
                ...existing,
                level: nextLevel,
                practiceCountCurrentYear: existing.practiceCountCurrentYear + 1,
                lastPracticedYearCE: ctx.yearCE,
              },
            },
          },
        };
      }

      case 'finance': {
        const amt = roundTHB(normalized.amount ?? 0);
        if (normalized.op === 'add_cash') {
          const newCash = roundTHB(state.finance.cashTHB + amt);
          const nextState = appendLedgerEntry(
            { ...state, finance: { ...state.finance, cashTHB: newCash } },
            ctx,
            'personal_cash',
            'inflow',
            'event_reward',
            amt,
            newCash,
            String(normalized.payload?.descriptionTH ?? 'รายรับจากเหตุการณ์'),
          );
          return { ok: true, state: nextState };
        }
        if (normalized.op === 'deduct_cash') {
          const totalAvail = roundTHB(Math.max(0, state.finance.bankBalanceTHB) + Math.max(0, state.finance.cashTHB));
          if (totalAvail < amt) {
            return {
              ok: false,
              state,
              errorCode: 'INSUFFICIENT_CASH',
              messageTH: 'ยอดเงินไม่เพียงพอสำหรับการทำรายการ',
            };
          }
          const fromBank = roundTHB(Math.min(Math.max(0, state.finance.bankBalanceTHB), amt));
          const fromCash = roundTHB(amt - fromBank);
          const newBank = roundTHB(state.finance.bankBalanceTHB - fromBank);
          const newCash = roundTHB(state.finance.cashTHB - fromCash);
          const usedBank = fromBank > 0;
          const nextState = appendLedgerEntry(
            { ...state, finance: { ...state.finance, bankBalanceTHB: newBank, cashTHB: newCash } },
            ctx,
            usedBank ? 'bank_deposit' : 'personal_cash',
            'outflow',
            'event_expense',
            amt,
            usedBank ? newBank : newCash,
            String(normalized.payload?.descriptionTH ?? 'รายจ่ายจากเหตุการณ์'),
          );
          return { ok: true, state: nextState };
        }
        if (normalized.op === 'add_bank') {
          const newBank = roundTHB(state.finance.bankBalanceTHB + amt);
          const nextState = appendLedgerEntry(
            { ...state, finance: { ...state.finance, bankBalanceTHB: newBank } },
            ctx,
            'bank_deposit',
            'inflow',
            'event_bank_inflow',
            amt,
            newBank,
            String(normalized.payload?.descriptionTH ?? 'เงินเข้าบัญชีธนาคาร'),
          );
          return { ok: true, state: nextState };
        }
        if (normalized.op === 'deduct_bank') {
          if (state.finance.bankBalanceTHB < amt) {
            return { ok: false, state, errorCode: 'INSUFFICIENT_BANK_BALANCE', messageTH: 'ยอดเงินในบัญชีไม่เพียงพอ' };
          }
          const newBank = roundTHB(state.finance.bankBalanceTHB - amt);
          const nextState = appendLedgerEntry(
            { ...state, finance: { ...state.finance, bankBalanceTHB: newBank } },
            ctx,
            'bank_deposit',
            'outflow',
            'event_bank_outflow',
            amt,
            newBank,
            String(normalized.payload?.descriptionTH ?? 'หักเงินจากบัญชีธนาคาร'),
          );
          return { ok: true, state: nextState };
        }
        if (normalized.op === 'add_asset') {
          const validAssetTypes: readonly Asset['assetType'][] = [
            'real_estate',
            'vehicle',
            'investment_holding',
            'collectible',
            'equipment',
          ];
          const rawType = normalized.payload?.assetType;
          const assetType: Asset['assetType'] =
            typeof rawType === 'string' && validAssetTypes.includes(rawType as Asset['assetType'])
              ? (rawType as Asset['assetType'])
              : 'collectible';
          const assetId =
            normalized.targetId && normalized.targetId.trim().length > 0
              ? normalized.targetId.trim()
              : `asset_${ctx.yearCE}_${ctx.subMonth}_${Object.keys(state.finance.assets).length + 1}`;
          const subType =
            typeof normalized.payload?.subType === 'string' && normalized.payload.subType.trim().length > 0
              ? normalized.payload.subType.trim()
              : assetType;
          const nameTH =
            typeof normalized.payload?.nameTH === 'string' && normalized.payload.nameTH.trim().length > 0
              ? normalized.payload.nameTH.trim()
              : 'ทรัพย์สินจากเหตุการณ์';
          const annualMaintenanceCostTHB =
            typeof normalized.payload?.annualMaintenanceCostTHB === 'number' &&
            Number.isFinite(normalized.payload.annualMaintenanceCostTHB) &&
            normalized.payload.annualMaintenanceCostTHB >= 0
              ? roundTHB(normalized.payload.annualMaintenanceCostTHB)
              : 0;
          const asset: Asset = {
            id: assetId,
            version: 1,
            status: 'owned',
            startDate: { year: ctx.yearCE, subMonth: ctx.subMonth },
            endDate: null,
            ownerId: prot.id,
            assetType,
            subType,
            nameTH,
            locationId: state.world.currentLocationId,
            purchasePriceTHB: amt,
            currentMarketValueTHB: amt,
            annualMaintenanceCostTHB,
            isRentedOut: false,
            monthlyRentalIncomeTHB: 0,
            linkedLiabilityId: null,
          };
          return {
            ok: true,
            state: {
              ...state,
              finance: {
                ...state.finance,
                assets: {
                  ...state.finance.assets,
                  [assetId]: asset,
                },
              },
            },
          };
        }
        if (normalized.op === 'remove_asset') {
          const assetId = normalized.targetId!;
          const asset = state.finance.assets[assetId];
          if (!asset || asset.status === 'sold' || asset.status === 'destroyed') {
            return {
              ok: false,
              state,
              errorCode: 'ASSET_NOT_OWNED',
              messageTH: 'ไม่พบทรัพย์สินที่ถือครองอยู่สำหรับการขายหรือโอน',
            };
          }
          return {
            ok: true,
            state: {
              ...state,
              finance: {
                ...state.finance,
                assets: {
                  ...state.finance.assets,
                  [assetId]: { ...asset, status: 'sold', endDate: { year: ctx.yearCE, subMonth: ctx.subMonth } },
                },
              },
            },
          };
        }
        if (normalized.op === 'create_liability') {
          const id = normalized.targetId ?? `liab_${ctx.yearCE}_${Object.keys(state.finance.liabilities).length + 1}`;
          return {
            ok: true,
            state: {
              ...state,
              finance: {
                ...state.finance,
                liabilities: {
                  ...state.finance.liabilities,
                  [id]: {
                    id,
                    version: 1,
                    status: 'active',
                    startDate: { year: ctx.yearCE, subMonth: ctx.subMonth },
                    endDate: null,
                    ownerId: prot.id,
                    liabilityType: 'personal_loan',
                    lenderNameTH: String(normalized.payload?.lenderNameTH ?? 'เจ้าหนี้ทั่วไป'),
                    principalTHB: amt,
                    remainingBalanceTHB: amt,
                    annualInterestRate: 0.08,
                    monthlyPaymentTHB: roundTHB(amt / 24),
                    missedPaymentsCount: 0,
                  },
                },
              },
            },
          };
        }
        if (normalized.op === 'pay_liability') {
          const liabId = normalized.targetId ?? '';
          const liab = state.finance.liabilities[liabId];
          if (!liab || liab.status !== 'active') {
            return { ok: false, state, errorCode: 'LIABILITY_NOT_ACTIVE', messageTH: 'ไม่พบหนี้สินที่ยังค้างชำระ' };
          }
          const pay = Math.min(amt, liab.remainingBalanceTHB);
          if (state.finance.cashTHB < pay) {
            return { ok: false, state, errorCode: 'INSUFFICIENT_CASH', messageTH: 'เงินสดไม่พอชำระหนี้' };
          }
          const rem = roundTHB(liab.remainingBalanceTHB - pay);
          const newCash = roundTHB(state.finance.cashTHB - pay);
          return {
            ok: true,
            state: appendLedgerEntry(
              {
                ...state,
                finance: {
                  ...state.finance,
                  cashTHB: newCash,
                  liabilities: {
                    ...state.finance.liabilities,
                    [liabId]: {
                      ...liab,
                      remainingBalanceTHB: rem,
                      status: rem <= 0 ? 'paid_off' : 'active',
                    },
                  },
                },
              },
              ctx,
              'personal_cash',
              'outflow',
              'debt_payment',
              pay,
              newCash,
              `ชำระหนี้ ${liab.lenderNameTH}`,
            ),
          };
        }
        return { ok: true, state };
      }

      case 'relationship': {
        const targetPersonId = normalized.targetId!;
        const targetPerson = state.people[targetPersonId];
        if (!targetPerson || !targetPerson.isAlive) {
          return {
            ok: false,
            state,
            errorCode: 'TARGET_NPC_DECEASED_OR_MISSING',
            messageTH: 'บุคคลเป้าหมายไม่มีอยู่หรือเสียชีวิตแล้ว',
          };
        }
        const entry = Object.entries(state.relationships).find(
          ([, r]) =>
            (r.personAId === prot.id && r.personBId === targetPersonId) ||
            (r.personBId === prot.id && r.personAId === targetPersonId),
        );
        if (!entry) {
          return { ok: false, state, errorCode: 'RELATIONSHIP_NOT_FOUND', messageTH: 'ไม่พบความสัมพันธ์กับบุคคลนี้' };
        }
        const [rid, rel] = entry;
        const amt = normalized.amount ?? 0;
        const nextRel = { ...rel };
        if (normalized.op === 'adjust_closeness') nextRel.closeness = clampStat(rel.closeness + amt);
        if (normalized.op === 'adjust_trust') nextRel.trust = clampStat(rel.trust + amt);
        if (normalized.op === 'adjust_respect') nextRel.respect = clampStat(rel.respect + amt);
        if (normalized.op === 'adjust_conflict') nextRel.conflict = clampStat(rel.conflict + amt);
        if (normalized.op === 'set_last_contact') nextRel.lastContactYearCE = ctx.yearCE;
        if (normalized.op === 'end_relationship') nextRel.status = 'estranged';
        if (normalized.op === 'block_npc') nextRel.status = 'blocked';

        return {
          ok: true,
          state: {
            ...state,
            relationships: {
              ...state.relationships,
              [rid]: nextRel,
            },
          },
        };
      }

      case 'education': {
        const amt = normalized.amount ?? 0;
        if (normalized.op === 'gain_study_xp') {
          const smartsDelta = amt > 0 ? Math.max(1, Math.round(amt / 10)) : 0;
          const prevStudyXp =
            typeof state.world.flags.studyXp === 'number' && Number.isFinite(state.world.flags.studyXp)
              ? state.world.flags.studyXp
              : 0;

          const rawProgress = state.world.flags.educationProgressByProgramId;
          let nextProgressMap: Record<string, Record<string, unknown>> | undefined;
          if (rawProgress && typeof rawProgress === 'object' && !Array.isArray(rawProgress)) {
            nextProgressMap = { ...(rawProgress as Record<string, Record<string, unknown>>) };
            const targetIds =
              normalized.targetId && nextProgressMap[normalized.targetId]
                ? [normalized.targetId]
                : state.education.enrolledProgramIds.filter((pid) => Boolean(nextProgressMap![pid]));
            for (const pid of targetIds) {
              const rec = nextProgressMap[pid]!;
              const prevCoursework = typeof rec.courseworkScore === 'number' ? rec.courseworkScore : 60;
              nextProgressMap[pid] = {
                ...rec,
                courseworkScore: clampStat(prevCoursework + amt),
              };
            }
          }

          const hasEnrollment = state.education.enrolledProgramIds.length > 0;
          const nextGpa =
            hasEnrollment && amt > 0
              ? Number(Math.min(4, (state.education.currentGPA ?? 2.5) + (amt / 50) * 0.25).toFixed(2))
              : state.education.currentGPA;

          return {
            ok: true,
            state: {
              ...state,
              people: {
                ...state.people,
                [prot.id]: {
                  ...prot,
                  stats: {
                    ...prot.stats,
                    smarts: clampStat(prot.stats.smarts + smartsDelta),
                  },
                },
              },
              education: {
                ...state.education,
                currentGPA: nextGpa,
              },
              world: {
                ...state.world,
                flags: {
                  ...state.world.flags,
                  studyXp: prevStudyXp + amt,
                  ...(nextProgressMap ? { educationProgressByProgramId: nextProgressMap } : {}),
                },
              },
            },
          };
        }
        if (normalized.op === 'adjust_gpa') {
          const cur = state.education.currentGPA ?? 2.5;
          const nextGpa = Number(Math.max(0, Math.min(4, cur + amt)).toFixed(2));
          return { ok: true, state: { ...state, education: { ...state.education, currentGPA: nextGpa } } };
        }
        if (normalized.op === 'grant_scholarship') {
          const newCash = roundTHB(state.finance.cashTHB + amt);
          return {
            ok: true,
            state: appendLedgerEntry(
              { ...state, finance: { ...state.finance, cashTHB: newCash } },
              ctx,
              'personal_cash',
              'inflow',
              'scholarship',
              amt,
              newCash,
              'ได้รับทุนการศึกษา',
            ),
          };
        }
        if (normalized.op === 'drop_program') {
          const progId = normalized.targetId!;
          return {
            ok: true,
            state: {
              ...state,
              education: {
                ...state.education,
                enrolledProgramIds: state.education.enrolledProgramIds.filter((id) => id !== progId),
              },
            },
          };
        }
        return { ok: true, state };
      }

      case 'career': {
        const activeContractId = prot.primaryContractId;
        if (!activeContractId || !state.career.contracts[activeContractId]) {
          // If no contract, career performance ops safely no-op or fail if resigning
          if (normalized.op === 'resign' || normalized.op === 'terminate') {
            return { ok: false, state, errorCode: 'NO_ACTIVE_CONTRACT', messageTH: 'ไม่มีสัญญาจ้างงานที่กำลังทำงานอยู่' };
          }
          return { ok: true, state };
        }
        const contract = state.career.contracts[activeContractId]!;
        const amt = normalized.amount ?? 0;
        const updatedContract = { ...contract };
        let updatedProt = prot;

        if (normalized.op === 'adjust_performance') {
          updatedContract.currentPerformance = clampStat(contract.currentPerformance + amt);
        } else if (normalized.op === 'negotiate_pay') {
          updatedContract.payRateTHB = roundTHB(contract.payRateTHB * (1 + amt));
        } else if (normalized.op === 'promote') {
          const currentRank = contract.rankId ? getRankById(contract.rankId) : undefined;
          const nextRankId =
            normalized.targetId && currentRank?.nextRankIds.includes(normalized.targetId)
              ? normalized.targetId
              : currentRank?.nextRankIds[0];
          const nextRank = nextRankId ? getRankById(nextRankId) : undefined;
          if (currentRank && nextRank) {
            const scaledPay = (contract.payRateTHB / currentRank.salaryMultiplier) * nextRank.salaryMultiplier;
            updatedContract.rankId = nextRank.id;
            updatedContract.payRateTHB = roundTHB(
              Math.min(
                nextRank.monthlySalaryCeilingTHB || contract.payRateTHB * 1.35,
                Math.max(contract.payRateTHB * 1.1, scaledPay),
              ),
            );
          } else {
            if (normalized.targetId && normalized.targetId.trim().length > 0) {
              updatedContract.rankId = normalized.targetId.trim();
            }
            updatedContract.payRateTHB = roundTHB(contract.payRateTHB * 1.15);
          }
          updatedContract.currentPerformance = clampStat(contract.currentPerformance + 5);
        } else if (normalized.op === 'resign' || normalized.op === 'terminate') {
          updatedContract.status = normalized.op === 'resign' ? 'resigned' : 'terminated';
          updatedContract.endDate = { year: ctx.yearCE, subMonth: ctx.subMonth };
          updatedProt = { ...prot, primaryContractId: null, employmentStatus: 'job_seeking' };
        }

        return {
          ok: true,
          state: {
            ...state,
            people: { ...state.people, [prot.id]: updatedProt },
            career: {
              ...state.career,
              contracts: {
                ...state.career.contracts,
                [activeContractId]: updatedContract,
              },
            },
          },
        };
      }

      case 'health': {
        if (normalized.op === 'adjust_mental_health') {
          return {
            ok: true,
            state: {
              ...state,
              health: {
                ...state.health,
                mentalHealthScore: clampStat(state.health.mentalHealthScore + (normalized.amount ?? 0)),
              },
            },
          };
        }
        if (normalized.op === 'open_risk_flag' || normalized.op === 'diagnose_condition') {
          const cid = normalized.targetId!;
          const existing = state.health.conditions[cid];
          const cond = existing
            ? normalized.op === 'diagnose_condition'
              ? {
                  ...existing,
                  status: existing.status === 'cured' ? ('cured' as const) : ('diagnosed' as const),
                  isDiagnosedByDoctor: true,
                  severity: normalized.amount !== undefined ? clampStat(normalized.amount) : existing.severity,
                }
              : existing
            : {
                id: cid,
                version: 1,
                status: normalized.op === 'diagnose_condition' ? ('diagnosed' as const) : ('latent_undiagnosed' as const),
                startDate: { year: ctx.yearCE, subMonth: ctx.subMonth },
                endDate: null,
                ownerId: prot.id,
                conditionCode: cid,
                nameTH: String(normalized.payload?.nameTH ?? 'ภาวะสุขภาพจากเหตุการณ์'),
                category: 'chronic_physical' as const,
                severity: clampStat(normalized.amount ?? 25),
                isDiagnosedByDoctor: normalized.op === 'diagnose_condition',
                annualMortalityHazardDelta: 0.005,
                annualHealthDrain: 2,
              };
          return {
            ok: true,
            state: {
              ...state,
              health: {
                ...state.health,
                conditions: { ...state.health.conditions, [cid]: cond },
              },
            },
          };
        }
        if (normalized.op === 'recover_condition') {
          const cid = normalized.targetId!;
          const existing = state.health.conditions[cid];
          if (!existing) return { ok: true, state };
          return {
            ok: true,
            state: {
              ...state,
              health: {
                ...state.health,
                conditions: {
                  ...state.health.conditions,
                  [cid]: { ...existing, status: 'cured', endDate: { year: ctx.yearCE, subMonth: ctx.subMonth } },
                },
              },
            },
          };
        }
        return { ok: true, state };
      }

      case 'law': {
        if (normalized.op === 'file_case') {
          const validCategories: readonly LegalCase['caseCategory'][] = [
            'criminal',
            'civil_family',
            'civil_labor',
            'civil_contract',
            'civil_tort',
            'civil_property',
            'civil_defamation',
          ];
          const rawCat = normalized.payload?.caseCategory;
          const caseCategory: LegalCase['caseCategory'] =
            typeof rawCat === 'string' && validCategories.includes(rawCat as LegalCase['caseCategory'])
              ? (rawCat as LegalCase['caseCategory'])
              : 'civil_contract';
          const caseId =
            normalized.targetId && normalized.targetId.trim().length > 0
              ? normalized.targetId.trim()
              : `case_${ctx.yearCE}_${ctx.subMonth}_${Object.keys(state.law.cases).length + 1}`;
          const titleTH =
            typeof normalized.payload?.titleTH === 'string' && normalized.payload.titleTH.trim().length > 0
              ? normalized.payload.titleTH.trim()
              : 'คดีความจากเหตุการณ์';
          const sentenceMonths =
            typeof normalized.payload?.sentenceMonths === 'number' &&
            Number.isFinite(normalized.payload.sentenceMonths) &&
            normalized.payload.sentenceMonths >= 0
              ? Math.floor(normalized.payload.sentenceMonths)
              : 0;
          const newCase: LegalCase = {
            id: caseId,
            version: 1,
            status: 'charged_or_filed',
            startDate: { year: ctx.yearCE, subMonth: ctx.subMonth },
            endDate: null,
            ownerId: prot.id,
            caseCategory,
            titleTH,
            fineOrDamagesTHB: roundTHB(normalized.amount ?? 0),
            sentenceMonths,
            monthsServed: 0,
          };
          return {
            ok: true,
            state: {
              ...state,
              law: {
                ...state.law,
                cases: {
                  ...state.law.cases,
                  [caseId]: newCase,
                },
              },
            },
          };
        }
        if (normalized.op === 'impose_fine') {
          const fine = roundTHB(normalized.amount ?? 0);
          const paid = Math.min(fine, state.finance.cashTHB);
          const newCash = roundTHB(state.finance.cashTHB - paid);
          return {
            ok: true,
            state: appendLedgerEntry(
              { ...state, finance: { ...state.finance, cashTHB: newCash } },
              ctx,
              'personal_cash',
              'outflow',
              'legal_fine',
              paid,
              newCash,
              'ชำระค่าปรับตามกฎหมายจำลอง',
            ),
          };
        }
        if (normalized.op === 'record_offense') {
          const code = normalized.targetId!;
          return {
            ok: true,
            state: {
              ...state,
              law: {
                ...state.law,
                criminalRecordCodes: state.law.criminalRecordCodes.includes(code)
                  ? state.law.criminalRecordCodes
                  : [...state.law.criminalRecordCodes, code],
              },
            },
          };
        }
        if (normalized.op === 'set_probation') {
          return {
            ok: true,
            state: {
              ...state,
              law: { ...state.law, paroleActive: (normalized.amount ?? 1) > 0 },
            },
          };
        }
        return { ok: true, state };
      }

      case 'world_flag': {
        if (normalized.op === 'set_flag') {
          return {
            ok: true,
            state: {
              ...state,
              world: {
                ...state.world,
                flags: {
                  ...state.world.flags,
                  [normalized.targetId!]: normalized.payload?.value ?? normalized.amount ?? true,
                },
              },
            },
          };
        }
        if (normalized.op === 'increment_cumulative') {
          const key = normalized.targetId!;
          const raw = state.world.flags.cumulativeCounters;
          const prevMap =
            raw && typeof raw === 'object' && !Array.isArray(raw) ? { ...(raw as Record<string, number>) } : {};
          prevMap[key] = (prevMap[key] ?? 0) + (normalized.amount ?? 1);
          return {
            ok: true,
            state: {
              ...state,
              world: {
                ...state.world,
                flags: {
                  ...state.world.flags,
                  cumulativeCounters: prevMap,
                },
              },
            },
          };
        }
        if (normalized.op === 'append_memory') {
          const summaryTH = String(normalized.payload?.summaryTH ?? 'ความทรงจำใหม่');
          const memId = `mem_${ctx.yearCE}_${state.events.memories.length + 1}`;
          return {
            ok: true,
            state: {
              ...state,
              events: {
                ...state.events,
                memories: [
                  ...state.events.memories,
                  {
                    id: memId,
                    version: 1,
                    status: 'active',
                    startDate: { year: ctx.yearCE, subMonth: ctx.subMonth },
                    endDate: null,
                    ownerId: prot.id,
                    yearCE: ctx.yearCE,
                    horizon: normalized.payload?.horizon === 'long_term' ? 'long_term' : 'short_term',
                    category: String(normalized.payload?.category ?? 'life'),
                    summaryTH,
                    emotionalImpact: normalized.amount ?? 0,
                    involvedPersonIds: Array.isArray(normalized.payload?.involvedPersonIds)
                      ? (normalized.payload!.involvedPersonIds as string[])
                      : [],
                    isPrivateToOwner: Boolean(normalized.payload?.isPrivateToOwner),
                  },
                ],
              },
            },
          };
        }
        if (normalized.op === 'append_log') {
          const textTH = String(normalized.payload?.textTH ?? 'บันทึกชีวิตประจำวัน');
          return {
            ok: true,
            state: {
              ...state,
              dynasty: {
                ...state.dynasty,
                lifeLog: [
                  ...state.dynasty.lifeLog,
                  {
                    id: `log_eff_${ctx.yearCE}_${state.dynasty.lifeLog.length + 1}`,
                    yearCE: ctx.yearCE,
                    subMonth: ctx.subMonth,
                    age: prot.age,
                    category: String(normalized.payload?.category ?? 'ambient'),
                    textTH,
                  },
                ],
              },
            },
          };
        }
        return { ok: true, state };
      }
    }
  }
}

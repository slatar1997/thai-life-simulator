import {
  Estate,
  GameState,
  roundTHB,
  WillRecord,
} from '../../domain/index.ts';
import { INSURANCE_BY_TYPE } from '../../data/assets/index.ts';
import { ensureMinorGuardianship } from '../family/index.ts';
import { getActiveInsurancePolicies, postLedgerTransaction } from '../finance/index.ts';

export function createOrUpdateWill(
  state: GameState,
  beneficiaryShares: Record<string, number>,
  charityShare = 0,
): { ok: boolean; state: GameState; will?: WillRecord; messageTH: string } {
  const protagonist = state.people[state.protagonistId];
  if (!protagonist || !protagonist.isAlive) {
    return { ok: false, state, messageTH: 'ตัวละครหลักเสียชีวิตแล้ว' };
  }
  if (protagonist.age < 18) {
    return { ok: false, state, messageTH: 'ต้องมีอายุ 18 ปีขึ้นไปจึงจะทำพินัยกรรมได้' };
  }

  let total = charityShare;
  for (const [pid, share] of Object.entries(beneficiaryShares)) {
    if (share < 0 || share > 1) {
      return { ok: false, state, messageTH: 'สัดส่วนมรดกต้องอยู่ระหว่าง 0 ถึง 1' };
    }
    const person = state.people[pid];
    if (!person || !person.isAlive) {
      return { ok: false, state, messageTH: `ผู้รับพินัยกรรม ${pid} ไม่มีชีวิตอยู่` };
    }
    total += share;
  }

  if (Math.abs(total - 1) > 0.001) {
    return { ok: false, state, messageTH: 'ผลรวมสัดส่วนพินัยกรรมทั้งหมดต้องเท่ากับ 100% (1.0)' };
  }

  const willId = `will_${protagonist.id}_${state.meta.calendarYearCE}`;
  const will: WillRecord = {
    id: willId,
    writtenYearCE: state.meta.calendarYearCE,
    beneficiaryShares: { ...beneficiaryShares },
    charityShare,
  };

  return {
    ok: true,
    will,
    state: {
      ...state,
      dynasty: {
        ...state.dynasty,
        wills: {
          ...state.dynasty.wills,
          [protagonist.id]: will,
        },
      },
    },
    messageTH: 'บันทึกพินัยกรรมเรียบร้อยแล้ว',
  };
}

export function freezeDeceasedProtagonistState(
  state: GameState,
  yearCE: number,
  subMonth: number,
): GameState {
  const protagonist = state.people[state.protagonistId];
  if (!protagonist) return state;

  // 1. Terminate active and probation employment contracts
  const nextContracts = { ...state.career.contracts };
  for (const contract of Object.values(nextContracts)) {
    if (contract.status === 'active' || contract.status === 'probation') {
      nextContracts[contract.id] = {
        ...contract,
        status: 'terminated',
        endDate: { year: yearCE, subMonth },
      };
    }
  }

  // 2. Cancel queued/pending non-death EventInstances & active EventChains
  const nextInstances = { ...state.events.instances };
  for (const inst of Object.values(nextInstances)) {
    if (
      inst.status === 'queued' ||
      inst.status === 'displayed' ||
      inst.status === 'awaiting_choice'
    ) {
      nextInstances[inst.id] = {
        ...inst,
        status: 'cancelled',
      };
    }
  }
  const nextChains = { ...state.events.chains };
  for (const chain of Object.values(nextChains)) {
    if (chain.status === 'active') {
      nextChains[chain.id] = {
        ...chain,
        status: 'invalidated',
      };
    }
  }

  // 3. Mark relationships involving deceased as deceased_historical
  const nextRels = { ...state.relationships };
  for (const rel of Object.values(nextRels)) {
    if (
      (rel.personAId === protagonist.id || rel.personBId === protagonist.id) &&
      rel.status !== 'deceased_historical'
    ) {
      nextRels[rel.id] = {
        ...rel,
        status: 'deceased_historical',
        endDate: { year: yearCE, subMonth },
      };
    }
  }

  // 4. Freeze owned businesses into probate (status = 'suspended' so no further profit payouts occur)
  const nextBusinesses = { ...state.ventures.businesses };
  for (const biz of Object.values(nextBusinesses)) {
    if (biz.ownerId === protagonist.id && biz.status === 'active') {
      nextBusinesses[biz.id] = {
        ...biz,
        status: 'suspended',
        endDate: { year: yearCE, subMonth },
      };
    }
  }

  return {
    ...state,
    meta: {
      ...state.meta,
      remainingTimePoints: 0,
    },
    career: {
      ...state.career,
      contracts: nextContracts,
    },
    ventures: {
      ...state.ventures,
      businesses: nextBusinesses,
    },
    relationships: nextRels,
    events: {
      ...state.events,
      instances: nextInstances,
      chains: nextChains,
    },
  };
}

function computeStatutoryIntestateShares(
  state: GameState,
  deceasedId: string,
): Record<string, number> {
  const deceased = state.people[deceasedId];
  if (!deceased) return {};

  const livingSpouse =
    deceased.spouseId && state.people[deceased.spouseId]?.isAlive
      ? state.people[deceased.spouseId]!
      : null;

  const livingChildren = deceased.childIds
    .map((id) => state.people[id])
    .filter((p): p is NonNullable<typeof p> => Boolean(p && p.isAlive));

  const livingParents = [...deceased.biologicalParentIds, ...deceased.adoptiveParentIds]
    .map((id) => state.people[id])
    .filter((p): p is NonNullable<typeof p> => Boolean(p && p.isAlive));

  const shares: Record<string, number> = {};

  // Class 1: Spouse + Children share equally (Thai Civil & Commercial Code inspired)
  if (livingChildren.length > 0) {
    const count = livingChildren.length + (livingSpouse ? 1 : 0);
    const each = 1 / count;
    if (livingSpouse) shares[livingSpouse.id] = each;
    for (const c of livingChildren) shares[c.id] = each;
    return shares;
  }

  // Class 2: No children -> Spouse 50%, Parents 50% (or 100% if only one side survives)
  if (livingSpouse && livingParents.length > 0) {
    shares[livingSpouse.id] = 0.5;
    const eachParent = 0.5 / livingParents.length;
    for (const p of livingParents) shares[p.id] = eachParent;
    return shares;
  }
  if (livingSpouse) {
    shares[livingSpouse.id] = 1.0;
    return shares;
  }
  if (livingParents.length > 0) {
    const eachParent = 1.0 / livingParents.length;
    for (const p of livingParents) shares[p.id] = eachParent;
    return shares;
  }

  // Class 3: Surviving family members (siblings / grandparents / extended relatives)
  const otherRelatives = Object.values(state.relationships)
    .filter(
      (r) =>
        r.relationCategory === 'family' &&
        (r.personAId === deceasedId || r.personBId === deceasedId),
    )
    .map((r) => {
      const otherId = r.personAId === deceasedId ? r.personBId : r.personAId;
      return state.people[otherId];
    })
    .filter((p): p is NonNullable<typeof p> => Boolean(p && p.isAlive));

  if (otherRelatives.length > 0) {
    const each = 1.0 / otherRelatives.length;
    for (const relPerson of otherRelatives) {
      shares[relPerson.id] = each;
    }
  }

  return shares;
}

export function settleDeceasedEstate(
  state: GameState,
  yearCE: number,
  subMonth: number,
): GameState {
  const deceased = state.people[state.protagonistId];
  if (!deceased || deceased.isAlive) return state;

  // Idempotency: if estate already settled for this deceased person, return as-is
  const existingEstate = Object.values(state.dynasty.estates).find(
    (e) => e.deceasedPersonId === deceased.id && e.status === 'settled',
  );
  if (existingEstate) return state;

  let nextState = freezeDeceasedProtagonistState(state, yearCE, subMonth);

  // 1. Gross Estate Valuation
  const nextAssets = { ...nextState.finance.assets };
  const ownedPhysicalAssets: (typeof nextAssets)[string][] = [];
  let assetValueTHB = 0;
  for (const asset of Object.values(nextAssets)) {
    if (
      asset.ownerId === deceased.id &&
      (asset.status === 'owned' || asset.status === 'mortgaged' || asset.status === 'listed_for_sale')
    ) {
      assetValueTHB += asset.currentMarketValueTHB;
      ownedPhysicalAssets.push(asset);
    }
  }

  let businessValueTHB = 0;
  for (const biz of Object.values(nextState.ventures.businesses)) {
    if (biz.ownerId === deceased.id && biz.status !== 'sold' && biz.status !== 'closed') {
      businessValueTHB += biz.valuationTHB;
    }
  }

  let lifeInsurancePayoutTHB = 0;
  if (getActiveInsurancePolicies(nextState).includes('life_insurance')) {
    lifeInsurancePayoutTHB = INSURANCE_BY_TYPE.get('life_insurance')?.maxAnnualPayoutTHB ?? 0;
  }

  const liquidEstateTHB = roundTHB(
    nextState.finance.cashTHB +
      nextState.finance.bankBalanceTHB +
      businessValueTHB +
      lifeInsurancePayoutTHB,
  );

  const grossAssetsTHB = roundTHB(liquidEstateTHB + assetValueTHB);

  // 2. Mandatory Debt Settlement BEFORE Distribution (Insolvent estate protection!)
  let totalLiabilitiesTHB = 0;
  const nextLiabilities = { ...nextState.finance.liabilities };
  for (const liab of Object.values(nextLiabilities)) {
    if (liab.status === 'active' || liab.status === 'restructured' || liab.status === 'defaulted') {
      totalLiabilitiesTHB += liab.remainingBalanceTHB;
      nextLiabilities[liab.id] = {
        ...liab,
        status: 'paid_off',
        remainingBalanceTHB: 0,
        endDate: { year: yearCE, subMonth },
      };
    }
  }
  totalLiabilitiesTHB = roundTHB(totalLiabilitiesTHB);

  const settledDebtsTHB = roundTHB(Math.min(grossAssetsTHB, totalLiabilitiesTHB));
  const netDistributableTHB = roundTHB(Math.max(0, grossAssetsTHB - settledDebtsTHB));

  // Liquidate physical assets only if already listed_for_sale or required to satisfy debt shortfalls.
  // Assets remaining intact ('owned') are transferred in-kind in takeoverAsLivingHeir, so their value
  // is NOT also paid out as duplicate cash.
  let liquidatedAssetProceedsTHB = 0;
  let remainingDebtShortfallTHB = roundTHB(Math.max(0, settledDebtsTHB - liquidEstateTHB));

  for (const asset of ownedPhysicalAssets) {
    if (asset.status === 'listed_for_sale') {
      liquidatedAssetProceedsTHB = roundTHB(liquidatedAssetProceedsTHB + asset.currentMarketValueTHB);
      remainingDebtShortfallTHB = roundTHB(Math.max(0, remainingDebtShortfallTHB - asset.currentMarketValueTHB));
      nextAssets[asset.id] = {
        ...asset,
        status: 'sold',
        endDate: { year: yearCE, subMonth },
      };
    }
  }

  const remainingPhysical = ownedPhysicalAssets
    .filter((a) => nextAssets[a.id]?.status !== 'sold')
    .sort((a, b) => a.currentMarketValueTHB - b.currentMarketValueTHB);

  for (const asset of remainingPhysical) {
    if (remainingDebtShortfallTHB > 0) {
      liquidatedAssetProceedsTHB = roundTHB(liquidatedAssetProceedsTHB + asset.currentMarketValueTHB);
      remainingDebtShortfallTHB = roundTHB(Math.max(0, remainingDebtShortfallTHB - asset.currentMarketValueTHB));
      nextAssets[asset.id] = {
        ...asset,
        status: 'sold',
        endDate: { year: yearCE, subMonth },
      };
    } else if (asset.status === 'mortgaged') {
      nextAssets[asset.id] = {
        ...asset,
        status: 'owned',
        linkedLiabilityId: null,
      };
    }
  }

  const cashDistributableTHB = roundTHB(
    Math.max(0, liquidEstateTHB + liquidatedAssetProceedsTHB - settledDebtsTHB),
  );

  // 3. Determine beneficiary shares (Will vs Intestate)
  const will = nextState.dynasty.wills[deceased.id] ?? null;
  let shareMap: Record<string, number> = {};

  if (will) {
    let validSum = 0;
    for (const [pid, share] of Object.entries(will.beneficiaryShares)) {
      if (nextState.people[pid]?.isAlive && share > 0) {
        shareMap[pid] = share;
        validSum += share;
      }
    }
    if (validSum > 0) {
      // Normalize surviving beneficiary shares if someone in the will predeceased
      const targetBeneficiaryTotal = Math.max(0, 1 - will.charityShare);
      for (const pid of Object.keys(shareMap)) {
        shareMap[pid] = (shareMap[pid]! / validSum) * targetBeneficiaryTotal;
      }
    } else if (will.charityShare < 1) {
      shareMap = computeStatutoryIntestateShares(nextState, deceased.id);
    }
  } else {
    shareMap = computeStatutoryIntestateShares(nextState, deceased.id);
  }

  // 4. Distribute net liquid estate cash to living heirs (idempotent per heir)
  const estateId = `estate_${deceased.id}_${yearCE}`;
  const heirDistributions: Record<string, number> = {};
  const nextPeople = { ...nextState.people };

  for (const [heirId, ratio] of Object.entries(shareMap)) {
    const amount = roundTHB(cashDistributableTHB * ratio);
    heirDistributions[heirId] = amount;

    const heir = nextPeople[heirId];
    if (heir && heir.isAlive && amount > 0) {
      const txId = `estate:${estateId}:heir:${heirId}`;
      const alreadyApplied = nextState.events.appliedTransactionIds.includes(txId);
      if (!alreadyApplied) {
        const currentNpcCash = heir.npcAutonomy?.cashTHB ?? 0;
        nextPeople[heirId] = {
          ...heir,
          npcAutonomy: {
            goals: heir.npcAutonomy?.goals ?? ['stability'],
            cashTHB: roundTHB(currentNpcCash + amount),
            annualIncomeTHB: heir.npcAutonomy?.annualIncomeTHB ?? 0,
            wealthTier: heir.npcAutonomy?.wealthTier ?? 'middle_class',
            occupationId: heir.npcAutonomy?.occupationId ?? null,
            rankId: heir.npcAutonomy?.rankId ?? null,
            knownFactMemoryIds: heir.npcAutonomy?.knownFactMemoryIds ?? [],
            lastSimulatedYear: yearCE,
          },
        };
        nextState = {
          ...nextState,
          events: {
            ...nextState.events,
            appliedTransactionIds: [...nextState.events.appliedTransactionIds, txId],
          },
        };

        // Record in ledger under club_or_public / estate settlement audit
        const led = postLedgerTransaction(nextState, {
          transactionId: txId,
          ownerId: heirId,
          yearCE,
          subMonth,
          accountScope: 'club_or_public',
          direction: 'inflow',
          category: 'inheritance',
          amountTHB: amount,
          descriptionTH: `รับมรดกสุทธิจาก ${deceased.firstNameTH} ${deceased.lastNameTH}`,
        });
        if (led.ok) nextState = led.state;
      }
    }
  }

  const estate: Estate = {
    id: estateId,
    version: 1,
    status: 'settled',
    startDate: { year: yearCE, subMonth },
    endDate: { year: yearCE, subMonth },
    ownerId: deceased.id,
    deceasedPersonId: deceased.id,
    grossAssetsTHB,
    settledDebtsTHB,
    netDistributableTHB,
    heirDistributions,
    willUsed: will,
  };

  nextState = {
    ...nextState,
    people: nextPeople,
    finance: {
      ...nextState.finance,
      assets: nextAssets,
      liabilities: nextLiabilities,
    },
    dynasty: {
      ...nextState.dynasty,
      deceasedAncestorIds: nextState.dynasty.deceasedAncestorIds.includes(deceased.id)
        ? nextState.dynasty.deceasedAncestorIds
        : [...nextState.dynasty.deceasedAncestorIds, deceased.id],
      estates: {
        ...nextState.dynasty.estates,
        [estateId]: estate,
      },
    },
  };

  // 5. Reassign guardianship for any surviving minor children
  nextState = ensureMinorGuardianship(nextState);

  return nextState;
}

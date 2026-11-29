import { describe, expect, it } from 'vitest';
import { clampStat, EventInstance, GameStateSchema } from '../../../src/domain/index.ts';
import {
  computeCharacterAge,
  computeEligibleSubMonths,
  createNewLife,
  formatCalendarYear,
  getAgeBracket,
  getLegalAgeThreshold,
  getLifeChallengeProgress,
  getRepeatDiminishingMultiplier,
  getThaiTitle,
  isStandardAchievementEligible,
  resetAnnualTimePoints,
  spendTimePoints,
  THAI_PROVINCES_77,
  DEFAULT_TH_RULESET,
  TurnProcessor,
} from '../../../src/engine/core/index.ts';

describe('Core Engine: Character Creation, Stats, Calendar & Turn Loop (F05, F06)', () => {
  it('starts a challenge in poverty and enforces its age deadline', () => {
    const state = createNewLife({ mode: 'challenge', challengeId: 'first_savings', socioTierOverride: 'wealthy' });
    expect(Object.values(state.households)[0]?.wealthTier).toBe('low_income');
    expect(getLifeChallengeProgress(state)?.canComplete).toBe(false);
    state.finance.bankBalanceTHB = 100_000;
    const person = state.people[state.protagonistId]!;
    person.age = 30;
    expect(getLifeChallengeProgress(state)?.canComplete).toBe(true);
    person.age = 31;
    expect(getLifeChallengeProgress(state)).toMatchObject({ expired: true, canComplete: false });
    state.meta.challengeCompleted = true;
    expect(getLifeChallengeProgress(GameStateSchema.parse(state))).toMatchObject({ completed: true, expired: false });
  });

  it('supports all 77 Thai provinces and creation modes with Sandbox isolation (F05)', () => {
    expect(THAI_PROVINCES_77).toHaveLength(77);
    const ids = new Set(THAI_PROVINCES_77.map((p) => p.id));
    expect(ids.size).toBe(77);
    expect(ids.has('TH-10')).toBe(true);
    expect(ids.has('TH-96')).toBe(true);

    const normalCustom = createNewLife({
      mode: 'normal',
      firstNameTH: 'ธนากร',
      lastNameTH: 'ใจดี',
      birthProvinceId: 'TH-50',
      genderIdentity: 'male',
      lifeSeed: 'seed-normal-custom',
    });
    expect(GameStateSchema.safeParse(normalCustom).success).toBe(true);
    expect(normalCustom.people[normalCustom.protagonistId]?.birthLocationId).toBe('TH-50');
    expect(normalCustom.people[normalCustom.protagonistId]?.citizenshipLocationIds).toEqual(['TH']);
    expect(normalCustom.meta.fantasyEnabled).toBe(false);
    expect(isStandardAchievementEligible(normalCustom.meta)).toBe(true);

    const sandboxLife = createNewLife({
      mode: 'sandbox',
      sandboxOverrides: { stats: { smarts: 99, happiness: 100 }, startingCashTHB: 500000 },
    });
    expect(sandboxLife.meta.isSandboxTagged).toBe(true);
    expect(sandboxLife.finance.cashTHB).toBe(500000);
    expect(sandboxLife.people[sandboxLife.protagonistId]?.stats.smarts).toBe(99);
    expect(isStandardAchievementEligible(sandboxLife.meta)).toBe(false);
  });

  it('generates inclusive Thai titles, diverse family structures, and valid parent-child age gaps', () => {
    expect(getThaiTitle('male', 10)).toBe('ด.ช.');
    expect(getThaiTitle('female', 10)).toBe('ด.ญ.');
    expect(getThaiTitle('non_binary', 10)).toBe('คุณ');
    expect(getThaiTitle('male', 22)).toBe('นาย');
    expect(getThaiTitle('female', 22)).toBe('น.ส.');

    for (const familyStructureOverride of [
      'two_parent',
      'single_parent',
      'kinship_guardian',
      'adoptive',
    ] as const) {
      const state = createNewLife({ familyStructureOverride, lifeSeed: `fam-${familyStructureOverride}` });
      const prot = state.people[state.protagonistId]!;
      expect(prot.guardianIds.length).toBeGreaterThan(0);
      for (const gid of prot.guardianIds) {
        const guardian = state.people[gid]!;
        expect(guardian.age - prot.age).toBeGreaterThanOrEqual(18);
      }
    }
  });

  it('clamps stats [0,100], computes diminishing returns, and maps age brackets + CE/พ.ศ. formatting', () => {
    expect(clampStat(500)).toBe(100);
    expect(clampStat(-50)).toBe(0);
    expect(Array.from({ length: 9 }, (_, count) => getRepeatDiminishingMultiplier(count)))
      .toEqual([1, 0.85, 0.7, 0.55, 0.4, 0.3, 0.2, 0.1, 0]);

    expect(getAgeBracket(0)).toBe('infant');
    expect(getAgeBracket(2)).toBe('infant');
    expect(getAgeBracket(3)).toBe('child');
    expect(getAgeBracket(11)).toBe('child');
    expect(getAgeBracket(12)).toBe('teen');
    expect(getAgeBracket(17)).toBe('teen');
    expect(getAgeBracket(18)).toBe('adult');
    expect(getAgeBracket(59)).toBe('adult');
    expect(getAgeBracket(60)).toBe('senior');
    expect(getAgeBracket(122)).toBe('senior');

    expect(formatCalendarYear(2000, 'BE')).toBe('พ.ศ. 2543');
    expect(formatCalendarYear(2000, 'CE')).toBe('ค.ศ. 2000');
    expect(computeCharacterAge(2025, 2000)).toBe(25);
    expect(getLegalAgeThreshold(DEFAULT_TH_RULESET, 'full_time_work')).toBe(18);
    expect(getLegalAgeThreshold(DEFAULT_TH_RULESET, 'lottery')).toBe(20);
  });

  it('prorates 12 sub-months accurately across 3 mid-year job switches and mid-year death (Sec 54, 132)', () => {
    const jobA = computeEligibleSubMonths({ startYearCE: 2025, startMonth: 1, endYearCE: 2025, endMonth: 4 }, 2025);
    const jobB = computeEligibleSubMonths({ startYearCE: 2025, startMonth: 5, endYearCE: 2025, endMonth: 9 }, 2025);
    const jobC = computeEligibleSubMonths({ startYearCE: 2025, startMonth: 10, endYearCE: 2025, endMonth: 12 }, 2025);
    expect(jobA.eligibleMonths.length + jobB.eligibleMonths.length + jobC.eligibleMonths.length).toBe(12);
    expect(jobA.proRataFraction + jobB.proRataFraction + jobC.proRataFraction).toBeCloseTo(1.0, 6);

    // Mid-year death in month 7 cuts off months 8..12
    const cutoff = computeEligibleSubMonths({ startYearCE: 2025, startMonth: 1 }, 2025, 7);
    expect(cutoff.eligibleMonths).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('manages 12 voluntary timePoints (0 cost on view, reset on annual turn)', () => {
    let state = createNewLife({ lifeSeed: 'tp-seed' });
    expect(state.meta.remainingTimePoints).toBe(12);

    const viewCheck = spendTimePoints(state, 0);
    expect(viewCheck.ok).toBe(true);
    expect(viewCheck.state.meta.remainingTimePoints).toBe(12);

    const spend3 = spendTimePoints(state, 3);
    expect(spend3.ok).toBe(true);
    expect(spend3.state.meta.remainingTimePoints).toBe(9);

    const spendTooMuch = spendTimePoints(spend3.state, 10);
    expect(spendTooMuch.ok).toBe(false);
    expect(spendTooMuch.errorCode).toBe('INSUFFICIENT_TIME_POINTS');

    state = resetAnnualTimePoints(spend3.state);
    expect(state.meta.remainingTimePoints).toBe(12);
  });

  it('runs 6-step TurnProcessor with TurnLock, event pause, idempotent choice, and queue re-validation', () => {
    const processor = new TurnProcessor();
    const initial = createNewLife({ birthYearCE: 2000, lifeSeed: 'turn-seed' });

    const makeEvent = (id: string, titleTH: string): EventInstance => ({
      id,
      version: 1,
      status: 'queued',
      startDate: { year: 2001, subMonth: 1 },
      endDate: null,
      ownerId: initial.protagonistId,
      templateId: `tpl_${id}`,
      source: 'approved_catalog',
      yearCE: 2001,
      subMonth: 1,
      titleTH,
      narrativeTH: 'เหตุการณ์ทดสอบ',
      rarity: 'common',
      choices: [
        {
          id: 'c1',
          labelTH: 'เลือกข้อ 1',
          isDisabled: false,
          timePointsCost: 0,
          outcomes: [
            {
              id: 'o1',
              tier: 'success',
              weight: 1,
              narrativeTH: 'ได้รับเงินและพลังใจ',
              effects: [
                { domain: 'finance', op: 'grant_cash', amount: 1000 },
                { domain: 'stat', op: 'delta', targetId: 'happiness', amount: 5 },
              ],
            },
          ],
        },
      ],
      rngRecordIds: [],
    });

    const turnRes = processor.startAnnualTurn(initial, {
      buildAnnualEvents: () => [makeEvent('ev_1', 'เหตุการณ์ที่ 1'), makeEvent('ev_2', 'เหตุการณ์ที่ 2')],
    });
    expect(turnRes.ok).toBe(true);
    expect(turnRes.status).toBe('awaiting_event_choice');
    expect(turnRes.activeEvent?.id).toBe('ev_1');
    expect(turnRes.state.meta.turnLock).not.toBeNull();

    // Double-click +1 ปี rejected while locked
    const doubleTurn = processor.startAnnualTurn(turnRes.state);
    expect(doubleTurn.ok).toBe(false);
    expect(doubleTurn.errorCode).toBe('TURN_LOCKED');

    // Resolve ev_1 and invalidate ev_2 in queue
    const afterChoice1 = processor.resolveEventChoice(turnRes.state, 'ev_1', 'c1', {
      revalidateQueuedEvent: (_s, ev) => ev.id !== 'ev_2',
    });
    expect(afterChoice1.ok).toBe(true);
    expect(afterChoice1.status).toBe('completed');
    expect(afterChoice1.state.finance.cashTHB).toBe(1000);
    expect(afterChoice1.state.events.instances['ev_2']?.status).toBe('cancelled');
    expect(afterChoice1.state.events.instances['ev_2']?.cancelReason).toBe(
      'context_invalidated_after_prior_choice',
    );
    expect(afterChoice1.state.meta.turnLock).toBeNull();

    // Duplicate click on same choiceId is idempotent (cash remains 1000, not 2000)
    const dupChoice = processor.resolveEventChoice(afterChoice1.state, 'ev_1', 'c1');
    expect(dupChoice.ok).toBe(true);
    expect(dupChoice.state.finance.cashTHB).toBe(1000);
  });
});

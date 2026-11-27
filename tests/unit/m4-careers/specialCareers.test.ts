import { describe, expect, it } from 'vitest';
import {
  applyFameDecayYearEnd,
  createAndReleaseMusicProject,
  createFreelanceQuote,
  deliverFreelanceProject,
  executeClubManagerTransfer,
  playPersistedSportsMatch,
  produceFilmOrActingProject,
  publishCreatorContent,
  resolveIllegalStreetRacingPenalty,
  runClosedCircuitRace,
  runPoliticalElection,
  runSpaceOrScienceMission,
  settleMusicAndFilmRoyalties,
  spendPublicOfficeBudget,
  trainAthlete,
} from '../../../src/engine/specialCareers/index.ts';
import { createAdultTestState } from './testHelpers.ts';

describe('M4 F22 Special Careers (Sec 106–112)', () => {
  it('handles Sec 106 music royalties without double-pay on same year', () => {
    const s0 = createAdultTestState({ skills: { music: 75 } });
    const rel = createAndReleaseMusicProject({
      state: s0,
      projectType: 'music_album',
      titleTH: 'อัลบั้มแรก',
      genre: 'pop',
      budgetTHB: 10000,
    });
    expect(rel.ok).toBe(true);

    const paid1 = settleMusicAndFilmRoyalties(rel.state);
    const balAfter1 = paid1.finance.bankBalanceTHB;
    expect(balAfter1).toBeGreaterThan(rel.state.finance.bankBalanceTHB);

    // Calling settle again in the same year must NOT double-pay
    const paid2 = settleMusicAndFilmRoyalties(paid1);
    expect(paid2.finance.bankBalanceTHB).toBe(balAfter1);

    // Negative budget rejected
    expect(
      createAndReleaseMusicProject({
        state: s0,
        projectType: 'music_single',
        titleTH: 'ติดลบ',
        genre: 'pop',
        budgetTHB: -100,
      }).ok,
    ).toBe(false);

    // Collaborator revenueSplitByPersonId sums to <= 1.0 even when protagonistShare = 0
    const collab = createAndReleaseMusicProject({
      state: s0,
      projectType: 'music_single',
      titleTH: 'เพลงร่วม',
      genre: 'pop',
      budgetTHB: 1000,
      collaboratorPersonIds: ['NPC-BAND-1'],
      protagonistShare: 0,
    });
    expect(collab.ok).toBe(true);
    const totalSplit = Object.values(collab.project!.revenueSplitByPersonId).reduce((a, b) => a + b, 0);
    expect(totalSplit).toBeCloseTo(1.0, 5);
  });

  it('handles Sec 107 film budget shortfall, minor safety, critic/audience split, and inheritable royalties', () => {
    const s0 = createAdultTestState({ age: 25, skills: { acting_performance: 70 } });
    const shortFilm = produceFilmOrActingProject({
      state: s0,
      projectType: 'film_directing',
      titleTH: 'หนังทุนไม่พอ',
      genre: 'drama',
      plannedBudgetTHB: 1_000_000,
      fundedBudgetTHB: 200_000,
    });
    expect(shortFilm.ok).toBe(false);
    expect(shortFilm.project?.status).toBe('cancelled');

    const okFilm = produceFilmOrActingProject({
      state: s0,
      projectType: 'film_directing',
      titleTH: 'หนังคุณภาพ',
      genre: 'drama',
      plannedBudgetTHB: 1_000_000,
      fundedBudgetTHB: 1_000_000,
    });
    expect(okFilm.ok).toBe(true);
    expect(okFilm.project?.persistsPosthumously).toBe(true);
    expect(okFilm.project?.inheritableRoyaltyRight).toBe(true);
    expect(okFilm.project?.criticalReceptionScore).not.toBeNull();
    expect(okFilm.project?.audienceReceptionScore).not.toBeNull();

    const minor = createAdultTestState({ age: 16 });
    const blocked = produceFilmOrActingProject({
      state: minor,
      projectType: 'modeling_campaign',
      titleTH: 'Glamour Shoot',
      genre: 'glamour',
      plannedBudgetTHB: 10000,
      fundedBudgetTHB: 10000,
    });
    expect(blocked.ok).toBe(false);
  });

  it('enforces Sec 108-109 persisted match results, club-ledger split, and closed-circuit vs street racing', () => {
    const s0 = createAdultTestState({
      skills: { sports: 75, driving: 75 },
      licenseCodes: ['LIC_RACE_CIRCUIT'],
    });
    const trained = trainAthlete(s0, 'balanced');
    expect(trained.ok).toBe(true);

    const match1 = playPersistedSportsMatch({
      state: trained.state,
      matchId: 'MATCH-FINAL-1',
      sportCode: 'C23-01',
      opponentStrength: 55,
      prizeOnWinTHB: 50000,
    });
    expect(match1.ok).toBe(true);
    // Re-querying same matchId returns persisted result without re-roll
    const matchReplay = playPersistedSportsMatch({
      state: match1.state,
      matchId: 'MATCH-FINAL-1',
      sportCode: 'C23-01',
      opponentStrength: 99,
      prizeOnWinTHB: 50000,
    });
    expect(matchReplay.result).toEqual(match1.result);

    // Club-ledger split: spending club funds NEVER touches personal cashTHB or bankBalanceTHB
    const clubState = {
      ...match1.state,
      career: {
        ...match1.state.career,
        employers: {
          'CLUB-1': {
            id: 'CLUB-1',
            version: 1,
            status: 'active' as const,
            startDate: { year: 2025, subMonth: 1 },
            endDate: null,
            ownerId: null,
            nameTH: 'สโมสรกรุงเทพจำลอง',
            orgType: 'pro_sports_club' as const,
            size: 'large' as const,
            primaryGroupId: 'C23' as const,
            locationId: 'TH-10',
            supportsRemote: false,
            culture: 'demanding' as const,
            employerPayMultiplier: 1.2,
            annualWageBudgetTHB: 50_000_000,
            maxHeadcount: 40,
            filledHeadcount: 25,
            benefitsPackage: {
              healthcareTier: 'private_hospital' as const,
              annualLeaveDays: 14,
              targetBonusMonths: 2,
              socialSecurity: true,
              pensionType: 'provident_fund' as const,
            },
            stabilityScore: 85,
            financialHealth: 'healthy' as const,
            dedicatedLedgerBalanceTHB: 2_000_000,
          },
        },
      },
    };
    const transfer = executeClubManagerTransfer({
      state: clubState,
      employerId: 'CLUB-1',
      transferFeeTHB: 500_000,
      playerNameTH: 'สมชาย กองหน้า',
    });
    expect(transfer.ok).toBe(true);
    expect(transfer.state.career.employers['CLUB-1']?.dedicatedLedgerBalanceTHB).toBe(1_500_000);
    expect(transfer.state.finance.cashTHB).toBe(clubState.finance.cashTHB);
    expect(transfer.state.finance.bankBalanceTHB).toBe(clubState.finance.bankBalanceTHB);

    // Negative transferFeeTHB must be rejected without inflating dedicatedLedgerBalanceTHB
    const negTransfer = executeClubManagerTransfer({
      state: transfer.state,
      employerId: 'CLUB-1',
      transferFeeTHB: -500_000,
      playerNameTH: 'มิจฉาชีพ',
    });
    expect(negTransfer.ok).toBe(false);
    expect(negTransfer.state.career.employers['CLUB-1']?.dedicatedLedgerBalanceTHB).toBe(1_500_000);

    const race = runClosedCircuitRace({
      state: transfer.state,
      raceId: 'RACE-BURIRAM-1',
      carCondition: 85,
      riskPolicy: 'balanced',
      prizePoolTHB: 100000,
    });
    expect(race.ok).toBe(true);

    const streetPenalty = resolveIllegalStreetRacingPenalty(race.state);
    expect(Object.keys(streetPenalty.law.cases).length).toBeGreaterThan(0);
  });

  it('enforces Sec 110-111 international space path, election formula, and public-office ledger split', () => {
    const s0 = createAdultTestState({
      age: 30,
      health: 90,
      fitness: 90,
      skills: { science_research: 80, aviation_marine: 70 },
    });
    const spaceDenied = runSpaceOrScienceMission({
      state: s0,
      projectType: 'space_mission',
      titleTH: 'ภารกิจสำรวจวงโคจร',
    });
    expect(spaceDenied.ok).toBe(false);

    const sIntl = {
      ...s0,
      career: {
        ...s0.career,
        specialCareerData: { ...s0.career.specialCareerData, intlSpacePartnershipApproved: true },
      },
    };
    const spaceOk = runSpaceOrScienceMission({
      state: sIntl,
      projectType: 'space_mission',
      titleTH: 'ภารกิจสำรวจวงโคจร',
    });
    expect(spaceOk.ok).toBe(true);

    const elect = runPoliticalElection({
      state: s0,
      officeTier: 'local_politician',
      campaignBudgetTHB: 50000,
      policyCredibilityScore: 95,
      rivalStrengthScore: 20,
    });
    expect(elect.ok).toBe(true);
    if (elect.won) {
      const cashBefore = elect.state.finance.cashTHB;
      const bankBefore = elect.state.finance.bankBalanceTHB;
      const spent = spendPublicOfficeBudget({
        state: elect.state,
        amountTHB: 1_000_000,
        projectTitleTH: 'ซ่อมถนนชุมชน',
      });
      expect(spent.ok).toBe(true);
      // Personal cash/bank untouched by public-office budget spend
      expect(spent.state.finance.cashTHB).toBe(cashBefore);
      expect(spent.state.finance.bankBalanceTHB).toBe(bankBefore);
    }
  });

  it('enforces Sec 16, 25, 112 creator metrics separation, fame decay, and freelance lifecycle', () => {
    const s0 = createAdultTestState({ skills: { digital_creator: 70, creative_media: 70 } });
    const post = publishCreatorContent({
      state: s0,
      platformNameTH: 'ThaiTube',
      niche: 'tech',
      hasActiveSponsor: true,
    });
    expect(post.ok).toBe(true);
    expect(post.channel.followers).toBeGreaterThan(0);
    expect(post.channel.lastPeriodViewsReach).toBeGreaterThan(0);
    expect(post.channel.lastPeriodIncomeTHB).toBeGreaterThan(0);

    // Fame decay in subsequent inactive year
    const nextYearState = {
      ...post.state,
      meta: { ...post.state.meta, calendarYearCE: post.state.meta.calendarYearCE + 1 },
    };
    const decayed = applyFameDecayYearEnd(nextYearState);
    expect(decayed.people[decayed.protagonistId]!.fameProfile.localFame).toBeLessThanOrEqual(
      post.state.people[post.state.protagonistId]!.fameProfile.localFame,
    );

    const quote = createFreelanceQuote({ state: decayed, serviceId: 'FL-07', quotedFeeTHB: 20000, depositRatio: 0.3 });
    expect(quote.ok).toBe(true);
    expect(quote.project?.clientDepositTHB).toBe(6000);

    const delivered = deliverFreelanceProject(quote.state, quote.project!.id);
    expect(delivered.ok).toBe(true);
    expect(['completed_archived', 'revision_requested', 'disputed']).toContain(delivered.outcome);
  });
});

import type {
  ActionExecutionResult,
  GameState,
  PlayerActionRequest,
  SimulationModule,
  TurnContext,
  ValidationIssue,
} from '../../domain/index.ts';
import {
  createAndReleaseMusicProject,
  produceFilmOrActingProject,
  settleMusicAndFilmRoyalties,
} from './musicAndActing.ts';
import {
  executeClubManagerTransfer,
  playPersistedSportsMatch,
  runClosedCircuitRace,
  trainAthlete,
  type TrainingRegime,
} from './sportsAndMotorsport.ts';
import {
  executeAbstractIntelligenceOp,
  runPoliticalElection,
  runSpaceOrScienceMission,
  spendPublicOfficeBudget,
} from './sciencePoliticsIntel.ts';
import {
  applyFameDecayYearEnd,
  createFreelanceQuote,
  deliverFreelanceProject,
  publishCreatorContent,
} from './creatorAndFreelance.ts';

export * from './musicAndActing.ts';
export * from './sportsAndMotorsport.ts';
export * from './sciencePoliticsIntel.ts';
export * from './creatorAndFreelance.ts';

export const specialCareersModule: SimulationModule = {
  id: 'specialCareers',

  onSubMonthTick(state: GameState, _ctx: TurnContext, _month: number): GameState {
    // Special careers process sub-month state deterministically via actions & year-end settlement
    return state;
  },

  onYearEnd(state: GameState, _ctx: TurnContext): GameState {
    let nextState = settleMusicAndFilmRoyalties(state);
    nextState = applyFameDecayYearEnd(nextState);
    return nextState;
  },

  executePlayerAction(
    state: GameState,
    action: PlayerActionRequest,
    _ctx: TurnContext,
  ): ActionExecutionResult {
    const p = action.payload ?? {};

    if (action.actionId === 'release_music_project') {
      const res = createAndReleaseMusicProject({
        state,
        projectType: (p.projectType as 'music_single' | 'music_album' | 'concert_or_tour') ?? 'music_single',
        titleTH: String(p.titleTH ?? 'ซิงเกิลใหม่'),
        genre: String(p.genre ?? 'pop'),
        budgetTHB: Number(p.budgetTHB ?? 5000),
        collaboratorPersonIds: (p.collaboratorPersonIds as string[] | undefined) ?? [],
        protagonistShare: p.protagonistShare !== undefined ? Number(p.protagonistShare) : 1,
      });
      return { ok: res.ok, state: res.state, messageTH: res.messageTH };
    }

    if (action.actionId === 'produce_film_or_acting') {
      const res = produceFilmOrActingProject({
        state,
        projectType: (p.projectType as 'film_directing' | 'acting_role' | 'modeling_campaign') ?? 'acting_role',
        titleTH: String(p.titleTH ?? 'ผลงานการแสดงใหม่'),
        genre: String(p.genre ?? 'drama'),
        plannedBudgetTHB: Number(p.plannedBudgetTHB ?? 100000),
        fundedBudgetTHB: Number(p.fundedBudgetTHB ?? 100000),
      });
      return { ok: res.ok, state: res.state, messageTH: res.messageTH };
    }

    if (action.actionId === 'train_athlete') {
      const res = trainAthlete(state, (p.regime as TrainingRegime) ?? 'balanced');
      return { ok: res.ok, state: res.state, messageTH: res.messageTH };
    }

    if (action.actionId === 'play_sports_match') {
      const res = playPersistedSportsMatch({
        state,
        matchId: String(p.matchId ?? `MATCH-${state.meta.calendarYearCE}-${state.meta.subMonth}`),
        sportCode: String(p.sportCode ?? 'C23-01'),
        opponentStrength: Number(p.opponentStrength ?? 60),
        prizeOnWinTHB: Number(p.prizeOnWinTHB ?? 25000),
      });
      return { ok: res.ok, state: res.state, messageTH: res.messageTH };
    }

    if (action.actionId === 'club_manager_transfer') {
      const res = executeClubManagerTransfer({
        state,
        employerId: String(p.employerId ?? ''),
        transferFeeTHB: Number(p.transferFeeTHB ?? 100000),
        playerNameTH: String(p.playerNameTH ?? 'นักกีฬาใหม่'),
      });
      return { ok: res.ok, state: res.state, messageTH: res.messageTH };
    }

    if (action.actionId === 'run_motorsport_race') {
      const res = runClosedCircuitRace({
        state,
        raceId: String(p.raceId ?? `RACE-${state.meta.calendarYearCE}-${state.meta.subMonth}`),
        carCondition: Number(p.carCondition ?? 80),
        riskPolicy: (p.riskPolicy as 'conservative' | 'balanced' | 'aggressive') ?? 'balanced',
        prizePoolTHB: Number(p.prizePoolTHB ?? 50000),
      });
      return { ok: res.ok, state: res.state, messageTH: res.messageTH };
    }

    if (action.actionId === 'run_space_or_science_mission') {
      const res = runSpaceOrScienceMission({
        state,
        projectType: (p.projectType as 'space_mission' | 'scientific_research') ?? 'scientific_research',
        titleTH: String(p.titleTH ?? 'โครงการวิจัยขั้นสูง'),
        agencyLocationId: p.agencyLocationId ? String(p.agencyLocationId) : undefined,
      });
      return { ok: res.ok, state: res.state, messageTH: res.messageTH };
    }

    if (action.actionId === 'run_political_election') {
      const res = runPoliticalElection({
        state,
        officeTier: (p.officeTier as 'local_politician' | 'mp' | 'minister') ?? 'local_politician',
        campaignBudgetTHB: Number(p.campaignBudgetTHB ?? 50000),
        policyCredibilityScore: Number(p.policyCredibilityScore ?? 65),
        rivalStrengthScore: Number(p.rivalStrengthScore ?? 60),
      });
      return { ok: res.ok, state: res.state, messageTH: res.messageTH };
    }

    if (action.actionId === 'spend_public_office_budget') {
      const res = spendPublicOfficeBudget({
        state,
        amountTHB: Number(p.amountTHB ?? 100000),
        projectTitleTH: String(p.projectTitleTH ?? 'โครงการพัฒนาท้องถิ่น'),
      });
      return { ok: res.ok, state: res.state, messageTH: res.messageTH };
    }

    if (action.actionId === 'execute_intel_op') {
      const res = executeAbstractIntelligenceOp(state, String(p.titleTH ?? 'วิเคราะห์ความมั่นคง'));
      return { ok: res.ok, state: res.state, messageTH: res.messageTH };
    }

    if (action.actionId === 'publish_creator_content') {
      const res = publishCreatorContent({
        state,
        platformNameTH: String(p.platformNameTH ?? 'ThaiStream'),
        niche: String(p.niche ?? 'lifestyle'),
        gearBudgetTHB: Number(p.gearBudgetTHB ?? 0),
        hasActiveSponsor: Boolean(p.hasActiveSponsor ?? false),
      });
      return { ok: res.ok, state: res.state, messageTH: res.messageTH };
    }

    if (action.actionId === 'create_freelance_quote') {
      const res = createFreelanceQuote({
        state,
        serviceId: String(p.serviceId ?? 'FL-01'),
        quotedFeeTHB: p.quotedFeeTHB !== undefined ? Number(p.quotedFeeTHB) : undefined,
        depositRatio: p.depositRatio !== undefined ? Number(p.depositRatio) : 0.3,
      });
      return { ok: res.ok, state: res.state, messageTH: res.messageTH };
    }

    if (action.actionId === 'deliver_freelance_project') {
      const res = deliverFreelanceProject(state, String(p.projectId ?? ''));
      return { ok: res.ok, state: res.state, messageTH: res.messageTH };
    }

    return {
      ok: false,
      state,
      errorCode: 'UNKNOWN_SPECIAL_CAREER_ACTION',
      messageTH: `ไม่รู้จักคำสั่งอาชีพพิเศษ ${action.actionId}`,
    };
  },

  validateInvariants(state: GameState): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    const publicBudget = state.career.specialCareerData.publicOfficeBudgetTHB;
    if (typeof publicBudget === 'number' && publicBudget < 0) {
      issues.push({
        code: 'NEGATIVE_PUBLIC_OFFICE_BUDGET',
        severity: 'error',
        messageTH: 'งบประมาณสาธารณะติดลบ',
        path: 'career.specialCareerData.publicOfficeBudgetTHB',
      });
    }

    for (const [eid, emp] of Object.entries(state.career.employers)) {
      if (emp.dedicatedLedgerBalanceTHB !== undefined && emp.dedicatedLedgerBalanceTHB < 0) {
        issues.push({
          code: 'NEGATIVE_CLUB_LEDGER',
          severity: 'error',
          messageTH: `บัญชีสโมสร/หน่วยงาน ${eid} ติดลบ`,
          path: `career.employers.${eid}.dedicatedLedgerBalanceTHB`,
        });
      }
    }

    return issues;
  },
};

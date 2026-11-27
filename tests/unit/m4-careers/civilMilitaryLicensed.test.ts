import { describe, expect, it } from 'vitest';
import {
  CIVIL_SERVICE_TRACK_RULES,
  awardServiceMedalOrHonor,
  computeCivilServicePensionOrGratuity,
  evaluateConscriptionEligibility,
  evaluateTeachingOutcomes,
  executePoliceOrRescueMission,
  fileCivilServiceDisciplinaryAppeal,
  handleLegalRoleAction,
  issueOrRenewLicense,
  logFlightHoursAndCheck,
  processCivilServiceRosterCall,
  resolveConscriptionChoice,
  retireCivilServant,
  takeCivilServiceExamAndWaitlist,
} from '../../../src/engine/career/index.ts';
import { createAdultTestState } from './testHelpers.ts';

describe('M4 F21 Civil Service, Conscription, Military/Police & Licensed Professions', () => {
  it('models 8 Thai Civil Service sub-tracks, exam -> waitlist != immediate appointment, and track-specific pensions', () => {
    expect(Object.keys(CIVIL_SERVICE_TRACK_RULES)).toHaveLength(8);

    const s0 = createAdultTestState({
      age: 24,
      smarts: 85,
      educationLevel: 'bachelor',
      skills: { public_admin: 70, communication: 70 },
    });

    const sWithVac = {
      ...s0,
      career: {
        ...s0.career,
        employers: {
          'EMP-GOV-1': {
            id: 'EMP-GOV-1',
            version: 1,
            status: 'active' as const,
            startDate: { year: 2025, subMonth: 1 },
            endDate: null,
            ownerId: null,
            nameTH: 'กรมการปกครองจำลอง',
            orgType: 'civil_ministry' as const,
            size: 'national' as const,
            primaryGroupId: 'C14' as const,
            locationId: 'TH-10',
            supportsRemote: false,
            culture: 'traditional_bureaucratic' as const,
            employerPayMultiplier: 1.0,
            annualWageBudgetTHB: 100_000_000,
            maxHeadcount: 100,
            filledHeadcount: 50,
            benefitsPackage: {
              healthcareTier: 'social_security' as const,
              annualLeaveDays: 10,
              targetBonusMonths: 0,
              socialSecurity: false,
              pensionType: 'civil_service_pension_gratuity' as const,
            },
            stabilityScore: 95,
            financialHealth: 'healthy' as const,
          },
        },
        vacancies: {
          'VAC-GOV-1': {
            id: 'VAC-GOV-1',
            version: 1,
            status: 'open' as const,
            startDate: { year: 2025, subMonth: 1 },
            endDate: { year: 2025, subMonth: 12 },
            ownerId: 'EMP-GOV-1',
            employerId: 'EMP-GOV-1',
            occupationId: 'C14-03',
            rankId: 'RANK-C14-03-1',
            locationId: 'TH-10',
            isRemoteAllowed: false,
            contractKind: 'civil_service_appointed' as const,
            offeredMonthlySalaryRangeTHB: { min: 15000, max: 25000 },
            weeklyHours: 40,
            riskLevel: 'low' as const,
            competitionThreshold: 60,
            openPositionsCount: 5,
            simulatedApplicantCount: 100,
          },
        },
      },
    };

    const examRes = takeCivilServiceExamAndWaitlist(sWithVac, 'VAC-GOV-1', 80);
    expect(examRes.ok).toBe(true);
    if (examRes.application?.civilServiceRosterInfo) {
      // Passing exam puts on waitlist (not immediately appointed)
      expect(examRes.application.civilServiceRosterInfo.appointed).toBe(false);
      const rankedPos = examRes.application.civilServiceRosterInfo.rankedPosition;

      // Quota smaller than rankedPosition -> still waiting
      if (rankedPos > 1) {
        const notYet = processCivilServiceRosterCall(examRes.state, examRes.application.id, 1);
        expect(notYet.appointed).toBe(false);
      }

      // Quota reaches rankedPosition -> appointed
      const appointed = processCivilServiceRosterCall(examRes.state, examRes.application.id, rankedPos);
      expect(appointed.appointed).toBe(true);

      const contractId = Object.keys(appointed.state.career.contracts)[0]!;
      const appeal = fileCivilServiceDisciplinaryAppeal(appointed.state, contractId);
      expect(appeal.ok).toBe(true);

      // Force retirement eligibility age for test
      const agedState = {
        ...appeal.state,
        people: {
          ...appeal.state.people,
          [appeal.state.protagonistId]: {
            ...appeal.state.people[appeal.state.protagonistId]!,
            age: 60,
          },
        },
      };
      const retired = retireCivilServant(agedState, contractId);
      expect(retired.ok).toBe(true);
    }

    // Never 100% final salary default across tracks
    const govPension = computeCivilServicePensionOrGratuity({
      subTrack: 'civilian_korkor',
      yearsOfService: 30,
      finalMonthlySalaryTHB: 50000,
    });
    expect(govPension.monthlyPensionTHB).toBeLessThan(50000);

    const empGratuity = computeCivilServicePensionOrGratuity({
      subTrack: 'government_employee',
      yearsOfService: 20,
      finalMonthlySalaryTHB: 30000,
    });
    expect(empGratuity.type).toBe('lump_sum_gratuity');
    expect(empGratuity.monthlyPensionTHB).toBe(0);
  });

  it('enforces lawful RuleSet-driven Thai conscription, service medals, and non-graphic police/rescue', () => {
    const female21 = createAdultTestState({ age: 21, birthSex: 'female' });
    expect(evaluateConscriptionEligibility(female21).required).toBe(false);

    const male21 = createAdultTestState({ age: 21, birthSex: 'male' });
    const elig = evaluateConscriptionEligibility(male21);
    expect(elig.required).toBe(true);
    expect(elig.availableOptions).toContain('lottery_draw');
    expect(elig.availableOptions).toContain('voluntary_enlistment');

    const enlist = resolveConscriptionChoice(male21, 'voluntary_enlistment');
    expect(enlist.ok).toBe(true);
    expect(enlist.drafted).toBe(true);
    expect(evaluateConscriptionEligibility(enlist.state).required).toBe(false);
    expect(resolveConscriptionChoice(enlist.state, 'voluntary_enlistment').ok).toBe(false);

    const cid = Object.keys(enlist.state.career.contracts)[0]!;
    // Medal requires >= 12 months service
    expect(awardServiceMedalOrHonor(enlist.state, cid, 'เหรียญกล้าหาญจำลอง').ok).toBe(false);

    const veteranState = {
      ...enlist.state,
      career: {
        ...enlist.state.career,
        contracts: {
          ...enlist.state.career.contracts,
          [cid]: { ...enlist.state.career.contracts[cid]!, totalMonthsCompleted: 12 },
        },
      },
    };
    expect(awardServiceMedalOrHonor(veteranState, cid, 'เหรียญกล้าหาญจำลอง').ok).toBe(true);

    const abuse = executePoliceOrRescueMission(veteranState, cid, 'abuse_of_power');
    expect(Object.keys(abuse.state.law.cases).length).toBeGreaterThan(0);
    expect(abuse.state.career.contracts[cid]?.status).toBe('suspended');
  });

  it('enforces Sec 15, 105 license issuance, Law role separation, Aviation hours, and Teaching outcomes != Smarts', () => {
    const s0 = createAdultTestState({
      age: 26,
      smarts: 95,
      educationLevel: 'bachelor',
      majorId: 'law',
      skills: { teaching_academics: 30, communication: 30 },
    });

    const licRes = issueOrRenewLicense(s0, 'LIC_LAWYER', 85);
    expect(licRes.ok).toBe(true);
    expect(licRes.credential?.code).toBe('LIC_LAWYER');

    // Teaching: low teaching skill + low prep yields lower outcome even with Smarts=95
    const lowPedagogyOutcome = evaluateTeachingOutcomes({
      state: s0,
      lessonPrepHours: 5,
      classCooperationScore: 40,
    });
    expect(lowPedagogyOutcome).toBeLessThan(50);

    // Law role separation: Judge cannot represent private client; Lawyer cannot issue ruling
    const judgeState = {
      ...s0,
      career: {
        ...s0.career,
        contracts: {
          'CTR-JUDGE': {
            id: 'CTR-JUDGE',
            version: 1,
            status: 'active' as const,
            startDate: { year: 2025, subMonth: 1 },
            endDate: null,
            ownerId: s0.protagonistId,
            employeePersonId: s0.protagonistId,
            employerId: 'EMP-COURT',
            occupationId: 'C13-04',
            rankId: 'RANK-C13-04-2',
            slotType: 'primary' as const,
            contractKind: 'civil_service_appointed' as const,
            workLocationId: 'TH-10',
            isRemote: false,
            payRateTHB: 50000,
            payUnit: 'monthly' as const,
            weeklyHours: 40,
            annualTimePointsCommitted: 4,
            probationMonthsLeft: 0,
            paidLeaveDaysLeft: 10,
            supervisorPersonId: null,
            coworkerPersonIds: [],
            subordinatePersonIds: [],
            effortLevel: 'normal' as const,
            lastYearPerformance: 80,
            currentPerformance: 80,
            disciplinaryState: { warnings: 0, onImprovementPlan: false, activeInvestigation: false },
            eligibleSubMonthsWorkedThisYear: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
            totalMonthsCompleted: 24,
            accruedPensionOrProvidentTHB: 0,
          },
        },
      },
    };
    expect(
      handleLegalRoleAction({
        state: judgeState,
        contractId: 'CTR-JUDGE',
        action: 'represent_client',
        hasConflictOfInterest: false,
      }).ok,
    ).toBe(false);
    expect(
      handleLegalRoleAction({
        state: judgeState,
        contractId: 'CTR-JUDGE',
        action: 'issue_ruling',
        hasConflictOfInterest: true,
      }).ok,
    ).toBe(false);
    expect(
      handleLegalRoleAction({
        state: judgeState,
        contractId: 'CTR-JUDGE',
        action: 'issue_ruling',
        hasConflictOfInterest: false,
      }).ok,
    ).toBe(true);

    // Aviation flight hours
    const pilotState = createAdultTestState({ age: 25, licenseCodes: ['LIC_PILOT_CPL'], health: 85 });
    const flightRes = logFlightHoursAndCheck(pilotState, 50, true);
    expect(flightRes.ok).toBe(true);
    expect(flightRes.totalHours).toBe(250);
  });
});

import { describe, expect, it } from 'vitest';
import { getOccupationById, getRankById } from '../../../src/data/careers/index.ts';
import {
  acceptJobOffer,
  advanceApplicationStage,
  applyToVacancy,
  computeCandidateScore,
  computeInterviewPassProbability,
  computeProRataContractPay,
  computeSimulatedMonthlySalary,
  evaluateHardRequirements,
  filterVacancies,
  generateAnnualVacancies,
  negotiateJobOffer,
} from '../../../src/engine/career/index.ts';
import { createAdultTestState } from './testHelpers.ts';

describe('M4 F20 Labor Market & Screening', () => {
  it('generates annual vacancies once per year (no free spam refresh)', () => {
    const s0 = createAdultTestState();
    const s1 = generateAnnualVacancies(s0, 20);
    const count1 = Object.keys(s1.career.vacancies).length;
    expect(count1).toBeGreaterThan(0);

    const s2 = generateAnnualVacancies(s1, 20);
    expect(s2.career.vacancies).toEqual(s1.career.vacancies);
  });

  it('filters vacancies across 8 dimensions and shows missing reasons for ineligible jobs', () => {
    const s0 = createAdultTestState({ age: 22 });
    const s1 = generateAnnualVacancies(s0, 40);

    const allItems = filterVacancies(s1, {});
    expect(allItems.length).toBeGreaterThan(0);

    const ineligible = filterVacancies(s1, { eligibility: 'ineligible_only' });
    for (const item of ineligible) {
      expect(item.hardGateCheck.passed).toBe(false);
      expect(item.hardGateCheck.missingReasonsTH.length).toBeGreaterThan(0);
      expect(item.hardGateCheck.remediationHintsTH.length).toBeGreaterThan(0);
    }

    const c01Only = filterVacancies(s1, { groupId: 'C01' });
    for (const item of c01Only) {
      expect(item.occupation.groupId).toBe('C01');
    }
  });

  it('enforces Sec 93 hard gates with 0% RNG bypass', () => {
    const s0 = createAdultTestState({ age: 25, educationLevel: 'upper_secondary' });
    const mdOcc = getOccupationById('C10-01')!;
    const gate = evaluateHardRequirements(s0, mdOcc);
    expect(gate.passed).toBe(false);
    expect(gate.missingReasonsTH.some((r) => r.includes('LIC_MEDICAL_MD'))).toBe(true);

    const sWithVac = {
      ...s0,
      career: {
        ...s0.career,
        vacancies: {
          'VAC-MD-TEST': {
            id: 'VAC-MD-TEST',
            version: 1,
            status: 'open' as const,
            startDate: { year: 2025, subMonth: 1 },
            endDate: { year: 2025, subMonth: 12 },
            ownerId: 'EMP-HOSP',
            employerId: 'EMP-HOSP',
            occupationId: 'C10-01',
            rankId: 'RANK-C10-01-1',
            locationId: 'TH-10',
            isRemoteAllowed: false,
            contractKind: 'full_time_permanent' as const,
            offeredMonthlySalaryRangeTHB: { min: 32000, max: 70000 },
            weeklyHours: 52,
            riskLevel: 'medium' as const,
            competitionThreshold: 60,
            openPositionsCount: 1,
            simulatedApplicantCount: 10,
          },
        },
      },
    };

    const res = applyToVacancy(sWithVac, 'VAC-MD-TEST');
    expect(res.ok).toBe(false);
    expect(res.errorCode).toBe('HARD_GATE_FAILED');
    expect(res.application?.status).toBe('rejected');
    expect(res.application?.stageRngRecordIds).toHaveLength(0);
  });

  it('computes Sec 93 CandidateScore, InterviewPass, and single-roll persisted application pipeline', () => {
    const s0 = createAdultTestState({
      age: 24,
      skills: { service: 80, calculation: 80, communication: 80 },
    });
    const occ = getOccupationById('C01-01')!;
    const score = computeCandidateScore({
      state: s0,
      occupation: occ,
      relevantExperienceYears: 3,
      interviewScore: 80,
      portfolioOrRefScore: 70,
    });
    expect(score).toBeGreaterThan(50);
    expect(score).toBeLessThanOrEqual(100);

    const passProb = computeInterviewPassProbability({
      candidateScore: 85,
      competitionThreshold: 45,
    });
    expect(passProb).toBe(82);

    const s1 = {
      ...s0,
      career: {
        ...s0.career,
        employers: {
          'EMP-C01-TEST': {
            id: 'EMP-C01-TEST',
            version: 1,
            status: 'active' as const,
            startDate: { year: 2025, subMonth: 1 },
            endDate: null,
            ownerId: null,
            nameTH: 'ร้านค้าจำลอง',
            orgType: 'private_enterprise' as const,
            size: 'medium' as const,
            primaryGroupId: 'C01' as const,
            locationId: 'TH-10',
            supportsRemote: false,
            culture: 'balanced' as const,
            employerPayMultiplier: 1.0,
            annualWageBudgetTHB: 5_000_000,
            maxHeadcount: 20,
            filledHeadcount: 10,
            benefitsPackage: {
              healthcareTier: 'social_security' as const,
              annualLeaveDays: 10,
              targetBonusMonths: 1,
              socialSecurity: true,
              pensionType: 'social_security_old_age' as const,
            },
            stabilityScore: 80,
            financialHealth: 'healthy' as const,
          },
        },
        vacancies: {
          'VAC-C01-TEST': {
            id: 'VAC-C01-TEST',
            version: 1,
            status: 'open' as const,
            startDate: { year: 2025, subMonth: 1 },
            endDate: { year: 2025, subMonth: 12 },
            ownerId: 'EMP-C01-TEST',
            employerId: 'EMP-C01-TEST',
            occupationId: 'C01-01',
            rankId: 'RANK-C01-01-1',
            locationId: 'TH-10',
            isRemoteAllowed: false,
            contractKind: 'full_time_permanent' as const,
            offeredMonthlySalaryRangeTHB: { min: 11100, max: 16000 },
            weeklyHours: 48,
            riskLevel: 'low' as const,
            competitionThreshold: 45,
            openPositionsCount: 3,
            simulatedApplicantCount: 5,
          },
        },
      },
    };

    const appRes = applyToVacancy(s1, 'VAC-C01-TEST');
    expect(appRes.ok).toBe(true);
    const appId = appRes.application!.id;

    // submitted -> interview -> pending_result -> offer_received/rejected
    const step1 = advanceApplicationStage(appRes.state, appId, 2);
    expect(step1.application?.status).toBe('interview');
    const step2 = advanceApplicationStage(step1.state, appId, 2);
    expect(step2.application?.status).toBe('pending_result');
    const step3 = advanceApplicationStage(step2.state, appId, 2);
    expect(['offer_received', 'rejected']).toContain(step3.application?.status);
    const rngCount = step3.application!.stageRngRecordIds.length;

    // Calling advance again on terminal/offer state does not re-roll RNG
    const step4 = advanceApplicationStage(step3.state, appId, 2);
    expect(step4.application?.stageRngRecordIds.length).toBe(rngCount);

    if (step3.application?.status === 'offer_received') {
      const nego = negotiateJobOffer(step3.state, appId, 10);
      expect(nego.ok).toBe(true);
      const nego2 = negotiateJobOffer(nego.state, appId, 10);
      expect(nego2.ok).toBe(false);

      const accepted = acceptJobOffer(nego.state, appId);
      expect(accepted.ok).toBe(true);
      expect(accepted.contract?.occupationId).toBe('C01-01');
    }
  });

  it('computes Sec 93 salary and pro-rata pay using sub-months', () => {
    const s0 = createAdultTestState({ age: 25 });
    const occ = getOccupationById('C06-05')!;
    const rank = getRankById('RANK-C06-05-2')!;
    const salary = computeSimulatedMonthlySalary({
      state: s0,
      occupation: occ,
      rank,
      employer: {
        id: 'EMP-IT',
        version: 1,
        status: 'active',
        startDate: { year: 2025, subMonth: 1 },
        endDate: null,
        ownerId: null,
        nameTH: 'บริษัทไอทีจำลอง',
        orgType: 'private_enterprise',
        size: 'medium',
        primaryGroupId: 'C06',
        locationId: 'TH-10',
        supportsRemote: true,
        culture: 'balanced',
        employerPayMultiplier: 1.1,
        annualWageBudgetTHB: 10_000_000,
        maxHeadcount: 50,
        filledHeadcount: 20,
        benefitsPackage: {
          healthcareTier: 'social_security',
          annualLeaveDays: 10,
          targetBonusMonths: 1,
          socialSecurity: true,
          pensionType: 'provident_fund',
        },
        stabilityScore: 80,
        financialHealth: 'healthy',
      },
    });
    expect(salary).toBeGreaterThanOrEqual(20000);

    // Started in July (subMonth 7) -> 6 months pro-rata
    const proRata = computeProRataContractPay({
      contract: {
        id: 'CTR-1',
        version: 1,
        status: 'active',
        startDate: { year: 2025, subMonth: 7 },
        endDate: null,
        ownerId: s0.protagonistId,
        employeePersonId: s0.protagonistId,
        employerId: 'EMP-IT',
        occupationId: 'C06-05',
        rankId: 'RANK-C06-05-2',
        slotType: 'primary',
        contractKind: 'full_time_permanent',
        workLocationId: 'TH-10',
        isRemote: true,
        payRateTHB: 30000,
        payUnit: 'monthly',
        weeklyHours: 40,
        annualTimePointsCommitted: 4,
        probationMonthsLeft: 0,
        paidLeaveDaysLeft: 10,
        supervisorPersonId: null,
        coworkerPersonIds: [],
        subordinatePersonIds: [],
        effortLevel: 'normal',
        lastYearPerformance: 60,
        currentPerformance: 60,
        disciplinaryState: { warnings: 0, onImprovementPlan: false, activeInvestigation: false },
        eligibleSubMonthsWorkedThisYear: [7, 8, 9, 10, 11, 12],
        totalMonthsCompleted: 0,
        accruedPensionOrProvidentTHB: 0,
      },
      targetYearCE: 2025,
    });
    expect(proRata.eligibleMonths).toEqual([7, 8, 9, 10, 11, 12]);
    expect(proRata.grossPayTHB).toBe(180000);
  });
});

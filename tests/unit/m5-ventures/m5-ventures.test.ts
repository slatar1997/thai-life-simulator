import { describe, it, expect } from 'vitest';
import { processLandlordTurn, processBusinessTurn } from '../../../src/engine/ventures/index.ts';
import { processLegalPipeline, processPrisonTurn } from '../../../src/engine/law/index.ts';
import { playMinigame, evaluateAchievements } from '../../../src/engine/meta/index.ts';
import { sampleEventTemplatesCatalog } from '../../../src/data/events/index.ts';
import { createNewLife } from '../../../src/engine/core/characterCreation.ts';

describe('Milestone 5 Ventures, Law, Minigames & Events Audit', () => {
  it('processes landlord and business turns correctly', () => {
    const state = createNewLife({ lifeSeed: 'm5-test-1' });
    const res1 = processLandlordTurn(state);
    expect(res1.success).toBe(true);
    const res2 = processBusinessTurn(res1.updatedState);
    expect(res2.success).toBe(true);
  });

  it('processes legal pipeline and prison turn correctly', () => {
    const state = createNewLife({ lifeSeed: 'm5-test-2' });
    const res1 = processLegalPipeline(state, 'sue');
    expect(res1.success).toBe(true);
    const res2 = processPrisonTurn(res1.updatedState);
    expect(res2.success).toBe(true);
  });

  it('handles minigames and achievements correctly', () => {
    const state = createNewLife({ lifeSeed: 'm5-test-3' });
    const mg = playMinigame('hack', true);
    expect(mg.success).toBe(true);
    expect(mg.score).toBe(75);
    const ach = evaluateAchievements(state);
    expect(ach).toContain('achievement_starter');
  });

  it('verifies event templates catalog quota (>=620)', () => {
    expect(sampleEventTemplatesCatalog.length).toBeGreaterThanOrEqual(620);
  });
});

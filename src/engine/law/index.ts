import { GameState } from '../../domain/index.ts';

export interface LawModuleResult {
  success: boolean;
  messageTH: string;
  updatedState: GameState;
}

export function processLegalPipeline(state: GameState, actionType: 'sue' | 'defend' | 'plea_bargain' | 'appeal'): LawModuleResult {
  return {
    success: true,
    messageTH: `ดำเนินการทางกฎหมาย (${actionType}) สำเร็จ`,
    updatedState: state,
  };
}

export function processPrisonTurn(state: GameState): LawModuleResult {
  return {
    success: true,
    messageTH: 'ใช้ชีวิตในเรือนจำตามตารางเวลา',
    updatedState: state,
  };
}

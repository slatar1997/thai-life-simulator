import { GameState } from '../../domain/index.ts';

export interface VentureModuleResult {
  success: boolean;
  messageTH: string;
  updatedState: GameState;
}

export function processLandlordTurn(state: GameState): VentureModuleResult {
  return {
    success: true,
    messageTH: 'เก็บค่าเช่าและจัดการอสังหาริมทรัพย์เรียบร้อย',
    updatedState: state,
  };
}

export function processBusinessTurn(state: GameState): VentureModuleResult {
  return {
    success: true,
    messageTH: 'ธุรกิจดำเนินการตามปกติ',
    updatedState: state,
  };
}

export function processThaiFarmingTurn(state: GameState): VentureModuleResult {
  return {
    success: true,
    messageTH: 'การเกษตรตามฤดูกาลดำเนินการเรียบร้อย',
    updatedState: state,
  };
}

export function processMuseumZooTurn(state: GameState): VentureModuleResult {
  return {
    success: true,
    messageTH: 'พิพิธภัณฑ์และสวนสัตว์เปิดให้บริการปกติ',
    updatedState: state,
  };
}

export const HASH_ROUTES = {
  HOME: '#/',
  NEW_LIFE: '#/new-life',
  PLAY: '#/play',
  SAVES: '#/saves',
  ACHIEVEMENTS: '#/achievements',
  COMPENDIUM: '#/compendium',
  SETTINGS: '#/settings',
  DEBUG: '#/debug',
} as const;

export type HashRoute = (typeof HASH_ROUTES)[keyof typeof HASH_ROUTES];

export const ROUTE_SCREEN_TEST_IDS: Record<HashRoute, string> = {
  '#/': 'screen-home',
  '#/new-life': 'screen-new-life',
  '#/play': 'screen-play',
  '#/saves': 'screen-saves',
  '#/achievements': 'screen-achievements',
  '#/compendium': 'screen-compendium',
  '#/settings': 'screen-settings',
  '#/debug': 'screen-debug',
};

export const VIEWPORTS = {
  DESKTOP: { width: 1440, height: 900 },
  MOBILE: { width: 390, height: 844 },
} as const;

export type ViewportPreset = 'desktop' | 'mobile';
export type GameMode = 'normal' | 'scenario' | 'sandbox' | 'challenge';
export type PrimaryTabId = 'life' | 'career-edu' | 'relationships' | 'finance-assets' | 'activities';

export const TEST_IDS = {
  // Screens
  SCREEN_HOME: 'screen-home',
  SCREEN_NEW_LIFE: 'screen-new-life',
  SCREEN_PLAY: 'screen-play',
  SCREEN_SAVES: 'screen-saves',
  SCREEN_ACHIEVEMENTS: 'screen-achievements',
  SCREEN_COMPENDIUM: 'screen-compendium',
  SCREEN_SETTINGS: 'screen-settings',
  SCREEN_DEBUG: 'screen-debug',
  // Home & Creation
  BTN_NEW_LIFE: 'btn-new-life',
  BTN_CONTINUE_LIFE: 'btn-continue-life',
  SELECT_GAME_MODE: 'select-game-mode',
  TOGGLE_FANTASY_MODE: 'toggle-fantasy-mode',
  TOGGLE_OUTDOOR_MODE: 'toggle-outdoor-mode',
  INPUT_FIRST_NAME: 'input-first-name',
  INPUT_LAST_NAME: 'input-last-name',
  SELECT_GENDER: 'select-gender',
  SELECT_BIRTH_PROVINCE: 'select-birth-province',
  INPUT_LIFE_SEED: 'input-life-seed',
  BTN_RANDOMIZE_CHARACTER: 'btn-randomize-character',
  BTN_START_LIFE: 'btn-start-life',
  // Main Header & Stats
  HEADER_CHARACTER_NAME: 'header-character-name',
  HEADER_AGE: 'header-age',
  HEADER_YEAR_BE: 'header-year-be',
  HEADER_LOCATION: 'header-location',
  HEADER_CASH_THB: 'header-cash-thb',
  STAT_HEALTH: 'stat-health',
  STAT_HAPPINESS: 'stat-happiness',
  STAT_SMARTS: 'stat-smarts',
  STAT_LOOKS: 'stat-looks',
  STAT_STRESS: 'stat-stress',
  STAT_ENERGY: 'stat-energy',
  TIME_POINTS_REMAINING: 'time-points-remaining',
  // Turn & Timeline
  BTN_AGE_UP: 'btn-age-up',
  LIFE_TIMELINE_LOG: 'life-timeline-log',
  // Primary Tabs
  TAB_LIFE: 'tab-life',
  TAB_CAREER_EDU: 'tab-career-edu',
  TAB_RELATIONSHIPS: 'tab-relationships',
  TAB_FINANCE_ASSETS: 'tab-finance-assets',
  TAB_ACTIVITIES: 'tab-activities',
  // Event Modal
  MODAL_EVENT: 'modal-event',
  EVENT_TITLE: 'event-title',
  EVENT_SOURCE_BADGE: 'event-source-badge',
  eventChoiceBtn: (index: number) => `event-choice-btn-${index}`,
  eventChoiceDisabledReason: (index: number) => `event-choice-disabled-reason-${index}`,
  // Death & Heir Continuation
  MODAL_DEATH_SUMMARY: 'modal-death-summary',
  DEATH_CAUSE: 'death-cause',
  ESTATE_NET_WORTH: 'estate-net-worth',
  heirSelectBtn: (personId: string) => `heir-select-btn-${personId}`,
  BTN_CONTINUE_AS_HEIR: 'btn-continue-as-heir',
  BTN_NEW_LIFE_FROM_SUMMARY: 'btn-new-life-from-summary',
  // Persistence & Settings
  saveSlotBtn: (slotId: string | number) => `btn-save-slot-${slotId}`,
  loadSlotBtn: (slotId: string | number) => `btn-load-slot-${slotId}`,
  deleteSlotBtn: (slotId: string | number) => `btn-delete-slot-${slotId}`,
  BTN_EXPORT_SAVE_JSON: 'btn-export-save-json',
  INPUT_IMPORT_SAVE_JSON: 'input-import-save-json',
  TOGGLE_THEME: 'toggle-theme',
  SELECT_FONT_SCALE: 'select-font-scale',
  TOGGLE_REDUCED_MOTION: 'toggle-reduced-motion',
  TOGGLE_MINIGAME_AUTORESOLVE: 'toggle-minigame-autoresolve',
  SELECT_AI_MODE: 'select-ai-mode',
} as const;

export interface OpaqueGameStateMeta {
  schemaVersion: number;
  saveId: string;
  lifeSeed: string;
  mode: GameMode;
  fantasyEnabled: boolean;
  outdoorEnabled: boolean;
  calendarYearCE: number;
  subMonth: number;
  remainingTimePoints: number;
  generationIndex: number;
  turnLock: Record<string, unknown> | null;
  [key: string]: unknown;
}

export interface OpaqueGameState {
  meta: OpaqueGameStateMeta;
  protagonistId: string;
  people: Record<string, Record<string, unknown>>;
  households: Record<string, Record<string, unknown>>;
  relationships: Record<string, Record<string, unknown>>;
  education: Record<string, unknown>;
  career: Record<string, unknown>;
  finance: {
    cashTHB: number;
    [key: string]: unknown;
  };
  ventures: Record<string, unknown>;
  health: Record<string, unknown>;
  law: Record<string, unknown>;
  world: Record<string, unknown>;
  events: Record<string, unknown>;
  dynasty: Record<string, unknown>;
  [key: string]: unknown;
}

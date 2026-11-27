import { DBSchema, IDBPDatabase, openDB } from 'idb';
import type { GameMode, GameState, MetaAccountProfile } from '../domain/index.ts';

export const DB_NAME = 'thai_life_simulator_db';
export const DB_VERSION = 1;
export const CURRENT_SAVE_SCHEMA_VERSION = 1;

export interface VersionBundle {
  schemaVersion: number;
  eventCatalogVersion: string;
  ruleSetVersion: string;
  rngVersion: string;
  aiContractVersion: string;
}

export const DEFAULT_VERSION_BUNDLE: VersionBundle = {
  schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
  eventCatalogVersion: 'catalog-v1.0.0',
  ruleSetVersion: 'ruleset-th-v1',
  rngVersion: 'tls-rng-v1',
  aiContractVersion: 'ai-contract-v1',
};

export type CheckpointReason =
  | 'birth'
  | 'player_action'
  | 'turn_lock'
  | 'mid_turn_event'
  | 'post_choice'
  | 'turn_complete'
  | 'manual'
  | 'imported'
  | 'time_rewind_branch';

export interface SaveEnvelope {
  envelopeVersion: 1;
  slotId: string;
  lifeId: string;
  savedAtISO: string;
  checkpointReason: CheckpointReason;
  versions: VersionBundle;
  checksum: string;
  state: GameState;
}

export interface SaveSlotSummary {
  slotId: string;
  lifeId: string;
  protagonistFullNameTH: string;
  age: number;
  calendarYearCE: number;
  yearBE: number;
  provinceId: string;
  cashTHB: number;
  mode: GameMode;
  isSandboxTagged: boolean;
  hasPendingTurnLock: boolean;
  updatedAtISO: string;
}

export interface SaveSlotRecord {
  slotId: string;
  lifeId: string;
  updatedAtISO: string;
  mode: GameMode;
  summary: SaveSlotSummary;
  activeEnvelope: SaveEnvelope;
  previousGoodEnvelope: SaveEnvelope | null;
}

export interface SaveSnapshotRecord {
  snapshotId: string;
  slotId: string;
  lifeId: string;
  reason: 'pre_turn' | 'milestone' | 'pre_migration' | 'manual_rewind_point';
  calendarYearCE: number;
  protagonistAge: number;
  labelThai: string;
  envelope: SaveEnvelope;
  createdAtISO: string;
}

export interface AICacheRecord {
  cacheKey: string;
  scope: 'general' | 'life_bound';
  slotId: string | null;
  lifeId: string | null;
  category: string;
  payload: unknown;
  versionBundle: VersionBundle;
  createdAtISO: string;
  expiresAtISO: string;
}

export interface ThaiLifeDBSchema extends DBSchema {
  saves: {
    key: string;
    value: SaveSlotRecord;
    indexes: {
      by_lifeId: string;
      by_updatedAt: string;
      by_mode: GameMode;
    };
  };
  snapshots: {
    key: string;
    value: SaveSnapshotRecord;
    indexes: {
      by_slotId: string;
      by_lifeId: string;
      by_year: [string, number];
      by_createdAt: string;
    };
  };
  meta_profile: {
    key: string;
    value: MetaAccountProfile;
  };
  ai_cache: {
    key: string;
    value: AICacheRecord;
    indexes: {
      by_slotId: string;
      by_lifeId: string;
      by_scope: 'general' | 'life_bound';
      by_expiresAt: string;
    };
  };
}

export async function openThaiLifeDB(dbName = DB_NAME): Promise<IDBPDatabase<ThaiLifeDBSchema>> {
  return openDB<ThaiLifeDBSchema>(dbName, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('saves')) {
        const savesStore = db.createObjectStore('saves', { keyPath: 'slotId' });
        savesStore.createIndex('by_lifeId', 'lifeId', { unique: false });
        savesStore.createIndex('by_updatedAt', 'updatedAtISO', { unique: false });
        savesStore.createIndex('by_mode', 'mode', { unique: false });
      }
      if (!db.objectStoreNames.contains('snapshots')) {
        const snapStore = db.createObjectStore('snapshots', { keyPath: 'snapshotId' });
        snapStore.createIndex('by_slotId', 'slotId', { unique: false });
        snapStore.createIndex('by_lifeId', 'lifeId', { unique: false });
        snapStore.createIndex('by_year', ['slotId', 'calendarYearCE'], { unique: false });
        snapStore.createIndex('by_createdAt', 'createdAtISO', { unique: false });
      }
      if (!db.objectStoreNames.contains('meta_profile')) {
        db.createObjectStore('meta_profile', { keyPath: 'profileKey' });
      }
      if (!db.objectStoreNames.contains('ai_cache')) {
        const cacheStore = db.createObjectStore('ai_cache', { keyPath: 'cacheKey' });
        cacheStore.createIndex('by_slotId', 'slotId', { unique: false });
        cacheStore.createIndex('by_lifeId', 'lifeId', { unique: false });
        cacheStore.createIndex('by_scope', 'scope', { unique: false });
        cacheStore.createIndex('by_expiresAt', 'expiresAtISO', { unique: false });
      }
    },
  });
}

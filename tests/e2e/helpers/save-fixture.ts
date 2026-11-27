import { expect, type Page } from '@playwright/test';
import { HASH_ROUTES, TEST_IDS, type GameMode, type OpaqueGameState } from './contracts';
import { gotoRoute } from './navigation';

export interface ExportedSaveBundle {
  rawJson: string;
  state: OpaqueGameState;
  suggestedFilename: string;
}

export interface IndexedDbStoreSummary {
  dbName: string;
  version: number;
  objectStoreNames: string[];
  recordCounts: Record<string, number>;
}

export type SaveMutator = (draft: OpaqueGameState) => void;

async function ensureOnSavesScreen(page: Page): Promise<void> {
  const currentHash = await page.evaluate(() => window.location.hash || '#/');
  if (currentHash !== HASH_ROUTES.SAVES) {
    await gotoRoute(page, HASH_ROUTES.SAVES);
  } else {
    await expect(page.getByTestId(TEST_IDS.SCREEN_SAVES)).toBeVisible();
  }
}

export async function saveToSlot(page: Page, slotId: string | number): Promise<void> {
  await ensureOnSavesScreen(page);
  const btn = page.getByTestId(TEST_IDS.saveSlotBtn(slotId));
  await expect(btn).toBeVisible();
  await btn.click();
}

export async function loadFromSlot(page: Page, slotId: string | number): Promise<void> {
  await ensureOnSavesScreen(page);
  const btn = page.getByTestId(TEST_IDS.loadSlotBtn(slotId));
  await expect(btn).toBeVisible();
  await btn.click();
}

export async function deleteSaveSlot(page: Page, slotId: string | number): Promise<void> {
  await ensureOnSavesScreen(page);
  const btn = page.getByTestId(TEST_IDS.deleteSlotBtn(slotId));
  await expect(btn).toBeVisible();
  await btn.click();
}

export async function exportCurrentSaveJson(page: Page): Promise<ExportedSaveBundle> {
  await ensureOnSavesScreen(page);
  const exportBtn = page.getByTestId(TEST_IDS.BTN_EXPORT_SAVE_JSON);
  await expect(exportBtn).toBeVisible();

  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 15_000 }),
    exportBtn.click(),
  ]);

  const stream = await download.createReadStream();
  if (!stream) {
    throw new Error('Playwright download stream was null for exported save JSON.');
  }

  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }

  const rawJson = Buffer.concat(chunks).toString('utf-8');
  const state = JSON.parse(rawJson) as OpaqueGameState;

  return {
    rawJson,
    state,
    suggestedFilename: download.suggestedFilename(),
  };
}

export async function importSaveJsonString(
  page: Page,
  rawJson: string,
  options?: { filename?: string; expectSuccess?: boolean }
): Promise<{ accepted: boolean; feedbackText: string }> {
  await ensureOnSavesScreen(page);
  const fileInput = page.getByTestId(TEST_IDS.INPUT_IMPORT_SAVE_JSON);
  await expect(fileInput).toBeAttached();

  const filename = options?.filename ?? 'e2e-import-save.json';
  await fileInput.setInputFiles({
    name: filename,
    mimeType: 'application/json',
    buffer: Buffer.from(rawJson, 'utf-8'),
  });

  await page.waitForTimeout(150);

  const currentHash = await page.evaluate(() => window.location.hash || '#/');
  const errorLocator = page
    .locator('[role="alert"], [data-testid*="error"], [data-testid*="import-error"]')
    .first();
  const hasExplicitError =
    (await errorLocator.count()) > 0 && (await errorLocator.isVisible());

  const feedbackText = hasExplicitError
    ? (await errorLocator.innerText()).trim()
    : (await page.locator('body').innerText()).trim();

  const accepted = currentHash === HASH_ROUTES.PLAY || !hasExplicitError;

  if (options?.expectSuccess === true && !accepted) {
    throw new Error(`Expected save import to succeed, but feedback was: ${feedbackText}`);
  }
  if (options?.expectSuccess === false && accepted) {
    throw new Error(`Expected save import to be rejected, but it appeared accepted.`);
  }

  return {
    accepted,
    feedbackText,
  };
}

export async function patchCurrentSaveViaExportImport(
  page: Page,
  mutators: SaveMutator | SaveMutator[]
): Promise<OpaqueGameState> {
  const exported = await exportCurrentSaveJson(page);
  const draft = structuredClone(exported.state);
  const list = Array.isArray(mutators) ? mutators : [mutators];

  for (const mutator of list) {
    mutator(draft);
  }

  const result = await importSaveJsonString(page, JSON.stringify(draft), {
    filename: 'patched-save.json',
    expectSuccess: true,
  });

  if (!result.accepted) {
    throw new Error(`Patched save import was rejected: ${result.feedbackText}`);
  }

  const currentHash = await page.evaluate(() => window.location.hash || '#/');
  if (currentHash !== HASH_ROUTES.PLAY) {
    await gotoRoute(page, HASH_ROUTES.PLAY);
  } else {
    await expect(page.getByTestId(TEST_IDS.SCREEN_PLAY)).toBeVisible();
  }

  return draft;
}

function getProtagonist(draft: OpaqueGameState): Record<string, unknown> {
  const person = draft.people[draft.protagonistId];
  if (!person) {
    throw new Error(`Protagonist "${draft.protagonistId}" not found in draft.people`);
  }
  return person;
}

export const SaveMutators = {
  setCashTHB(cashTHB: number): SaveMutator {
    return (draft) => {
      draft.finance.cashTHB = cashTHB;
    };
  },

  setMode(
    mode: GameMode,
    flags?: { fantasyEnabled?: boolean; outdoorEnabled?: boolean }
  ): SaveMutator {
    return (draft) => {
      draft.meta.mode = mode;
      if (flags?.fantasyEnabled !== undefined) {
        draft.meta.fantasyEnabled = flags.fantasyEnabled;
      }
      if (flags?.outdoorEnabled !== undefined) {
        draft.meta.outdoorEnabled = flags.outdoorEnabled;
      }
    };
  },

  setRemainingTimePoints(points: number): SaveMutator {
    return (draft) => {
      draft.meta.remainingTimePoints = points;
    };
  },

  setProtagonistAge(targetAge: number): SaveMutator {
    return (draft) => {
      const protagonist = getProtagonist(draft);
      if (typeof protagonist.age === 'number') {
        const delta = targetAge - protagonist.age;
        protagonist.age = targetAge;
        if (typeof draft.meta.calendarYearCE === 'number') {
          draft.meta.calendarYearCE += delta;
        }
      } else if (typeof protagonist.birthYearCE === 'number') {
        draft.meta.calendarYearCE = protagonist.birthYearCE + targetAge;
      } else if (typeof protagonist.birthYear === 'number') {
        draft.meta.calendarYearCE = protagonist.birthYear + targetAge;
      }
      if (typeof protagonist.ageYears === 'number') {
        protagonist.ageYears = targetAge;
      }
    };
  },

  setProtagonistStats(
    stats: Partial<
      Record<
        'health' | 'happiness' | 'smarts' | 'looks' | 'stress' | 'energy' | 'fame' | 'conduct' | 'fitness',
        number
      >
    >
  ): SaveMutator {
    return (draft) => {
      const protagonist = getProtagonist(draft);
      if (protagonist.stats && typeof protagonist.stats === 'object') {
        Object.assign(protagonist.stats as Record<string, unknown>, stats);
      } else {
        for (const [k, v] of Object.entries(stats)) {
          if (v !== undefined) {
            protagonist[k] = v;
          }
        }
      }
    };
  },

  setCriticalTerminalCondition(): SaveMutator {
    return (draft) => {
      SaveMutators.setProtagonistAge(88)(draft);
      SaveMutators.setProtagonistStats({ health: 1, energy: 5, stress: 95 })(draft);
    };
  },

  downgradeSchemaVersion(
    legacyVersion: number,
    options?: { stripAiAndRngLogs?: boolean }
  ): SaveMutator {
    return (draft) => {
      draft.meta.schemaVersion = legacyVersion;
      if (options?.stripAiAndRngLogs) {
        delete draft.events.rngLogs;
        delete draft.events.rngRecords;
        delete draft.events.aiLogs;
        delete draft.events.aiGenerationRecords;
      }
    };
  },

  tamperWithNegativeCash(illegalCash: number): SaveMutator {
    return (draft) => {
      draft.finance.cashTHB = illegalCash < 0 ? illegalCash : -Math.abs(illegalCash || 5000);
    };
  },

  removeProtagonistEntity(): SaveMutator {
    return (draft) => {
      delete draft.people[draft.protagonistId];
    };
  },
};

export async function inspectIndexedDbStores(page: Page): Promise<IndexedDbStoreSummary[]> {
  return page.evaluate(async () => {
    if (typeof indexedDB === 'undefined' || typeof indexedDB.databases !== 'function') {
      return [];
    }
    const databases = await indexedDB.databases();
    const summaries: IndexedDbStoreSummary[] = [];

    for (const dbInfo of databases) {
      if (!dbInfo.name) continue;
      const summary = await new Promise<IndexedDbStoreSummary>((resolve) => {
        const req = indexedDB.open(dbInfo.name!);
        req.onerror = () =>
          resolve({
            dbName: dbInfo.name!,
            version: dbInfo.version ?? 0,
            objectStoreNames: [],
            recordCounts: {},
          });
        req.onsuccess = () => {
          const db = req.result;
          const storeNames = Array.from(db.objectStoreNames);
          const recordCounts: Record<string, number> = {};

          if (storeNames.length === 0) {
            db.close();
            resolve({
              dbName: db.name,
              version: db.version,
              objectStoreNames: [],
              recordCounts: {},
            });
            return;
          }

          const tx = db.transaction(storeNames, 'readonly');
          let pending = storeNames.length;
          for (const storeName of storeNames) {
            const countReq = tx.objectStore(storeName).count();
            countReq.onsuccess = () => {
              recordCounts[storeName] = countReq.result;
              pending -= 1;
              if (pending === 0) {
                db.close();
                resolve({
                  dbName: db.name,
                  version: db.version,
                  objectStoreNames: storeNames,
                  recordCounts,
                });
              }
            };
            countReq.onerror = () => {
              recordCounts[storeName] = -1;
              pending -= 1;
              if (pending === 0) {
                db.close();
                resolve({
                  dbName: db.name,
                  version: db.version,
                  objectStoreNames: storeNames,
                  recordCounts,
                });
              }
            };
          }
        };
      });
      summaries.push(summary);
    }

    return summaries;
  });
}

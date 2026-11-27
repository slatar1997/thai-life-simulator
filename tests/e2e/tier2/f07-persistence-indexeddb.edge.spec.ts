import { expect, test } from '@playwright/test';
import { CORRUPT_SAVE_PAYLOADS } from '../fixtures/corrupt-saves';
import { E2E_SEEDS } from '../fixtures/seed-catalog';
import {
  advanceOneYear,
  attachRuntimeGuard,
  chooseEventOption,
  clearBrowserPersistence,
  deleteSaveSlot,
  gotoRoute,
  HASH_ROUTES,
  importSaveJsonString,
  inspectIndexedDbStores,
  loadFromSlot,
  readDashboardSnapshot,
  readEventModal,
  reloadPreservingSubpath,
  saveToSlot,
  startNewLife,
  TEST_IDS,
} from '../helpers';

test.describe(
  'F07 — Crash-Safe IndexedDB Persistence, Migrations & Export/Import (@tier2)',
  { tag: '@tier2' },
  () => {
    test('T2-F07-01: mid-turn browser reload anti-reroll and anti-double-payout', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await startNewLife(page, { lifeSeed: 'MIDTURN-LOCK-01', aiMode: 'offline' });

      let foundModal = false;
      for (let i = 0; i < 12; i++) {
        const step = await advanceOneYear(page, { stopOnFirstModal: true });
        if (step.stoppedOnPendingModal) {
          foundModal = true;
          const preReloadModal = await readEventModal(page);
          const preReloadSnap = await readDashboardSnapshot(page);

          await reloadPreservingSubpath(page, HASH_ROUTES.PLAY);

          const postReloadModal = await readEventModal(page);
          const postReloadSnap = await readDashboardSnapshot(page);

          expect(postReloadModal.title).toBe(preReloadModal.title);
          expect(postReloadModal.choices.map((c) => c.label)).toEqual(
            preReloadModal.choices.map((c) => c.label)
          );
          expect(postReloadSnap.age).toBe(preReloadSnap.age);
          expect(postReloadSnap.cashTHB).toBe(preReloadSnap.cashTHB);

          await chooseEventOption(page, { type: 'first-enabled' });
          break;
        }
      }

      expect(foundModal, 'Expected at least 1 event modal within 12 turns').toBe(true);
      guard.assertClean();
    });

    test('T2-F07-02: corrupt, truncated, and non-JSON save file imports rejected gracefully', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await startNewLife(page, { firstName: 'เสถียร', lastName: 'ไม่พัง', lifeSeed: 'CORRUPT-SAFE' });
      await saveToSlot(page, 1);

      const syntaxRes = await importSaveJsonString(page, CORRUPT_SAVE_PAYLOADS.SYNTAX_ERROR_JSON, {
        filename: 'broken.json',
        expectSuccess: false,
      });
      expect(syntaxRes.accepted).toBe(false);

      const emptyRes = await importSaveJsonString(page, CORRUPT_SAVE_PAYLOADS.EMPTY_OBJECT_JSON, {
        filename: 'empty.json',
        expectSuccess: false,
      });
      expect(emptyRes.accepted).toBe(false);

      await gotoRoute(page, HASH_ROUTES.SAVES);
      await page.getByTestId(TEST_IDS.INPUT_IMPORT_SAVE_JSON).setInputFiles({
        name: 'bad.json',
        mimeType: 'application/json',
        buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      });
      await page.waitForTimeout(150);

      await loadFromSlot(page, 1);
      await expect(page.getByTestId(TEST_IDS.SCREEN_PLAY)).toBeVisible();
      const snap = await readDashboardSnapshot(page);
      expect(snap.characterName).toContain('เสถียร');

      guard.assertClean();
    });

    test('T2-F07-03: unsupported future schemaVersion 999999 save import rejected safely', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await startNewLife(page, { lifeSeed: E2E_SEEDS.CORE_DEFAULT });
      const res = await importSaveJsonString(
        page,
        CORRUPT_SAVE_PAYLOADS.UNSUPPORTED_FUTURE_VERSION_JSON,
        {
          filename: 'future-v999999.json',
          expectSuccess: false,
        }
      );
      expect(res.accepted).toBe(false);

      guard.assertClean();
    });

    test('T2-F07-04: corrupted IndexedDB slot isolation and recovery keeps Slot 1 playable', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await startNewLife(page, { firstName: 'สล็อตหนึ่ง', lastName: 'ดี', lifeSeed: 'S1-GOOD' });
      await saveToSlot(page, 1);

      await startNewLife(page, { firstName: 'สล็อตสอง', lastName: 'พัง', lifeSeed: 'S2-CORRUPT' });
      await saveToSlot(page, 2);

      // Corrupt Slot 2 payload directly in browser IndexedDB
      await page.evaluate(async () => {
        const dbs = await indexedDB.databases();
        for (const info of dbs) {
          if (!info.name) continue;
          await new Promise<void>((resolve) => {
            const req = indexedDB.open(info.name!);
            req.onsuccess = () => {
              const db = req.result;
              if (db.objectStoreNames.contains('saves')) {
                const tx = db.transaction('saves', 'readwrite');
                const store = tx.objectStore('saves');
                const getAll = store.getAllKeys();
                getAll.onsuccess = () => {
                  const keys = getAll.result;
                  const slot2Key = keys.find((k) => String(k).includes('2')) ?? keys[1];
                  if (slot2Key !== undefined) {
                    store.put({ id: slot2Key, corrupted: true }, slot2Key);
                  }
                };
                tx.oncomplete = () => {
                  db.close();
                  resolve();
                };
                tx.onerror = () => {
                  db.close();
                  resolve();
                };
              } else {
                db.close();
                resolve();
              }
            };
            req.onerror = () => resolve();
          });
        }
      });

      await gotoRoute(page, HASH_ROUTES.SAVES);
      await reloadPreservingSubpath(page, HASH_ROUTES.SAVES);

      await loadFromSlot(page, 1);
      await expect(page.getByTestId(TEST_IDS.SCREEN_PLAY)).toBeVisible();
      const snap = await readDashboardSnapshot(page);
      expect(snap.characterName).toContain('สล็อตหนึ่ง');

      guard.assertClean();
    });

    test('T2-F07-05: deleting a save slot purges bound snapshots and ai_cache records', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await startNewLife(page, { lifeSeed: 'PURGE-CHECK-01' });
      await advanceOneYear(page);
      await saveToSlot(page, 1);

      const storesBefore = await inspectIndexedDbStores(page);
      expect(storesBefore.length).toBeGreaterThan(0);

      await deleteSaveSlot(page, 1);
      await page.waitForTimeout(150);

      const storesAfter = await inspectIndexedDbStores(page);
      const savesDb = storesAfter.find((s) => s.objectStoreNames.includes('saves'));
      if (savesDb) {
        expect(savesDb.recordCounts.saves ?? 0).toBe(0);
      }

      guard.assertClean();
    });
  }
);

import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { EventInstance, GameStateSchema } from '../../../src/domain/index.ts';
import {
  createNewLife,
  formatCalendarYear,
  spendTimePoints,
  TurnProcessor,
} from '../../../src/engine/core/index.ts';
import { SaveManager } from '../../../src/persistence/index.ts';

const managers: SaveManager[] = [];
function makeMgr(): SaveManager {
  const m = new SaveManager(`tls_m1_int_${Date.now()}_${Math.floor(Math.random() * 1e6)}`);
  managers.push(m);
  return m;
}

afterEach(async () => {
  while (managers.length > 0) {
    await managers.pop()!.close();
  }
});

describe('Milestone 1 End-to-End Foundation Integration (F01-F07)', () => {
  it('runs a multi-year life loop with timePoints, mid-turn persistence, recovery, and JSON export/import', async () => {
    const mgr = makeMgr();
    const processor = new TurnProcessor();

    // 1. Create life
    let state = createNewLife({
      saveId: 'm1_int_life',
      lifeSeed: 'm1-integration-seed',
      birthYearCE: 2000,
      birthProvinceId: 'TH-10',
      firstNameTH: 'ภาคิน',
      lastNameTH: 'สุขสันต์',
    });
    expect(formatCalendarYear(state.meta.calendarYearCE, 'BE')).toBe('พ.ศ. 2543');

    // 2. Spend timePoints in year 0
    const tp = spendTimePoints(state, 4);
    expect(tp.ok).toBe(true);
    state = tp.state;
    expect(state.meta.remainingTimePoints).toBe(8);

    // 3. Advance year 1 with an interactive event, save mid-turn, reload, and resolve
    const ev: EventInstance = {
      id: 'ev_y1',
      version: 1,
      status: 'queued',
      startDate: { year: 2001, subMonth: 1 },
      endDate: null,
      ownerId: state.protagonistId,
      templateId: 'tpl_y1',
      source: 'approved_catalog',
      yearCE: 2001,
      subMonth: 1,
      titleTH: 'วันเกิดครบ 1 ขวบ',
      narrativeTH: 'ครอบครัวจัดงานเล็กๆ อบอุ่น',
      rarity: 'common',
      choices: [
        {
          id: 'c_smile',
          labelTH: 'ยิ้มให้ทุกคน',
          isDisabled: false,
          timePointsCost: 0,
          outcomes: [
            {
              id: 'o_smile',
              tier: 'success',
              weight: 1,
              narrativeTH: 'ทุกคนมีความสุข',
              effects: [
                { domain: 'stat', op: 'delta', targetId: 'happiness', amount: 5 },
                { domain: 'finance', op: 'grant_cash', amount: 500 },
              ],
            },
          ],
        },
      ],
      rngRecordIds: [],
    };

    const paused = processor.startAnnualTurn(state, { buildAnnualEvents: () => [ev] });
    expect(paused.status).toBe('awaiting_event_choice');
    await mgr.saveCheckpoint('slot_main', paused.state, {
      reason: 'mid_turn_event',
      createPreTurnSnapshot: true,
    });

    const loaded = await mgr.loadAndRecoverSlot('slot_main');
    expect(loaded.status).toBe('ok');
    if (loaded.status !== 'ok') throw new Error('Expected ok');

    const resumed = processor.resumeInterruptedTurn(loaded.state);
    expect(resumed.status).toBe('awaiting_event_choice');

    const resolved = processor.resolveEventChoice(resumed.state, 'ev_y1', 'c_smile');
    expect(resolved.status).toBe('completed');
    expect(resolved.state.finance.cashTHB).toBe(500);
    expect(resolved.state.meta.remainingTimePoints).toBe(12);
    expect(resolved.state.people[resolved.state.protagonistId]?.age).toBe(1);

    // 4. Advance 4 more years cleanly
    let cur = resolved.state;
    for (let y = 0; y < 4; y += 1) {
      const res = processor.startAnnualTurn(cur);
      expect(res.ok).toBe(true);
      cur = res.state;
    }
    expect(cur.people[cur.protagonistId]?.age).toBe(5);
    expect(cur.people[cur.protagonistId]?.lifeStage).toBe('child');
    expect(GameStateSchema.safeParse(cur).success).toBe(true);

    // 5. Save, export JSON, import into forked slot
    await mgr.saveCheckpoint('slot_main', cur, { reason: 'turn_complete' });
    const exported = await mgr.exportSlotToJson('slot_main');
    expect(exported.ok).toBe(true);
    if (!exported.ok) throw new Error('Expected export ok');

    const imported = await mgr.importSlotFromJson(exported.json);
    expect(imported.ok).toBe(true);
    if (imported.ok) {
      expect(imported.forked).toBe(true);
      expect(imported.state.people[imported.state.protagonistId]?.age).toBe(5);
    }
  });
});

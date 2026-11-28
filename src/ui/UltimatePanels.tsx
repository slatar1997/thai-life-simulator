import { useState } from 'react';
import { clampStat, type GameState } from '../domain/index.ts';
import {
  computeAnnualCashFlowSummary,
  computeSimulatedThaiPIT,
  getAnnualTaxDeductions,
} from '../engine/finance/index.ts';
import {
  addToBank,
  BLACK_MARKET_ITEMS,
  getUltimateData,
  MARKET_ASSETS,
  MARTIAL_BELTS,
  payFromBankFirst,
  randInt,
  rollChance,
  uniqueId,
  withUltimateData,
  ZOO_ANIMALS,
} from './ultimateState.ts';

interface PanelProps {
  state: GameState;
  onUpdateState: (next: GameState, noticeTH?: string) => void;
}

function patchProtagonistStats(
  state: GameState,
  delta: { happiness?: number; health?: number; smarts?: number; looks?: number; fame?: number; conduct?: number; stress?: number },
): GameState {
  const p = state.people[state.protagonistId];
  if (!p) return state;
  return {
    ...state,
    people: {
      ...state.people,
      [p.id]: {
        ...p,
        stats: {
          happiness: clampStat(p.stats.happiness + (delta.happiness ?? 0)),
          health: clampStat(p.stats.health + (delta.health ?? 0)),
          smarts: clampStat(p.stats.smarts + (delta.smarts ?? 0)),
          looks: clampStat(p.stats.looks + (delta.looks ?? 0)),
        },
        secondaryStats: {
          ...p.secondaryStats,
          fame: clampStat(p.secondaryStats.fame + (delta.fame ?? 0)),
          conduct: clampStat(p.secondaryStats.conduct + (delta.conduct ?? 0)),
          stress: clampStat(p.secondaryStats.stress + (delta.stress ?? 0)),
        },
      },
    },
  };
}

/** 1. ตลาดหุ้น / คริปโต / พันธบัตร + Insider Trading */
export function MarketPanel({ state, onUpdateState }: PanelProps) {
  const data = getUltimateData(state);
  const [investAmount, setInvestAmount] = useState(10000);
  const totalPortfolioTHB = MARKET_ASSETS.reduce((sum, a) => {
    const units = data.portfolio[a.id] ?? 0;
    return sum + Math.round(units * (data.marketPrices[a.id] ?? a.basePrice));
  }, 0);

  const buyAsset = (assetId: string) => {
    const asset = MARKET_ASSETS.find((a) => a.id === assetId);
    if (!asset) return;
    const price = data.marketPrices[assetId] ?? asset.basePrice;
    const cost = Math.max(1000, investAmount);
    const paid = payFromBankFirst(state, cost, `ซื้อ ${asset.nameTH}`);
    if (!paid.ok) {
      onUpdateState(state, `เงินไม่พอซื้อ ${asset.nameTH} (ต้องการ ฿${cost.toLocaleString()})`);
      return;
    }
    const units = cost / price;
    const nextData = {
      ...data,
      portfolio: { ...data.portfolio, [assetId]: (data.portfolio[assetId] ?? 0) + units },
    };
    const msg = `📈 ซื้อ ${asset.nameTH} มูลค่า ฿${cost.toLocaleString()} (ราคา ฿${price.toLocaleString()}/หน่วย)`;
    onUpdateState(withUltimateData(paid.state, nextData, msg, 'finance'), msg);
  };

  const sellAllAsset = (assetId: string) => {
    const asset = MARKET_ASSETS.find((a) => a.id === assetId);
    if (!asset) return;
    const units = data.portfolio[assetId] ?? 0;
    if (units <= 0) return;
    const price = data.marketPrices[assetId] ?? asset.basePrice;
    const proceeds = Math.round(units * price);
    const nextPort = { ...data.portfolio };
    delete nextPort[assetId];
    const nextState = addToBank(state, proceeds);
    const msg = `💰 ขาย ${asset.nameTH} ทั้งหมด ได้เงินเข้าบัญชี ฿${proceeds.toLocaleString()}`;
    onUpdateState(withUltimateData(nextState, { ...data, portfolio: nextPort }, msg, 'finance'), msg);
  };

  const insiderTrade = () => {
    const paid = payFromBankFirst(state, 200000, 'ลงทุน Insider Trading');
    if (!paid.ok) {
      onUpdateState(state, 'ต้องใช้เงินอย่างน้อย ฿200,000 สำหรับ Insider Trading');
      return;
    }
    if (rollChance(0.65)) {
      const gain = randInt(450000, 950000);
      const nextState = addToBank(paid.state, gain);
      const msg = `🤫 Insider Trading สำเร็จ! ทำกำไรเข้าบัญชี +฿${gain.toLocaleString()}`;
      onUpdateState(withUltimateData(nextState, data, msg, 'finance'), msg);
    } else {
      const fine = 300000;
      const fined = payFromBankFirst(paid.state, Math.min(fine, paid.state.finance.bankBalanceTHB + paid.state.finance.cashTHB), 'ค่าปรับ Insider Trading');
      const nextState = patchProtagonistStats(fined.state, { conduct: -20, stress: 18 });
      const withRecord: GameState = {
        ...nextState,
        law: { ...nextState.law, criminalRecordCodes: [...nextState.law.criminalRecordCodes, 'INSIDER_TRADING'] },
      };
      const msg = '🚨 ถูก ก.ล.ต. ตรวจสอบจับได้ข้อหา Insider Trading! โดนปรับและเสียประวัติ';
      onUpdateState(withUltimateData(withRecord, data, msg, 'law'), msg);
    }
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="flex items-center justify-between rounded-2xl bg-emerald-50 p-3 dark:bg-emerald-950/40">
        <div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">มูลค่าพอร์ตลงทุนรวม</div>
          <div className="text-base font-extrabold text-emerald-700 dark:text-emerald-300">฿{totalPortfolioTHB.toLocaleString()}</div>
        </div>
        <div className="flex items-center gap-1">
          {[10000, 100000, 1000000].map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => setInvestAmount(amt)}
              className={`rounded-lg px-2 py-1 text-[11px] font-bold ${
                investAmount === amt ? 'bg-emerald-600 text-white' : 'bg-white text-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              {amt >= 1000000 ? '1M' : `${amt / 1000}K`}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        {MARKET_ASSETS.map((a) => {
          const price = data.marketPrices[a.id] ?? a.basePrice;
          const units = data.portfolio[a.id] ?? 0;
          const holdingVal = Math.round(units * price);
          const diffPct = Math.round(((price - a.basePrice) / a.basePrice) * 100);
          return (
            <div key={a.id} className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xl">{a.icon}</span>
                  <div>
                    <div className="font-bold">{a.nameTH}</div>
                    <div className="text-[11px] text-slate-500">
                      ราคา ฿{price.toLocaleString()}{' '}
                      <span className={diffPct >= 0 ? 'text-emerald-600' : 'text-rose-500'}>
                        ({diffPct >= 0 ? `+${diffPct}%` : `${diffPct}%`})
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => buyAsset(a.id)}
                    className="rounded-lg bg-emerald-600 px-2.5 py-1.5 font-bold text-white hover:bg-emerald-700"
                  >
                    ซื้อ
                  </button>
                  {holdingVal > 0 && (
                    <button
                      type="button"
                      onClick={() => sellAllAsset(a.id)}
                      className="rounded-lg bg-rose-600 px-2.5 py-1.5 font-bold text-white hover:bg-rose-700"
                    >
                      ขายทั้งหมด
                    </button>
                  )}
                </div>
              </div>
              {holdingVal > 0 && (
                <div className="mt-1.5 text-[11px] font-semibold text-sky-600 dark:text-sky-400">
                  ถือครองอยู่: ฿{holdingVal.toLocaleString()} ({units.toFixed(3)} หน่วย)
                </div>
              )}
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={insiderTrade}
        className="w-full rounded-xl border border-amber-300 bg-amber-50 p-3 text-left hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/40"
      >
        <div className="font-bold text-amber-800 dark:text-amber-300">🤫 Insider Trading (ลงทุน ฿200,000)</div>
        <div className="text-[11px] text-slate-600 dark:text-slate-400">ใช้ข้อมูลวงในลุ้นกำไร ฿450K–฿950K (เสี่ยงโดน ก.ล.ต. จับ!)</div>
      </button>
    </div>
  );
}

/** 2. อาณาจักรลับ: ตลาดมืด & พิพิธภัณฑ์, ลัทธิ, หน่วยสายลับ, สวนสัตว์, เจ้าของบ่อนคาสิโน */
export function EmpirePanel({ state, onUpdateState }: PanelProps) {
  const data = getUltimateData(state);
  const surname = state.people[state.protagonistId]?.lastNameTH ?? 'ตระกูล';
  const [section, setSection] = useState<'blackmarket' | 'cult' | 'agency' | 'zoo' | 'casino'>('blackmarket');

  const buyAndRun = (cost: number, desc: string, apply: (paidState: GameState) => { next: GameState; msg: string }) => {
    const paid = payFromBankFirst(state, cost, desc);
    if (!paid.ok) {
      onUpdateState(state, `เงินไม่เพียงพอ (ต้องการ ฿${cost.toLocaleString()})`);
      return;
    }
    const { next, msg } = apply(paid.state);
    onUpdateState(next, msg);
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="flex gap-1 overflow-x-auto pb-1">
        {(
          [
            ['blackmarket', '🏛️ ตลาดมืด/พิพิธภัณฑ์'],
            ['cult', '🔮 ลัทธิ'],
            ['agency', '🕵️ สายลับ'],
            ['zoo', '🦁 สวนสัตว์'],
            ['casino', '🎰 เจ้าของบ่อน'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSection(id)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${
              section === id ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-900' : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {section === 'blackmarket' && (
        <div className="space-y-2">
          {!data.museum.active ? (
            <button
              type="button"
              onClick={() =>
                buyAndRun(5_000_000, 'เปิดพิพิธภัณฑ์ส่วนตัว', (s) => {
                  const msg = '🏛️ เปิดพิพิธภัณฑ์ส่วนตัวเรียบร้อยแล้ว! จัดแสดงของหายากเก็บค่าเข้าชมทุกปี';
                  return { next: withUltimateData(s, { ...data, museum: { ...data.museum, active: true } }, msg, 'finance'), msg };
                })
              }
              className="w-full rounded-xl bg-amber-600 p-3 text-left font-bold text-white hover:bg-amber-700"
            >
              🏛️ เปิดพิพิธภัณฑ์ส่วนตัว (฿5,000,000)
              <div className="text-[11px] font-normal text-amber-100">จัดแสดงของหายากเก็บค่าเข้าชม 6% ของมูลค่าสมบัติทุกปี</div>
            </button>
          ) : (
            <div className="rounded-xl bg-amber-50 p-3 font-semibold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              🏛️ พิพิธภัณฑ์เปิดให้บริการแล้ว • จัดแสดง {data.museum.items.length} ชิ้น
            </div>
          )}

          <button
            type="button"
            onClick={() =>
              buyAndRun(350_000, 'ประมูลตู้เก็บของร้าง', (s) => {
                if (rollChance(0.55)) {
                  const tpl = BLACK_MARKET_ITEMS[randInt(0, BLACK_MARKET_ITEMS.length - 1)]!;
                  const val = randInt(600_000, 3_500_000);
                  const item = { id: uniqueId('bm'), nameTH: tpl.nameTH, icon: tpl.icon, valueTHB: val };
                  const msg = `📦 แจ็กพอต! เปิดตู้เก็บของร้างเจอ ${item.icon} ${item.nameTH} (มูลค่า ฿${val.toLocaleString()})`;
                  return {
                    next: withUltimateData(s, { ...data, museum: { ...data.museum, items: [item, ...data.museum.items] } }, msg, 'finance'),
                    msg,
                  };
                }
                const msg = '📦 เปิดตู้เก็บของร้างเจอแต่ลังเปล่าและเฟอร์นิเจอร์เก่า';
                return { next: withUltimateData(s, data, msg, 'activity'), msg };
              })
            }
            className="w-full rounded-xl border border-slate-200 bg-white p-3 text-left hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800"
          >
            <div className="font-bold">📦 ประมูลตู้เก็บของร้าง (฿350,000)</div>
            <div className="text-[11px] text-slate-500">ลุ้นเจอของหายากมูลค่าหลักล้านหรือขยะ!</div>
          </button>

          <button
            type="button"
            onClick={() =>
              buyAndRun(3_000_000, 'ประมูลของหายากตลาดมืด', (s) => {
                const tpl = BLACK_MARKET_ITEMS[randInt(0, BLACK_MARKET_ITEMS.length - 1)]!;
                const item = { id: uniqueId('bm'), nameTH: tpl.nameTH, icon: tpl.icon, valueTHB: tpl.valueTHB };
                const msg = `🔨 ชนะการประมูลตลาดมืด ได้รับ ${item.icon} ${item.nameTH} (มูลค่า ฿${item.valueTHB.toLocaleString()})!`;
                return {
                  next: withUltimateData(s, { ...data, museum: { ...data.museum, items: [item, ...data.museum.items] } }, msg, 'finance'),
                  msg,
                };
              })
            }
            className="w-full rounded-xl border border-purple-300 bg-purple-50 p-3 text-left hover:bg-purple-100 dark:border-purple-800 dark:bg-purple-950/40"
          >
            <div className="font-bold text-purple-800 dark:text-purple-200">🔨 ประมูลของหายากตลาดมืด (฿3,000,000)</div>
            <div className="text-[11px] text-slate-600 dark:text-slate-400">ซื้อสมบัติล้ำค่าเพื่อจัดแสดงหรือขายทำกำไร</div>
          </button>

          {data.museum.items.length > 0 && (
            <div className="space-y-1.5 pt-1">
              <div className="font-bold text-slate-500">สมบัติในคลัง ({data.museum.items.length} ชิ้น)</div>
              {data.museum.items.map((it) => (
                <div key={it.id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-700 dark:bg-slate-800">
                  <div>
                    <div className="font-bold">{it.icon} {it.nameTH}</div>
                    <div className="text-[11px] text-emerald-600">มูลค่า ฿{it.valueTHB.toLocaleString()}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const nextItems = data.museum.items.filter((x) => x.id !== it.id);
                      const nextState = addToBank(state, it.valueTHB);
                      const msg = `💰 ขาย ${it.nameTH} ได้เงินเข้าบัญชี ฿${it.valueTHB.toLocaleString()}`;
                      onUpdateState(withUltimateData(nextState, { ...data, museum: { ...data.museum, items: nextItems } }, msg, 'finance'), msg);
                    }}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white"
                  >
                    ขาย
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {section === 'cult' && (
        <div className="space-y-2">
          {!data.cult.active ? (
            <button
              type="button"
              onClick={() =>
                buyAndRun(1_000_000, 'ก่อตั้งลัทธิส่วนตัว', (s) => {
                  const nameTH = `ลัทธิแสงแห่ง${surname}`;
                  const msg = `🔮 ก่อตั้ง ${nameTH} พร้อมสาวกกลุ่มแรก 50 คน!`;
                  return { next: withUltimateData(s, { ...data, cult: { active: true, nameTH, followers: 50 } }, msg, 'meta'), msg };
                })
              }
              className="w-full rounded-xl bg-purple-600 p-3 text-left font-bold text-white hover:bg-purple-700"
            >
              🔮 ก่อตั้งลัทธิส่วนตัว (฿1,000,000)
              <div className="text-[11px] font-normal text-purple-100">รวบรวมสาวก เก็บเงินบริจาครายปี และจัดพิธีกรรมรับเงินก้อนโต</div>
            </button>
          ) : (
            <>
              <div className="rounded-xl bg-purple-50 p-3 dark:bg-purple-950/40">
                🔮 <b>{data.cult.nameTH}</b> • สาวก <b>{data.cult.followers.toLocaleString()} คน</b> (บริจาคอัตโนมัติ ~฿{(data.cult.followers * 1200).toLocaleString()}/ปี)
              </div>
              <button
                type="button"
                onClick={() => {
                  const add = randInt(40, 220);
                  const msg = `📢 เผยแผ่คำสอนได้สาวกเพิ่ม +${add} คน!`;
                  onUpdateState(withUltimateData(state, { ...data, cult: { ...data.cult, followers: data.cult.followers + add } }, msg, 'meta'), msg);
                }}
                className="w-full rounded-xl bg-indigo-600 p-3 text-left font-bold text-white hover:bg-indigo-700"
              >
                📢 เผยแผ่คำสอนหาสาวกใหม่ (+40 ถึง +220 คน)
              </button>
              <button
                type="button"
                onClick={() => {
                  const don = data.cult.followers * randInt(1000, 3000);
                  const nextState = addToBank(state, don);
                  const msg = `🕯️ จัดพิธีกรรมศักดิ์สิทธิ์ รับเงินบริจาคพิเศษเข้าบัญชี +฿${don.toLocaleString()}!`;
                  onUpdateState(withUltimateData(nextState, data, msg, 'finance'), msg);
                }}
                className="w-full rounded-xl bg-emerald-600 p-3 text-left font-bold text-white hover:bg-emerald-700"
              >
                🕯️ จัดพิธีกรรมศักดิ์สิทธิ์ (รับเงินบริจาคก้อนโตทันที)
              </button>
            </>
          )}
        </div>
      )}

      {section === 'agency' && (
        <div className="space-y-2">
          {!data.agency.active ? (
            <button
              type="button"
              onClick={() =>
                buyAndRun(3_000_000, 'ก่อตั้งหน่วยข่าวกรองลับ', (s) => {
                  const nameTH = `${surname} Intelligence`;
                  const msg = `🕵️ ก่อตั้งหน่วยสายลับ ${nameTH} พร้อมเอเจนต์ 2 คน!`;
                  return { next: withUltimateData(s, { ...data, agency: { active: true, nameTH, agents: 2 } }, msg, 'meta'), msg };
                })
              }
              className="w-full rounded-xl bg-slate-800 p-3 text-left font-bold text-white hover:bg-slate-700"
            >
              🕵️ ก่อตั้งหน่วยข่าวกรองลับ (฿3,000,000)
              <div className="text-[11px] font-normal text-slate-300">รับสมัครสายลับและส่งทำภารกิจจารกรรมระดับโลก</div>
            </button>
          ) : (
            <>
              <div className="rounded-xl bg-slate-800 p-3 text-white">
                🕵️ หน่วย: <b>{data.agency.nameTH}</b> • เอเจนต์: <b>{data.agency.agents} คน</b> (โอกาสสำเร็จ {Math.min(90, 45 + data.agency.agents * 8)}%)
              </div>
              <button
                type="button"
                onClick={() =>
                  buyAndRun(400_000, 'รับสมัครสายลับเพิ่ม', (s) => {
                    const msg = '👤 รับสมัครเอเจนต์ฝีมือดีเข้าหน่วยเพิ่ม 1 คน';
                    return { next: withUltimateData(s, { ...data, agency: { ...data.agency, agents: data.agency.agents + 1 } }, msg, 'meta'), msg };
                  })
                }
                className="w-full rounded-xl bg-sky-600 p-3 text-left font-bold text-white hover:bg-sky-700"
              >
                👤 รับสมัครสายลับเพิ่ม (฿400,000)
              </button>
              <button
                type="button"
                onClick={() => {
                  const prob = Math.min(0.9, 0.45 + data.agency.agents * 0.08);
                  if (rollChance(prob)) {
                    const pay = randInt(1_500_000, 6_000_000);
                    const nextState = addToBank(state, pay);
                    const msg = `🎯 ภารกิจจารกรรมลับสำเร็จ! รับค่าจ้างเข้าบัญชี +฿${pay.toLocaleString()}`;
                    onUpdateState(withUltimateData(nextState, data, msg, 'finance'), msg);
                  } else {
                    const msg = '🚨 ภารกิจสายลับล้มเหลว เอเจนต์ต้องรีบถอนตัว!';
                    onUpdateState(withUltimateData(state, data, msg, 'meta'), msg);
                  }
                }}
                className="w-full rounded-xl bg-emerald-600 p-3 text-left font-bold text-white hover:bg-emerald-700"
              >
                🎯 ส่งทีมทำภารกิจจารกรรมลับ (ลุ้นค่าจ้าง ฿1.5M–฿6M)
              </button>
            </>
          )}
        </div>
      )}

      {section === 'zoo' && (
        <div className="space-y-2">
          {!data.zoo.active ? (
            <button
              type="button"
              onClick={() =>
                buyAndRun(4_000_000, 'เปิดสวนสัตว์ส่วนตัว', (s) => {
                  const nameTH = `สวนสัตว์${surname}`;
                  const msg = `🦁 เปิด ${nameTH} อย่างเป็นทางการ!`;
                  return { next: withUltimateData(s, { ...data, zoo: { active: true, nameTH, animals: [] } }, msg, 'finance'), msg };
                })
              }
              className="w-full rounded-xl bg-emerald-600 p-3 text-left font-bold text-white hover:bg-emerald-700"
            >
              🦁 เปิดสวนสัตว์ส่วนตัว (฿4,000,000)
              <div className="text-[11px] font-normal text-emerald-100">ซื้อสัตว์หายาก เพาะพันธุ์ และเก็บค่าตั๋วทุกปี</div>
            </button>
          ) : (
            <>
              <div className="rounded-xl bg-emerald-50 p-3 dark:bg-emerald-950/40">
                🦁 <b>{data.zoo.nameTH}</b> • สัตว์ในความดูแล <b>{data.zoo.animals.length} ตัว</b> (รายได้ ~฿
                {data.zoo.animals.reduce((s, a) => s + a.annualRevTHB, 0).toLocaleString()}/ปี)
              </div>
              {data.zoo.animals.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const parent = data.zoo.animals[randInt(0, data.zoo.animals.length - 1)]!;
                    const baby = { ...parent, id: uniqueId('zoo') };
                    const msg = `🥚 เพาะพันธุ์ลูก ${baby.icon} ${baby.nameTH} สำเร็จ! นักท่องเที่ยวแห่มาชมเพียบ`;
                    onUpdateState(withUltimateData(state, { ...data, zoo: { ...data.zoo, animals: [...data.zoo.animals, baby] } }, msg, 'meta'), msg);
                  }}
                  className="w-full rounded-xl bg-teal-600 p-2.5 font-bold text-white hover:bg-teal-700"
                >
                  🥚 เพาะพันธุ์สัตว์หายากฟรี!
                </button>
              )}
              {ZOO_ANIMALS.map((a) => (
                <div key={a.id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-700 dark:bg-slate-800">
                  <div>
                    <div className="font-bold">{a.icon} {a.nameTH}</div>
                    <div className="text-[11px] text-emerald-600">รายได้ค่าตั๋ว +฿{a.annualRevTHB.toLocaleString()}/ปี</div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      buyAndRun(a.priceTHB, `ซื้อ ${a.nameTH}`, (s) => {
                        const animal = { id: uniqueId('zoo'), nameTH: a.nameTH, annualRevTHB: a.annualRevTHB, icon: a.icon };
                        const msg = `${a.icon} นำเข้า ${a.nameTH} เข้าสู่สวนสัตว์!`;
                        return { next: withUltimateData(s, { ...data, zoo: { ...data.zoo, animals: [...data.zoo.animals, animal] } }, msg, 'finance'), msg };
                      })
                    }
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white"
                  >
                    ฿{(a.priceTHB / 1_000_000).toFixed(1)}M
                  </button>
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {section === 'casino' && (
        <div className="space-y-2">
          {!data.casino.active ? (
            <button
              type="button"
              onClick={() =>
                buyAndRun(10_000_000, 'ลงทุนเปิดคาสิโนหรู', (s) => {
                  const nameTH = `Grand ${surname} Casino`;
                  const msg = `🎰 เปิดคาสิโน ${nameTH} เรียบร้อย!`;
                  return { next: withUltimateData(s, { ...data, casino: { active: true, nameTH, edge: 5 } }, msg, 'finance'), msg };
                })
              }
              className="w-full rounded-xl bg-amber-600 p-3 text-left font-bold text-white hover:bg-amber-700"
            >
              🎰 ลงทุนเปิดบ่อนคาสิโนหรู (฿10,000,000)
              <div className="text-[11px] font-normal text-amber-100">บริหารกำไรและปรับอัตราได้เปรียบเจ้ามือ (House Edge) รับเงินทุกปี</div>
            </button>
          ) : (
            <>
              <div className="rounded-xl bg-amber-50 p-3 dark:bg-amber-950/40">
                🎰 <b>{data.casino.nameTH}</b> • House Edge: <b>{data.casino.edge}%</b> (กำไร ~฿{(data.casino.edge * 450000).toLocaleString()}/ปี)
              </div>
              <button
                type="button"
                disabled={data.casino.edge >= 15}
                onClick={() => {
                  const nextEdge = Math.min(15, data.casino.edge + 2);
                  const msg = `⚙️ ปรับ House Edge ของคาสิโนเป็น ${nextEdge}% (กำไรต่อปีเพิ่มขึ้น!)`;
                  onUpdateState(withUltimateData(state, { ...data, casino: { ...data.casino, edge: nextEdge } }, msg, 'finance'), msg);
                }}
                className="w-full rounded-xl bg-amber-500 p-3 font-bold text-white hover:bg-amber-600 disabled:opacity-50"
              >
                ⚙️ ปรับ House Edge เพิ่มขึ้น (+2% · สูงสุด 15%)
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/** 3. กิจกรรม Ultimate: Mind & Body, Social Media, Gambling (Blackjack + แข่งม้า + หวย), Crime */
export function UltimateActivitiesPanel({ state, onUpdateState }: PanelProps) {
  const data = getUltimateData(state);
  const age = state.people[state.protagonistId]?.age ?? 0;
  const [sub, setSub] = useState<'mindbody' | 'social' | 'gambling' | 'crime'>('mindbody');
  const [bjBet, setBjBet] = useState(5000);
  const [bjPlayer, setBjPlayer] = useState<number[]>([]);
  const [bjDealer, setBjDealer] = useState<number>(0);

  const drawCard = () => Math.min(10, randInt(1, 13)) || 10;
  const bjSum = bjPlayer.reduce((a, b) => a + b, 0);

  const startBlackjack = () => {
    const paid = payFromBankFirst(state, bjBet, 'เดิมพัน Blackjack');
    if (!paid.ok) {
      onUpdateState(state, `เงินไม่พอเดิมพัน ฿${bjBet.toLocaleString()}`);
      return;
    }
    onUpdateState(paid.state);
    setBjPlayer([drawCard(), drawCard()]);
    setBjDealer(drawCard());
  };

  const hitBlackjack = () => {
    const nextCards = [...bjPlayer, drawCard()];
    const sum = nextCards.reduce((a, b) => a + b, 0);
    if (sum > 21) {
      setBjPlayer([]);
      const msg = `🃏 Blackjack: แต้มทะลุ (${sum}) แพ้เสียเงิน ฿${bjBet.toLocaleString()}`;
      onUpdateState(withUltimateData(state, data, msg, 'finance'), msg);
    } else {
      setBjPlayer(nextCards);
    }
  };

  const standBlackjack = () => {
    let d = bjDealer;
    while (d < 17) d += drawCard();
    setBjPlayer([]);
    if (d > 21 || bjSum > d) {
      const win = bjBet * 2;
      const msg = `🃏 ชนะ Blackjack! (${bjSum} vs เจ้ามือ ${d}) รับเงินเข้าบัญชี +฿${win.toLocaleString()}`;
      onUpdateState(withUltimateData(addToBank(state, win), data, msg, 'finance'), msg);
    } else if (bjSum === d) {
      const msg = `🃏 เสมอ Blackjack (${bjSum}) คืนเงินเดิมพัน ฿${bjBet.toLocaleString()}`;
      onUpdateState(withUltimateData(addToBank(state, bjBet), data, msg, 'finance'), msg);
    } else {
      const msg = `🃏 แพ้ Blackjack (${bjSum} vs เจ้ามือ ${d})`;
      onUpdateState(withUltimateData(state, data, msg, 'finance'), msg);
    }
  };

  const runCrime = (name: string, successProb: number, minLoot: number, maxLoot: number, fine: number) => {
    if (rollChance(successProb)) {
      const loot = randInt(minLoot, maxLoot);
      const next = patchProtagonistStats(addToBank(state, loot), { conduct: -8, happiness: 5 });
      const msg = `🕶️ ${name}สำเร็จ! ได้เงิน ฿${loot.toLocaleString()}`;
      onUpdateState(withUltimateData(next, data, msg, 'law'), msg);
    } else {
      const payAmt = Math.min(fine, state.finance.bankBalanceTHB + state.finance.cashTHB);
      const paid = payFromBankFirst(state, payAmt, `ค่าปรับคดี${name}`);
      const next = patchProtagonistStats(paid.state, { conduct: -18, happiness: -15, stress: 20 });
      const withLaw: GameState = {
        ...next,
        law: { ...next.law, criminalRecordCodes: [...next.law.criminalRecordCodes, uniqueId('CRIME')] },
      };
      const msg = `🚨 โดนตำรวจจับข้อหา${name}! เสียค่าปรับ ฿${payAmt.toLocaleString()} และติดประวัติอาชญากรรม`;
      onUpdateState(withUltimateData(withLaw, data, msg, 'law'), msg);
    }
  };

  const postSocial = (platform: 'instagram' | 'tiktok' | 'youtube', label: string) => {
    const viral = rollChance(0.25);
    const gain = viral ? randInt(5000, 35000) : randInt(250, 2200);
    const nextSocial = { ...data.social, [platform]: data.social[platform] + gain };
    const nextState = patchProtagonistStats(state, { fame: viral ? 8 : 2, happiness: 3 });
    const msg = viral
      ? `🔥 คลิปบน ${label} เป็นไวรัล! ผู้ติดตามพุ่ง +${gain.toLocaleString()} คน!`
      : `📱 โพสต์คอนเทนต์บน ${label} ได้ผู้ติดตามเพิ่ม +${gain.toLocaleString()} คน`;
    onUpdateState(withUltimateData(nextState, { ...data, social: nextSocial }, msg, 'meta'), msg);
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="flex gap-1 overflow-x-auto pb-1">
        {(
          [
            ['mindbody', '🧘 พัฒนาตัวเอง'],
            ['social', '📱 โซเชียล'],
            ['gambling', '🎰 คาสิโน/พนัน'],
            ['crime', '🕶️ อาชญากรรม'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSub(id)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${
              sub === id ? 'bg-purple-600 text-white' : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {sub === 'mindbody' && (
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => {
              const cost = age >= 18 ? 1500 : 0;
              const paid = cost > 0 ? payFromBankFirst(state, cost, 'ค่าเข้าฟิตเนส') : { ok: true, state };
              if (!paid.ok) {
                onUpdateState(state, 'เงินไม่พอค่าเข้าฟิตเนส (฿1,500)');
                return;
              }
              const next = patchProtagonistStats(paid.state, { health: 8, looks: 4, stress: -5 });
              const msg = '🏋️ เข้าฟิตเนสออกกำลังกาย ร่างกายฟิตและดูดีขึ้น!';
              onUpdateState(withUltimateData(next, data, msg, 'health'), msg);
            }}
            className="w-full rounded-xl border border-slate-200 bg-white p-3 text-left hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800"
          >
            <div className="font-bold">🏋️ เข้าฟิตเนส ({age >= 18 ? '฿1,500' : 'ฟรี'})</div>
            <div className="text-[11px] text-slate-500">สุขภาพ +8%, เสน่ห์ +4%, ลดความเครียด</div>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = patchProtagonistStats(state, { happiness: 7, conduct: 5, stress: -10 });
              const msg = '🧘 นั่งสมาธิ จิตใจสงบ ความสุขและความประพฤติเพิ่มขึ้น';
              onUpdateState(withUltimateData(next, data, msg, 'health'), msg);
            }}
            className="w-full rounded-xl border border-slate-200 bg-white p-3 text-left hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800"
          >
            <div className="font-bold">🧘 นั่งสมาธิ (ฟรี)</div>
            <div className="text-[11px] text-slate-500">ความสุข +7%, ความประพฤติ +5%, ลดเครียด -10%</div>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = patchProtagonistStats(state, { smarts: 6, happiness: 2 });
              const msg = '📚 อ่านหนังสือเสริมความรู้ สติปัญญาเพิ่มขึ้น!';
              onUpdateState(withUltimateData(next, data, msg, 'activity'), msg);
            }}
            className="w-full rounded-xl border border-slate-200 bg-white p-3 text-left hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800"
          >
            <div className="font-bold">📚 อ่านหนังสือ (ฟรี)</div>
            <div className="text-[11px] text-slate-500">สติปัญญา +6%</div>
          </button>

          <button
            type="button"
            disabled={data.martialBelt >= MARTIAL_BELTS.length - 1}
            onClick={() => {
              const paid = payFromBankFirst(state, 20_000, 'เรียนศิลปะการต่อสู้');
              if (!paid.ok) {
                onUpdateState(state, 'เงินไม่พอค่าเรียนศิลปะการต่อสู้ (฿20,000)');
                return;
              }
              const nextBelt = Math.min(MARTIAL_BELTS.length - 1, data.martialBelt + 1);
              const next = patchProtagonistStats(paid.state, { health: 6, conduct: 4 });
              const msg = `🥋 เลื่อนขั้นศิลปะการต่อสู้เป็น ${MARTIAL_BELTS[nextBelt]}!`;
              onUpdateState(withUltimateData(next, { ...data, martialBelt: nextBelt }, msg, 'activity'), msg);
            }}
            className="w-full rounded-xl border border-slate-200 bg-white p-3 text-left hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800"
          >
            <div className="font-bold">🥋 เรียนศิลปะการต่อสู้ (฿20,000)</div>
            <div className="text-[11px] text-slate-500">ระดับปัจจุบัน: {MARTIAL_BELTS[data.martialBelt]}</div>
          </button>

          <button
            type="button"
            onClick={() => {
              const paid = payFromBankFirst(state, 15_000, 'หาหมอผี/สมุนไพรปริศนา');
              if (!paid.ok) {
                onUpdateState(state, 'เงินไม่พอค่าหาหมอผี (฿15,000)');
                return;
              }
              if (rollChance(0.5)) {
                const next = patchProtagonistStats(paid.state, { health: 18, happiness: 10 });
                const msg = '🔮 ยาสมุนไพรหมอผีได้ผลปาฏิหาริย์! สุขภาพดีขึ้นมาก';
                onUpdateState(withUltimateData(next, data, msg, 'health'), msg);
              } else {
                const next = patchProtagonistStats(paid.state, { health: -15, happiness: -8 });
                const msg = '🔮 ยาหมอผีรสชาติสยอง! ท้องเสียหนัก สุขภาพลดลง';
                onUpdateState(withUltimateData(next, data, msg, 'health'), msg);
              }
            }}
            className="w-full rounded-xl border border-purple-200 bg-purple-50 p-3 text-left dark:border-purple-800 dark:bg-purple-950/30"
          >
            <div className="font-bold text-purple-800 dark:text-purple-200">🔮 หาหมอผี (Witch Doctor · ฿15,000)</div>
            <div className="text-[11px] text-slate-500">ยาสมุนไพรปริศนา ลุ้นสุขภาพพุ่งหรือพัง!</div>
          </button>

          {age >= 18 && (
            <button
              type="button"
              onClick={() => {
                const paid = payFromBankFirst(state, 180_000, 'ศัลยกรรมความงาม');
                if (!paid.ok) {
                  onUpdateState(state, 'เงินไม่พอค่าศัลยกรรม (฿180,000)');
                  return;
                }
                if (rollChance(0.8)) {
                  const next = patchProtagonistStats(paid.state, { looks: 22, happiness: 10 });
                  const msg = '💉 ศัลยกรรมความงามออกมาปังมาก! เสน่ห์พุ่ง +22%';
                  onUpdateState(withUltimateData(next, data, msg, 'health'), msg);
                } else {
                  const next = patchProtagonistStats(paid.state, { looks: -18, health: -10, happiness: -15 });
                  const msg = '💉 ศัลยกรรมเกิดข้อผิดพลาด! หน้าบวมและเสน่ห์ลดลง';
                  onUpdateState(withUltimateData(next, data, msg, 'health'), msg);
                }
              }}
              className="w-full rounded-xl border border-pink-200 bg-pink-50 p-3 text-left dark:border-pink-800 dark:bg-pink-950/30"
            >
              <div className="font-bold text-pink-800 dark:text-pink-200">💉 ศัลยกรรมความงาม (฿180,000)</div>
              <div className="text-[11px] text-slate-500">เพิ่มเสน่ห์อย่างมาก (มีโอกาส 20% ที่จะพลาด)</div>
            </button>
          )}
        </div>
      )}

      {sub === 'social' && (
        <div className="space-y-2">
          {age < 13 ? (
            <p className="rounded-xl bg-slate-100 p-3 text-slate-500 dark:bg-slate-800">ต้องอายุ 13 ปีขึ้นไปจึงจะเล่นโซเชียลมีเดียได้</p>
          ) : (
            <>
              <div className="rounded-xl bg-sky-50 p-3 dark:bg-sky-950/40">
                📱 ผู้ติดตามรวม: <b>{(data.social.instagram + data.social.tiktok + data.social.youtube).toLocaleString()} คน</b>
                <div className="text-[11px] text-slate-500">ผู้ติดตามตั้งแต่ 1,000 คนขึ้นไปรับรายได้โฆษณาเข้าบัญชีอัตโนมัติทุกปี</div>
              </div>
              {(
                [
                  ['instagram', '📸 Instagram', data.social.instagram],
                  ['tiktok', '🎵 TikTok', data.social.tiktok],
                  ['youtube', '▶️ YouTube', data.social.youtube],
                ] as const
              ).map(([key, label, count]) => (
                <div key={key} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800">
                  <div>
                    <div className="font-bold">{label}</div>
                    <div className="text-[11px] text-slate-500">{count.toLocaleString()} ผู้ติดตาม</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => postSocial(key, label)}
                    className="rounded-lg bg-sky-600 px-3 py-1.5 font-bold text-white hover:bg-sky-700"
                  >
                    โพสต์คอนเทนต์
                  </button>
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {sub === 'gambling' && (
        <div className="space-y-2.5">
          {age < 18 ? (
            <p className="rounded-xl bg-slate-100 p-3 text-slate-500 dark:bg-slate-800">ต้องอายุ 18 ปีขึ้นไปจึงจะเข้าคาสิโน/เสี่ยงโชคได้</p>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  const paid = payFromBankFirst(state, 800, 'ซื้อสลากกินแบ่งรัฐบาลชุดใหญ่');
                  if (!paid.ok) {
                    onUpdateState(state, 'เงินไม่พอซื้อสลาก (฿800)');
                    return;
                  }
                  const roll = randInt(1, 100) / 100;
                  if (roll < 0.01) {
                    const msg = '🎉 ถูกรางวัลที่ 1!! รับเงินเข้าบัญชี ฿6,000,000!!';
                    onUpdateState(withUltimateData(addToBank(paid.state, 6_000_000), data, msg, 'finance'), msg);
                  } else if (roll < 0.16) {
                    const msg = '🎟️ ถูกเลขท้าย 2 ตัว! รับเงินเข้าบัญชี ฿2,000';
                    onUpdateState(withUltimateData(addToBank(paid.state, 2000), data, msg, 'finance'), msg);
                  } else {
                    const msg = '🎟️ ซื้อสลากกินแบ่งรัฐบาล (ไม่ถูกรางวัล)';
                    onUpdateState(withUltimateData(paid.state, data, msg, 'finance'), msg);
                  }
                }}
                className="w-full rounded-xl border border-amber-300 bg-amber-50 p-3 text-left dark:border-amber-700 dark:bg-amber-950/30"
              >
                <div className="font-bold text-amber-800 dark:text-amber-200">🎟️ ซื้อลอตเตอรี่ชุด (฿800)</div>
                <div className="text-[11px] text-slate-500">ลุ้นรางวัลที่ 1 ฿6,000,000 หรือเลขท้าย 2 ตัว</div>
              </button>

              <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-bold">🃏 แบล็คแจ็ค (Blackjack)</span>
                  <div className="flex gap-1">
                    {[5000, 25000, 100000].map((b) => (
                      <button
                        key={b}
                        type="button"
                        onClick={() => setBjBet(b)}
                        className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                          bjBet === b ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-700'
                        }`}
                      >
                        {b / 1000}K
                      </button>
                    ))}
                  </div>
                </div>
                {bjPlayer.length === 0 ? (
                  <button type="button" onClick={startBlackjack} className="w-full rounded-lg bg-emerald-600 py-2 font-bold text-white hover:bg-emerald-700">
                    เริ่มแจกไพ่ (เดิมพัน ฿{bjBet.toLocaleString()})
                  </button>
                ) : (
                  <div className="space-y-2">
                    <div className="rounded-lg bg-slate-100 p-2 text-center dark:bg-slate-900">
                      แต้มของคุณ: <b className="text-emerald-600">{bjSum}</b> ({bjPlayer.join(' + ')}) · เจ้ามือหงาย: <b>{bjDealer}</b>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button type="button" onClick={hitBlackjack} className="rounded-lg bg-sky-600 py-2 font-bold text-white">
                        จั่วไพ่ (Hit)
                      </button>
                      <button type="button" onClick={standBlackjack} className="rounded-lg bg-amber-600 py-2 font-bold text-white">
                        หยุด (Stand)
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800">
                <div className="mb-2 font-bold">🏇 แข่งม้า (เดิมพัน ฿10,000 · ชนะรับ ฿35,000)</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {['🐎 สายฟ้าแลบ', '🐎 เจ้าพายุ', '🐎 มังกรทอง', '🐎 ลมกรด'].map((horse, idx) => (
                    <button
                      key={horse}
                      type="button"
                      onClick={() => {
                        const paid = payFromBankFirst(state, 10_000, `แทงม้า ${horse}`);
                        if (!paid.ok) {
                          onUpdateState(state, 'เงินไม่พอเดิมพันแข่งม้า (฿10,000)');
                          return;
                        }
                        const winner = randInt(0, 3);
                        if (winner === idx) {
                          const msg = `🏇 ${horse} เข้าเส้นชัยอันดับ 1! รับเงินเข้าบัญชี +฿35,000`;
                          onUpdateState(withUltimateData(addToBank(paid.state, 35_000), data, msg, 'finance'), msg);
                        } else {
                          const msg = `🏇 ${horse} แพ้การแข่งขัน เสียเดิมพัน ฿10,000`;
                          onUpdateState(withUltimateData(paid.state, data, msg, 'finance'), msg);
                        }
                      }}
                      className="rounded-lg bg-slate-100 py-2 font-semibold hover:bg-amber-100 dark:bg-slate-700 dark:hover:bg-slate-600"
                    >
                      {horse}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {sub === 'crime' && (
        <div className="space-y-2">
          {age < 12 ? (
            <p className="rounded-xl bg-slate-100 p-3 text-slate-500 dark:bg-slate-800">ต้องอายุ 12 ปีขึ้นไป</p>
          ) : (
            <>
              <button
                type="button"
                onClick={() => runCrime('ล้วงกระเป๋า', 0.65, 500, 3500, 5000)}
                className="w-full rounded-xl border border-slate-200 bg-white p-3 text-left hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-800"
              >
                <div className="font-bold">🖐️ ล้วงกระเป๋า</div>
                <div className="text-[11px] text-slate-500">โอกาสสำเร็จปานกลาง · ได้ ฿500–฿3,500</div>
              </button>
              <button
                type="button"
                onClick={() => runCrime('ย่องเบาขึ้นบ้าน', 0.52, 8000, 45000, 35000)}
                className="w-full rounded-xl border border-slate-200 bg-white p-3 text-left hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-800"
              >
                <div className="font-bold">🏠 ย่องเบาขึ้นบ้าน</div>
                <div className="text-[11px] text-slate-500">ได้ ฿8,000–฿45,000 (เสี่ยงโดนจับปรับสูง)</div>
              </button>
              <button
                type="button"
                onClick={() => runCrime('ขโมยรถยนต์', 0.42, 80000, 350000, 150000)}
                className="w-full rounded-xl border border-slate-200 bg-white p-3 text-left hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-800"
              >
                <div className="font-bold">🚗 ขโมยรถยนต์</div>
                <div className="text-[11px] text-slate-500">ได้ ฿80,000–฿350,000</div>
              </button>
              {age >= 18 && (
                <button
                  type="button"
                  onClick={() => runCrime('ปล้นธนาคาร', 0.25, 1_500_000, 8_000_000, 1_000_000)}
                  className="w-full rounded-xl border border-rose-300 bg-rose-50 p-3 text-left hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/40"
                >
                  <div className="font-bold text-rose-700 dark:text-rose-300">🏦 ปล้นธนาคาร (ความเสี่ยงสูงมาก!)</div>
                  <div className="text-[11px] text-slate-500">ลุ้น ฿1.5M–฿8M (โอกาสสำเร็จ 25%)</div>
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

/** 4. ลดหย่อนภาษี (บริจาค รพ./มูลนิธิ, กองทุน RMF/SSF/ThaiESG, Easy E-Receipt) & ฟอกเงิน (เสี่ยงโดน ปปง. จับ) */
export function TaxAndLaunderPanel({ state, onUpdateState }: PanelProps) {
  const data = getUltimateData(state);
  const deductions = getAnnualTaxDeductions(state);
  const yearCE = state.meta.calendarYearCE;
  const cfCash = computeAnnualCashFlowSummary(state, yearCE, 'personal_cash');
  const cfBank = computeAnnualCashFlowSummary(state, yearCE, 'bank_deposit');
  const assessable = Math.max(cfCash.taxableIncomeTHB, cfBank.taxableIncomeTHB);
  const taxEst = computeSimulatedThaiPIT(state, assessable);

  const [section, setSection] = useState<'deduct' | 'launder'>('deduct');
  const [launderAmt, setLaunderAmt] = useState(500_000);

  const recordDeduction = (
    field: keyof typeof deductions,
    costTHB: number,
    descTH: string,
    statDelta: { conduct?: number; happiness?: number } = {},
    alsoInvestInBond = false,
  ) => {
    const paid = payFromBankFirst(state, costTHB, descTH);
    if (!paid.ok) {
      onUpdateState(state, `เงินไม่เพียงพอ (ต้องการ ฿${costTHB.toLocaleString()})`);
      return;
    }
    let nextState = patchProtagonistStats(paid.state, statDelta);
    const nextDed = { ...deductions, [field]: deductions[field] + costTHB };
    nextState = {
      ...nextState,
      world: {
        ...nextState.world,
        flags: {
          ...nextState.world.flags,
          taxDeductionsCurrentYear: nextDed,
        },
      },
    };
    let nextUlt = data;
    if (alsoInvestInBond) {
      const bondPrice = data.marketPrices.bond ?? 1000;
      nextUlt = {
        ...data,
        portfolio: {
          ...data.portfolio,
          bond: (data.portfolio.bond ?? 0) + costTHB / bondPrice,
        },
      };
    }
    const msg = `🧾 ${descTH} ฿${costTHB.toLocaleString()} (บันทึกสิทธิ์ลดหย่อนภาษีปี พ.ศ. ${yearCE + 543} แล้ว)`;
    onUpdateState(withUltimateData(nextState, nextUlt, msg, 'finance'), msg);
  };

  const runLaunder = (method: {
    nameTH: string;
    feeRate: number;
    bustProb: number;
    shelterRatio: number;
  }) => {
    const paid = payFromBankFirst(state, launderAmt, `ฟอกเงินผ่าน${method.nameTH}`);
    if (!paid.ok) {
      onUpdateState(state, `เงินไม่พอสำหรับฟอกเงินยอด ฿${launderAmt.toLocaleString()}`);
      return;
    }
    if (rollChance(method.bustProb)) {
      const extraFine = Math.round(launderAmt * 0.5);
      const availAfter = paid.state.finance.bankBalanceTHB + paid.state.finance.cashTHB;
      const fined = payFromBankFirst(paid.state, Math.min(extraFine, availAfter), `ค่าปรับคดีฟอกเงิน (${method.nameTH})`);
      const priorRecords = fined.state.law.criminalRecordCodes.filter((c) => c.startsWith('MONEY_LAUNDERING')).length;
      const jailed = priorRecords >= 1 || launderAmt >= 5_000_000;
      const nextStats = patchProtagonistStats(fined.state, { conduct: -25, happiness: -20, stress: 25 });
      const withLaw: GameState = {
        ...nextStats,
        law: {
          ...nextStats.law,
          isIncarcerated: jailed ? true : nextStats.law.isIncarcerated,
          criminalRecordCodes: [...nextStats.law.criminalRecordCodes, uniqueId('MONEY_LAUNDERING')],
        },
      };
      const msg = jailed
        ? `🚨 ปปง. และตำรวจบุกจับคดีฟอกเงิน (${method.nameTH})! อายัดเงิน ฿${launderAmt.toLocaleString()} ปรับเพิ่ม และถูกคุมขัง!`
        : `🚨 ปปง. ตรวจพบเส้นทางการเงินผิดปกติ (${method.nameTH})! ถูกอายัดเงิน ฿${launderAmt.toLocaleString()} + ปรับเพิ่มและติดประวัติคดีฟอกเงิน`;
      onUpdateState(withUltimateData(withLaw, data, msg, 'law'), msg);
      return;
    }

    const returnedClean = Math.round(launderAmt * (1 - method.feeRate));
    const shelterAdded = Math.round(launderAmt * method.shelterRatio);
    let nextState = addToBank(paid.state, returnedClean);
    nextState = patchProtagonistStats(nextState, { conduct: -8, stress: 6 });
    const nextDed = {
      ...deductions,
      taxShelterLaunderedTHB: deductions.taxShelterLaunderedTHB + shelterAdded,
    };
    nextState = {
      ...nextState,
      world: {
        ...nextState.world,
        flags: {
          ...nextState.world.flags,
          taxDeductionsCurrentYear: nextDed,
        },
      },
    };
    const msg = `🧼 ฟอกเงินผ่าน${method.nameTH}สำเร็จ! เงินสะอาดเข้าบัญชี ฿${returnedClean.toLocaleString()} + ลดฐานภาษีเทียม ฿${shelterAdded.toLocaleString()}`;
    onUpdateState(withUltimateData(nextState, data, msg, 'finance'), msg);
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-800 dark:bg-emerald-950/40">
        <div className="font-bold text-emerald-800 dark:text-emerald-300">📊 สรุปภาษีเงินได้ปี พ.ศ. {yearCE + 543}</div>
        <div className="mt-1.5 grid grid-cols-2 gap-1 text-[11px]">
          <div>รายได้พึงประเมิน: <b>฿{taxEst.assessableIncomeTHB.toLocaleString()}</b></div>
          <div>ลดหย่อนรวม: <b className="text-emerald-700 dark:text-emerald-300">฿{taxEst.totalDeductionsTHB.toLocaleString()}</b></div>
          <div>เงินได้สุทธิ: <b>฿{taxEst.netTaxableIncomeTHB.toLocaleString()}</b></div>
          <div>ภาษีคาดการณ์: <b className="text-rose-600 dark:text-rose-400">฿{taxEst.taxOwedTHB.toLocaleString()}</b></div>
        </div>
        <div className="mt-1.5 flex flex-wrap gap-2 text-[10px] text-slate-600 dark:text-slate-400">
          <span>รพ./ศึกษา (2x): ฿{deductions.hospitalEduDonationTHB.toLocaleString()}</span>
          <span>มูลนิธิ (1x): ฿{deductions.charityDonationTHB.toLocaleString()}</span>
          <span>RMF/SSF: ฿{deductions.rmfSsfThaiEsgTHB.toLocaleString()}</span>
          <span>E-Receipt: ฿{deductions.easyEReceiptTHB.toLocaleString()}</span>
          {deductions.taxShelterLaunderedTHB > 0 && (
            <span className="text-amber-600">ลดฐานภาษี(เทา): ฿{deductions.taxShelterLaunderedTHB.toLocaleString()}</span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setSection('deduct')}
          className={`rounded-xl py-2 font-bold ${
            section === 'deduct' ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          🧾 ลดหย่อนภาษี (ถูกกฎหมาย)
        </button>
        <button
          type="button"
          onClick={() => setSection('launder')}
          className={`rounded-xl py-2 font-bold ${
            section === 'launder' ? 'bg-rose-600 text-white' : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          🧼 ฟอกเงิน (เสี่ยงโดนจับ!)
        </button>
      </div>

      {section === 'deduct' && (
        <div className="space-y-2">
          <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800">
            <div className="font-bold text-emerald-700 dark:text-emerald-300">🏥 บริจาคโรงพยาบาลรัฐ / สถานศึกษา (ลดหย่อน 2 เท่า!)</div>
            <div className="mb-2 text-[11px] text-slate-500">ลดหย่อนภาษีได้ 2 เท่าของยอดบริจาค (สูงสุด 10% ของเงินได้สุทธิ) + เพิ่มความประพฤติ</div>
            <div className="grid grid-cols-3 gap-1.5">
              {[5000, 20000, 100000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() =>
                    recordDeduction('hospitalEduDonationTHB', amt, 'บริจาคโรงพยาบาลรัฐ/การศึกษา', { conduct: 5, happiness: 4 })
                  }
                  className="rounded-lg bg-emerald-600 py-1.5 font-bold text-white hover:bg-emerald-700"
                >
                  ฿{amt.toLocaleString()}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800">
            <div className="font-bold text-sky-700 dark:text-sky-300">🙏 บริจาคมูลนิธิ / วัด / การกุศล (ลดหย่อน 1 เท่า)</div>
            <div className="mb-2 text-[11px] text-slate-500">ลดหย่อนภาษีได้ตามจริง (สูงสุด 10% ของเงินได้สุทธิ) + ได้บุญและเพิ่มความสุข</div>
            <div className="grid grid-cols-3 gap-1.5">
              {[2000, 10000, 50000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() =>
                    recordDeduction('charityDonationTHB', amt, 'บริจาคมูลนิธิ/การกุศล', { conduct: 4, happiness: 5 })
                  }
                  className="rounded-lg bg-sky-600 py-1.5 font-bold text-white hover:bg-sky-700"
                >
                  ฿{amt.toLocaleString()}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800">
            <div className="font-bold text-indigo-700 dark:text-indigo-300">📈 ซื้อกองทุนลดหย่อนภาษี RMF / SSF / ThaiESG</div>
            <div className="mb-2 text-[11px] text-slate-500">ลดหย่อนสูงสุด ฿500,000/ปี และยอดเงินเข้าพอร์ตพันธบัตร/กองทุนเพื่อออมระยะยาว</div>
            <div className="grid grid-cols-3 gap-1.5">
              {[20000, 100000, 300000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() =>
                    recordDeduction('rmfSsfThaiEsgTHB', amt, 'ซื้อกองทุนลดหย่อนภาษี RMF/SSF/ThaiESG', { happiness: 2 }, true)
                  }
                  className="rounded-lg bg-indigo-600 py-1.5 font-bold text-white hover:bg-indigo-700"
                >
                  ฿{amt.toLocaleString()}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800">
            <div className="font-bold text-amber-700 dark:text-amber-300">🛍️ ช้อปลดหย่อนภาษี (Easy E-Receipt)</div>
            <div className="mb-2 text-[11px] text-slate-500">ลดหย่อนตามจริงสูงสุด ฿50,000/ปี + เพิ่มความสุข</div>
            <div className="grid grid-cols-2 gap-1.5">
              {[10000, 50000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() =>
                    recordDeduction('easyEReceiptTHB', amt, 'ใช้สิทธิ์ช้อปลดหย่อนภาษี Easy E-Receipt', { happiness: 6 })
                  }
                  className="rounded-lg bg-amber-600 py-1.5 font-bold text-white hover:bg-amber-700"
                >
                  ฿{amt.toLocaleString()}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {section === 'launder' && (
        <div className="space-y-2.5">
          <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 dark:border-rose-800 dark:bg-rose-950/40">
            <div className="font-bold text-rose-700 dark:text-rose-300">⚠️ คำเตือน: การฟอกเงินผิดกฎหมาย!</div>
            <div className="text-[11px] text-slate-600 dark:text-slate-300">
              หาก ปปง. หรือกรมสรรพากรตรวจพบ จะถูกอายัดเงินทั้งหมด โดนปรับเพิ่ม 50% ติดประวัติอาชญากรรม และอาจถูกจำคุก!
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-slate-100 p-2.5 dark:bg-slate-800">
            <span className="font-bold">ยอดเงินที่ฟอก:</span>
            <div className="flex gap-1">
              {[100_000, 500_000, 2_000_000, 10_000_000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setLaunderAmt(amt)}
                  className={`rounded-lg px-2 py-1 text-[11px] font-bold ${
                    launderAmt === amt ? 'bg-rose-600 text-white' : 'bg-white text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                  }`}
                >
                  {amt >= 1_000_000 ? `${amt / 1_000_000}M` : `${amt / 1000}K`}
                </button>
              ))}
            </div>
          </div>

          {[
            {
              icon: '🏪',
              nameTH: 'ธุรกิจบังหน้า (ร้านอาหาร/คาร์แคร์)',
              feeRate: 0.15,
              bustProb: 0.18,
              shelterRatio: 0.65,
              desc: 'ค่าธรรมเนียม 15% · โอกาสโดนจับ 18% · ลดฐานภาษีเทียม 65%',
            },
            {
              icon: '🎨',
              nameTH: 'ประมูลงานศิลปะ/ของเก่า',
              feeRate: 0.1,
              bustProb: 0.25,
              shelterRatio: 0.8,
              desc: 'ค่าธรรมเนียม 10% · โอกาสโดนจับ 25% · ลดฐานภาษีเทียม 80%',
            },
            {
              icon: '🏝️',
              nameTH: 'บริษัทเปลือกนอก/นอมินีต่างประเทศ',
              feeRate: 0.2,
              bustProb: 0.12,
              shelterRatio: 0.9,
              desc: 'ค่าธรรมเนียม 20% · โอกาสโดนจับ 12% · ลดฐานภาษีเทียม 90%',
            },
          ].map((m) => (
            <button
              key={m.nameTH}
              type="button"
              onClick={() => runLaunder(m)}
              className="w-full rounded-xl border border-slate-200 bg-white p-3 text-left hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-800"
            >
              <div className="font-bold">
                {m.icon} {m.nameTH} (฿{launderAmt.toLocaleString()})
              </div>
              <div className="text-[11px] text-slate-500">{m.desc}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import { GameState } from '../domain/index.ts';
import { createNewLife, TurnProcessor } from '../engine/core/index.ts';
import { SaveManager } from '../persistence/SaveManager.ts';

export function ThaiLifeApp() {
  const [state, setState] = useState<GameState>(() => createNewLife());
  const [log, setLog] = useState<string[]>(['ยินดีต้อนรับสู่ Thai Life Simulator Milestone 6']);

  const protagonist = state.people[state.protagonistId];
  const age = protagonist?.age ?? 0;
  const health = protagonist?.stats.health ?? 0;
  const happiness = protagonist?.stats.happiness ?? 0;
  const smarts = protagonist?.stats.smarts ?? 0;
  const looks = protagonist?.stats.looks ?? 0;

  const handleNextTurn = () => {
    const processor = new TurnProcessor();
    const res = processor.startAnnualTurn(state);
    if (res.ok) {
      setState(res.state);
      const prot = res.state.people[res.state.protagonistId];
      setLog((prev) => [`[ปีที่ ${res.state.meta.calendarYearCE} อายุ ${prot?.age ?? 0}] ดำเนินรอบปีสำเร็จ`, ...prev.slice(0, 19)]);
    } else {
      setLog((prev) => [`ไม่สามารถดำเนินรอบปีได้: ${res.errorCode}`, ...prev.slice(0, 19)]);
    }
  };

  const handleSave = async () => {
    const manager = new SaveManager();
    await manager.saveCheckpoint('slot1', state);
    setLog((prev) => ['บันทึกเกมลง Slot 1 เรียบร้อยแล้ว', ...prev.slice(0, 19)]);
  };

  const handleLoad = async () => {
    const manager = new SaveManager();
    const loadedRes = await manager.loadAndRecoverSlot('slot1');
    if (loadedRes.status === 'ok' || loadedRes.status === 'migrated' || loadedRes.status === 'recovered_from_backup') {
      setState(loadedRes.state);
      setLog((prev) => ['โหลดเกมจาก Slot 1 เรียบร้อยแล้ว', ...prev.slice(0, 19)]);
    } else {
      setLog((prev) => ['ไม่พบเซฟใน Slot 1 หรือเกิดข้อผิดพลาด', ...prev.slice(0, 19)]);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-12">
      <header className="bg-teal-800 text-white p-4 shadow-md">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <h1 className="text-xl font-bold">🇹🇭 Thai Life Simulator (M6 Mobile-First UI)</h1>
          <div className="text-sm bg-teal-900 px-3 py-1 rounded">
            ปี {state.meta.calendarYearCE} | อายุ {age} ปี | เงิน {state.finance.cashTHB.toLocaleString()} บาท
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 space-y-4">
        {/* Character Status Card */}
        <div className="bg-white p-4 rounded-lg shadow border border-slate-200">
          <h2 className="text-lg font-semibold mb-2 text-teal-800">สถานะตัวละคร</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
            <div className="bg-slate-50 p-3 rounded border">
              <span className="block text-slate-500">สุขภาพ (Health)</span>
              <span className="text-lg font-bold text-emerald-600">{health}%</span>
            </div>
            <div className="bg-slate-50 p-3 rounded border">
              <span className="block text-slate-500">ความสุข (Happiness)</span>
              <span className="text-lg font-bold text-amber-600">{happiness}%</span>
            </div>
            <div className="bg-slate-50 p-3 rounded border">
              <span className="block text-slate-500">สติปัญญา (Smarts)</span>
              <span className="text-lg font-bold text-blue-600">{smarts}%</span>
            </div>
            <div className="bg-slate-50 p-3 rounded border">
              <span className="block text-slate-500">รูปร่างหน้าตา (Looks)</span>
              <span className="text-lg font-bold text-purple-600">{looks}%</span>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="bg-white p-4 rounded-lg shadow border border-slate-200 flex flex-wrap gap-3">
          <button
            onClick={handleNextTurn}
            className="px-5 py-2.5 bg-teal-600 text-white font-medium rounded-lg hover:bg-teal-700 shadow transition"
          >
            ⏭️ ดำเนินชีวิตปีถัดไป (+1 ปี)
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2.5 bg-slate-700 text-white font-medium rounded-lg hover:bg-slate-800 shadow transition"
          >
            💾 บันทึกเกม
          </button>
          <button
            onClick={handleLoad}
            className="px-4 py-2.5 bg-slate-600 text-white font-medium rounded-lg hover:bg-slate-700 shadow transition"
          >
            📂 โหลดเกม
          </button>
        </div>

        {/* Event / Activity Log */}
        <div className="bg-white p-4 rounded-lg shadow border border-slate-200">
          <h2 className="text-lg font-semibold mb-2 text-teal-800">บันทึกเหตุการณ์ (Life Log)</h2>
          <div className="bg-slate-950 text-slate-100 p-3 rounded font-mono text-xs h-48 overflow-y-auto space-y-1">
            {log.map((entry, idx) => (
              <div key={idx}>{entry}</div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

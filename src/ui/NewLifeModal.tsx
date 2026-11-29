import { useState } from 'react';
import type { GameMode } from '../domain/index.ts';
import type { CreateNewLifeOptions } from '../engine/core/index.ts';
import { LIFE_CHALLENGES, SCENARIO_LABELS, THAI_PROVINCES_77 } from '../engine/core/index.ts';

interface NewLifeModalProps {
  onStart: (options: CreateNewLifeOptions) => void;
  onClose?: () => void;
}

const THAI_REGION_TH: Record<string, string> = {
  bangkok: 'กรุงเทพมหานคร',
  central: 'ภาคกลาง',
  east: 'ภาคตะวันออก',
  northeast: 'ภาคตะวันออกเฉียงเหนือ',
  north: 'ภาคเหนือ',
  west: 'ภาคตะวันตก',
  south: 'ภาคใต้',
};

const SANDBOX_STATS = [
  ['happiness', 'ความสุข'],
  ['health', 'สุขภาพ'],
  ['smarts', 'ความฉลาด'],
  ['looks', 'หน้าตา'],
] as const;

export function NewLifeModal({ onStart, onClose }: NewLifeModalProps) {
  const [firstNameTH, setFirstNameTH] = useState('');
  const [lastNameTH, setLastNameTH] = useState('');
  const [genderIdentity, setGenderIdentity] = useState<'male' | 'female' | 'non_binary'>('male');
  const [provinceId, setProvinceId] = useState('TH-10');
  const [mode, setMode] = useState<GameMode>('normal');
  const [scenarioId, setScenarioId] = useState<'poverty' | 'homeless_start' | 'billionaire_heir'>('poverty');
  const [challengeId, setChallengeId] = useState<string>(LIFE_CHALLENGES[0].id);
  const [sandboxCash, setSandboxCash] = useState('');
  const [sandboxStats, setSandboxStats] = useState<Partial<Record<(typeof SANDBOX_STATS)[number][0], string>>>({});
  const [lifeSeed, setLifeSeed] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStart({
      firstNameTH: firstNameTH.trim() || undefined,
      lastNameTH: lastNameTH.trim() || undefined,
      genderIdentity,
      birthProvinceId: provinceId,
      mode,
      scenarioId: mode === 'scenario' ? scenarioId : null,
      challengeId: mode === 'challenge' ? challengeId : null,
      sandboxOverrides: mode === 'sandbox' ? {
        startingCashTHB: sandboxCash === '' ? undefined : Number(sandboxCash),
        stats: Object.fromEntries(Object.entries(sandboxStats).filter(([, value]) => value !== '')
          .map(([stat, value]) => [stat, Number(value)])),
      } : undefined,
      lifeSeed: lifeSeed.trim() || undefined,
    });
  };

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="max-h-[90dvh] w-full max-w-md space-y-3 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-teal-800 dark:text-teal-300">เริ่มต้นชีวิตใหม่ในประเทศไทย</h2>
          {onClose && (
            <button type="button" onClick={onClose} className="text-sm text-slate-500 hover:text-slate-800 dark:hover:text-slate-200">
              ปิด
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
            ชื่อ (เว้นว่างเพื่อสุ่ม)
            <input
              value={firstNameTH}
              onChange={(e) => setFirstNameTH(e.target.value)}
              placeholder="เช่น สมชาย"
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>
          <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
            นามสกุล (เว้นว่างเพื่อสุ่ม)
            <input
              value={lastNameTH}
              onChange={(e) => setLastNameTH(e.target.value)}
              placeholder="เช่น ใจดี"
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
            เพศสภาพ
            <select
              value={genderIdentity}
              onChange={(e) => setGenderIdentity(e.target.value as 'male' | 'female' | 'non_binary')}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="male">ชาย</option>
              <option value="female">หญิง</option>
              <option value="non_binary">นอนไบนารี</option>
            </select>
          </label>
          <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
            โหมดการเล่น
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as GameMode)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="normal">ปกติ (Normal)</option>
              <option value="scenario">สถานการณ์ (Scenario)</option>
              <option value="sandbox">แซนด์บ็อกซ์ (Sandbox)</option>
              <option value="challenge">ท้าทาย (Challenge)</option>
            </select>
          </label>
        </div>
        {mode === 'scenario' && (
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            สถานการณ์เริ่มต้น (Scenario)
            <select
              value={scenarioId}
              onChange={(e) => setScenarioId(e.target.value as 'poverty' | 'homeless_start' | 'billionaire_heir')}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {Object.entries(SCENARIO_LABELS).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        )}
        {mode === 'sandbox' && (
          <fieldset className="grid grid-cols-2 gap-2 text-xs">
            <legend className="font-semibold">ตั้งค่าเริ่มต้น (เว้นว่างเพื่อใช้ค่าปกติ)</legend>
            <label className="col-span-2">เงินสดเริ่มต้น (บาท)
              <input type="number" min={0} max={1_000_000_000} step={1} value={sandboxCash}
                onChange={(e) => setSandboxCash(e.target.value)}
                className="mt-1 block w-full rounded border border-slate-400 bg-transparent p-2" />
            </label>
            {SANDBOX_STATS.map(([stat, label]) => (
              <label key={stat}>{label} (0–100)
                <input type="number" min={0} max={100} step={1} value={sandboxStats[stat] ?? ''}
                  onChange={(e) => setSandboxStats({ ...sandboxStats, [stat]: e.target.value })}
                  className="mt-1 block w-full rounded border border-slate-400 bg-transparent p-2" />
              </label>
            ))}
          </fieldset>
        )}
        {mode === 'challenge' && (
          <label className="block text-xs">
            เลือกโจทย์ท้าทาย
            <select value={challengeId} onChange={(e) => setChallengeId(e.target.value)}
              className="mt-1 block w-full rounded border border-slate-400 bg-transparent p-2">
              {LIFE_CHALLENGES.map((challenge) => (
                <option key={challenge.id} value={challenge.id}>{challenge.titleTH} · {challenge.goalTH}</option>
              ))}
            </select>
            <span className="mt-1 block">เริ่มจากครอบครัวยากจน ปิด God Mode และการย้อนเวลา</span>
          </label>
        )}
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
          จังหวัดเกิด (77 จังหวัด)
          <select
            value={provinceId}
            onChange={(e) => setProvinceId(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            {THAI_PROVINCES_77.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nameTH} ({THAI_REGION_TH[p.region] ?? p.region})
              </option>
            ))}
          </select>
        </label>
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
          Seed (ไม่บังคับ สำหรับเล่นซ้ำแบบเดิม)
          <input
            value={lifeSeed}
            onChange={(e) => setLifeSeed(e.target.value)}
            placeholder="เว้นว่างเพื่อสุ่มอัตโนมัติ"
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </label>
        <button
          type="submit"
          className="w-full rounded-xl bg-teal-600 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700"
        >
          เริ่มชีวิตใหม่
        </button>
      </form>
    </div>
  );
}

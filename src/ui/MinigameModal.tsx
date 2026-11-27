import { useEffect, useState } from 'react';
import type { MinigameType } from '../domain/index.ts';

interface MinigameModalProps {
  minigameId: MinigameType;
  nameTH: string;
  onFinish: (score: number, autoResolve: boolean) => void;
  onCancel: () => void;
}

const QUIZ_BANK: Record<string, { q: string; options: string[]; answer: number }> = {
  exam_memory_quiz: {
    q: 'ปี พ.ศ. 2568 ตรงกับปี ค.ศ. ใด?',
    options: ['2024', '2025', '2026', '2023'],
    answer: 1,
  },
  business_allocation_puzzle: {
    q: 'หากต้นทุนสินค้า 60 บาท ขาย 100 บาท อัตรากำไรขั้นต้นคือกี่เปอร์เซ็นต์?',
    options: ['25%', '40%', '60%', '50%'],
    answer: 1,
  },
  farming_weather_harvest: {
    q: 'ข้าวหอมมะลิไทยนิยมปลูกหลักในฤดูกาลใด?',
    options: ['ฤดูฝน (นาปี)', 'กลางฤดูร้อนจัด', 'ฤดูหนาวจัดเท่านั้น', 'ปลูกได้เฉพาะในเรือนกระจก'],
    answer: 0,
  },
  debate_negotiation_logic: {
    q: 'หลักการเจรจาแบบ Win-Win มุ่งเน้นสิ่งใดเป็นสำคัญ?',
    options: ['กดราคาอีกฝ่ายให้ต่ำที่สุด', 'หาข้อตกลงที่ทั้งสองฝ่ายได้ประโยชน์ร่วมกัน', 'ยุติการคุยทันที', 'ไม่เปิดเผยข้อมูลใดๆ'],
    answer: 1,
  },
};

export function MinigameModal({ minigameId, nameTH, onFinish, onCancel }: MinigameModalProps) {
  const quiz = QUIZ_BANK[minigameId];
  const [pos, setPos] = useState(10);
  const [dir, setDir] = useState(1);

  useEffect(() => {
    if (quiz) return;
    const timer = setInterval(() => {
      setPos((p) => {
        const next = p + dir * 6;
        if (next >= 94) {
          setDir(-1);
          return 94;
        }
        if (next <= 6) {
          setDir(1);
          return 6;
        }
        return next;
      });
    }, 45);
    return () => clearInterval(timer);
  }, [dir, quiz]);

  const handleStopTiming = () => {
    const dist = Math.abs(pos - 50);
    const score = Math.max(20, Math.min(100, Math.round(100 - dist * 1.8)));
    onFinish(score, false);
  };

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-rose-700 dark:text-rose-300">🎮 {nameTH}</h2>
          <button type="button" onClick={onCancel} className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200">
            ปิด
          </button>
        </div>

        {quiz ? (
          <div className="space-y-3">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{quiz.q}</p>
            <div className="space-y-2">
              {quiz.options.map((opt, idx) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => onFinish(idx === quiz.answer ? 95 : 40, false)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left text-sm hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-rose-950"
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-xs text-slate-600 dark:text-slate-400">กดปุ่ม "หยุด!" ให้ตรงโซนสีเขียวตรงกลางเพื่อทำคะแนนสูงสุด</p>
            <div className="relative h-8 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div className="absolute inset-y-0 left-[40%] w-[20%] bg-emerald-400/70" />
              <div
                className="absolute inset-y-0 w-3 -translate-x-1/2 rounded-full bg-rose-600 shadow"
                style={{ left: `${pos}%` }}
              />
            </div>
            <button
              type="button"
              onClick={handleStopTiming}
              className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
            >
              หยุด!
            </button>
          </div>
        )}

        <div className="border-t border-slate-200 pt-2 text-right dark:border-slate-800">
          <button
            type="button"
            onClick={() => onFinish(75, true)}
            className="text-xs font-medium text-slate-500 underline hover:text-slate-800 dark:hover:text-slate-200"
          >
            ข้ามอัตโนมัติ (Auto-resolve 75 คะแนน)
          </button>
        </div>
      </div>
    </div>
  );
}

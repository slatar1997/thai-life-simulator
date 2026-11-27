import { useEffect, useRef, useState } from 'react';
import type { MinigameType } from '../domain/index.ts';

interface MinigameModalProps {
  minigameId: MinigameType;
  nameTH: string;
  onFinish: (score: number, autoResolve: boolean) => void;
  onCancel: () => void;
}

interface QuizQuestion {
  q: string;
  options: string[];
  answer: number;
}

const QUIZ_BANK: Record<string, readonly QuizQuestion[]> = {
  exam_memory_quiz: [
    {
      q: 'ปี พ.ศ. 2568 ตรงกับปี ค.ศ. ใด?',
      options: ['2024', '2025', '2026', '2023'],
      answer: 1,
    },
    {
      q: 'ประเทศไทยมีทั้งหมดกี่จังหวัด (รวมกรุงเทพมหานคร)?',
      options: ['75 จังหวัด', '76 จังหวัด', '77 จังหวัด', '78 จังหวัด'],
      answer: 2,
    },
    {
      q: 'แม่น้ำสายหลักที่ไหลผ่านกรุงเทพมหานครคือแม่น้ำใด?',
      options: ['แม่น้ำโขง', 'แม่น้ำเจ้าพระยา', 'แม่น้ำมูล', 'แม่น้ำตาปี'],
      answer: 1,
    },
  ],
  business_allocation_puzzle: [
    {
      q: 'หากต้นทุนสินค้า 60 บาท ขาย 100 บาท อัตรากำไรขั้นต้นคือกี่เปอร์เซ็นต์?',
      options: ['25%', '40%', '60%', '50%'],
      answer: 1,
    },
    {
      q: 'ค่าใช้จ่ายใดต่อไปนี้จัดเป็น "ต้นทุนคงที่" (Fixed Cost) ของร้านอาหาร?',
      options: ['ค่าวัตถุดิบสดตามยอดขาย', 'ค่าเช่าตึกต่อเดือน', 'ค่ากล่องบรรจุภัณฑ์ตามออเดอร์', 'ค่าน้ำมันส่งอาหารรายเที่ยว'],
      answer: 1,
    },
    {
      q: 'หากยอดขายต่อเดือน 200,000 บาท และต้นทุนรวม 150,000 บาท กำไรสุทธิก่อนภาษีคือเท่าใด?',
      options: ['30,000 บาท', '50,000 บาท', '75,000 บาท', '150,000 บาท'],
      answer: 1,
    },
  ],
  farming_weather_harvest: [
    {
      q: 'ข้าวหอมมะลิไทยนิยมปลูกหลักในฤดูกาลใด?',
      options: ['ฤดูฝน (นาปี)', 'กลางฤดูร้อนจัด', 'ฤดูหนาวจัดเท่านั้น', 'ปลูกได้เฉพาะในเรือนกระจก'],
      answer: 0,
    },
    {
      q: 'การทำเกษตรแบบผสมผสานช่วยลดความเสี่ยงด้านใดได้ดีที่สุด?',
      options: ['ราคาพืชผลตกต่ำจากพืชเชิงเดี่ยว', 'ความสูงของพื้นที่เพาะปลูก', 'ระยะทางไปสนามบิน', 'อัตราแลกเปลี่ยนเงินตราต่างประเทศ'],
      answer: 0,
    },
    {
      q: 'เมื่อคาดการณ์ว่าจะมีพายุฝนตกหนักช่วงใกล้เก็บเกี่ยว เกษตรกรควรเตรียมรับมืออย่างไร?',
      options: ['ขุดร่องระบายน้ำและวางแผนเก็บเกี่ยวล่วงหน้า', 'เติมน้ำเข้าแปลงให้เต็มตลอดเวลา', 'หว่านปุ๋ยเคมีเพิ่มสามเท่าทันที', 'ปล่อยผลผลิตทิ้งไว้กลางแจ้งโดยไม่ป้องกัน'],
      answer: 0,
    },
  ],
  debate_negotiation_logic: [
    {
      q: 'หลักการเจรจาแบบ Win-Win มุ่งเน้นสิ่งใดเป็นสำคัญ?',
      options: ['กดราคาอีกฝ่ายให้ต่ำที่สุด', 'หาข้อตกลงที่ทั้งสองฝ่ายได้ประโยชน์ร่วมกัน', 'ยุติการคุยทันที', 'ไม่เปิดเผยข้อมูลใดๆ'],
      answer: 1,
    },
    {
      q: 'ในการโต้วาทีเชิงสร้างสรรค์ ข้อโต้แย้งที่น่าเชื่อถือที่สุดควรอ้างอิงสิ่งใด?',
      options: ['การโจมตีตัวบุคคล', 'ข้อมูลและหลักฐานที่ตรวจสอบได้', 'การพูดเสียงดังกลบอีกฝ่าย', 'การเปลี่ยนประเด็นหนีคำถาม'],
      answer: 1,
    },
    {
      q: 'BATNA ในการเจรจาต่อรองหมายถึงข้อใด?',
      options: ['ทางเลือกที่ดีที่สุดหากเจรจาไม่สำเร็จ', 'ราคาที่ต่ำที่สุดที่คู่แข่งเสนอ', 'ระยะเวลาพักการประชุม', 'จำนวนผู้เข้าร่วมห้องประชุม'],
      answer: 0,
    },
  ],
};

const quizCursorByType: Record<string, number> = {};

function pickRotatingQuiz(minigameId: string): QuizQuestion | null {
  const pool = QUIZ_BANK[minigameId];
  if (!pool || pool.length === 0) return null;
  const idx = quizCursorByType[minigameId] ?? 0;
  quizCursorByType[minigameId] = (idx + 1) % pool.length;
  return pool[idx]!;
}

export function MinigameModal({ minigameId, nameTH, onFinish, onCancel }: MinigameModalProps) {
  const [quiz] = useState<QuizQuestion | null>(() => pickRotatingQuiz(minigameId));
  const [pos, setPos] = useState(10);
  const dirRef = useRef(1);

  useEffect(() => {
    if (quiz) return;
    dirRef.current = 1;
    const timer = setInterval(() => {
      setPos((p) => {
        const next = p + dirRef.current * 6;
        if (next >= 94) {
          dirRef.current = -1;
          return 94;
        }
        if (next <= 6) {
          dirRef.current = 1;
          return 6;
        }
        return next;
      });
    }, 45);
    return () => clearInterval(timer);
  }, [quiz]);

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

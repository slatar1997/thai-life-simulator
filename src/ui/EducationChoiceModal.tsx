import { useMemo, useState } from 'react';
import {
  EDUCATION_PROGRAM_BY_ID,
  THAI_UNIVERSITIES,
  universityOffersProgram,
  THAI_UNIVERSITY_BY_ID,
  UNIVERSITY_TIER_LABELS,
  type UniversityTierId,
} from '../data/education/index.ts';
import type { EducationMilestonePrompt } from '../engine/education/index.ts';

export type TuitionFundingMode = 'family' | 'loan_scholarship' | 'self';

interface EducationChoiceModalProps {
  prompt: EducationMilestonePrompt;
  cashTHB: number;
  errorTH: string | null;
  onSelectProgram: (programId: string, funding: TuitionFundingMode, universityId?: string) => void;
  onSkip: () => void;
}

export function EducationChoiceModal({
  prompt,
  cashTHB,
  errorTH,
  onSelectProgram,
  onSkip,
}: EducationChoiceModalProps) {
  const hasPaidOption = prompt.options.some((o) => o.tuitionTHB > 0);
  const hasLoanOption = prompt.options.some((o) => o.supportsLoan);
  const isUniversityMilestone =
    prompt.milestoneId === 'higher_education' || prompt.milestoneId === 'graduate_master';
  const hasVocationalOption = useMemo(
    () =>
      prompt.options.some((opt) => {
        const prog = EDUCATION_PROGRAM_BY_ID.get(opt.programId);
        return prog != null && prog.level !== 'bachelor' && prog.level !== 'master' && prog.level !== 'doctorate';
      }),
    [prompt.options],
  );

  const [funding, setFunding] = useState<TuitionFundingMode>('family');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [uniTier, setUniTier] = useState<UniversityTierId | 'all' | 'vocational'>('all');
  const [selectedUniId, setSelectedUniId] = useState<string>('uni_cu');

  const isVocationalMode = isUniversityMilestone && uniTier === 'vocational';
  const selectedUni = isUniversityMilestone && !isVocationalMode ? THAI_UNIVERSITY_BY_ID.get(selectedUniId) : undefined;
  const visibleUniversities = useMemo(
    () => (uniTier === 'all' || uniTier === 'vocational' ? THAI_UNIVERSITIES : THAI_UNIVERSITIES.filter((u) => u.tier === uniTier)),
    [uniTier],
  );

  // ขั้นตอน 1: กรองตามมหาวิทยาลัยที่เลือกก่อน (เฉพาะ ป.ตรี / ป.โท / ป.เอก ที่เปิดสอนจริง หรือเฉพาะสายอาชีวะ)
  const scopedOptions = useMemo(() => {
    if (!isUniversityMilestone) return prompt.options;
    if (isVocationalMode) {
      return prompt.options.filter((opt) => {
        const prog = EDUCATION_PROGRAM_BY_ID.get(opt.programId);
        return prog != null && prog.level !== 'bachelor' && prog.level !== 'master' && prog.level !== 'doctorate';
      });
    }
    if (!selectedUni) return prompt.options;
    return prompt.options.filter((opt) => {
      const prog = EDUCATION_PROGRAM_BY_ID.get(opt.programId);
      if (!prog) return false;
      if (prog.level !== 'bachelor' && prog.level !== 'master' && prog.level !== 'doctorate') return false;
      return universityOffersProgram(selectedUni, prog);
    });
  }, [prompt.options, isUniversityMilestone, isVocationalMode, selectedUni]);

  const categories = useMemo(() => {
    const seen = new Map<string, { id: string; label: string; count: number }>();
    for (const opt of scopedOptions) {
      if (!opt.categoryId || !opt.categoryLabelTH) continue;
      const prev = seen.get(opt.categoryId);
      if (prev) prev.count += 1;
      else seen.set(opt.categoryId, { id: opt.categoryId, label: opt.categoryLabelTH, count: 1 });
    }
    return [...seen.values()];
  }, [scopedOptions]);

  const effectiveCategory = selectedCategory !== 'all' && categories.some((c) => c.id === selectedCategory) ? selectedCategory : 'all';

  const filteredOptions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedOptions.filter((opt) => {
      if (effectiveCategory !== 'all' && opt.categoryId !== effectiveCategory) return false;
      if (q && !`${opt.labelTH} ${opt.descriptionTH} ${opt.categoryLabelTH ?? ''}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [scopedOptions, effectiveCategory, searchQuery]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edu-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
    >
      <div className="max-h-[90vh] w-full max-w-lg space-y-3 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div>
          <h2 id="edu-modal-title" className="text-lg font-bold text-rose-700 dark:text-rose-300">
            {prompt.titleTH}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{prompt.subtitleTH}</p>
        </div>

        {/* เลือกมหาวิทยาลัยไทย (แสดงเฉพาะคณะ ป.ตรี/โท/เอก ที่เปิดสอนจริง · หรือสลับไปสายอาชีวะ ปวส.) */}
        {isUniversityMilestone && (
          <div className="space-y-2 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 text-xs dark:border-indigo-800 dark:bg-indigo-950/30">
            <div className="font-bold text-indigo-800 dark:text-indigo-200">
              {isVocationalMode
                ? '🔧 สายอาชีวะ (ปวส.) — ไม่ต้องเลือกมหาวิทยาลัย'
                : '🏛️ เลือกมหาวิทยาลัย (แสดงเฉพาะ ป.ตรี/โท/เอก ที่คณะเปิดสอนจริง)'}
            </div>
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => {
                  setUniTier('all');
                  setSelectedCategory('all');
                }}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  uniTier === 'all' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                ทั้งหมด ({THAI_UNIVERSITIES.length})
              </button>
              {(Object.entries(UNIVERSITY_TIER_LABELS) as Array<[UniversityTierId, string]>).map(([tierId, label]) => (
                <button
                  key={tierId}
                  type="button"
                  onClick={() => {
                    setUniTier(tierId);
                    setSelectedCategory('all');
                    const first = THAI_UNIVERSITIES.find((u) => u.tier === tierId);
                    if (first) setSelectedUniId(first.id);
                  }}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    uniTier === tierId ? 'bg-indigo-600 text-white' : 'bg-white text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
              {hasVocationalOption && (
                <button
                  type="button"
                  onClick={() => {
                    setUniTier('vocational');
                    setSelectedCategory('all');
                  }}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    uniTier === 'vocational' ? 'bg-amber-600 text-white' : 'bg-white text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  🔧 สายอาชีวะ (ปวส.)
                </button>
              )}
            </div>
            {!isVocationalMode && (
              <select
                aria-label="เลือกมหาวิทยาลัย"
                value={selectedUniId}
                onChange={(e) => {
                  setSelectedUniId(e.target.value);
                  setSelectedCategory('all');
                }}
                className="w-full rounded-xl border border-indigo-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 dark:border-indigo-700 dark:bg-slate-900 dark:text-white"
              >
                {visibleUniversities.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nameTH} ({u.provinceTH} · เปิด {u.majors.length} คณะ)
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        {hasPaidOption && prompt.milestoneId !== 'preschool' && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-950">
            <div className="mb-1.5 font-semibold text-slate-700 dark:text-slate-300">
              วิธีชำระค่าเล่าเรียน (เงินสดคุณ: ฿{cashTHB.toLocaleString()})
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setFunding('family')}
                className={`rounded-lg px-2.5 py-1 font-medium ${
                  funding === 'family'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                👨‍👩‍👧 ผู้ปกครอง/รัฐสนับสนุน
              </button>
              {hasLoanOption && (
                <button
                  type="button"
                  onClick={() => setFunding('loan_scholarship')}
                  className={`rounded-lg px-2.5 py-1 font-medium ${
                    funding === 'loan_scholarship'
                      ? 'bg-sky-600 text-white'
                      : 'bg-white text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  🎓 ขอทุน + กู้ กยศ.
                </button>
              )}
              <button
                type="button"
                onClick={() => setFunding('self')}
                className={`rounded-lg px-2.5 py-1 font-medium ${
                  funding === 'self'
                    ? 'bg-amber-600 text-white'
                    : 'bg-white text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                💵 จ่ายเอง
              </button>
            </div>
          </div>
        )}

        {categories.length > 1 && (
          <div className="space-y-2">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาสายการเรียน คณะ หรือสาขา..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
            />
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  selectedCategory === 'all'
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                ทั้งหมด ({filteredOptions.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    selectedCategory === cat.id
                      ? 'bg-rose-600 text-white'
                      : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {errorTH && (
          <div className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
            {errorTH}
          </div>
        )}

        <div className="max-h-72 space-y-2 overflow-y-auto pr-0.5">
          {filteredOptions.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950">
              มหาวิทยาลัยที่เลือกไม่เปิดสอนสาขานี้ — ลองเลือกมหาวิทยาลัยอื่นด้านบน
            </div>
          ) : (
            filteredOptions.map((opt) => {
              const prog = EDUCATION_PROGRAM_BY_ID.get(opt.programId);
              const isUniProg = Boolean(prog && (prog.level === 'bachelor' || prog.level === 'master' || prog.level === 'doctorate'));
              const effectiveTuition = isUniProg && selectedUni ? Math.round(opt.tuitionTHB * selectedUni.tuitionMultiplier) : opt.tuitionTHB;
              return (
                <button
                  key={opt.programId}
                  type="button"
                  onClick={() => onSelectProgram(opt.programId, funding, isUniProg ? selectedUniId : undefined)}
                  className="w-full rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-2.5 text-left transition hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/50 dark:hover:bg-teal-900/60"
                >
                  <div className="flex items-center justify-between gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                    <span>{opt.labelTH}</span>
                    <span className="shrink-0 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                      {effectiveTuition === 0 ? 'ฟรี' : `฿${effectiveTuition.toLocaleString()}/เทอม`}
                    </span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                    {isUniProg && selectedUni && (
                      <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-200">
                        🏛️ {selectedUni.shortTH}
                      </span>
                    )}
                    {opt.categoryLabelTH && categories.length > 1 && (
                      <span className="rounded bg-white/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {opt.categoryLabelTH}
                      </span>
                    )}
                    <span>{opt.descriptionTH}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {prompt.allowSkip && (
          <button
            type="button"
            onClick={onSkip}
            className="w-full rounded-xl border border-slate-300 bg-slate-100 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            {prompt.skipLabelTH}
          </button>
        )}
      </div>
    </div>
  );
}

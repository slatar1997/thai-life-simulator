import type { EventInstance } from '../domain/index.ts';

interface EventModalProps {
  event: EventInstance;
  cashTHB: number;
  timePointsRemaining: number;
  onChoose: (choiceId: string) => void;
}

const RARITY_BADGE: Record<EventInstance['rarity'], { label: string; cls: string }> = {
  common: { label: 'ทั่วไป', cls: 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100' },
  uncommon: { label: 'น่าสนใจ', cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200' },
  rare: { label: 'หายาก', cls: 'bg-sky-100 text-sky-800 dark:bg-sky-900 dark:text-sky-200' },
  epic: { label: 'สำคัญยิ่ง', cls: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200' },
  legendary: { label: 'ตำนาน', cls: 'bg-amber-100 text-amber-900 dark:bg-amber-900 dark:text-amber-200' },
};

export function EventModal({ event, cashTHB, timePointsRemaining, onChoose }: EventModalProps) {
  const badge = RARITY_BADGE[event.rarity];
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.cls}`}>{badge.label}</span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            พ.ศ. {event.yearCE + 543} (เดือน {event.subMonth})
          </span>
        </div>
        <h2 id="event-modal-title" className="mb-2 text-lg font-bold text-slate-900 dark:text-white">
          {event.titleTH}
        </h2>
        <p className="mb-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">{event.narrativeTH}</p>
        <div className="space-y-2.5">
          {event.choices.map((choice) => {
            const lackCash = (choice.minCashTHB ?? 0) > cashTHB;
            const lackTime = choice.timePointsCost > timePointsRemaining;
            const disabled = choice.isDisabled || lackCash || lackTime;
            const reason =
              choice.disabledReasonTH ??
              (lackCash
                ? `ต้องใช้เงิน ฿${(choice.minCashTHB ?? 0).toLocaleString()}`
                : lackTime
                  ? `ต้องใช้เวลา ${choice.timePointsCost} AP`
                  : undefined);
            return (
              <button
                key={choice.id}
                type="button"
                disabled={disabled}
                onClick={() => onChoose(choice.id)}
                className="w-full rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-left text-sm font-medium text-slate-900 transition hover:bg-teal-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 dark:border-teal-800 dark:bg-teal-950/50 dark:text-slate-100 dark:hover:bg-teal-900/60 dark:disabled:border-slate-800 dark:disabled:bg-slate-800/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <span>{choice.labelTH}</span>
                  <span className="shrink-0 text-xs text-slate-500 dark:text-slate-400">
                    {choice.timePointsCost > 0 ? `${choice.timePointsCost} AP ` : ''}
                    {choice.minCashTHB ? `฿${choice.minCashTHB.toLocaleString()}` : ''}
                  </span>
                </div>
                {reason && <div className="mt-1 text-xs text-rose-600 dark:text-rose-400">{reason}</div>}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

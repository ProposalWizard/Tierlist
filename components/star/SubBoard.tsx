"use client";

/** The fourth official's board (M9): your number off, a team-mate on, why, and one button. Words: lib/star/subBoard.ts. */
import type { SubBoardInfo } from "@/lib/star/subBoard";

export default function SubBoard({ board, minuteText, onContinue }: { board: SubBoardInfo; minuteText: string; onContinue: () => void }) {
  return (
    <div data-sub-board role="dialog" aria-modal="true" aria-label="Substitution" className="absolute inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
      <div className="kib-pop w-full max-w-[340px] rounded-2xl border-2 border-amber-400 bg-slate-900 px-5 pb-5 pt-4 text-center text-white shadow-2xl">
        <div className="text-[13px] font-black uppercase tracking-[0.18em] text-amber-300">{minuteText}&#39; Substitution</div>
        <div className="mt-3 flex justify-center gap-2.5">
          {[{ n: board.yourNumber as number | null, tone: "text-red-400", a: "You off", b: "" },
            { n: board.on?.number ?? null, tone: "text-emerald-400", a: "On", b: board.on?.name ?? "" }].map((s, i) => (
            <div key={i} className="min-w-0 flex-1 rounded-xl bg-black px-2 pb-2.5 pt-1.5">
              <div className={`text-[58px] font-black leading-none tabular-nums ${s.tone}`}>{s.n ?? "▲"}</div>
              <div className="mt-1 truncate text-[13px] font-black uppercase tracking-wide text-white">{s.b ? `${s.b} on` : s.a}</div>
            </div>
          ))}
        </div>
        <div className="mt-4 text-[22px] font-black leading-tight">{board.title}</div>
        <div className="mt-1.5 text-[15px] font-semibold leading-snug text-white/85">{board.text}</div>
        <button onClick={onContinue} className="mt-4 min-h-[48px] w-full rounded-lg bg-amber-400 text-[15px] font-black uppercase tracking-widest text-gray-950 transition hover:bg-amber-300 active:scale-[0.99]">
          Watch the rest
        </button>
      </div>
    </div>
  );
}

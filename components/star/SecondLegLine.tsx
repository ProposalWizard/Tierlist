"use client";

/** The line under the score in a second leg (M55): who leads the tie, and the first leg. Words: lib/star/secondLeg.ts. */
export default function SecondLegLine({ words, firstLeg }: { words: string; firstLeg: string }) {
  return (
    <div data-second-leg className="mb-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 rounded-lg border border-amber-400/50 bg-gray-950/90 px-2 py-1.5 text-center leading-none">
      <span className="whitespace-nowrap text-[11px] font-black uppercase tracking-wide text-amber-300">2nd leg</span>
      <span className="text-[13px] font-black uppercase text-white">{words}</span>
      <span className="whitespace-nowrap text-[11px] font-bold text-white/75">1st leg {firstLeg}</span>
    </div>
  );
}

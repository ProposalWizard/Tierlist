"use client";

/** The half-time card (M8), in the commentary's place while the match waits. Numbers and words: lib/star/halfTime.ts. */
import type { HalfTimeStats, HalfTimeYou } from "@/lib/star/halfTime";

export interface HalfTimeInfo { stats: HalfTimeStats; you: HalfTimeYou; manager: string }

export default function HalfTimeCard({ info, homeScore, awayScore, userIsHome, userColour, oppColour }: {
  info: HalfTimeInfo; homeScore: number; awayScore: number; userIsHome: boolean; userColour: string; oppColour: string;
}) {
  const L = userIsHome ? "user" : "opponent", R = userIsHome ? "opponent" : "user";
  const colour = { user: userColour, opponent: oppColour };
  const row = (label: string, v: Record<"user" | "opponent", number>, unit = "") => {
    const sum = v[L] + v[R], left = sum ? (v[L] / sum) * 100 : 50;
    return (
      <div className="mt-4">
        <div className="flex items-baseline justify-between px-1">
          <span className="w-16 text-[22px] font-black leading-none tabular-nums">{v[L]}{unit}</span>
          <span className="text-[13px] font-black uppercase tracking-[0.12em] text-white/85">{label}</span>
          <span className="w-16 text-right text-[22px] font-black leading-none tabular-nums">{v[R]}{unit}</span>
        </div>
        <div className="mt-2 flex h-2 gap-1">
          <div className="rounded-full" style={{ width: `${left}%`, backgroundColor: colour[L] }} />
          <div className="flex-1 rounded-full" style={{ backgroundColor: colour[R] }} />
        </div>
      </div>
    );
  };
  const you: [string, string][] = [["Goals", `${info.you.goals}`], ["Assists", `${info.you.assists}`], ["Passes", info.you.passes ? `${info.you.passPct}%` : "0"], ["Rating", info.you.rating.toFixed(1)]];
  return (
    <div data-half-time-card className="px-4 pb-14 pt-4 text-white">
      <div className="text-center text-[18px] font-black uppercase leading-none tracking-[0.12em]">Half time {homeScore} - {awayScore}</div>
      {row("Shots", info.stats.shots)}
      {row("Possession", info.stats.possession, "%")}
      <div className="mt-4 rounded-lg border border-white/15 bg-white/[0.06] px-3 py-2.5">
        <div className="text-[12px] font-black uppercase tracking-[0.1em] text-amber-300">Your first half</div>
        <div className="mt-2 grid grid-cols-4 text-center">
          {you.map(([k, v]) => (
            <div key={k}>
              <div className="text-[21px] font-black leading-none tabular-nums">{v}</div>
              <div className="mt-1 text-[11px] font-black uppercase tracking-wide text-white/75">{k}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-3 rounded-r-lg border-l-4 border-amber-400 bg-black/45 px-3.5 py-2.5">
        <div className="text-[12px] font-black uppercase tracking-[0.1em] text-amber-300">The manager</div>
        <div className="mt-1 text-[15px] font-bold leading-snug">{info.manager}</div>
      </div>
    </div>
  );
}

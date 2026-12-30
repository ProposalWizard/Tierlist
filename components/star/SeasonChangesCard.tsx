"use client";

/**
 * UP AND DOWN, THEN WHAT CHANGED FOR YOU (Everything Left P14 and Q10, 30 Dec 2026): the first card on Season Awards.
 * Two short lists of clubs, yours lit, then only the numbers that are different next season (lib/star/seasonChanges.ts).
 */
import { useMemo } from "react";
import type { CareerState } from "@/lib/star/types";
import { seasonChanges, type ClubsMoving, type YourChange } from "@/lib/star/seasonChanges";
import { shortClub } from "@/lib/star/media/grammar";
import { formatMoneyPrecise, MONEY_SIGN } from "@/lib/star/money";
import ClubBadge from "./ClubBadge";
import { SectionLabel } from "./ui/Screen";

function Clubs({ list, up, you }: { list: ClubsMoving; up: boolean; you: string }) {
  return (
    <div className="kit-card min-w-0 p-2.5">
      <div className={`mb-1.5 text-[12px] font-black leading-tight ${up ? "text-emerald-300" : "text-red-300"}`}>{up ? "▲" : "▼"} {list.title}</div>
      <ul className="space-y-1">
        {list.clubs.map((c) => (
          <li key={c} className={`flex items-center gap-1.5 rounded-md px-1 py-0.5 ${c === you ? (up ? "bg-emerald-400/25" : "bg-red-400/25") : ""}`}>
            <ClubBadge club={c} size={18} />
            <span className={`min-w-0 flex-1 truncate text-[13px] ${c === you ? "font-black text-white" : "font-bold text-white/90"}`}>{shortClub(c)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const show = (c: YourChange, v: string | number) => (c.money ? `${MONEY_SIGN}${formatMoneyPrecise(Number(v))}` : String(v));

function Row({ c }: { c: YourChange }) {
  const tone = c.tone === "good" ? "text-emerald-300" : c.tone === "bad" ? "text-red-300" : "text-white";
  return (
    <div className="flex items-baseline gap-2 border-t border-white/10 py-1.5 first:border-t-0" data-change={c.label}>
      <span className="min-w-0 flex-1 text-[13px] font-bold text-white/85">{c.label}</span>
      {c.from !== undefined && <span className="shrink-0 text-[13px] tabular-nums text-white/65">{show(c, c.from)} →</span>}
      <span className={`shrink-0 text-[15px] font-black tabular-nums ${tone}`}>{c.from === undefined ? "+" : ""}{show(c, c.to)}</span>
    </div>
  );
}

export default function SeasonChangesCard({ career }: { career: CareerState }) {
  const ch = useMemo(() => seasonChanges(career), [career]);
  if (!ch) return null;
  const you = career.player.club;
  return (
    <div className="mt-4" data-season-changes>
      <SectionLabel className="mb-1.5 text-amber-300/90">Up and down</SectionLabel>
      <div className="grid grid-cols-2 gap-2">
        {ch.up && <Clubs list={ch.up} up you={you} />}
        {ch.down && <Clubs list={ch.down} up={false} you={you} />}
      </div>
      {ch.yours.length > 0 && (
        <div className="kit-card mt-2 px-3 py-1.5">
          <div className="py-1 text-[13px] font-black text-white">{ch.ifYouStay ? `Next season, if you stay at ${shortClub(ch.ifYouStay)}` : "Next season"}</div>
          {ch.yours.map((c) => <Row key={c.label} c={c} />)}
        </div>
      )}
    </div>
  );
}

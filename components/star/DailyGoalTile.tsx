"use client";
/**
 * TODAY'S GOAL AND THE NEXT BIG THING, beside your player on Home (24 Dec
 * 2026). The tile is a little moving picture of where today's goal went in;
 * tap it for the film and your go (DailyGoal.tsx, loaded only then). The other
 * side says what you are close to (lib/star/nextBig.ts). Neither adds height.
 */
import { useEffect, useMemo, useState } from "react";
import type { CareerState } from "@/lib/star/types";
import { dailyGoalDone, dailyGoalOpen, todaysGoal, DAILY_GOAL_CANS } from "@/lib/star/dailyGoal";
import { nextBigThing } from "@/lib/star/nextBig";
import { KIB_CANS } from "@/lib/star/shopData";
import RG_INDEX from "@/data/realmoments/rg_index.json";
import type { RgIndex } from "@/lib/star/realGoalIndex";
import KibCanIcon from "./KibCanIcon";
import { prefersReducedMotion, rgba } from "./ui";
import { surnameOf } from "@/lib/surname";

const DAILY = (RG_INDEX as unknown as RgIndex).daily;

/** Today's card (who, which match, where it went in), without loading the goal. */
export function dailyCard(id: string) { return DAILY[id] ?? null; }

const panel = (c: string) => ({
  background: `radial-gradient(90% 80% at 50% 0%, ${rgba(c, 0.34)} 0%, transparent 75%), rgba(5,8,15,.8)`,
  boxShadow: `inset 0 1px 0 rgba(255,255,255,.14), inset 0 0 0 1.5px ${rgba(c, 0.6)}, 0 6px 14px -8px rgba(0,0,0,.8)`,
});

export function DailyGoalTile({ career, onOpen, low = false }: { career: CareerState; onOpen: () => void; /** Under the transfer-window line (J1). */ low?: boolean }) {
  // The clock is read after mounting: the server's day may not be the phone's.
  const [today, setToday] = useState<ReturnType<typeof todaysGoal>>(null);
  const [still, setStill] = useState(true);
  useEffect(() => {
    const read = () => setToday(todaysGoal(Date.now()));
    read(); setStill(prefersReducedMotion());
    document.addEventListener("visibilitychange", read);
    return () => document.removeEventListener("visibilitychange", read);
  }, []);
  const card = today ? dailyCard(today.id) : null;
  if (!today || !card || !dailyGoalOpen(career)) return null;
  const done = dailyGoalDone(career, today.day);
  const surname = surnameOf(card.player);
  return (
    <button type="button" data-daily-tile={done ? "done" : "open"} onClick={onOpen} aria-label={done ? "Today's goal: done" : `Today's goal: ${card.player}. Score it for an energy can`}
      className={`kib-press absolute right-0 ${low ? "top-[38px]" : "top-1.5"} z-20 w-[98px] overflow-hidden rounded-xl text-left text-white`} style={panel(done ? "#94a3b8" : "#22c55e")}>
      <div className="px-2 pt-1.5 text-[11px] font-black leading-none">Today&apos;s goal</div>
      <GoalPicture end={card.end} colour="#4ade80" still={still || done} className="mt-1 block w-full" />
      <div className="px-2 pb-1.5 pt-1">
        <div className="truncate text-[13px] font-black leading-tight">{surname}</div>
        {done ? <div className="text-[11px] font-bold leading-tight text-white/75">Scored. New one tomorrow</div> : (
          <div className="flex items-center gap-1 text-[12px] font-black leading-none text-emerald-300"><KibCanIcon can={KIB_CANS[0]} className="h-5 w-3" />+{DAILY_GOAL_CANS} can</div>
        )}
      </div>
    </button>
  );
}

/** What you are close to, left of your player. */
export function NextBigThing({ career, onOpen, low = false }: { career: CareerState; onOpen?: () => void; /** Under the transfer-window line (J1). */ low?: boolean }) {
  const next = useMemo(() => nextBigThing(career), [career]);
  if (!next) return null;
  const m = /^(\d+) (goals?|wins?) (.*)$/.exec(next.text);
  return (
    <button type="button" data-next-big={next.id} onClick={onOpen} disabled={!onOpen} className={`kib-press absolute left-0 ${low ? "top-[38px]" : "top-1.5"} z-20 w-[98px] rounded-xl px-2 py-1.5 text-left text-white`} style={panel("#fbbf24")}>
      {m ? <>
        <div className="flex items-baseline gap-1"><span className="sk-num text-[30px] leading-none text-amber-300">{m[1]}</span><span className="text-[13px] font-black">{m[2]}</span></div>
        <div className="mt-0.5 text-[12px] font-bold leading-[15px]">{m[3]}</div>
      </> : <div className="text-[12.5px] font-black leading-[16px]">{next.text}</div>}
    </button>
  );
}

/** The goal from the front with the ball flying to where the real one went in: Home's little film. */
export function GoalPicture({ end, colour, className = "", still = false }: { end: [number, number]; colour: string; className?: string; still?: boolean }) {
  // 160 x 100: the mouth is 132 wide (7.32 m) and 48 high (2.44 m); 30.34 = the left post.
  const x = Math.max(16, Math.min(144, 14 + ((end[0] - 30.34) / 7.32) * 132)), y = Math.max(24, 70 - (end[1] / 2.44) * 48);
  return (
    <svg viewBox="0 0 160 100" className={className} aria-hidden>
      <rect width={160} height={70} fill="#0d2a1a" /><rect y={70} width={160} height={30} fill="#1f7a3d" />
      {Array.from({ length: 13 }, (_, i) => <line key={`v${i}`} x1={14 + (i * 132) / 12} y1={22} x2={14 + (i * 132) / 12} y2={70} stroke="rgba(255,255,255,.2)" strokeWidth={0.7} />)}
      {Array.from({ length: 5 }, (_, i) => <line key={`h${i}`} x1={14} y1={22 + (i * 48) / 5} x2={146} y2={22 + (i * 48) / 5} stroke="rgba(255,255,255,.2)" strokeWidth={0.7} />)}
      <path d="M14 71V22H146V71" fill="none" stroke="#fff" strokeWidth={3.4} strokeLinejoin="round" />
      <path d={`M80 104Q${(80 + x) / 2 + (x < 80 ? 22 : -22)} ${y - 6} ${x} ${y}`} fill="none" stroke={colour} strokeWidth={2.6} strokeLinecap="round" strokeDasharray="5 5" opacity={0.95} />
      <circle r={5.6} fill="#fff" stroke="#0b1220" strokeWidth={1.4} cx={still ? x : undefined} cy={still ? y : undefined}>
        {!still && <animateMotion dur="2.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.36;1" path={`M80 104Q${(80 + x) / 2 + (x < 80 ? 22 : -22)} ${y - 6} ${x} ${y}`} />}
      </circle>
    </svg>
  );
}

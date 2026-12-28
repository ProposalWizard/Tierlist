"use client";

/**
 * THE MANAGER'S LAST WARNING, AND BEING DROPPED (card K15, 25 Dec 2026).
 * Said once each, on Home. The rules are lib/star/youth.ts (`youthNotice`).
 */
import { useEffect } from "react";
import type { CareerState } from "@/lib/star/types";
import { COLLAPSE_GAMES, lastWarning, placementLabel, YOUTH_AGE_LIMIT } from "@/lib/star/youth";
import { sfx } from "@/lib/star/sfx";
import { PressButton } from "./ui";

export default function YouthNotice({ career, kind, onGo }: { career: CareerState; kind: "warning" | "dropped"; onGo: () => void }) {
  useEffect(() => { sfx("achievement-pop"); }, []);
  const boss = career.manager?.name ?? "The manager";
  const team = placementLabel(career) === "Reserves" ? "the reserves" : "the youth team";
  const warned = kind === "warning" ? lastWarning(career)?.ratings ?? [] : [];
  const boxes: (number | null)[] = kind === "warning" ? [...warned, ...Array(Math.max(0, COLLAPSE_GAMES - warned.length)).fill(null)] : [];
  const tone = kind === "warning" ? "#fbbf24" : "#f87171";
  return (
    <div className="fixed inset-0 grid place-items-center bg-black/80 p-5" style={{ zIndex: 95 }} data-youth-notice={kind}>
      <div role="dialog" aria-modal="true" className="kit-rise w-full max-w-[340px] rounded-3xl p-4 text-center text-white"
        style={{ background: "var(--sk-card, linear-gradient(180deg, #1f2937, #0b1220))", boxShadow: `inset 0 0 0 1.5px ${tone}, 0 20px 50px -10px rgba(0,0,0,.9)` }}>
        <div className="text-[12px] font-black uppercase tracking-[0.18em] text-white/85">{boss}</div>
        <div className="mt-1 text-[24px] font-black uppercase leading-tight" style={{ color: tone }}>
          {kind === "warning" ? "Last warning" : "You are dropped"}
        </div>
        {boxes.length > 0 && (
          <div className="mt-3 flex justify-center gap-2" aria-label="Your last ratings">
            {boxes.map((r, i) => (
              <span key={i} className="grid h-14 w-16 place-items-center rounded-xl text-[20px] font-black tabular-nums"
                style={r === null ? { boxShadow: "inset 0 0 0 2px rgba(255,255,255,.35)", color: "rgba(255,255,255,.8)" } : { background: "#b91c1c", color: "#fff" }}>
                {r === null ? "?" : r.toFixed(1)}
              </span>
            ))}
          </div>
        )}
        <div className="mt-3 rounded-2xl bg-white/[0.07] px-3 py-2.5 text-left text-[15px] font-bold leading-snug text-white ring-1 ring-white/10">
          {kind === "warning"
            ? `You have lost your place, and that is two very poor games. One more and you go to ${career.player.age <= YOUTH_AGE_LIMIT ? "the youth team" : "the reserves"} until you earn your way back.`
            : `Too many very poor games. You are with ${team} now. Play for them each week and you can be back in the first team in a matter of weeks.`}
        </div>
        <PressButton variant="primary" size="none" pulse onClick={onGo} className="mt-3 min-h-[48px] w-full rounded-2xl text-[15px] font-black uppercase">
          {kind === "warning" ? "Understood" : `Go to ${team}`}
        </PressButton>
      </div>
    </div>
  );
}

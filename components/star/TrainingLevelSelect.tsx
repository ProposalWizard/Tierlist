"use client";
import { shownSkill } from "@/lib/star/rating";
import { useState } from "react";
import type { CareerState, Skills } from "@/lib/star/types";
import {
  SKILL_TOP, TRAINING_LEVELS, TRAINING_SETS, highestUnlocked, nextPoint, setOfLevel, skillCeiling, starsOf, totalStars,
} from "@/lib/star/trainingLevels";
import { KitStyles, Shine, Glow, SquareBar, useClubTheme, rgba } from "./ui";
import BackButton from "./ui/BackButton";

/**
 * Pick a training level (Mikey, 25 Sep 2026 — New Star Soccer's ladder).
 * Ninety per skill in three sets of thirty (Harry, 28 Nov 2026: "being a 99
 * should take years and years"), stars on each, locked until the one before
 * has a star. Any unlocked level can be replayed to win the stars you missed.
 * The page opens on the set you are in; the bar is how close your next point is.
 *
 * Restyled 29 Sep 2026 in the Training page's look (Mikey: "this looks very
 * boring how it is now"): the skill's own colour, glowing cards, and a level
 * grid that lights up with the stars you've won.
 */

const LOOK: Record<keyof Skills, { title: string; icon: string; accent: string; line: string }> = {
  pace: { title: "Pace", icon: "⚡", accent: "#facc15", line: "Faster dribbles, more runs into space" },
  power: { title: "Power", icon: "💪", accent: "#fb923c", line: "Long shots and stronger crosses" },
  technique: { title: "Technique", icon: "🎯", accent: "#22d3ee", line: "Ball control, curl, precise strikes" },
  vision: { title: "Vision", icon: "👁️", accent: "#a78bfa", line: "More team-mates to pass to" },
  freeKick: { title: "Free Kick", icon: "🎪", accent: "#f472b6", line: "Free kicks, corners and penalties" },
  aerial: { title: "Aerial & Acrobatics", icon: "🤸", accent: "#2dd4bf", line: "Headers and volleys" },
};

export default function TrainingLevelSelect({ career, skill, onPlay, onBack }: {
  career: CareerState;
  skill: keyof Skills;
  onPlay: (level: number) => void;
  /** Absent: no way back (the story's two drills must be done). */
  onBack?: () => void;
}) {
  const levels = starsOf(career, skill);
  const open = highestUnlocked(levels);
  const stars = totalStars(levels);
  // On the card's own scale, so the card and these numbers agree (rating.ts shownSkill).
  const value = shownSkill(career.skills[skill]);
  const ceiling = shownSkill(skillCeiling(career, skill, stars));
  const { glow } = useClubTheme(career);
  const look = LOOK[skill];
  const a = look.accent;
  const openSet = setOfLevel(open);
  const [set, setSet] = useState(openSet);
  const from = (set - 1) * TRAINING_LEVELS;
  const top = value >= SKILL_TOP;

  return (
    <div className="min-h-screen text-white px-4 py-4"
      style={{ background: `radial-gradient(90% 40% at 50% 0%, ${rgba(glow, 0.35)}, transparent 70%), var(--sk-page, linear-gradient(180deg, #0b1220, #05070d))` }}>
      <KitStyles />
      <div className="mx-auto w-full max-w-sm">
        <div className="flex items-center justify-between">
          {onBack ? <BackButton onClick={onBack} /> : <span />}
          <div className="text-[10px] font-black uppercase tracking-[0.2em]" style={{ color: a }}>Training</div>
        </div>

        {/* The skill, as a big lit card — the same card as on the Training page. */}
        <div className="kit-rise relative mt-3 overflow-hidden rounded-2xl p-4"
          style={{
            background: `radial-gradient(110% 120% at 0% 0%, ${rgba(a, 0.35)}, transparent 60%), var(--sk-card, linear-gradient(180deg, rgba(31,41,55,.94), rgba(10,14,24,.97)))`,
            boxShadow: `inset 0 1px 0 rgba(255,255,255,.12), inset 0 0 0 1px ${rgba(a, 0.45)}, 0 0 26px -6px ${rgba(a, 0.55)}`,
          }}>
          <Shine loop every={6} />
          <div className="relative flex items-center gap-3">
            <div className="relative grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-[30px]"
              style={{ background: `linear-gradient(160deg, ${rgba(a, 0.55)}, ${rgba(a, 0.15)})`, boxShadow: `inset 0 1px 0 rgba(255,255,255,.35), 0 0 16px ${rgba(a, 0.55)}` }}>
              <Glow color={a} alpha={0.4} pulse className="inset-0 blur-md" />
              <span className="relative">{look.icon}</span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[22px] font-black leading-none">{look.title}</div>
              <div className="mt-1 text-[11.5px] font-bold text-white">{look.line}</div>
            </div>
            <div className="text-right">
              <div className="text-[34px] font-black leading-none" style={{ color: a, textShadow: `0 0 14px ${rgba(a, 0.6)}` }}>{value}</div>
              <div className="text-[10px] font-black uppercase tracking-wider text-white">rating</div>
            </div>
          </div>

          <div className="relative mt-3 flex items-center justify-between text-[13px] font-black">
            <span className="text-white">{top ? "Top of the ladder" : "Next point"}</span>
            <span className="rounded-full px-2 py-0.5 text-[11px] font-black text-gray-950" style={{ background: a, boxShadow: `0 0 12px ${rgba(a, 0.6)}` }}>
              Level {open} is next
            </span>
          </div>
          <SquareBar value={top ? 100 : Math.max(3, nextPoint(stars) * 100)} colors={[a, "#fde68a"]} className="mt-2 h-3" animate />
          {/* The 3-tries line is gone: it is plain once you have played a level
              (Mikey's playtest, 24 Oct 2026). Only a lost-skill note stays. */}
          {value < ceiling && (
            <div className="relative mt-2 text-[11.5px] font-bold text-white">{`You've lost ${ceiling - value} since your best — pass any level to win them back.`}</div>
          )}
        </div>

        {/* The three sets. Yours is open; the ones after it wait in the dark. */}
        <div className="mt-3 grid grid-cols-3 gap-2" role="tablist" aria-label="Sets of levels">
          {Array.from({ length: TRAINING_SETS }, (_, i) => {
            const k = i + 1, on = k === set, shut = k > openSet;
            const won = totalStars(levels.slice(i * TRAINING_LEVELS, k * TRAINING_LEVELS));
            return (
              <button key={k} role="tab" aria-selected={on} onClick={() => setSet(k)} data-level-set={k}
                className="kib-press relative overflow-hidden rounded-xl px-2 pb-2 pt-1.5 text-left"
                style={{
                  background: on ? `linear-gradient(180deg, ${rgba(a, 0.38)}, rgba(10,16,28,.92))` : "rgba(10,16,28,.72)",
                  boxShadow: on ? `inset 0 0 0 2px ${a}, 0 0 14px ${rgba(a, 0.45)}` : "inset 0 0 0 1px rgba(255,255,255,.12)",
                }}>
                <span className={`block text-[17px] font-black leading-tight tabular-nums ${shut ? "text-white/50" : "text-white"}`}>
                  {i * TRAINING_LEVELS + 1}–{k * TRAINING_LEVELS}
                </span>
                <span className={`block text-[11px] font-bold leading-tight tabular-nums ${shut ? "text-white/50" : "text-amber-300"}`}>
                  {shut ? "🔒 Locked" : `★ ${won} / ${TRAINING_LEVELS * 3}`}
                </span>
                {!shut && <span aria-hidden className="absolute bottom-0 left-0 h-[3px] bg-amber-400" style={{ width: `${(won / (TRAINING_LEVELS * 3)) * 100}%` }} />}
              </button>
            );
          })}
        </div>

        {/* The ladder. Done levels glow gold by stars, the next one pulses in
            the skill colour, locked ones sit dark. */}
        <div className="mt-2.5 grid grid-cols-5 gap-2">
          {levels.slice(from, from + TRAINING_LEVELS).map((s, i) => {
            const n = from + i + 1;
            const locked = n > open;
            const next = n === open && s === 0;
            const full = s === 3;
            return (
              <button
                key={n}
                disabled={locked}
                onClick={() => onPlay(n)}
                data-tour={n === 1 ? "level-1" : undefined}
                aria-label={locked ? `Level ${n}, locked` : `Level ${n}, ${s} stars`}
                className={`kib-press relative aspect-square overflow-hidden rounded-xl text-center ${next ? "animate-pulse" : ""}`}
                style={locked
                  ? { background: "rgba(15,23,42,.7)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,.05)" }
                  : next
                    ? { background: `linear-gradient(180deg, ${rgba(a, 0.35)}, rgba(15,23,42,.95))`, boxShadow: `inset 0 0 0 2px ${a}, 0 0 16px ${rgba(a, 0.6)}` }
                    : full
                      ? { background: "linear-gradient(180deg, rgba(251,191,36,.35), rgba(15,23,42,.95))", boxShadow: "inset 0 0 0 1px rgba(251,191,36,.7), 0 0 12px rgba(251,191,36,.35)" }
                      : { background: `linear-gradient(180deg, ${rgba(a, 0.18)}, rgba(15,23,42,.95))`, boxShadow: `inset 0 0 0 1px ${rgba(a, 0.4)}` }}
              >
                {/* P68: the number is small, the stars are the square. */}
                <div className={`absolute left-1.5 top-1 text-[10px] font-black leading-none tabular-nums ${locked ? "opacity-40" : "text-white/80"}`}>{locked ? "🔒" : n}</div>
                {/* Three stars in a row, filling 1, 2, 3 left to right (Harry,
                    2 Oct 2026, P2-3: "one, two, and then three … not just
                    three on its own" — the third star used to sit alone on top). */}
                <div className="flex h-full items-center justify-center gap-px pt-2.5">
                  <Star3D on={s >= 1} size={19} />
                  <Star3D on={s >= 2} size={19} />
                  <Star3D on={s >= 3} size={19} />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** A fat, slightly 3D star: lit gold with a darker rim, or a dark hollow one. */
function Star3D({ on, size }: { on: boolean; size: number }) {
  const id = on ? "ts-on" : "ts-off";
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden style={on ? { filter: "drop-shadow(0 2px 2px rgba(0,0,0,.6)) drop-shadow(0 0 5px rgba(251,191,36,.7))" } : undefined}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          {on ? (<><stop offset="0" stopColor="#fff3a8" /><stop offset=".55" stopColor="#fbbf24" /><stop offset="1" stopColor="#d97706" /></>)
            : (<><stop offset="0" stopColor="rgba(255,255,255,.16)" /><stop offset="1" stopColor="rgba(255,255,255,.05)" /></>)}
        </linearGradient>
      </defs>
      <path d="M12 2.2l2.9 6.1 6.7.9-4.9 4.7 1.2 6.7L12 17.4 6.1 20.6l1.2-6.7L2.4 9.2l6.7-.9z" fill={`url(#${id})`}
        stroke={on ? "#92400e" : "rgba(255,255,255,.12)"} strokeWidth="1.1" strokeLinejoin="round" />
    </svg>
  );
}

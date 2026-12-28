"use client";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import type { LogLine } from "@/lib/star/matchLog";
import { kitLabelOnDark, labelInk, type Kit } from "@/lib/star/kits";
import type { EnergyMode } from "@/lib/star/energy";
import { MIN_ENERGY_TO_START } from "@/lib/star/selection";
import KibCanIcon from "./KibCanIcon";
import { minuteLabel as labelFor } from "@/lib/star/addedTime";
import type { EnergyForecast } from "@/lib/star/energyForecast";
import EnergyModeIcon from "./EnergyModeIcon";
import PlaystyleIcon, { PLAYSTYLE_BUTTON, PLAYSTYLE_EFFECT, PLAYSTYLE_GLOW, PLAYSTYLE_WORD } from "./PlaystyleIcon";
import type { Playstyle } from "@/lib/star/types";
// The kick-off beat (v0.24: the tunnel picture) lives in its own file.
import KickOffCard from "./KickOffCard";
import HalfTimeCard, { type HalfTimeInfo } from "./HalfTimeCard";
import { useUiVersion } from "@/lib/star/uiLook";

/**
 * THE MATCH, AS IT IS BEING PLAYED.
 *
 * The screen a match lives on. It is not an overlay over the pitch and not a
 * summary of minutes already gone — it is the match, streaming a line at a
 * time, and the pitch is the thing it cuts away to when the ball reaches you.
 *
 * Three fixed parts: the scoreline and clock at the top, the commentary in the
 * middle, and what you have done and how much you have left at the bottom. The
 * middle is the only part that moves, and it stays pinned to its newest line so
 * the thing that just happened is always the thing you are looking at.
 */

const PLAYSTYLES: Playstyle[] = ["defensive", "balanced", "attacking"];

interface Props {
  lines: LogLine[];
  minute: number;
  homeTeam: string;
  awayTeam: string;
  homeScore: number;
  awayScore: number;
  /** What your side and the opposition are wearing, for tinting a line about
   *  either of them by that team's own colour. */
  userKit: Kit;
  oppKit: Kit;
  stats: { shots: number; goals: number; assists: number; passesCompleted: number };
  /** How fast the commentary is running. 1, 2 or 4. */
  speed: number;
  onSpeed: () => void;
  /**
   * Set when the match has stopped and is waiting on you — the interval, full
   * time. Absent while it is streaming, which is most of the time and is the
   * whole point: you are watching a match, not clicking through one.
   */
  pause?: { label?: string; cta: string; halfTime?: boolean; onContinue: () => void } | null;
  /** Reveal everything queued at once. Absent when there is nothing waiting. */
  onSkip?: () => void;
  /** Live energy, 0-100, falling as the clock runs (see energy.ts). */
  energy?: number;
  energyMode?: EnergyMode;
  /** Absent (dev screens): no energy bar is shown. */
  onEnergyMode?: (mode: EnergyMode) => void;
  /** M7: under each button, where your energy ends up if you stay on it
   *  (lib/star/energyForecast.ts). Absent: names only. */
  energyEnds?: Record<EnergyMode, EnergyForecast>;
  /** M9: you have been taken off. The energy and playstyle buttons go grey. */
  off?: boolean;
  /** v0.26: Defensive / Balanced / Attacking, named, just above the
   *  energy panel. Absent `onPlaystyle`: no playstyle buttons. */
  playstyle?: Playstyle;
  onPlaystyle?: (ps: Playstyle) => void;
  /** Basic KIB cans you still have — usable at half time only. */
  kibCans?: number;
  onUseKib?: () => void;
  /** Added time (v0.15 item 30): the clock as it reads — "90+3" — and how to read a line's minute. */
  minuteLabel?: string;
  added?: number;
  regulation?: number;
  /** Item 35: opens every live score in the division. Absent: no button. */
  onOpenScores?: () => void;
  /** M8: the first half in numbers, shown in the commentary's place while half time waits. */
  halfTime?: HalfTimeInfo;
  /** Which side is yours, so the kick-off card can colour each name. */
  userIsHome?: boolean;
  /** Settings → Look → Match radar: New. The live radar, drawn above the
   *  commentary; the minute plate and Scores button sit in the gutter on
   *  its right. Absent: the commentary exactly as before. */
  radar?: ReactNode;
}

export default function MatchCommentary({
  lines, minute, homeTeam, awayTeam, homeScore, awayScore, userKit, oppKit,
  speed, onSpeed, pause, onSkip, energy = 100, energyMode = "medium", onEnergyMode, energyEnds, off = false, playstyle = "balanced", onPlaystyle, kibCans = 0, onUseKib,
  minuteLabel, added = 0, regulation = 90, onOpenScores, halfTime, userIsHome = true, radar,
}: Props) {
  const bodyRef = useRef<HTMLDivElement | null>(null);
  // Settings → UI: Old keeps this panel as it was before v0.23 — no kick-off
  // pitch card, the old energy-ring colours (lib/star/uiLook.ts).
  const oldUi = useUiVersion() === "old";
  const interval = !!pause?.halfTime && !!halfTime;

  // Pinned to the newest line. `scrollTop = scrollHeight` rather than
  // `scrollIntoView` on the last child: the latter scrolls the PAGE as well
  // when the feed is inside another scrollable, which on a phone throws the
  // whole match screen around every time a line lands.
  useEffect(() => {
    const el = bodyRef.current;
    if (el) el.scrollTop = interval ? 0 : el.scrollHeight;
  }, [lines.length, pause, interval]);

  return (
    <div data-match-feed className="absolute inset-0 z-10 flex flex-col bg-gray-950">
      {/* A goal line brightens for a moment when it lands, then settles to its
          steady green — plays once on mount, which is exactly when a goal
          line is new. */}
      <style>{`
        @keyframes kibGoalFlash {
          0% { background-color: rgba(255,255,255,0.6); }
          20% { background-color: var(--kib-flash-mid, rgba(5,150,105,0.95)); }
          100% { background-color: var(--kib-flash-end, rgba(5,150,105,0.7)); }
        }
        .kib-goal-flash { animation: kibGoalFlash 1.7s ease-out both; }
        @media (prefers-reduced-motion: reduce) {
          .kib-goal-flash { animation: none; }
        }
        /* The screen above this one already has a scoreboard — a second one
           here just repeated it. The minute/speed control still needs
           somewhere to live, so it floats over the feed instead of owning a
           header row of its own; on a desktop-width viewport the feed's own
           scrollbar is hidden too, since it visibly shoved the whole panel
           over and nothing here needs it drawn — the div still scrolls. */
        .kib-feed::-webkit-scrollbar { display: none; }
        .kib-feed { scrollbar-width: none; -ms-overflow-style: none; }
        /* Each line its own panel, not just a colour change that runs
           several rows together into one slab — reported directly, with a
           real NSS screenshot for comparison: theirs beveled every row so a
           run of same-toned lines still read as separate incidents, ours
           only had a border so faint (4% white) it was invisible the moment
           two rows shared a colour. A soft gloss top-to-bottom plus a hard
           inset seam at the very bottom of each row does the same job here
           — layered as its own background-image/box-shadow rather than
           touching background-color, so it sits over a team-tinted row,
           a neutral one, and the goal-flash animation identically. */
        .kib-line {
          background-image: linear-gradient(to bottom, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.02) 45%, rgba(0,0,0,0.16) 100%);
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.16), inset 0 -1px 0 rgba(0,0,0,0.4);
        }
      `}</style>

      {/* With the radar on, the clock sits ABOVE it in its own row, a shade
          darker so it reads easily, and never covers the mini-pitch (Harry,
          12 Oct 2026: the floating clock sat on top of the radar). */}
      {radar && (
        <div className="flex shrink-0 items-center justify-end gap-1.5 bg-black px-2 py-1" data-match-clock-row>
          {onOpenScores && (
            <button onClick={onOpenScores} aria-label="Live scores"
              className="flex items-center gap-0.5 rounded-md border border-white/10 bg-gray-950 px-2 py-1 text-[10px] font-black uppercase text-white">
              Scores <span aria-hidden className="text-[10px]">▸</span>
            </button>
          )}
          <button onClick={onSpeed} aria-label={`Commentary speed ${speed}x`} data-tour="match-speed"
            className="flex items-center gap-1.5 rounded-md border border-white/10 bg-gray-950 px-2 py-1">
            <span className={`font-black leading-none tabular-nums ${minuteLabel && minuteLabel.includes("+") ? "text-[12px] text-amber-300" : "text-sm text-white"}`}>{minuteLabel ?? minute}&#39;</span>
            <span className={`text-[9px] font-black leading-none ${speed > 1 ? "text-amber-300" : "text-white/45"}`}>{"▶".repeat(speed >= 8 ? 4 : speed === 4 ? 3 : speed)}</span>
          </button>
        </div>
      )}
      {radar && <div className="shrink-0">{radar}</div>}

      {/* ── The commentary ── */}
      <div
        ref={bodyRef}
        onClick={onSkip}
        className="kib-feed min-h-0 flex-1 overflow-y-auto overscroll-contain"
      >
        {/* Starts filling from the TOP — kick-off is the first thing you see,
            at the top of the panel, and the match builds down from there.
            Reported directly: `justify-end` pinned sparse content (kick-off
            alone, early on) to the BOTTOM of the panel instead, which read
            as the commentary "building up" from the bottom rather than
            playing out downward. The auto-scroll effect above (pinning
            `scrollTop` to the newest line once there's enough of it to
            overflow) is untouched and still does its job either way. */}
        {/* Every line keeps a right-hand gutter the width of the minute plate
            and the Scores button, which float over the feed's top-right
            corner: at any scroll position one of them used to sit on a
            line's text ("breaks dow…" under 90+5', the Scores button over
            "the middle." — final playtest, 27 Sep 2026). The rows' colours
            still run the full width; only the words stop short of it. */}
        {interval && halfTime && (
          <HalfTimeCard info={halfTime} homeScore={homeScore} awayScore={awayScore} userIsHome={userIsHome}
            userColour={kitLabelOnDark(userKit.shirt, userKit.trim)} oppColour={kitLabelOnDark(oppKit.shirt, oppKit.trim)} />
        )}
        {!interval && <div className="flex min-h-full flex-col justify-start [&>div]:pr-16">
          {/* While the kick-off card shows, its "KICK OFF" title replaces the
              feed's own kick-off row, which read the same words twice (v0.24). */}
          {!(lines.length <= 1 && !oldUi) && lines.map(l => <Line key={l.id} l={l} userKit={userKit} oppKit={oppKit} added={added} regulation={regulation} />)}
          {/* Until the first real line lands the panel was only the "Kick Off"
              strip over a black screen for a couple of seconds (Harry's 1 Oct
              2026 recording, 14:59). This is the kick-off itself: who is
              playing, in whose colours, and that the first chance is coming. */}
          {lines.length <= 1 && !oldUi && (
            <KickOffCard
              homeTeam={homeTeam} awayTeam={awayTeam}
              homeKit={userIsHome ? userKit : oppKit} awayKit={userIsHome ? oppKit : userKit}
            />
          )}
        </div>}
      </div>

      {/* The minute, and the speed control on the same plate — the number and
          how fast it is moving are one idea. Floats over the feed rather than
          reserving its own row, so the panel underneath scrolls past it. */}
      {!radar && !interval && <button
        onClick={onSpeed}
        aria-label={`Commentary speed ${speed}x`}
        data-tour="match-speed"
        className="absolute right-2 top-2 z-20 flex w-14 flex-col items-center justify-center rounded-lg border border-white/10 bg-gray-900/85 py-1 shadow-md backdrop-blur-sm transition hover:bg-gray-800"
      >
        <span className={`font-black leading-none tabular-nums ${minuteLabel && minuteLabel.includes("+") ? "text-[12px] text-amber-300" : "text-sm text-white"}`}>{minuteLabel ?? minute}&#39;</span>
        <span className={`mt-0.5 text-[9px] font-black leading-none ${
          speed > 1 ? "text-amber-300" : "text-white/45"}`}
        >
          {"▶".repeat(speed >= 8 ? 4 : speed === 4 ? 3 : speed)}
        </span>
      </button>}

      {/* Every other score in the division, right now (item 35). */}
      {onOpenScores && !radar && (
        <button
          onClick={onOpenScores}
          aria-label="Live scores"
          className={`absolute right-2 ${interval ? "top-2" : "top-[3.1rem]"} z-20 flex w-14 items-center justify-center rounded-lg border border-white/10 bg-gray-900/85 py-1.5 text-[10px] font-black uppercase leading-none text-white shadow-md backdrop-blur-sm transition hover:bg-gray-800`}
        >
          {/* (13 Nov 2026: "SCORES ▸" was wider than its 48 px box on a phone; the word alone fits.) */}
          Scores
        </button>
      )}

      {/* The bottom stack: how you play, the half-time bar (when paused) and your energy. */}
      <div className="relative shrink-0">
        {/* ── How you play (v0.26; named, card M64) ──
            The three pictures, a word under each, and on the left one line on
            what the chosen one does: with no words nobody could tell. A strip
            of its own between the commentary and the energy (and above the
            half-time bar), so no line of commentary runs behind the words.
            The chosen one is full size with a glow ring in its own colour. */}
        {onPlaystyle && (
          <div className="flex items-center gap-2 bg-gray-950 px-3 pb-1 pt-1.5" data-playstyle-row>
            <div className="min-w-0 flex-1" aria-live="polite">
              <div className="text-[11px] font-black leading-tight" style={{ color: `rgb(${PLAYSTYLE_GLOW[playstyle]})` }}>{PLAYSTYLE_BUTTON[playstyle]}</div>
              <div className="mt-0.5 text-[11px] font-bold leading-snug text-white">{PLAYSTYLE_EFFECT[playstyle]}</div>
            </div>
            <div role="radiogroup" aria-label="Playstyle" data-tour="match-playstyle" className="flex shrink-0 items-end">
              {PLAYSTYLES.map(ps => {
                const on = playstyle === ps;
                const glow = PLAYSTYLE_GLOW[ps];
                const px = on ? 40 : 30;
                return (
                  <button
                    key={ps}
                    role="radio"
                    aria-checked={on}
                    aria-label={`${PLAYSTYLE_WORD[ps]} playstyle`}
                    title={PLAYSTYLE_WORD[ps]}
                    onClick={() => onPlaystyle(ps)}
                    disabled={off}
                    className="flex w-[60px] flex-col items-center justify-end gap-1 pt-0.5 transition active:scale-90 disabled:opacity-40 disabled:grayscale"
                  >
                    <span
                      className="grid place-items-center rounded-full transition-all duration-150"
                      style={{
                        width: px,
                        height: px,
                        opacity: on ? 1 : 0.6,
                        boxShadow: on ? `0 0 0 2px rgba(${glow},0.85), 0 0 10px 1px rgba(${glow},0.5)` : "none",
                        filter: on ? "none" : "saturate(0.6)",
                      }}
                    >
                      <PlaystyleIcon style={ps} size={px} />
                    </span>
                    <span className={`text-[9px] font-black uppercase leading-none tracking-wider ${on ? "" : "text-white/70"}`} style={on ? { color: `rgb(${glow})` } : undefined}>
                      {PLAYSTYLE_BUTTON[ps]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
        {/* ── Waiting on you ── */}
        {pause && (
          <div className="shrink-0 border-t border-amber-400/40 bg-amber-950/40 px-3 pt-2 pb-2.5">
            {pause.label && (
              <div className="text-center text-[11px] font-black uppercase tracking-widest text-amber-200">
                {pause.label}
              </div>
            )}
            <div className={`flex gap-2 ${pause.label ? "mt-2.5" : ""}`}>
              {/* Half time only: drink a Basic KIB can (+65) before the second
                  half. Takes the left third of the row, same height as the
                  button beside it, so the two read as one bar. */}
              {pause.halfTime && onUseKib && (
                <button
                  onClick={onUseKib}
                  disabled={kibCans <= 0 || energy >= 100}
                  aria-label={`Use a Basic KIB can, ${kibCans} left`}
                  className="flex basis-1/3 items-center justify-center gap-1.5 rounded-lg bg-orange-500 px-1.5 py-1 text-gray-950 transition hover:bg-orange-400 active:scale-[0.98] disabled:bg-gray-700 disabled:text-white"
                >
                  <KibCanIcon can={{ color: "bg-orange-400", image: "/star/kib-basic.webp" }} className="h-8 w-5 shrink-0" />
                  <span className="flex flex-col items-start leading-none">
                    <span className="whitespace-nowrap text-[10px] font-black uppercase tracking-wide">Use can</span>
                    <span className="mt-0.5 text-sm font-black tabular-nums">&times;{kibCans}</span>
                  </span>
                </button>
              )}
              <button
                onClick={pause.onContinue}
                className="flex-1 rounded-lg bg-amber-400 py-2.5 text-center text-sm font-black uppercase tracking-widest text-gray-950 shadow-[0_0_16px_rgba(251,191,36,.55)] transition hover:bg-amber-300 active:scale-[0.99]"
              >
                {/* No arrow: the word, centred, with a soft glow to say "this is the way on" (Mikey, 13 Nov 2026). */}
                {pause.cta.replace(/\s*→\s*$/, "")}
              </button>
            </div>
          </div>
        )}

        {/* ── Your energy ──
            Replaces the stats row that used to sit here (it only repeated the
            stats at the top of the match screen). Falls live as the clock
            runs, at the rate of the mode you pick — see lib/star/energy.ts. */}
        {onEnergyMode && (
        <div data-tour="match-energy" className="shrink-0 border-t border-white/10 bg-gray-900 px-3 pt-2 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-white">Energy</span>
            <div
              className="relative h-3 flex-1 overflow-hidden rounded-full bg-gray-700"
              role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(energy)} aria-label="Energy"
            >
              <div
                className={`h-full rounded-full transition-[width] duration-500 ease-out ${
                  energy >= MIN_ENERGY_TO_START ? "bg-emerald-500" : energy >= 30 ? "bg-amber-400" : "bg-red-500"}`}
                style={{ width: `${Math.max(0, Math.min(100, energy))}%` }}
              />
            </div>
            <span className="w-8 text-right text-sm font-black tabular-nums text-white">{Math.round(energy)}</span>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Energy mode">
            {(["low", "medium", "high"] as EnergyMode[]).map(m => {
              const on = energyMode === m;
              // Icons, not words (owners, 23 Sep 2026). Green Low, amber
              // Medium, red High — red is the most intense (Harry, 1 Oct 2026,
              // P95); see EnergyModeIcon.
              const ring = oldUi
                ? (m === "low" ? "ring-red-500/70" : m === "high" ? "ring-green-500/70" : "ring-amber-400/70")
                : (m === "low" ? "ring-green-500/70" : m === "high" ? "ring-red-500/70" : "ring-amber-400/70");
              return (
                <button
                  key={m}
                  role="radio"
                  aria-checked={on}
                  aria-label={`${m} energy`}
                  title={`${m[0].toUpperCase()}${m.slice(1)} energy`}
                  onClick={() => onEnergyMode(m)}
                  disabled={off}
                  className={`grid place-items-center rounded-lg py-0.5 transition active:scale-[0.95] disabled:opacity-40 disabled:grayscale ${
                    on ? `bg-white/[0.08] ring-2 ${ring}` : "bg-gray-800 hover:bg-gray-700"}`}
                >
                  <EnergyModeIcon mode={m} active={on} size={46} />
                  {/* Phone fix (20 Oct 2026): a phone has no hover, so the
                      title never showed. A tiny caption names each one. */}
                  <span className={`-mt-0.5 pb-0.5 text-[9px] font-black uppercase leading-none tracking-wider ${on ? "text-white" : "text-white/60"}`}>{m === "low" ? "Low" : m === "high" ? "High" : "Medium"}</span>
                  {energyEnds && (
                    <span data-energy-ends={m} className={`mt-0.5 whitespace-nowrap pb-1 text-[11px] font-black leading-none tabular-nums ${
                      energyEnds[m].tone === "good" ? "text-emerald-300" : energyEnds[m].tone === "low" ? "text-amber-300" : "text-red-300"}`}>
                      {energyEnds[m].text}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
        )}
      </div>
    </div>
  );
}

/**
 * One line of commentary.
 *
 * The minute is printed down the left ONLY when it changes — see
 * `linesFrom`. Everything else is a continuation of the passage above it, and a
 * number on each row turns one attack into four unrelated incidents.
 */
function Line({ l, userKit, oppKit, added = 0, regulation = 90 }: { l: LogLine; userKit: Kit; oppKit: Kit; added?: number; regulation?: number }) {
  const shownMinute = l.minute !== undefined ? labelFor(l.minute, added, regulation) : "";
  if (l.tone === "period") {
    return (
      <div className="kib-line flex items-center gap-2 border-y border-white/10 bg-gray-800/80 px-3 py-1.5">
        {l.minute !== undefined && (
          <span className="min-w-6 shrink-0 text-[10px] font-black tabular-nums text-white">{shownMinute}</span>
        )}
        <span className="flex-1 text-center text-[11px] font-black uppercase tracking-[0.18em] text-white">
          {l.text}
        </span>
        {/* Balances the minute badge on the left — otherwise "text-center"
            only centres in the space left over after it, and the line reads
            visibly off-centre. */}
        {l.minute !== undefined && <span className="w-6 shrink-0" aria-hidden />}
      </div>
    );
  }

  // Another game's score (item 35): its own quiet broadcast-strip look.
  if (l.tone === "elsewhere") {
    return (
      <div className="kib-line flex items-baseline gap-2 bg-sky-950/90 px-3 py-1.5 text-sky-100">
        <span className="min-w-6 shrink-0 rounded bg-black/70 px-0.5 py-0.5 text-center text-[10px] font-black tabular-nums text-white">{shownMinute}</span>
        <span className="flex-1 text-[11px] font-bold leading-snug">{l.text}</span>
      </div>
    );
  }

  // A warning about you (M9): amber, so it is never read as play.
  if (l.tone === "warn") {
    return (
      <div data-warn-line className="kib-line flex items-baseline gap-2 bg-amber-400 px-3 py-2 text-gray-950">
        <span className="min-w-6 shrink-0 rounded bg-black/80 px-0.5 py-0.5 text-center text-[10px] font-black tabular-nums text-white">{shownMinute}</span>
        <span className="flex-1 text-[13px] font-black leading-snug">⚠ {l.text}</span>
      </div>
    );
  }

  // Every tone that is about one specific side reads in that side's own kit
  // colour — reported directly, with a real example: Manchester City scoring
  // showed in a flat red instead of their own blue, and a line about your
  // own play sat in a fixed amber regardless of what you actually wear.
  // `goal` and `assist` used to be the deliberate exception — a fixed
  // celebratory green and a fixed violet, on the reasoning that a goal
  // "already reads as a highlight moment on its own." Reported directly as
  // wrong, with a concrete example: a goal and its assist stayed green/black
  // regardless of which club actually scored — "it all stays for the
  // team," i.e. it should be that team's own colour like every other tinted
  // line, not a fixed pair. `goal` means "your side" by definition (see
  // LogTone) — an opponent's goal is always tone "oppGoal" instead — so it
  // simply reads in `userKit`, no `isOpponent` check needed. `assist` is the
  // one tone either side can carry now that the opponent's own goals are
  // named too (CanvasMatch.tsx's opponent-goal branch), so it reads
  // `isOpponent` the same way a plain "play" line already does.
  // "chance" lines are your own team's move coming back to you ("Savic plays
  // it back to …"): your kit too, not the bare green row (Mikey's playtest,
  // 24 Oct 2026).
  const kit: Kit | null =
    l.tone === "goal" || l.tone === "you" || l.tone === "chance" ? userKit
      : l.tone === "assist" ? (l.isOpponent ? oppKit : userKit)
        : l.tone === "oppGoal" ? oppKit
          : l.tone === "play" && l.isOpponent !== undefined ? (l.isOpponent ? oppKit : userKit)
            : null;

  // Goal lines still get the brief brighten-then-settle flash
  // (`kib-goal-flash`) so a goal reads as a moment and not just a
  // differently-coloured row — it now settles into the scoring team's own
  // kit colour (via the `--kib-flash-*` custom properties below) instead of
  // a fixed green.
  const tone =
    l.tone === "goal" ? "kib-goal-flash font-black"
      : l.tone === "oppGoal" ? "font-black"
        // Follows straight under its goal, indented as the supporting fact
        // rather than the headline — same team colour as the goal above it
        // now, not its own fixed shade.
        : l.tone === "assist" ? "pl-8 font-bold"
          : l.tone === "you" ? "font-bold"
            : l.tone === "chance" ? "font-bold"
              // A plain line about a specific team's play (a near-miss, a
              // blocked shot) is coloured further down, straight from that
              // team's own shirt — a flat "text-white" here would fight the
              // inline style rather than just staying out of its way.
              : kit ? "font-bold"
                : "text-white";

  // Near-solid so the colour actually reads, with ink picked the same way the
  // scoreboard picks ink for a name printed on a shirt — dark on a light kit,
  // white on a dark one — rather than one text colour fighting every club.
  const teamStyle: CSSProperties | undefined = kit
    ? {
      backgroundColor: `${kit.shirt}E6`,
      color: labelInk(kit.shirt),
      // Read only by the `goal` tone's flash animation — the CSS custom
      // property syntax isn't in React's CSSProperties typing, hence the cast.
      ...(l.tone === "goal"
        ? {
          "--kib-flash-mid": `color-mix(in srgb, ${kit.shirt} 75%, white)`,
          "--kib-flash-end": `${kit.shirt}E6`,
        }
        : {}),
    } as CSSProperties
    : undefined;

  return (
    <div
      className={`kib-line flex items-baseline gap-2 px-3 py-1.5 ${tone}`}
      style={teamStyle}
    >
      {/* The clock, not the commentary — reported directly: sitting in
          whichever team's colour the row happened to be made the timings
          hard to read at a glance. A fixed black chip keeps it legible and
          visibly separate from the line it's timing, on every row. */}
      <span className="min-w-6 shrink-0 rounded bg-black/70 px-0.5 py-0.5 text-center text-[10px] font-black tabular-nums text-white">
        {shownMinute}
      </span>
      {l.card && <CardIcon kind={l.card} />}
      <span className={`flex-1 text-[12px] leading-snug ${l.card && l.card !== "yellow" ? "font-black" : ""}`}>{l.text}</span>
    </div>
  );
}

/** A yellow, a red, or (a second yellow) both. */
function CardIcon({ kind }: { kind: NonNullable<LogLine["card"]> }) {
  const one = (colour: string) => <span className="inline-block h-[15px] w-[11px] rounded-[2px]" style={{ background: colour, boxShadow: "0 0 0 1px rgba(0,0,0,.55)" }} />;
  return (
    <span aria-label={kind === "yellow" ? "Yellow card" : kind === "red" ? "Red card" : "Second yellow card, sent off"} data-card={kind} className="flex shrink-0 gap-[2px] self-center">
      {kind !== "red" && one("#facc15")}
      {kind !== "yellow" && one("#ef4444")}
    </span>
  );
}

"use client";

/**
 * The frame every relationship game shares (Mikey, 4 Oct 2026, relationships
 * revamp): a Back button, the game's name, the bar it moves, the game itself,
 * and one result panel at the end showing exactly what changed.
 */
import { useMemo } from "react";
import type React from "react";
import { FlatPanel, SquareBar, PressButton } from "../ui";
import BackButton from "../ui/BackButton";
import PitchScope from "../ui/PitchScope";
import { MONEY_SIGN } from "@/lib/star/money";
import type { CareerState, Fixture } from "@/lib/star/types";

export interface GameResult {
  won: boolean;
  /** What the bar (or the brand's happiness) moves by. */
  gain: number;
  /** Money spent (the day off). */
  cost?: number;
  /** One line about how it went. */
  line?: string;
  /** Played with no energy or weekly actions left: it moves nothing. */
  noPay?: boolean;
}

/** The one line a drill shows when it pays nothing (lib/star/week.ts drillPays). */
export const NO_PAY_LINE = "No energy or actions: no team or garden points.";
/** The result with nothing to pay out. */
export const unpaid = <R extends GameResult>(r: R): R => ({ ...r, gain: 0, noPay: true });

export const toneOf = (v: number): [string, string] => (v >= 70 ? ["#10b981", "#6ee7b7"] : v >= 40 ? ["#eab308", "#fde047"] : ["#ef4444", "#fda4af"]);

export function GameShell({ title, who, current, tone, onBack, children }: {
  title: string; who: string; current: number; tone: string; onBack?: () => void; children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#0b1220] px-3 pb-6 pt-3 text-white" data-relgame={title}>
      <div className="mx-auto w-full max-w-sm">
        <div className="mb-3 flex items-center gap-2">
          {onBack && <BackButton onClick={onBack} />}
          <div className="min-w-0 flex-1 text-right">
            <div className="text-[18px] font-black uppercase leading-none tracking-wide" style={{ color: tone }}>{title}</div>
          </div>
        </div>
        <BarPanel who={who} value={current} />
        {children}
      </div>
    </div>
  );
}

/** The bar the game moves, as a panel. SquareBar's number is absolutely placed: it needs a relative box,
 *  or it covers the whole screen and swallows every tap. */
function BarPanel({ who, value }: { who: string; value: number }) {
  return (
    <FlatPanel fade="none" edge className="mb-3 px-2 py-2">
      <div className="mb-1 text-[11px] font-black uppercase tracking-[0.16em] text-white">{who}</div>
      <div className="relative"><SquareBar value={value} colors={toneOf(value)} className="h-[18px]">{Math.round(value)}</SquareBar></div>
    </FlatPanel>
  );
}

/**
 * The frame of a game with a ball (the manager's penalties, the extra session, the woodwork challenge): everything on
 * ONE phone screen, on the training pitch's green. One line of header, one row of the game's own (who is watching, the
 * target, the scores), and the pitch takes the room that is left. Until 25 Dec 2026 the pitch took the whole phone and
 * pushed the manager's words, the target and the scores off the top (182 to 334 px at 390 x 844).
 * On a short phone the pitch gets narrower, never taller than its room.
 */
export function PitchShell({ title, sub, who, current, onBack, row, result, onContinue, children }: {
  title: string; sub: string; who: string; current: number; onBack?: () => void;
  row: React.ReactNode; result: GameResult | null; onContinue: () => void; children: React.ReactNode;
}) {
  return (
    <PitchScope>
      <div className="flex h-[100dvh] flex-col overflow-hidden text-white" data-relgame={title} data-pitch-fit="10"
        style={{ background: "var(--sk-page, #0b1220)", padding: "max(10px, env(safe-area-inset-top)) 12px 10px" }}>
        <div className="mx-auto flex min-h-0 w-full max-w-sm flex-1 flex-col">
          <div className="mb-2 flex min-h-[36px] items-center gap-2">
            {onBack && <BackButton onClick={onBack} />}
            <div className="min-w-0 flex-1 text-right" style={{ textShadow: "0 1px 3px rgba(0,0,0,.6)" }}>
              <div className="text-[19px] font-black uppercase leading-none tracking-wide text-white">{title}</div>
              <div className="mt-1 min-h-[12px] text-[12px] font-black uppercase leading-none text-amber-300">{result ? "" : sub}</div>
            </div>
          </div>
          <div className="mb-2">{row}</div>
          {result ? (
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
              <div className="my-auto">
                <BarPanel who={who} value={Math.max(0, Math.min(100, current + result.gain))} />
                <ResultPanel result={result} who={who} current={current} onContinue={onContinue} />
              </div>
            </div>
          ) : (
            <div className="min-h-0 flex-1" style={{ containerType: "size" }}>
              <div className="relative mx-auto" style={{ width: "min(100%, 62.5cqh)" }}>{children}</div>
            </div>
          )}
        </div>
      </div>
    </PitchScope>
  );
}

/** What the match needs to draw YOU on the pitch, in your club's kit (until 25 Dec 2026 a stranger in plain blue took
 *  these kicks). One match played, so the first match's how-to cards never open here; no armband, because there is no
 *  team-mate out here to give an order to (its tip hung off the bottom of the phone). */
export function useOnPitch(career: CareerState): { career: CareerState; fixture: Fixture } {
  return useMemo(() => ({
    career: { ...career, captain: false, careerStats: { ...career.careerStats, appearances: Math.max(1, career.careerStats?.appearances ?? 0) } },
    fixture: { week: career.week, opponent: career.league?.find((t) => t.name !== career.player.club)?.name ?? "Training", home: true, played: false } as Fixture,
  }), [career]);
}

/** The big word over the pitch after a kick. */
export function PitchFlash({ text }: { text: string }) {
  return <div className="pointer-events-none absolute inset-x-0 top-1/3 z-30 text-center text-[26px] font-black uppercase text-white" style={{ textShadow: "0 2px 6px #000" }}>{text}</div>;
}

/** How many you have got so far: one mark a go. */
export function Pips({ of, got, mark }: { of: number; got: number; mark: string }) {
  return <span className="whitespace-nowrap text-[14px] font-black">{Array.from({ length: of }).map((_, i) => <span key={i} className={i < got ? "text-emerald-300" : "opacity-35"}>{mark}</span>)}</span>;
}

export function ResultPanel({ result, who, current, onContinue }: { result: GameResult; who: string; current: number; onContinue: () => void }) {
  const after = Math.max(0, Math.min(100, current + result.gain));
  const sign = result.gain > 0 ? `+${result.gain}` : `${result.gain}`;
  return (
    <div className={`mt-3 p-4 text-center ring-2 ${result.won ? "bg-emerald-900/80 ring-emerald-400" : "bg-red-950/80 ring-red-500"}`} style={{ borderRadius: 4 }} data-result={result.won ? "won" : "lost"}>
      <div className="text-[20px] font-black uppercase">{result.won ? "Nice one" : "Not this time"}</div>
      {result.line && <div className="mt-1 text-[14px] font-bold text-white">{result.line}</div>}
      <div className="mt-2 text-[15px] font-black text-white">
        {result.noPay ? NO_PAY_LINE : result.gain === 0 ? `${who} stays at ${Math.round(current)}.${result.won ? " The higher it is, the harder it moves." : ""}` : `${who} ${sign}: ${Math.round(current)} → ${Math.round(after)}`}
      </div>
      {!!result.cost && <div className="mt-1 text-[13px] font-bold text-amber-200">Cost {MONEY_SIGN}{result.cost.toLocaleString("en-GB")}</div>}
      <PressButton variant="primary" size="none" onClick={onContinue} className="mt-3 w-full rounded py-3 text-[14px] font-black uppercase">Continue →</PressButton>
    </div>
  );
}

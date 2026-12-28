"use client";
/**
 * GAME SCREENS FOR A STORY BEAT (job H, Harry 28 Nov 2026: "maybe some can be screens, like the
 * manager asking you to play left back and it being a game thing").
 *
 * A beat with `stage: "screen"` shows one of these behind the talk (Telltale's `world`), in place of
 * a still or the 3D place. The words and choices stay the talk's; the screen is the game's own paper:
 *
 *  - tactics:    the gaffer's magnet board. The beat's ending can carry `playAs` (arcs.ts
 *                applyGameScreen): your magnet moves, and career.playAs really is that position for
 *                the next match(es), then back (tickGameScreens after each match).
 *  - team-sheet: the sheet on the dressing room door, with YOUR line from the real selection
 *                (selection.ts selectionFor, which reads a story's `pick`: start or bench).
 *  - contract:   your real contract (career.contract). An ending's `contract` changes it: the old
 *                figure struck through, the new one written in.
 *  - match:      a moment in a match: the scoreboard and the minute over the pitch.
 *
 * Everything shown is read from the career, so "before" and "after" are the real thing.
 */
import type { CSSProperties, ReactNode } from "react";
import type { CareerState } from "@/lib/star/types";
import type { ArcBeat, ArcOutcome, GameScreenKind } from "@/lib/star/life/types";
import { selectionFor } from "@/lib/star/selection";
import { nextFixtureFor } from "@/lib/star/competitions";
import { formatMoney } from "@/lib/star/money";
import { shortClub } from "@/lib/star/media/grammar";
import { positionWord } from "@/lib/star/life/arcs";
import { surnameOf } from "@/lib/surname";

type Pos = "GK" | "CB" | "LB" | "RB" | "CDM" | "CM" | "CAM" | "LW" | "RW" | "ST";

/** Where each position's magnet sits on the board (x 0..1 left to right, y 0..1 top = their goal). */
const SPOT: Record<Pos, [number, number]> = {
  GK: [0.5, 0.9], LB: [0.14, 0.7], CB: [0.37, 0.74], RB: [0.86, 0.7], CDM: [0.5, 0.58], CM: [0.33, 0.48],
  CAM: [0.5, 0.36], LW: [0.16, 0.3], RW: [0.84, 0.3], ST: [0.5, 0.17],
};
/** A 4-3-3: the eleven slots (CB twice, CM twice) the board fills. */
const ELEVEN: { pos: Pos; at: [number, number] }[] = [
  { pos: "GK", at: SPOT.GK }, { pos: "LB", at: SPOT.LB }, { pos: "CB", at: [0.37, 0.74] }, { pos: "CB", at: [0.63, 0.74] }, { pos: "RB", at: SPOT.RB },
  { pos: "CDM", at: SPOT.CDM }, { pos: "CM", at: [0.3, 0.46] }, { pos: "CM", at: [0.7, 0.46] },
  { pos: "LW", at: SPOT.LW }, { pos: "ST", at: SPOT.ST }, { pos: "RW", at: SPOT.RW },
];

/** Every outcome of a beat, the talk's and the plain choices'. */
function outcomesOf(b: ArcBeat): ArcOutcome[] {
  return [...Object.values(b.event.talk?.ends ?? {}).flat(), ...b.event.choices.flatMap((c) => c.outcomes)];
}

/** What the board, the sheet or the contract on this beat proposes (the first ending that carries it). */
export function proposalOf(b: ArcBeat) {
  const all = outcomesOf(b);
  return { playAs: all.find((o) => o.playAs)?.playAs, pick: all.find((o) => o.pick)?.pick, contract: all.find((o) => o.contract)?.contract };
}

const paper: CSSProperties = { background: "linear-gradient(180deg,#f7f3e8,#ebe4d2)", color: "#1d1a14", borderRadius: 6, boxShadow: "0 18px 40px rgba(0,0,0,.55)" };
const hand: CSSProperties = { fontFamily: "'Segoe Print','Bradley Hand','Comic Sans MS',cursive" };

/** The scene's own words (the talk's narration), shown on the screen above the paper (StoryPlayer). */
let caption = "";
/** After the answer the talk shrinks to its result: the paper drops below the result chips and grows. */
let answered = false;
function Frame({ children, kicker }: { children: ReactNode; kicker: string }) {
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: "radial-gradient(120% 70% at 50% 10%, #2a3346, #0a0f1a 70%)" }} data-game-screen={kicker}>
      <div style={{ position: "absolute", left: 14, right: 14, top: answered ? 196 : 58, bottom: answered ? "40%" : "66%", display: "flex", flexDirection: "column" }}>
        {caption && !answered && <div className="mb-1.5 text-[12px] italic leading-snug text-white/80" data-screen-caption>{caption}</div>}
        {children}
      </div>
    </div>
  );
}

/** The magnet board. `moved`: your magnet is where the story put you (after the answer). */
function TacticsBoard({ career, b }: { career: CareerState; b: ArcBeat }) {
  const real = (career.player.position as Pos) ?? "ST";
  const now = ((career.playAs as Pos | null | undefined) ?? real) as Pos;
  const prop = proposalOf(b).playAs;
  const target = prop?.pos as Pos | undefined;
  const moved = !!target && now === target;
  const f = nextFixtureFor(career);
  const opp = f ? `${f.home ? "v" : "at"} ${shortClub(f.opponent)}` : "next match";
  const mates = [...(career.squad ?? [])].sort((x, y) => (y.overall ?? 0) - (x.overall ?? 0));
  // The eleven slots: you in yours (or the one he's moving you to), the gap he's asking about left empty.
  const yourSlot = ELEVEN.findIndex((s) => s.pos === now);
  const gapSlot = target && !moved ? ELEVEN.findIndex((s) => s.pos === target) : -1;
  let m = 0;
  const num = career.squadNumber ?? 9;
  return (
    <Frame kicker="tactics">
      <div className="flex items-baseline justify-between text-white">
        <span className="text-[11px] font-black uppercase tracking-[0.16em] text-white/70">Tactics board · {opp}</span>
        <span className="text-[11px] font-black text-amber-300">4-3-3</span>
      </div>
      <div className="relative mt-2 flex-1" style={{ borderRadius: 10, background: "repeating-linear-gradient(180deg,#2f7a3a 0 22px,#2a7034 22px 44px)", boxShadow: "inset 0 0 0 3px rgba(255,255,255,.75), 0 14px 30px rgba(0,0,0,.5)" }}>
        {/* the lines */}
        <div className="absolute inset-x-0 top-1/2 h-[2px] bg-white/70" />
        <div className="absolute left-1/2 top-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/70" />
        <div className="absolute left-[26%] right-[26%] top-0 h-[13%] border-2 border-t-0 border-white/70" />
        <div className="absolute bottom-0 left-[26%] right-[26%] h-[13%] border-2 border-b-0 border-white/70" />
        {ELEVEN.map((s, i) => {
          const you = moved ? s.pos === target && i === ELEVEN.findIndex((x) => x.pos === target) : i === yourSlot;
          const gap = i === gapSlot;
          const mate = !you && !gap ? mates[m++] : undefined;
          const label = you ? "YOU" : gap ? "?" : (mate?.shortName ?? (surnameOf(mate?.name ?? "") || s.pos));
          return (
            <div key={i} className="absolute -translate-x-1/2 -translate-y-1/2 text-center" style={{ left: `${s.at[0] * 100}%`, top: `${s.at[1] * 100}%` }} data-magnet={you ? "you" : gap ? "gap" : s.pos}>
              <div className="mx-auto grid h-7 w-7 place-items-center rounded-full text-[10px] font-black"
                style={you ? { background: "#f5c518", color: "#111", boxShadow: "0 0 0 3px #fff, 0 0 18px #f5c518" } : gap ? { border: "2px dashed #fff", color: "#fff", background: "rgba(0,0,0,.25)" } : { background: "#e5e7eb", color: "#111", boxShadow: "0 2px 4px rgba(0,0,0,.5)" }}>
                {you ? num : gap ? "?" : s.pos}
              </div>
              {(you || gap) && <div className="mt-0.5 max-w-[70px] truncate text-[9px] font-black uppercase text-white" style={{ textShadow: "0 1px 2px #000" }} title={label}>{label}</div>}
            </div>
          );
        })}
        {/* his arrow, from where you are to where he wants you */}
        {target && !moved && yourSlot >= 0 && gapSlot >= 0 && (
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            <defs><marker id="ah" markerWidth="6" markerHeight="6" refX="4" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill="#f5c518" /></marker></defs>
            <path d={`M${ELEVEN[yourSlot].at[0] * 100},${ELEVEN[yourSlot].at[1] * 100 + 4} Q 22,40 ${ELEVEN[gapSlot].at[0] * 100 + 3},${ELEVEN[gapSlot].at[1] * 100 - 5}`} stroke="#f5c518" strokeWidth="1.2" strokeDasharray="3 2" fill="none" markerEnd="url(#ah)" vectorEffect="non-scaling-stroke" />
          </svg>
        )}
      </div>
      {/* the line under the board: only once he has moved you (before, the arrow and his words say it) */}
      {moved && <div className="mt-2 rounded-md bg-black/55 px-3 py-1.5 text-[12px] font-bold text-white" data-board-note>
        {moved && career.life?.pa
          ? <>You play <b className="text-amber-300">{positionWord(target!)}</b> for the next {career.life.pa[1] === 1 ? "match" : `${career.life.pa[1]} matches`}, then back to {positionWord((career.life.pa[0] || real) as Pos)}.</>
          : target ? <>He wants you at <b className="text-amber-300">{positionWord(target)}</b>. You play {positionWord(now)}.</> : <>You play {positionWord(now)}.</>}
      </div>}
    </Frame>
  );
}

/** The team sheet on the dressing room door, your line from the real selection. */
function TeamSheet({ career, b }: { career: CareerState; b: ArcBeat }) {
  const v = selectionFor(career);
  const f = nextFixtureFor(career);
  const pick = career.life?.pick;
  const mates = [...(career.squad ?? [])].sort((x, y) => (y.overall ?? 0) - (x.overall ?? 0));
  const start = v.status === "1st Team";
  const you = `${career.player.firstName?.[0] ?? ""}. ${career.player.lastName ?? "You"}`.toUpperCase();
  const xi = mates.slice(0, start ? 10 : 11).map((p) => (p.shortName ?? surnameOf(p.name)).toUpperCase());
  const subs = mates.slice(start ? 10 : 11, start ? 16 : 15).map((p) => (p.shortName ?? surnameOf(p.name)).toUpperCase());
  if (start) xi.splice(Math.min(9, xi.length), 0, you); else if (v.status === "Substitute") subs.unshift(you);
  void b;
  return (
    <Frame kicker="team-sheet">
      <div className="relative mx-auto w-full max-w-[330px] flex-1 px-4 py-3" style={{ ...paper, transform: "rotate(-1.2deg)" }}>
        <div className="absolute -top-2 left-1/2 h-4 w-12 -translate-x-1/2 rotate-2 bg-amber-100/80 shadow" />
        <div className="text-center text-[10px] font-black uppercase tracking-[0.2em] text-black/50">{shortClub(career.player.club)}</div>
        <div className="text-center text-[15px] font-black uppercase" style={hand}>{f ? `${f.home ? "v" : "at"} ${shortClub(f.opponent)}` : "Saturday"}</div>
        <div className="mt-1.5 grid grid-cols-2 gap-x-3 text-[12px] leading-[1.45]" style={hand}>
          <div>{xi.map((n, i) => <div key={i} style={n === you ? { background: "#fde68a", fontWeight: 900 } : undefined} data-sheet-you={n === you ? "start" : undefined}>{i + 1}. {n}</div>)}</div>
          <div><div className="text-[10px] font-black uppercase text-black/50" style={{ fontFamily: "system-ui" }}>Subs</div>
            {subs.map((n, i) => <div key={i} style={n === you ? { background: "#fde68a", fontWeight: 900 } : undefined} data-sheet-you={n === you ? "bench" : undefined}>{n}</div>)}</div>
        </div>
      </div>
      <div className="mt-2 rounded-md bg-black/55 px-3 py-1.5 text-[12px] font-bold text-white" data-sheet-verdict={v.status}>
        {start ? "You start." : v.status === "Substitute" ? "You're on the bench." : "You're not in the squad."} {pick ? <span className="text-amber-300">The gaffer told you.</span> : <span className="text-white/60">{v.reason}</span>}
      </div>
    </Frame>
  );
}

/** Your contract, the real one; an ending's change shows as the old figure struck through. */
function ContractSheet({ career, b, before }: { career: CareerState; b: ArcBeat; before?: CareerState }) {
  const k = career.contract;
  const was = before?.contract;
  const prop = proposalOf(b).contract;
  const changed = !!was && (was.wage !== k.wage || was.seasonsRemaining !== k.seasonsRemaining);
  const offerWage = !changed && prop?.wagePct ? Math.round(k.wage * (1 + prop.wagePct / 100)) : null;
  const offerYears = !changed && prop?.years !== undefined ? prop.years : null;
  const row = (label: string, now: ReactNode, old?: ReactNode) => (
    <div className="flex items-baseline justify-between border-b border-black/10 py-1.5">
      <span className="text-[11px] font-black uppercase tracking-wide text-black/55">{label}</span>
      <span className="text-[14px] font-black">{old !== undefined && old !== null && <s className="mr-2 font-bold text-black/40">{old}</s>}{now}</span>
    </div>
  );
  return (
    <Frame kicker="contract">
      <div className="mx-auto w-full max-w-[330px] flex-1 px-4 py-3" style={paper}>
        <div className="text-[10px] font-black uppercase tracking-[0.2em] text-black/50">Player contract</div>
        <div className="text-[17px] font-black">{career.player.club}</div>
        <div className="mb-1 text-[12px] text-black/60">{career.player.firstName} {career.player.lastName}</div>
        {row("Wage a week", offerWage !== null ? <span style={{ ...hand, color: "#b91c1c" }}>{formatMoney(offerWage)}</span> : formatMoney(k.wage), offerWage !== null ? formatMoney(k.wage) : changed && was!.wage !== k.wage ? formatMoney(was!.wage) : undefined)}
        {row("Seasons left", offerYears !== null ? <span style={{ ...hand, color: "#b91c1c" }}>{offerYears}</span> : k.seasonsRemaining, offerYears !== null ? k.seasonsRemaining : changed && was!.seasonsRemaining !== k.seasonsRemaining ? was!.seasonsRemaining : undefined)}
        {row("Goal bonus", formatMoney(k.goalBonus))}
        {k.releaseClause ? row("Release clause", formatMoney(k.releaseClause)) : null}
        <div className="mt-2 text-right text-[18px]" style={hand} data-contract-state={changed ? "signed" : prop ? "offer" : "as-is"}>{changed ? "Signed ✓" : prop ? "Sign here: ______" : ""}</div>
      </div>
    </Frame>
  );
}

const ORD: Record<string, number> = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10, eleventh: 11, twelfth: 12, fifteenth: 15, twentieth: 20, thirtieth: 30, fortieth: 40, fiftieth: 50, sixtieth: 60, seventieth: 70, eightieth: 80, ninetieth: 90 };
const TENS: Record<string, number> = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
/** "Ninety-third minute" → 93; "Sixty-one minutes in" → 61; "half time" → 45; "Full time" → 90. */
export function minuteIn(text: string): number | null {
  const t = text.toLowerCase();
  const m = /\b(?:(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)-)?([a-z]+) minute/.exec(t);
  if (m) {
    const tail = ORD[m[2]] ?? TENS[m[2]] ?? null;
    if (tail !== null) return (m[1] ? TENS[m[1]] : 0) + tail;
  }
  const n = /\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)-(one|two|three|four|five|six|seven|eight|nine) minutes in/.exec(t);
  if (n) return TENS[n[1]] + ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine"].indexOf(n[2]) + 1;
  if (/half time/.test(t)) return 45;
  if (/full time|at the whistle/.test(t)) return 90;
  return null;
}

/** A moment in a match: the pitch under the floodlights and the scoreboard with the minute. */
function MatchMoment({ career, b, setup }: { career: CareerState; b: ArcBeat; setup: string }) {
  const f = nextFixtureFor(career);
  const min = minuteIn(setup);
  void b;
  return (
    <div className="absolute inset-0 overflow-hidden" data-game-screen="match" style={{ background: "linear-gradient(180deg,#0b1220 0%,#16351f 30%,#2f7a3a 31%,#2a7034 100%)" }}>
      <div className="absolute inset-x-0 top-[31%] bottom-0" style={{ background: "repeating-linear-gradient(90deg,rgba(255,255,255,.05) 0 40px,transparent 40px 80px)" }} />
      <div className="absolute left-[-10%] right-[-10%] top-[46%] h-[2px] bg-white/60" style={{ transform: "perspective(400px) rotateX(60deg)" }} />
      {[0.18, 0.82].map((x) => <div key={x} className="absolute top-[6%] h-16 w-16 rounded-full" style={{ left: `${x * 100}%`, background: "radial-gradient(circle,#fffbe6,rgba(255,251,230,0) 70%)" }} />)}
      <div className="absolute left-1/2 top-[64px] flex -translate-x-1/2 items-stretch overflow-hidden rounded-md text-white shadow-xl" data-scoreboard>
        <span className="bg-black/85 px-2.5 py-1 text-[12px] font-black uppercase">{shortClub(career.player.club)}</span>
        <span className="bg-white px-2 py-1 text-[12px] font-black text-black">LIVE</span>
        <span className="bg-black/85 px-2.5 py-1 text-[12px] font-black uppercase">{f ? shortClub(f.opponent) : "Them"}</span>
        <span className="bg-amber-400 px-2 py-1 text-[12px] font-black text-black" data-minute={min ?? ""}>{min !== null ? `${min}'` : "—"}</span>
      </div>
    </div>
  );
}

/** The screen for a beat, or null (a "game" beat keeps its still; the game itself opens after). */
export function gameScreenFor(kind: GameScreenKind | undefined, career: CareerState, b: ArcBeat, before?: CareerState, setup = "", words = "", after = false): ReactNode {
  caption = words;
  answered = after;
  switch (kind) {
    case "tactics": return <TacticsBoard career={career} b={b} />;
    case "team-sheet": return <TeamSheet career={career} b={b} />;
    case "contract": return <ContractSheet career={career} b={b} before={before} />;
    case "match": return <MatchMoment career={career} b={b} setup={setup} />;
    default: return null;
  }
}

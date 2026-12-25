"use client";

/** THE CARDS ROUND THE KICKS: the score card (before a kick, and after one that changed it), the cut between two moments, who you are now. And the small pieces over the pitch: the score, your foot, the line. No football here. */
import { useEffect, useState, type ReactNode } from "react";
import type { Score } from "@/lib/star/storyMode/match/score";
import type { Board, Side } from "@/lib/star/storyMode/match/teams";
import type { StoryMood, StoryPlace } from "@/lib/star/storyMode/types";
import { Picture } from "../pictures";

export type Foot = "left" | "right";
const isMin = (m: string) => /^\d+$/.test(m);
/** "74" → 74', "HT" → HALF-TIME, "P5" → PENALTY FIVE. */
export const minuteWords = (m: string): string => (isMin(m) ? `${m}'` : m === "HT" ? "Half-time" : /^P\d$/.test(m) ? "The fifth penalty" : m);
export const minuteShort = (m: string): string => (isMin(m) ? `${m}'` : m === "HT" ? "HT" : /^P\d$/.test(m) ? "PENS" : m);

/** A score that rolls over when it changes. */
function Digits({ n }: { n: number }) {
  return <span className="sm-num"><span key={n} className="sm-roll">{n}</span></span>;
}

export function ScoreBoard({ us, them, score, minute, board, marks, name }: { us: Side; them: Side; score: Score; minute: string; board: Board; marks: ("in" | "out" | null)[]; name: string }) {
  const dots = (list: ("in" | "out" | null)[]) => <span className="sm-marks">{list.map((m, i) => <i key={i} data-m={m ?? "next"} />)}</span>;
  return (
    <div className="sm-board" data-sm-board>
      <div className="sm-bar">
        {board === "tries" ? dots(marks) : board === "duel" ? (
          <><b style={{ borderColor: us.shirt }}>{us.short}</b>{dots(marks.filter((_, i) => i % 2 === 0))}<em /> {dots(marks.filter((_, i) => i % 2 === 1))}<b className="sm-r" style={{ borderColor: them.shirt }}>{them.short}</b></>
        ) : (
          <><b style={{ borderColor: us.shirt }}>{us.short}</b><span className="sm-score"><Digits n={score[0]} /><em>-</em><Digits n={score[1]} /></span><b className="sm-r" style={{ borderColor: them.shirt }}>{them.short}</b></>
        )}
        {board === "score" || board === "pens" ? <u>{minuteShort(minute)}</u> : null}
      </div>
      {name ? <small key={name} className="sm-who">{name}</small> : null}
    </div>
  );
}

/** A pair of boots from behind, the one you strike with lit. */
export function Boots({ foot, onPick }: { foot: Foot; onPick?: (f: Foot) => void }) {
  const sole = (f: Foot) => (
    <svg viewBox="0 0 40 74" aria-hidden style={{ transform: f === "right" ? "scaleX(-1)" : undefined }}>
      <path d="M24 2c8 0 12 9 12 20 0 9-3 13-4 20-1 5 1 9 1 15 0 9-5 15-12 15S9 66 9 57c0-7 2-10 1-16C9 34 4 29 4 20 4 9 13 2 24 2Z" />
      {[[22, 11], [13, 19], [27, 21], [17, 31], [26, 33], [15, 57], [26, 57], [20, 65]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.5" />)}
    </svg>
  );
  const one = (f: Foot): ReactNode => (onPick
    ? <button key={f} type="button" data-on={foot === f} data-boot={f} aria-pressed={foot === f} onClick={() => onPick(f)}>{sole(f)}<span>{f}</span></button>
    : <span key={f} data-on={foot === f} data-boot={f} className="sm-boot">{sole(f)}{foot === f ? <span>{f}</span> : null}</span>);
  return <div className="sm-boots" data-pick={onPick ? "" : undefined}>{one("left")}{one("right")}</div>;
}

/** What a card says. */
export interface CardWords {
  board: Board; us: Side; them: Side; score: Score;
  minute: string;
  /** Where: "The Rec". And the script's own name for a kick-about, when nobody keeps score. */
  where: string; title?: string;
  /** Instead of the minute: "Full time". */
  words?: string;
  /** One line, only when the script has one. */
  said?: string;
  place: StoryPlace; mood: StoryMood;
}
const pad = (list: Score) => Math.max(...list.map((n) => String(n).length));

/** The place itself, a still of it (public/star/story), a slow step towards it. Only as dark as the words need. */
function Place({ place, mood }: { place: StoryPlace; mood: StoryMood }) {
  return <><span className="sm-still"><Picture name={`place-${place}-${mood}`} mood={mood} now /></span><span className="sm-dusk" /></>;
}
/** Two sides, two numbers: yours in the amber of HALF, theirs in the paper of EACH. */
function Rows({ us, them, score, was }: { us: Side; them: Side; score: Score; was?: Score }) {
  const [turned, setTurned] = useState(() => !was || !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => { if (turned) return; const t = window.setTimeout(() => setTurned(true), TURN_MS); return () => window.clearTimeout(t); }, [turned]);
  const now = turned || !was ? score : was;
  return <>{[us, them].map((s, i) => (
    <span key={i} className="sm-row" data-half={i}><i style={{ background: s.shirt }} /><b>{s.name}</b><em style={{ minWidth: `${pad(score) * 0.56}em` }}><span key={now[i]} data-turn={was && turned && was[i] !== score[i] ? "" : undefined}>{now[i]}</span></em></span>
  ))}</>;
}
const TURN_MS = 550;

/**
 * THE SCORE CARD: before a kick, and on the way back when the score has changed (`was`: the old number turns over).
 * It holds the screen while the match, or the place, gets ready behind it. No ring: it moves, and it leaves when it can.
 */
export function ScoreCard({ card, was, kind, onSkip }: { card: CardWords; was?: Score; kind: "kickoff" | "back"; onSkip: () => void }) {
  const { board, us, them, score, where, title, said } = card;
  const own = title && title !== where ? title.slice(title.indexOf(": ") + 2 * Number(title.includes(": "))) : "";
  const two = board === "score" || board === "pens";
  return (
    <button type="button" className="sm-card sm-score-card" data-sm-card={kind} onClick={onSkip}>
      <Place place={card.place} mood={card.mood} />
      <span className="sm-low">
        {two ? <><span className="sm-head"><b>{where}</b><u>{card.words || minuteWords(card.minute)}</u></span><Rows us={us} them={them} score={score} was={was} /></>
          : <><span className="sm-here">{where}</span>{own ? <span className="sm-own">{own}</span> : null}</>}
        {said ? <span className="sm-said">{said}</span> : null}
      </span>
    </button>
  );
}

/** Between two kicks. `who`: you are somebody else now. */
export function CutCard({ card, who, onSkip }: { card: CardWords; who?: { name: string; number: number; colour: string; line: string }; onSkip: () => void }) {
  const { said, score, us, them, board } = card;
  return (
    <button type="button" className="sm-card sm-cut" data-sm-card="cut" onClick={onSkip}>
      <Place place={card.place} mood={card.mood} />
      {who ? (
        <span className="sm-low sm-you">
          <span className="sm-where">You are</span>
          <span className="sm-name" style={{ ["--c" as string]: who.colour }}>{who.name}{who.number ? <i>{who.number}</i> : null}</span>
          <span className="sm-said">{who.line}</span>
        </span>
      ) : (
        <span className="sm-low">
          <span className="sm-clock">{minuteWords(card.minute)}</span>
          {said ? <><span className="sm-said">{said}</span>{board === "score" ? <span className="sm-mini"><b>{us.short}</b>{score[0]} - {score[1]}<b>{them.short}</b></span> : null}</> : null}
        </span>
      )}
    </button>
  );
}

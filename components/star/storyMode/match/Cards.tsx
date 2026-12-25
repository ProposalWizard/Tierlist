"use client";

/** THE CARDS ROUND THE KICKS: the kick-off, the cut between two moments, who you are now, the final score. And the small pieces over the pitch: the score, your foot, the line. No football here. */
import type { ReactNode } from "react";
import type { Score } from "@/lib/star/storyMode/match/score";
import type { Board, Side } from "@/lib/star/storyMode/match/teams";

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

export function KickOffCard({ us, them, score, minute, where, board, title, ready, onSkip }: { us: Side; them: Side; score: Score; minute: string; where: string; board: Board; title: string; ready: boolean; onSkip: () => void }) {
  const two = board === "score" || board === "pens";
  return (
    <button type="button" className="sm-card sm-kickoff" data-sm-card="kickoff" data-ready={ready} onClick={onSkip}>
      <span className="sm-half" style={{ background: us.shirt }} /><span className="sm-half sm-half2" style={{ background: them.shirt }} />
      <span className="sm-shade" />
      <span className="sm-col">
        <span className="sm-where">{where}</span>
        {two ? (
          <>
            <span className="sm-team">{us.name}</span>
            <span className="sm-big">{score[0]}<i>-</i>{score[1]}</span>
            <span className="sm-team">{them.name}</span>
            <span className="sm-min">{minuteWords(minute)}</span>
          </>
        ) : <span className="sm-team sm-one">{board === "duel" ? `${us.name} v ${them.name}` : title}</span>}
      </span>
      <span className="sm-wait" data-ready={ready}>{ready ? "" : <i />}</span>
    </button>
  );
}

/** Between two kicks. `who`: you are somebody else now. */
export function CutCard({ minute, said, score, us, them, board, who, onSkip }: { minute: string; said?: string; score: Score; us: Side; them: Side; board: Board; who?: { name: string; number: number; colour: string; line: string }; onSkip: () => void }) {
  return (
    <button type="button" className="sm-card sm-cut" data-sm-card="cut" onClick={onSkip}>
      {who ? (
        <span className="sm-col sm-you">
          <span className="sm-where">You are</span>
          <span className="sm-name" style={{ ["--c" as string]: who.colour }}>{who.name}{who.number ? <i>{who.number}</i> : null}</span>
          <span className="sm-said">{who.line}</span>
        </span>
      ) : (
        <span className="sm-col">
          <span className="sm-clock">{minuteWords(minute)}</span>
          {said ? <><span className="sm-said">{said}</span>{board === "score" ? <span className="sm-mini"><b>{us.short}</b>{score[0]} - {score[1]}<b>{them.short}</b></span> : null}</> : null}
        </span>
      )}
    </button>
  );
}

export function EndCard({ words, us, them, score, said, onSkip }: { words: string; us: Side; them: Side; score: Score; said?: string; onSkip: () => void }) {
  return (
    <button type="button" className="sm-card sm-kickoff sm-end" data-sm-card="end" onClick={onSkip}>
      <span className="sm-half" style={{ background: us.shirt }} /><span className="sm-half sm-half2" style={{ background: them.shirt }} />
      <span className="sm-shade" />
      <span className="sm-col">
        <span className="sm-where">{words}</span>
        <span className="sm-team">{us.name}</span>
        <span className="sm-big">{score[0]}<i>-</i>{score[1]}</span>
        <span className="sm-team">{them.name}</span>
        {said ? <span className="sm-said">{said}</span> : null}
      </span>
    </button>
  );
}

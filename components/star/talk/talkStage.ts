"use client";
/**
 * THE LINK BETWEEN THE WORDS AND THE PLACE (Harry, 25 Dec 2026). A talk is two things drawn by two people: the words
 * (TalkUI) and the 3D place behind them. They share one TalkStage:
 *  - the place says when it is on the screen (`setReady`), so nothing can be read before it is;
 *  - the place says where each head is, every frame (`headOf`), so the bubble sits by the man who speaks;
 *  - the words say what happens as it happens (`cue`): this line, said like this, for this long; he takes it like that.
 *    The place acts it: the face, the body, the camera.
 *
 * Whoever shows a talk makes one (`useTalkStage`) and hands it to both. A place that cannot act (an old one) may
 * only call `setReady(true)`; the words then use the subtitle.
 */
import { useEffect, useRef, useState } from "react";
import type { TalkFeel } from "@/lib/star/life/talkFeel";
import type { HeadOnStage } from "./talkText";

export interface TalkCue {
  /** Counts up. */
  n: number;
  /** tell: a caption, nobody speaks · say: `who` speaks · ask: your answers are up · react: `who` takes what was
   *  just said · after: it is over, the last picture of it. */
  kind: "tell" | "say" | "ask" | "react" | "after";
  /** "you", a person's id, or "" (nobody). */
  who: string;
  text: string;
  /** How long the words will be up at a slow reader's speed. */
  seconds: number;
  feel: TalkFeel | null;
  /** The line this whole moment turns on: closer, slower. */
  big?: boolean;
  /** The first cue of a new exchange (he has just heard your answer, or it is the start). */
  first?: boolean;
}

export class TalkStage {
  private up: boolean | null = null;
  private shown = false;
  private subs = new Set<() => void>();
  private ears = new Set<(c: TalkCue) => void>();
  private n = 0;
  last: TalkCue | null = null;
  /** Set by the place: where this person's head is on the screen now (CSS px from the stage's top left). */
  headOf: ((who: string) => HeadOnStage | null) | null = null;

  /** null: nobody has said; false: building; true: on the screen. */
  get ready(): boolean | null { return this.up; }
  /** The words may be read (and spoken aloud). */
  get words(): boolean { return this.shown; }
  setReady(v: boolean | null) { if (this.up !== v) { this.up = v; this.tell(); } }
  setWords(v: boolean) { if (this.shown !== v) { this.shown = v; this.tell(); } }
  subscribe(f: () => void) { this.subs.add(f); return () => { this.subs.delete(f); }; }
  private tell() { this.subs.forEach((f) => f()); }

  cue(c: Omit<TalkCue, "n">) { this.last = { ...c, n: ++this.n }; const l = this.last; this.ears.forEach((f) => f(l)); }
  /** Hear the cues; the last one is played at once, so a place that comes up late starts where the words are. */
  onCue(f: (c: TalkCue) => void) { this.ears.add(f); if (this.last) f(this.last); return () => { this.ears.delete(f); }; }
  head(who: string): HeadOnStage | null { return this.headOf?.(who) ?? null; }
}

export function useTalkStage(): TalkStage {
  const r = useRef<TalkStage | null>(null);
  r.current ??= new TalkStage();
  return r.current;
}

/** Seconds the words wait for the place at most: a slow phone is never stuck looking at nothing. */
export const WAIT_MOST = 14;

/** May the words show? At once when there is no place to wait for; else when it is on the screen, or after WAIT_MOST.
 *  Once they may, they always may: the words never go away again. */
export function useWordsMay(stage: TalkStage | undefined, waits: boolean): boolean {
  const [may, set] = useState(!waits);
  useEffect(() => {
    if (may || !stage) { if (!stage) set(true); return; }
    if (!waits) { set(true); return; }
    const look = () => { if (stage.ready === true) set(true); };
    look();
    const off = stage.subscribe(look);
    // (test pages: window.__talkWait = seconds)
    const most = (window as unknown as { __talkWait?: number }).__talkWait ?? WAIT_MOST;
    const id = window.setTimeout(() => set(true), most * 1000);
    return () => { off(); window.clearTimeout(id); };
  }, [may, stage, waits]);
  useEffect(() => { if (stage && may) stage.setWords(true); return () => stage?.setWords(false); }, [stage, may]);
  // (test pages and the checker read it)
  useEffect(() => { if (stage) (window as unknown as { __talkStage?: TalkStage }).__talkStage = stage; }, [stage]);
  return may;
}

/** Are the words up (for the recorded voices, which wait with them)? */
export function useWordsUp(stage: TalkStage): boolean {
  const [up, set] = useState(stage.words);
  useEffect(() => { const f = () => set(stage.words); f(); return stage.subscribe(f); }, [stage]);
  return up;
}

/**
 * lib/liveTurn.ts — whose turn is it? The rules of a spoken conversation on a
 * live share (lib/liveTalk.ts), with no browser in them, so every case can be
 * tested with made-up times (tests/star/liveTurn.mts).
 *
 * Words go in as the browser hears them, first as guesses ("live words"), then
 * as a finished line. Out come the things to do:
 *   chime  it heard its name
 *   ask    send this question now (an earlier one still on its way is dropped)
 *   drop   the words changed: forget the answer that is on its way
 *   hush   stop talking
 *   line   write this line down
 *
 * A stretch of speech is known by when it started (`from`), so "did this start
 * while Claude was talking?" and "is this the same sentence?" are simple.
 */
import { TALK, askIn, hushIn, isEcho, isFollowUp, isHush, nameLast, plainQuestion, sameAsk, stripEcho, tidyNames, unfinished } from "./liveTalk";

export type TurnAct =
  | { do: "chime" }
  | { do: "ask"; q: string; from: number }
  | { do: "drop" }
  | { do: "hush" }
  | { do: "line"; text: string; from: number };

interface Asked { q: string; from: number; wordsAt: number }

export class Turn {
  on = true;
  /** On a phone a plain question needs no name (Harry, 25 Dec 2026: "Can you see this" got no answer). */
  free = false;
  /** The question that was sent last, until its answer is over. */
  private asked: Asked | null = null;
  /** The last question that was sent, in its finished words. */
  words = "";
  /** A question waiting for a short silence. */
  private waiting: (Asked & { due: number }) | null = null;
  private lastText = "";
  private lastFrom = -1;
  private namedAt = 0;
  private chimed = -1;
  private wrote = -1;
  private deaf = -1;
  /** Everything said out loud in this answer, and when. */
  private spoken = "";
  private speaking = false;
  private speakFrom = 0;
  private quietAt = 0;
  private askedBack = false;
  /** When the last new word of yours was heard. */
  wordsAt = 0;

  /** Quiet long enough for Claude to start talking? */
  mayTalk(now: number, ms: number = TALK.holdMs) { return now - this.wordsAt >= ms; }
  /** Is a question on its way, or waiting to go? */
  get busy() { return !!this.asked || !!this.waiting; }
  /** Still waiting for the short silence: call tick() soon. */
  get due() { return this.waiting?.due ?? null; }
  get talking() { return this.speaking; }
  /** Only its name was said a moment ago: the next words are for it. */
  named(now: number) { return !!this.namedAt && now - this.namedAt < TALK.nameThenAskMs; }

  talkStarts(now: number) { if (!this.speaking) { this.speaking = true; this.speakFrom = now; } }
  /** Each sentence as it goes to the speakers. `fresh` = the first one of a new answer. */
  says(text: string, fresh: boolean) { this.spoken = fresh ? text : `${this.spoken} ${text}`; }
  talkEnds(now: number) {
    if (this.speaking) { this.speaking = false; this.quietAt = now; this.askedBack = /\?["')\]]*\s*$/.test(this.spoken); }
    this.asked = null;
  }
  /** The voice never started (an iPhone blocks it): the answer was shown, so it counts as given. */
  talkLost(now: number) { this.speaking = false; this.quietAt = now; this.askedBack = /\?["')\]]*\s*$/.test(this.spoken); this.asked = null; this.spoken = ""; }
  /** The answer came to nothing (an error, or an empty one). */
  answerLost() { if (!this.speaking) this.asked = null; }
  /** This stretch's line is written already (the answer was quicker than the finished line). */
  lineWritten(from: number) { this.wrote = from; }
  setOn(on: boolean) { this.on = on; if (!on) { this.waiting = null; this.asked = null; this.namedAt = 0; } }

  /** Typed: always meant for Claude. */
  typed(text: string, now: number): TurnAct[] {
    if (!this.on) return [];
    this.waiting = null; this.wordsAt = 0;
    this.asked = { q: askIn(text) || text, from: now, wordsAt: 0 };
    this.words = this.asked.q;
    return [{ do: "ask", q: this.asked.q, from: now }];
  }

  tick(now: number): TurnAct[] {
    const w = this.waiting;
    if (!w || now < w.due) return [];
    this.waiting = null; this.asked = w; this.words = w.q; this.namedAt = 0;
    return [...this.chime(w.from), { do: "ask", q: w.q, from: w.from }];
  }
  /** Its sound, once for each stretch of speech. */
  private chime(from: number): TurnAct[] {
    if (this.chimed === from) return [];
    this.chimed = from;
    return [{ do: "chime" }];
  }

  /** Live words (`final` false) or a finished line, from a stretch of speech that started at `from`. */
  hear(text: string, final: boolean, from: number, now: number): TurnAct[] {
    const t = tidyNames(text);
    if (!t) {
      // Nothing but its name over and over: the browser is stuck, nobody is asking.
      if (!text.trim()) return [];
      const had = this.asked?.from === from || this.waiting?.from === from;
      if (this.waiting?.from === from) this.waiting = null;
      if (this.asked?.from === from) this.asked = null;
      this.namedAt = 0;
      return had && !this.speaking ? [{ do: "drop" }] : [];
    }
    // New words? The finished line only tidies the live words, so it isn't you still talking.
    const changed = this.lastFrom === from ? !final && t !== this.lastText : true;
    this.lastText = t; this.lastFrom = from;
    const line = (s: string): TurnAct[] => (final && s && this.wrote !== from ? [{ do: "line", text: s, from }] : []);

    // Did this stretch start while Claude was talking (or just after)?
    const over = !!this.spoken && ((this.speaking && now >= this.speakFrom) || (!this.speaking && from < this.quietAt + TALK.echoMs)) && from >= this.speakFrom - TALK.echoMs;
    let mine = t;
    if (over) {
      if (this.speaking && this.deaf !== from && hushIn(t, this.spoken)) { this.deaf = from; this.asked = null; this.waiting = null; this.speaking = false; this.quietAt = now; this.askedBack = false; return [{ do: "hush" }]; }
      mine = stripEcho(t, this.spoken);
      if (!mine || (mine === t && isEcho(t, this.spoken))) return []; // Claude's own voice: not written down either
    }
    if (this.deaf === from) return []; // the rest of a "stop"
    if (changed) this.wordsAt = now;

    if (isHush(mine)) {
      const had = this.busy;
      this.waiting = null; this.asked = null; this.namedAt = 0;
      return [...(had ? [{ do: "drop" } as TurnAct] : []), ...line(mine)];
    }
    if (!this.on) return line(mine);

    const named = askIn(mine);
    // The name as the last word may still be talk about it ("I think Claude …"): then the sound waits for the question.
    const acts = named !== null && !nameLast(mine) ? this.chime(from) : [];
    const q = this.question(mine, named, from, now, over);
    if (q === null) {
      // It looked like a question a moment ago and isn't one after all.
      if (this.waiting?.from === from) this.waiting = null;
      if (this.asked?.from === from) { acts.push(this.speaking ? { do: "hush" } : { do: "drop" }); if (this.speaking) { this.speaking = false; this.quietAt = now; } this.asked = null; }
      return [...acts, ...line(mine)];
    }
    if (q === "") { this.namedAt = now; return [...acts, ...line(mine)]; } // just the name: the next words are the question

    const now_: Asked = { q, from, wordsAt: now };
    if (this.asked && sameAsk(this.asked.q, q)) {
      // Already asked, the moment you paused.
      this.asked = { ...this.asked, q, wordsAt: changed ? now : this.asked.wordsAt };
      this.words = q;
      this.waiting = null;
      return [...acts, ...line(mine)];
    }
    if (this.asked) {
      // More words, or other words: that answer is no use any more.
      acts.push(this.speaking ? { do: "hush" } : { do: "drop" });
      if (this.speaking) { this.speaking = false; this.quietAt = now; }
      this.asked = null;
    }
    acts.push(...line(mine));
    if (final && !unfinished(q)) { this.waiting = null; this.namedAt = 0; this.asked = now_; this.words = q; return [...acts, ...this.chime(from), { do: "ask", q, from }]; }
    if (changed || !this.waiting || final) this.waiting = { ...now_, due: now + (unfinished(q) ? TALK.unfinishedMs : TALK.earlyMs) };
    return acts;
  }

  /** The question in these words: null = just talk, "" = only the name. */
  private question(t: string, named: string | null, from: number, now: number, over: boolean): string | null {
    const before = this.asked ?? this.waiting;
    if (named !== null) return named;
    // The same stretch, or carrying on after a short pause: more of the same question.
    if (before && from !== before.from && from - before.wordsAt < TALK.carryOnMs) { this.chimed = from; return `${before.q} ${t}`; }
    if (this.namedAt && from - this.namedAt < TALK.nameThenAskMs) return t;
    // Straight after an answer, no name is needed.
    const since = (over ? now : from) - this.quietAt;
    if (this.quietAt && !this.speaking && since < (this.askedBack ? TALK.replyMs : TALK.followMs) && isFollowUp(t, this.askedBack)) return t;
    if (this.free && !this.speaking && !over && plainQuestion(t)) return t;
    return null;
  }
}

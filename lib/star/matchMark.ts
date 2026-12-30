/**
 * lib/star/matchMark.ts — "a match is being played", and how far it got.
 *
 * A refresh during a match cannot bring the match back (the ninety minutes
 * live in the page's memory, never in the save), so the game opens on Home
 * with the match unplayed. That used to happen without a word (card D10,
 * 24 Dec 2026). Now the match leaves a small note on this device when it
 * kicks off and keeps the minute on it; full time takes the note away. A
 * note still there when a career opens means the match was cut off, and
 * components/star/MatchNotFinished.tsx says so.
 *
 * Its own key, never in the career: nothing here can touch a save.
 *
 * `matchRunning()` is also how the save bars know a match is on, so a tap on
 * one can wait until full time (card D5, components/star/careers/SaveMessages.tsx).
 */
import type { CareerState, Fixture } from "./types";

const KEY = "star-match-left-v1";

export interface MatchMark {
  season: number;
  week: number;
  opponent: string;
  competition: string;
  home: boolean;
  /** Who you were playing for: your club, or your country. */
  us: string;
  minute: number;
  at: number;
}

const keyOf = (scope: string) => `${KEY}::${scope}`;

let live: { scope: string; mark: MatchMark } | null = null;

function write(): void {
  if (!live) return;
  try { localStorage.setItem(keyOf(live.scope), JSON.stringify(live.mark)); } catch { /* full or blocked: only the message is lost */ }
}

/** Kick-off. The same match again (a re-render) keeps the minute it had. */
export function markMatchStarted(scope: string, career: Pick<CareerState, "season">, f: Fixture, us: string, now = Date.now()): void {
  const mark: MatchMark = {
    season: career.season, week: f.week, opponent: f.opponent, competition: f.competition ?? "",
    home: f.home, us, minute: 0, at: now,
  };
  if (live && live.scope === scope && sameMatch(live.mark, mark)) return;
  live = { scope, mark };
  write();
}

/** The match clock moved (CanvasMatch setClock). Does nothing unless a real match is marked. */
export function markMatchMinute(minute: number): void {
  if (!live || !Number.isFinite(minute)) return;
  const m = Math.max(0, Math.floor(minute));
  if (m <= live.mark.minute) return;
  live.mark = { ...live.mark, minute: m };
  write();
}

/** Full time (or the match screen shut some other way inside the game). */
export function markMatchOver(): void {
  if (!live) return;
  clearLeftMatch(live.scope);
  live = null;
}

export function clearLeftMatch(scope: string): void {
  try { localStorage.removeItem(keyOf(scope)); } catch { /* ignore */ }
}

function sameMatch(a: MatchMark, b: MatchMark): boolean {
  return a.season === b.season && a.week === b.week && a.opponent === b.opponent
    && a.competition === b.competition && a.home === b.home;
}

/**
 * The match this career was cut off in, or null. Only while it is still the
 * next game: if it has been played since (on another device, or simulated),
 * or a different career sits in the slot now, the note is out of date and is
 * thrown away.
 */
export function leftMatchOf(scope: string, career: Pick<CareerState, "season">, next: Fixture | null): MatchMark | null {
  if (live?.scope === scope) return null; // being played, or just finished, on this very page
  let m: MatchMark | null = null;
  try {
    const raw = localStorage.getItem(keyOf(scope));
    m = raw ? (JSON.parse(raw) as MatchMark) : null;
  } catch { m = null; }
  if (!m || typeof m !== "object" || typeof m.opponent !== "string" || typeof m.minute !== "number") {
    if (m !== null) clearLeftMatch(scope);
    return null;
  }
  const still = !!next && !next.played && sameMatch(m, {
    season: career.season, week: next.week, opponent: next.opponent, competition: next.competition ?? "",
    home: next.home, us: "", minute: 0, at: 0,
  });
  if (!still) { clearLeftMatch(scope); return null; }
  return m;
}

/** "53rd" */
export function ordinal(n: number): string {
  const t = n % 100;
  if (t >= 11 && t <= 13) return `${n}th`;
  return `${n}${n % 10 === 1 ? "st" : n % 10 === 2 ? "nd" : n % 10 === 3 ? "rd" : "th"}`;
}

export function leftWords(minute: number): string {
  if (minute < 1) return "You left at kick-off.";
  if (minute > 90) return "You left after the 90th minute.";
  return `You left in the ${ordinal(minute)} minute.`;
}

// ── Is a match on right now? ────────────────────────────────────────────────

let running = false;
const listeners = new Set<(on: boolean) => void>();
export function matchRunning(): boolean { return running; }
export function setMatchRunning(on: boolean): void {
  if (on === running) return;
  running = on;
  listeners.forEach((fn) => { try { fn(on); } catch { /* a listener never breaks the match */ } });
}
export function onMatchRunningChange(fn: (on: boolean) => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

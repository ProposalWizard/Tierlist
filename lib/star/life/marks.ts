/**
 * "DEN WILL REMEMBER THAT." — AND IT COMES BACK AROUND (job V, Harry 28 Nov 2026).
 *
 * From the research: Telltale's "Clementine will remember that" was loved, then criticised when it
 * led nowhere; Supermassive: "remind the player what they said earlier ... it says to the player,
 * you're being listened to". Harry: "a good feature, will love it if it can come back around."
 *
 * Two marks, both small, both fade in and out (components/star/life/MemoryMark.tsx):
 *  1. THE MARK. An answer leaves a person a memory that matters: "Den will remember that."
 *     The memory tag decides it: a tag in the words table (book/memoryWords.json) written at
 *     strength 2 or 3 shows it. `"mark": false` on the `remember` hides it; `"mark": true` shows it
 *     for a strength-1 memory too. A tag that is not in the table never shows a mark.
 *  2. THE PAYOFF. A later beat (this story or another, seasons on) reads that memory and a line,
 *     a reply or the outcome changes because of it: "Den remembered: you came to the rec fundraiser."
 *     The words after the colon are the tag's line in the table.
 *
 * NEVER AN EMPTY PROMISE: the checker (`markProblems`, run by validateArcBook) fails a tag in the
 * table that nothing in the book reads, and a memory that is read somewhere and written at
 * strength 2+ with no words in the table (it would pay off with no mark and no words).
 *
 * Nothing here goes in the save. The report (`scripts/life/memory-marks-report.mts`) listens with
 * `MARK_LOG.on`.
 */
import type { CareerState } from "../types";
import type { LifeState, Remember } from "./types";
import type { CondCtx } from "./cond";
import { holds } from "./cond";
import { personInfo } from "./people";
import WORDS from "./book/memoryWords.json";

/** Tag → what you did, in plain words after "Den remembered: " ("you came to the rec fundraiser"). */
export const MEMORY_WORDS: Record<string, string> = Object.fromEntries(Object.entries(WORDS as Record<string, string>).filter(([k]) => !k.startsWith("_")));

/** Does this memory, as written, show "X will remember that."? */
export function isMarked(r: Pick<Remember, "tag" | "strength"> & { mark?: boolean }): boolean {
  if (r.mark === false) return false;
  if (!MEMORY_WORDS[r.tag]) return false;
  return r.mark === true || r.strength >= 2;
}

/** One memory coming back: who remembers, and what. */
export interface Payoff { slot: string; pid: string; who: string; tag: string; words: string }

export const markLine = (who: string) => `${who} will remember that.`;
export const payoffLine = (p: Pick<Payoff, "who" | "words">) => `${p.who} remembered: ${p.words}.`;

const MEM_RE = /(!?)mem\(([a-z]+),([^)]+)\)/g;

/** The memories a condition reads that are really there (not the `!mem(...)` ones), when it holds. */
export function memHits(src: string | undefined, ctx: CondCtx): { slot: string; tag: string }[] {
  if (!src || !src.includes("mem(") || !holds(src, ctx)) return [];
  const out: { slot: string; tag: string }[] = [];
  for (const m of Array.from(src.matchAll(MEM_RE))) {
    if (m[1]) continue;
    const slot = m[2];
    const tags = Array.from(m[3].matchAll(/'([^']+)'/g)).map((x) => x[1]);
    const list = slot === "squad" ? ctx.life.squad : slot === "you" ? ctx.life.self : ctx.life.people[ctx.cast[slot] ?? ""]?.m;
    const got = tags.find((t) => (list ?? []).some(([x]) => x === t));
    if (got) out.push({ slot, tag: got });
  }
  return out;
}

/** The memories behind the `{if mem(...)}…{/if}` parts of a line that are shown. */
export function lineHits(src: string, ctx: CondCtx): { slot: string; tag: string }[] {
  if (!src.includes("mem(")) return [];
  const out: { slot: string; tag: string }[] = [];
  for (const m of Array.from(src.matchAll(/\{if ([^}]+)\}([\s\S]*?)\{\/if\}/g))) if (m[2].trim()) out.push(...memHits(m[1].trim(), ctx));
  return out;
}

/** Hits → payoffs: one per person and memory, only memories with words. */
export function toPayoffs(c: CareerState, cast: Record<string, string>, hits: { slot: string; tag: string }[]): Payoff[] {
  const out: Payoff[] = [];
  const seen = new Set<string>();
  for (const h of hits) {
    const words = MEMORY_WORDS[h.tag];
    if (!words) continue;
    const pid = h.slot === "squad" || h.slot === "you" ? h.slot : cast[h.slot] ?? "";
    if (!pid || pid.startsWith("oneoff:") || seen.has(`${pid}|${h.tag}`)) continue;
    seen.add(`${pid}|${h.tag}`);
    const who = h.slot === "squad" ? "The lads" : h.slot === "you" ? "People" : personInfo(c, pid)?.short ?? "";
    if (!who) continue;
    out.push({ slot: h.slot, pid, who, tag: h.tag, words });
  }
  return out;
}

// ── The report's ear (nothing listens in the game) ──

export type MarkEvent =
  | { k: "mark"; pid: string; tag: string; arc: string; week: number }
  | { k: "pay"; pid: string; tag: string; arc: string; week: number };

export const MARK_LOG: { on?: (e: MarkEvent) => void } = {};

export function logMarks(life: LifeState | undefined, arc: string, week: number, marks: { pid: string; tag: string }[], pays: Payoff[]): void {
  if (!MARK_LOG.on || !life) return;
  for (const m of marks) MARK_LOG.on({ k: "mark", pid: m.pid, tag: m.tag, arc, week });
  for (const p of pays) MARK_LOG.on({ k: "pay", pid: p.pid, tag: p.tag, arc, week });
}

/** A v1 event's callback line ("↻ Den remembers …"), counted as a payoff by the report. */
export function callbackPayoffs(live: { callbacks?: { who: string; pid?: string; tag?: string }[] }): Payoff[] {
  return (live.callbacks ?? []).filter((x) => x.pid && x.tag).map((x) => ({ slot: "", pid: x.pid!, who: x.who, tag: x.tag!, words: MEMORY_WORDS[x.tag!] ?? "" }));
}

// ── The checker: never an empty promise ──

/** The engine's own readers: a second turn-down reads the first (snubs.ts withSnub). */
const ENGINE_READS: Record<string, string> = { "turned-me-down": "@snubs" };

/** Every memory tag something in the book reads → the stories (or v1 events) that read it:
 *  a condition or a `{if mem(...)}` anywhere, a cast slot that picks by memory, a v1 callback. */
export function markReaders(arcs: { id: string }[], events: { id: string }[]): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  const add = (t: string, who: string) => (out.get(t) ?? out.set(t, new Set()).get(t)!).add(who);
  const scan = (id: string, o: unknown) => {
    const s = JSON.stringify(o);
    for (const m of Array.from(s.matchAll(/mem\(([^)]*)\)/g))) for (const t of Array.from(m[1].matchAll(/'([^']+)'/g))) add(t[1], id);
    for (const m of Array.from(s.matchAll(/"pick":"memory"[^}]*?"tags":\[([^\]]*)\]/g))) for (const t of Array.from(m[1].matchAll(/"([^"]+)"/g))) add(t[1], id);
    for (const m of Array.from(s.matchAll(/"tags":\[([^\]]*)\][^}]*?"pick":"memory"/g))) for (const t of Array.from(m[1].matchAll(/"([^"]+)"/g))) add(t[1], id);
    for (const m of Array.from(s.matchAll(/"ifMemory":"[a-z]+:([^"]+)"/g))) add(m[1], id);
  };
  for (const a of arcs) scan(a.id, a);
  for (const e of events) scan(e.id, e);
  for (const [t, who] of Object.entries(ENGINE_READS)) add(t, who);
  return out;
}

/** Problems: a tag with words nothing reads (or nothing writes); a forced mark with no words; a memory
 *  that is read later and written at strength 2+ but has no words (it would come back unannounced). */
export function markProblems(arcs: { id: string }[], events: { id: string }[]): { id: string; problem: string }[] {
  const readers = markReaders(arcs, events);
  const out: { id: string; problem: string }[] = [];
  const written = new Map<string, { id: string; r: Remember }[]>();
  const walk = (id: string, o: unknown) => {
    if (Array.isArray(o)) { for (const x of o) walk(id, x); return; }
    if (!o || typeof o !== "object") return;
    const r = (o as { remember?: Remember[] }).remember;
    if (Array.isArray(r)) for (const x of r) (written.get(x.tag) ?? written.set(x.tag, []).get(x.tag)!).push({ id, r: x });
    if ((o as { snub?: string }).snub) (written.get("turned-me-down") ?? written.set("turned-me-down", []).get("turned-me-down")!).push({ id, r: { slot: "", tag: "turned-me-down", strength: 2 } });
    for (const v of Object.values(o)) walk(id, v);
  };
  for (const a of arcs) walk(a.id, a);
  const storyWritten = new Set(written.keys());
  for (const e of events) walk(e.id, e);
  const storyIds = new Set(arcs.map((a) => a.id));
  for (const [tag, words] of Object.entries(MEMORY_WORDS)) {
    if (!readers.get(tag)?.size) out.push({ id: `memory:${tag}`, problem: `"${tag}" has words in book/memoryWords.json, so it shows "will remember that", but nothing in the book ever reads it (an empty promise: write a callback or take it out of the table)` });
    if (!written.has(tag)) out.push({ id: `memory:${tag}`, problem: `"${tag}" has words in book/memoryWords.json but nothing writes it` });
    if (!words.trim() || /[.!?]$/.test(words.trim()) || /^[A-Z]/.test(words)) out.push({ id: `memory:${tag}`, problem: `"${tag}": its words read after "Den remembered: ", lower case, no full stop ("you came to the fundraiser")` });
  }
  for (const [tag, list] of Array.from(written)) {
    for (const { id, r } of list) if (r.mark === true && !MEMORY_WORDS[tag]) out.push({ id, problem: `remember "${tag}" has "mark": true but no words in book/memoryWords.json` });
    const big = list.some(({ r }) => r.strength >= 2 && r.mark !== false);
    // the mark is a story's (a v1 event shows its own callback line): a story writes it, a story reads it
    const storyRead = Array.from(readers.get(tag) ?? []).some((x) => storyIds.has(x) || x.startsWith("@"));
    if (big && storyWritten.has(tag) && storyRead && !MEMORY_WORDS[tag]) out.push({ id: list[0].id, problem: `the memory "${tag}" is written at strength 2+ and read later (${Array.from(readers.get(tag)!).slice(0, 3).join(", ")}), but has no words in book/memoryWords.json` });
  }
  return out;
}

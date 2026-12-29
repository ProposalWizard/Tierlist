/**
 * THE STORY'S SAVE: where you are, the start of every chapter you have reached, half-time in the final, and the
 * endings you have found. Its own key on this device; the career's save is never touched.
 *
 * Every state kept here is the START of a scene (at = -1), so a changed script can never leave you in the middle of
 * something that is gone. A scene that no longer exists → the start of its chapter. Storage blocked → it all still
 * works until the page is closed. Test: tests/star/storySave.mts.
 */
import type { StoryBook, StoryScene, StoryState } from "./types";
import { answer, nextChapter, played, startStory, step } from "./run";
import { STORY_KEY } from "./progress";

export { STORY_KEY };

export interface StorySave {
  v: 1;
  /** The start of the scene you are in, or null (not started, or the story is over). */
  now: StoryState | null;
  /** The start of every chapter you have reached, by its number. */
  starts: Record<string, StoryState>;
  /** Half-time in the final, the last place the story can still go another way. */
  half?: StoryState | null;
  /** Endings found, the first one first. */
  endings: string[];
  /** The most stars each level of the map has had (levels.ts). */
  stars?: Record<string, number>;
}

export const emptySave = (): StorySave => ({ v: 1, now: null, starts: {}, half: null, endings: [] });

export interface StoryStore { get(): string | null; set(v: string): void }
/** What was written when the browser would not keep it. */
let memory: string | null = null;
export const browserStore: StoryStore = {
  get() { try { return window.localStorage.getItem(STORY_KEY) ?? memory; } catch { return memory; } },
  set(v) { memory = v; try { window.localStorage.setItem(STORY_KEY, v); } catch { /* blocked or full: this visit only */ } },
};

const record = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);

/** A saved state made safe for the book as it is today, or null when nothing of it can be used. */
export function mend(book: StoryBook, raw: unknown): StoryState | null {
  if (!record(raw) || raw.v !== 1) return null;
  const ch = book.chapters.find((c) => c.n === raw.chapter);
  if (!ch) return null;
  const st: StoryState = {
    v: 1, chapter: ch.n, scene: String(raw.scene ?? ""), at: -1,
    flags: record(raw.flags) ? (raw.flags as StoryState["flags"]) : {},
    said: record(raw.said) ? (raw.said as StoryState["said"]) : {},
    picked: record(raw.picked) ? (raw.picked as StoryState["picked"]) : {},
    done: Array.isArray(raw.done) ? raw.done.filter((n): n is number => typeof n === "number") : [],
  };
  return ch.scenes.includes(st.scene) ? st : startStory(book, ch.n, st);
}

export function readSave(book: StoryBook, store: StoryStore = browserStore): StorySave {
  let raw: unknown = null;
  try { raw = JSON.parse(store.get() ?? "null"); } catch { /* not ours to read: start again */ }
  if (!record(raw) || raw.v !== 1) return emptySave();
  const starts: StorySave["starts"] = {};
  if (record(raw.starts)) for (const [k, v] of Object.entries(raw.starts)) { const st = mend(book, v); if (st && String(st.chapter) === k) starts[k] = st; }
  const ids = endingIds(book);
  return {
    v: 1, now: mend(book, raw.now), starts, half: mend(book, raw.half),
    endings: Array.isArray(raw.endings) ? raw.endings.filter((e): e is string => typeof e === "string" && ids.includes(e)) : [],
    ...(record(raw.stars) ? { stars: Object.fromEntries(Object.entries(raw.stars).filter((e): e is [string, number] => !!book.matches[e[0]] && [1, 2, 3].includes(e[1] as number))) } : null),
  };
}
export const writeSave = (s: StorySave, store: StoryStore = browserStore): void => store.set(JSON.stringify(s));

/** Every ending the script has. */
export function endingIds(book: StoryBook): string[] {
  return Array.from(new Set(Object.values(book.scenes).flatMap((s) => s.steps).flatMap((x) => (x.t === "ending" ? [x.id] : []))));
}

const last = (book: StoryBook) => book.chapters[book.chapters.length - 1].n;
/** Half-time in the final: the first scene after the first half, whichever way it went. */
export const isHalfTime = (book: StoryBook, s: StoryScene): boolean => s.chapter === last(book) && /^half-time\b/i.test(s.card);

/** A scene is about to start. */
export function atScene(book: StoryBook, save: StorySave, st: StoryState): StorySave {
  const start = { ...st, at: -1 };
  return { ...save, now: start, ...(isHalfTime(book, book.scenes[st.scene]) ? { half: start } : null) };
}
/** A chapter is about to start. */
export const atChapter = (save: StorySave, st: StoryState): StorySave => ({ ...save, now: st, starts: { ...save.starts, [st.chapter]: st } });
/** An ending is reached: the story is over, the chapters and the ending stay. */
export const atEnding = (save: StorySave, id: string): StorySave => ({ ...save, now: null, endings: save.endings.includes(id) ? save.endings : [...save.endings, id] });

export type ChapterIs = "done" | "now" | "next" | "locked";
/** How a chapter stands: finished, the one you are in, the next one, or still shut. */
export function chapterIs(book: StoryBook, save: StorySave, n: number): ChapterIs {
  const reached = Object.keys(save.starts).map(Number);
  const top = Math.max(0, ...reached);
  if (save.now?.chapter === n) return "now";
  if (n < top || (n === top && save.endings.length > 0 && n === last(book)) || (n <= top && !!save.starts[n])) return "done";
  return n === top + 1 ? "next" : "locked";
}

/** Which endings can still be reached from here: the story played out `n` times with a fixed dice. */
export function reachable(book: StoryBook, from: StoryState, n = 90, seed = 5): string[] {
  let a = seed >>> 0;
  const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const found = new Set<string>();
  for (let k = 0; k < n; k++) {
    let st = from;
    for (let i = 0; i < 4000; i++) {
      const r = step(book, st); st = r.st;
      const b = r.beat;
      if (b.kind === "choice") st = answer(book, st, b.options[Math.floor(rnd() * b.options.length)].id).st;
      else if (b.kind === "play") st = played(book, st, Object.fromEntries(b.match.moments.map((m) => [m.id, rnd() < 0.5])));
      else if (b.kind === "ending") { found.add(b.id); break; }
      else if (b.kind === "chapter-end") { const nx = nextChapter(book, st); if (!nx) break; st = nx; }
    }
  }
  return Array.from(found);
}

/** The places the story can go another way, latest first: half-time in the final, then the wall (chapter 6). */
export interface Fork { id: "half" | "wall"; st: StoryState; endings: string[] }
export function forks(book: StoryBook, save: StorySave): Fork[] {
  const out: Fork[] = [];
  if (save.half) out.push({ id: "half", st: save.half, endings: reachable(book, save.half) });
  const wall = save.starts["6"];
  if (wall) out.push({ id: "wall", st: wall, endings: reachable(book, wall, 160) });
  return out;
}
/** The nearest place to go back to for an ending nobody has seen yet (or for this one). */
export const forkFor = (list: Fork[], save: StorySave, ending?: string): Fork | null =>
  list.find((f) => f.endings.some((e) => (ending ? e === ending : !save.endings.includes(e)))) ?? null;

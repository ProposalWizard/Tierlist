/**
 * THE MAP (Harry, 28 Dec 2026: "we want that mini star soccer cand crush stuff"): the story as one long path of levels.
 * A match is a level with up to three stars; a scene is a small stop between two of them. Pure.
 *
 * The path is the story itself, played out again with the answers you really gave and the kicks you really took
 * (`trail`), so it is always the way YOU went; ahead of you it is one way it can go, and nothing on it says what happens.
 *
 * You come back to the map when a new day starts after a match (`breaks`), never in the middle of a match or a night.
 * Test: tests/star/storyLevels.mts.
 */
import type { FlagValue, StoryBook, StoryMatch, StoryState } from "./types";
import type { StorySave } from "./save";
import { answer, matchFor, nextChapter, played, startStory, step } from "./run";

type Flags = Record<string, FlagValue>;

export interface MapNode {
  /** The match, or the scene. */
  id: string;
  kind: "match" | "scene";
  chapter: number;
  scene: string;
  /** A match's number on the map, from 1. */
  n?: number;
}
export type Results = Record<string, boolean>;

/** What each moment of this match did, when it has been played. */
export function resultsOf(book: StoryBook, id: string, flags: Flags): Results | null {
  if (flags[`${id}.goals`] === undefined) return null;
  const out: Results = {};
  for (const q of book.matches[id].moments) { const v = flags[`${id}.${q.id}`]; if (typeof v === "boolean") out[q.id] = v; }
  return out;
}
/** Every chance: three. Half of them or more: two. You were there: one. */
export function starsFor(r: Results | null): number {
  if (!r) return 0;
  const all = Object.values(r), good = all.filter(Boolean).length;
  return !all.length || good === all.length ? 3 : good * 2 >= all.length ? 2 : 1;
}

/** The latest you that this save knows: where you are, or the last chapter you opened. */
export function latest(book: StoryBook, save: StorySave): StoryState {
  if (save.now) return save.now;
  const top = Math.max(0, ...Object.keys(save.starts).map(Number));
  return save.starts[top] ?? startStory(book, 1);
}

/** The whole path, chapter 1 to the last, as this save went and may still go. */
export function trail(book: StoryBook, save: StorySave): MapNode[] {
  const you = latest(book, save), out: MapNode[] = [];
  let n = 0, st: StoryState | null = save.starts[1] ?? startStory(book, 1);
  for (let c = 0; st && c < book.chapters.length; c++) {
    let on = true;
    for (let i = 0; on && i < 4000; i++) {
      const r = step(book, st!); st = r.st;
      const b = r.beat;
      if (b.kind === "scene") out.push({ id: b.scene.id, kind: "scene", chapter: st.chapter, scene: b.scene.id });
      else if (b.kind === "choice") { const mine = you.picked[b.id]; st = answer(book, st, (b.options.find((o) => o.id === mine) ?? b.options[0]).id).st; }
      else if (b.kind === "play") {
        out.push({ id: b.match.id, kind: "match", chapter: st.chapter, scene: st.scene, n: ++n });
        st = played(book, st, resultsOf(book, b.match.id, you.flags) ?? Object.fromEntries(b.match.moments.map((m) => [m.id, true])));
      } else if (b.kind === "ending" || b.kind === "chapter-end") on = false;
    }
    const next: StoryState | null = nextChapter(book, st!);
    st = next ? save.starts[next.chapter] ?? next : null;
  }
  // a scene that opens straight into its match is that match, not a stop before it
  return out.filter((x, i) => !(x.kind === "scene" && out[i + 1]?.kind === "match" && out[i + 1].scene === x.scene));
}

/** Where you are on it: the first stop of the scene you are in. After the last one when the story is over. */
export function nowAt(nodes: MapNode[], save: StorySave): number {
  if (!save.now) return save.endings.length ? nodes.length : 0;
  const { chapter, scene } = save.now;
  const i = nodes.findIndex((x) => x.chapter === chapter && x.scene === scene);
  if (i >= 0) return i;
  const c = nodes.findIndex((x) => x.chapter === chapter); // (a scene the path goes past: the start of its chapter)
  return c >= 0 ? c : 0;
}

/** The most stars this level has ever had. */
export const bestOf = (book: StoryBook, save: StorySave, id: string, flags: Flags = latest(book, save).flags): number => Math.max(save.stars?.[id] ?? 0, starsFor(resultsOf(book, id, flags)));
export const withStars = (save: StorySave, id: string, n: number): StorySave => ((save.stars?.[id] ?? 0) >= n ? save : { ...save, stars: { ...save.stars, [id]: n } });
/** Everything you have played so far, kept: going back to an earlier chapter never takes a star away. */
export function keepStars(book: StoryBook, save: StorySave, flags: Flags): StorySave {
  let s = save;
  for (const id of Object.keys(book.matches)) { const n = starsFor(resultsOf(book, id, flags)); if (n) s = withStars(s, id, n); }
  return s;
}
/** A level again, for its stars: the same chances you had. */
export function again(book: StoryBook, save: StorySave, id: string): StoryMatch {
  const m = matchFor(book, id, latest(book, save));
  return m.moments.length ? m : { ...m, moments: book.matches[id].moments.slice(0, 1) };
}

/** Cards that are the same afternoon going on, not a new day. */
const SAME_DAY = /half-time|minutes|full time/i;
const kicks = (book: StoryBook, scene: string) => book.scenes[scene].steps.some((x) => x.t === "play");
/** The scene each stretch of the story opens on: a new day, once there has been a match since the last one. The final is one stretch. */
export function breaks(book: StoryBook): Set<string> {
  const out = new Set<string>(), last = book.chapters[book.chapters.length - 1].n;
  for (const c of book.chapters) {
    let kicked = false;
    c.scenes.forEach((id, i) => {
      const card = book.scenes[id].card;
      if (i === 0 || (c.n !== last && kicked && card && !SAME_DAY.test(card))) { out.add(id); kicked = false; }
      kicked = kicked || kicks(book, id);
    });
  }
  return out;
}
/** Playing from scene `from`, now opening `to`: is it time for the map? */
export const backToMap = (stops: Set<string>, from: string, to: string): boolean => from !== to && stops.has(to);

// ── where it all stands on the pictures (public/star/story/map/ch1 to ch8.webp) ──
/** The middle of the painted road, bottom to top, in 400ths across and 711ths down. Two lines = the road goes behind something. */
const ROAD: Record<number, [number, number][][]> = {
  1: [[[196, 690], [192, 660], [235, 622], [306, 592], [326, 550], [292, 512], [268, 480], [300, 440], [352, 405], [345, 368], [290, 335], [245, 298], [265, 255], [322, 215], [310, 180], [240, 168], [160, 198], [90, 182], [68, 135], [110, 90], [180, 66], [200, 20]]],
  2: [[[205, 690], [206, 655], [245, 618], [322, 585], [318, 552], [230, 520], [130, 495], [90, 455], [120, 420], [210, 395], [310, 345], [325, 310], [270, 285], [190, 265], [90, 225], [65, 165], [110, 115], [180, 60], [195, 20]]],
  3: [[[205, 690], [190, 655], [130, 610], [82, 560], [68, 510], [110, 470], [200, 440], [290, 405], [330, 360], [320, 310], [260, 280], [170, 255], [85, 220], [66, 170], [110, 130], [180, 90], [212, 40], [215, 20]]],
  4: [[[195, 690], [232, 660], [272, 620], [240, 575], [150, 555], [97, 520], [110, 485], [180, 460], [270, 445], [330, 420]], [[312, 238], [300, 212], [240, 200], [150, 190], [95, 165], [130, 140], [200, 110], [226, 78], [200, 40], [186, 20]]],
  5: [[[200, 690], [196, 665], [235, 610], [275, 577], [240, 550], [150, 520], [92, 480], [97, 440], [160, 405], [260, 375], [315, 335], [315, 290], [260, 255], [160, 235], [82, 195], [76, 145], [120, 105], [180, 65], [205, 25]]],
  6: [[[200, 690], [206, 645], [260, 575], [330, 515], [355, 455], [335, 385], [280, 335], [180, 305], [90, 275], [53, 215], [60, 155], [110, 105], [180, 65], [200, 25]]],
  7: [[[195, 690], [190, 665], [140, 630], [72, 590], [70, 530], [130, 495], [220, 470], [300, 435], [330, 385], [290, 345], [200, 325], [120, 300], [105, 250], [160, 215], [250, 195], [320, 160], [330, 115], [290, 75], [230, 45], [204, 20]]],
  8: [[[200, 690], [200, 655], [215, 605], [270, 555], [315, 500], [300, 455], [230, 430], [130, 425], [80, 385], [100, 340], [170, 305], [205, 270]]],
};
export interface Spot { x: number; y: number }
/** `count` places along a chapter's road, evenly spaced, as shares of its picture (0..1 from the top left). */
export function spots(chapter: number, count: number): Spot[] {
  const seg: { a: [number, number]; b: [number, number]; d: number }[] = [];
  for (const line of ROAD[chapter] ?? ROAD[1]) for (let i = 1; i < line.length; i++) seg.push({ a: line[i - 1], b: line[i], d: Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]) });
  const all = seg.reduce((n, s) => n + s.d, 0), out: Spot[] = [];
  for (let k = 0; k < count; k++) {
    // (room for the chapter's sign at the bottom, and for the next one's at the top; the final ends at the gates)
    let at = all * (0.12 + (chapter === 8 ? 0.86 : 0.8) * (count === 1 ? 0.5 : k / (count - 1)));
    const s = seg.find((x) => (at <= x.d ? true : ((at -= x.d), false))) ?? seg[seg.length - 1];
    const t = Math.min(1, at / s.d);
    out.push({ x: (s.a[0] + (s.b[0] - s.a[0]) * t) / 400, y: (s.a[1] + (s.b[1] - s.a[1]) * t) / 711 });
  }
  return out;
}

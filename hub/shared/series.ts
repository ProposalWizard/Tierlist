/**
 * Series: how far each one is and what is left. Pure. A series is the word on the video, nothing more. "The Filter: Win the Prem" is the group "Win the Prem"
 * inside the series "The Filter": what stands before the first ": " is the series, what comes after it is the group. So groups need no storage of their own.
 */
import { stageIndex, type Kind, type Stage } from "./lists";
import type { VideoCard } from "./types";

export const PARTS = ["posted", "booked", "works", "ideas"] as const;
export type PartOf = (typeof PARTS)[number];
export const PART_NAMES: Record<PartOf, string> = { posted: "Posted", booked: "Scheduled", works: "In the works", ideas: "Ideas" };
/** "3 in the works", "1 idea" */
export const partSays = (p: PartOf, n: number) => `${n} ${p === "ideas" && n === 1 ? "idea" : PART_NAMES[p].toLowerCase()}`;
export const partOf = (s: Stage): PartOf => (s === "posted" ? "posted" : s === "scheduled" ? "booked" : s === "idea" ? "ideas" : "works");

/** "The Filter: Win the Prem" is { name: "The Filter", group: "Win the Prem" }. A colon without a space after it, or with nothing on one side, is just a letter. */
export function splitSeries(series: string): { name: string; group: string | null } {
  const m = /^(.*?\S)\s*:\s+(\S.*)$/s.exec(series.trim()); return m ? { name: m[1]!, group: m[2]!.trim() } : { name: series.trim(), group: null };
}
type Card = Pick<VideoCard, "id" | "kind" | "stage" | "series" | "archivedAt">;
export type Counts = Record<PartOf, number> & { all: number; /** Everything that is not out yet. */ left: number };
export function countOf(videos: readonly Pick<Card, "stage">[]): Counts {
  const n: Counts = { posted: 0, booked: 0, works: 0, ideas: 0, all: videos.length, left: 0 }; for (const v of videos) n[partOf(v.stage)]++; n.left = n.all - n.posted; return n;
}
export interface Group<V> { /** null: in the series, in no group. */ name: string | null; /** The word a new video gets to land here. */ series: string; videos: V[] }
export interface Series<V> { name: string; videos: V[]; groups: Group<V>[] }
const abc = new Intl.Collator("en", { numeric: true, sensitivity: "base" }), key = (s: string) => s.toLowerCase();
/** Every series of one format, A to Z, with its groups A to Z and what is in no group last. What was put away does not count. `none`: the ones in no series. */
export function seriesOf<V extends Card>(videos: readonly V[], kind: Kind): { list: Series<V>[]; none: V[] } {
  const by = new Map<string, Series<V>>(), none: V[] = [];
  for (const v of videos) {
    if (v.kind !== kind || v.archivedAt) continue; if (!v.series?.trim()) { none.push(v); continue; }
    const { name, group } = splitSeries(v.series), s = by.get(key(name)) ?? { name, videos: [], groups: [] }; by.set(key(name), s); s.videos.push(v);
    const g = s.groups.find((x) => key(x.name ?? "") === key(group ?? "")); if (g) g.videos.push(v); else s.groups.push({ name: group, series: v.series.trim(), videos: [v] });
  }
  for (const s of by.values()) s.groups.sort((a, b) => (a.name === null ? 1 : b.name === null ? -1 : abc.compare(a.name, b.name)));
  return { list: [...by.values()].sort((a, b) => abc.compare(a.name, b.name)), none };
}
/** The furthest along first: what is scheduled, then ready, review and so on down to ideas. */
export const further = (a: Pick<Card, "stage">, b: Pick<Card, "stage">) => stageIndex(b.stage) - stageIndex(a.stage);

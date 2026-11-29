/**
 * YOUR CAREER'S STORY PATH (job W, rule 6, 28 Nov 2026). Pure: a finished career → the tree drawn on the
 * final screens (components/star/life/CareerPathTree.tsx): every story you met, season by season, the
 * ending you got, the endings you did not get (greyed), the answers you gave where a story kept them
 * (told.ts) with the answers you did not give (greyed), the stories one led to, and the people who
 * remember. Only shown at the end of a career, never mid-career.
 *
 * Built so job Q's story map (lib/star/life/storyMap.ts, one story's whole tree) can plug in later: every
 * node carries the story id, beat ids and ending id it stands for, the same ids the story map uses.
 * Nothing is saved; it reads the save (arcsOf, life.tl, life.sp, the people memory).
 */
import type { CareerState } from "../types";
import type { LifeArc } from "./types";
import { arcCtx, arcsOf, LIFE_SEASON } from "./arcs";
import { arcById } from "./arcBook";
import { endedIn } from "./cond";
import { personInfo } from "./people";
import { fillLine, tagWords } from "./text";
import { codeOfArc, toldTagsOf } from "./told";
import { spineOf } from "./spine";
import { SHAPE_END_IDS } from "./shapes";

export interface PathChoice { beat: string; said: string; notSaid: string[] }
export interface PathStory {
  arc: string;
  title: string;
  season: number;
  age: number;
  /** The person it was about ("" for none). */
  who: string;
  ending?: { id: string; title: string; text: string };
  /** The endings you never got (greyed). */
  notTaken: { id: string; title: string }[];
  choices: PathChoice[];
  /** Stories this one led to that you met (their ids). */
  ledTo: string[];
  /** It came from another story you met (that story's id). */
  from?: string;
  /** The person still remembers you for it (a strong memory). */
  remembered: boolean;
  /** Still open when the career ended. */
  open: boolean;
  spineAct?: number;
}
export interface PathSeason { season: number; age: number; club: string; stories: PathStory[]; spine: number[] }
export interface CareerPath { seasons: PathSeason[]; stories: number; endings: number; notTaken: number; people: { name: string; lines: string[] }[] }

const clean = (s: string) => s.replace(/^[.…\s]+/, "").replace(/\s+/g, " ").trim();

export function careerPath(c: CareerState): CareerPath {
  const runs = arcsOf(c);
  const life = c.life;
  const told = new Map<string, string[]>();
  for (const w of (life?.tl ?? "").split(" ")) { const i = w.indexOf(":"); if (i > 0) told.set(w.slice(0, i), [...(told.get(w.slice(0, i)) ?? []), w.slice(i + 1)]); }
  const met = new Set(Object.keys(runs));
  const parentOf = (a: LifeArc): string | undefined => (a.start?.when ?? []).flatMap((w) => endedIn(w).map(([p]) => p)).find((p) => met.has(p));
  const ageAt = (season: number) => c.player.age - (c.season - season);
  const clubAt = (season: number) => c.seasonHistory?.find((r) => r.season === season)?.club ?? (season === c.season ? c.player.club : "");
  const stories: PathStory[] = [];
  for (const [id, run] of Object.entries(runs)) {
    const arc = arcById(id);
    if (!arc) continue;
    const ctx = arcCtx(c, id);
    const fill = (s: string) => clean(fillLine(s, c, run.cast, ctx));
    const season = Math.floor(run.at / LIFE_SEASON) + 1;
    const e = run.done ? arc.ends.find((x) => x.id === run.done) : undefined;
    const owner = run.cast[arc.owner];
    const rec = owner ? life?.people[owner] : undefined;
    // The answers this story kept, and the ones you did not give at the same moment.
    const labels = toldTagsOf(arc);
    const choices: PathChoice[] = [];
    for (const tag of told.get(codeOfArc(id)) ?? []) {
      for (const b of arc.beats) for (const n of Object.values(b.event.talk?.nodes ?? {})) {
        const r = (n.replies ?? []).find((x) => x.told === tag);
        if (!r) continue;
        choices.push({ beat: b.id, said: fill(r.label), notSaid: (n.replies ?? []).filter((x) => x !== r && !x.silent).map((x) => fill(x.label)).filter(Boolean).slice(0, 3) });
      }
      if (!choices.some((x) => x.said === fill(labels.get(tag) ?? ""))) for (const b of arc.beats) {
        const ch = b.event.choices.find((x) => x.told === tag);
        if (ch) choices.push({ beat: b.id, said: fill(ch.label), notSaid: b.event.choices.filter((x) => x !== ch).map((x) => fill(x.label)).slice(0, 3) });
      }
    }
    stories.push({
      arc: id, title: fill(arc.title), season, age: ageAt(season), who: owner ? personInfo(c, owner)?.short ?? "" : "",
      ending: e ? { id: e.id, title: fill(e.title), text: fill(e.text) } : undefined,
      notTaken: arc.ends.filter((x) => x.id !== run.done && !SHAPE_END_IDS.has(x.id)).map((x) => ({ id: x.id, title: fill(x.title) })),
      choices, ledTo: [], from: parentOf(arc), remembered: !!rec?.m.some(([, , s]) => s === 3), open: !run.done, spineAct: arc.spine?.act,
    });
  }
  stories.sort((a, b) => a.season - b.season || (runs[a.arc].at - runs[b.arc].at));
  for (const s of stories) if (s.from) stories.find((x) => x.arc === s.from)?.ledTo.push(s.arc);
  const spine = spineOf(life ?? {});
  const last = Math.max(c.season, ...stories.map((s) => s.season));
  const seasons: PathSeason[] = [];
  for (let n = 1; n <= last; n++) {
    const here = stories.filter((s) => s.season === n);
    const acts = spine.acts.filter((a) => a[2] === n).map((a) => a[0]);
    if (here.length || acts.length) seasons.push({ season: n, age: ageAt(n), club: clubAt(n), stories: here, spine: acts });
  }
  // The people who remember you: anyone with a memory kept for good.
  const people: CareerPath["people"] = [];
  for (const [id, p] of Object.entries(life?.people ?? {})) {
    const strong = p.m.filter(([, , s]) => s === 3).map(([t]) => tagWords(t));
    const name = personInfo(c, id)?.short;
    if (strong.length && name) people.push({ name, lines: strong.slice(0, 3) });
  }
  people.sort((a, b) => b.lines.length - a.lines.length);
  return {
    seasons, stories: stories.length, endings: stories.filter((s) => s.ending).length,
    notTaken: stories.reduce((n, s) => n + s.notTaken.length, 0), people: people.slice(0, 12),
  };
}

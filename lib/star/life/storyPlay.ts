/**
 * THE STORY PLAYER'S RULES (job Q, Harry 28 Nov 2026: "Make it SUPER EASY. We need to be able to play
 * through every story and see every option"). Pure, no React. The test page /star-stories-dev reads it;
 * nothing here reaches a real career (stories stay OFF in careers: flag.ts).
 *
 *  - `storyCareer(arc)`: a ready-made test career that suits the story (its age, league, club, season,
 *    the things its start needs: Europe, captain, caps, a partner, an injury, a derby or an opponent, and
 *    the story it follows, played first by the dice). `setup` can set any of them by hand.
 *  - `nextSteps(c, arc)`: what can come next in the story now that a beat is over, with the world's
 *    conditions forced (age, form, money…) and the story's own kept (its values, promises, memories):
 *    the next beat and when, a side beat, an objective met or missed, a clock that fills.
 *  - `jumpTo(c, week)`: time passes at once ("Next season →"), the story's promises and clocks move,
 *    and nothing else in the world starts a story.
 *  - `playByDice(c, arc)`: a whole story with no screen (the story it follows; the node test).
 */
import type { CareerState, Competition, StarPlayer } from "../types";
import type { ArcBeat, ArcNotice, LifeArc } from "./types";
import type { FactOverride } from "./facts";
import { arcById, beatOf } from "./arcBook";
import { arcCtx, arcMoment, arcsOf, beatFrom, forceBeat, playEnding, LIFE_SEASON } from "./arcs";
import { autoBeat } from "./talk";
import { allHold, holds } from "./cond";
import { gateOf } from "./shapes";
import { cloneLife, lifeOf } from "./director";
import { lifeWeek } from "./people";
import { SEASON_WEEKS } from "./sim";
import { clubSlug } from "./unlocks";
import { makeInitialCareer } from "../careerFlow";
import { everythingUnlocked } from "../testCareer";
import { CHAMPIONSHIP_CLUBS, LEAGUE_ONE_CLUBS, LEAGUE_TWO_CLUBS, NATIONAL_LEAGUE_CLUBS, NATIONAL_LEAGUE_NORTH_CLUBS, PREMIER_LEAGUE_CLUBS } from "../clubs";
import { primaryRivalOf } from "../rivalries";
import type { CareerDivision } from "../calendar";
import { mulberry32 } from "../season";

// ── Words ──────────────────────────────────────────────────────────────────

const N = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
/** "Next morning", "3 weeks later", "Next season", "4 seasons later". */
export function gapWords(weeks: number): string {
  if (weeks <= 0) return "Straight away";
  if (weeks === 1) return "A week later";
  if (weeks < LIFE_SEASON - 4) return `${N[weeks] ?? weeks} weeks later`;
  const s = Math.max(1, Math.round(weeks / LIFE_SEASON));
  return s === 1 ? "Next season" : `${N[s] ?? s} seasons later`;
}

// ── Which conditions are the story's own (kept) and which are the world's (forced) ──

/** A story condition (its values, promises, memories, people's feelings, the scrapbook, earlier
 *  stories): kept, so a branch only plays when its answers led there. Anything else (age, form,
 *  money, a match, an injury) is the world's, and the player forces it true. */
const STORY_WORD = /\barc\.|\bpromise\(|\bmem\(|\.(bond|respect|grudge)\b|\bbook\(|\bsince\(|\bhas\(|\bended\(|\btalk\.|\bactivity\./;

export function storyHolds(src: string, ctx: Parameters<typeof holds>[1]): boolean {
  if (!STORY_WORD.test(src)) return true;
  // a plain "a && b && c": keep only the story's parts
  if (!/[()|]/.test(src.replace(/\b(arc|promise|mem|book|since|has|ended)\([^)]*\)/g, ""))) {
    return src.split("&&").every((part) => !STORY_WORD.test(part) || holds(part.trim(), ctx));
  }
  return holds(src, ctx);
}
const storyAll = (list: string[] | undefined, ctx: Parameters<typeof holds>[1]) => (list ?? []).every((s) => storyHolds(s, ctx));

// ── A test career that suits the story ─────────────────────────────────────

const LEVELS: [CareerDivision, readonly string[]][] = [
  ["premier", PREMIER_LEAGUE_CLUBS], ["championship", CHAMPIONSHIP_CLUBS], ["league_one", LEAGUE_ONE_CLUBS],
  ["league_two", LEAGUE_TWO_CLUBS], ["national_league", NATIONAL_LEAGUE_CLUBS], ["national_league_north", NATIONAL_LEAGUE_NORTH_CLUBS],
];
/** The age each stage plays at, when the story's window does not say. */
const STAGE_AGE: Record<string, number> = { "first-seasons": 18, "breaking-through": 21, established: 25, peak: 27, veteran: 31, "last-seasons": 33, any: 24 };

/** What the player sets by hand (the toggle), or what the story needs. */
export interface StorySetup {
  club: string;
  age: number;
  level: number;
  season: number;
  europe: boolean;
  captain: boolean;
  caps: number;
  partner: boolean;
  injured: boolean;
  fame: number;
  /** A match on the calendar against this club (opponent:…), or a derby. */
  opponent?: string;
  /** Clubs you played for before (everClub:…). */
  before: string[];
  facts: FactOverride;
}

/** All the words in a list of conditions, as [word, op, number]. */
function terms(list: string[]): { w: string; op: string; n: number }[] {
  const out: { w: string; op: string; n: number }[] = [];
  for (const s of list) for (const t of s.split(/&&|\|\|/)) {
    const m = /^\s*!?\s*([a-zA-Z]+)\s*(>=|<=|==|>|<)\s*([0-9.]+)\s*$/.exec(t);
    if (m) out.push({ w: m[1], op: m[2], n: Number(m[3]) });
    else out.push({ w: t.trim(), op: "", n: 0 });
  }
  return out;
}

/** A number inside every bound the list sets for `w` (or `def`). */
function within(ts: ReturnType<typeof terms>, w: string, def: number): number {
  let lo = -Infinity, hi = Infinity;
  for (const t of ts) {
    if (t.w !== w) continue;
    if (t.op === ">=") lo = Math.max(lo, t.n); else if (t.op === ">") lo = Math.max(lo, t.n + 1);
    else if (t.op === "<=") hi = Math.min(hi, t.n); else if (t.op === "<") hi = Math.min(hi, t.n - 1);
    else if (t.op === "==") { lo = t.n; hi = t.n; }
  }
  if (def >= lo && def <= hi) return def;
  if (lo > -Infinity && hi < Infinity) return Math.round((lo + hi) / 2);
  return lo > -Infinity ? lo : hi;
}

const levelOfClub = (name: string): number => {
  const i = LEVELS.findIndex(([, list]) => list.includes(name));
  return i < 0 ? 1 : i + 1;
};
const clubBySlug = (slug: string): string | null => {
  for (const [, list] of LEVELS) for (const n of list) if (clubSlug(n) === slug) return n;
  return null;
};

/** What the story needs from the world to start, read from its start window and its first beat. */
export function setupFor(arc: LifeArc): StorySetup {
  const first = arc.beats[0];
  const all = [...(arc.start?.when ?? []), ...(first?.requires ?? []), ...(first?.event.trigger.requires ?? [])];
  const ts = terms(all);
  const has = (w: string) => ts.some((t) => t.w === w);
  const stage = arc.start?.stage ?? "any";
  const age = within(ts, "age", STAGE_AGE[stage] ?? 24);
  let level = within(ts, "divisionLevel", stage === "first-seasons" ? 3 : stage === "peak" ? 1 : 2);
  let club = "";
  const before: string[] = [];
  let opponent: string | undefined;
  for (const t of ts) {
    const m = /^(club|everClub|opponent):([a-z0-9-]+)$/.exec(t.w);
    if (!m) continue;
    const name = clubBySlug(m[2]);
    if (m[1] === "club" && name) { club = name; level = levelOfClub(name); }
    else if (m[1] === "everClub" && name) before.push(name);
    else if (m[1] === "opponent") opponent = m[2];
  }
  level = Math.max(1, Math.min(6, level));
  if (!club) club = LEVELS[level - 1][1][3] ?? LEVELS[level - 1][1][0];
  if (has("derby") || has("nextDerby") || has("lastDerby")) opponent = opponent ?? clubSlug(primaryRivalOf(club) ?? "") ?? undefined;
  const seasonDef = stage === "first-seasons" ? 1 : Math.max(2, Math.min(16, age - 17));
  const facts: FactOverride = {};
  if (has("lastDerby")) facts.derby = true;
  if (all.some((s) => /\blastLost\b/.test(s) && !/!lastLost/.test(s))) { facts.lastLost = true; facts.lastWon = false; }
  if (all.some((s) => /\blastWon\b/.test(s) && !/!lastWon/.test(s))) { facts.lastWon = true; facts.lastLost = false; }
  const rLo = ts.find((t) => t.w === "lastRating" && (t.op === "<" || t.op === "<="));
  const rHi = ts.find((t) => t.w === "lastRating" && (t.op === ">" || t.op === ">="));
  if (rLo) facts.lastRating = Math.round((rLo.n - 0.4) * 10) / 10; else if (rHi) facts.lastRating = Math.round((rHi.n + 0.4) * 10) / 10;
  const g = ts.find((t) => t.w === "lastGoals" && (t.op === ">=" || t.op === ">"));
  if (g) facts.lastGoals = g.op === ">" ? g.n + 1 : g.n;
  return {
    club, age, level, season: within(ts, "season", seasonDef),
    europe: all.some((s) => /\beurope\b/.test(s) && !/!europe/.test(s)),
    captain: all.some((s) => /\bcaptain\b/.test(s) && !/!captain/.test(s)),
    caps: Math.max(0, within(ts, "caps", 0)),
    partner: all.some((s) => /\bhasPartner\b/.test(s) && !/!hasPartner/.test(s)),
    injured: all.some((s) => /\binjured\b/.test(s) && !/!injured/.test(s)),
    fame: Math.max(0, within(ts, "fame", stage === "peak" ? 60 : 30)),
    opponent, before, facts,
  };
}

/** The squad's ages: two old heads, two kids, the rest in between (stories cast a veteran or a kid). */
const AGES = [17, 33, 24, 31, 19, 26, 18, 34, 23, 27, 20, 25, 19, 30, 22, 28, 32, 24, 26, 21];

/** A test career built to a setup: everything unlocked (the admins' test career), the club, the age,
 *  the season and the flags the story reads. */
export function careerFrom(s: StorySetup): CareerState {
  const level = Math.max(1, Math.min(6, s.level || levelOfClub(s.club)));
  const [div, list] = LEVELS[level - 1];
  const club = list.includes(s.club) ? s.club : list[3] ?? list[0];
  const player = { firstName: "Sam", lastName: "Carter", age: s.age, skinTone: "light", club, clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as StarPlayer;
  const c0 = everythingUnlocked(makeInitialCareer(player, [...list], div));
  const squad = c0.squad.map((p, i) => ({ ...p, age: AGES[i % AGES.length], overall: p.overall ?? 58 + ((i * 7) % 20) }));
  const season = Math.max(1, s.season);
  const week = 12;
  const fixtures = [...(c0.fixtures ?? [])];
  if (s.opponent) {
    const name = [...LEVELS.flatMap(([, l]) => l)].find((n) => clubSlug(n) === s.opponent) ?? s.opponent.replace(/-/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());
    fixtures.push({ week: week + 1, opponent: name, home: true, played: false, derby: !!primaryRivalOf(club) && clubSlug(primaryRivalOf(club)!) === s.opponent } as (typeof fixtures)[number]);
  }
  return {
    ...c0, squad, season, week, fixtures,
    fame: s.fame, clubAppearances: Math.max(12, (season - 1) * 30),
    relationships: { ...c0.relationships, boss: 58, team: 61, fans: 55 },
    europeanQualification: s.europe ? ("Champions League" as Competition) : null,
    captain: s.captain, caps: s.caps,
    international: { ...(c0.international ?? {}), callUps: s.caps } as CareerState["international"],
    girlfriend: s.partner ? { name: "Jess", happiness: 70, gifts: 2 } : null,
    injury: s.injured ? { weeksRemaining: 3, note: "Hamstring" } as CareerState["injury"] : null,
    seasonHistory: s.before.map((b, i) => ({ season: Math.max(1, season - s.before.length + i), club: b })) as unknown as CareerState["seasonHistory"],
  };
}

// ── The story starts ───────────────────────────────────────────────────────

/** The stories this one follows (start.when's ended(...)): each played first by the dice until it ends
 *  the right way (each first answer, then the second…), else its ending is set by hand. */
export function withParents(c0: CareerState, arc: LifeArc, facts: FactOverride): CareerState {
  let c = c0;
  for (const w of arc.start?.when ?? []) {
    const re = /ended\(([a-z0-9-]+)(?::([a-z0-9|-]+))?\)/g;
    for (let x = re.exec(w); x; x = re.exec(w)) {
      const pid = x[1];
      const want = x[2] ? x[2].split("|") : [];
      const pa = arcById(pid);
      if (!pa || pid === arc.id) continue;
      let best = c;
      let ok = false;
      for (let k = 0; k < 4 && !ok; k++) {
        const t = playByDice(c, pa, facts, (n) => Math.min(k, n - 1));
        best = t.career;
        ok = !!t.end && (!want.length || want.includes(t.end));
      }
      c = best;
      if (!ok) {
        // never ended that way by the dice: set it, so the story that follows can start
        const life = cloneLife(lifeOf(c));
        const run = life.arcs?.[pid];
        if (run) { run.done = want[0] ?? pa.ends[0]?.id; run.s = {}; }
        else if (life.arcs) life.arcs[pid] = { at: lifeWeek(c), club: c.player.club, cast: {}, v: {}, k: {}, f: {}, s: {}, done: want[0] ?? pa.ends[0]?.id };
        c = { ...c, life };
      }
    }
  }
  return c;
}

/** The test career for a story, ready for its first beat: suits its start, the stories before it played. */
export function storyCareer(arc: LifeArc, setup?: StorySetup): { career: CareerState; setup: StorySetup } {
  const s = setup ?? setupFor(arc);
  const c = withParents(careerFrom(s), arc, s.facts);
  return { career: c, setup: s };
}

// ── What comes next ────────────────────────────────────────────────────────

export type NextStep =
  | { kind: "beat"; beat: string; title: string; from: number; gap: number; when: string; main: boolean; repeat: boolean; offer: boolean; ignored?: string | null;
      /** An earned beat (story shapes, job L) whose people memory does not say you earned it yet: the player
       *  chooses "earned it" (the beat plays) or "never earned it" (the gate's else closes the story). */
      gate?: boolean }
  | { kind: "objective"; text: string; met: string; miss: string }
  | { kind: "clock"; beat: string; title: string; clock: string; label: string };

export interface NextResult { steps: NextStep[]; done?: string; endTitle?: string }

/** What can come next in this story now (the world's conditions forced, the story's own kept). */
export function nextSteps(c: CareerState, arcId: string, facts?: FactOverride): NextResult {
  const arc = arcById(arcId);
  const run = arcsOf(c)[arcId];
  if (!arc || !run) return { steps: [] };
  const now = lifeWeek(c);
  const ctx = arcCtx(c, arcId, null, facts);
  const steps: NextStep[] = [];
  for (const o of lifeOf(c).objs ?? []) if (o.arc === arcId) steps.push({ kind: "objective", text: o.text, met: o.onMet, miss: o.onMiss });
  for (const beat of arc.beats) {
    const fired = run.f[beat.id] ?? [];
    const scheduled = beat.id in run.s;
    if (run.done && !scheduled) continue;
    if (beat.repeat) { if (fired.length >= beat.repeat.max) continue; } else if (fired.length && !scheduled) continue;
    if (beat.after?.objective && !scheduled) continue;
    // a beat that only comes as a follow-up (an ending's `next`) waits for one
    const t = beat.event.trigger.when;
    if (!scheduled && !beat.after && beat !== arc.beats[0] && t.length === 1 && t[0] === "followUp") continue;
    let from = beatFrom(arc, run, beat);
    if (from === null) {
      const cl = beat.after?.clock ? arc.clocks.find((x) => x.id === beat.after!.clock) : undefined;
      if (cl && run.k[cl.id] !== undefined) steps.push({ kind: "clock", beat: beat.id, title: beat.title, clock: cl.id, label: cl.label });
      continue;
    }
    if (beat.repeat && fired.length) from = Math.max(from, fired[fired.length - 1] + beat.repeat.everyWeeks);
    if (!storyAll(beat.requires, ctx) || !storyAll(beat.event.trigger.requires, ctx)) continue;
    const at = Math.max(from, now);
    const entry = beat.event.entry;
    steps.push({
      kind: "beat", beat: beat.id, title: beat.title, from: at, gap: at - now, when: gapWords(at - now),
      main: scheduled || !!beat.after?.beat || beat.n !== undefined, repeat: !!beat.repeat && fired.length > 0,
      offer: entry?.kind === "offer", ignored: entry?.kind === "offer" ? entry.ifIgnored ?? null : undefined,
      gate: (() => { const g = gateOf(arc, beat.id); return !!g && !allHold(g.needs, ctx); })(),
    });
  }
  // the main line first (scheduled, then by when), side beats and repeats after
  const rank = (s: NextStep) => (s.kind === "objective" ? 0 : s.kind === "beat" ? (s.repeat ? 3 : s.main ? 1 : 2) : 4);
  steps.sort((a, b) => rank(a) - rank(b) || (a.kind === "beat" && b.kind === "beat" ? a.from - b.from : 0));
  const endTitle = run.done ? arc.ends.find((e) => e.id === run.done)?.title : undefined;
  return { steps, done: run.done, endTitle };
}

// ── Time passes at once ────────────────────────────────────────────────────

/** Time jumps to `target` (a life week): each season end on the way ticks the story's clocks, and the
 *  promises it made come due. No other story starts (the player plays one story at a time). */
export function jumpTo(c0: CareerState, target: number, arcId: string, rng: () => number, facts?: FactOverride): { career: CareerState; notices: ArcNotice[] } {
  const notices: ArcNotice[] = [];
  const keep = new Set(Object.keys(lifeOf(c0).arcs ?? {}));
  keep.add(arcId);
  const strip = (c: CareerState): CareerState => {
    const life = lifeOf(c);
    if (!life.arcs || Object.keys(life.arcs).every((k) => keep.has(k))) return c;
    const nl = cloneLife(life);
    for (const k of Object.keys(nl.arcs ?? {})) if (!keep.has(k)) delete nl.arcs![k];
    return { ...c, life: nl };
  };
  let c = c0;
  let guard = 0;
  while (lifeWeek(c) < target && guard++ < 40) {
    const endOfThis = (c.season - 1) * LIFE_SEASON + LIFE_SEASON;
    if (target <= endOfThis) { c = { ...c, week: target - (c.season - 1) * LIFE_SEASON }; break; }
    // the season ends: the clocks move
    const r = arcMoment({ ...c, week: Math.max(c.week, SEASON_WEEKS) }, "season-end", { rng, facts });
    notices.push(...r.notices.filter((n) => n.arc === arcId || n.kind === "echo"));
    c = strip(r.career);
    c = { ...c, season: c.season + 1, week: 1, player: { ...c.player, age: c.player.age + 1 } };
  }
  if (lifeWeek(c) !== lifeWeek(c0)) {
    const r = arcMoment(c, "home:evening", { rng, facts });
    notices.push(...r.notices.filter((n) => n.arc === arcId || n.kind === "echo"));
    c = strip(r.career);
  }
  return { career: c, notices };
}

/** A clock fills at once (the seasons it waits for pass). */
export function fillClock(c: CareerState, arcId: string, clockId: string): CareerState {
  const arc = arcById(arcId);
  const cl = arc?.clocks.find((x) => x.id === clockId);
  const life = cloneLife(lifeOf(c));
  const run = life.arcs?.[arcId];
  if (!cl || !run) return c;
  const gap = Math.max(1, cl.segments - (run.k[cl.id] ?? 0));
  run.k[cl.id] = cl.segments;
  return { ...c, life, season: c.season + gap, player: { ...c.player, age: c.player.age + gap } };
}

/** An objective is met or missed at once: its beat is due now. */
export function settleObjective(c: CareerState, arcId: string, met: boolean): { career: CareerState; beat: string | null } {
  const life = cloneLife(lifeOf(c));
  const o = (life.objs ?? []).find((x) => x.arc === arcId);
  const run = life.arcs?.[arcId];
  if (!o || !run) return { career: c, beat: null };
  life.objs = (life.objs ?? []).filter((x) => x !== o);
  const beat = met ? o.onMet : o.onMiss;
  run.s[beat] = lifeWeek(c);
  return { career: { ...c, life }, beat };
}

/** An earned beat you never earned: its gate's else plays and the story closes (as arcs.ts gateDeadlines does). */
export function unearned(c: CareerState, arcId: string, beatId: string, rng: () => number, facts?: FactOverride) {
  const arc = arcById(arcId);
  const g = arc ? gateOf(arc, beatId) : undefined;
  const o = g ? forceBeat(c, arcId, beatId) : null;
  if (!g || !o) return null;
  const live = { ...o.live, stage: "card" as const };
  return { live, ...playEnding(o.career, live, "@unearned", { rng, facts }, { choice: { id: "@unearned", label: "", outcomes: [g.else] } as never, outs: [g.else] }) };
}

/** Open a beat as the player would meet it (time already moved). */
export function openNext(c: CareerState, arcId: string, beatId: string) {
  return forceBeat(c, arcId, beatId);
}

/** An offer nobody took: its ifIgnored ending (you let it pass). */
export function letPass(c: CareerState, arcId: string, beatId: string, rng: () => number, facts?: FactOverride) {
  const o = forceBeat(c, arcId, beatId);
  const end = o && beatOf(arcById(arcId)!, beatId)?.event.entry?.ifIgnored;
  if (!o || !end) return null;
  return { live: o.live, ...playEnding(o.career, o.live, end, { rng, facts }) };
}

// ── A whole story with no screen ───────────────────────────────────────────

/** Play a story from its first beat to an ending by the dice. `pick` chooses each answer (n = how many). */
export function playByDice(c0: CareerState, arc: LifeArc, facts: FactOverride, pick: (n: number) => number, rngSeed = 20261128): { career: CareerState; end?: string; beats: string[]; stuck?: string } {
  const rng = mulberry32(rngSeed);
  const beats: string[] = [];
  const first = autoBeat(started(c0, arc), arc.id, arc.beats[0].id, { rng, facts, pick: (n) => pick(n) });
  if (!first) return { career: c0, beats, stuck: `${arc.beats[0].id}: could not open` };
  let c = first.career;
  beats.push(arc.beats[0].id);
  for (let guard = 0; guard < 60; guard++) {
    const nx = nextSteps(c, arc.id, facts);
    const s = nx.steps.find((x) => x.kind !== "beat" || !x.repeat) ?? nx.steps[0];
    if (!s) return { career: c, end: nx.done, beats, stuck: nx.done ? undefined : "no next beat and no ending" };
    if (s.kind === "objective") { c = settleObjective(c, arc.id, pick(2) === 0).career; continue; }
    if (s.kind === "clock") { c = fillClock(c, arc.id, s.clock); continue; }
    c = jumpTo(c, s.from, arc.id, rng, facts).career;
    const a = autoBeat(c, arc.id, s.beat, { rng, facts, pick: (n) => pick(n) });
    if (!a) return { career: c, end: nx.done, beats, stuck: `${s.beat}: could not open` };
    c = a.career;
    beats.push(s.beat);
  }
  return { career: c, end: arcsOf(c)[arc.id]?.done, beats, stuck: "more than 60 beats" };
}

/** The story's record made, nothing played yet (forceBeat starts it; autoBeat opens the beat itself). */
function started(c: CareerState, arc: LifeArc): CareerState {
  const o = forceBeat(c, arc.id, arc.beats[0].id);
  if (!o) return c;
  // undo the "played" mark forceBeat's openBeat wrote, so autoBeat opens it as the first beat
  const life = cloneLife(lifeOf(o.career));
  const run = life.arcs?.[arc.id];
  if (run) { delete run.f[arc.beats[0].id]; delete run.last; }
  return { ...o.career, life };
}

/** Beat words for lists. */
export const beatTitle = (arcId: string, beatId: string): string => {
  const a = arcById(arcId);
  return (a && beatOf(a, beatId)?.title) ?? beatId;
};
export type { ArcBeat };

/**
 * ARCS — Events v2's named stories of 3 to 8 beats that run for weeks or
 * seasons (docs/plans/living-world-events-v2-2026-11-20.md, part 2c). Pure, no React.
 *
 *  - A story lives in `career.life.arcs[id]` (ArcRun): its cast, a few values
 *    (your best, the path you took), its clocks, the weeks each beat played
 *    and the beats an ending scheduled. About 0.5 KB. Once it is over it is
 *    packed into one short word in `life.fin` (arcPack.ts, ~12 bytes); read
 *    every story, open or packed, with `arcsOf`.
 *  - `arcMoment` is called at each moment (after a match, arriving at
 *    training, season end …). It expires a "today only" offer (its
 *    ifIgnored ending plays), breaks promises past their date, sends a
 *    reminder, counts a match objective, ticks the clocks at season end, and
 *    returns the beats that want a screen now plus any new offer bubble.
 *  - A beat's talk is played by talk.ts; its ending lands here (`playEnding`):
 *    the v1 outcome (bars, people, memories) through resolve.ts, then the
 *    story's own parts (arc values, next beat, promises, objectives, what you get).
 *  - `questLog` and `bubblesFor` are what the phone and the round menu show:
 *    what is open, what is promised, what comes next (the Zelda lesson).
 */
import { gateOf, ringsFirst } from "./shapes";
import type { CareerState } from "../types";
import type { ArcBeat, ArcEvent, ArcNotice, ArcOutcome, ArcRun, ArcVar, LifeArc, LifeChoice, LifeEvent, LifeMoment, LifeState, ObjectiveRun, TalkReply } from "./types";
import { PEOPLE_CAP } from "./types";
import { ARCS, arcById, beatOf, mainCount } from "./arcBook";
import { allHold, holds, type CondCtx, type V2Ctx } from "./cond";
import { ctxFor, factsOf, type FactOverride } from "./facts";
import { castEvent, cloneLife, lifeOf, type LiveEvent } from "./director";
import { chooseOption, pickOutcome, type ChoiceResult, type LifeChange } from "./resolve";
import { clubOfId, lifeWeek, meet, personInfo, remember, roleOf, tidy } from "./people";
import { fillLine } from "./text";
import { breakPromise, keepPromise, makePromise, openPromises, promiseDef } from "./promises";
import { allRuns, arcCode, isPacked, packDone, runIn, unpackRun } from "./arcPack";
import { ITEM_WORDS, UNLOCK_BY_ID, grantUnlocks, unlockParts, clubSlug } from "./unlocks";
import { stampKeys, turnKey } from "./keyItems";
import { addEcho, bookWrite, tagOfCode } from "./scrapbook";
import { noteMilestones } from "./milestones";
import { pauseStories, wakeStories } from "./pause";
import { withSnub } from "./snubs";
// Job W (rules 2, 4, 7): what you told a story, the spine lane and record, anchor flavours.
import { codeOfArc, toldWrite } from "./told";
import { pinPeople as pinSpine, spineDue, spineStart, spineWrite } from "./spine";
import { logMarks, memHits, toPayoffs } from "./marks";

/** lifeWeek counts 50 weeks to a season. */
export const LIFE_SEASON = 50;
/** At most this many stories open at once (the soak checks it). */
export const MAX_OPEN_ARCS = 12;
export const MAX_OBJECTIVES = 2;
/** Story pacing (batch 1, 60 stories): a story with a `start` chance begins at most one per moment,
 *  and never within this many weeks of the last story that began. A story with no `start` (none in the book since 28 Nov) is not paced. */
export const START_GAP_WEEKS = 3;

/** A seeded 0-1 number for a story's start roll (does not use the caller's rng, so the dice stay as they were). */
function roll01(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619) >>> 0;
  return (h % 10007) / 10007;
}

/** Pin the pool people a story has just cast (pool.ts): the first club's in `life.pool` (by role),
 *  another club's in `life.cpool` (by role and club), so they are this career's for good. Mutates `life`. */
function pinPeople(c: CareerState, life: LifeState, ids: string[], clubOnly = false): void {
  for (const id of ids) {
    if (!id) continue;
    const pp = personInfo({ ...c, life }, id)?.pool;
    if (!pp) continue;
    const club = clubOfId(id);
    if (club) life.cpool = { ...(life.cpool ?? {}), [`${roleOf(id)}@${club}`]: pp.id };
    else if (!clubOnly) life.pool = { ...(life.pool ?? {}), [roleOf(id)]: pp.id };
  }
}

/** The book in a seeded order (Fisher-Yates on a small seeded generator), for the fair draw. */
function shuffled<T>(list: readonly T[], key: string): T[] {
  const out = list.slice();
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619) >>> 0;
  for (let i = out.length - 1; i > 0; i--) {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    const j = h % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Is this story in this career at all (start.careers, rolled once from the player's name)? The soak
 *  uses it to find careers that hold a rare story. */
export function inCareer(arc: LifeArc, p: { firstName: string; lastName: string; startYear: number }): boolean {
  return arc.start?.careers === undefined || roll01(`${arc.id}|${p.firstName}|${p.lastName}|${p.startYear}`) < arc.start.careers;
}

// ── The talk on screen (talk.ts moves it; kept out of the save) ─────────────

export interface ActivityResult {
  /** Balls in the corners (0-10), or bar hits, or his corners. */
  score: number;
  /** score × 10: Den counts in tens. */
  tens: number;
  won: boolean;
  abandoned: boolean;
  oppScore?: number;
  /** Played by the dice (a device that cannot run the mode, or a skipped week). */
  byDice?: boolean;
}

export interface BeatLive {
  arc: string;
  beat: string;
  /** The beat's event with its variant applied (the old club's landline). */
  event: ArcEvent;
  cast: Record<string, string>;
  /** ring: a phone-shaped story's first call or text, before you pick up (shapes.ts, talk.ts ringAnswer). */
  stage: "invite" | "talk" | "card" | "ring";
  node: string;
  /** The talk's running mood and the notes it keeps ("snapped"). */
  mood: number;
  said: string[];
  /** Arc values a reply set, kept on the arc when the talk ends. */
  tv: Record<string, ArcVar>;
  /** Promises a reply made, kept on the arc when the talk ends. */
  made: string[];
  round: number;
  /** The talk reached its game (keeps a "be there Thursday" promise). */
  played?: boolean;
  /** Job W (rule 2): the `told` tags of the replies picked in this talk, kept when it ends (told.ts). */
  told?: string[];
  activity?: ActivityResult;
  lastReply?: TalkReply;
  /** The line under the story strip: "You asked · he's being straight". */
  note?: string;
  /** "Next morning", "One season later". */
  when: string;
  opened: number;
}

// ── Reading the story ──────────────────────────────────────────────────────

/** Every story, open and finished (packed ones unpacked, read only), in the order they started. */
export function arcsOf(c: CareerState): Record<string, ArcRun> {
  return allRuns(lifeOf(c));
}

/** The condition context for a story: the career, the arc's values (with
 *  what this talk has set so far), the talk, the game just played. */
export function arcCtx(c: CareerState, arcId: string, b?: BeatLive | null, facts?: FactOverride): CondCtx {
  const life = lifeOf(c);
  const run = runIn(life, arcId);
  const cast = b?.cast ?? run?.cast ?? {};
  return ctxFor(c, life, cast, factsOf(c, facts), { v2: { ...v2Of(c, life, run, b), code: codeOfArc(arcId) } });
}

export function v2Of(c: CareerState, life: LifeState, run: ArcRun | undefined, b?: BeatLive | null): V2Ctx {
  return {
    arc: run ? { v: { ...run.v, ...(b?.tv ?? {}) }, k: run.k, club: run.club, at: run.at } : undefined,
    talk: b ? { mood: b.mood, said: b.said } : undefined,
    activity: b?.activity,
    promise: (id) => (life.promises ?? []).some((p) => p.id === id && p.st !== "broken") || !!b?.made.includes(id),
    club: c.player.club,
  };
}

/** A small seeded number for "after 1 to 3 weeks", so the same career always gets the same answer. */
function pickIn(range: [number, number], key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619) >>> 0;
  return range[0] + (h % (range[1] - range[0] + 1));
}

/** The week a beat can play from, or null when it is not open yet. */
export function beatFrom(arc: LifeArc, run: ArcRun, beat: ArcBeat): number | null {
  if (beat.id in run.s) return run.s[beat.id];
  const a = beat.after;
  if (!a) return run.at;
  if (a.objective) return null;
  if (a.clock) {
    const cl = arc.clocks.find((x) => x.id === a.clock);
    return cl && (run.k[cl.id] ?? -1) >= cl.segments ? run.at : null;
  }
  if (a.beat) {
    const base = run.f[a.beat]?.[0];
    if (base === undefined) return null;
    const gap = a.weeks ? pickIn(a.weeks, `${arc.id}|${beat.id}|${run.at}`) : a.seasons ? pickIn(a.seasons, `${arc.id}|${beat.id}|${run.at}`) * LIFE_SEASON : 0;
    return base + gap;
  }
  return run.at;
}

/** Can this beat play now? `moment` null = any moment (the round menu's standing bubble). */
export function beatOpen(c: CareerState, arc: LifeArc, run: ArcRun, beat: ArcBeat, moment: LifeMoment | null, facts?: FactOverride): boolean {
  const now = lifeWeek(c);
  // After the story ends only a beat it scheduled can still play (the letter after the empty chair).
  if (run.done && !(beat.id in run.s)) return false;
  const fired = run.f[beat.id] ?? [];
  if (beat.repeat) {
    if (fired.length >= beat.repeat.max) return false;
    if (fired.length && now - fired[fired.length - 1] < beat.repeat.everyWeeks) return false;
  } else if (fired.length) return false;
  const from = beatFrom(arc, run, beat);
  if (from === null || now < from) return false;
  const t = beat.event.trigger;
  if (moment && !(t.when.includes(moment) || t.when.includes("followUp"))) return false;
  const ctx = arcCtx(c, arc.id, null, facts);
  // A beat that brings in somebody new (the kid, years on) needs him to exist.
  if (!castFor(c, arc, run, beat)) return false;
  // Story shapes (job L): an earned beat waits until the people memory says you earned it.
  const gate = gateOf(arc, beat.id);
  return allHold(beat.requires, ctx) && allHold(t.requires, ctx) && (!gate || allHold(gate.needs, ctx));
}

/** The beat's people: the story's own, plus anyone it brings in (bound once, then kept). */
function castFor(c: CareerState, arc: LifeArc, run: ArcRun, beat: ArcBeat): Record<string, string> | null {
  const life = lifeOf(c);
  const need = beat.event.cast.filter((s) => !(s.slot in run.cast) || (run.cast[s.slot] === "" && !s.optional));
  if (!need.length) return run.cast;
  const extra = castEvent(c, life, { ...(beat.event as unknown as LifeEvent), cast: need.map((s) => (s.pick === "carried" ? { ...s, pick: "memory", tags: [] } : s)) }, { rng: () => 0.5 }, null, lifeWeek(c));
  if (!extra) return null;
  return { ...run.cast, ...extra };
}

function applyVariant(c: CareerState, arcId: string, e: ArcEvent): ArcEvent {
  const v = (e.variants ?? []).find((x) => holds(x.if, arcCtx(c, arcId)));
  if (!v) return e;
  return { ...e, template: v.template ?? e.template, place: v.place ?? e.place, setup: v.setupSwap ? [v.setupSwap, ...e.setup.slice(1)] : e.setup };
}

/** "Next morning", "Two weeks later", "One season later", counted from the story's start. */
export function whenWords(c: CareerState, run: ArcRun, beat: ArcBeat, first: boolean): string {
  if (beat.look?.chip) return beat.look.chip;
  if (first) return "";
  const gap = lifeWeek(c) - run.at;
  const N = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
  if (gap <= 0) return "Next morning";
  if (gap < LIFE_SEASON - 4) return gap === 1 ? "A week later" : `${N[gap] ?? gap} weeks later`;
  const s = Math.max(1, Math.round(gap / LIFE_SEASON));
  const w = `${N[s] ?? s} season${s === 1 ? "" : "s"} later`;
  return s >= 5 ? `${w} · you are ${c.player.age}` : w;
}

// ── Opening a beat ─────────────────────────────────────────────────────────

/** Start a beat on screen: it is marked played, its clock starts, an offer is used up. */
export function openBeat(c: CareerState, arcId: string, beatId: string): { career: CareerState; live: BeatLive } | null {
  const arc = arcById(arcId);
  const beat = arc && beatOf(arc, beatId);
  const life = cloneLife(lifeOf(c));
  const run = unpackRun(life, arcId);
  if (!arc || !beat || !run) return null;
  const cast = castFor(c, arc, run, beat);
  if (!cast) return null;
  const now = lifeWeek(c);
  const first = beat.id === arc.beats[0].id;
  const when = whenWords(c, run, beat, first);
  run.cast = cast;
  // Somebody a later beat brings in at another club is pinned too (club people).
  pinPeople(c, life, Object.values(cast), true);
  // Job W (rule 4): a beat shared with someone counts as a meeting (`<slot>.met`); tiered book only, so an
  // old book's replay is unchanged. A spine story's people are pinned (spine.ts), never forgotten.
  if (ARCS.some((a) => a.start?.tier)) for (const id of Array.from(new Set(Object.values(cast)))) {
    if (!id || id.startsWith("oneoff:")) continue;
    // his name is kept, so a story can still say it once he has left (not after you moved: ids repeat between made-up squads)
    meet(life, id, now, run.club === c.player.club ? c.squad?.find((s) => s.id === id)?.name : undefined);
    const p = life.people[id];
    if (p) p.t = Math.min(99, (p.t ?? 0) + 1);
  }
  if (arc.spine) pinSpine(life, Object.values(cast));
  run.f[beat.id] = [...(run.f[beat.id] ?? []), now].slice(-12);
  delete run.s[beat.id];
  run.last = beat.id;
  if (run.o?.[0] === beat.id) delete run.o;
  for (const cl of arc.clocks) if (cl.startsAt === beat.id && run.k[cl.id] === undefined) run.k[cl.id] = 0;
  const career: CareerState = { ...c, life };
  const event = applyVariant(career, arcId, beat.event);
  // Story shapes (job L): a phone story's first call rings first; you pick up or let it ring.
  const stage: BeatLive["stage"] = ringsFirst(arc, beat) ? "ring" : event.entry?.kind === "invite" ? "invite" : event.talk ? "talk" : "card";
  const live: BeatLive = { arc: arcId, beat: beatId, event, cast, stage, node: "", mood: 0, said: [], tv: {}, made: [], round: 1, when, opened: now };
  if (event.talk) live.node = startNode(career, live);
  return { career, live };
}

export function startNode(c: CareerState, b: BeatLive): string {
  const st = b.event.talk!.start;
  if (typeof st === "string") return st;
  return holds(st.if, arcCtx(c, b.arc, b)) ? st.then : st.else;
}

/** Make a new story's record (its people are cast once, here). */
function startRun(c: CareerState, life: LifeState, arc: LifeArc, beat: ArcBeat): ArcRun | null {
  const slots = arc.cast.filter((s) => !(s as { bindAt?: string }).bindAt);
  const cast = castEvent(c, life, { ...(beat.event as unknown as LifeEvent), cast: slots }, { rng: () => 0.5 }, null, lifeWeek(c));
  if (!cast) return null;
  const run: ArcRun = { at: lifeWeek(c), club: c.player.club, cast, v: { ...arc.vars }, k: {}, f: {}, s: {} };
  // Job W (anchor flavours): values set from the facts the day it starts (your car, who is with you).
  if (arc.flavour) {
    const ctx = ctxFor(c, life, cast, factsOf(c), { v2: { ...v2Of(c, life, run), code: codeOfArc(arc.id) } });
    for (const [k, rows] of Object.entries(arc.flavour)) {
      const hit = rows.find(([cond]) => !cond || holds(cond, ctx));
      if (hit) run.v[k] = hit[1];
    }
  }
  return run;
}

// ── The moments ────────────────────────────────────────────────────────────

export interface ArcPick { arc: string; beat: string }
export interface MomentResult { career: CareerState; screens: ArcPick[]; offers: { arc: string; beat: string; person: string }[]; notices: ArcNotice[] }

export interface MomentOpts { rng: () => number; facts?: FactOverride; /** Test page: start this arc even if its first beat's trigger says no. */ force?: string;
  /** The driving map is on (free driving): a beat with a place on the map (`map`) waits for you to drive there
   *  (./mapMissions.ts arriveAt) and is not played by its ordinary moment. Off (default): exactly as before. */
  mapOn?: boolean }

/**
 * A beat with a place on the map (BeatMap): the last life week the place is there, or null when it is not on
 * the map now (the beat cannot play yet, has played, or its promise is not open).
 */
export function beatMapUntil(c: CareerState, arc: LifeArc, run: ArcRun, beat: ArcBeat): number | null {
  const m = beat.map;
  if (!m || (run.f[beat.id]?.length ?? 0) > 0) return null;
  if (run.done && !(beat.id in run.s)) return null;
  if ("promise" in m.until) {
    const pid = m.until.promise;
    const p = (lifeOf(c).promises ?? []).find((x) => x.arc === arc.id && x.id === pid && x.st === "open");
    if (!p) return null;
    return p.due >= 0 ? p.due : lifeWeek(c) + 4;
  }
  const from = beatFrom(arc, run, beat);
  if (from === null || lifeWeek(c) < from) return null;
  return from + m.until.weeks;
}

/** The driving map is on: a mission whose weeks ran out plays its `missed` ending (you never turned up). */
function missedMissions(c0: CareerState, note: (n: ArcNotice) => void, rng: () => number): CareerState {
  let c = c0;
  const now = lifeWeek(c);
  for (const [id, run] of Object.entries(arcsOf(c))) {
    const arc = arcById(id);
    for (const beat of arc?.beats ?? []) {
      const m = beat.map;
      if (!arc || !m || !("weeks" in m.until)) continue;
      const until = beatMapUntil(c, arc, run, beat);
      if (until === null || now <= until) continue;
      const opened = openBeat(c, id, beat.id);
      if (!opened) continue;
      const r = playEnding(opened.career, opened.live, m.until.missed, { rng });
      c = r.career;
      note({ kind: "ignored", arc: id, title: `You never went: ${m.name ?? beat.title}`, text: r.result.text, w: now });
    }
  }
  return c;
}

/**
 * A moment in the week. Ticks the stories along and says what wants a
 * screen. Call it before the v1 director: a due beat goes first.
 */
export function arcMoment(c0: CareerState, moment: LifeMoment, opts: MomentOpts): MomentResult {
  const notices: ArcNotice[] = [];
  let c = wakeStories(c0); // back from Simple mode: every date moves on by the weeks it was off (pause.ts)
  const now = lifeWeek(c);

  // 1. An offer nobody took: its ifIgnored ending plays (you went in with the others).
  c = expireOffers(c, (n) => notices.push(n), opts.rng, false);
  // 2. Promises: a reminder a week out, broken once the date is gone.
  c = promiseClock(c, (n) => notices.push(n), opts.rng);
  if (opts.mapOn) c = missedMissions(c, (n) => notices.push(n), opts.rng);
  // A game screen's effect runs out (the tactics board's position, the team sheet's pick).
  if (moment === "after-match") c = tickGameScreens(c);
  let life = cloneLife(lifeOf(c));
  // Club people (people.ts): in a tiered book the club you are at the first time is the one whose
  // people keep the plain ids. (An old book's replay never writes it.)
  if (!life.home && ARCS.some((a) => a.start?.tier)) life.home = c.player.club;
  // The story world (job B): what just happened (just(...)), from a tiny snapshot of the career. Only a
  // tiered book writes it, so an old book's replay leaves the save exactly as it was.
  if (ARCS.some((a) => a.start?.tier)) noteMilestones(c, life, now);
  // Echoes due now: a text from someone in a story seasons ago, or dropped if he has been forgotten.
  if (life.ech?.length) deliverEchoes(c, life, now, (n) => notices.push(n));
  // The stories meet people too: keep the remembered list inside its cap (people.ts tidy).
  if (Object.keys(life.people).length > PEOPLE_CAP) tidy(life, c, now);
  // A story finished and shrunk at an earlier moment is packed into one short word (arcPack.ts).
  // It reads exactly as the shrunk record did; packing it first keeps the shrink below unchanged.
  packDone(life);
  // A finished story (with nothing still scheduled) keeps only what the quest log shows: its
  // ending, its owner, and the weeks its beats played. Sixty stories stay small in the save.
  for (const [id, run] of Object.entries(life.arcs ?? {})) {
    const arc = arcById(id);
    if (!arc?.start || !run.done || run.o || Object.keys(run.s).length || !Object.keys(run.v).length) continue;
    run.v = {}; run.k = {}; run.club = "";
    run.cast = run.cast[arc.owner] ? { [arc.owner]: run.cast[arc.owner] } : {};
    for (const b of Object.keys(run.f)) run.f[b] = run.f[b].slice(-1);
    delete run.last;
  }
  // 3. A match objective (after a match): met, or one match fewer to do it in.
  if (moment === "after-match" && life.objs?.length) {
    const keep: ObjectiveRun[] = [];
    for (const o of life.objs) {
      const run = life.arcs?.[o.arc];
      const ctx = ctxFor(c, life, run?.cast ?? {}, factsOf(c, opts.facts), { v2: v2Of(c, life, run) });
      if (holds(o.met, ctx)) { if (run) run.s[o.onMet] = now; notices.push({ kind: "objective", arc: o.arc, title: "Objective met", text: o.text, w: now }); continue; }
      const left = o.left - 1;
      if (left <= 0) { if (run) run.s[o.onMiss] = now; notices.push({ kind: "objective", arc: o.arc, title: "Objective missed", text: o.text, w: now }); continue; }
      keep.push({ ...o, left });
    }
    life.objs = keep;
  }
  // 3b. Story shapes (job L): a big moment nobody earned in time closes its story the quiet way.
  if (!opts.force) { c = { ...c, life }; c = gateDeadlines(c, (n) => notices.push(n), opts.rng); life = cloneLife(lifeOf(c)); }
  // 4. Season end: the clocks move.
  if (moment === "season-end") {
    for (const [id, run] of Object.entries(life.arcs ?? {})) {
      const arc = arcById(id);
      if (!arc || run.done) continue;
      for (const cl of arc.clocks) {
        if (run.k[cl.id] === undefined) continue;
        for (const t of cl.tick) if (t.on === "season-end") run.k[cl.id] = Math.min(cl.segments, run.k[cl.id] + t.by);
      }
    }
  }
  c = { ...c, life };

  // 5. What wants to play now.
  const screens: ArcPick[] = [];
  const offers: MomentResult["offers"] = [];
  const lastStart = Math.max(-999, ...Object.values(arcsOf(c)).map((r) => r.at));
  let started = 0;
  // Story stages and tiers (28 Nov 2026). A book with tiers draws the next story fairly: the stories
  // are tried in a seeded shuffle each moment, so one early in the file no longer starves the rest,
  // and a big story never starts while another big one is open. A book without tiers (an old save's
  // replay, tests/star/lifeSaveFixture.mts) plays exactly as before: first come, in file order.
  const fair = ARCS.some((a) => a.start?.tier);
  const me = `${c.player.firstName}|${c.player.lastName}|${c.player.startYear}`;
  // A story with no `start` (never paced; none in the book since 28 Nov, the kit man rolls too) stays first.
  const order0 = fair ? [...ARCS.filter((a) => !a.start), ...shuffled(ARCS.filter((a) => !!a.start), `${now}|${moment}|${me}`)] : ARCS;
  // Job W (rule 7): the spine lane. Spine stories are tried first, so side stories never crowd them out.
  const order = order0.some((a) => a.spine) ? [...order0.filter((a) => a.spine), ...order0.filter((a) => !a.spine)] : order0;
  const bigOpen = fair && Object.entries(lifeOf(c).arcs ?? {}).some(([id, r]) => !r.done && arcById(id)?.size === "big");
  for (const arc of order) {
    life = lifeOf(c);
    // A packed story is over with nothing scheduled: no beat of it can open (beatOpen), unless the
    // test page forces it, which needs the full record back.
    if (isPacked(life, arc.id)) {
      if (opts.force !== arc.id) continue;
      const nl = cloneLife(life);
      unpackRun(nl, arc.id);
      c = { ...c, life: nl };
      life = nl;
    }
    let run = life.arcs?.[arc.id];
    if (!run && arc.spine) {
      // THE SPINE LANE (spine.ts): its own floor, milestone and deadline; no pacing, no open-story cap.
      const first = arc.beats[0];
      if (opts.force !== arc.id && !first.event.trigger.when.includes(moment)) continue;
      const ms = (arc.spine.milestone ?? []).some((m) => holds(m, arcCtx(c, arc.id, null, opts.facts)));
      const how = opts.force === arc.id ? "m" : spineDue(arc.spine, life, c.season, ms);
      if (!how) continue;
      const fresh = startRun(c, life, arc, first);
      if (!fresh) continue;
      fresh.v.how = how === "d" ? "deadline" : "milestone";
      const nl = cloneLife(life);
      nl.arcs = { ...(nl.arcs ?? {}), [arc.id]: fresh };
      pinPeople(c, nl, Object.values(fresh.cast));
      pinSpine(nl, Object.values(fresh.cast));
      spineStart(nl, arc.spine.act, how, c.season);
      const trial: CareerState = { ...c, life: nl };
      if (opts.force !== arc.id && !beatOpen(trial, arc, fresh, first, moment, opts.facts)) continue;
      c = trial;
      run = fresh;
    }
    if (!run) {
      const first = arc.beats[0];
      const open = Object.values(life.arcs ?? {}).filter((r) => !r.done).length;
      if (open >= MAX_OPEN_ARCS) continue;
      const t = first.event.trigger;
      if (opts.force !== arc.id && !t.when.includes(moment)) continue;
      // Some stories are only in some careers (start.careers): one roll per career, from the player.
      // Their weekly roll is the career's own too, so two careers do not meet them in the same week.
      const who = arc.start?.careers !== undefined ? `|${c.player.firstName}|${c.player.lastName}|${c.player.startYear}` : "";
      if (opts.force !== arc.id && who && roll01(`${arc.id}${who}`) >= arc.start!.careers!) continue;
      // Pacing: one new story a moment, a few weeks apart, and each has its own odds.
      // In a tiered book every story's weekly roll is the career's own (an old book's stories with no
      // `careers` rolled the same weeks in every career).
      const mine = fair && !who ? `|${me}` : who;
      if (opts.force !== arc.id && arc.start && (started > 0 || now - lastStart < START_GAP_WEEKS || roll01(`${arc.id}|${now}|${moment}${mine}`) >= arc.start.chance)) continue;
      // Its stage window (start.when) and, in a tiered book, one big story at a time.
      if (opts.force !== arc.id && arc.start?.when?.length && !allHold(arc.start.when, arcCtx(c, arc.id, null, opts.facts))) continue;
      if (opts.force !== arc.id && bigOpen && arc.size === "big") continue;
      const fresh = startRun(c, life, arc, first);
      if (!fresh) continue;
      const nl = cloneLife(life);
      nl.arcs = { ...(nl.arcs ?? {}), [arc.id]: fresh };
      // The story's pool people are this career's for good (pool.ts): pinned the day it starts.
      pinPeople(c, nl, Object.values(fresh.cast));
      const trial: CareerState = { ...c, life: nl };
      if (opts.force !== arc.id && !beatOpen(trial, arc, fresh, first, moment, opts.facts)) continue;
      c = trial;
      run = fresh;
      started++;
    }
    for (const beat of arc.beats) {
      if (!beatOpen(c, arc, run, beat, moment, opts.facts) && !(opts.force === arc.id && beat === arc.beats[0] && !run.f[beat.id])) continue;
      const entry = beat.event.entry;
      if (entry?.kind === "standing") continue;
      // its place is on the driving map: it waits for you to drive there
      if (opts.mapOn && beat.map && opts.force !== arc.id) continue;
      if (entry?.kind === "offer") {
        if (run.o) continue;
        const cast = castFor(c, arc, run, beat);
        const person = cast?.[entry.on ?? ""];
        if (!cast || !person) continue;
        const nl = cloneLife(lifeOf(c));
        nl.arcs![arc.id] = { ...nl.arcs![arc.id], cast, o: [beat.id, person, now] };
        c = { ...c, life: nl };
        offers.push({ arc: arc.id, beat: beat.id, person });
        break;
      }
      screens.push({ arc: arc.id, beat: beat.id });
      break;
    }
  }
  return { career: c, screens, offers, notices };
}

/** The echoes that are due (scrapbook.ts): each one a notice from its person, or dropped if the
 *  60-person cap has forgotten him. Mutates `life`. */
function deliverEchoes(c: CareerState, life: LifeState, now: number, note: (n: ArcNotice) => void): void {
  const keep: NonNullable<LifeState["ech"]> = [];
  for (const e of life.ech ?? []) {
    const [due, who, tagCode, code] = e;
    const tag = tagOfCode(tagCode);
    if (due > now) { keep.push(e); continue; }
    if (!life.people[who] || !tag) continue;
    const arc = ARCS.find((a) => arcCode(a) === code);
    if (!arc) continue;
    let found: { slot: string; line: string } | null = null;
    for (const bt of arc.beats) for (const [, outs] of [...Object.entries(bt.event.talk?.ends ?? {}), ...bt.event.choices.map((ch) => [ch.id, ch.outcomes] as [string, ArcOutcome[]])]) for (const o of outs) {
      const bw = typeof o.book === "object" ? o.book : null;
      if (!found && bw?.tag === tag && bw.echo) found = { slot: bw.echo.who, line: bw.echo.line };
    }
    if (!found) continue;
    const cc: CareerState = { ...c, life };
    const cast = { [found.slot]: who };
    const ctx = ctxFor(cc, life, cast, factsOf(cc));
    note({ kind: "echo", arc: arc.id, title: fillLine(arc.title, cc, cast, ctx), text: fillLine(found.line, cc, cast, ctx), who: personInfo(cc, who)?.short, w: now });
  }
  if (keep.length) life.ech = keep;
  else delete life.ech;
}

/** Story shapes (job L): an earned beat that has waited `waitSeasons` past its due week without the
 *  people memory saying you earned it plays its gate's `else` and the story closes. */
function gateDeadlines(c0: CareerState, note: (n: ArcNotice) => void, rng: () => number): CareerState {
  let c = c0;
  const now = lifeWeek(c);
  for (const [id, run] of Object.entries(lifeOf(c).arcs ?? {})) {
    const arc = arcById(id);
    const g = arc?.shape?.kind === "earned" ? arc.shape.gate : undefined;
    if (!arc || !g || run.f[g.beat]?.length) continue;
    const beat = beatOf(arc, g.beat);
    const from = beat ? beatFrom(arc, run, beat) : null;
    if (!beat || from === null || now < from + g.waitSeasons * LIFE_SEASON) continue;
    if (allHold(g.needs, arcCtx(c, id))) continue;
    // A story that already has its ending keeps it: the unearned beat it scheduled is simply dropped.
    if (run.done) {
      if (g.beat in run.s) { const life = cloneLife(lifeOf(c)); delete life.arcs![id].s[g.beat]; c = { ...c, life }; }
      continue;
    }
    const opened = openBeat(c, id, beat.id);
    if (!opened) continue;
    const r = playEnding(opened.career, { ...opened.live, stage: "card" }, "@unearned", { rng }, { choice: { id: "@unearned", label: "", outcomes: [g.else] }, outs: [g.else] });
    c = r.career;
    note({ kind: "ignored", arc: id, title: "It never got that far", text: r.result.text, w: now, who: personInfo(c, run.cast[arc.owner] ?? "")?.short });
  }
  return c;
}

/** The day ends: a "today only" offer goes, and its ifIgnored ending plays. */
export function endOfDay(c: CareerState, rng: () => number): { career: CareerState; notices: ArcNotice[] } {
  const notices: ArcNotice[] = [];
  const career = expireOffers(c, (n) => notices.push(n), rng, true);
  return { career, notices };
}

function expireOffers(c0: CareerState, note: (n: ArcNotice) => void, rng: () => number, allNow: boolean): CareerState {
  let c = c0;
  const now = lifeWeek(c);
  for (const [id, run] of Object.entries(arcsOf(c))) {
    if (!run.o || (!allNow && run.o[2] >= now)) continue;
    const arc = arcById(id);
    const beat = arc && beatOf(arc, run.o[0]);
    const life = cloneLife(lifeOf(c));
    delete life.arcs![id].o;
    c = { ...c, life };
    const end = beat?.event.entry?.ifIgnored;
    if (!arc || !beat || !end) continue;
    const opened = openBeat(c, id, beat.id);
    if (!opened) continue;
    const r = playEnding(opened.career, opened.live, end, { rng });
    c = r.career;
    note({ kind: "ignored", arc: id, title: beat.event.entry?.bubble ? `You didn't stop: ${beat.event.entry.bubble.toLowerCase()}` : "You walked past", text: r.result.text, w: now, who: personInfo(c, run.o[1])?.short });
  }
  return c;
}

function promiseClock(c0: CareerState, note: (n: ArcNotice) => void, rng: () => number): CareerState {
  let c = c0;
  const now = lifeWeek(c);
  for (const p of openPromises(c)) {
    if (p.due < 0) continue;
    const def = promiseDef(p.arc, p.id);
    if (now > p.due) {
      const r = breakPromise(c, p.arc, p.id, rng);
      c = r.career;
      note({ kind: "broken", arc: p.arc, title: "Promise broken", text: r.text || p.text, w: now, who: personInfo(c, p.to)?.short, changes: r.changes });
    } else if (!p.r && p.due - now <= 1 && def?.remind) {
      const life = cloneLife(lifeOf(c));
      const q = life.promises!.find((x) => x.id === p.id && x.st === "open");
      if (q) q.r = 1;
      c = { ...c, life };
      note({ kind: "remind", arc: p.arc, title: p.text, text: fillLine(def.remind, c, arcsOf(c)[p.arc]?.cast ?? {}, arcCtx(c, p.arc)), w: now, who: personInfo(c, p.to)?.short });
    }
  }
  return c;
}

// ── The round menu's bubbles ───────────────────────────────────────────────

export interface ArcBubble { arc: string; beat: string; label: string; icon: string; hint: string; gold: boolean; chip: string }

/** What a person's round menu adds for the stories: the gold offer (today
 *  only) and the standing one ("The hundred", on Thursdays). */
export function bubblesFor(c: CareerState, personId: string, facts?: FactOverride): ArcBubble[] {
  const out: ArcBubble[] = [];
  for (const [id, run] of Object.entries(arcsOf(c))) {
    const arc = arcById(id);
    if (!arc) continue;
    if (run.o && run.o[1] === personId) {
      const beat = beatOf(arc, run.o[0]);
      const e = beat?.event.entry;
      if (beat && e) out.push({ arc: id, beat: beat.id, label: fillLine(e.bubble ?? beat.title, c, run.cast, arcCtx(c, id)), icon: e.icon === "ball" ? "⚽" : "⭐", hint: e.hint ?? "", gold: true, chip: "Today only" });
    }
    for (const beat of arc.beats) {
      const e = beat.event.entry;
      if (e?.kind !== "standing" || run.cast[e.on ?? ""] !== personId) continue;
      if (!beatOpen(c, arc, run, beat, null, facts)) continue;
      out.push({ arc: id, beat: beat.id, label: fillLine(e.bubble ?? beat.title, c, run.cast, arcCtx(c, id)), icon: e.icon === "ball" ? "⚽" : "⭐", hint: e.hint ?? "", gold: false, chip: "Thursdays" });
    }
  }
  return out;
}

// ── Endings ────────────────────────────────────────────────────────────────

export interface ArcExtras {
  promiseMade?: { text: string; due: string; who: string };
  promisesKept: { text: string; who: string }[];
  promisesBroken: { text: string; who: string }[];
  objective?: { text: string; window: number; why: string };
  got?: { what: string; text: string };
  /** Unlocks this ending opened (unlocks.ts): "Unlocked · <name>" and its one line. */
  unlocked?: { name: string; line: string }[];
  /** The story's next step, as the quest log says it. */
  next: string;
  /** The story ended this way. */
  ended?: { title: string; text: string };
  /** The beats as dots for "What happens next". */
  dots: QuestDot[];
}

export interface PlayOpts { rng: () => number; facts?: FactOverride }


/** Play an ending of a beat's talk (or a card's choice): the outcome through
 *  resolve.ts, then the story's own parts. */
export function playEnding(c0: CareerState, b: BeatLive, endId: string, opts: PlayOpts, choiceOuts?: { choice: LifeChoice; outs: ArcOutcome[] }): { career: CareerState; result: ChoiceResult; extras: ArcExtras; outcome: ArcOutcome } {
  const now = lifeWeek(c0);
  // The values this talk set are the arc's now.
  const life0 = cloneLife(lifeOf(c0));
  const run0 = unpackRun(life0, b.arc);
  if (run0) run0.v = { ...run0.v, ...b.tv };
  let c: CareerState = { ...c0, life: life0 };
  const ctx = arcCtx(c, b.arc, { ...b, tv: {} }, opts.facts);
  const outs = choiceOuts?.outs ?? b.event.talk?.ends[endId] ?? [];
  const chosen = (outs.length ? pickOutcome(outs, (s) => holds(s, ctx), opts.rng()) : { text: "" }) as ArcOutcome;
  const outcome = withSnub(chosen, life0, b.cast);
  // Job V: a second turn-down is the first one coming back around.
  const snubbed = chosen.snub && outcome !== chosen && (outcome.remember ?? []).some((r) => r.tag === "turned-me-down-twice") ? [{ slot: chosen.snub, tag: "turned-me-down" }] : [];
  const choice: LifeChoice = choiceOuts?.choice ?? { id: endId, label: b.lastReply?.label ?? "", tone: b.lastReply?.tone, silent: b.lastReply?.silent, outcomes: [outcome] };
  const live: LiveEvent = {
    id: b.event.id, event: b.event as unknown as LifeEvent, moment: "followUp", cast: b.cast, lines: [], callbacks: [],
    choices: [{ id: choice.id, label: choice.label, costText: [], locked: null, choice: { ...choice, cost: undefined, outcomes: [outcome] } }], followUp: true, social: false,
  };
  const result = chooseOption(c, live, choice.id, { rng: opts.rng, facts: opts.facts, forceOutcome: 0, v2: ctx.v2 })!;
  // Job V: the outcome was picked by a memory (its `if`), seen with the story's own context.
  const picked = toPayoffs(c0, b.cast, [...memHits(outcome.if, ctx), ...snubbed]);
  for (const p of picked) if (!result.payoffs.some((x) => x.pid === p.pid && x.tag === p.tag)) result.payoffs.push(p);
  logMarks(lifeOf(c0), b.arc, now, result.remembered.filter((r) => r.marked).map((r) => ({ pid: r.pid ?? "", tag: r.tag })), result.payoffs);
  c = result.career;
  const extras: ArcExtras = { promisesKept: [], promisesBroken: [], next: "", dots: [] };
  c = applyArcOutcome(c, b, outcome, endId, now, opts, extras, result.changes);
  // A story's ending can meet someone new: keep the remembered list inside its cap.
  if (Object.keys(lifeOf(c).people).length > PEOPLE_CAP) { const l = cloneLife(lifeOf(c)); tidy(l, c, now); c = { ...c, life: l }; }
  const q = questLog(c).find((x) => x.arc === b.arc);
  extras.next = q?.next ?? "";
  extras.dots = q?.dots ?? [];
  return { career: c, result: { ...result, career: c }, extras, outcome };
}

function resolveVar(x: ArcVar, v: Record<string, ArcVar>, b: BeatLive): ArcVar {
  if (typeof x !== "string") return x;
  if (x === "activity.tens") return b.activity?.tens ?? 0;
  if (x === "activity.score") return b.activity?.score ?? 0;
  const m = /^max\(([a-z]+),activity\.tens\)$/.exec(x);
  if (m) return Math.max(Number(v[m[1]] ?? 0), b.activity?.tens ?? 0);
  return x;
}

function applyArcOutcome(c0: CareerState, b: BeatLive, o: ArcOutcome, endId: string, now: number, opts: PlayOpts, ex: ArcExtras, changes: LifeChange[]): CareerState {
  let c = c0;
  const arc = arcById(b.arc)!;
  let life = cloneLife(lifeOf(c));
  const run = unpackRun(life, b.arc)!;
  const ctx = () => arcCtx({ ...c, life }, b.arc, { ...b, tv: {} }, opts.facts);
  const a = o.arc;
  if (a?.set) for (const [k, x] of Object.entries(a.set)) run.v[k] = resolveVar(x, run.v, b);
  if (a?.add) for (const [k, n] of Object.entries(a.add)) run.v[k] = Number(run.v[k] ?? 0) + n;
  if (a?.retry) { delete run.f[a.retry]; delete run.s[a.retry]; }
  if (a?.reopen) { delete run.done; delete run.s[a.reopen]; }
  if (a?.end) {
    run.done = a.end;
    const e = arc.ends.find((x) => x.id === a.end);
    if (e) ex.ended = { title: fillLine(e.title, c, b.cast, ctx()), text: fillLine(e.text, c, b.cast, ctx()) };
  }
  if (a?.next) {
    const nextIf = (a as { nextIf?: string }).nextIf;
    if (!nextIf || holds(nextIf, ctx())) run.s[a.next] = now + (a.afterWeeks ? pickIn(a.afterWeeks, `${b.arc}|${a.next}|${now}`) : 0);
  }
  if (o.noteSquad) life.squad = remember(life.squad, o.noteSquad, now, 3);
  // Job W (rule 2): what you told this story, kept for good (told.ts).
  const told = [...(b.told ?? [])];
  const choiceTold = (arc.beats.find((x) => x.id === b.beat)?.event.choices.find((ch) => ch.id === endId) as { told?: string } | undefined)?.told;
  if (choiceTold) told.push(choiceTold);
  if (told.length) toldWrite(life, codeOfArc(arc.id), told);
  // Job W (rule 7): a spine tag goes in the spine record (never trimmed).
  if (o.spine) spineWrite(life, o.spine, c.season);
  // The unlocks registry (job B): ids from unlocks.ts go in life.ul, never trimmed. A word in the old
  // shape ("item:dens-ball-bag", "garden:…", "trophy:…"; any part with a colon) goes the old way into
  // life.got, exactly as before, so an old book's replay is unchanged.
  const parts = [...(o.give ? [o.give] : []), ...unlockParts(o.unlock)];
  const registry = parts.length > 0 && parts.every((x) => !x.includes(":") && UNLOCK_BY_ID.has(x));
  if (registry) {
    const added = grantUnlocks(life, parts);
    // KEY ITEMS (job S): a key goes in your pocket with when, where and from whom (keyItems.ts)
    stampKeys(life, added, { week: now, club: clubSlug(c.player.club), giver: b.cast[arc.owner ?? ""] ?? Object.values(b.cast)[0] ?? "" });
    const fw = (x: string) => fillLine(x, c, b.cast, ctx());
    for (const u of added) {
      if (u.id === o.give) {
        const w = o.giveWords ?? ITEM_WORDS[u.id] ?? [u.name, u.line];
        ex.got = { what: fw(w[0]), text: fw(w[1]) }; changes.push({ kind: "item", label: fw(w[0]) });
      } else {
        ex.unlocked = [...(ex.unlocked ?? []), { name: u.name, line: u.line }];
        changes.push({ kind: "item", label: `Unlocked · ${u.name}` });
      }
    }
  } else if (o.give || o.unlock) {
    life.got = Array.from(new Set([...(life.got ?? []), ...(o.give ? [o.give] : []), ...(o.unlock ?? "").split(/[+]/).filter(Boolean).map((u) => (u.includes(":") ? u : `garden:${u}`))])).slice(-20);
    const w = o.give ? ITEM_WORDS[o.give] ?? o.giveWords : undefined;
    if (w) {
      const fw = (x: string) => fillLine(x, c, b.cast, ctx());
      ex.got = { what: fw(w[0]), text: fw(w[1]) }; changes.push({ kind: "item", label: fw(w[0]) });
    }
    else if (o.unlock) changes.push({ kind: "item", label: o.unlock.startsWith("trophy:") ? "On the kit room door" : "Unlocked" });
  }
  // KEY ITEMS (job S): a story uses a key from your pocket; it opens its thing for good (keyItems.ts)
  if (o.useKey) {
    const opened = turnKey(life, o.useKey, { now, club: clubSlug(c.player.club), force: true });
    if (opened) { ex.unlocked = [...(ex.unlocked ?? []), { name: opened.name, line: opened.line }]; changes.push({ kind: "item", label: `Unlocked · ${opened.name}` }); }
  }
  // The scrapbook (job B): the world remembers it; an echo books a text from someone, seasons on.
  const bw = typeof o.book === "string" ? { tag: o.book } : o.book;
  if (bw && bookWrite(life, bw.tag, now, "strength" in bw && bw.strength ? bw.strength : 3)) {
    changes.push({ kind: "memory", label: "In your scrapbook" });
    const echo = "echo" in bw ? bw.echo : undefined;
    const who = echo ? b.cast[echo.who] : "";
    if (echo && who) {
      meet(life, who, now);
      addEcho(life, now + pickIn(echo.seasons, `${b.arc}|${bw.tag}|${now}`) * LIFE_SEASON, who, bw.tag, arcCode(arc));
    }
  }
  if (o.objective && (life.objs ?? []).length < MAX_OBJECTIVES) {
    const t = fillLine(o.objective.text, { ...c, life }, b.cast, ctx());
    life.objs = [...(life.objs ?? []).filter((x) => x.id !== o.objective!.id), { id: o.objective.id, arc: b.arc, text: t, left: o.objective.window.matches, met: o.objective.met, onMet: o.objective.onMet, onMiss: o.objective.onMiss, made: now }];
    ex.objective = { text: t, window: o.objective.window.matches, why: o.objective.why ? fillLine(o.objective.why, { ...c, life }, b.cast, ctx()) : `From ${personInfo(c, b.cast.manager ?? "mgr")?.short ?? "the gaffer"}, because of last night. ${personInfo(c, b.cast.kitman ?? "")?.short ?? "He"} will be in the tunnel.` };
  }
  if (o.train) {
    const sk = { ...c.skills } as unknown as Record<string, number>;
    for (const [k, n] of Object.entries(o.train)) { sk[k] = Math.min(99, (sk[k] ?? 50) + (n ?? 0)); changes.push({ kind: "bar", label: k.charAt(0).toUpperCase() + k.slice(1), delta: n }); }
    c = { ...c, skills: sk as unknown as CareerState["skills"] };
  }
  c = { ...c, life };
  c = applyGameScreen(c, o, changes);

  // Promises this ending broke (the empty chair), kept, or made.
  for (const id of o.promiseBroken ?? []) {
    const p = openPromises(c).find((x) => x.id === id);
    if (!p) continue;
    const r = breakPromise(c, b.arc, id, opts.rng, true);
    c = r.career;
    ex.promisesBroken.push({ text: p.text, who: personInfo(c, p.to)?.short ?? "" });
  }
  for (const p of openPromises(c)) {
    const def = promiseDef(p.arc, p.id);
    if (!def || def.keptBy.beat !== b.beat || p.arc !== b.arc) continue;
    if ((def.keptBy.played && b.played) || def.keptBy.ends?.includes(endId)) {
      const r = keepPromise(c, p.arc, p.id, opts.rng);
      c = r.career;
      changes.push(...r.changes);
      ex.promisesKept.push({ text: p.text, who: personInfo(c, p.to)?.short ?? "" });
    }
  }
  for (const id of [...b.made, ...(o.promise ? [o.promise] : [])]) {
    const r = makePromise(c, b.arc, id, b.cast);
    if (!r) continue;
    c = r.career;
    ex.promiseMade = { text: r.promise.text, due: promiseDef(b.arc, id)?.dueText ?? "", who: personInfo(c, r.promise.to)?.short ?? "" };
  }
  life = lifeOf(c);
  return c;
}

// ── The quest log (Breath of the Wild's Adventure Log; Ocarina's trading sequence) ──

export interface QuestDot { id: string; n: number; title: string; state: "done" | "now" | "future" }
export interface QuestRow {
  arc: string;
  title: string;
  owner: string;
  ownerId: string;
  /** The story's next step, in one plain line. */
  next: string;
  /** When: "Today only", "Due now", "In about 3 weeks", "Next season". */
  when: string;
  dots: QuestDot[];
  clock?: { label: string; filled: number; segments: number };
  ended?: { title: string; text: string };
  /** Your best and how many nights, for a story that keeps them. */
  stats: string[];
}

export function questLog(c: CareerState): QuestRow[] {
  const out: QuestRow[] = [];
  const now = lifeWeek(c);
  for (const [id, run] of Object.entries(arcsOf(c))) {
    const arc = arcById(id);
    if (!arc) continue;
    const ctx = arcCtx(c, id);
    const owner = run.cast[arc.owner] ?? "";
    const fill = (s: string) => fillLine(s, c, run.cast, ctx);
    const total = mainCount(arc);
    const dots: QuestDot[] = [];
    for (let n = 1; n <= total; n++) {
      const beat = arc.beats.find((x) => x.n === n);
      if (!beat) continue;
      const done = !!run.f[beat.id]?.length;
      dots.push({ id: beat.id, n, title: done ? fill(beat.title) : "?", state: done ? "done" : "future" });
    }
    const fut = dots.find((d) => d.state === "future");
    let next = "", when = "";
    const sched = Object.entries(run.s).sort((x, y) => x[1] - y[1])[0];
    if (run.o) { const b = beatOf(arc, run.o[0]); next = fill(b?.hint ?? ""); when = "Today only"; }
    else if (sched) { const b = beatOf(arc, sched[0]); next = fill(b?.hint ?? ""); when = sched[1] <= now ? "Now" : `In about ${sched[1] - now} week${sched[1] - now === 1 ? "" : "s"}`; }
    else if (!run.done) {
      // The next beat on the main line that is not played yet.
      const b = arc.beats.find((x) => x.n && !run.f[x.id]?.length && !(x.after?.objective));
      if (b) {
        next = fill(b.hint);
        const from = beatFrom(arc, run, b);
        when = from === null ? "" : from <= now ? "When the time is right" : from - now >= LIFE_SEASON ? `In about ${Math.round((from - now) / LIFE_SEASON)} season${Math.round((from - now) / LIFE_SEASON) === 1 ? "" : "s"}` : `In about ${from - now} weeks`;
      }
    }
    if (fut && (run.o || sched || !run.done)) {
      const target = run.o?.[0] ?? sched?.[0] ?? arc.beats.find((x) => x.n && !run.f[x.id]?.length)?.id;
      const d = dots.find((x) => x.id === target);
      if (d) d.state = "now";
    }
    const standing = arc.beats.find((x) => x.repeat && x.event.entry?.kind === "standing" && (run.f[x.id]?.length || beatOpen(c, arc, run, x, null)));
    const cl = arc.clocks[0];
    const stats: string[] = [];
    if (typeof run.v.best === "number" && run.v.best > 0) stats.push(`Best ${run.v.best}`);
    if (typeof run.v.nights === "number" && run.v.nights > 0) stats.push(`${run.v.nights} night${run.v.nights === 1 ? "" : "s"} on pitch two`);
    if (standing && !run.done && (run.f[standing.id]?.length ?? 0) < (standing.repeat?.max ?? 0)) stats.push(fill(standing.hint));
    const e = run.done ? arc.ends.find((x) => x.id === run.done) : undefined;
    out.push({
      arc: id, title: fill(arc.title), owner: personInfo(c, owner)?.name ?? "", ownerId: owner, next, when, dots,
      clock: cl && run.k[cl.id] !== undefined ? { label: fill(cl.label), filled: run.k[cl.id], segments: cl.segments } : undefined,
      ended: e && !next ? { title: fill(e.title), text: fill(e.text) } : undefined, stats,
    });
  }
  return out;
}

/** "Beat 3 of 7 · Round 2" for the story strip over a screen. */
export function storyStrip(b: BeatLive): { title: string; beat: string } {
  const arc = arcById(b.arc)!;
  const beat = beatOf(arc, b.beat)!;
  const n = beat.n ?? (arc.beats.slice(0, arc.beats.indexOf(beat)).reverse().find((x) => x.n)?.n ?? 1);
  return { title: arc.title, beat: `Beat ${n} of ${mainCount(arc)}` };
}

export const SEASON_LEN_WEEKS = LIFE_SEASON;

// ── Game screens (job H, 28 Nov 2026): the real effects a tactics board, a team sheet or a contract
// sheet carries. Only existing career fields change (playAs, contract); the countdowns live in the
// life block (life.pa, life.pick), and selection.ts reads life.pick. ──

const POS_WORD: Record<string, string> = { GK: "keeper", CB: "centre back", LB: "left back", RB: "right back", CDM: "holding midfield", CM: "centre midfield", CAM: "number ten", LW: "left wing", RW: "right wing", ST: "up front" };
export const positionWord = (p: string) => POS_WORD[p] ?? p;

/** An ending's game-screen effect, on the career (pure). */
export function applyGameScreen(c: CareerState, o: ArcOutcome, changes: LifeChange[] = []): CareerState {
  if (!o.playAs && !o.pick && !o.contract) return c;
  const life = cloneLife(lifeOf(c));
  let out = c;
  if (o.playAs) {
    // Where you were before the first move is kept, so two boards in a row still put you back.
    const before = life.pa ? life.pa[0] : (c.playAs ?? "");
    life.pa = [before, Math.max(1, Math.round(o.playAs.matches))];
    out = { ...out, playAs: o.playAs.pos };
    changes.push({ kind: "later", label: `${positionWord(o.playAs.pos)}, next ${o.playAs.matches === 1 ? "match" : `${o.playAs.matches} matches`}` });
  }
  if (o.pick) {
    life.pick = [o.pick.as, Math.max(1, Math.round(o.pick.matches))];
    changes.push({ kind: "later", label: o.pick.as === "bench" ? "On the bench next match" : "Starting next match" });
  }
  if (o.contract && out.contract) {
    const k = { ...out.contract };
    if (o.contract.years !== undefined) k.seasonsRemaining = Math.max(0, Math.round(o.contract.years));
    if (o.contract.wagePct) {
      const was = k.wage;
      k.wage = Math.max(0, Math.round(was * (1 + o.contract.wagePct / 100)));
      changes.push({ kind: "money", label: "Wage", delta: k.wage - was });
    }
    if (o.contract.years !== undefined) changes.push({ kind: "later", label: `Contract: ${k.seasonsRemaining} season${k.seasonsRemaining === 1 ? "" : "s"}` });
    out = { ...out, contract: k };
  }
  return { ...out, life };
}

/** A moment with Simple mode on (simpleMode.ts): nothing plays, the stories wait, and only what a story had
 *  already changed on the pitch (the position you play, the sheet's pick) still runs out after its matches. */
export function simpleMoment(c: CareerState, moment: LifeMoment): CareerState {
  return pauseStories(moment === "after-match" ? tickGameScreens(c) : c);
}

/** After a match: one match fewer on the board's position and the sheet's pick; at none, back. */
export function tickGameScreens(c: CareerState): CareerState {
  const l = c.life;
  if (!l?.pa && !l?.pick) return c;
  const life = cloneLife(l);
  let out = c;
  if (life.pa) {
    const left = life.pa[1] - 1;
    if (left <= 0) { out = { ...out, playAs: (life.pa[0] || null) as CareerState["playAs"] }; delete life.pa; }
    else life.pa = [life.pa[0], left];
  }
  if (life.pick) {
    const left = life.pick[1] - 1;
    if (left <= 0) delete life.pick; else life.pick = [life.pick[0], left];
  }
  return { ...out, life };
}

/** Test pages only: open any beat of any story, starting the story first if it has not started. */
export function forceBeat(c: CareerState, arcId: string, beatId: string): { career: CareerState; live: BeatLive } | null {
  const arc = arcById(arcId);
  const beat = arc && beatOf(arc, beatId);
  if (!arc || !beat) return null;
  const life = cloneLife(lifeOf(c));
  if (!life.arcs) life.arcs = {};
  if (!unpackRun(life, arcId)) {
    const run = startRun(c, life, arc, arc.beats[0]);
    if (!run) return null;
    life.arcs[arcId] = run;
  }
  return openBeat({ ...c, life }, arcId, beatId);
}

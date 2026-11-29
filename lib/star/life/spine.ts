/**
 * THE SPINE PLUMBING (job W, rule 7, 28 Nov 2026; docs/plans/STORY_SPINE_MECHANICS.md part 2).
 * Engineering only: Harry writes the spine's story. No spine story is in the book.
 *
 *  - A spine story is a story with `"spine": { act, floor, milestone, deadline, finale }` (types.ts
 *    SpineDef). It always happens: it starts on its milestone, never before its floor season, and on
 *    its deadline season whatever happened (then `arc.how` is 'deadline', else 'milestone'). Act N waits
 *    for act N-1. The finale counts back from the final season (CAREER_SEASONS), never an age.
 *  - THE SPINE LANE (arcs.ts): a spine story skips the side stories' pacing (one start a moment, three
 *    weeks apart, 12 open, one big story at a time) and is tried first, so side stories never crowd it
 *    out. Its own floor: no two spine starts within SPINE_GAP_SEASONS, unless the deadline has come.
 *  - THE SPINE RECORD (`life.sp`): never trimmed, under 0.4 KB. Each act's start ("2m5": act 2, by its
 *    milestone, season 5) and each spine tag an outcome writes (`"spine": "told-the-truth"` → "told-the-truth.7").
 *    Words: `spineAct>=2` (the highest act begun), `spine('told-the-truth')`.
 *  - PINS (`life.pin`): the people in a spine story are pinned the day they are cast; the 60-person cap
 *    never forgets them and does not count them (people.ts tidy).
 *  - ANCHOR FLAVOURS: `flavour` sets story values from facts when it starts (your car, who is with
 *    you); a `companion` cast slot picks whoever is closest to you (companionOf).
 *  - Drafts (`spine.draft`) never go in the real book: the test page and the soak load them with
 *    arcBook.ts loadDraftArcs.
 */
import type { CareerState } from "../types";
import type { CastSlot, LifeArc, LifeState, SpineDef } from "./types";
import { CAREER_SEASONS } from "../retirement";
import { ROLE_ID, roleOf } from "./people";

export const SPINE_GAP_SEASONS = 2;
export const SPINE_BYTES_MAX = 400;
export const MAX_SPINE_TAGS = 16;
const TAG_RE = /^[a-z][a-z0-9-]{0,15}$/;
export const spineTagOk = (t: string) => TAG_RE.test(t);

/** The career's length for the spine (CAREER_SEASONS; an unlimited career counts as 20). */
export const spineSeasons = (): number => CAREER_SEASONS ?? 20;
/** A floor or deadline in real seasons: negative counts back from the last season (-1 = the last). */
export const seasonOf = (n: number): number => (n < 0 ? spineSeasons() + 1 + n : n);

interface SpineRec { acts: [number, "m" | "d", number][]; tags: [string, number][] }

export function spineOf(life: Pick<LifeState, "sp">): SpineRec {
  const out: SpineRec = { acts: [], tags: [] };
  for (const w of (life.sp ?? "").split(" ")) {
    let m = /^(\d+)([md])(\d+)$/.exec(w);
    if (m) { out.acts.push([Number(m[1]), m[2] as "m" | "d", Number(m[3])]); continue; }
    m = /^([a-z][a-z0-9-]*)\.(\d+)$/.exec(w);
    if (m) out.tags.push([m[1], Number(m[2])]);
  }
  return out;
}
const join = (r: SpineRec) => [...r.acts.map(([a, h, s]) => `${a}${h}${s}`), ...r.tags.map(([t, s]) => `${t}.${s}`)].join(" ");

/** The highest act begun (0 = none). */
export const spineAct = (life: Pick<LifeState, "sp">): number => Math.max(0, ...spineOf(life).acts.map((a) => a[0]));
export const spineHas = (life: Pick<LifeState, "sp">, tag: string): boolean => spineOf(life).tags.some(([t]) => t === tag);

/** An act began (mutates `life`). */
export function spineStart(life: LifeState, act: number, how: "m" | "d", season: number): void {
  const r = spineOf(life);
  if (r.acts.some((a) => a[0] === act)) return;
  r.acts.push([act, how, season]);
  life.sp = join(r);
}

/** A spine tag (mutates `life`). Kept for good; at most MAX_SPINE_TAGS (a tag written again keeps its first season). */
export function spineWrite(life: LifeState, tag: string, season: number): boolean {
  if (!spineTagOk(tag)) return false;
  const r = spineOf(life);
  if (r.tags.some(([t]) => t === tag)) return true;
  if (r.tags.length >= MAX_SPINE_TAGS) return false;
  r.tags.push([tag, season]);
  life.sp = join(r);
  return true;
}

/** Pin people so the people cap never forgets them (mutates `life`). */
export function pinPeople(life: LifeState, ids: string[]): void {
  const add = ids.filter((id) => id && !id.startsWith("oneoff:") && !(life.pin ?? []).includes(id));
  if (add.length) life.pin = [...(life.pin ?? []), ...add];
}

/**
 * May this spine story start now? `ms` says whether one of its milestones holds (the caller reads the
 * conditions). Returns how it starts ('m' milestone, 'd' deadline) or null.
 */
export function spineDue(sp: SpineDef, life: Pick<LifeState, "sp">, season: number, ms: boolean): "m" | "d" | null {
  const rec = spineOf(life);
  if (rec.acts.some((a) => a[0] === sp.act)) return null;
  if (sp.act > 1 && !rec.acts.some((a) => a[0] === sp.act - 1)) return null;
  const floor = seasonOf(sp.floor), deadline = seasonOf(sp.deadline);
  if (season < floor) return null;
  if (season >= deadline) return "d";
  const last = Math.max(-99, ...rec.acts.map((a) => a[2]));
  if (season - last < SPINE_GAP_SEASONS) return null;
  return ms ? "m" : null;
}

/** The checker's rules for a spine story's own fields (validateArcs.ts calls it). */
export function spineProblems(arc: LifeArc): string[] {
  const sp = arc.spine;
  if (!sp) return [];
  const out: string[] = [];
  if (!(Number.isInteger(sp.act) && sp.act >= 1 && sp.act <= 12)) out.push("spine.act is 1 to 12");
  const f = seasonOf(sp.floor), d = seasonOf(sp.deadline), n = spineSeasons();
  if (!(f >= 1 && f <= n && d >= f && d <= n)) out.push(`spine floor ${sp.floor} and deadline ${sp.deadline} must fall inside the ${n}-season career, floor first`);
  if (sp.finale && !(sp.floor < 0 && sp.deadline < 0)) out.push("the finale counts back from the last season (CAREER_SEASONS): floor and deadline negative, never an age");
  // The deadline flavour must play in every career: nothing but always-true facts may gate the start.
  const first = arc.beats[0];
  const gates = [...(arc.start?.when ?? []), ...(first?.requires ?? []), ...(first?.event.trigger.requires ?? [])];
  for (const g of gates) if (!/^(age|season|week)\s*(>=|<=|==|>|<)\s*\d+$/.test(g.trim())) out.push(`the deadline flavour must play in every career: the first beat may not wait on "${g}" (put it in spine.milestone)`);
  if (arc.start?.careers !== undefined || (arc.start && arc.start.chance < 1)) out.push("a spine story always happens: no start chance below 1 and no careers share");
  const common = ["after-match", "arrive:training", "home:evening", "season-end", "walkout"];
  if (first && !first.event.trigger.when.some((w) => common.includes(w))) out.push("the spine's first beat needs a moment every career has (after-match, arrive:training, home:evening, walkout or season-end)");
  if (!arc.vars || !("how" in arc.vars)) out.push("a spine story keeps `how` in its vars ('milestone' or 'deadline'), so its lines can read the flavour");
  return out;
}

// ── Anchor flavours: who is with you ──

/** The week you left your first club (Infinity while you are still there). */
function leftFirstClub(c: CareerState, life: LifeState): number {
  const home = life.home ?? c.seasonHistory?.[0]?.club ?? c.player.club;
  for (const r of c.seasonHistory ?? []) if (r.club !== home) return (r.season - 1) * 50;
  return c.player.club === home ? Infinity : (c.season - 1) * 50;
}

/** The companion: whoever of `from` is closest to you (highest bond, at least minBond), or "". */
export function companionOf(c: CareerState, life: LifeState, s: CastSlot, taken: Set<string>): string {
  const from = s.from ?? ["first-club-mate", "partner", "pal", "squad"];
  const min = s.minBond ?? 35;
  const inSquad = new Set((c.squad ?? []).map((p) => p.id));
  const left = leftFirstClub(c, life);
  let best: [string, number] | null = null;
  const consider = (id: string, rank: number) => {
    const p = life.people[id];
    if (!p || taken.has(id) || p.b < min) return;
    const score = p.b * 10 - rank;
    if (!best || score > best[1]) best = [id, score];
  };
  from.forEach((src, rank) => {
    if (src === "partner") { if (c.girlfriend) consider(ROLE_ID.partner, rank); }
    else if (src === "pal") consider(ROLE_ID.pal, rank);
    else for (const [id, p] of Object.entries(life.people)) {
      if (roleOf(id) !== "teammate") continue;
      if (src === "squad" && inSquad.has(id)) consider(id, rank);
      // A first-club mate: met while you were still at your first club.
      if (src === "first-club-mate" && p.s < left) consider(id, rank);
    }
  });
  return best ? (best as [string, number])[0] : "";
}

import type { Archetype, Frame, FootballEvent, GraphicKind, StoryMemory, Subject, Tag } from "../types";
import { pickWeighted } from "../grammar";
import { CLUB_TEMPLATES } from "./club";
import { PRESS_TEMPLATES } from "./press";
import { SOCIAL_TEMPLATES } from "./social";
import { DATA_TEMPLATES } from "./data";
import { CHANT_TEMPLATES } from "./chants";
import { CHEEKY_TEMPLATES } from "./cheeky";
import { CASINO_TEMPLATES } from "./casino";
import { RETIREMENT_TEMPLATES } from "./retirements";
import { INTERNATIONAL_TEMPLATES } from "./international";
import { TWITTER_BY_PERSONA, TWITTER_TEMPLATES } from "./twitter";
import { footballTwitterOn, coldEditsOn } from "../updateFlags";
import { COLD_BY_PERSONA_LINES } from "./coldEdits";

/**
 * A scorer's name against a chant's, ignoring accents, hyphens and case, so
 * "Joao Pedro" matches "João Pedro" and "Calvert Lewin" matches
 * "Calvert-Lewin" — the database spells names its own way.
 */
function normName(n: string): string {
  return n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[-'’.]/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
}
function sameName(a: unknown, b: string): boolean {
  return typeof a === "string" && normName(a) === normName(b);
}

/**
 * THE TEMPLATE LIBRARY
 *
 * A template is a sentence with holes in it, and it is matched on four axes:
 * the event, the archetype writing it, the frame the narration chose, and the
 * facts the event actually carries.
 *
 * The important design decision is that a template can match a TAG rather than
 * an event id. `{ archetype: "tabloid", tags: ["goal"] }` covers hat-tricks,
 * braces, screamers, late winners and every goal event added in future — so the
 * library gives full coverage without an entry per combination, and a new
 * detector is useful on the day it is written rather than after thirteen
 * accounts have had lines authored for it.
 */

export interface Template {
  id: string;
  archetype: Archetype;
  /** Exact event ids. Preferred over a tag match when both apply. */
  events?: string[];
  /** …or anything carrying one of these tags. */
  tags?: Tag[];
  /**
   * Restrict this template to events about a specific KIND of subject —
   * "you", "club", "teammate", "opponent", "league", "rival", "manager".
   *
   * A tag or event id says WHAT happened; it never said WHO it happened to.
   * `TEAMMATE_GOAL`/`TEAMMATE_HAUL` (detect/creation.ts) tag a team-mate's
   * goal `["goal"]` — the exact same tag a template written to address YOU
   * personally ("{short} you absolute beauty", tags: ["goal"]) also matches
   * on. Nothing before this field ever checked whose event it actually was,
   * so a personal-congratulation template could — and did — fire on a
   * team-mate's goal, rendering the player's own name into a sentence
   * celebrating a goal he didn't score. Reported directly, with a real
   * example: subbed on for the final 15-20 minutes, 0 goals, 0 assists, a
   * 5.4 rating — and the feed still showed "{short} you absolute beauty".
   *
   * Set this on any template that assumes/addresses its subject specifically
   * (praising "you" by name, or a club account's own goal lines that reuse
   * `base()`'s `player`/`short`/`number`, which are always the CAREER
   * player's own identity regardless of who the event is actually about).
   * Left `undefined` for templates that are genuinely subject-agnostic
   * (result/table/streak lines, generic fallbacks).
   */
  subject?: Subject["kind"];
  frames?: Frame[];
  /** Fact keys that must be present and non-empty. */
  requires?: string[];
  /**
   * Exact-value gates, for a line that is not just "a goal" but a specific
   * real chant — "One-Nil to the Arsenal" is only ever sung by Arsenal, only
   * at 1-0. `club` matches `facts.club`, `score` matches `facts.score`
   * ("us-them", the same format `base()` already writes), `player` matches
   * `facts.scorer`. Unlike `requires`, which only checks a fact exists, these
   * check it equals a specific value.
   */
  club?: string;
  score?: string;
  player?: string;
  /** Matches `facts.result` ("win"/"draw"/"loss") — a personal goal reads
   *  differently depending on whether it actually helped you win. */
  result?: "win" | "draw" | "loss";
  /**
   * Fact keys that must be ABSENT.
   *
   * The safety valve for a word like "today". `goals: 7` on a hat-trick means
   * seven this afternoon; on a scoring run it means seven across three matches,
   * and a template that appends "today" to it is a lie. Excluding `matches`
   * says "this line is about one match" without every run detector having to
   * invent a different fact name.
   */
  excludes?: string[];
  weight?: number;
  body: string;
  /** Used instead of `body` when the angle chose to lead with the running story. */
  threadBody?: string;
  graphic?: GraphicKind;
  /** Cold edits only (part "coldEdits", templates/coldEdits.ts): the kind of
   *  edit the words describe, so the video under them is that one. */
  videoStyle?: "cold" | "aura" | "rewind" | "statCard" | "montage" | "angles";
  hashtag?: boolean;
  /**
   * Football Twitter (templates/twitter.ts): only an account with this
   * persona writes it. Never set on a line in ALL, so with the switch off
   * nothing here changes which line any account picks.
   */
  persona?: string;
  /** Football Twitter: a poll with these words (slots allowed), when `graphic` is "poll". */
  poll?: { q: string; options: string[] };
}

const ALL: Template[] = [
  ...CLUB_TEMPLATES,
  ...PRESS_TEMPLATES,
  ...SOCIAL_TEMPLATES,
  ...DATA_TEMPLATES,
  ...CHANT_TEMPLATES,
  ...CHEEKY_TEMPLATES,
  ...CASINO_TEMPLATES,
  ...RETIREMENT_TEMPLATES,
  ...INTERNATIONAL_TEMPLATES,
];

const BY_ARCHETYPE = new Map<Archetype, Template[]>();
for (const t of ALL) {
  const list = BY_ARCHETYPE.get(t.archetype) ?? [];
  list.push(t);
  BY_ARCHETYPE.set(t.archetype, list);
}

/** Every line the game can write — for the Social Studio's template picker (/admin/social).
 *  With Football Twitter on, its invented accounts' lines too. */
export function allTemplates(): readonly Template[] {
  return footballTwitterOn() ? [...ALL, ...TWITTER_TEMPLATES] : ALL;
}

export function templateCount(): number {
  return ALL.length;
}

// Slots the grammar fills from a word pool, not from the event's facts.
const POOL_SLOTS = new Set(["late", "winVerb", "lossVerb", "bigWin", "bigLoss", "greatGoal", "ratingWord", "poorWord"]);
/**
 * Every fact a template's words name is on the event. Without this a missing
 * score printed as nothing: "-. Thank you for the support today!" and
 * "…a football club. -." (both seen in the game, 8 Oct 2026, on other clubs'
 * accounts reacting to a goal event that carries no score).
 */
function slotsFilled(e: FootballEvent, body: string | undefined): boolean {
  if (!body) return true;
  for (const m of Array.from(body.matchAll(/\{([^}|]+)/g))) {
    const k = m[1].trim();
    if (POOL_SLOTS.has(k)) continue;
    // `{thread.x}` reads the thread's facts (flattened in feed.ts render).
    const v = k.startsWith("thread.") ? e.thread?.facts[k.slice(7)] : e.facts[k];
    if (v === undefined || v === null || v === "") return false;
  }
  return true;
}

function has(e: FootballEvent, keys?: string[]): boolean {
  if (!keys) return true;
  return keys.every((k) => {
    const v = e.facts[k];
    return v !== undefined && v !== null && v !== "";
  });
}

/**
 * Praise needs something to praise. A cameo with one assist is tagged "goal"
 * and carries `goals: 0`, which read "Sam Carter. 0 goals. Take a bow, number
 * 9." A line about ONE match that names your goals (or assists) needs one. A
 * line about a run (it requires `matches`), or one that mocks a bad afternoon
 * (`rating`), may say none: that is the story.
 */
function somethingToPraise(e: FootballEvent, t: Template): boolean {
  const asks = t.requires ?? [];
  if (asks.includes("matches") || asks.includes("rating")) return true;
  return !(["goals", "assists"] as const).some((k) => asks.includes(k) && Number(e.facts[k]) === 0);
}

/**
 * Pick the line.
 *
 * The fallback chain is the thing that stops a missing combination being a
 * blank post: an exact event match if one exists, otherwise a template that
 * matches on a tag, otherwise the archetype's generic. Every archetype carries
 * at least one generic that requires nothing, so the chain always terminates.
 */
export function chooseTemplate(
  event: FootballEvent,
  archetype: Archetype,
  frame: Frame,
  memory: StoryMemory,
  rng: () => number,
  wantThread: boolean,
  /**
   * Lines already used in THIS cycle.
   *
   * Without it, two stat accounts reacting to the same run both wrote "Arsenal:
   * 6 matches unbeaten", both broadsheets wrote the identical fallback sentence,
   * and two supporters posted "2-2. on to the next one" one after the other. It
   * read exactly like what it was — one writer with several names.
   */
  usedThisCycle: Set<string> = new Set(),
): Template | null {
  return chooseFrom(BY_ARCHETYPE.get(archetype) ?? [], event, frame, memory, rng, wantThread, usedThisCycle);
}

/**
 * A Football Twitter account's own line (templates/twitter.ts), or null when
 * its bank has nothing for this event. Same filters and tiers as
 * chooseTemplate; frames are not asked (each bank is one voice already).
 */
export function choosePersonaTemplate(
  event: FootballEvent,
  persona: string,
  memory: StoryMemory,
  rng: () => number,
  usedThisCycle: Set<string> = new Set(),
): Template | null {
  const own = TWITTER_BY_PERSONA.get(persona) ?? [];
  // Cold edits (part "coldEdits"): the account's lines about its edits join its own. Off: as before.
  const pool = coldEditsOn() ? [...own, ...(COLD_BY_PERSONA_LINES.get(persona) ?? [])] : own;
  return chooseFrom(pool, event, undefined, memory, rng, false, usedThisCycle);
}

function chooseFrom(
  pool: readonly Template[],
  event: FootballEvent,
  frame: Frame | undefined,
  memory: StoryMemory,
  rng: () => number,
  wantThread: boolean,
  usedThisCycle: Set<string>,
): Template | null {

  const usable = pool.filter(t =>
    has(event, t.requires)
    && somethingToPraise(event, t)
    && slotsFilled(event, wantThread && t.threadBody ? t.threadBody : t.body)
    && !(t.excludes ?? []).some(k => event.facts[k] !== undefined)
    && (!t.frames || frame === undefined || t.frames.includes(frame))
    && (!wantThread || !!t.threadBody || t.id.endsWith("-generic"))
    && (t.club === undefined || event.facts.club === t.club)
    && (t.score === undefined || event.facts.score === t.score)
    && (t.player === undefined || sameName(event.facts.scorer, t.player))
    && (t.result === undefined || event.facts.result === t.result)
    && (t.subject === undefined || event.subject.kind === t.subject));

  const exact = usable.filter(t => t.events?.includes(event.id));
  const tagged = usable.filter(t => !t.events && t.tags?.some(tag => event.tags.includes(tag)));
  const generic = usable.filter(t => !t.events && !t.tags);

  for (const tier of [exact, tagged, generic]) {
    if (!tier.length) continue;
    // Nothing said twice in one cycle, ever — that is two accounts posting the
    // same sentence a minute apart, which is the single most obvious tell.
    const unused = tier.filter(t => !usedThisCycle.has(t.id));
    if (!unused.length) continue;
    // Then prefer something that has not been said in the last forty posts, but
    // never at the cost of returning nothing — a repeated line beats a hole.
    const fresh = unused.filter(t => !memory.saidRecently.includes(t.id));
    return pickWeighted(fresh.length ? fresh : unused, rng);
  }

  // Nothing at all for this archetype and frame. The caller drops the post
  // rather than inventing one, which is the right failure: a feed with one
  // fewer post is invisible; a feed with a broken sentence in it is not.
  return null;
}

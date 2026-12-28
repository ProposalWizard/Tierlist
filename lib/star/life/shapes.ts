/**
 * STORY SHAPES (job L, 28 Nov 2026). How a story opens, where its cut scenes fall, and what unlocks its
 * big moment. Harry, 28 Nov: "Some stories might happen right after a game, some might start from
 * accepting a text, some might never have a cut scene until the ending, some may start mid cut scene,
 * some might only prompt cut scenes if you get to the right point in conversations with people over x
 * amount of years. Differentiation, depth and logic need to be at the forefront of this."
 *
 * Every story in the book carries `"shape": { "kind": … }` (types.ts StoryShape). This file is pure data
 * and checks (no career code), so the checker and the report can read it cheaply. What each shape DOES in
 * play lives where the story is played:
 *   - phone:     the first beat rings (arcs.ts openBeat → stage "ring"; talk.ts ringAnswer). Let it ring:
 *                "gone" ends the story the `let-it-ring` way (a turn-down, snubs.ts); "back-worse" rings
 *                again 2-4 weeks on with them colder (bond down, the talk starts cold), twice = gone.
 *   - mid-scene: the first beat's cut scene starts part-way in (StoryPlayer → StoryCutscene startAt).
 *   - slow-burn: no cut scene anywhere but on an ending (the checker holds it).
 *   - earned:    `gate` holds the big beat back until the people memory says you earned it
 *                (`kitman.known>=3 && kitman.bond>=60`), read in arcs.ts beatOpen; after `waitSeasons`
 *                unearned, `gate.else` plays and the story closes (arcs.ts gateDeadlines).
 *   - after-match, sequel, big-day, walk-up: when and why it opens (the checker holds the trigger to it).
 * Nothing new goes in the save but ArcRun.rg (times a phone story's first call was let ring).
 */
import type { ArcBeat, ArcOutcome, LifeArc, StoryShape, StoryShapeKind } from "./types";
import { parseCond, slotNumbersIn } from "./cond";

export interface ShapeInfo {
  kind: StoryShapeKind;
  /** The shape's name in the README and the report. */
  name: string;
  /** What it means, in one line, for the story writers. */
  line: string;
  /** One example from the book. */
  example: string;
}

export const SHAPES: ShapeInfo[] = [
  { kind: "after-match", name: "Straight off the pitch", line: "Opens the moment the whistle goes, and only because of the game you just played (a defeat, a goal, a bad rating).",
    example: "The car park: you lost, and a fan is waiting by your car (arc-the-car-park)." },
  { kind: "phone", name: "Pick up or it never happens", line: "Opens with a call or a text you can let ring. Ignore it and the story never happens, or it rings again later and they are colder.",
    example: "Your brother rings about his trial; let it ring and he stops asking (arc-brothers-trial)." },
  { kind: "mid-scene", name: "Dropped in the middle", line: "Opens part-way through a cut scene that is already playing; the talk picks up mid-moment.",
    example: "Three-nil down at half time: you walk in as the tea hits the wall (arc-the-hairdryer)." },
  { kind: "slow-burn", name: "Nothing big until the end", line: "Small talks over seasons with no cut scene at all; the only cut scene is on the ending.",
    example: "A letter from your grandad's old team-mate, then years of small moments and one scene at the end (arc-grandads-teammate)." },
  { kind: "earned", name: "Years in the making", line: "The big moment and its cut scene only open once you have known a person long enough and they rate you; otherwise the story closes quietly.",
    example: "The kit man's night only comes after three seasons and a real bond (arc-hundred-balls)." },
  { kind: "sequel", name: "Because of what you did", line: "Opens only because another story ended a certain way, or the world still remembers something you did.",
    example: "The van's café, because you put his name on the van (arc-the-cafe-and-the-van)." },
  { kind: "big-day", name: "On the day", line: "Opens on a big football moment: the walk-out, the tunnel, the season's end, a trophy, a call-up.",
    example: "The mascot's hand in yours in the tunnel (arc-the-mascot)." },
  { kind: "walk-up", name: "Someone comes to find you", line: "Opens when a person walks up to you at training or turns up at your door; the story is theirs to start.",
    example: "The groundsman stops you on the way in about his dog (arc-the-groundsmans-dog)." },
];
export const SHAPE_KINDS = SHAPES.map((s) => s.kind);
export const shapeInfo = (k: StoryShapeKind): ShapeInfo | undefined => SHAPES.find((s) => s.kind === k);

/** No shape may cover more than about a third of the book (Harry's "differentiation"). */
export const SHAPE_SHARE_MAX = 0.34;

// The let-it-ring ending lives in shapeEnds.ts (no imports), so the book can add it at load without a cycle.
export { LET_IT_RING, RING_TAG, RING_BACK_WEEKS, withShapeEnds, SHAPE_END_IDS } from "./shapeEnds";
import { LET_IT_RING, RING_TAG } from "./shapeEnds";

/** Does this beat ring first (the first beat of a phone story, on a call or a text)? */
export function ringsFirst(arc: LifeArc, beat: ArcBeat): boolean {
  return arc.shape?.kind === "phone" && beat === arc.beats[0] && (beat.event.template === "phone-call" || beat.event.template === "text-thread");
}

/** The person ringing: the beat's speaker, else its first cast slot. */
export function callerSlot(arc: LifeArc, beat: ArcBeat): string {
  return beat.event.speaker ?? beat.event.cast[0]?.slot ?? arc.owner;
}

/** The outcome when you let it ring for good: the story ends, they remember, and it counts as a turn-down. */
export function goneOutcome(arc: LifeArc, beat: ArcBeat): ArcOutcome {
  const slot = callerSlot(arc, beat);
  return {
    text: beat.event.template === "text-thread" ? "You left it on read. No second text came." : "You let it ring out. They never rang again.",
    npc: [{ slot, bond: -6 }], remember: [{ slot, tag: RING_TAG, strength: 2 }], snub: slot, arc: { end: LET_IT_RING.id },
  };
}

/** The gate on a beat (earned shape), if any. */
export function gateOf(arc: LifeArc, beatId: string) {
  const g = arc.shape?.kind === "earned" ? arc.shape.gate : undefined;
  return g && g.beat === beatId ? g : undefined;
}

/** How far into the first beat's cut scene a mid-scene story drops you (null = from the start). */
export function midSceneFrom(arc: LifeArc | undefined, beatId: string): number | null {
  if (arc?.shape?.kind !== "mid-scene" || arc.beats[0]?.id !== beatId) return null;
  return arc.shape.from ?? 0.45;
}

// ── The checker (validateArcs.ts calls it for every story) ───────────────────

const MATCH_FACTS = /\b(lastLost|lastWon|lastGoals|lastRating)\b/;
const DAY_MOMENTS = ["walkout", "season-end"];
const BIG_DAYS = /\bjust\((first-call-up|call-up|trophy[a-z:-]*|promoted|relegated|birthday|star-level|new-club)\)|\binTournament\b|\b(?:derby|lastDerby|nextDerby)\b|\bopponent:[a-z0-9-]+/;

/** Everything a shape needs to be true of its story. */
export function shapeProblems(arc: LifeArc): string[] {
  const out: string[] = [];
  const bad = (p: string) => out.push(`${arc.id}/shape: ${p}`);
  const sh: StoryShape | undefined = arc.shape;
  if (!sh) { bad("the story has no shape (add \"shape\": { \"kind\": … }; the shapes are in lib/star/life/README.md)"); return out; }
  if (!SHAPE_KINDS.includes(sh.kind)) { bad(`unknown shape "${sh.kind}" (one of ${SHAPE_KINDS.join(", ")})`); return out; }
  const b0 = arc.beats[0];
  const t = b0.event.trigger;
  const opens = [...(arc.start?.when ?? []), ...(b0.requires ?? []), ...(t.requires ?? [])].join(" ; ");
  const cuts = cutsOf(arc);
  switch (sh.kind) {
    case "after-match":
      if (!t.when.includes("after-match")) bad("an after-match story's first beat must open at after-match");
      if (!MATCH_FACTS.test(opens) && !t.when.every((w) => w === "after-match")) bad("an after-match story must open only after the game (its first beat only at after-match) or read the game (lastLost, lastWon, lastGoals, lastRating)");
      break;
    case "phone":
      if (b0.event.template !== "phone-call" && b0.event.template !== "text-thread") bad("a phone story's first beat must be a phone call or a text");
      if (sh.ignored !== "gone" && sh.ignored !== "back-worse") bad("a phone story must say what letting it ring does: \"ignored\": \"gone\" or \"back-worse\"");
      if (b0.event.entry) bad("a phone story's first beat already has its own entry (an offer or invite); give it another shape");
      break;
    case "mid-scene":
      if (!b0.cutscene) bad("a mid-scene story's first beat must open on a cut scene (\"cutscene\" on the beat)");
      if (sh.from === undefined || !(sh.from > 0 && sh.from < 0.8)) bad("a mid-scene story must say how far in you are dropped: \"from\" between 0 and 0.8");
      break;
    case "slow-burn": {
      if (arc.beats.length < 3) bad("a slow burn needs at least three beats");
      if (!arc.beats.some((b) => b.after?.seasons)) bad("a slow burn needs a beat a season or more after another");
      const early = cuts.filter((x) => !x.ends);
      if (early.length) bad(`a slow burn has no cut scene before its ending (found ${early.slice(0, 3).map((x) => x.where).join(", ")})`);
      if (!cuts.some((x) => x.ends)) bad("a slow burn keeps its one cut scene for an ending: none of its endings has one");
      break;
    }
    case "earned": {
      const g = sh.gate;
      if (!g) { bad("an earned story needs a gate (the beat it holds back and what earns it)"); break; }
      const beat = arc.beats.find((b) => b.id === g.beat);
      if (!beat) { bad(`the gate holds back "${g.beat}", which is not a beat`); break; }
      if (beat === b0) bad("the gate cannot hold back the first beat");
      const slots = new Set(arc.cast.map((c) => c.slot));
      const reads = g.needs.flatMap((n) => slotNumbersIn(n));
      for (const n of g.needs) { const p = parseCond(n); if (typeof p === "string") bad(`gate: ${p}`); }
      const known = reads.find(([s, k]) => k === "known" && slots.has(s));
      const feel = reads.find(([s, k]) => (k === "bond" || k === "respect") && slots.has(s));
      if (!known) bad("the gate must read how long you have known someone in the cast (`<slot>.known>=N`)");
      if (!feel) bad("the gate must read how someone in the cast feels about you (`<slot>.bond>=N` or `<slot>.respect>=N`)");
      for (const [s] of reads) if (!slots.has(s)) bad(`the gate reads "${s}", who is not in the cast`);
      const yrs = g.needs.map((n) => /\.known\s*>=\s*(\d+)/.exec(n)?.[1]).filter(Boolean).map(Number);
      if (yrs.length && Math.max(...yrs) < 2) bad("an earned moment is years long: `known>=2` or more");
      if (!(g.waitSeasons >= 1 && g.waitSeasons <= 6)) bad("waitSeasons must be 1 to 6");
      if (!g.else?.text) bad("the gate's else needs its one line");
      if (!g.else?.arc?.end || !arc.ends.some((e) => e.id === g.else.arc!.end)) bad("the gate's else must end the story one of its own ways (\"arc\": { \"end\": … })");
      const o = g.else;
      if (o && !(o.effects || o.npc?.length || o.remember?.length || o.give || o.unlock || o.book)) bad("the gate's else must change something (a person, a memory, a bar)");
      break;
    }
    case "sequel":
      if (!/\b(ended|since|book)\(/.test(opens)) bad("a sequel must open from another story's ending (ended(...)) or the scrapbook (book(...), since(...))");
      break;
    case "big-day":
      if (!t.when.some((w) => DAY_MOMENTS.includes(w)) && !BIG_DAYS.test(opens)) bad("a big-day story must open at the walk-out or the season's end, or on a big moment (just(trophy), just(first-call-up), derby, a European tie: opponent:…)");
      break;
    case "walk-up":
      if (!t.when.some((w) => w === "arrive:training" || w === "home:evening" || w === "leave:casino")) bad("a walk-up story opens where you are: arriving at training, home in the evening, or leaving somewhere");
      if (b0.event.template !== "talk-scene") bad("a walk-up story opens face to face (a talk scene), not on the phone");
      break;
  }
  if (sh.kind !== "phone" && sh.ignored) bad("only a phone story says what letting it ring does");
  if (sh.kind !== "mid-scene" && sh.from !== undefined) bad("only a mid-scene story says how far in you are dropped");
  if (sh.kind !== "earned" && sh.gate) bad("only an earned story has a gate");
  return out;
}

/** Every outcome in a story (talk endings, card choices, promises), with where it is. */
function allOutcomesOf(arc: LifeArc): { where: string; o: ArcOutcome }[] {
  const out: { where: string; o: ArcOutcome }[] = [];
  for (const b of arc.beats) {
    for (const [eid, outs] of Object.entries(b.event.talk?.ends ?? {})) for (const o of outs) out.push({ where: `${b.id}/${eid}`, o });
    for (const ch of b.event.choices) for (const o of ch.outcomes) out.push({ where: `${b.id}/${ch.id}`, o });
  }
  for (const [id, p] of Object.entries(arc.promises)) for (const o of [p.kept, p.broken]) if (o) out.push({ where: `promise ${id}`, o });
  return out;
}

/** Every cut scene a story names: where, and whether it is on an outcome that ends the story. */
export function cutsOf(arc: LifeArc): { where: string; ends: boolean }[] {
  const out: { where: string; ends: boolean }[] = [];
  for (const b of arc.beats) {
    if (b.cutscene) out.push({ where: `${b.id} (opening)`, ends: false });
    for (const [nid, n] of Object.entries(b.event.talk?.nodes ?? {})) for (const r of n.replies ?? []) if (r.cutscene) out.push({ where: `${b.id}/${nid}/${r.id}`, ends: false });
  }
  for (const { where, o } of allOutcomesOf(arc)) if (o.cutscene) out.push({ where, ends: !!o.arc?.end });
  return out;
}

/** The book's shape counts, and the earned years-long moments (scripts/life/shape-report.mts). */
export function shapeReport(arcs: LifeArc[]) {
  const counts = new Map<string, number>(SHAPE_KINDS.map((k) => [k, 0]));
  let none = 0;
  const earned: { id: string; beat: string; needs: string; years: number }[] = [];
  for (const a of arcs) {
    if (!a.shape) { none++; continue; }
    counts.set(a.shape.kind, (counts.get(a.shape.kind) ?? 0) + 1);
    const g = a.shape.gate;
    if (g) earned.push({ id: a.id, beat: g.beat, needs: g.needs.join("  ·  "), years: Math.max(0, ...g.needs.map((n) => Number(/\.known\s*>=\s*(\d+)/.exec(n)?.[1] ?? 0))) });
  }
  return { total: arcs.length, none, counts, earned, yearsLong: earned.filter((e) => e.years >= 2).length };
}

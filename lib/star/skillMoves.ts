/**
 * YOUR SKILL MOVES: which one opens at which Technique, and which one a flick shows (25 Dec 2026).
 *
 * LOOKS AND NAMES ONLY. On a dribble run a flick knocks the ball past the man, and it beats him exactly as often
 * whoever you are and whatever is drawn (firstPersonDribble.ts applyBurst). This table only decides which move the 3D
 * match draws for that flick, and what it is called. Nothing here reaches the match's rules or a save.
 *
 * How the thumb asks for one (one thumb, no buttons):
 *   out    flick to a side                                 a quick one past him
 *   sell   go one way first, then flick back across        sell him that side, leave on the other
 *   cut    flick down the screen and across                stop, and cut it back inside him
 * You get your newest moves of that kind, in turn, so one run is not the same trick three times.
 *
 * The clips are made by tools/skillmoves (read its README); their times and touches are in the clip file itself.
 * Pure. Test: tests/star/skillMoves.mts.
 */
export type FlickKind = "out" | "sell" | "cut";

export interface SkillMove {
  /** The clip's name in public/star/anims3d/skills.glb. */
  id: string;
  /** What it is called on the screen. */
  name: string;
  /** Your Technique when it opens (every skill starts at 40). */
  technique: number;
  /** The flick that shows it on a run (null: it turns back or stands still, so a run past a man cannot use it yet). */
  flick: FlickKind | null;
  /** The match starts the clip here (s, the clip's own time): just before the part worth seeing. */
  from: number;
  /** How much faster than life the match plays it: a run is quicker than the training ground. */
  rate: number;
  /** One line for a player. */
  line: string;
}

export const SKILL_MOVES: SkillMove[] = [
  { id: "bodyfeint", name: "Body feint", technique: 40, flick: "sell", from: 0.1, rate: 1.4, line: "Drop the shoulder one way, push it the other." },
  { id: "stepover", name: "Step-over", technique: 45, flick: "sell", from: 0.03, rate: 1.55, line: "Your foot goes round the ball, then the other one takes it away." },
  { id: "chop", name: "Chop", technique: 50, flick: "cut", from: 0.05, rate: 1.2, line: "Plant, and cut it hard across him with the inside." },
  { id: "ballroll", name: "Ball roll", technique: 54, flick: "out", from: 0.07, rate: 1.45, line: "Roll it across you with the sole and go." },
  { id: "dragback", name: "Drag-back", technique: 58, flick: null, from: 0.05, rate: 1.3, line: "Stop it with the sole, pull it back, away from him." },
  { id: "fakeshot", name: "Fake shot", technique: 62, flick: "cut", from: 0.16, rate: 1.45, line: "Shape to shoot, let him dive in, cut it back." },
  { id: "croqueta", name: "La Croqueta", technique: 66, flick: "out", from: 0.03, rate: 1.3, line: "Right foot to left foot, straight past him." },
  { id: "stepburst", name: "Step-over and go", technique: 70, flick: "sell", from: 0.03, rate: 1.5, line: "One step-over, then a big push into the space." },
  { id: "cruyff", name: "Cruyff turn", technique: 74, flick: null, from: 0.1, rate: 1.25, line: "Shape to cross, drag it behind your standing leg." },
  { id: "fakeflick", name: "Fake-shot flick", technique: 78, flick: "out", from: 0.1, rate: 1.3, line: "Shape to shoot, flick it with the outside instead." },
  { id: "heelchop", name: "Heel chop", technique: 81, flick: "cut", from: 0.05, rate: 1.3, line: "Step past the ball, chop it behind you with the heel." },
  { id: "elastico", name: "Elastico", technique: 84, flick: "sell", from: 0.03, rate: 1.2, line: "Out and back in one touch. He has already gone." },
  { id: "roulette", name: "Roulette", technique: 88, flick: "out", from: 0.09, rate: 1.7, line: "Sole, spin, sole: he meets your back." },
  { id: "rainbow", name: "Rainbow flick", technique: 92, flick: null, from: 0.075, rate: 1.35, line: "Up your heel and over his head." },
  { id: "stopgo", name: "Stop and go", technique: 93, flick: null, from: 0.075, rate: 1.35, line: "Kill it dead, then away again." },
];

/**
 * What a man you have sold does, by the flick that did it (the clips are in the same file). He starts to go as he winds
 * up, all three the same for the first third of a second, so the flick can still pick which it becomes.
 *   buys     throws himself at the fake, his weight down on the wrong foot, a hand on the grass, turns and chases
 *   reaches  sees it go by and throws the far leg after it, down on a hand, turns and chases
 *   slides   goes to ground, slides through where you were, and is left sitting there
 * Each goes to his own left as made; the mirror goes to his right.
 */
export type SoldId = "buys" | "reaches" | "slides" | "bites";
export const SOLD: Record<FlickKind, SoldId> = { sell: "buys", out: "reaches", cut: "slides" };
export const isSold = (id: string): id is SoldId => id === "buys" || id === "reaches" || id === "slides" || id === "bites";
export const SOLD_PLAY = {
  /** The clip starts here (s) and runs this much faster than life. */
  from: 0.02, rate: 1.25,
  /** The flick can still change which one it is until here (s, the clip's own time): the wrong foot comes down. */
  turnBy: 0.36,
  /** He runs after you at this pace (m/s): slower than you, he has been beaten. */
  chase: 4.6,
  /** A step-over he bites on (s): how long it is asked for, and how far apart two men beside each other go. */
  biteFor: 1.3, biteGap: 0.09,
};

/** The men who have gone in for the ball on this run, by their place in its list: how each is sold, his side, when he went. */
export type GoneIn = Map<number, { n: number; id: SoldId; dir: 1 | -1; hit: number | null; bite?: number }>;
interface Man { phase: string; commitSide: 1 | -1; leanDir?: 1 | -1; bite?: { dir: 1 | -1; n: number } }
const going = (d: Man) => d.phase === "telegraph" || d.phase === "committed" || d.phase === "bitten";

/**
 * How the 3D match shows man `i` of the run now (`now` in seconds), or null: as he is. From the moment he winds up he is
 * on his way to being sold; if he reads you instead he makes his tackle.
 */
export function manGoingIn(list: GoneIn, i: number, d: Man, now: number) {
  let g = list.get(i);
  if (d.bite && !going(d) && d.phase !== "beaten" && d.phase !== "won") {
    // he has bitten on your step-over: a lunge the wrong way, once, and then he is himself again
    if (g?.bite !== d.bite.n) list.set(i, g = { n: Math.round(now * 1000) * 10 + i, id: "bites", dir: d.bite.dir, hit: now + (i % 3) * SOLD_PLAY.biteGap, bite: d.bite.n });
    const age = now - g.hit!;
    return age < 0 || age > SOLD_PLAY.biteFor ? null : { skill: { id: "bites", dir: g.dir, n: g.n } };
  }
  if (g?.id === "bites") g = undefined;                       // he goes in for it now
  if (!g) {
    if (!going(d)) return null;
    list.set(i, g = { n: Math.round(now * 1000) * 10 + i, id: "buys", dir: (d.phase === "bitten" && d.leanDir) || d.commitSide, hit: null });
  }
  if (!going(d) && d.phase !== "beaten" && d.phase !== "won") { list.delete(i); return null; } // back on his feet
  if (g.hit === null && d.phase !== "telegraph" && d.phase !== "bitten") g.hit = now;
  return d.phase === "won"
    ? { act: { kind: "block" as const, start: g.hit! } }
    : { skill: { id: g.id as string, dir: g.dir, n: g.n, free: d.phase === "beaten" } };
}

/** Your flick to `dir`: every man who is going the other way is sold the way this kind of flick sells a man. */
export function sellMen(list: GoneIn, men: readonly Man[], dir: 1 | -1, kind: FlickKind) {
  list.forEach((g, i) => { if (men[i] && going(men[i]) && g.dir === -dir) g.id = SOLD[kind]; });
}

const BY_ID = new Map(SKILL_MOVES.map((m) => [m.id, m]));
export const skillMove = (id: string): SkillMove | null => BY_ID.get(id) ?? null;

/** The moves a man with this Technique has, easiest first. */
export const skillMovesAt = (technique: number): SkillMove[] => SKILL_MOVES.filter((m) => technique >= m.technique);
/** The next one he will open (null: he has them all). */
export const nextSkillMove = (technique: number): SkillMove | null => SKILL_MOVES.find((m) => technique < m.technique) ?? null;

/** How many of your newest moves of a kind take turns. */
export const IN_TURN = 3;

/**
 * The move this flick shows: your newest of that kind first, then the ones before it, in turn. With none of that kind
 * yet, the best of what you do have (everyone has the body feint).
 */
export function moveForFlick(kind: FlickKind, technique: number, nth: number): SkillMove {
  const have = skillMovesAt(Math.max(technique, SKILL_MOVES[0].technique)).filter((m) => m.flick);
  const same = have.filter((m) => m.flick === kind);
  const list = (same.length ? same : have).slice(-IN_TURN).reverse();
  return list[((nth % list.length) + list.length) % list.length];
}

export interface ThumbPoint { x: number; y: number; t: number }

export const FLICK = {
  /** Only the last part of the thumb's path counts (ms). */
  lookBackMs: 450,
  /** "sell": it went the other way first by at least this share of the pitch's width. */
  sellMin: 0.045,
  /** "cut": down the screen by at least this much of the way it went across. */
  cutRatio: 0.55,
};

/**
 * What kind of flick the thumb just made, from its path up to the moment it fired (px of the pitch, y down the screen,
 * t in ms) and the side it fired to.
 */
export function flickKind(path: readonly ThumbPoint[], dir: 1 | -1, width: number): FlickKind {
  if (path.length < 2 || !(width > 0)) return "out";
  const end = path[path.length - 1];
  const p = path.filter((q) => end.t - q.t <= FLICK.lookBackMs);
  if (p.length < 2) return "out";
  // where it turned: the furthest it had gone the other way
  let turn = 0;
  for (let i = 1; i < p.length; i++) if ((p[i].x - p[turn].x) * dir < 0) turn = i;
  const across = Math.abs(end.x - p[turn].x), down = end.y - p[turn].y;
  if (across > 0 && down >= FLICK.cutRatio * across) return "cut";
  const other = Math.max(...p.slice(0, turn + 1).map((q) => (q.x - p[turn].x) * dir));
  return other >= FLICK.sellMin * width ? "sell" : "out";
}

// Templated commentary for the canvas match engine. Pure text tables + pickers —
// no state, no physics. Every line is chosen from a pool via the shot's own rng
// so it stays deterministic per seed like everything else in canvasEngine.ts.

import type { Outcome, ScenarioKind } from "./canvasEngine";
import {
  pickFresh, EXTRA_BUILDUP, EXTRA_STRIKE, EXTRA_RECEIVED, EXTRA_RECEIVER_SHOT,
  EXTRA_RESULT_SELF, EXTRA_RESULT_TEAMMATE,
} from "./commentaryExtra";

// Lines used lately, across matches in this session, so the same phrase
// doesn't keep coming back (27 Sep 2026). One random draw, as before.
const RECENT: string[] = [];
function pick<T>(pool: T[], rng: () => number): T {
  if (pool.length && typeof pool[0] === "string") return pickFresh(pool as unknown as string[], rng, RECENT, 120) as unknown as T;
  return pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))];
}
function withExtra(base: Record<string, string[]>, extra: Record<string, string[]>): void {
  for (const k of Object.keys(extra)) base[k] = [...(base[k] ?? []), ...extra[k]];
}

// --- The situation, narrated as it's presented (aim phase) ---
const BUILDUP: Record<ScenarioKind, string[]> = {
  one_on_one: [
    "He's through! He's through on goal!",
    "Only the keeper. Only the keeper to beat.",
    "Oh, he's in here. He is in.",
  ],
  tight_angle: [
    "There's no angle there. There's nothing on.",
    "He's gone wide. Has he gone too wide?",
    "Tight, this. Very tight.",
  ],
  long_range: [
    "Nobody's gone to him. Somebody's got to go to him.",
    "That's a long way out. He's thinking about it.",
    "He won't shoot from there. Will he?",
  ],
  volley: [
    "Here's the ball in, and he's on his own there!",
    "It's coming to him. Don't take a touch...",
    "Up it goes. He's under it...",
  ],
  header: [
    "In it comes. He's up...",
    "Good ball. That is a good ball.",
    "Can he get his head on it?",
  ],
  cutback: [
    "He's got to the line. He's got to the line!",
    "Pull it back. There's somebody there...",
    "The defenders are all going the wrong way.",
  ],
  byline_cross: [
    "Plenty of time out there. Plenty of time.",
    "He's got a yard on him. He'll cross this.",
    "Out by the corner flag. What's in the middle?",
  ],
  through_ball: [
    "There's a gap there. That's a big gap.",
    "Somebody's gone. Has he seen it?",
    "They're ever so high, that back line.",
  ],
  midfield_pass: [
    "Nobody near him. No rush.",
    "He has a look. And another look.",
    "Bit of a lull, this.",
  ],
  penalty: [
    "Penalty. He's got the ball. He's not giving it to anybody.",
    "Twelve yards. I can't watch.",
    "He's put it down. He's moved it. He's put it down again.",
  ],
  free_kick: [
    "Nice distance, this. Nice distance for him.",
    "Somebody in that wall doesn't fancy it.",
    "That's not ten yards. That's never ten yards.",
  ],
  corner: [
    "Corner. Up come the big lads.",
    "Somebody's got hold of somebody in there.",
    "What have they worked on, then?",
  ],
  buildup: [
    "Deep, this. Long way to go.",
    "He's got it. What's on?",
    "Nobody's moving for him. Somebody move.",
  ],
};

// --- The moment the ball is struck ---
const STRIKE: Record<ScenarioKind, string[]> = {
  one_on_one: ["He shoots!", "Go on...", "Here he goes..."],
  tight_angle: ["He's shot from there!", "From there?!", "He's had a go..."],
  long_range: ["He's hit it. He's hit that!", "From miles out...", "He's having a go..."],
  volley: ["First time!", "He swings at it!", "On the volley..."],
  header: ["Heads it!", "He's got there first!", "Gets his head to it..."],
  cutback: ["Pulls it back...", "Across the goal...", "Plays it in low..."],
  byline_cross: ["In it goes...", "Swings it in...", "Puts it in there..."],
  through_ball: ["Slides it through...", "Through the gap...", "Plays it in behind!"],
  midfield_pass: ["Moves it on.", "Gives it.", "Plays it square."],
  penalty: ["Up he comes...", "He hits it...", "Here we go..."],
  free_kick: ["Up and over...", "Gets it up...", "He's hit that!"],
  corner: ["In it comes...", "Swings it in...", "Into the crowd..."],
  buildup: ["Goes forward with it...", "Looks for one...", "Tries it..."],
};

// --- A teammate controls the pass you've just delivered ---
const RECEIVED = [
  "has got it...",
  "takes a touch...",
  "brings it down...",
  "is in here...",
];

// --- The teammate strikes it themselves ---
const RECEIVER_SHOT = [
  "shoots!",
  "hits it!",
  "has a go!",
  "goes himself!",
];

// --- Final outcome, flavored for whoever took the shot ---
const RESULT_SELF: Partial<Record<Outcome, string[]>> = {
  goal: ["GOAL! Oh, what a goal! What a goal!", "IT'S IN! It's in! He's scored!", "YES! He's done it! He has done it!"],
  rebound: ["It comes back to him... GOAL!", "It's loose... GOAL! He's followed it in!"],
  saved: ["Saved! Good save. Really good save.", "Oh, the keeper's got to it!", "How's he kept that out?"],
  caught: ["Straight at him.", "Easy for the keeper, that."],
  tipped: ["Fingertips! Just. Just fingertips!", "Oh, he's got a hand to that!"],
  over: ["Over. Oh, he's leaned back.", "High. Very high."],
  post: ["OFF THE POST! Off the post!", "Oh! It's hit the woodwork!"],
  wide: ["Wide. He thought that was in.", "Past the post. Oh, dear me."],
  blocked: ["Blocked! Somebody's got in the way.", "Straight into a body."],
  tackled: ["Cut out. Somebody's read that.", "And it's gone. They've nicked it."],
  out: ["That's gone out.", "Out of play."],
  short: ["Nothing on it. Nothing on that at all.", "It's stopped. It's actually stopped."],
  offside: ["Flag's up. Offside.", "Hang on... yep. There's the flag.", "Offside. He's gone early."],
  touchOn: ["Touch. And he's still got it.", "Knocks it on, and he's after it!", "Nudges it away from them. Still his!"],
};

const RESULT_TEAMMATE_TEMPLATES: Partial<Record<Outcome, string[]>> = {
  goal: ["GOAL! {role}! {role}! And look who gave it him!", "IT'S IN! {role}! What a ball that was, though!", "{role}! GOAL! That's a lovely goal, that is."],
  rebound: ["It's loose... {role}! GOAL! He's followed it in!"],
  saved: ["Saved! {role} thought he'd scored.", "{role}... no! Kept out!"],
  caught: ["Straight at the keeper from {role}."],
  tipped: ["Fingertips! That was in from {role}!"],
  over: ["{role}'s put it over. Oh, {role}."],
  post: ["OFF THE POST! {role}! Off the post!"],
  wide: ["{role}'s missed! He's missed it!"],
  blocked: ["Blocked! {role} took a second too long."],
  tackled: ["{role}... taken off him!"],
  offside: ["Flag. {role}'s gone too early.", "Offside, {role}. Good ball, too."],
  out: ["{role} puts it out of play."],
  short: ["{role}'s scuffed it. Oh, he's scuffed it."],
};

const RESULT_PASS_FAIL: Partial<Record<Outcome, string[]>> = {
  wide: ["Overhit. Nobody's getting that.", "He's overhit it. Way too much on that."],
  short: ["Under-hit. Cut out.", "Never reaches anyone, that."],
  blocked: ["Cut out. Somebody's stuck a leg in.", "Blocked. Cut out before it got going."],
  tackled: ["Intercepted. The defender's read that.", "Cut out. We all saw where that was going."],
  out: ["Overhit, and that's out of play.", "Straight out of play. Oh dear."],
  saved: ["The keeper's out, and he's got it before it can find anyone."],
  caught: ["Cut out by the keeper. Nice and early."],
  tipped: ["The keeper's got a fist on it. Cut out."],
};

const RESULT_PASS_OK: Partial<Record<Outcome, string[]>> = {
  delivered: ["Lovely ball. That's a lovely ball.", "Found him. Simple."],
};

/**
 * The same two moments, with somebody in them.
 *
 * Now that every shirt on the pitch is a real player (lib/star/lineup.ts), the
 * situation and the strike can name the man rather than describe the shape:
 * "a team-mate is arriving in the middle" was true of nobody, and "Cuts it back
 * for Chiesa!" is true of somebody. Only the kinds where a name means something
 * have an entry — a one-on-one and a shot from distance are about you and the
 * keeper, and inserting a team-mate into them would be inventing an involvement.
 *
 * Both fall back to the anonymous pools, which are still what the sandbox and
 * any career without a loaded squad get.
 */
const BUILDUP_NAMED: Partial<Record<ScenarioKind, string[]>> = {
  volley: [
    "{name} crosses it. He's on his own there!",
    "In from {name}... it's coming to him...",
    "Here's {name}'s ball in. First time, go on!",
  ],
  header: [
    "{name}'s put that in. He's up...",
    "Good ball, {name}. That's a good ball.",
    "{name} crosses... who's getting that?",
  ],
  cutback: [
    "{name}'s there. {name}'s in the middle!",
    "He's at the line. Find {name}. Find him!",
    "{name}'s lost his marker. Has he seen him?",
  ],
  byline_cross: [
    "{name}'s pulled off his man in there.",
    "{name}'s waiting for it. Just put it in.",
    "He's looking for {name}. He's always looking for {name}.",
  ],
  through_ball: [
    "{name}'s gone. {name}'s gone!",
    "There's the run from {name}. Has he seen it?",
    "{name}'s on the shoulder. Is he on? He's on.",
  ],
  midfield_pass: [
    "{name}'s come short for it.",
    "Nobody on {name}. Nobody near him.",
    "{name} wants it. He's been wanting it for ages.",
  ],
  corner: [
    "{name}'s gone up for this one.",
    "Who's got {name}? Somebody pick up {name}.",
    "{name}'s having his shirt pulled in there.",
  ],
  buildup: [
    "{name}'s free. He's totally free.",
    "{name}'s found himself a bit of room.",
    "He could give it {name}. He should give it {name}.",
  ],
};

const STRIKE_NAMED: Partial<Record<ScenarioKind, string[]>> = {
  cutback: ["Pulls it back... {name}!", "Back to {name}!", "{name}'s there for it..."],
  byline_cross: ["In towards {name}...", "Up for {name}...", "That's meant for {name}..."],
  through_ball: ["Through for {name}!", "Slides it... {name}...", "Go on, {name}. Run!"],
  midfield_pass: ["Into {name}.", "{name}.", "Gives it {name}."],
  corner: ["In towards {name}...", "{name}'s up for it...", "Looking for {name}..."],
  buildup: ["Up to {name}...", "Looks for {name}...", "{name}, if it gets there..."],
};

withExtra(BUILDUP as Record<string, string[]>, EXTRA_BUILDUP);
withExtra(STRIKE as Record<string, string[]>, EXTRA_STRIKE);
withExtra(RESULT_SELF as Record<string, string[]>, EXTRA_RESULT_SELF);
withExtra(RESULT_TEAMMATE_TEMPLATES as Record<string, string[]>, EXTRA_RESULT_TEAMMATE);
RECEIVED.push(...EXTRA_RECEIVED);
RECEIVER_SHOT.push(...EXTRA_RECEIVER_SHOT);

export function commentaryBuildup(kind: ScenarioKind, rng: () => number, name?: string): string {
  const named = name ? BUILDUP_NAMED[kind] : undefined;
  return named ? pick(named, rng).replace(/\{name\}/g, name!) : pick(BUILDUP[kind], rng);
}

export function commentaryStrike(kind: ScenarioKind, rng: () => number, name?: string): string {
  const named = name ? STRIKE_NAMED[kind] : undefined;
  return named ? pick(named, rng).replace(/\{name\}/g, name!) : pick(STRIKE[kind], rng);
}

/**
 * Sentences begin with a capital letter.
 *
 * Half of these lines open on {role}, and a role label is written lower case
 * because it is usually mid-sentence — so a name substituted in reads fine and a
 * label reads as "IT'S THERE! the attacking midfielder finishes it off". Which
 * is what it said.
 */
function startSentences(line: string): string {
  return line.replace(/(^|[.!?]\s+)([a-z])/g, (_m, lead: string, c: string) => lead + c.toUpperCase());
}

export function commentaryReceived(roleLabel: string, rng: () => number): string {
  const label = roleLabel.charAt(0).toUpperCase() + roleLabel.slice(1);
  return `${label} ${pick(RECEIVED, rng)}`;
}

export function commentaryReceiverShot(roleLabel: string, rng: () => number): string {
  const label = roleLabel.charAt(0).toUpperCase() + roleLabel.slice(1);
  return `...${label} ${pick(RECEIVER_SHOT, rng)}`;
}

// chain: this scenario has a receiver who could take a follow-up shot.
// receiverReached: the ball actually got to them (false = the pass itself failed).
// isPass: a plain pass scenario with no shot chain (e.g. midfield_pass).
export function commentaryResult(
  outcome: Outcome,
  rng: () => number,
  opts: { chain: boolean; receiverReached: boolean; roleLabel?: string; isPass?: boolean },
): string {
  if (opts.chain && !opts.receiverReached) {
    const pool = RESULT_PASS_FAIL[outcome] ?? RESULT_SELF[outcome] ?? ["And it comes to nothing."];
    return pick(pool, rng);
  }
  if (opts.chain && opts.receiverReached) {
    const template = pick(RESULT_TEAMMATE_TEMPLATES[outcome] ?? ["{role}'s chance, that. Gone."], rng);
    return startSentences(template.replace(/\{role\}/g, opts.roleLabel ?? "your team-mate"));
  }
  if (outcome === "delivered") {
    return pick(RESULT_PASS_OK.delivered!, rng);
  }
  if (opts.isPass) {
    return pick(RESULT_PASS_FAIL[outcome] ?? RESULT_SELF[outcome] ?? ["And it comes to nothing."], rng);
  }
  return pick(RESULT_SELF[outcome] ?? ["On we go."], rng);
}

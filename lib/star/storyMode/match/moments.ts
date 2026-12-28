/**
 * EVERY KICK OF THE STORY: which picture it is, who is in it, and the words round it. One row per moment of
 * book.json ("match.moment").
 *
 * THE PICTURE is one of the team's own drawn chances, as the game itself serves it (FACT-UI-003): `from` is
 * [seed, place] in `servedChances` (lib/star/fhr/servedChances.ts). Nobody is added. Men are taken off (`def`,
 * `mates` say who stays) and a very few are moved because the story says where they are (`put`: "two of you, one of
 * him"); every one was looked at in 3D. `npx tsx tests/star/storyMatches.mts --write` bakes the finished pictures
 * into pictures.json, so the same moment is always the same picture, on every phone, whatever happens to the drawings.
 *
 * THE WORDS before a kick are the book's (`what`), shown as they are. The words after it are the camera's, never a character's: what you can see, and nothing else. A character's words are the
 * script's (lib/star/storyMode/script).
 */
import type { CastId } from "./people";

type XY = [x: number, y: number];
export interface MateIn {
  /** Which man of the drawing: "run", "sec0", "sec1" … or "fol" (the poacher). */
  at: string;
  who?: CastId;
  /** Where the story needs him instead. */
  put?: XY;
  /** His run: he goes as you pull back. */
  go?: XY;
}
export interface Extra { who?: CastId; x: number; y: number; side: "us" | "them" }

export interface MomentPlan {
  from: [seed: number, at: number];
  /** The drawing in a mirror. */
  flip?: true;
  /** The opponents who stay, by their place in the drawing. */
  def: number[];
  /** ... and where the story needs one of them instead. */
  put?: Record<number, XY>;
  /** Where you stand, when the drawing has you on the wrong side of the ball (a run). */
  you?: XY;
  mates?: MateIn[];
  /** The man in your way is somebody (by his place in `def`). */
  foe?: Record<number, CastId>;
  /** Nobody in goal, or where he stands. */
  keeper?: "off" | XY;
  /** How many run to him when it goes in (3). */
  /** It gets to him and he heads it on the bar: shown (joy.ts dressBar). */
  nod?: true;
  crowd?: number;
  /** It is in before he moves: the keeper stands and watches it. For the kick that cannot miss. */
  rooted?: boolean;
  /** What he has on, when it is not his team's (Dad's coat). */
  keeperKit?: { shirt: string; shorts: string };
  /** A pass: is he the man to finish it (how good he is, 0..100), or is the pass the end of it (0)? */
  finish?: number;
  /** This picture is kinder (+) or harder (-) than its difficulty says: footFor's nudge. Measured, not guessed. */
  ease?: number;
  /** Where on the ball the good strike is, when it is not low and hard (the top corner). */
  cy?: number;
  /** A number to hit, as painted: 1 2 3 4 along the top, 5 6 7 8 along the bottom. */
  number?: number;
  /** Standing about, watching: people the match knows nothing of. */
  extras?: Extra[];
  /** How hard the nearest man comes at you once you pull back (0..1). `either`: only when you wait for your right. */
  press?: number;
  /** The words after it, one short line each. None where the script itself says what happened next. */
  good?: string;
  /** True of ANY miss: it may not say how. */
  bad?: string;
  /** ... and these when it was that (came.ts): off the frame, over and gone, over the bar only, wide (or over the bar, with no word of its own), a man in the way. */
  saved?: string; post?: string; over?: string; high?: string; wide?: string; stopped?: string;
  /** Your team-mate got there but did not score. */
  got?: string;
}

const PEN: Pick<MomentPlan, "def" | "ease"> = { def: [0, 1], ease: -0.09 };

export const MOMENTS: Record<string, MomentPlan> = {
  // ---- 1. SUNDAY, THE REC, RAIN ----
  "sunday.first": {
    from: [592, 3], def: [], keeper: [34, 1.1], keeperKit: { shirt: "#1f2a44", shorts: "#33363d" },
    good: "Past him. It doesn't count.", bad: "It doesn't count.", saved: "He's saved it. He's pleased with that.",
  },
  "sunday.pass": {
    from: [434, 1], def: [0, 1], mates: [{ at: "sec0" }], finish: 0, nod: true,
    good: "He heads it on the bar. Still 3-3.", bad: "It doesn't get there. Still 3-3.",
  },
  "sunday.winner": {
    crowd: 4,
    from: [780, 1], def: [1, 2], put: { 1: [42.4, 14.6] }, keeper: [34.4, 2.9],
    good: "In the goal. Then in the hedge.", bad: "The dog goes and gets it.", saved: "He gets a hand to it.",
  },
  // ---- 2. THE TRIAL ----
  "trial.left1": {
    from: [376, 2], def: [], keeper: "off",
    extras: [{ x: 41.5, y: 18.5, side: "them" }, { x: 43.4, y: 17.2, side: "them" }],
    good: "In.", bad: "There was nobody in goal.", wide: "Wide. There was nobody in goal.", high: "Over. There was nobody in goal.", over: "Over the goal. Over the fence.",
  },
  "trial.left2": {
    from: [376, 2], def: [], keeper: "off",
    extras: [{ x: 38.4, y: 15.6, side: "them" }, { x: 40.2, y: 14.4, side: "them" }, { who: "garrity", x: 42.2, y: 16.4, side: "them" }, { who: "ellis", x: 24.6, y: 13.4, side: "them" }, { x: 22.9, y: 15.2, side: "them" }],
    good: "In.", bad: "Everybody saw it.", wide: "Wide. Everybody saw it.", high: "Over. Everybody saw it.", over: "Over the fence. That's where the cars are.",
  },
  "trial.right1": {
    from: [376, 2], flip: true, def: [], keeper: [34.5, 1.4],
    extras: [{ x: 29.4, y: 15.8, side: "them" }, { who: "garrity", x: 27.6, y: 14.8, side: "them" }, { who: "ellis", x: 43.6, y: 13.6, side: "them" }],
    good: "Easy. That's the foot you own.", bad: "Even that one.",
  },
  "trialgame.chance": {
    from: [42, 0], def: [0, 1], mates: [{ at: "sec1", who: "garrity" }], press: 0.7,
    good: "In. The game stops.", bad: "Everybody has a look at your foot.", wide: "It's still going.", over: "It's still going up.", saved: "He gets a hand to it.",
  },
  // ---- 3. THE CAGE ----
  "cage1.wall1": {
    from: [504, 1], def: [], keeper: "off", number: 2, extras: [{ who: "marv", x: 34.4, y: 11.6, side: "them" }],
    good: "On the number.", bad: "The fence. The wrong bit.", over: "Over the fence.",
  },
  "cage1.wall2": {
    ease: -0.06, from: [504, 1], def: [], keeper: "off", number: 3, extras: [{ who: "marv", x: 34.4, y: 11.6, side: "them" }],
    good: "On the number.", bad: "Closer.", over: "Over the fence.",
  },
  "cage1.wall3": {
    from: [650, 1], def: [], keeper: "off", number: 4, extras: [{ who: "marv", x: 36.2, y: 9.8, side: "them" }],
    good: "On the number.", bad: "Closer.", over: "Over the fence.",
  },
  "cage2.yours1": {
    ease: -0.1, from: [11, 2], def: [], keeper: "off", extras: [{ who: "marv", x: 37.4, y: 9.4, side: "them" }],
    good: "One.", bad: "The fence shakes.", over: "Over the fence.",
  },
  "cage2.his1": {
    from: [504, 1], flip: true, def: [], keeper: "off", extras: [{ who: "jamie", x: 32.6, y: 11.2, side: "us" }],
    good: "It goes in. He doesn't know how.", bad: "As bad as yours was.", over: "Over the fence.",
  },
  "cage2.yours2": {
    ease: -0.13, from: [473, 3], def: [1], put: { 1: [33.4, 8.9] }, keeper: "off", press: 0.45,
    good: "Past him.", bad: "The fence again.", stopped: "He gets a foot to it.", over: "Over the fence.",
  },
  "cage2.his2": {
    from: [117, 3], flip: true, def: [2], put: { 2: [35.4, 8.6] }, keeper: "off",
    good: "In. With his right.", bad: "A bit better.", over: "Over the fence.",
  },
  // ---- 4. THE DEBUT ----
  "debut.touch": {
    from: [357, 0], flip: true, def: [0, 1, 2], put: { 2: [35.4, 23.8] }, mates: [{ at: "fol", who: "garrity" }], finish: 0,
    good: "Garrity's got it. That's all it had to be.", bad: "It doesn't get to him. The next one might.",
  },
  "debut.left": {
    from: [320, 1], flip: true, def: [0, 1, 2], mates: [{ at: "sec1" }],
    good: "In off your left.", bad: "Ooh. Then, aah.", over: "It lands in row Q.",
  },
  "debut.last": {
    from: [409, 3], def: [0, 1, 2], mates: [{ at: "sec0" }], press: 0.8,
    good: "Last minute. It's in.", bad: "Four thousand people sit back down.",
  },
  // ---- 5. THE DERBY ----
  "derby1.boo": { from: [659, 0], def: [0, 1], mates: [{ at: "run", who: "garrity" }], finish: 0, good: "Quiet. For about a second.", bad: "They enjoy that." },
  "derby1.run": { from: [45, 0], def: [0, 1, 4], put: { 0: [33.9, 21.2] }, you: [34, 26.4] },
  "derby2.penyou": { from: [7, 1], ...PEN },
  "derby2.penellis": { from: [7, 1], ...PEN },
  // ---- 6. THE REC, GOLD ----
  "rec2.ball": {
    from: [786, 1], flip: true, def: [5, 1], put: { 5: [38.6, 9.4] }, mates: [{ at: "fol", who: "marv", go: [31.3, 12.6] }], finish: 88,
    good: "He doesn't break stride.", got: "It gets there. He falls over the ball.", bad: "It doesn't get to him.", wide: "Too much on it. He goes and gets it.",
  },
  "rec2.marvleft": {
    from: [408, 0], def: [1, 4, 6], mates: [{ at: "sec1", who: "jamie" }],
    good: "In the road again.", bad: "The keeper sits down.", over: "Over the road.", saved: "The keeper looks at his hands.",
  },
  "rec2.yourleft": {
    from: [583, 0], def: [0, 1], mates: [{ at: "sec1", who: "marv", put: [26.2, 15.4] }],
    good: "In the hedge. On purpose.", bad: "He rolls his eyes.",
  },
  "rec2.two": {
    from: [243, 0], def: [1], put: { 1: [32.6, 8.1] }, mates: [{ at: "sec0", who: "marv", put: [33, 10.6] }], finish: 90,
    good: "In.", got: "He gets it. It doesn't go in.", bad: "You each thought it was the other one's.",
  },
  // ---- 7. THE SEMI-FINAL ----
  "semi.semileft": {
    from: [429, 3], def: [0, 1, 2], mates: [{ at: "sec0", who: "ellis" }],
    good: "In October this went over the fence.",
  },
  "semi2.semilast": {
    from: [110, 1], def: [0, 1, 2], mates: [{ at: "sec0", who: "garrity", put: [30.4, 20.2] }], press: 0.7,
    good: "In.", bad: "Nobody can run after it.",
  },
  "fifth.penme": { from: [11, 1], ...PEN },
  "fifth.penellis7": { from: [11, 1], ...PEN },
  "fifth.penmarv": { from: [11, 1], def: [0, 1], ease: -0.1 },
  // ---- 8. THE FINAL ----
  "final1.f1": {
    from: [597, 2], flip: true, def: [0, 1, 2], mates: [{ at: "sec0", who: "garrity" }],
    good: "Eighty thousand people, all at once.", bad: "Eighty thousand people breathe out.",
  },
  "final1.f2": {
    from: [764, 1], flip: true, def: [0, 1, 2], mates: [{ at: "sec0", who: "garrity" }],
    good: "With your left.", bad: "Off your left. Not in.", wide: "Off your left, and out.", over: "You leaned back.",
  },
  "secondmarv.m1": {
    from: [609, 1], flip: true, def: [1, 3, 5, 6], mates: [{ at: "sec0" }],
    good: "It's in before anybody moves.", bad: "He's hit that. It just didn't go in.", saved: "The keeper looks at his gloves.", over: "Row Z has a new ball.",
  },
  "lastmarv.m2": {
    from: [376, 2], flip: true, def: [0, 1, 2], keeper: [34.8, 4.6], mates: [{ at: "sec0", who: "garrity" }],
    good: "With his right.", bad: "He looks at his boot.", saved: "Fingertips.",
  },
  "secondpair.p1": {
    from: [247, 0], flip: true, def: [0, 3, 2], put: { 3: [38.4, 9.6] }, mates: [{ at: "sec0", who: "marv", go: [31, 12.6] }], finish: 0,
    good: "He's through. The keeper gets a foot to it.", bad: "It doesn't get to him.", wide: "Too much on it.",
  },
  "secondpair.p2": {
    ease: 0.2, from: [478, 2], def: [1, 2, 4], mates: [{ at: "sec0", who: "jamie" }],
    good: "It's in before anybody moves.", bad: "He's hit that. It just didn't go in.", saved: "The keeper looks at his gloves.", over: "Row Z has a new ball.",
  },
  "lastpair.p3": {
    from: [687, 1], def: [1], put: { 1: [32.4, 8.2] }, mates: [{ at: "sec0", who: "marv", put: [32.8, 10.9] }], finish: 90,
    good: "In.", got: "He gets it. It doesn't go in.", bad: "You each thought it was the other one's.",
  },
  "secondother.o1": { from: [194, 3], def: [1, 3, 0], put: { 1: [25.6, 20.6] }, you: [22.9, 25], foe: { 1: "marv" }, good: "Past him.", bad: "He's seen that one." },
  "lastother.o2": {
    from: [591, 1], def: [0, 1, 2], mates: [{ at: "sec0" }], extras: [{ who: "marv", x: 34.8, y: 50, side: "them" }],
    good: "With the foot he gave you.", bad: "Garrity puts his hands on his head.",
  },
  "secondalone.a1": {
    from: [117, 3], flip: true, def: [0, 1, 2], mates: [{ at: "sec0", who: "garrity" }],
    good: "In.", bad: "It was a good chance.",
  },
  "lastalone.a2": {
    from: [780, 1], flip: true, def: [1, 2, 0], mates: [{ at: "fol", who: "garrity", put: [40.8, 21.4] }],
    good: "With your left.", bad: "So close you can hear it.",
  },
  "firsthalf.third": { from: [371, 1], flip: true, def: [0, 1], keeper: [31.3, 1.2], rooted: true },
  "roof.g0": { from: [212, 2], def: [], keeper: "off" },
  "garages1.g1": { from: [504, 1], def: [], keeper: "off" },
  "garages1.g2": { from: [212, 2], def: [], keeper: "off" },
  "garages1.g3": { from: [376, 2], def: [], keeper: "off" },
  "tape.t1": { from: [376, 2], def: [], keeper: "off" },
  "hedge.h1": { from: [212, 2], def: [], keeper: "off" },
  "january.j1": { from: [473, 3], def: [0, 1], mates: [{ at: "sec0", who: "garrity" }], good: "In off your left.", bad: "They sing it anyway." },
  "january.j2": { from: [650, 1], flip: true, def: [0, 1], mates: [{ at: "sec1" }] },
  "january.j3": { from: [110, 1], flip: true, def: [0, 1], mates: [{ at: "sec0", who: "garrity", put: [41.6, 19.4] }], good: "In off your left.", bad: "Not this time." },
  "cage3.empty": { ease: -0.05, from: [504, 1], def: [], keeper: "off", number: 7 },
  "garages3.m7": { from: [376, 2], def: [], keeper: "off", extras: [{ who: "jamie", x: 28.6, y: 16.2, side: "us" }] },
  "garages2.g4": { from: [376, 2], def: [], keeper: "off" },
  "garages2.g5": { from: [376, 2], def: [], keeper: "off" },
  "garages2.g6": { from: [376, 2], def: [], keeper: "off" },
  "foot2.his": { cy: -0.22, from: [376, 2], def: [], keeper: "off", extras: [{ x: 41.5, y: 18.5, side: "them" }, { who: "garrity", x: 42.6, y: 16.2, side: "them" }, { who: "ellis", x: 24.6, y: 13.4, side: "them" }] },
  "april.r1": { from: [633, 3], def: [0, 1, 2], mates: [{ at: "sec1", who: "garrity" }], good: "Oh, there it is.", bad: "It's been a while." },
  "april.r2": { from: [650, 1], def: [0, 1], mates: [{ at: "sec1" }], good: "Nobody goes ooh. They just get up.", bad: "Not this time." },
  "final1.f0": { from: [532, 3], def: [0, 1, 3], mates: [{ at: "fol", who: "garrity" }], finish: 0, good: "Garrity's got it.", bad: "It doesn't get to him." },
  "secondmarv.m0": { from: [45, 0], flip: true, def: [0, 1, 4], put: { 0: [34.2, 21.2] }, you: [33.2, 26.4], good: "There was no need for that.", bad: "Not past him." },
  "hispen.his": { from: [7, 1], def: [0, 1], ease: -0.1 },
};

/** A moment the table does not know (a new one in the script before its row is written). */
export const FALLBACK: MomentPlan = { from: [429, 3], def: [0, 1, 2], good: "In.", bad: "Not this time." };
export const planFor = (matchId: string, momentId: string): MomentPlan => MOMENTS[`${matchId}.${momentId}`] ?? FALLBACK;

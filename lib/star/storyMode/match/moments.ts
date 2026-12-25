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
 * THE WORDS are the camera's, never a character's: what you can see, and nothing else. A character's words are the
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
  mates?: MateIn[];
  /** Nobody in goal, or where he stands. */
  keeper?: "off" | XY;
  /** What he has on, when it is not his team's (Dad's coat). */
  keeperKit?: { shirt: string; shorts: string };
  /** A pass: is he the man to finish it (how good he is, 0..100), or is the pass the end of it (0)? */
  finish?: number;
  /** A number to hit, 1..6 as painted: 1 2 3 along the top, 4 5 6 along the bottom. */
  number?: number;
  /** Standing about, watching: people the match knows nothing of. */
  extras?: Extra[];
  /** How hard the nearest man comes at you once you pull back (0..1). `either`: only when you wait for your right. */
  press?: number;
  /** The words. One short line each. `over`/`saved`/`wide`/`post` where the way it missed matters. */
  say: string;
  good: string;
  bad: string;
  over?: string; saved?: string;
  /** Your team-mate got there but did not score. */
  got?: string;
}

const PEN: Pick<MomentPlan, "def"> = { def: [0, 1] };

export const MOMENTS: Record<string, MomentPlan> = {
  // ---- 1. SUNDAY, THE REC, RAIN ----
  "sunday.first": {
    from: [592, 3], def: [], keeper: [34, 1.1], keeperKit: { shirt: "#1f2a44", shorts: "#33363d" },
    say: "Half-time. Dad's in goal, in his coat.", good: "Past him. It doesn't count.", bad: "It doesn't count.", saved: "He's saved it. He's pleased with that.",
  },
  "sunday.pass": {
    from: [125, 0], flip: true, def: [0, 1], put: { 0: [34.1, 33.9] }, mates: [{ at: "run" }], finish: 0,
    say: "3-3. You're marked. He isn't.", good: "He heads it against the bar. Still 3-3.", bad: "It doesn't get there. Still 3-3.",
  },
  "sunday.winner": {
    from: [780, 1], def: [1, 2], put: { 1: [42.4, 14.6] }, keeper: [34.4, 2.9],
    say: "Last minute. 3-3. Edge of the box.", good: "In the goal. Then in the hedge.", bad: "The dog goes and gets it.", saved: "He gets a hand to it. 3-3.",
  },
  // ---- 2. THE TRIAL ----
  "trial.left1": {
    from: [376, 2], def: [], keeper: "off",
    extras: [{ x: 41.5, y: 18.5, side: "them" }, { x: 43.4, y: 17.2, side: "them" }],
    say: "Nobody in goal. A still ball. Left foot.", good: "In.", bad: "Wide. There was nobody in goal.", over: "Over the goal. Over the fence.",
  },
  "trial.left2": {
    from: [376, 2], def: [], keeper: "off",
    extras: [{ x: 38.4, y: 15.6, side: "them" }, { x: 40.2, y: 14.4, side: "them" }, { who: "garrity", x: 42.2, y: 16.4, side: "them" }, { who: "ellis", x: 24.6, y: 13.4, side: "them" }, { x: 22.9, y: 15.2, side: "them" }],
    say: "Same again. Everybody's watching now.", good: "In.", bad: "Wide. Everybody saw it.", over: "Over the fence. That's where the cars are.",
  },
  "trial.right1": {
    from: [376, 2], flip: true, def: [], keeper: [34.5, 1.4],
    extras: [{ x: 29.4, y: 15.8, side: "them" }, { who: "garrity", x: 27.6, y: 14.8, side: "them" }, { who: "ellis", x: 43.6, y: 13.6, side: "them" }],
    say: "A loose ball. Your right.", good: "Easy. That's the foot you own.", bad: "Even that one.",
  },
  "trialgame.chance": {
    from: [42, 0], def: [0, 1], mates: [{ at: "sec1", who: "garrity" }], press: 0.7,
    say: "It's on your left. Hit it, or wait for your right.", good: "In. The game stops.", bad: "It's still going.", over: "It's still going up.", saved: "He gets a hand to it. It keeps going.",
  },
  // ---- 3. THE CAGE ----
  "cage1.wall1": {
    from: [504, 1], def: [], keeper: "off", number: 5, extras: [{ who: "marv", x: 34.4, y: 11.6, side: "them" }],
    say: "Hit the number. Left foot.", good: "On the number.", bad: "The fence. The wrong bit of it.", over: "Over the fence.",
  },
  "cage1.wall2": {
    from: [504, 1], def: [], keeper: "off", number: 3, extras: [{ who: "marv", x: 34.4, y: 11.6, side: "them" }],
    say: "Again. Steadier.", good: "On the number.", bad: "Closer.", over: "Over the fence.",
  },
  "cage1.wall3": {
    from: [650, 1], def: [], keeper: "off", number: 4, extras: [{ who: "marv", x: 36.2, y: 9.8, side: "them" }],
    say: "He rolls it to you this time.", good: "On the number.", bad: "Closer.", over: "Over the fence.",
  },
  "cage2.yours1": {
    from: [11, 2], def: [], keeper: "off", extras: [{ who: "marv", x: 37.4, y: 9.4, side: "them" }],
    say: "Across you. First time. Left.", good: "One.", bad: "The fence shakes.", over: "Over the fence.",
  },
  "cage2.his1": {
    from: [504, 1], flip: true, def: [], keeper: "off", extras: [{ who: "jamie", x: 32.6, y: 11.2, side: "us" }],
    say: "His turn. His right foot.", good: "It goes in. He doesn't know how.", bad: "As bad as yours was.", over: "Over the fence.",
  },
  "cage2.yours2": {
    from: [473, 3], def: [1], put: { 1: [33.4, 8.9] }, keeper: "off", press: 0.45,
    say: "Left. He's closing you down.", good: "Past him.", bad: "The fence again.", over: "Over the fence.",
  },
  "cage2.his2": {
    from: [117, 3], flip: true, def: [2], put: { 2: [35.4, 8.6] }, keeper: "off",
    say: "His right again.", good: "In off the painted post.", bad: "A bit better.", over: "Over the fence.",
  },
  // ---- 4. THE DEBUT ----
  "debut.touch": {
    from: [23, 1], def: [0, 1, 3, 4], put: { 0: [32.2, 23.6], 1: [37.9, 22.6] }, mates: [{ at: "fol", who: "garrity", put: [26.4, 22.4] }, { at: "sec1" }], finish: 0,
    say: "Your first touch. Two on you. Garrity's free.", good: "Garrity's got it. That's all it had to be.", bad: "It doesn't get to him. The next one might.",
  },
  "debut.left": {
    from: [320, 1], flip: true, def: [0, 1, 2], mates: [{ at: "sec1" }],
    say: "Ten yards out. On your left. Ooh, they go.", good: "In off your left.", bad: "Ooh. Then, aah.", over: "It lands in row Q.",
  },
  "debut.last": {
    from: [409, 3], def: [0, 1, 2], mates: [{ at: "sec0" }], press: 0.8,
    say: "Edge of the box. Left now, or wait for your right.", good: "Last minute. It's in.", bad: "Four thousand people sit back down.",
  },
  // ---- 5. THE DERBY ----
  "derby1.boo": {
    from: [48, 3], def: [0, 1, 2], mates: [{ at: "sec0", who: "ellis" }],
    say: "Every touch, they boo. It's on your left.", good: "Quiet. For about a second.", bad: "They enjoy that.",
  },
  "derby1.run": {
    from: [550, 0], def: [1, 3, 0], mates: [{ at: "sec2", who: "garrity" }],
    say: "One man to beat. Knock it past him.", good: "Past him, and in.", bad: "They sing it louder.",
  },
  "derby2.penyou": { from: [7, 1], ...PEN, say: "Your penalty. WHO ARE YA.", good: "In.", bad: "It stays out." },
  "derby2.penellis": { from: [7, 1], ...PEN, say: "He lines the badge up.", good: "Bottom of the net.", bad: "He looks at the badge." },
  // ---- 6. THE REC, GOLD ----
  "rec2.ball": {
    from: [502, 0], def: [0, 1, 3, 4], mates: [{ at: "sec0", who: "marv", go: [21.4, 11.6] }], finish: 88,
    say: "He's off down the left. Put it in behind.", good: "He doesn't break stride.", got: "It gets there. He falls over the ball.", bad: "Too much on it. He goes and gets it.",
  },
  "rec2.marvleft": {
    from: [408, 0], def: [1, 4, 6], mates: [{ at: "sec1", who: "jamie" }],
    say: "His left.", good: "The hedge moves.", bad: "The hedge moves. The keeper sits down.", over: "It goes over the hedge. It's still going up.", saved: "The keeper looks at his hands.",
  },
  "rec2.yourleft": {
    from: [583, 0], def: [0, 1], mates: [{ at: "sec1", who: "marv", put: [26.2, 15.4] }],
    say: "Your boots now. He rolls it across you.", good: "In October that went over the fence.", bad: "He rolls his eyes. Then he does it again.",
  },
  "rec2.two": {
    from: [243, 0], def: [1], put: { 1: [32.1, 9.9] }, mates: [{ at: "sec0", who: "marv" }], finish: 90,
    say: "Two of you, one of him. Shoot, or give it him.", good: "In.", got: "He gets it. The keeper gets it off him.", bad: "You each thought it was the other one's.",
  },
  // ---- 7. THE SEMI-FINAL ----
  "semi.semileft": {
    from: [429, 3], def: [0, 1, 2], mates: [{ at: "sec0", who: "ellis" }],
    say: "It comes across you. Left foot.", good: "In October this went over the fence.", bad: "Not this time.", over: "Over. Like October.",
  },
  "semi.semilast": {
    from: [110, 1], def: [0, 1, 2], mates: [{ at: "sec0", who: "garrity" }], press: 0.7,
    say: "Extra time. A loose ball. Left now, or your right.", good: "In.", bad: "Nobody can run after it.",
  },
  "fifth.penme": { from: [11, 1], ...PEN, say: "Four each. One left. Yours.", good: "In.", bad: "It doesn't go in." },
  "fifth.penellis7": { from: [11, 1], ...PEN, say: "His last kick at this ground.", good: "In.", bad: "It doesn't go in." },
  "fifth.penmarv": { from: [11, 1], ...PEN, say: "Left foot. He doesn't look at the keeper.", good: "In.", bad: "It doesn't go in." },
  // ---- 8. THE FINAL ----
  "final1.f1": {
    from: [597, 2], flip: true, def: [0, 1, 2], mates: [{ at: "sec0", who: "garrity" }],
    say: "The first shot of the final. Your right.", good: "Eighty thousand people, all at once.", bad: "Eighty thousand people breathe out.",
  },
  "final1.f2": {
    from: [764, 1], flip: true, def: [0, 1, 2], mates: [{ at: "sec0", who: "garrity" }],
    say: "The other one.", good: "With your left.", bad: "Off your left, and out.",
  },
  "secondmarv.m1": {
    from: [609, 1], flip: true, def: [1, 3, 5, 6], mates: [{ at: "sec0" }],
    say: "Second half. Your boots. His left.", good: "It's in before anybody moves.", bad: "The whole goal's still shaking.", saved: "The keeper looks at his gloves.", over: "Row Z has a new ball.",
  },
  "secondmarv.m2": {
    from: [376, 2], flip: true, def: [0, 1, 2], keeper: [34.8, 4.6], mates: [{ at: "sec0", who: "garrity" }],
    say: "Level. Last minute. It falls on his right.", good: "With his right.", bad: "The post. You can hear it from the bench.", saved: "Fingertips. Then the post.", over: "Off the top of the post.",
  },
  "secondpair.p1": {
    from: [737, 0], flip: true, def: [0, 1, 3, 4], mates: [{ at: "sec1", who: "marv", go: [21.6, 11.4] }, { at: "sec0", who: "garrity", put: [41.5, 19.5] }], finish: 88,
    say: "He's off down the left, like at the Rec.", good: "He doesn't break stride.", got: "It gets there. The keeper gets there too.", bad: "Too much on it.",
  },
  "secondpair.p2": {
    from: [478, 2], def: [1, 2, 4], mates: [{ at: "sec0", who: "jamie" }],
    say: "Coming in off the line. His left.", good: "It's in before anybody moves.", bad: "The whole goal's still shaking.", saved: "The keeper looks at his gloves.", over: "Row Z has a new ball.",
  },
  "secondpair.p3": {
    from: [687, 1], def: [1], put: { 1: [31.9, 9.8] }, mates: [{ at: "sec0", who: "marv" }], finish: 90,
    say: "Two of you, one of him. Shoot, or give it him.", good: "In.", got: "He gets it. The keeper gets it off him.", bad: "You each thought it was the other one's.",
  },
  "secondother.o1": {
    from: [603, 2], def: [0, 1, 2], mates: [{ at: "fol", who: "garrity" }],
    say: "You've seen him do this one. Across the keeper.", good: "It's in. The flag's up.", bad: "He'd have scored that.",
  },
  "lastother.o2": {
    from: [591, 1], def: [0, 1, 2], mates: [{ at: "sec0" }], extras: [{ who: "marv", x: 34.8, y: 50, side: "them" }],
    say: "The last kick of the season. On your left.", good: "With the foot he gave you.", bad: "That's the season.",
  },
  "secondalone.a1": {
    from: [117, 3], flip: true, def: [0, 1, 2], mates: [{ at: "sec0", who: "garrity" }],
    say: "Your right. A good chance.", good: "In.", bad: "It was a good chance.",
  },
  "secondalone.a2": {
    from: [780, 1], flip: true, def: [1, 2, 0], mates: [{ at: "fol", who: "garrity" }],
    say: "Level. Last minute. The foot he gave you.", good: "With your left.", bad: "So close you can hear it.",
  },
};

/** A moment the table does not know (a new one in the script before its row is written). */
export const FALLBACK: MomentPlan = { from: [429, 3], def: [0, 1, 2], say: "", good: "In.", bad: "Not this time." };
export const planFor = (matchId: string, momentId: string): MomentPlan => MOMENTS[`${matchId}.${momentId}`] ?? FALLBACK;

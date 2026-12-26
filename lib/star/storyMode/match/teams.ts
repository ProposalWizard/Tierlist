/**
 * WHO IS PLAYING, AND WHERE: one row per match of the story (book.json `matches`). Names, shirts, the ground, the
 * light, the crowd. Invented clubs only. Pure data: nothing here plays football.
 */
import type { CrowdSize, End, GroundId, PlaceSpec } from "./ground";

export interface Side {
  name: string;
  /** On the scoreboard: ten letters at most. */
  short: string;
  shirt: string;
  shorts: string;
  /** Their goalkeeper. */
  keeper: { shirt: string; shorts: string };
}

const side = (name: string, short: string, shirt: string, shorts: string, keeper: [string, string]): Side =>
  ({ name, short, shirt, shorts, keeper: { shirt: keeper[0], shorts: keeper[1] } });

/** The same colours as the shirts in the talking scenes (storyMode/cast.ts CLUB). */
export const FEATHERS = side("The Feathers", "FEATHERS", "#32405f", "#262f45", ["#8a8f5c", "#2c2f26"]);
export const RED_LION = side("The Red Lion", "RED LION", "#6d1f26", "#241a1c", ["#c2a83a", "#26262b"]);
export const KINGSMOOR = side("Kingsmoor City", "KINGSMOOR", "#f0a11f", "#17181b", ["#2f6f8f", "#1d4256"]);
export const STANMERE = side("Stanmere", "STANMERE", "#c3272f", "#f3f0e8", ["#3d8f4a", "#24572d"]);
export const TARNWICK = side("Tarnwick", "TARNWICK", "#eeece6", "#23262c", ["#7a4fb0", "#46306b"]);
export const ASHCOMBE = side("Ashcombe Town", "ASHCOMBE", "#1f7a4a", "#f0efe6", ["#c9ccd1", "#4b5563"]);
/** Training: City's dark tops, and the same with a bib over it. */
export const NO_BIBS = side("No bibs", "NO BIBS", "#3a3f49", "#17181b", ["#2f6f8f", "#1d4256"]);
export const BIBS = side("Bibs", "BIBS", "#f0a11f", "#17181b", ["#2f6f8f", "#1d4256"]);
/** The cage and the garages: whatever they had on. Jamie's grey hoodie, Marv's brown one. */
export const JAMIE = side("Jamie", "JAMIE", "#8b9097", "#2b2f37", ["#3a3f47", "#23262b"]);
export const MARV = side("Marv", "MARV", "#6b4a33", "#31343c", ["#3a3f47", "#23262b"]);

export type Board =
  /** Two teams and a score. */
  | "score"
  /** Nobody is keeping score: a mark for each go. */
  | "tries"
  /** You against Marv, a mark each time one goes in. */
  | "duel"
  /** A shoot-out. */
  | "pens";

export interface MatchSetup {
  us: Side; them: Side;
  ground: GroundId;
  tod: "day" | "golden" | "night";
  /** Grey sky: no sun, soft light. */
  grey?: true;
  rain?: true;
  /** The old hatchback is by the gate. */
  oldCar?: true;
  crowd: CrowdSize;
  board: Board;
  /** The words over the score at the end. "" = the story says what happened next: no end card. */
  end: string;
  /** Where, on the kick-off card. */
  where: string;
}

const REC = { us: FEATHERS, them: RED_LION, ground: "rec", crowd: "rec", board: "score", where: "The Rec" } as const;
const TRAINING = { us: NO_BIBS, them: NO_BIBS, ground: "training", tod: "day", grey: true, crowd: "squad", board: "tries", end: "", where: "City's training ground" } as const;
const CAGE = { us: JAMIE, them: MARV, ground: "cage", tod: "night", crowd: "none", board: "tries", end: "", where: "The cage" } as const;
const GARAGES = { us: JAMIE, them: MARV, ground: "garages", tod: "night", crowd: "none", board: "tries", end: "", where: "The garages" } as const;
const HOME = { us: KINGSMOOR, ground: "small", tod: "night", crowd: "small", board: "score", where: "Kingsmoor" } as const;
const FINAL = { us: KINGSMOOR, them: STANMERE, ground: "national", tod: "day", crowd: "big", board: "score", end: "", where: "The final" } as const;

export const MATCHES: Record<string, MatchSetup> = {
  firsthalf: { ...REC, tod: "day", grey: true, rain: true, oldCar: true, end: "" },
  sunday: { ...REC, tod: "day", grey: true, rain: true, end: "Full time" },
  roof: GARAGES,
  trial: TRAINING,
  trialgame: { ...TRAINING, us: BIBS, board: "score" },
  garages1: GARAGES,
  tape: TRAINING,
  cage1: CAGE,
  hedge: { ...TRAINING, crowd: "none" },
  cage2: { ...CAGE, board: "duel" },
  debut: { ...HOME, them: TARNWICK, end: "Full time" },
  january: { ...HOME, them: ASHCOMBE, end: "Full time" },
  derby1: { ...HOME, them: STANMERE, end: "" },
  derby2: { ...HOME, them: STANMERE, end: "" },
  cage3: CAGE,
  garages3: GARAGES,
  garages2: GARAGES,
  rec2: { ...REC, tod: "golden", oldCar: true, end: "" },
  foot2: { ...TRAINING, grey: undefined },
  april: { ...HOME, them: TARNWICK, tod: "golden", end: "Full time" },
  semi: { ...HOME, them: ASHCOMBE, end: "", where: "The semi-final" },
  semi2: { ...HOME, them: ASHCOMBE, end: "", where: "Extra time" },
  fifth: { ...HOME, them: ASHCOMBE, board: "pens", end: "", where: "Penalties" },
  final1: FINAL,
  secondmarv: FINAL,
  lastmarv: { ...FINAL, end: "Full time" },
  secondpair: FINAL,
  lastpair: { ...FINAL, end: "Full time" },
  secondother: FINAL,
  hispen: FINAL,
  lastother: { ...FINAL, end: "Full time" },
  secondalone: FINAL,
  lastalone: { ...FINAL, end: "Full time" },
};

/** A match the table does not know (a new one in the script before its row is written): City at home at night. */
export const setupFor = (matchId: string): MatchSetup => MATCHES[matchId] ?? MATCHES.debut;

/** The place as the 3D builds it. null: the game's own stadium. */
export function placeFor(matchId: string): PlaceSpec | null {
  const s = setupFor(matchId);
  if (s.ground === "small" || s.ground === "national") return null;
  return { id: s.ground, rain: !!s.rain, grey: !!s.grey, gold: s.tod === "golden", night: s.tod === "night", oldCar: !!s.oldCar, hedge: matchId === "hedge", roof: matchId === "roof", frost: matchId === "cage2" };
}

/** Nobody has said whose foot it is yet, so nothing on the screen may either. */
export const nameless = (matchId: string): boolean => matchId === "firsthalf";

/** Marv is in the other lot: red, at Stanmere. */
export const HIS_END = new Set(["secondother", "hispen", "lastother"]);
/** The numbers the script reads out (ch4 "THIRTY-NINE!", ch6 "9. M. DEVLIN.", ch7 "Get him a shirt. Nineteen.", ch8 "The other line comes in next to yours. Number nine."). The talking scenes' shirts are these too (cast.ts). */
export const NUMBER = { you: 39, marvCity: 19, marvStanmere: 9, ellis: 9, garrity: 5, recYou: 14, recMarv: 9 } as const;

/** The number on his back in this match. 0: no number that anybody reads out (the cage, the garages). */
export function numberOf(as: "you" | "marv" | "ellis" | "garrity", matchId: string, yours: number): number {
  const ground = MATCHES[matchId]?.ground;
  if (ground === "cage" || ground === "garages") return 0;
  if (as === "garrity") return NUMBER.garrity;
  if (as === "ellis") return NUMBER.ellis;
  if (as === "marv") return ground === "rec" ? NUMBER.recMarv : HIS_END.has(matchId) ? NUMBER.marvStanmere : NUMBER.marvCity;
  // (at the Rec in October the shirt is his: nine, one after the other)
  return ground !== "rec" ? NUMBER.you : matchId === "rec2" ? NUMBER.recYou : yours;
}

/** Which end this kick goes to. Kick-off towards the road; after half-time, towards the hedge. */
export function endOf(matchId: string, momentId: string): End {
  return ["sunday.pass", "sunday.winner", "rec2.yourleft", "rec2.two"].includes(`${matchId}.${momentId}`) ? "hedge" : "road";
}

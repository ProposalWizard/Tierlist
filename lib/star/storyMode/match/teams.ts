/**
 * WHO IS PLAYING, AND WHERE: one row per match of the story (book.json `matches`). Names, shirts, the ground, the
 * light, the crowd. Invented clubs only. Pure data: nothing here plays football.
 */
import type { CrowdSize, GroundId } from "./ground";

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

/** The pub team: a navy that has been through the wash a hundred times. */
export const FEATHERS = side("The Feathers", "FEATHERS", "#43557a", "#232b3d", ["#8a8f5c", "#2c2f26"]);
export const RED_LION = side("The Red Lion", "RED LION", "#8c2129", "#1b1b20", ["#c2a83a", "#26262b"]);
export const KINGSMOOR = side("Kingsmoor City", "KINGSMOOR", "#f5a818", "#16161b", ["#2f6f8f", "#1d4256"]);
export const STANMERE = side("Stanmere", "STANMERE", "#c7202e", "#f1f1ef", ["#3d8f4a", "#24572d"]);
export const DUNMERE = side("Dunmere", "DUNMERE", "#eef0f2", "#25314a", ["#7a4fb0", "#46306b"]);
export const ASHCOMBE = side("Ashcombe Town", "ASHCOMBE", "#1f8a4c", "#f1f1ef", ["#c9ccd1", "#4b5563"]);
/** Training: City's grey tops, and the same with a bib over it. */
export const NO_BIBS = side("No bibs", "NO BIBS", "#5d6470", "#22252c", ["#2f6f8f", "#1d4256"]);
export const BIBS = side("Bibs", "BIBS", "#f5a818", "#22252c", ["#2f6f8f", "#1d4256"]);
/** The cage: whatever they had on. Jamie in the pub team's shirt, Marv in a grey one. */
export const CAGE_YOU = side("Jamie", "JAMIE", "#43557a", "#232b3d", ["#3a3f47", "#23262b"]);
export const CAGE_MARV = side("Marv", "MARV", "#9aa1ab", "#2a2d33", ["#3a3f47", "#23262b"]);

export type Board =
  /** Two teams and a score. */
  | "score"
  /** Nobody is keeping score: a mark for each go. */
  | "tries"
  /** You against Marv, a goal each time one goes in. */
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
  crowd: CrowdSize;
  board: Board;
  /** The words over the score at the end. "" = the story cuts away in the middle of the match: no end card. */
  end: string;
  /** Where, on the kick-off card. */
  where: string;
}

export const MATCHES: Record<string, MatchSetup> = {
  sunday: { us: FEATHERS, them: RED_LION, ground: "rec", tod: "day", grey: true, rain: true, crowd: "rec", board: "score", end: "Full time", where: "The Rec" },
  trial: { us: NO_BIBS, them: NO_BIBS, ground: "training", tod: "day", grey: true, crowd: "squad", board: "tries", end: "", where: "City's training ground" },
  trialgame: { us: BIBS, them: NO_BIBS, ground: "training", tod: "day", grey: true, crowd: "squad", board: "score", end: "", where: "City's training ground" },
  cage1: { us: CAGE_YOU, them: CAGE_MARV, ground: "cage", tod: "night", crowd: "none", board: "tries", end: "", where: "The cage" },
  cage2: { us: CAGE_YOU, them: CAGE_MARV, ground: "cage", tod: "night", crowd: "none", board: "duel", end: "", where: "The cage" },
  debut: { us: KINGSMOOR, them: DUNMERE, ground: "small", tod: "night", crowd: "small", board: "score", end: "Full time", where: "Kingsmoor" },
  derby1: { us: KINGSMOOR, them: STANMERE, ground: "small", tod: "night", crowd: "small", board: "score", end: "", where: "Kingsmoor" },
  derby2: { us: KINGSMOOR, them: STANMERE, ground: "small", tod: "night", crowd: "small", board: "score", end: "", where: "Kingsmoor" },
  rec2: { us: FEATHERS, them: RED_LION, ground: "rec", tod: "golden", crowd: "rec", board: "score", end: "Full time", where: "The Rec" },
  semi: { us: KINGSMOOR, them: ASHCOMBE, ground: "small", tod: "night", crowd: "small", board: "score", end: "After extra time", where: "The semi-final" },
  fifth: { us: KINGSMOOR, them: ASHCOMBE, ground: "small", tod: "night", crowd: "small", board: "pens", end: "", where: "The semi-final" },
  final1: { us: KINGSMOOR, them: STANMERE, ground: "national", tod: "day", crowd: "big", board: "score", end: "Half-time", where: "The final" },
  secondmarv: { us: KINGSMOOR, them: STANMERE, ground: "national", tod: "day", crowd: "big", board: "score", end: "Full time", where: "The final" },
  secondpair: { us: KINGSMOOR, them: STANMERE, ground: "national", tod: "day", crowd: "big", board: "score", end: "Full time", where: "The final" },
  secondother: { us: KINGSMOOR, them: STANMERE, ground: "national", tod: "day", crowd: "big", board: "score", end: "", where: "The final" },
  lastother: { us: KINGSMOOR, them: STANMERE, ground: "national", tod: "day", crowd: "big", board: "score", end: "Full time", where: "The final" },
  secondalone: { us: KINGSMOOR, them: STANMERE, ground: "national", tod: "day", crowd: "big", board: "score", end: "Full time", where: "The final" },
};

/** A match the table does not know (a new one in the script before its row is written): City at home at night. */
export const setupFor = (matchId: string): MatchSetup => MATCHES[matchId] ?? MATCHES.debut;

/** The number on the back of whoever takes this kick. 0: a shirt with no number that anybody reads out (the cage). */
export function numberOf(as: "you" | "marv" | "ellis", matchId: string, yours: number): number {
  if (MATCHES[matchId]?.ground === "cage") return 0;
  if (as === "ellis") return 9;
  if (as === "marv") return matchId === "rec2" ? 12 : 19; // "12. M. DEVLIN (IF HE TURNS UP)"
  return yours;
}

/**
 * LAST MAN ON: every number of the game in one place. Metres and seconds.
 * One thumb runs, the football looks after itself, and the crowd of opponents never stops growing.
 */
/** a whole match, start to final whistle; the clock on the screen shows it as 90 minutes */
export const FULL = 480;
export const KIND = { sunday: 0, winger: 1, marker: 2, half: 3, keeper: 4, invader: 5, trunk: 6, octopus: 7, skipper: 8 } as const;
export type KindName = keyof typeof KIND;
export interface Kind {
  name: string; hp: number; speed: number; hurt: number; /** half his width */ r: number; /** how tall he is drawn, and how high a ball still hits him */ size: number;
  /** how hard he is to shove: 1 is a normal man */ heavy: number; xp: number; boss?: boolean;
}
export const KINDS: Kind[] = [
  { name: "Sunday leaguer", hp: 9, speed: 2.45, hurt: 5, r: 0.62, size: 1, heavy: 1, xp: 1 },
  { name: "Winger", hp: 8, speed: 4.5, hurt: 4, r: 0.5, size: 0.9, heavy: 0.7, xp: 1 },
  { name: "Man-marker", hp: 20, speed: 3.55, hurt: 6, r: 0.6, size: 1.02, heavy: 1.1, xp: 2 },
  { name: "Centre-half", hp: 72, speed: 1.95, hurt: 11, r: 0.95, size: 1.42, heavy: 3.4, xp: 5 },
  { name: "Keeper", hp: 28, speed: 3, hurt: 9, r: 0.65, size: 1.12, heavy: 1.3, xp: 3 },
  { name: "Pitch invader", hp: 7, speed: 6.4, hurt: 6, r: 0.55, size: 0.96, heavy: 0.8, xp: 1 },
  { name: "Tree Trunk", hp: 460, speed: 2, hurt: 8, r: 1.5, size: 2.3, heavy: 40, xp: 40, boss: true },
  { name: "Octopus", hp: 3000, speed: 2.7, hurt: 18, r: 1.5, size: 2.35, heavy: 40, xp: 60, boss: true },
  { name: "The Skipper", hp: 9500, speed: 3, hurt: 22, r: 1.65, size: 2.6, heavy: 60, xp: 80, boss: true },
];
/** when the big men come */
export const BOSSES: [number, number][] = [[128, KIND.trunk], [250, KIND.octopus], [380, KIND.skipper]];

/** Who is on the pitch from when: how many there should be, how many a second can join, and who they are. */
export interface Wave { at: number; crowd: number; rate: number; who: [KindName, number][] }
export const WAVES: Wave[] = [
  { at: 0, crowd: 16, rate: 3, who: [["sunday", 1]] },
  { at: 22, crowd: 30, rate: 4.5, who: [["sunday", 1]] },
  { at: 50, crowd: 46, rate: 6, who: [["sunday", 5], ["winger", 2]] },
  { at: 88, crowd: 66, rate: 8, who: [["sunday", 6], ["winger", 2], ["half", 0.5]] },
  { at: 125, crowd: 90, rate: 11, who: [["sunday", 5], ["marker", 2], ["winger", 1.5]] },
  { at: 165, crowd: 122, rate: 14, who: [["sunday", 5], ["marker", 3], ["half", 0.8], ["keeper", 0.7]] },
  { at: 210, crowd: 155, rate: 18, who: [["winger", 4], ["sunday", 5], ["marker", 2], ["keeper", 0.8]] },
  { at: 255, crowd: 192, rate: 23, who: [["sunday", 4], ["marker", 4], ["half", 1.2], ["keeper", 1]] },
  { at: 300, crowd: 230, rate: 28, who: [["sunday", 5], ["marker", 4], ["winger", 3], ["half", 1.2]] },
  { at: 345, crowd: 268, rate: 33, who: [["marker", 5], ["winger", 3], ["half", 1.8], ["keeper", 1.6]] },
  { at: 395, crowd: 305, rate: 38, who: [["sunday", 4], ["marker", 5], ["winger", 4], ["half", 2], ["keeper", 1.2]] },
  { at: 440, crowd: 335, rate: 46, who: [["marker", 6], ["winger", 5], ["half", 3], ["keeper", 1.6]] },
];
/** pitch invaders pour across in one go */
export const STAMPEDES = [75, 150, 200, 285, 330, 415, 455];
/** men on the pitch at once, at most */
export const MOST = 340;
/** everybody gets harder to knock over as the match goes on */
export const toughness = (t: number) => { const k = Math.min(1, Math.max(0, (t - 150) / 110)); return 1 + t / 250 + k * k * (3 - 2 * k) * 2.4 + Math.pow(t / 175, 3); }; // easy opening, a step up from two and a half minutes
export const meanness = (t: number) => (0.52 + (t / FULL) * 1.3 + Math.pow(t / FULL, 2) * 2.6) * Math.min(1, 0.5 + t / 80);

/* ---------- what you can do ---------- */
export type MoveId = "strike" | "curler" | "freekick" | "volley" | "header" | "slide" | "ups" | "onetwo";
export type PassiveId = "power" | "pace" | "stamina" | "touch" | "bag" | "quick";
export const TOP_MOVE = 5, TOP_PASSIVE = 3, SLOTS = 4;
export interface MoveNumbers { /** seconds between goes */ cd: number; dmg: number; n: number; /** men a ball goes through */ through: number; /** reach, or how wide */ r: number; /** how long, or how many bounces */ last: number }
export interface Move { name: string; great: string; says: string; greatSays: string; needs: PassiveId; col: [string, string]; at: MoveNumbers[]; best: MoveNumbers; up: string[] }
const N = (cd: number, dmg: number, n: number, through: number, r: number, last: number): MoveNumbers => ({ cd, dmg, n, through, r, last });
export const MOVES: Record<MoveId, Move> = {
  strike: { name: "Strike", great: "Thunderbolt", says: "Shoots at the nearest man", greatSays: "Flattens everyone in its way", needs: "power", col: ["#c9372c", "#f4ead2"],
    at: [N(1.0, 10, 1, 0, 0.3, 2.4), N(1.0, 11, 2, 0, 0.3, 2.4), N(0.92, 16, 2, 1, 0.3, 2.4), N(0.86, 17, 3, 1, 0.3, 2.4), N(0.78, 24, 3, 2, 0.32, 2.4)], best: N(0.62, 42, 3, 40, 0.6, 2.4), up: ["", "One more ball", "Harder, goes through a man", "One more ball", "Harder and quicker"] },
  curler: { name: "Curler", great: "Banana", says: "Bends round and comes back", greatSays: "A wall of bending balls", needs: "quick", col: ["#1f4e79", "#f2b632"],
    at: [N(2.5, 9, 1, 99, 0.45, 1.75), N(2.4, 12, 1, 99, 0.55, 1.75), N(2.3, 13, 2, 99, 0.55, 1.75), N(2.2, 18, 2, 99, 0.62, 1.75), N(2.1, 20, 3, 99, 0.66, 1.75)], best: N(1.45, 34, 5, 99, 0.85, 1.9), up: ["", "Harder", "One more ball", "Harder and wider", "One more ball"] },
  freekick: { name: "Free kick", great: "Cannon", says: "Ploughs through a line ahead", greatSays: "Clears the pitch end to end", needs: "power", col: ["#f4ead2", "#2c2a33"],
    at: [N(3.9, 25, 1, 99, 0.75, 1.5), N(3.7, 31, 1, 99, 0.85, 1.5), N(3.5, 32, 2, 99, 0.85, 1.5), N(3.3, 42, 2, 99, 0.95, 1.5), N(3.1, 46, 3, 99, 1, 1.5)], best: N(2.3, 86, 3, 99, 1.7, 1.7), up: ["", "Harder and wider", "One more ball", "Harder", "One more ball"] },
  volley: { name: "Volley", great: "Overhead", says: "Drops on a crowd with a thump", greatSays: "Thumps again on every bounce", needs: "bag", col: ["#e07a1f", "#23344e"],
    at: [N(2.3, 22, 1, 0, 2.2, 1), N(2.2, 25, 2, 0, 2.2, 1), N(2.1, 35, 2, 0, 2.55, 1), N(1.95, 39, 3, 0, 2.55, 1), N(1.8, 54, 3, 0, 2.7, 1)], best: N(1.5, 62, 5, 0, 3, 3), up: ["", "One more ball", "Bigger thump", "One more ball", "Harder"] },
  header: { name: "Header", great: "Towering header", says: "Clears everyone round you", greatSays: "Clears half the pitch, tops you up", needs: "stamina", col: ["#2f6b45", "#f4ead2"],
    at: [N(1.9, 9, 1, 0, 2.7, 0), N(1.75, 12, 1, 0, 3, 0), N(1.65, 17, 1, 0, 3.3, 0), N(1.5, 22, 1, 0, 3.6, 0), N(1.35, 30, 1, 0, 3.9, 0)], best: N(1.05, 52, 1, 0, 5.4, 0), up: ["", "Harder and wider", "Harder", "Quicker and wider", "Harder"] },
  slide: { name: "Slide tackle", great: "Lawnmower", says: "Slides through them, untouchable", greatSays: "Longer, and it ends with a bang", needs: "pace", col: ["#7a4a2b", "#cfe3a8"],
    at: [N(3.2, 24, 1, 0, 1.35, 0.42), N(2.9, 32, 1, 0, 1.45, 0.45), N(2.6, 44, 1, 0, 1.55, 0.48), N(2.3, 56, 1, 0, 1.7, 0.52), N(2.0, 76, 1, 0, 1.85, 0.56)], best: N(1.5, 130, 1, 0, 2.2, 0.72), up: ["", "Harder", "Harder and quicker", "Longer and wider", "Harder and quicker"] },
  ups: { name: "Keepie-uppies", great: "Showboat", says: "Balls circle round you", greatSays: "Two rings that never stop", needs: "touch", col: ["#7d3b6b", "#f6cf57"],
    at: [N(2.2, 11, 2, 99, 2.1, 4.2), N(2, 14, 3, 99, 2.25, 4.8), N(1.8, 20, 3, 99, 2.4, 5.4), N(1.6, 23, 4, 99, 2.5, 6), N(1.3, 32, 5, 99, 2.6, 6.8)], best: N(0, 50, 10, 99, 2.6, 99), up: ["", "One more ball", "Harder and longer", "One more ball", "One more ball"] },
  onetwo: { name: "One-two", great: "Tiki-taka", says: "Bounces from man to man", greatSays: "It hardly ever stops", needs: "bag", col: ["#1d8a8a", "#f4ead2"],
    at: [N(1.7, 13, 1, 3, 0.35, 0), N(1.6, 14, 1, 5, 0.35, 0), N(1.55, 15, 2, 5, 0.35, 0), N(1.45, 21, 2, 6, 0.35, 0), N(1.35, 24, 3, 7, 0.35, 0)], best: N(1.1, 38, 4, 18, 0.4, 0), up: ["", "Two more bounces", "One more ball", "Harder", "One more ball"] },
};
export const MOVE_IDS = Object.keys(MOVES) as MoveId[];
export interface Passive { name: string; says: string; col: [string, string] }
export const PASSIVES: Record<PassiveId, Passive> = {
  power: { name: "Strong legs", says: "Everything hits harder", col: ["#8e2a23", "#f2b632"] },
  pace: { name: "New boots", says: "You run faster", col: ["#f2b632", "#23344e"] },
  stamina: { name: "Oranges", says: "More stamina, and it comes back", col: ["#e07a1f", "#f4ead2"] },
  touch: { name: "Good touch", says: "Balls come to you from further", col: ["#cfe3a8", "#2f6b45"] },
  bag: { name: "Bag of balls", says: "One more ball for most moves", col: ["#23344e", "#f4ead2"] },
  quick: { name: "Quick feet", says: "Every move comes round sooner", col: ["#f4ead2", "#c9372c"] },
};
export const PASSIVE_IDS = Object.keys(PASSIVES) as PassiveId[];
export const topOf = (p: PassiveId) => (p === "bag" ? 2 : TOP_PASSIVE);
/** what it takes to go up from a level */
export const needFor = (level: number) => Math.round(3 + level * 3 + Math.pow(level, 2.55) * 0.14);

/* ---------- between matches ---------- */
export interface Better { id: PassiveId; name: string; says: string; cost: number[]; each: number }
export const BETTER: Better[] = [
  { id: "stamina", name: "Stamina", says: "Last longer", cost: [60, 140, 280, 500, 850], each: 0.13 },
  { id: "power", name: "Power", says: "Hit harder", cost: [70, 160, 320, 560, 950], each: 0.09 },
  { id: "pace", name: "Pace", says: "Run faster", cost: [80, 180, 340, 580, 950], each: 0.035 },
  { id: "quick", name: "Quick feet", says: "Moves come sooner", cost: [90, 200, 380, 650, 1050], each: 0.035 },
  { id: "touch", name: "Touch", says: "Pick up from further", cost: [50, 110, 220, 400, 700], each: 0.18 },
];
export type Feat = "goals" | "downs" | "bosses" | "minutes";
export interface Footballer { id: string; name: string; start: MoveId; no: number; skin: string; hair: string; /** which haircut, see components/survivors/view/figure.ts */ cut: number; good: Partial<Record<PassiveId, number>>; says: string; /** what he has to see you do first */ wants?: { feat: Feat; n: number; says: string } }
export const SQUAD: Footballer[] = [
  { id: "sonny", name: "Sonny", start: "strike", no: 9, skin: "#c98a5e", hair: "#2a1a12", cut: 0, good: {}, says: "Starts with Strike" },
  { id: "dot", name: "Dot", start: "ups", no: 7, skin: "#f0c4a0", hair: "#b4522a", cut: 1, good: { touch: 0.3 }, says: "Starts with Keepie-uppies", wants: { feat: "goals", n: 5, says: "Score goals" } },
  { id: "mack", name: "Mack", start: "slide", no: 4, skin: "#e8b48c", hair: "#d9a441", cut: 2, good: { stamina: 0.2 }, says: "Starts with Slide tackle", wants: { feat: "downs", n: 2200, says: "Knock men over" } },
  { id: "tone", name: "Big Tone", start: "header", no: 5, skin: "#8a5a3a", hair: "#17110e", cut: 3, good: { stamina: 0.25, pace: -0.05 }, says: "Starts with Header", wants: { feat: "bosses", n: 4, says: "Beat the big men" } },
  { id: "zeb", name: "Zeb", start: "curler", no: 10, skin: "#6b432b", hair: "#120d0b", cut: 4, good: { quick: 0.08 }, says: "Starts with Curler", wants: { feat: "minutes", n: 2100, says: "Time on the pitch" } },
];

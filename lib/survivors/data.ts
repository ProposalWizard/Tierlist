/**
 * Every number of the game in one place. Metres and seconds.
 * One thumb runs, the football looks after itself, and the crowd of opponents never stops growing.
 */
export { NAME } from "./name";
/** a whole match, start to final whistle; the clock on the screen shows it as 90 minutes */
export const FULL = 480;
export const KIND = { sunday: 0, winger: 1, marker: 2, half: 3, keeper: 4, invader: 5, slider: 6, thrower: 7, ref: 8, mascot: 9, captain: 10, trunk: 11, octopus: 12, skipper: 13, bear: 14 } as const;
export type KindName = keyof typeof KIND;
export interface Kind {
  name: string; hp: number; speed: number; hurt: number; /** half his width */ r: number; /** how tall he is drawn, and how high a ball still hits him */ size: number;
  /** how hard he is to shove: 1 is a normal man */ heavy: number; xp: number; boss?: boolean;
}
export const KINDS: Kind[] = [
  { name: "Sunday leaguer", hp: 9, speed: 2.5, hurt: 5, r: 0.6, size: 1, heavy: 1, xp: 1 },
  { name: "Presser", hp: 7, speed: 4.3, hurt: 4, r: 0.48, size: 0.86, heavy: 0.7, xp: 1 },
  { name: "Man-marker", hp: 20, speed: 3.5, hurt: 6, r: 0.6, size: 1.04, heavy: 1.1, xp: 2 },
  { name: "Brute", hp: 80, speed: 1.95, hurt: 11, r: 1, size: 1.55, heavy: 3.6, xp: 6 },
  { name: "Keeper", hp: 28, speed: 3, hurt: 9, r: 0.65, size: 1.14, heavy: 1.3, xp: 3 },
  { name: "Pitch invader", hp: 7, speed: 6.4, hurt: 6, r: 0.55, size: 0.96, heavy: 0.8, xp: 1 },
  { name: "Slider", hp: 17, speed: 3.3, hurt: 8, r: 0.58, size: 0.98, heavy: 1, xp: 2 },
  { name: "Long thrower", hp: 20, speed: 2.9, hurt: 4, r: 0.6, size: 1.08, heavy: 1, xp: 3 },
  { name: "Referee", hp: 30, speed: 3.6, hurt: 0, r: 0.58, size: 1.02, heavy: 1, xp: 4 },
  { name: "Mascot", hp: 150, speed: 2.2, hurt: 10, r: 1.15, size: 1.45, heavy: 5, xp: 9 },
  { name: "Captain", hp: 190, speed: 2.5, hurt: 12, r: 1.1, size: 1.7, heavy: 7, xp: 14 },
  { name: "Tree Trunk", hp: 620, speed: 2.1, hurt: 9, r: 2, size: 3.1, heavy: 40, xp: 50, boss: true },
  { name: "The Octopus", hp: 3200, speed: 2.8, hurt: 17, r: 2, size: 3.1, heavy: 40, xp: 80, boss: true },
  { name: "The Skipper", hp: 8200, speed: 3.1, hurt: 21, r: 2.1, size: 3.4, heavy: 60, xp: 110, boss: true },
  { name: "Big Bear", hp: 15000, speed: 3.2, hurt: 23, r: 2.5, size: 3.6, heavy: 80, xp: 150, boss: true },
];
/** who waits at the tunnel of each place, and when you are expected to get there */
export const BIG_MEN = [KIND.trunk, KIND.octopus, KIND.skipper, KIND.bear], BOSS_AT = [110, 235, 360, 470];

/** Who is on the pitch from when: how many there should be, how many a second can join, and who they are. */
export interface Wave { at: number; crowd: number; rate: number; who: [KindName, number][] }
export const WAVES: Wave[] = [
  { at: 0, crowd: 46, rate: 11, who: [["sunday", 1]] },
  { at: 14, crowd: 54, rate: 12, who: [["sunday", 5], ["winger", 1]] },
  { at: 32, crowd: 64, rate: 13, who: [["sunday", 5], ["winger", 2], ["slider", 0.5]] },
  { at: 60, crowd: 80, rate: 15, who: [["sunday", 5], ["winger", 2], ["slider", 0.8], ["half", 0.35], ["ref", 0.12]] },
  { at: 95, crowd: 100, rate: 17, who: [["sunday", 5], ["marker", 2], ["winger", 1.5], ["thrower", 0.5], ["half", 0.3]] },
  { at: 130, crowd: 128, rate: 20, who: [["sunday", 5], ["marker", 2], ["slider", 1.4], ["half", 0.6], ["ref", 0.15], ["mascot", 0.14]] },
  { at: 170, crowd: 158, rate: 23, who: [["winger", 4], ["sunday", 5], ["marker", 2], ["keeper", 0.8], ["thrower", 0.8]] },
  { at: 210, crowd: 188, rate: 27, who: [["sunday", 5], ["marker", 3], ["half", 0.9], ["keeper", 0.9], ["slider", 1.4], ["mascot", 0.2]] },
  { at: 255, crowd: 222, rate: 31, who: [["sunday", 4], ["marker", 4], ["winger", 3], ["thrower", 1], ["ref", 0.25], ["half", 1]] },
  { at: 300, crowd: 258, rate: 35, who: [["sunday", 5], ["marker", 4], ["winger", 3], ["half", 1.2], ["slider", 1.6], ["mascot", 0.3]] },
  { at: 345, crowd: 292, rate: 40, who: [["marker", 5], ["winger", 3], ["half", 1.6], ["keeper", 1.5], ["thrower", 1.2], ["sunday", 2]] },
  { at: 395, crowd: 330, rate: 46, who: [["sunday", 4], ["marker", 5], ["winger", 4], ["half", 1.8], ["slider", 2], ["mascot", 0.5]] },
  { at: 440, crowd: 370, rate: 56, who: [["marker", 6], ["winger", 5], ["half", 2.5], ["keeper", 1.6], ["thrower", 1], ["mascot", 0.6]] },
];
/** men on the pitch at once, at most */
export const MOST = 380;
/** everybody gets harder to knock over as the match goes on */
export const toughness = (t: number) => { const k = Math.min(1, Math.max(0, (t - 90) / 120)); return 0.95 + t / 190 + k * k * (3 - 2 * k) * 5.4 + Math.pow(t / 120, 3) * Math.pow(2, Math.max(0, t - FULL - 40) / 60); }; // easy opening, a step up from a minute and a half
/** how it is going, in a word: the longer you stay the worse it gets */
export const MOODS = ["Warm-up", "Kick-off", "Hot", "Nasty", "Brutal", "Stoppage time"];
export const moodAt = (t: number) => { const k = t / 96; return { i: Math.min(5, Math.floor(k)), k: k >= 5 ? 1 : k % 1 }; };
export const meanness = (t: number) => (0.55 + (t / FULL) * 1.7 + Math.pow(t / FULL, 2) * 3) * Math.min(1, 0.34 + t / 100) * 2.05 * (1 + Math.max(0, t - FULL) / 80); // past full time it runs away from you

/* ---------- how tough it is ---------- */
export type GroundId = "park" | "cage" | "snow" | "stadium";
export interface GroundAt { id: GroundId; name: string; /** how much harder everybody is */ hard: number; /** and how much more it pays */ pay: number; /** who there are more of */ more: KindName; wants?: { feat: "best" | "won"; n: number; says: string } }
export const GROUNDS: GroundAt[] = [
  { id: "park", name: "Sunday League", hard: 1, pay: 1, more: "sunday" },
  { id: "cage", name: "Derby Day", hard: 1.18, pay: 1.3, more: "winger", wants: { feat: "best", n: 240, says: "Last longer in the Sunday League" } },
  { id: "snow", name: "Winter Run-in", hard: 1.38, pay: 1.6, more: "slider", wants: { feat: "won", n: 1, says: "Win the final" } },
  { id: "stadium", name: "Cup Final", hard: 1.6, pay: 2, more: "marker", wants: { feat: "won", n: 3, says: "Win more finals" } },
];

/* ---------- what you can do ---------- */
export type MoveId = "strike" | "curler" | "freekick" | "volley" | "header" | "slide" | "ups" | "onetwo" | "dog" | "spray";
export type PassiveId = "power" | "pace" | "stamina" | "touch" | "bag" | "quick" | "luck" | "reach";
export const TOP_MOVE = 5, TOP_PASSIVE = 3, SLOTS = 5;
export interface MoveNumbers { /** seconds between goes */ cd: number; dmg: number; n: number; /** men a ball goes through */ through: number; /** reach, or how wide */ r: number; /** how long, or how many bounces */ last: number }
export interface Move { name: string; great: string; says: string; greatSays: string; needs: PassiveId; col: [string, string]; at: MoveNumbers[]; best: MoveNumbers; up: string[] }
const N = (cd: number, dmg: number, n: number, through: number, r: number, last: number): MoveNumbers => ({ cd, dmg, n, through, r, last });
export const MOVES: Record<MoveId, Move> = {
  strike: { name: "Strike", great: "Thunderbolt", says: "Shoots at the nearest man", greatSays: "Flattens everyone in its way", needs: "power", col: ["#d81f30", "#ffffff"],
    at: [N(1.0, 10, 1, 0, 0.3, 2.4), N(1.0, 11, 2, 0, 0.3, 2.4), N(0.92, 16, 2, 1, 0.3, 2.4), N(0.86, 17, 3, 1, 0.3, 2.4), N(0.78, 24, 3, 2, 0.32, 2.4)], best: N(0.62, 42, 3, 40, 0.6, 2.4), up: ["", "One more ball", "Harder, goes through a man", "One more ball", "Harder and quicker"] },
  curler: { name: "Curler", great: "Banana", says: "Bends round and comes back", greatSays: "A wall of bending balls", needs: "reach", col: ["#1560d4", "#ffffff"],
    at: [N(2.5, 9, 1, 99, 0.45, 1.75), N(2.4, 12, 1, 99, 0.55, 1.75), N(2.3, 13, 2, 99, 0.55, 1.75), N(2.2, 18, 2, 99, 0.62, 1.75), N(2.1, 20, 3, 99, 0.66, 1.75)], best: N(1.45, 34, 5, 99, 0.85, 1.9), up: ["", "Harder", "One more ball", "Harder and wider", "One more ball"] },
  freekick: { name: "Free kick", great: "Cannon", says: "Ploughs through a line ahead", greatSays: "Clears the pitch end to end", needs: "power", col: ["#0a76a8", "#ffffff"],
    at: [N(3.9, 25, 1, 99, 0.75, 1.5), N(3.7, 31, 1, 99, 0.85, 1.5), N(3.5, 32, 2, 99, 0.85, 1.5), N(3.3, 42, 2, 99, 0.95, 1.5), N(3.1, 46, 3, 99, 1, 1.5)], best: N(2.3, 86, 3, 99, 1.7, 1.7), up: ["", "Harder and wider", "One more ball", "Harder", "One more ball"] },
  volley: { name: "Volley", great: "Overhead", says: "Drops on a crowd with a thump", greatSays: "Thumps again on every bounce", needs: "bag", col: ["#c24c00", "#ffffff"],
    at: [N(2.3, 22, 1, 0, 2.2, 1), N(2.2, 25, 2, 0, 2.2, 1), N(2.1, 35, 2, 0, 2.55, 1), N(1.95, 39, 3, 0, 2.55, 1), N(1.8, 54, 3, 0, 2.7, 1)], best: N(1.5, 62, 5, 0, 3, 3), up: ["", "One more ball", "Bigger thump", "One more ball", "Harder"] },
  header: { name: "Header", great: "Towering header", says: "Clears everyone round you", greatSays: "Clears half the pitch, tops you up", needs: "stamina", col: ["#15803a", "#ffffff"],
    at: [N(1.9, 26, 1, 0, 3.05, 0), N(1.75, 34, 1, 0, 3.35, 0), N(1.65, 49, 1, 0, 3.65, 0), N(1.5, 63, 1, 0, 3.95, 0), N(1.35, 87, 1, 0, 4.25, 0)], best: N(1.05, 150, 1, 0, 5.75, 0), up: ["", "Harder and wider", "Harder", "Quicker and wider", "Harder"] },
  slide: { name: "Slide tackle", great: "Lawnmower", says: "Slides through them, untouchable", greatSays: "Longer, and it ends with a bang", needs: "pace", col: ["#6d35d6", "#ffffff"],
    at: [N(3.2, 56, 1, 0, 1.5, 0.42), N(2.9, 74, 1, 0, 1.6, 0.45), N(2.6, 102, 1, 0, 1.7, 0.48), N(2.3, 130, 1, 0, 1.85, 0.52), N(2.0, 176, 1, 0, 2, 0.56)], best: N(1.5, 301, 1, 0, 2.35, 0.72), up: ["", "Harder", "Harder and quicker", "Longer and wider", "Harder and quicker"] },
  ups: { name: "Keepie-uppies", great: "Showboat", says: "Balls circle round you", greatSays: "Two rings that never stop", needs: "quick", col: ["#b51e8a", "#ffffff"],
    at: [N(2.2, 33, 2, 99, 2.2, 4.2), N(2, 42, 3, 99, 2.35, 4.8), N(1.8, 60, 3, 99, 2.5, 5.4), N(1.6, 69, 4, 99, 2.6, 6), N(1.3, 96, 5, 99, 2.7, 6.8)], best: N(0, 150, 10, 99, 2.7, 99), up: ["", "One more ball", "Harder and longer", "One more ball", "One more ball"] },
  onetwo: { name: "One-two", great: "Tiki-taka", says: "Bounces from man to man", greatSays: "It hardly ever stops", needs: "touch", col: ["#007a80", "#ffffff"],
    at: [N(1.7, 13, 1, 3, 0.35, 0), N(1.6, 14, 1, 5, 0.35, 0), N(1.55, 15, 2, 5, 0.35, 0), N(1.45, 21, 2, 6, 0.35, 0), N(1.35, 24, 3, 7, 0.35, 0)], best: N(1.1, 38, 4, 18, 0.4, 0), up: ["", "Two more bounces", "One more ball", "Harder", "One more ball"] },
  dog: { name: "Dog on the pitch", great: "The whole pack", says: "A dog runs wild at them", greatSays: "Five dogs, and they never tire", needs: "luck", col: ["#a3520a", "#ffffff"],
    at: [N(0.5, 13, 1, 99, 0.95, 0), N(0.46, 18, 1, 99, 1, 0), N(0.42, 21, 2, 99, 1, 0), N(0.38, 29, 2, 99, 1.05, 0), N(0.34, 33, 3, 99, 1.1, 0)], best: N(0.24, 60, 5, 99, 1.25, 0), up: ["", "Bites harder", "One more dog", "Harder and quicker", "One more dog"] },
  spray: { name: "Sprinklers", great: "Flood", says: "Soaks a patch and slows them", greatSays: "The whole pitch is under water", needs: "stamina", col: ["#0f66c8", "#ffffff"],
    at: [N(4.6, 8, 1, 99, 2.3, 3.6), N(4.3, 10, 1, 99, 2.7, 4), N(4.1, 11, 2, 99, 2.8, 4.2), N(3.8, 15, 2, 99, 3.1, 4.5), N(3.5, 17, 3, 99, 3.2, 4.8)], best: N(2.3, 30, 4, 99, 4.3, 5.4), up: ["", "Wider and longer", "One more sprinkler", "Harder and wider", "One more sprinkler"] },
};
export const MOVE_IDS = Object.keys(MOVES) as MoveId[];
export interface Passive { name: string; says: string; col: [string, string] }
export const PASSIVES: Record<PassiveId, Passive> = {
  power: { name: "Strong legs", says: "Everything hits harder", col: ["#b3202a", "#ffffff"] },
  pace: { name: "New boots", says: "You run faster", col: ["#a35f00", "#ffffff"] },
  stamina: { name: "Oranges", says: "More stamina, and it comes back", col: ["#c24c00", "#ffffff"] },
  touch: { name: "Good touch", says: "Balls come to you from further", col: ["#2a7d10", "#ffffff"] },
  bag: { name: "Bag of balls", says: "One more ball for most moves", col: ["#2446c8", "#ffffff"] },
  quick: { name: "Quick feet", says: "Every move comes round sooner", col: ["#c81e4e", "#ffffff"] },
  luck: { name: "Lucky clover", says: "More double hits, more drops", col: ["#117a35", "#ffffff"] },
  reach: { name: "Big boots", says: "Everything reaches wider", col: ["#5a3fe0", "#ffffff"] },
};
/** when there is nothing left to learn: a little more of one thing, for ever */
export type MoreId = "power" | "quick" | "stamina";
export const MORE: Record<MoreId, { name: string; says: string; each: number }> = { power: { name: "Extra shooting", says: "Everything a bit harder", each: 0.06 }, quick: { name: "Extra sprints", says: "Everything a bit sooner", each: 0.025 }, stamina: { name: "Extra laps", says: "A bit more stamina", each: 0.07 } };
/** how many times a match you can ask for other cards */
export const AGAIN = 3;
export const PASSIVE_IDS = Object.keys(PASSIVES) as PassiveId[];
export const topOf = (p: PassiveId) => (p === "bag" ? 2 : TOP_PASSIVE);
/** what it takes to go up from a level */
export const needFor = (level: number) => Math.round(3 + level * 2.6 + Math.pow(level, 2.5) * 0.115);

/* ---------- between matches ---------- */
export interface Better { id: PassiveId; name: string; says: string; cost: number[]; each: number }
export const BETTER: Better[] = [
  { id: "power", name: "Power", says: "Hit harder", cost: [70, 160, 320, 560, 950], each: 0.09 },
  { id: "stamina", name: "Stamina", says: "Last longer", cost: [60, 140, 280, 500, 850], each: 0.13 },
  { id: "pace", name: "Pace", says: "Run faster", cost: [80, 180, 340, 580, 950], each: 0.035 },
  { id: "quick", name: "Quick feet", says: "Kick more often", cost: [90, 200, 380, 650, 1050], each: 0.035 },
  { id: "touch", name: "Touch", says: "Pick up from further", cost: [50, 110, 220, 400, 700], each: 0.18 },
  { id: "luck", name: "Luck", says: "More double hits", cost: [60, 150, 300, 520, 900], each: 0.03 },
];
export type Feat = "goals" | "downs" | "bosses" | "minutes" | "tunnels" | "pens" | "caught" | "quick" | "finals";
/** shirt, second colour, shorts, socks; pattern as in components/survivors/view/men.ts */
export interface OwnKit { c: [string, string, string, string]; pat: number }
export interface Footballer { id: string; name: string; start: MoveId; no: number; skin: string; hair: string; /** which haircut, see components/survivors/view/figure.ts */ cut: number; kit: OwnKit; /** how big he stands */ tall: number; good: Partial<Record<PassiveId, number>>; /** what he is good at, in three words or so */ says: string; /** what he has to see you do first */ wants?: { feat: Feat; n: number; says: string } }
export const SQUAD: Footballer[] = [
  { id: "sonny", name: "Sonny", start: "strike", no: 9, skin: "#c98a5e", hair: "#2a1a12", cut: 0, kit: { c: ["#f6efdc", "#c9372c", "#f6efdc", "#c9372c"], pat: 5 }, tall: 1.08, good: {}, says: "Good at everything" },
  { id: "dot", name: "Dot", start: "ups", no: 7, skin: "#f0c4a0", hair: "#b4522a", cut: 1, kit: { c: ["#f2b632", "#5b2b82", "#5b2b82", "#f2b632"], pat: 4 }, tall: 1, good: { touch: 0.3 }, says: "Picks up from far away", wants: { feat: "goals", n: 5, says: "Score goals" } },
  { id: "mack", name: "Mack", start: "slide", no: 4, skin: "#e8b48c", hair: "#d9a441", cut: 2, kit: { c: ["#2f7d4a", "#f6efdc", "#f6efdc", "#2f7d4a"], pat: 1 }, tall: 1.1, good: { stamina: 0.2 }, says: "Tough, and slides first", wants: { feat: "tunnels", n: 1, says: "Get through a tunnel" } },
  { id: "tone", name: "Big Tone", start: "header", no: 5, skin: "#8a5a3a", hair: "#17110e", cut: 3, kit: { c: ["#2b6fc2", "#101a33", "#101a33", "#f6efdc"], pat: 2 }, tall: 1.24, good: { stamina: 0.25, pace: -0.05 }, says: "Huge, a bit slow", wants: { feat: "bosses", n: 4, says: "Beat the big men" } },
  { id: "zeb", name: "Zeb", start: "curler", no: 10, skin: "#6b432b", hair: "#120d0b", cut: 4, kit: { c: ["#7fd6e8", "#f6efdc", "#173a5c", "#7fd6e8"], pat: 3 }, tall: 1.06, good: { quick: 0.08 }, says: "Kicks more often", wants: { feat: "pens", n: 3, says: "Score from the penalty spot" } },
  { id: "pip", name: "Pip", start: "dog", no: 11, skin: "#dda279", hair: "#3b2416", cut: 5, kit: { c: ["#ee6f9b", "#f6efdc", "#33234a", "#ee6f9b"], pat: 2 }, tall: 0.98, good: { luck: 0.08, pace: 0.05 }, says: "Lucky, and brings a dog", wants: { feat: "caught", n: 3, says: "Catch whoever runs off with your prize" } },
  { id: "wes", name: "Wes", start: "spray", no: 6, skin: "#f2cfb0", hair: "#8b8680", cut: 6, kit: { c: ["#e2662a", "#23344e", "#23344e", "#e2662a"], pat: 0 }, tall: 1.1, good: { power: 0.1 }, says: "The groundsman hits hard", wants: { feat: "quick", n: 1, says: "Reach the third place quickly" } },
  { id: "ola", name: "Ola", start: "freekick", no: 8, skin: "#4e301f", hair: "#1a1210", cut: 7, kit: { c: ["#1d1a24", "#e6b64c", "#1d1a24", "#e6b64c"], pat: 4 }, tall: 1.12, good: { power: 0.14, quick: 0.04 }, says: "Hits harder than anyone", wants: { feat: "finals", n: 1, says: "Win the final" } },
];

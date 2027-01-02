/** School: six tiny positions, one for each man. Each is won in two or three taps, with the one thing he does. tests/footballchess/rules.mts plays them all. */
import { GOAL, move, type Kind } from "./rules";
export interface Lesson { k: Kind; /** the position, as in puzzle.ts */ p: string; /** his moves, in order; after a tackle you go again here */ go: number[]; /** what to do at each tap: first the man, then each square */ say: string[]; /** what is shouted at the end */ win: string; /** what you have learnt */ done: string }
export const LESSONS: Lesson[] = [
  { k: 6, p: "K03F43s53k5843", go: [move(43, GOAL + 4)], say: ["Tap your Striker", "Shoot!"], win: "GOAL", done: "The Striker goes any way, as far as he likes." },
  { k: 4, p: "K03S10T15P22F46s52k59w42t3322", go: [move(22, 46), move(46, GOAL + 4)], say: ["Tap your Playmaker", "Pass to the Striker", "You go again. Shoot!"], win: "GOAL", done: "The Playmaker goes diagonally." },
  { k: 3, p: "K03W11t30f46s52k5946", go: [move(11, 46), move(46, GOAL + 4)], say: ["Tap your Winger", "Land on him. Take the ball!", "Now shoot!"], win: "GOAL", done: "The Winger goes straight." },
  { k: 5, p: "K03T52w58k59s6052", go: [move(52, GOAL + 4)], say: ["Tap your Trickster", "Over their heads!"], win: "GOAL", done: "The Trickster jumps: two and one." },
  { k: 2, p: "K03S17f30k59s5330", go: [move(17, 16)], say: ["They are about to shoot. Tap your Stopper", "One step. Block it!"], win: "BLOCKED", done: "The Stopper takes one step, any way." },
  { k: 1, p: "K03w09s53k5909", go: [move(3, 9), move(9, GOAL + 2)], say: ["Tap your Keeper", "Jump on the ball!", "Their goal is open. All the way!"], win: "GOAL", done: "The Keeper steps too, and kicks any distance." },
];

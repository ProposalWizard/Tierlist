/**
 * THE LADDER: made-up clubs to visit, each a ground built from the same buildings as yours. One star opens the next.
 * They get harder by where things stand, not only by bigger numbers: `trick` says what each ground teaches (never shown).
 */
import { LAND, OPEN, type BuildingId } from "./data";

export interface Stand { id: number; type: BuildingId; x: number; y: number; level: number }
/** A ground as an attack sees it: a made-up one here, your own when they come to you. */
export interface Ground { buildings: Stand[]; open: number; cash: number; talent: number }
export interface Foe { name: string; kit: [string, string]; trick: string; ground: Ground }
const foe = (name: string, kit: [string, string], trick: string, stadium: number, cash: number, talent: number, list: [BuildingId, number, number, number][]): Foe =>
  ({ name, kit, trick, ground: { cash, talent, open: OPEN[stadium - 1], buildings: list.map(([type, x, y, level], i) => ({ id: i + 1, type, x, y, level })) } });

export const FOES: Foe[] = [
  foe("The Dog and Whistle", ["#2f6fd0", "#ffffff"], "Nobody is guarding anything. Send them all.", 1, 320, 200, [
    ["stadium", 13, 12, 1], ["turnstiles", 27, 17, 1], ["pies", 17, 27, 1], ["hut", 29, 28, 1], ["changing", 22, 28, 1]]),
  foe("Mudlark Athletic", ["#f08a1d", "#1b1b1b"], "Two cannons behind the front gate. Come in at the back.", 1, 520, 420, [
    ["stadium", 14, 12, 1], ["cannon", 22, 26, 1], ["cannon", 28, 21, 1], ["turnstiles", 29, 27, 1], ["pies", 24, 29, 1], ["scout", 11, 14, 1], ["vault", 11, 19, 1], ["changing", 12, 26, 1], ["hut", 30, 12, 1]]),
  foe("Gasworks Town", ["#8e2fbf", "#ffd23f"], "Two cannons watch each other, and a sprinkler slows you in the middle. Split them.", 2, 1500, 1300, [
    ["stadium", 14, 13, 2], ["cannon", 27, 21, 3], ["cannon", 20, 27, 3], ["sprinkler", 26, 26, 2], ["shop", 30, 28, 2], ["turnstiles", 23, 29, 2], ["turnstiles", 30, 23, 2], ["pies", 30, 15, 2], ["scout", 9, 19, 2], ["vault", 9, 14, 2], ["training", 13, 29, 1], ["hut", 10, 26, 1], ["statue", 28, 11, 1]]),
];
export const openOf = (g: Ground) => { const from = (LAND - g.open) / 2; return { x0: from, y0: from, x1: from + g.open, y1: from + g.open }; };

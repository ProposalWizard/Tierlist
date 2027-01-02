/**
 * WHAT STANDS ABOUT IN A PLACE, and what turns up: kit bags you pay for, the kit man's table, the penalty spot, a dodgy deal, the tunnel out,
 * and every so often something that happens by itself. Only the copy that decides moves any of it on; the others are told (net.ts).
 */
import type { Rng } from "../star/play3d/rng";
import { PLACES, type PlaceId } from "./places";
import { POOL, type Rare } from "./kit";

/** everything you can walk up to and use */
export const STAND = ["bag", "trunk", "table", "spot", "deal", "wind", "physio"] as const;
export type StandKind = (typeof STAND)[number];
export interface Stand { kind: StandKind; x: number; y: number; cost: number; /** what is on the table; a bag keeps it to itself */ item: number; /** things on the same table */ set: number; used: boolean; /** seconds since it was used, for the picture */ since: number; /** 0 to 1: how long you have stood at it */ k: number; /** how often (the penalty spot) */ n: number }
/** how near you stand to use it, and how long */
export const REACH = 2.1, HOLD = 0.55;
export type Door = "shut" | "live" | "open";
/** the way out: stand at it and the big man comes; stay in the ring till it is full */
export interface Mouth { x: number; y: number; /** the middle of the ring */ cx: number; cy: number; to: PlaceId | null; door: Door; k: number; full: number; since: number }
export const RING = 11, FILL = 26;
/** what runs about with something you want */
export const RUNNER = ["fan", "dog"] as const;
export interface Runner { on: boolean; kind: (typeof RUNNER)[number]; x: number; y: number; vx: number; vy: number; face: number; ph: number; left: number; item: number; turn: number }
export interface Smoke { on: boolean; x: number; y: number; r: number; t: number; last: number; col: number }
export const EVENTS = ["fan", "dog", "ref", "wet", "smoke", "captain"] as const;
export type EventKind = (typeof EVENTS)[number];
/** the first one comes soon; then one every so often, a little quicker as the match goes on */
export const nextEvent = (R: Rng, t: number) => Math.max(20, 34 - t * 0.02) + R() * 12;
/** what a small bag costs in the n-th place, `late` seconds into the match. Set when you walk in and not touched again */
export const priceAt = (t: number) => Math.round((25 + t * 0.36 + Math.pow(t / 100, 3.6) * 5.2) / 5) * 5;
export const rollRare = (R: Rng, kind: "bag" | "trunk" | "boss" | "spot"): Rare => { const r = R(), [w, p] = kind === "bag" ? [0.015, 0.2] : kind === "trunk" ? [0.17, 1] : kind === "boss" ? [0.14, 1] : [0.05, 0.5]; return r < w ? "world" : r < p ? "pro" : "sunday"; };
export const rollItem = (R: Rng, rare: Rare) => POOL[rare][(R() * POOL[rare].length) | 0];
/** Sets a place out: the same spots, something different on them every time. */
export function setOut(at: PlaceId, R: Rng, t: number, dear: number): Stand[] {
  const spots = [...PLACES[at].spots], out: Stand[] = [], base = priceAt(t) * dear, take = () => spots.splice((R() * spots.length) | 0, 1)[0], put = (kind: StandKind, cost: number, item = -1, set = 0, dx = 0, q = take()) => { if (q) out.push({ kind, x: q[0] + dx, y: q[1], cost: Math.round(cost), item, set, used: false, since: 9, k: 0, n: 0 }); return q; };
  const last = at === "stadium"; for (let i = 0; i < (last ? 3 : 5); i++) put("bag", base); put("trunk", base * 2.5); if (!last) { const q = take(); if (q) for (let i = -1; i < 2; i++) put("table", base * (i ? 1 : 2.3), rollItem(R, i ? "sunday" : "pro"), 1, i * 2.5, q); put("spot", base * 0.6); put("wind", 0); if (R() < 0.6) put("deal", 0, rollItem(R, "dodgy")); if (R() < 0.5) put("physio", 0); } else put("deal", 0, rollItem(R, "dodgy")); return out;
}

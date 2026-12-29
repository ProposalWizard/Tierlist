/**
 * lib/mb/openers.ts — how a place begins (Mikey, 29 Dec 2026: every place must open its own way; 44 of the 64 had the same
 * row of pots in one of three spots). The first picture is made of a shape of land and a way of hanging the pots, and no two
 * places use the same pair: tests/mb/round11.mts checks it. Everything here can be walked past by somebody who has never played.
 */
import type { Make } from "./make";
export type Shape = "pillar" | "dip" | "tunnel" | "knoll" | "twin" | "slide" | "cliff" | "planks" | "spring" | "posts" | "crates" | "nook" | "shelf" | "steps" | "stones" | "bank";
export type Hang = "row" | "slant" | "single" | "double" | "wide" | "heap" | "split" | "chime";
interface Spot { /** the middle of a flat place */ x: number; y: number }
/** The land. Eight flat tiles to stand on, then something, then at least five flat tiles at `h` for the place to go on from. */
const LAND: Record<Shape, (m: Make, h: number) => Spot> = {
  pillar: (m, h) => { m.land(9, h); const a = m.land(3, h + 3); m.row(a, h + 3, "ddd"); m.land(11, h); return { x: 16, y: h }; },
  dip: (m, h) => { m.land(9, h); const a = m.land(9, Math.max(1, h - 2)); m.row(a + 1, Math.max(1, h - 2), "d d d d").row(a + 3, h, "==="); m.land(7, h); return { x: 13, y: h + 1 }; },
  tunnel: (m, h) => { m.land(21, h); m.box(9, h + 3, 8, 2).row(10, h, "d d d d").row(6, h + 2, "=="); return { x: 13, y: h + 5 }; },
  knoll: (m, h) => { m.land(8, h); const a = m.rise(h + 4); m.trail(a, m.at); m.land(6); const x = m.at - 3; m.rise(h); m.land(6); return { x, y: h + 4 }; },
  twin: (m, h) => { m.land(8, h); m.rise(h + 2); m.land(3); const a = m.rise(h); m.land(2); m.rise(h + 2); m.land(5); const x = m.at - 3; m.trail(a, m.at - 6); m.rise(h); m.land(6); return { x, y: h + 2 }; },
  slide: (m, h) => { m.startY = h + 6; m.land(9, h + 6); const a = m.rise(h); m.trail(a, m.at); const x = m.at + 5; m.land(13); return { x, y: h }; },
  cliff: (m, h) => { m.startY = h + 5; m.land(9, h + 5); m.row(10, h + 4, "d").row(10, h + 2, "d").row(10, h, "d"); m.land(15, h); return { x: 16, y: h }; },
  planks: (m, h) => { m.land(22, h); m.row(8, h + 1, "===").row(12, h + 4, "===").row(16, h + 7, "====").row(12, h + 5, "ddd"); return { x: 18, y: h + 8 }; },
  spring: (m, h) => { m.land(21, h); m.put(9, h, "S").row(9, h + 4, "d").row(9, h + 6, "d").row(9, h + 8, "d").row(11, h + 8, "======"); return { x: 14, y: h + 9 }; },
  posts: (m, h) => { m.land(24, h); m.box(9, h, 1, 2).box(13, h, 1, 4).box(17, h, 1, 3).row(10, h, "ddd").row(14, h, "ddd").row(9, h + 2, "d").row(13, h + 4, "d").row(17, h + 3, "d"); return { x: 20, y: h }; },
  crates: (m, h) => { m.land(21, h); m.row(9, h, "xxx").row(9, h + 1, "xx").row(9, h + 2, "x"); return { x: 15, y: h }; },
  nook: (m, h) => { m.land(8, h); m.land(9, h + 5); m.hollow(8, h, 7, 3).row(10, h, "d d").row(5, h + 2, "=="); m.land(7, h); return { x: 13, y: h + 5 }; },
  shelf: (m, h) => { m.land(22, h); m.row(8, h + 3, "%%").row(10, h + 4, "%%%%%%%").row(17, h + 3, "%%").row(10, h, "d d d d"); return { x: 13, y: h + 5 }; },
  steps: (m, h) => { m.land(8, h); for (let i = 1; i < 5; i++) { const a = m.land(3, h + i); m.row(a + 1, h + i, "d"); } m.land(3, h + 4); m.land(8, h); return { x: 20, y: h + 4 }; },
  stones: (m, h) => { m.land(9, h); m.gap(3); m.row(9, h + 2, "ddd"); m.land(5, h + 1); m.gap(3); m.row(17, h + 3, "ddd"); m.land(8, h); return { x: 14, y: h + 1 }; },
  bank: (m, h) => { m.land(9, h); m.land(10, h + 3); m.rise(h + 1); m.land(3); m.land(5, h); return { x: 14, y: h + 3 }; },
};
/** The pots, `b` being the good one, over a flat place. */
const HANG: Record<Hang, (m: Make, s: Spot, b: string) => void> = {
  row: (m, { x, y }, b) => m.row(x - 1, y + 3, `o${b}o`),
  slant: (m, { x, y }, b) => m.put(x - 2, y + 3, "o").put(x, y + 4, b).put(x + 2, y + 5, "o").put(x + 1, y + 5, "%").put(x - 1, y + 4, "%"),
  single: (m, { x, y }, b) => m.put(x, y + 3, b).row(x - 2, y + 6, "d d d"),
  double: (m, { x, y }, b) => m.row(x - 1, y + 3, "%o%").put(x, y + 7, b),
  wide: (m, { x, y }, b) => m.row(x - 2, y + 3, `%o%${b}%`),
  heap: (m, { x, y }, b) => m.row(x - 1, y, "xx").put(x - 1, y + 1, "x").put(x + 1, y + 4, b),
  split: (m, { x, y }, b) => m.put(x - 3, y + 3, "o").put(x, y + 3, b).put(x + 3, y + 3, "o"),
  chime: (m, { x, y }, b) => { m.put(x + 2, y + 3, b).chime(x - 1, y, 6, [[x - 2, y + 3], [x, y + 4], [x + 1, y + 1], [x + 4, y + 1], [x + 4, y + 4]]); },
};
/** Begins a place. `h`: how high the land is where the opener ends. `roof`: a cave, its roof an uneven arch that starts this far up. */
export function open(m: Make, shape: Shape, hang: Hang, o: { h?: number; b?: string; roof?: number } = {}) {
  const h = o.h ?? 3; m.startY = h; const s = LAND[shape](m, h); HANG[hang](m, s, o.b ?? "B"); m.top = h; m.opened = [shape, hang]; m.begun = m.at;
  if (o.roof) for (let x = 0; x < m.at; x++) m.roof(x, x + 1, o.roof + Math.round(1.5 + 1.5 * Math.sin((x / m.at) * Math.PI * 2 - 1.2)));
}

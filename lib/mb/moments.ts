/**
 * lib/mb/moments.ts — one big moment in every world after the first (Mikey, 29 Dec 2026: "Do it all", from the plan "Give every
 * level one great idea"): a mine cart over the lava, a turtle through the waves, an avalanche, a roller coaster with two tracks,
 * a machine that wakes up while you are inside it, a cake that is eaten behind you, and a flight on a dragon.
 *
 * Each works in four steps like World 1 (kitchen.ts): learn it somewhere safe, the same but harder, a surprise that changes it,
 * one big finish. Everything on a ride that can hurt you can be jumped: the ride never waits, so nothing on it may need waiting
 * for. Flames stand no more than one tile above the seat; a seed over a ride is one good jump up.
 */
import { Make, type Level } from "./make"; import { open } from "./openers"; import { pals } from "./kitchen";
type P = [number, number];
/** Spots counted from (x, y). */
const from = (x: number, y: number, l: P[]): P[] => l.map(([a, b]) => [x + a, y + b]);

/** World 2, 3 — Boulder Run: the mine carts. */
export function minecart(): Level {
  const m = new Make(36); open(m, "spring", "row"); let a = 0, b = 0;
  // Learn: one cart, one hill of rails, nothing in the way.
  a = m.hot(20); m.rideOn("cart", from(a, 3, [[0, 0], [5, 2], [11, 2], [16, 1]]), 6.5).arc(a + 5, 8, 8, 0); a = m.land(12, 4); m.lamp(a + 2).row(a + 5, 7, "%o%").foe("cinder", a + 6, a + 10, 4);
  b = m.rise(11); a = m.land(9); m.spud(b + 1, a + 5, -1, 2, 6).foe("dozer", a + 2, a + 6, 11);
  // Harder: longer, with flames to jump. Seed 1 hangs over the drop.
  a = m.hot(46); m.rideOn("cart", from(a, 11, [[0, 0], [8, 0], [13, 4], [20, 4], [26, -2], [35, -2], [42, 1]]), 7.6).jet("burn", a + 11, 2, 1, 11, 3, 1).jet("burn", a + 33, 2, 1, 8, 3, 1).foe("spark", a + 28, a + 28, 1, { amp: 5 }).arc(a + 15, 17, 6, 0).seed(a + 24, 17).arc(a + 36, 12, 6, 0); a = m.land(10, 12); m.lamp(a + 3).row(a + 6, 15, "F");
  pals(m, 2);
  // The surprise: the rails stop. Off one cart and into the next.
  a = m.hot(60); m.rideOn("cart", from(a, 12, [[0, 0], [9, 4], [21, 4]]), 7.4).arc(a + 24, 19, 7, 1).seed(a + 27, 22).rideOn("cart", from(a + 29, 12, [[0, 0], [8, -4], [16, 2], [20, 2], [27, 1]]), 8.4).jet("burn", a + 15, 2, 1, 15, 3, 1).jet("burn", a + 49, 2, 1, 13, 3, 1).foe("spark", a + 38, a + 38, 1, { amp: 5 }).foe("wasp", a + 18, a + 22, 22, { amp: 1.4 }); a = m.land(9, 13); m.lamp(a + 3).foe("dozer", a + 5, a + 8, 13);
  // The finish: all the way down, and off the end at the bell.
  b = m.rise(23); a = m.land(6); m.lamp(a + 2); a = m.hot(76); m.rideOn("cart", from(a, 23, [[0, 0], [5, 0], [17, -13], [26, -13], [33, -7], [42, -17], [54, -17], [64, -9], [72, -9]]), 10.5).jet("burn", a + 25, 2, 1, 9, 3, 1).jet("burn", a + 50, 2, 1, 5, 3, 1).arc(a + 20, 12, 5, 0).arc(a + 32, 19, 6, 1).seed(a + 40, 15).foe("spark", a + 14, a + 14, 1, { amp: 7 }).foe("spark", a + 60, a + 60, 1, { amp: 5 }).arc(a + 64, 16, 8, 0);
  a = m.land(26, 7); m.bell(a + 5); m.extra = { air: "fire" }; return m.done(26, "Boulder Run", "hearth");
}

/** World 3, 2 — Palm Hop: the turtle. */
export function turtle(): Level {
  const m = new Make(30); open(m, "slide", "wide", { h: 4 }); let a = 0;
  a = m.gap(12); m.lift(a + 1, 3, 4, 6, 0, 6).arc(a + 2, 6, 8, 1); a = m.land(10, 4); m.foe("chick", a + 3, a + 8, 4).row(a + 4, 7, "%o%"); a = m.gap(16); m.row(a + 1, 4, "ccc").row(a + 6, 5, "ccc").row(a + 11, 6, "ccc").foe("fin", a + 4, a + 11, 0).row(a + 7, 11, "===").seed(a + 8, 12).put(a + 12, 7, "S"); a = m.land(9, 6); m.lamp(a + 2).foe("burr", a + 5, a + 7, 6);
  // Learn: up on her back, over small waves.
  a = m.gap(31); m.rideOn("turtle", from(a, 6, [[0, 0], [6, -3], [12, -1], [18, -3], [26, -1]]), 6, 5).arc(a + 6, 6, 5, 0).arc(a + 14, 8, 6, 0).foe("fin", a + 10, a + 18, 0); a = m.land(8, 5); m.foe("chick", a + 3, a + 6, 5);
  pals(m, 6); a = m.land(7, 5); m.lamp(a + 3);
  // Harder, then the surprise: she dives. Run along the old jetty and be there when she comes up.
  a = m.gap(76); m.rideOn("turtle", from(a, 5, [[0, 0], [7, -2], [13, 2], [19, -2], [25, -2], [30, -9], [43, -9], [48, -2], [54, 2], [61, -3], [68, 1], [71, 1]]), 7.4, 5).foe("wasp", a + 14, a + 18, 13, { amp: 1.4 }).arc(a + 11, 11, 6, 0).row(a + 28, 5, "=".repeat(20)).row(a + 31, 6, "d d d d d d d").foe("chick", a + 36, a + 43, 6).row(a + 37, 9, "===").seed(a + 38, 12).foe("fin", a + 56, a + 64, 0).arc(a + 54, 11, 6, 0); a = m.land(9, 6); m.lamp(a + 3).row(a + 6, 9, "W");
  // The finish: the big ones. Seed 3 is at the very top.
  a = m.gap(80); m.rideOn("turtle", from(a, 6, [[0, 0], [7, -4], [17, 4], [25, -4], [36, 7], [45, -4], [57, 8], [66, -2], [75, 6]]), 9.4, 5).arc(a + 15, 14, 7, 0).seed(a + 39, 17).foe("wasp", a + 27, a + 31, 14, { amp: 1.4 }).arc(a + 56, 18, 7, 0).foe("fin", a + 22, a + 30, 0).foe("fin", a + 44, a + 50, 0).foe("moth", a + 64, a + 68, 12); a = m.land(26, 6); m.bell(a + 5); return m.done(33, "Palm Hop", "sands");
}

/** World 4, 5 — The Great Snowball: and then the whole mountain. */
export function avalanche(): Level {
  const m = new Make(46); open(m, "planks", "wide"); let a = 0, q = 0; m.rise(7); a = m.land(9); m.lamp(a + 3);
  // Learn: one snowball, and pits that stop it. Seed 1 is up a spring, if you dare to stop.
  const s = m.land(12, 7); m.gap(3); q = m.land(14, 7); m.arc(q - 3, 10, 3, 1).row(q + 4, 7, "ddd").row(q + 9, 7, "d"); m.gap(4); q = m.land(12, 7); m.arc(q - 4, 10, 4, 1).put(q + 3, 7, "S").row(q + 4, 14, "===").seed(q + 5, 15); m.gap(4); q = m.land(8, 7); m.roller(s + 2.5, 7, q + 7.6, 6.6, { x: s + 8, y: 7, w: 6, h: 9 }); m.gap(5); a = m.land(9, 5); m.lamp(a + 3).row(a + 5, 8, "%F%").foe("dozer", a + 5, a + 8, 5);
  pals(m, 4);
  // Up to the top, on the wind.
  a = m.gap(9); m.lift(a + 1, 5, 4, 0, 26, 9).arc(a + 2, 12, 1, 0).put(a + 2, 18, "d").put(a + 2, 24, "d").put(a + 5, 21, "d").foe("moth", a + 1, a + 7, 20); a = m.land(20, 31); m.lamp(a + 3); const x = a + 6;
  // The surprise: it was not a snowball this time. Slide.
  m.row(a + 12, 34, "o%o"); m.trail(a + 17, a + 20); let b = m.hill(23, true); m.trail(b, m.at, 2); m.land(5); a = m.gap(4); m.arc(a, 26, 4, 1); a = m.land(9, 22); m.row(a + 4, 22, "x").row(a + 4, 23, "x"); b = m.hill(15); m.trail(b, m.at, 2); m.land(4); a = m.gap(5); m.arc(a, 18, 5, 1); a = m.land(14, 14); m.row(a + 4, 14, "ddd").put(a + 9, 14, "S").row(a + 10, 21, "====").seed(a + 12, 22);
  a = m.gap(4); a = m.land(8, 13); b = m.hill(7, true); m.trail(b, m.at, 2); a = m.land(12); m.row(a + 5, 7, "x").row(a + 5, 8, "x").foe("chick", a + 8, a + 11, 7);
  // The finish: the last of the ground goes as well.
  a = m.gap(16); m.row(a + 1, 7, "ccc").row(a + 6, 8, "ccc").row(a + 11, 8, "cccc").arc(a + 2, 11, 12, 0); a = m.land(12, 7); m.row(a + 3, 7, "ddd"); a = m.gap(4); m.arc(a, 10, 4, 1); a = m.land(12, 7); m.chase("snow", x - 9, a + 3, 7.7, { x: x + 4, y: 31, w: 9, h: 9 }); m.lamp(a + 9);
  a = m.land(12, 7); m.box(a + 2, 3, 8, 3, " ").row(a + 3, 6, "xx").seed(a + 8, 3).foe("chick", a + 6, a + 10, 7); m.rise(4); a = m.land(26); m.foe("dozer", a + 1, a + 5, 4).put(a + 8, 4, "S").row(a + 10, 11, "==").bell(a + 14); return m.done(44, "The Great Snowball", "snow");
}

/** World 5, 7 — The Roller Coaster: steer by jumping. */
export function rollercoaster(): Level {
  const m = new Make(44); open(m, "twin", "slant", { h: 4 }); let a = 0, b = 0, k = 0;
  // Learn: one car, one hill.
  a = m.land(6, 4); a = m.gap(34); m.rideOn("coaster", from(a, 4, [[0, 0], [5, 0], [13, 9], [18, 9], [26, 1], [30, 1]]), 7.6).arc(a + 14, 16, 6, 0).arc(a + 24, 10, 4, 0); a = m.land(9, 5); m.lamp(a + 2).foe("chick", a + 4, a + 7, 5);
  b = m.rise(13); a = m.land(6); m.row(a + 1, 16, "o%o"); m.hill(7, true); a = m.land(9); m.foe("dozer", a + 2, a + 6, 7);
  // Harder: two tracks, one over the other, and two cars that leave together. Jump up, drop down: go where the fire is not.
  const two = (l: P[], y: number, speed: number, low: number[], high: number[]) => { const at = (x: number) => { let i = 1; while (i < l.length - 1 && l[i][0] < x) i++; const [p, q] = [l[i - 1], l[i]]; return y + p[1] + ((q[1] - p[1]) * (x - p[0])) / (q[0] - p[0]); }; const w = l[l.length - 1][0] + 4; a = m.gap(w); k = m.lifts.length; m.rideOn("coaster", from(a, y, l), speed).rideOn("coaster", from(a, y + 4, l), speed); m.lifts[k].with = k + 1; m.lifts[k + 1].with = k; for (const x of low) m.jet("burn", a + x, at(x - 2) - 0.6, 2, 2.6, 3, 1).row(a + x, Math.round(at(x - 2)) + 6, "dd"); for (const x of high) m.jet("burn", a + x, at(x - 2) + 3.4, 2, 2.6, 3, 1).row(a + x, Math.round(at(x - 2)) + 1, "dd"); return w; };
  two([[0, 0], [8, 0], [15, 6], [27, 6], [35, -2], [49, -2], [55, 1], [60, 1]], 7, 8, [21], [44]); m.seed(a + 33, 18); a = m.land(9, 8); m.lamp(a + 3).row(a + 5, 11, "%C%");
  pals(m, 5); a = m.land(5, 8);
  // The surprise: faster, and the fire changes tracks twice. Seed 2 is over the high one.
  two([[0, 0], [6, 0], [16, 10], [30, 10], [40, 0], [56, 0], [66, 8], [82, 8], [88, 5], [92, 5]], 8, 9.4, [24, 72], [50, 84]); m.seed(a + 77, 23).foe("moth", a + 34, a + 38, 26); a = m.land(9, 13); m.lamp(a + 3).foe("burr", a + 5, a + 8, 13);
  // The finish: the highest hill of all, straight down, and off the end at the bell.
  b = m.rise(20); a = m.land(6); m.lamp(a + 2); a = m.gap(78); m.rideOn("coaster", from(a, 20, [[0, 0], [5, 0], [17, 14], [22, 14], [36, -14], [45, -14], [54, -3], [60, -3], [67, -9], [74, -7]]), 11.5).arc(a + 18, 37, 6, 0).arc(a + 43, 9, 5, 0).seed(a + 60, 21).foe("wasp", a + 26, a + 30, 38, { amp: 1.4 }).jet("burn", a + 47, 2, 1, 5, 3, 1); a = m.land(26, 7); m.bell(a + 5); void b; return m.done(54, "The Roller Coaster", "fair");
}

/** World 6, 5 — Hammer Hall: the machine is off. For now. */
export function machine(): Level {
  const m = new Make(38); open(m, "dip", "row", { roof: 14 }); let a = 0;
  // Learn: two hammers, one after the other.
  a = m.land(20, 3); m.roof(a, a + 20, 15).stamp(a + 4, 3, 2, 7, 4, 7).row(a + 8, 3, "ddd").row(a + 15, 3, "d"); a = m.land(7, 3); m.roof(a, a + 7, 15).lamp(a + 2).row(a + 4, 6, "F");
  // Three floors of a great machine that is not running. Walk through it to the lever…
  const x = m.land(60, 3), W = 60; m.roof(x, x + W, 34).box(x, 11, 2, 23).box(x, 11, 47, 2).box(x + 54, 3, 6, 20).box(x + 7, 21, 53, 2); const L = m.pull("lever", x + 44, 3), idle = (f: () => void) => { const s = m.stamps.length, j = m.jets.length; f(); m.stamps.slice(s).forEach((q) => (q.pull = L)); m.jets.slice(j).forEach((q) => (q.pull = L)); };
  m.row(x + 6, 2, ">".repeat(32)).row(x + 9, 3, "ddd").row(x + 18, 3, "ddd").row(x + 27, 3, "ddd").row(x + 34, 6, "o%o"); idle(() => m.stamp(x + 13, 3, 3, 9, 3.2, 5));
  // … and now all of it is. Up, and back over the top of where you were, against the belts.
  m.lifts.push({ x: x + 48, y: 3, n: 5, dx: 0, dy: 10, every: 6, phase: 0, pull: L }); m.lamp(x + 44, 13).row(x + 10, 12, ">".repeat(31)).row(x + 38, 13, "d").row(x + 29, 13, "ddd").row(x + 20, 13, "ddd"); idle(() => m.stamp(x + 33, 13, 1, 9, 3.4, 5).stamp(x + 24, 13, 1, 9, 3, 5).stamp(x + 15, 13, 1, 9, 3.2, 5)); m.row(x + 20, 18, "===").seed(x + 21, 19); /* off the top of a hammer */
  m.lifts.push({ x: x + 2, y: 13, n: 5, dx: 0, dy: 10, every: 6, phase: 0, pull: L }); m.lamp(x + 9, 23).row(x + 14, 22, ">".repeat(38)).row(x + 18, 23, "ddd").row(x + 27, 23, "ddd").row(x + 36, 23, "ddd"); idle(() => m.stamp(x + 22, 23, 1, 9, 2.8, 6).stamp(x + 31, 23, 1, 9, 2.8, 6).stamp(x + 40, 23, 1, 9, 2.8, 6)); m.put(x + 46, 23, "S").row(x + 47, 30, "===").seed(x + 48, 31);
  // Out of the top, and down.
  a = m.land(9, 23); m.roof(a, a + 9, 34).lamp(a + 3); m.gap(4); a = m.land(8, 18); m.foe("burr", a + 3, a + 6, 18).roof(a - 4, a + 8, 34); pals(m, 7); a = m.land(12, 14); m.box(a + 2, 10, 9, 3, " ").row(a + 3, 13, "xx").seed(a + 9, 10).foe("burr", a + 6, a + 10, 14);
  // The finish: everything at once.
  a = m.land(8, 9); m.lamp(a + 3); a = m.land(34, 6); m.roof(a, a + 34, 20).row(a, 5, "<".repeat(32)).stamp(a + 4, 6, 5, 6, 2.8, 7).row(a + 8, 6, "d").row(a + 20, 6, "d"); a = m.land(28, 7); m.roof(a, a + 28, 26).stamp(a + 5, 7, 1, 5, 3.2, 6, 3).row(a + 3, 13, "==").row(a + 9, 14, "==").bell(a + 14); m.extra = { air: "cave", power: L }; const lv = m.done(60, "Hammer Hall", "pipes"); lv.duets = lv.duets.filter((d) => d.x < x || d.x > x + W); /* no friends' pads inside the machine: there is a floor over your head */ return lv;
}

/** World 7, 5 — The Rolling Pin: and somebody who is hungry. */
export function eaten(): Level {
  const m = new Make(32); open(m, "spring", "chime", { h: 4 }); let a = 0, q = 0, b = 0;
  // Learn: cutters, then the pin right behind you. Seed 1 is up a spring, if you dare to stop.
  a = m.land(20, 4); m.stamp(a + 5, 4, 2, 8, 3.8, 7, 2).row(a + 8, 4, "ddd").foe("chick", a + 15, a + 18, 4); m.rise(8); a = m.land(8); m.lamp(a + 3); const s = m.land(14, 8); m.gap(3); q = m.land(12, 8); m.arc(q - 3, 11, 3, 1).row(q + 5, 8, "x").row(q + 5, 9, "x").row(q + 8, 8, "dd"); m.gap(4); q = m.land(14, 8); m.arc(q - 4, 11, 4, 1).put(q + 3, 8, "S").row(q + 5, 15, "===").seed(q + 6, 16).row(q + 9, 8, "ddd"); m.gap(4); q = m.land(9, 8); m.roller(s + 3, 8, q + 8.6, 7.2, { x: s + 8, y: 8, w: 6, h: 9 }); m.gap(6); m.arc(q + 9, 11, 6, 1); a = m.land(9, 6); m.lamp(a + 3).row(a + 5, 9, "%F%");
  // Harder: cutters over pastry that crumbles.
  a = m.gap(24); m.row(a + 1, 6, "=====").stamp(a + 2, 7, 1, 5, 3, 6, 2).row(a + 8, 7, "ccc").row(a + 13, 8, "=====").stamp(a + 14, 9, 1, 5, 3, 6, 2).row(a + 20, 9, "ccc").foe("moth", a + 7, a + 14, 13).row(a + 7, 15, "===").seed(a + 8, 16).row(a + 4, 13, "cc").row(a + 6, 10, "c"); a = m.land(8, 9); m.foe("burr", a + 2, a + 6, 9);
  pals(m, 1); a = m.land(8, 9); m.lamp(a + 3);
  // The surprise: the cake is being eaten, and you are standing on it.
  a = m.land(16, 9); const x = a; m.row(a + 9, 9, "ddd"); b = m.hill(5); m.trail(b, m.at, 2); m.land(6); a = m.gap(4); m.arc(a, 8, 4, 1); a = m.land(10, 6); m.row(a + 5, 6, "x").row(a + 5, 7, "x"); a = m.gap(17); m.row(a + 1, 7, "ccc").row(a + 6, 8, "ccc").row(a + 11, 9, "cccc").arc(a + 2, 11, 12, 0); a = m.land(10, 9); m.put(a + 5, 9, "S").row(a + 7, 16, "=====").seed(a + 11, 17); a = m.gap(5); m.arc(a, 11, 5, 1);
  // The finish: hills, then nothing but biscuits.
  a = m.land(7, 7); b = m.rise(11); m.trail(b, m.at, 2); m.land(3); b = m.hill(5, true); m.trail(b, m.at, 2); a = m.land(9); m.row(a + 5, 5, "ddd"); a = m.gap(22); m.row(a + 1, 6, "ccc").row(a + 6, 7, "ccc").row(a + 11, 6, "ccc").row(a + 16, 7, "cccc").arc(a + 2, 10, 17, 0); a = m.land(16, 6); m.chase("bite", x - 9, a + 4, 7.5, { x: x + 5, y: 9, w: 8, h: 9 }); m.lamp(a + 10);
  m.gap(5); a = m.land(26, 5); m.stamp(a + 5, 5, 1, 5, 3.2, 6, 3).row(a + 3, 11, "==").row(a + 9, 12, "==").bell(a + 14); return m.done(68, "The Rolling Pin", "cake");
}

/** World 8, 7 — The Long Climb: up the neck with the fire behind you, and then she wakes up. */
export function flight(): Level {
  const m = new Make(74); open(m, "bank", "slant"); let a = 0;
  // Learn, then harder: the fire comes up, so you go up.
  a = m.land(24, 3); m.box(a + 22, 3, 2, 17).row(a + 2, 6, "=====").row(a + 10, 8, "=====").row(a + 16, 11, "=====").row(a + 8, 13, "=====").row(a + 1, 15, "====").row(a + 8, 17, "ccc").row(a + 14, 19, "========").seed(a + 1, 18).foe("moth", a + 6, a + 15, 15).tide(a, 3, 22, 16, 18, { x: a + 6, y: 6, w: 15, h: 5 }); a = m.land(9, 20); m.lamp(a + 3).row(a + 5, 23, "F");
  a = m.land(26, 14); m.box(a + 24, 14, 2, 24).row(a + 2, 17, "=====").wheel(a + 12, 21, 4, 4, 3, 11).row(a + 18, 25, "=====").foe("spark", a + 19, a + 21, 26).swing(a + 12, 37, 7, 2.8).row(a + 10, 27, "=====").row(a + 3, 29, "=====").put(a + 3, 30, "S").row(a + 1, 35, "====").seed(a + 1, 36).row(a + 9, 34, "ccc").row(a + 14, 36, "=====").row(a + 20, 37, "====").tide(a, 14, 24, 22, 23, { x: a + 6, y: 17, w: 17, h: 6 });
  a = m.land(8, 38); m.lamp(a + 3).foe("goon", a + 5, a + 7, 38); pals(m, 3); a = m.land(8, 38); m.lamp(a + 3);
  // The surprise: that was her head. Hold on.
  a = m.gap(116); m.rideOn("dragon", from(a, 38, [[0, 0], [8, 2], [18, -5], [28, -5], [38, 6], [50, 6], [60, -4], [74, -4], [86, 9], [98, 9], [106, 4], [111, 5]]), 9.6, 5).jet("burn", a + 25, 26, 1, 8, 3, 1).jet("burn", a + 47, 26, 1, 19, 3, 1).foe("wasp", a + 32, a + 36, 46, { amp: 1.6 }).arc(a + 18, 37, 5, 0).arc(a + 39, 48, 6, 0).arc(a + 60, 38, 6, 0)
    // The finish: faster than the fire. Seed 3 is at the top of the last climb.
    .jet("burn", a + 71, 26, 1, 9, 3, 1).foe("wasp", a + 78, a + 82, 50, { amp: 1.6 }).swing(a + 95, 58, 6.4, 2.6).seed(a + 90, 51).arc(a + 100, 50, 7, 0);
  a = m.land(28, 37); m.foe("cinder", a + 12, a + 18, 37).bell(a + 6); m.extra = { air: "fire" }; return m.done(78, "The Long Climb", "dragon");
}

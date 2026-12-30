/**
 * lib/mb/bake.ts — World 7, Cake Mountain, built again the way Worlds 1 to 6 were (Mikey, 30 Dec 2026: "keep working"). One great
 * idea for each place, in four steps: learn it somewhere safe, the same but harder, a surprise that changes it, one big finish.
 * The fifth place, the Rolling Pin, is in moments.ts.
 */
import { Make, type Level } from "./make"; import { open } from "./openers"; import { pals } from "./kitchen";
type P = [number, number]; const from = (x: number, y: number, p: P[]) => p.map(([q, r]) => [x + q, y + r] as P);

/** 1 — soft hills, jelly that throws you, and a cloud of candyfloss. */
export function sugar(): Level {
  const m = new Make(56); open(m, "slide", "slant"); let a = 0, b = 0;
  // Learn: down a hill, and off the jelly at the bottom.
  m.rise(9); a = m.land(8); m.foe("chick", a + 2, a + 6, 9); b = m.hill(3); m.trail(b, m.at); a = m.land(10); m.put(a + 5, 3, "S").row(a + 5, 7, "d").row(a + 5, 9, "d"); a = m.land(9, 9); m.lamp(a + 4);
  // Harder: jelly on top of cakes, further and further apart. Seed 1 over the longest jump.
  a = m.gap(40); for (const [x, h] of [[4, 8], [13, 9], [23, 8], [33, 10]] as const) m.box(a + x, 0, 3, h).put(a + x + 1, h, "S").arc(a + x + 3, h + 7, 5, 1); m.seed(a + 18, 18).foe("moth", a + 8, a + 14, 18).foe("wasp", a + 28, a + 30, 18, { amp: 1.6 }); a = m.land(9, 12); m.lamp(a + 4).foe("burr", a + 6, a + 8, 12);
  m.top = 12; pals(m, 5);
  // The surprise: that is not a cloud. It is candyfloss, and it is leaving.
  a = m.land(7, 12); m.lamp(a + 2); a = m.gap(70); m.rideOn("cloud", from(a, 12, [[0, 0], [12, 6], [24, 4], [36, 16], [50, 18], [66, 28]]), 8, 4).arc(a + 8, 21, 6, 1).arc(a + 26, 21, 6, 1).arc(a + 42, 34, 7, 0).foe("moth", a + 14, a + 22, 25).foe("wasp", a + 32, a + 36, 30, { amp: 1.4 }).foe("moth", a + 48, a + 56, 38).seed(a + 30, 28); a = m.land(12, 41); m.lamp(a + 4).row(a + 6, 44, "%F%");
  // Finish: from the top of the mountain to the bottom, down the icing and off the jelly. Seed 3 over the last.
  for (const [h, g] of [[30, 10], [20, 10], [10, 10]] as const) { b = m.hill(h); m.trail(b, m.at); a = m.land(4); m.put(a + 3, h, "S"); a = m.gap(g); m.arc(a + 1, h + 9, g - 2, 1); if (h === 10) m.seed(a + 5, h + 10); a = m.land(8, h + 2); if (h === 20) m.lamp(a + 2); m.foe(h > 20 ? "chick" : h > 10 ? "burr" : "dozer", a + 5, a + 7, h + 2); }
  b = m.hill(5); m.trail(b, m.at); a = m.land(28); m.foe("dozer", a + 1, a + 5, 5).put(a + 8, 5, "S").row(a + 10, 12, "==").bell(a + 14); return m.done(64, "Sugar Hills", "cake");
}

/** 2 — wafers: they hold for one step. */
export function wafers(): Level {
  const m = new Make(56); open(m, "knoll", "chime", { h: 5 }); let a = 0;
  // Learn.
  a = m.gap(16); m.row(a + 1, 5, "cccccc").row(a + 9, 5, "cccccc").arc(a + 3, 7, 10, 1); a = m.land(11, 6); m.lamp(a + 3).foe("chick", a + 6, a + 10, 6);
  // Harder: the good ones and the bad ones look the same from below. Seed 1 is on the bad ones.
  a = m.gap(38); m.row(a + 1, 7, "cccc").row(a + 7, 9, "===").row(a + 12, 11, "ccc").row(a + 17, 12, "ccc").row(a + 22, 11, "===").row(a + 27, 10, "cccc").row(a + 33, 11, "ccc").row(a + 10, 15, "cc").row(a + 14, 17, "ccc").seed(a + 15, 19).foe("moth", a + 16, a + 26, 16).foe("wasp", a + 30, a + 32, 15, { amp: 1.4 }); a = m.land(9, 12); m.lamp(a + 4).foe("burr", a + 6, a + 8, 12);
  m.top = 12; pals(m, 1);
  // The surprise: a whole tower of them. Every shelf you stand on is the one you just had.
  a = m.land(24, 12); m.box(a + 22, 12, 2, 31); for (let i = 0; i < 9; i++) { const y = 15 + i * 3, l = i % 2 ? 12 : 3; m.row(a + l, y, "ccccccc").row(a + l + 2, y + 1, "ddd"); } m.row(a + 14, 42, "========").row(a, 28, "===").seed(a + 1, 29).foe("wasp", a + 9, a + 11, 25, { amp: 3 }).foe("moth", a + 4, a + 16, 36).foe("chick", a + 8, a + 16, 12); a = m.land(9, 43); m.lamp(a + 4).row(a + 6, 46, "%F%");
  // Finish: one long run, all the way down the cake, and all of it is falling. Seed 3 for a held jump half way.
  a = m.gap(86); [[1, 42, 8], [11, 40, 7], [20, 37, 7], [30, 34, 8], [41, 31, 7], [50, 27, 7], [60, 23, 8], [70, 19, 6], [78, 15, 6]].forEach(([x, y, n]) => m.row(a + x, y, "c".repeat(n)).arc(a + x + n - 1, y + 3, 4, 1)); m.seed(a + 38, 38.4).foe("wasp", a + 28, a + 29, 41, { amp: 1.4 }).foe("moth", a + 44, a + 54, 36).foe("wasp", a + 67, a + 69, 28, { amp: 1.4 }); a = m.land(28, 12); m.row(a + 2, 15, "cc").row(a + 6, 18, "cc").lamp(a + 1).foe("dozer", a + 14, a + 18, 12).bell(a + 11); return m.done(65, "Wafer Bridges", "cake");
}

/** 3 — inside the cake: soft floors. Slam, and you are in the layer below. */
export function truffles(): Level {
  const m = new Make(56); open(m, "crates", "single", { h: 6, roof: 17 }); let a = 0; const cap = (n: number, y: number) => m.roof(m.at - n, m.at, y);
  // Learn: one soft floor.
  a = m.land(22, 9); cap(22, 22); m.box(a + 3, 4, 19, 4, " ").box(a + 3, 8, 16, 1).row(a + 7, 8, "xxx").row(a + 8, 4, "ddd").row(a + 13, 4, "dd").foe("chick", a + 14, a + 18, 4); m.box(a + 19, 8, 3, 14); a = m.land(12, 4); cap(12, 18); m.lamp(a + 4).foe("toad", a + 9, a + 9, 4);
  // Harder: layers. The way is down and back and down again. Seed 1 is in the one with no way out but up.
  m.rise(20); cap(m.at - a - 12, 34); a = m.land(9, 20); cap(9, 34); m.lamp(a + 4); a = m.land(30, 20); cap(30, 34); m.box(a + 2, 1, 26, 18, " ").row(a + 22, 19, "xxx").box(a + 2, 13, 20, 1).box(a + 22, 13, 6, 1).row(a + 4, 13, "xxx").box(a + 2, 7, 26, 1).row(a + 22, 7, "xxx").foe("burr", a + 8, a + 18, 14).foe("chick", a + 9, a + 18, 8).foe("mole", a + 14, a + 14, 1).row(a + 8, 14, "d d d d d").row(a + 8, 8, "d d d d d").row(a + 10, 13, "ooo").box(a + 27, 13, 1, 6).seed(a + 25, 14).put(a + 27, 1, " "); m.box(a + 28, 1, 2, 5, " "); a = m.land(12, 1); cap(12, 12); m.lamp(a + 5).row(a + 8, 4, "F");
  m.rise(8); cap(m.at - a - 12, 24); m.top = 8; a = m.at; pals(m, 6); m.roof(a, m.at, 28);
  // The surprise: it was the bowl. And somebody has just turned on the chocolate.
  a = m.land(28, 8); cap(28, 44); m.box(a + 26, 8, 2, 22).row(a + 2, 11, "=======").row(a + 12, 13, "======").row(a + 19, 16, "=====").row(a + 9, 18, "ccccccc").row(a + 2, 20, "=====").put(a + 3, 21, "S").row(a + 9, 27, "=====").row(a + 17, 29, "=========").row(a, 32, "===").seed(a + 1, 33).foe("moth", a + 8, a + 18, 23).foe("spider", a + 14, a + 14, 40, { amp: 6 }).tide(a, 8, 26, 21, 21, { x: a + 5, y: 11, w: 18, h: 5 }); a = m.land(9, 30); cap(9, 44); m.lamp(a + 4).foe("burr", a + 6, a + 8, 30);
  // Finish: five floors, one slam. Aim. Seed 3 is in the wall of the fourth.
  a = m.land(8, 30); cap(8, 44); a = m.land(16, 30); cap(16, 44); m.box(a + 3, 3, 10, 26, " "); for (const [i, y] of [[0, 29], [1, 24], [2, 19], [3, 14], [4, 9]] as P[]) m.box(a + 3, y, 10, 1).row(a + 5 + (i % 2) * 2, y, "xxx"); m.row(a + 5, 26, "d d").row(a + 8, 21, "d d").row(a + 5, 16, "d d").row(a + 8, 11, "d d").box(a + 1, 10, 2, 2, " ").seed(a + 1, 10).foe("chick", a + 4, a + 11, 3).foe("spark", a + 9, a + 11, 21); m.box(a + 13, 3, 3, 5, " "); a = m.land(28, 3); cap(28, 20); m.put(a + 5, 3, "S").row(a + 8, 10, "==").foe("mole", a + 17, a + 17, 3).bell(a + 13); m.extra = { air: "cave" }; return m.done(66, "Truffle Tunnels", "truffle");
}

/** 4 — the chocolate river: biscuits float. You do not want to find out if you do. */
export function choc(): Level {
  const m = new Make(44); open(m, "bank", "single", { h: 8 }); let a = 0; const milk = (n: number, y: number, up: number, every: number, phase = 0) => { const q = m.gap(n); m.sea(q, n, y, up, every, phase); return q; };
  // Learn: hop over on biscuits that hardly move.
  a = milk(24, 5, 2, 7); m.float(a + 2, 4, 5.6).float(a + 10, 4, 5.6).float(a + 18, 4, 5.6).arc(a + 6, 11, 4, 1).arc(a + 14, 11, 4, 1); a = m.land(11, 9); m.lamp(a + 3).foe("chick", a + 6, a + 10, 9);
  // Harder: it swells. What was too high a moment ago is right in front of you. Seed 1 for the top of the wave.
  a = milk(44, 4, 8, 8); m.float(a + 2, 4, 4.6).box(a + 10, 0, 3, 13).float(a + 16, 4, 4.6).float(a + 24, 3, 4.6).box(a + 31, 0, 3, 14).float(a + 37, 4, 4.6).row(a + 16, 17, "===").seed(a + 17, 18).foe("moth", a + 18, a + 28, 20).arc(a + 6, 15, 4, 0).arc(a + 20, 15, 4, 0).foe("wasp", a + 35, a + 36, 18, { amp: 1.4 }); a = m.land(9, 12); m.lamp(a + 4).foe("burr", a + 6, a + 8, 12);
  m.top = 12; pals(m, 2);
  // The surprise: a wave as high as a house. Be on a biscuit when it comes.
  a = milk(46, 3, 23, 13); m.box(a + 14, 0, 3, 10).float(a + 2, 5, 3.6).float(a + 19, 5, 3.6).row(a + 10, 25, "===").row(a + 27, 22, "=======").row(a + 39, 22, "====").arc(a + 6, 28, 8, 1).arc(a + 22, 27, 8, 1).foe("moth", a + 8, a + 18, 32).row(a + 28, 26, "===").seed(a + 29, 27.4); a = m.land(12, 23); m.lamp(a + 4).row(a + 6, 26, "%K%");
  // Finish: over the falls, biscuit by biscuit, with the jelly to send you on. Seed 3 over the last bowl.
  a = m.gap(8); m.arc(a, 28, 8, 1); a = m.land(4, 20); m.put(a + 2, 20, "S"); a = milk(66, 5, 7, 7, 0.3); m.row(a + 5, 22, "====").float(a + 12, 4, 5.6).box(a + 19, 0, 3, 11).put(a + 20, 11, "S").float(a + 28, 4, 5.6).float(a + 36, 3, 5.6).box(a + 43, 0, 3, 11).put(a + 44, 11, "S").float(a + 52, 4, 5.6).float(a + 60, 4, 5.6).arc(a + 21, 18, 7, 1).arc(a + 45, 18, 7, 1).seed(a + 48, 22).foe("wasp", a + 32, a + 34, 18, { amp: 1.4 }).foe("moth", a + 54, a + 62, 20); a = m.land(28, 11); m.lamp(a + 1).put(a + 6, 11, "S").row(a + 8, 18, "==").foe("dozer", a + 15, a + 19, 11).bell(a + 13); return m.done(67, "Chocolate River", "cake");
}

/** 6 — cream geysers: up on a fountain, off a gumdrop, over on a breeze. */
export function geysers(): Level {
  const m = new Make(56); open(m, "posts", "double"); let a = 0;
  // Learn: a fountain, and a gumdrop.
  a = m.land(12, 3); m.jet("lift", a + 6, 3, 3, 9, 4, 0.75).row(a + 7, 8, "d").row(a + 7, 10, "d"); a = m.land(18, 10); m.bump([[a + 8, 11.6]]).row(a + 8, 16, "d").foe("chick", a + 12, a + 16, 10).lamp(a + 3);
  // Harder: with nothing under them. Seed 1 straight above the second gumdrop.
  a = m.gap(46); m.jet("lift", a + 2, 2, 3, 13, 4, 0.7).bump([[a + 10, 11]], 1.4).row(a + 14, 13, "===").jet("lift", a + 20, 4, 3, 14, 4, 0.7, 0.4).bump([[a + 28, 14]], 1.4).row(a + 32, 16, "===").jet("lift", a + 38, 7, 3, 14, 4, 0.7).seed(a + 28, 21).foe("moth", a + 12, a + 18, 19).foe("wasp", a + 34, a + 35, 22, { amp: 1.4 }).arc(a + 11, 16, 3, 1).arc(a + 29, 19, 3, 1); a = m.land(9, 18); m.lamp(a + 4).foe("burr", a + 6, a + 8, 18);
  m.top = 18; pals(m, 3);
  // The surprise: put a biscuit on top of it, and it lifts the whole table.
  a = m.gap(40); m.cap(a + 1, 17, 11, 7, 0.52, 0, 8).cap(a + 14, 21, 11, 7, 0.52, 0.5, 8).cap(a + 27, 27, 10, 7, 0.52, 0, 8).row(a + 2, 30, "ddddd").row(a + 15, 34, "ddddd").row(a + 28, 40, "ddddd").row(a + 10, 34, "===").seed(a + 11, 35).foe("moth", a + 12, a + 26, 39).foe("wasp", a + 24, a + 25, 35, { amp: 1.6 }); a = m.land(12, 37); m.lamp(a + 4).row(a + 6, 40, "%F%");
  // Finish: down through the garden, off every gumdrop there is. Seed 3 past the biggest.
  a = m.gap(72); m.bump([[a + 7, 34], [a + 17, 30], [a + 27, 26]], 1.4).jet("lift", a + 34, 10, 3, 16, 3.8, 0.7).bump([[a + 44, 25], [a + 54, 20]], 1.8).jet("lift", a + 62, 4, 3, 13, 3.8, 0.7).row(a + 21, 20, "====").row(a + 36, 16, "===").row(a + 48, 14, "====").arc(a + 9, 39, 5, 1).arc(a + 19, 35, 5, 1).arc(a + 46, 31, 5, 1).seed(a + 49, 31).foe("moth", a + 28, a + 36, 34).foe("wasp", a + 58, a + 60, 24, { amp: 1.6 }); a = m.land(28, 14); m.lamp(a + 1).bump([[a + 6, 15.6]]).row(a + 8, 21, "==").foe("dozer", a + 15, a + 19, 14).bell(a + 13); m.extra = { air: "high" }; return m.done(69, "Cream Geysers", "cake");
}

/** 7 — the candle climb: they are lit, and there are a great many. */
export function candles(): Level {
  const m = new Make(74); open(m, "nook", "heap"); let a = 0; const candle = (x: number, h: number, every: number, phase = 0) => { m.box(x, 0, 3, h); m.jet("burn", x + 1, h, 1, 4, every, 0.38, phase); };
  // Learn: jump when it flickers.
  a = m.land(20, 3); m.box(a + 5, 3, 3, 3).jet("burn", a + 6, 6, 1, 4, 3.4, 0.38).box(a + 13, 3, 3, 4).jet("burn", a + 14, 7, 1, 4, 3.4, 0.38, 0.5).row(a + 9, 3, "ddd").foe("chick", a + 9, a + 11, 3); m.rise(8); a = m.land(9); m.lamp(a + 4);
  // Harder: candles with nothing between them. Seed 1 over the tallest.
  a = m.gap(40); candle(a + 4, 9, 3.4); candle(a + 12, 12, 3.4, 0.35); candle(a + 20, 15, 3.4, 0.7); candle(a + 28, 12, 3.4); candle(a + 35, 13, 3.4, 0.5); m.row(a + 16, 20, "===").seed(a + 17, 21).foe("moth", a + 8, a + 18, 24).foe("wasp", a + 25, a + 26, 19, { amp: 1.4 }); a = m.land(9, 14); m.lamp(a + 4).foe("burr", a + 6, a + 8, 14);
  m.top = 14; pals(m, 7);
  // The surprise: the wax is melting. Up, from ledge to ledge, before it reaches you.
  a = m.land(26, 14); m.box(a + 24, 14, 2, 26).row(a + 2, 17, "======").row(a + 11, 19, "=====").row(a + 18, 22, "======").row(a + 9, 24, "cccccc").row(a + 2, 26, "=====").jet("lift", a + 3, 27, 2, 8, 3.4, 0.7).row(a + 8, 33, "======").row(a + 16, 36, "ccc").row(a + 19, 39, "=====").row(a, 36, "===").seed(a + 1, 37).foe("moth", a + 8, a + 18, 29).foe("wasp", a + 14, a + 15, 38, { amp: 1.6 }).tide(a, 14, 24, 23, 23, { x: a + 5, y: 17, w: 15, h: 5 }); a = m.land(9, 40); m.lamp(a + 4).row(a + 6, 43, "%F%");
  // Finish: right to the top of the cake, on whatever is still standing. Make a wish.
  a = m.gap(48); m.box(a + 4, 20, 3, 22).jet("burn", a + 5, 42, 1, 4, 3.2, 0.38).lift(a + 10, 42, 4, 0, 9, 6).box(a + 17, 24, 3, 28).jet("burn", a + 18, 52, 1, 4, 3.2, 0.38, 0.4).bump([[a + 26, 53]], 1.4).box(a + 31, 28, 3, 29).jet("burn", a + 32, 57, 1, 4, 3.2, 0.38).row(a + 38, 59, "====").seed(a + 26, 61).foe("moth", a + 20, a + 30, 65).foe("wasp", a + 36, a + 37, 64, { amp: 1.4 }).arc(a + 27, 58, 4, 1); a = m.land(30, 60); m.lamp(a + 1).box(a + 6, 60, 2, 3).box(a + 10, 60, 2, 5).row(a + 12, 67, "=").foe("dozer", a + 18, a + 22, 60).bell(a + 16); m.extra = { air: "high" }; return m.done(70, "The Candle Climb", "cake");
}

/** 8 — the Icing Castle: a bite of everything, then Sir Sprinkle. */
export function icing(): Level {
  const m = new Make(52); open(m, "planks", "slant", { roof: 18 }); let a = 0; const cap = (n: number, y: number) => m.roof(m.at - n, m.at, y);
  // Wafers and jelly.
  a = m.gap(28); cap(28, 26); m.row(a + 1, 4, "cccc").row(a + 7, 6, "ccc").box(a + 12, 0, 3, 7).put(a + 13, 7, "S").row(a + 19, 12, "ccc").row(a + 24, 11, "===").row(a + 15, 17, "===").seed(a + 16, 18).foe("moth", a + 6, a + 14, 15); a = m.land(9, 10); cap(9, 24); m.lamp(a + 4).row(a + 6, 13, "F");
  // Biscuits on the river, and what falls from the roof.
  a = m.gap(40); cap(40, 28); m.sea(a, 40, 5, 6, 7).float(a + 2, 4, 5.6).float(a + 10, 4, 5.6).box(a + 17, 0, 6, 11).stamp(a + 18, 11, 1, 5, 3.4, 7, 3).float(a + 26, 4, 5.6).float(a + 34, 4, 5.6).seed(a + 20, 12).foe("moth", a + 26, a + 34, 18).arc(a + 6, 14, 4, 0); a = m.land(9, 11); cap(9, 26); m.lamp(a + 4).foe("burr", a + 6, a + 8, 11);
  // The bowl, with the chocolate on. Seed 3 at the top on the wrong side.
  a = m.land(24, 11); cap(24, 46); m.box(a + 22, 11, 2, 20).row(a + 2, 14, "======").jet("lift", a + 11, 11, 3, 11, 3.6, 0.65).row(a + 15, 20, "======").bump([[a + 10, 23.4]], 1.3).row(a + 2, 26, "=====").row(a + 9, 28, "cccccc").row(a + 15, 30, "=======").row(a, 32, "===").seed(a + 1, 33).foe("wasp", a + 6, a + 14, 34, { amp: 1.6 }).tide(a, 11, 22, 19, 21, { x: a + 5, y: 14, w: 14, h: 5 }); a = m.land(9, 31); cap(9, 46); m.lamp(a + 3).row(a + 5, 34, "%W%"); a = m.land(2, 31); m.roof(a, a + 2, 37).box(a, 31, 2, 6, "E");
  // Sir Sprinkle.
  a = m.land(28, 26); m.roof(a, a + 28, 43).row(a + 5, 29, "===").row(a + 20, 29, "===").put(a + 13, 26, "S").row(a + 11, 33, "======"); m.boss = { shut: true, a, b: a + 28, y: 26, hops: true, kind: "icing", hp: 7, name: "Sir Sprinkle" }; const g = m.land(2, 26); m.roof(g, g + 2, 40).box(g, 26, 2, 14, "G"); a = m.land(28, 26); m.roof(a, a + 28, 44).jet("lift", a + 5, 26, 3, 10, 3.8, 0.6).row(a + 10, 32, "==").bell(a + 15); m.extra = { air: "cave" }; return m.done(71, "The Icing Castle", "truffle");
}

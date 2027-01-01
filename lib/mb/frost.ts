/**
 * lib/mb/frost.ts — World 4, the Snow Peaks, built again the way Worlds 1 to 3 were (Mikey, 30 Dec 2026: "keep working"). One great
 * idea for each place, in four steps: learn it somewhere safe, the same but harder, a surprise that changes it, one big finish.
 * The fifth place, the Great Snowball, is in moments.ts.
 *
 * New pieces (make.ts): spikes (giant icicles that drop and become the way on), rideOn("car") (a cable car), and gusts that wait
 * for a lever. A hang is a lump of ice on a chain here.
 */
import { Make, type Level } from "./make"; import { open } from "./openers"; import { pals } from "./kitchen";

/** 1 — slides: sit down and go, and at the end of each one is something to jump. */
export function snowfall(): Level {
  const m = new Make(56); open(m, "cliff", "row", { h: 5 }); let a = 0, b = 0;
  // Learn: one slide, and somebody at the bottom to knock over.
  m.rise(13); a = m.land(8); m.row(a + 2, 16, "o%o"); b = m.hill(4); m.trail(b, m.at); a = m.land(14); m.foe("chick", a + 3, a + 7, 4).foe("dozer", a + 8, a + 12, 4);
  // Harder: with snowballs on it, and off the end of it. Seed 1 is in the middle of the jump.
  m.rise(17); a = m.land(9); m.lamp(a + 3); b = m.hill(6); m.trail(b, m.at); a = m.land(4); m.spud(b + 1, a + 3, 1, 2, 6); m.hill(8, true); m.land(2); a = m.gap(8); m.arc(a, 11, 8, 1).seed(a + 4, 14); a = m.land(10, 6); m.lamp(a + 5).foe("burr", a + 7, a + 9, 6);
  m.top = 6; pals(m, 1);
  // The surprise: through the snow, and down inside the hill.
  m.rise(20); a = m.land(12); m.lamp(a + 2).row(a + 5, 23, "%F%"); a = m.land(12, 24); m.box(a + 2, 12, 9, 11, " ").row(a + 4, 23, "xxx").row(a + 5, 20, "d").row(a + 5, 17, "d"); m.top = 12; m.box(a + 11, 12, 1, 6, " "); b = m.hill(3, true); m.roof(b, m.at, 26); for (let x = b; x < m.at; x++) for (let y = 0; y < 26; y++) if (y > 11 - (x - b) + 6) m.put(x, y, "#"); m.trail(b, m.at); a = m.land(12, 3); m.roof(a, a + 12, 13).row(a + 3, 3, "ddd").foe("toad", a + 8, a + 8, 3).seed(a + 11, 9).row(a + 10, 8, "=="); a = m.land(9, 3); m.lamp(a + 4);
  // Finish: from the very top. Three jumps, and you never have to stop. Seed 3 over the last.
  a = m.land(10, 3); m.lift(a + 2, 3, 4, 0, 40, 9).arc(a + 3, 12, 1, 0).put(a + 3, 20, "d").put(a + 3, 28, "d").put(a + 3, 36, "d"); a = m.land(12, 43); m.lamp(a + 3, 43).row(a + 6, 46, "o%o"); for (const [h, g] of [[31, 7], [20, 8], [10, 9]] as const) { b = m.hill(h); m.trail(b, m.at); m.land(3); m.hill(h + 2, true); m.land(1); a = m.gap(g); m.arc(a, h + 5, g, 1); if (h === 10) m.seed(a + 4, h + 8); a = m.land(8, h + 1); if (h > 10) m.foe(h > 20 ? "chick" : "dozer", a + 5, a + 7, h + 1); }
  b = m.hill(4); m.trail(b, m.at); a = m.land(28); m.foe("dozer", a + 1, a + 5, 4).row(a + 7, 7, "==").row(a + 4, 10, "==").row(a + 8, 11, "=").bell(a + 11); m.extra = { air: "open" }; return m.done(40, "First Snow", "snow");
}

/** 2 — thin ice: it cracks when you stand on it, and there is a whole lake under it. */
export function lake(): Level {
  const m = new Make(34); open(m, "twin", "row", { h: 8 }); let a = 0;
  // Learn: keep moving. If you fall, it is only water.
  a = m.pool(26, 2, 8); m.row(a + 2, 8, "cccc").row(a + 9, 8, "cccc").row(a + 16, 8, "ccccc").row(a + 5, 4, "ddd").row(a + 14, 4, "ddd").arc(a + 3, 11, 18, 0); a = m.land(9, 8); m.lamp(a + 3).foe("chick", a + 5, a + 8, 8);
  // Harder: floes that climb, and fish that jump. Seed 1 is on the bottom, under the middle one.
  a = m.pool(36, 2, 8); m.row(a + 1, 8, "cccc").row(a + 8, 10, "cccc").row(a + 15, 12, "ccc").row(a + 21, 11, "ccc").row(a + 27, 9, "ccccc").box(a + 14, 2, 6, 3).box(a + 16, 2, 2, 2, " ").seed(a + 17, 5.6).foe("fin", a + 3, a + 12, 5).foe("fin", a + 20, a + 30, 5).foe("jelly", a + 12, a + 12, 3, { amp: 2.4 }).foe("moth", a + 14, a + 24, 16); a = m.land(9, 8); m.lamp(a + 3).row(a + 5, 11, "%K%");
  m.top = 8; pals(m, 5);
  // The surprise: solid ice at last. Slam through it, and swim.
  a = m.pool(60, 2, 9); m.box(a, 9, 60, 1).box(a, 5, 6, 4).row(a + 8, 9, "xxx").box(a + 56, 2, 4, 5); m.box(a + 20, 10, 2, 13).box(a + 16, 22, 6, 1); m.row(a + 50, 9, "xxx").gust(a + 14, 2, 34, 6, 4.5).box(a + 22, 2, 2, 3).box(a + 30, 6, 2, 3).box(a + 38, 2, 2, 3).row(a + 16, 5, "ddd").row(a + 25, 6, "ddd").row(a + 33, 3, "ddd").row(a + 41, 6, "ddd").foe("fin", a + 25, a + 29, 3).foe("jelly", a + 35, a + 35, 5, { amp: 2 }).foe("fin", a + 41, a + 48, 4).seed(a + 31, 3).foe("dozer", a + 26, a + 38, 10).foe("chick", a + 12, a + 18, 10); a = m.land(9, 10); m.lamp(a + 4).foe("burr", a + 6, a + 8, 10);
  // Finish: the whole lake is thin. Run, and do not look down. Seed 3 is over the highest part of it.
  a = m.pool(72, 2, 10); for (const [x, y, n] of [[1, 10, 9], [13, 11, 7], [23, 13, 7], [33, 15, 8], [44, 13, 7], [54, 11, 7], [64, 10, 7]] as const) m.row(a + x, y, "c".repeat(n)).arc(a + x + n, y + 3, 3, 1); m.seed(a + 37, 20).foe("fin", a + 5, a + 18, 6).foe("fin", a + 24, a + 38, 6).foe("fin", a + 44, a + 62, 6).foe("wasp", a + 20, a + 22, 16, { amp: 1.6 }).foe("moth", a + 40, a + 52, 19); a = m.land(26, 10); m.row(a + 1, 14, "===").row(a + 5, 17, "==").foe("dozer", a + 13, a + 17, 10).bell(a + 9); return m.done(41, "The Frozen Lake", "snow");
}

/** 3 — icicles: first they fall on you. Then you make them fall for you. */
export function icicles(): Level {
  const m = new Make(44); open(m, "shelf", "slant", { roof: 14 }); let a = 0; const cap = (n: number, y: number) => m.roof(m.at - n, m.at, y);
  // Learn: they shake first.
  a = m.land(24, 3); cap(24, 14); m.stamp(a + 7, 3, 1, 5, 4, 7, 2).stamp(a + 15, 3, 1, 5, 4, 7, 2).row(a + 3, 3, "ddd").row(a + 10, 3, "ddd"); a = m.land(9, 5); cap(9, 16); m.lamp(a + 4);
  // Harder: a row of them, one after another. Go with the wave. Seed 1 on the shelf above it.
  a = m.land(36, 5); cap(36, 20); m.stamp(a + 4, 5, 6, 5, 4.4, 7, 2).row(a + 1, 5, "dd").row(a + 7, 5, "d").row(a + 12, 5, "d").row(a + 17, 5, "d").row(a + 22, 5, "d").row(a + 27, 5, "d"); a = m.land(9, 5); cap(9, 20); m.row(a + 1, 8, "==").row(a - 4, 14, "===").seed(a - 3, 15).row(a + 3, 11, "==").foe("burr", a + 6, a + 8, 5); a = m.land(8, 5); cap(8, 18); m.lamp(a + 3);
  m.top = 5; a = m.at; pals(m, 7); m.roof(a, m.at, 20);
  // The surprise: nothing but a hole, and a lever. Down they come, and there is your way.
  a = m.land(9, 5); cap(9, 30); let L = m.pull("lever", a + 5, 5, 2); a = m.gap(38); cap(38, 34); m.spikes(L, 22, [[a + 3, 6, 3], [a + 10, 8, 3], [a + 17, 10, 3], [a + 24, 12, 3], [a + 31, 14, 3]]).arc(a + 6, 11, 4, 1).arc(a + 13, 13, 4, 1).arc(a + 20, 15, 4, 1).arc(a + 27, 17, 4, 1).row(a + 17, 14, "===").seed(a + 18, 15).foe("moth", a + 8, a + 22, 21); a = m.land(10, 16); cap(10, 32); m.lamp(a + 4).row(a + 6, 19, "%F%").foe("chick", a + 6, a + 9, 16);
  // Finish: again, and this time they climb, with the others still falling in between.
  a = m.land(8, 16); cap(8, 36); L = m.pull("lever", a + 4, 16, 2); a = m.gap(54); cap(54, 42); m.spikes(L, 18, [[a + 3, 17, 4], [a + 12, 19, 4], [a + 21, 21, 4], [a + 30, 23, 4], [a + 39, 21, 4], [a + 47, 19, 4]], 0.3).hang(a + 26, 39, 9, 3, 4, 0, 0.7).stamp(a + 13, 19.1, 1, 5, 4.6, 8, 2).stamp(a + 40, 21.1, 1, 5, 4.6, 8, 2).arc(a + 7, 22, 5, 1).arc(a + 16, 24, 5, 1).arc(a + 34, 27, 5, 1).arc(a + 43, 25, 4, 1).row(a + 30, 31, "===").seed(a + 31, 32).foe("wasp", a + 17, a + 20, 26, { amp: 1.6 }); a = m.land(26, 18); cap(26, 38); m.row(a + 1, 22, "==").row(a + 5, 24, "==").foe("dozer", a + 13, a + 17, 18).bell(a + 10); m.extra = { air: "cave" }; return m.done(42, "Icicle Hall", "ice");
}

/** 4 — cable cars: get in, and look after yourselves until you are across. */
export function cablecar(): Level {
  const m = new Make(56); open(m, "nook", "single", { h: 4 }); let a = 0; const from = (x: number, y: number, p: [number, number][]) => p.map(([q, r]) => [x + q, y + r] as [number, number]);
  // Learn: a short one. It waits for you.
  a = m.land(8, 4); a = m.gap(24); m.rideOn("car", from(a, 4, [[0, 0], [10, 4], [20, 6]]), 6).arc(a + 6, 10, 10, 1); a = m.land(10, 10); m.lamp(a + 3).foe("chick", a + 5, a + 9, 10).row(a + 5, 13, "%o%");
  // Harder: company on the way. Seed 1 hangs where you have to jump out of the car for it.
  a = m.gap(44); m.rideOn("car", from(a, 10, [[0, 0], [12, 6], [22, 5], [40, 12]]), 6.6).foe("moth", a + 10, a + 18, 18).foe("wasp", a + 22, a + 28, 18, { amp: 1.6 }).arc(a + 6, 16, 5, 1).arc(a + 31, 22, 7, 1).row(a + 18, 25, "===").put(a + 16, 21, "d").put(a + 17, 22, "d").seed(a + 23, 20); a = m.land(9, 22); m.lamp(a + 4).foe("burr", a + 6, a + 8, 22);
  m.top = 22; pals(m, 3);
  // The surprise: this one does not go all the way. Get into the next one, while they pass.
  a = m.gap(62); m.rideOn("car", from(a, 22, [[0, 0], [16, 7], [26, 7]]), 6.4).rideOn("car", from(a + 31, 27, [[0, 0], [12, -9], [27, -9]]), 7.4).foe("moth", a + 10, a + 18, 32).foe("wasp", a + 44, a + 50, 23, { amp: 1.8 }).arc(a + 8, 32, 6, 1).arc(a + 27, 33, 5, 1).arc(a + 40, 27, 6, 0).seed(a + 20, 34); a = m.land(10, 18); m.lamp(a + 4).row(a + 6, 21, "%K%").foe("dozer", a + 6, a + 9, 18);
  // Finish: over the top of the mountain, and then a very long way down. Seed 3 at the highest point.
  a = m.gap(96); m.rideOn("car", from(a, 18, [[0, 0], [10, 3], [24, 18], [34, 20], [42, 18], [58, -4], [70, -6], [78, -2], [92, -4]]), 9).seed(a + 36, 43).foe("moth", a + 10, a + 14, 26).foe("wasp", a + 28, a + 31, 41, { amp: 1 }).foe("moth", a + 40, a + 48, 40).foe("wasp", a + 62, a + 68, 18, { amp: 1.6 }).foe("moth", a + 78, a + 88, 21).arc(a + 14, 30, 5, 0).arc(a + 44, 36, 5, 0).arc(a + 66, 16, 7, 0).arc(a + 82, 20, 6, 1); a = m.land(28, 14); m.foe("chick", a + 14, a + 18, 14).row(a + 2, 18, "===").row(a + 6, 20, "==").bell(a + 11); m.extra = { air: "high" }; return m.done(43, "Cable Cars", "snow");
}

/** 6 — the crystal slide: down, and thrown up again. */
export function crystal(): Level {
  const m = new Make(56); open(m, "bank", "row", { h: 16, roof: 27 }); let a = 0, b = 0; const cap = (x: number, y: number) => m.roof(x, m.at, y);
  // Learn: slide in, fly out.
  b = m.at; b = m.hill(6, true); a = m.land(12); m.jet("lift", a + 8, 6, 3, 11, 4, 0.7).row(a + 9, 12, "d").row(a + 9, 14, "d").row(b + 3, 17, "d d d"); cap(b, 30); a = m.land(9, 16); cap(a, 30); m.lamp(a + 4);
  // Harder: from one to the next, over a hole. Seed 1 is behind the second.
  b = m.hill(8, true); m.trail(b, m.at); m.land(3); cap(b, 32); a = m.gap(30); cap(a, 36); m.row(a + 3, 7, "====").jet("lift", a + 4, 8, 2, 10, 4, 0.65).row(a + 11, 13, "====").jet("lift", a + 12, 14, 2, 10, 4, 0.65, 0.5).row(a + 19, 19, "=====").row(a + 11, 25, "===").seed(a + 12, 26).row(a + 26, 17, "===").foe("spider", a + 22, a + 22, 30, { amp: 5 }); a = m.land(9, 18); cap(a, 36); m.lamp(a + 4).foe("burr", a + 6, a + 8, 18);
  m.top = 18; a = m.at; pals(m, 2); m.roof(a, m.at, 36);
  // The surprise: the wall at the bottom is only ice. Come down fast and slam.
  a = m.land(8, 18); cap(a, 34); m.lamp(a + 4); b = m.hill(5, true); m.trail(b, m.at); cap(b, 34); a = m.land(16, 5); cap(a, 16); m.box(a + 7, 0, 6, 5, " ").box(a + 7, 0, 6, 1).row(a + 7, 4, "xxxxxx").row(a + 8, 1, "dddd"); m.box(a + 14, 5, 2, 11); m.box(a + 13, 1, 3, 3, " "); a = m.land(20, 1); m.roof(a, a + 20, 40).jet("lift", a + 3, 1, 3, 14, 4, 0.65).box(a + 7, 12, 5, 1).jet("lift", a + 8, 13, 3, 14, 4, 0.65, 0.4).box(a + 13, 24, 7, 1).box(a + 12, 1, 8, 8).box(a + 18, 9, 2, 16).seed(a + 16, 9).row(a + 4, 6, "d").row(a + 4, 9, "d").row(a + 9, 18, "d").row(a + 9, 21, "d").foe("moth", a + 2, a + 10, 20); a = m.land(9, 25); cap(a, 40); m.lamp(a + 4).row(a + 6, 28, "W");
  // Finish: the longest slide there is, and the crystals throw you over every hole in it.
  b = m.at; for (const h of [17, 10, 4]) { const s = m.hill(h, true); m.trail(s, m.at); m.land(3); a = m.gap(9); m.arc(a, h + 4, 9, 2); if (h === 10) m.row(a + 3, 16, "===").seed(a + 4, 17); a = m.land(7, h + 1); if (h > 4) m.foe("chick", a + 3, a + 6, h + 1); } cap(b, 38); a = m.land(28, 5); cap(a, 34); m.jet("lift", a + 4, 5, 3, 12, 4, 0.6).row(a + 9, 14, "==").foe("dozer", a + 15, a + 19, 5).bell(a + 13); m.extra = { air: "cave" }; return m.done(45, "The Crystal Slide", "ice");
}

/** 7 — the blizzard: it blows the wrong way. Until you turn it round. */
export function blizzard(): Level {
  const m = new Make(56); open(m, "stones", "single"); let a = 0, b = 0;
  // Learn: against it. Down when it blows, on when it rests.
  a = m.land(28, 4); m.gust(a + 2, 4, 26, 16, -8, 4.6, 0.45).row(a + 5, 4, "d d d d d d d d").box(a + 12, 4, 2, 2).box(a + 21, 4, 2, 2).foe("chick", a + 15, a + 19, 4); a = m.land(9, 4); m.lamp(a + 4);
  // Harder: up the ridge into it, with snowballs coming the same way. Seed 1 in the shelter.
  b = m.hill(12); a = m.land(8); m.gust(b, 4, m.at - b, 26, -6.5, 5, 0.42).spud(b + 1, a + 5, -1, 2, 5.5).trail(b, a); a = m.land(12, 12); m.box(a + 2, 8, 8, 3, " ").row(a + 3, 11, "xx").seed(a + 8, 8).foe("dozer", a + 6, a + 11, 12); a = m.land(9, 12); m.lamp(a + 4).row(a + 6, 15, "F");
  m.top = 12; pals(m, 6);
  // The surprise: a hole nobody can jump against this wind. There is a lever on the mast.
  a = m.land(22, 12); m.row(a + 6, 15, "===").row(a + 10, 18, "===").row(a + 5, 21, "====").row(a + 11, 24, "=====").lamp(a + 1); const L = m.pull("lever", a + 13, 25, 2); m.foe("moth", a + 3, a + 12, 27).row(a + 7, 16, "d").row(a + 11, 19, "d").row(a + 6, 22, "d"); a = m.gap(44); m.gust(a - 2, 6, 46, 40, 9, 4, 1, 0, L).row(a + 14, 11, "====").row(a + 29, 11, "====").arc(a + 2, 15, 11, 1).arc(a + 19, 15, 9, 1).arc(a + 34, 14, 9, 1).foe("wasp", a + 21, a + 26, 12, { amp: 1.6 }).row(a + 15, 15, "===").seed(a + 16, 16); a = m.land(10, 11); m.lamp(a + 4).row(a + 6, 14, "%K%").foe("burr", a + 7, a + 9, 11);
  // Finish: now it is behind you. Over the ridge, on warm air and cold, without touching the ground. Seed 3 up high.
  m.rise(20); a = m.land(8); m.lamp(a + 3); a = m.gap(66); m.gust(a - 2, 3, 70, 44, 8.5).row(a + 16, 17, "====").wind(a + 27, 5, 5, 19).row(a + 40, 18, "====").wind(a + 51, 5, 5, 15).arc(a + 2, 24, 13, 1).arc(a + 20, 21, 7, 1).arc(a + 32, 25, 8, 0).arc(a + 44, 22, 7, 1).seed(a + 36, 25).foe("moth", a + 18, a + 25, 26).foe("wasp", a + 41, a + 47, 25, { amp: 2 }); b = m.land(9, 12); m.hill(6); a = m.land(28); m.foe("chick", a + 1, a + 5, 6).wind(a + 9, 6, 3, 9).row(a + 13, 13, "==").bell(a + 17); m.extra = { storm: true, air: "storm" }; return m.done(46, "Blizzard Ridge", "snow");
}

/** 8 — the Frost Palace: everything the mountains have taught you, then King Slush. */
export function frostpalace(): Level {
  const m = new Make(52); open(m, "pillar", "slant", { roof: 14 }); let a = 0, b = 0; const cap = (n: number, y: number) => m.roof(m.at - n, m.at, y);
  // Thin ice under falling ice.
  a = m.land(12, 4); cap(12, 18); a = m.gap(26); cap(26, 20); m.row(a + 1, 5, "cccc").row(a + 8, 7, "cccc").row(a + 15, 8, "cccc").row(a + 22, 8, "===").stamp(a + 9, 8.1, 1, 5, 4, 6, 2).arc(a + 5, 9, 4, 1).arc(a + 12, 11, 4, 1).row(a + 15, 14, "===").seed(a + 16, 15).row(a + 21, 11, "=="); a = m.land(9, 8); cap(9, 22); m.lamp(a + 4).foe("burr", a + 6, a + 8, 8);
  // The lever, and the great icicles.
  a = m.land(8, 8); cap(8, 30); const L = m.pull("lever", a + 4, 8, 2); a = m.gap(32); cap(32, 38); m.spikes(L, 20, [[a + 3, 9, 3], [a + 10, 12, 3], [a + 17, 15, 3], [a + 24, 18, 3]]).hang(a + 21, 34, 7, 3, 4, 0, 0.6).arc(a + 6, 14, 4, 1).arc(a + 13, 17, 4, 1).row(a + 10, 19, "===").seed(a + 11, 20).foe("moth", a + 6, a + 16, 22); a = m.land(9, 20); cap(9, 36); m.lamp(a + 4).row(a + 6, 23, "F");
  // Up through the palace in its own car, and then all the way down its great slide.
  a = m.gap(38); cap(38, 48); m.rideOn("car", [[a, 20], [a + 12, 24], [a + 20, 33], [a + 34, 35]], 7).foe("moth", a + 6, a + 12, 30).foe("wasp", a + 24, a + 28, 41, { amp: 1.4 }).arc(a + 8, 28, 5, 1).arc(a + 25, 38, 6, 0); a = m.land(9, 35); cap(9, 48); m.lamp(a + 4); b = m.at; const s = m.hill(24, true); m.trail(s, m.at); m.land(3); a = m.gap(8); m.arc(a, 28, 8, 1).seed(a + 4, 30); m.roof(b, m.at, 46); a = m.land(9, 22); cap(9, 36); m.lamp(a + 3).row(a + 5, 25, "%W%");
  a = m.land(2, 22); m.roof(a, a + 2, 28).box(a, 22, 2, 6, "E"); a = m.land(28, 18); m.roof(a, a + 28, 33).row(a + 6, 21, "===").row(a + 19, 21, "===").row(a + 12, 23, "===="); m.boss = { shut: true, a, b: a + 28, y: 18, hops: true, hp: 6, name: "King Slush", kind: "slush" }; const g = m.land(2, 18); m.roof(g, g + 2, 30).box(g, 18, 2, 12, "G"); a = m.land(26, 18); m.roof(a, a + 26, 36).stamp(a + 5, 18, 1, 5, 3.2, 6, 3).row(a + 3, 24, "==").row(a + 9, 25, "==").bell(a + 13); m.extra = { air: "cave" }; return m.done(47, "The Frost Palace", "ice");
}

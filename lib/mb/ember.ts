/**
 * lib/mb/ember.ts — World 2, Ember Mountain, built again the way World 1 was (Mikey, 30 Dec 2026: "keep working"). One great idea
 * for each place, in four steps: learn it somewhere safe, the same but harder, a surprise that changes it, one big finish.
 * The third place, the mine carts, is in moments.ts. The last one, before the boss, asks for every idea once more.
 *
 * New pieces (make.ts): sea (lava that comes in and goes out), float (slabs that rise with it), cap (a stone lid on a geyser),
 * gust (wind that pushes you along), hang (rocks on chains that you ride), lit (a dark place that you light up).
 */
import { Make, type Level } from "./make"; import { open } from "./openers"; import { pals } from "./kitchen";
type Rock = [number, number, number];
/** A shore n long: its floor, how high the lava comes, and the rocks that stay dry ([where, how wide, how high]). */
const shore = (m: Make, n: number, floor: number, high: number, every: number, rocks: Rock[], phase = 0) => { const a = m.land(n, floor); m.sea(a, n, floor - 1.2, high - floor + 1.2, every, phase); for (const [x, w, h] of rocks) m.box(a + x, floor, w, h - floor); return a; };

/** 1 — the lava comes in and goes out like the sea. Cross while it is out; then find out what it can carry. */
export function cinder(): Level {
  const m = new Make(34); open(m, "posts", "split"); let a = 0, b = 0;
  // Learn: a small shore with a dry rock half way.
  m.rise(8); a = m.land(9, 8); m.foe("cinder", a + 3, a + 7, 8); a = shore(m, 15, 4, 6.6, 7, [[6, 3, 8]]); m.row(a + 1, 4, "d d d").row(a + 10, 4, "d d d").row(a + 6, 11, "o%o"); a = m.land(11, 8); m.lamp(a + 2).foe("dozer", a + 5, a + 9, 8);
  // Harder: fewer rocks, and somebody lives down there. Seed 1 lies in a hole that is only dry for a moment.
  a = shore(m, 30, 5, 8, 7, [[7, 2, 9], [16, 2, 9], [23, 3, 10]], 0.3); m.foe("cinder", a + 9, a + 14, 5).row(a + 2, 5, "d d").row(a + 18, 5, "d d"); m.box(a + 11, 3, 3, 2, " ").seed(a + 12, 3); m.hots[m.hots.length - 1].y = 2.2; m.hots[m.hots.length - 1].sea!.up = 5.8; m.row(a + 23, 13, "%F%"); a = m.land(9, 10); m.lamp(a + 3); b = m.rise(6); m.trail(b, m.at); m.top = 6; pals(m, 3);
  // The surprise: it goes out a very long way. Run for it, before it comes back.
  m.rise(9); a = m.land(8, 9); m.lamp(a + 3); a = shore(m, 46, 5, 8.4, 13, [[20, 3, 9]]); for (let x = 2; x < 44; x += 3) if (x < 18 || x > 23) m.put(a + x, 5, "d"); m.foe("cinder", a + 10, a + 15, 5).foe("cinder", a + 28, a + 34, 5).foe("moth", a + 24, a + 36, 11).row(a + 34, 9, "===").row(a + 38, 12, "===").seed(a + 39, 13); a = m.land(10, 9); m.lamp(a + 4).foe("burr", a + 6, a + 8, 9);
  // And then it helps: slabs that float up with it, to where nobody can jump.
  a = shore(m, 26, 4, 13, 9, [[24, 2, 14]]); m.float(a + 2, 4, 4.5).float(a + 10, 4, 4.5).float(a + 18, 4, 4.5).arc(a + 6, 15, 4, 0).arc(a + 14, 15, 4, 0); a = m.land(9, 16); m.lamp(a + 4, 16).row(a + 6, 19, "%W%");
  // Finish: floating all the way, one wave after another. Seed 3 is over the highest of them.
  a = shore(m, 44, 6, 18, 10, [[16, 3, 16], [32, 3, 18]]); m.float(a + 2, 4, 6.5).float(a + 9, 4, 6.5).float(a + 21, 4, 6.5).float(a + 27, 3, 6.5).float(a + 37, 4, 6.5).foe("moth", a + 5, a + 13, 22).foe("wasp", a + 21, a + 29, 22, { amp: 1.6 }).row(a + 23, 23, "===").seed(a + 24, 24).arc(a + 6, 20, 5, 1).arc(a + 12, 20, 4, 1); a = m.land(26, 16); m.row(a + 1, 19, "===").row(a + 4, 22, "===").foe("cinder", a + 11, a + 15, 16).bell(a + 9); m.extra = { air: "fire" }; return m.done(24, "Cinder Shore", "hearth");
}

/** 2 — geysers with stone lids: stand on one and wait. */
export function geysers(): Level {
  const m = new Make(46); open(m, "pillar", "chime"); let a = 0;
  // Learn: one lid, one wall.
  a = m.land(10, 3); m.cap(a + 6, 3, 7, 5, 0.5).row(a + 6, 12, "ddd"); a = m.land(12, 10); m.foe("dozer", a + 4, a + 9, 10).row(a + 5, 13, "%W%"); a = m.land(9, 3); m.jet("burn", a + 4, 3, 1, 5, 3.2, 0.4).row(a + 1, 3, "d d"); m.lamp(a + 7);
  // Harder: from lid to lid. Seed 1 is one good jump off the top of the second.
  a = m.hot(30, 2); m.cap(a + 2, 3, 5, 4.6, 0.5).cap(a + 9, 4, 6, 4.6, 0.5, 0.5).cap(a + 16, 5, 6, 4.6, 0.5).cap(a + 23, 7, 5, 4.6, 0.5, 0.5, 4).row(a + 9, 15, "===").seed(a + 10, 16).arc(a + 5, 11, 4, 1).arc(a + 12, 13, 4, 1).jet("burn", a + 21, 3, 1, 9, 4.6, 0.32, 0.1); a = m.land(10, 11); m.lamp(a + 3, 11).foe("cinder", a + 5, a + 8, 11);
  m.top = 11; pals(m, 6);
  // The surprise: it was not only the lids. The whole field goes up, and everybody on it.
  a = m.land(4, 11); a = m.hot(16, 3); m.cap(a + 1, 10, 15, 9, 0.55, 0, 14).row(a + 3, 28, "ddddddddd"); a = m.land(12, 26); m.lamp(a + 3, 26).row(a + 6, 29, "%F%").foe("burr", a + 6, a + 10, 26);
  // The high road: quick little lids, with flames in between. Seed 2 is back over the field.
  m.row(a - 6, 30, "====").seed(a - 5, 31); a = m.hot(32, 12); m.cap(a + 1, 22, 5, 3.6, 0.5).jet("burn", a + 6, 13, 1, 15, 3.6, 0.35, 0.5).cap(a + 9, 22, 6, 3.6, 0.5, 0.25).cap(a + 16, 21, 7, 3.6, 0.5, 0.5).jet("burn", a + 21, 13, 1, 15, 3.6, 0.35).cap(a + 25, 21, 8, 3.6, 0.5, 0.75, 4).arc(a + 12, 29, 4, 1); a = m.land(10, 28); m.lamp(a + 3, 28).foe("cinder", a + 5, a + 8, 28).row(a + 5, 31, "%o%");
  // Finish: all the way down, and one last great one up to the bell. Seed 3 is over the last lid of all.
  a = m.hot(38, 4); m.row(a + 1, 24, "====").row(a + 7, 19, "====").jet("burn", a + 12, 5, 1, 19, 3.6, 0.35).row(a + 14, 14, "=====").cap(a + 21, 9, 11, 5, 0.5).foe("wasp", a + 16, a + 26, 19, { amp: 2 }).cap(a + 28, 12, 10, 5, 0.5, 0.45, 4).row(a + 28, 27, "====").seed(a + 29, 28).arc(a + 24, 22, 5, 1).jet("burn", a + 26, 5, 1, 7, 3, 0.4); a = m.land(28, 20); m.cap(a + 3, 20, 5, 4.6, 0.5).bell(a + 10); m.extra = { air: "fire" }; m.mood("high", a - 130, 24, 100, 24); return m.done(25, "Geyser Field", "hearth");
}

/** 4 — the wind in the gorge. With you, you fly; against you, get down. */
export function gorge(): Level {
  const m = new Make(40); open(m, "stones", "wide"); let a = 0;
  // Learn: one long jump that the wind makes for you.
  a = m.land(12, 6); m.lamp(a + 9); a = m.hot(11, 1.4); m.gust(a - 3, 4, 15, 14, 5.5).arc(a, 9, 11, 1); a = m.land(12, 6); m.foe("cinder", a + 5, a + 10, 6).row(a + 6, 9, "%o%");
  // Harder: it comes and goes. And the other way: duck, and it cannot push you.
  a = m.hot(15, 1.4); m.gust(a - 3, 4, 20, 16, 7, 4.5, 0.55).arc(a + 1, 10, 13, 1); a = m.land(10, 6); m.lamp(a + 4); a = m.land(26, 6); m.gust(a, 5, 26, 18, -9, 4.4, 0.5).row(a + 5, 6, "d d d").box(a + 11, 6, 2, 2).row(a + 13, 6, "^^").box(a + 19, 6, 2, 3).row(a + 21, 6, "^^").foe("wasp", a + 6, a + 16, 12, { amp: 2 }).row(a + 1, 10, "===").row(a + 7, 13, "===").seed(a + 8, 14); a = m.land(9, 6); m.lamp(a + 4);
  m.top = 6; pals(m, 1);
  // Up on warm air, and across on cold.
  a = m.hot(34, 1.4); m.wind(a + 2, 2, 3, 14).gust(a + 5, 9, 12, 12, 7).row(a + 15, 12, "====").wind(a + 20, 2, 3, 19).gust(a + 23, 14, 11, 14, 7).arc(a + 6, 15, 8, 0).arc(a + 24, 20, 8, 0).foe("wasp", a + 9, a + 13, 11, { amp: 2 }).row(a + 25, 20, "===").seed(a + 26, 21); a = m.land(10, 15); m.lamp(a + 3, 15).row(a + 6, 18, "W");
  // The surprise: it turns. First one way, then the other.
  a = m.hot(40, 3); m.gust(a, 8, 40, 20, 7, 6, 0.46).gust(a, 8, 40, 20, -7, 6, 0.46, 0.5).row(a + 7, 15, "====").row(a + 18, 17, "====").row(a + 29, 15, "====").arc(a + 11, 20, 7, 1).arc(a + 22, 21, 7, 1).foe("moth", a + 12, a + 27, 23); a = m.land(10, 16); m.lamp(a + 4, 16).foe("burr", a + 6, a + 8, 16);
  // Finish: the whole gorge in one flight. Seed 3 is for those who stay high.
  m.rise(22); a = m.land(8, 22); m.lamp(a + 3, 22).row(a + 4, 25, "%F%"); a = m.hot(64, 2); m.gust(a - 2, 3, 67, 34, 9).row(a + 16, 17, "===").wind(a + 28, 3, 4, 17).row(a + 40, 15, "===").wind(a + 50, 3, 4, 14).arc(a + 2, 25, 13, 1).arc(a + 20, 21, 8, 1).arc(a + 33, 21, 7, 0).arc(a + 44, 19, 6, 1).seed(a + 36, 21).foe("wasp", a + 21, a + 26, 25, { amp: 2 }).foe("moth", a + 42, a + 50, 24); a = m.land(28, 8); m.wind(a + 4, 8, 3, 9).foe("cinder", a + 14, a + 18, 8).bell(a + 10); m.extra = { air: "fire" }; m.mood("high", a - 70, 14, 74, 26); return m.done(27, "Firewind Gorge", "hearth");
}

/** 5 — crystals that sing: tread on one and it builds you a way, for a few seconds. */
export function crystals(): Level {
  const m = new Make(56); open(m, "nook", "row", { roof: 18 }); let a = 0; const cap = (n: number, y: number) => m.roof(m.at - n, m.at, y);
  // Learn: one crystal, one bridge.
  a = m.land(8, 3); cap(8, 17); m.lamp(a + 2); a = m.hot(12); cap(12, 17); m.plate(a - 2, 3, 7, [[a, 2, 12]]).arc(a + 1, 5, 10, 0); a = m.land(10, 3); cap(10, 17); m.foe("dozer", a + 4, a + 8, 3).row(a + 4, 6, "o%o");
  // Harder: the way one of them builds ends at the next. Seed 1 is off to the side of the second.
  a = m.hot(34); cap(34, 22); m.plate(a - 2, 3, 7, [[a + 1, 4, 3], [a + 6, 6, 3]]).box(a + 11, 0, 4, 8).plate(a + 12, 8, 8, [[a + 17, 9, 3], [a + 22, 8, 3], [a + 12, 12, 2], [a + 8, 15, 3]]).seed(a + 9, 17).box(a + 27, 0, 3, 7).row(a + 30, 7, "==").foe("moth", a + 16, a + 25, 13).foe("spark", a + 4, a + 4, 1, { amp: 8 }); a = m.land(9, 8); cap(9, 20); m.lamp(a + 4, 8);
  m.top = 8; a = m.land(19, 8); cap(19, 24); m.at -= 19; pals(m, 7);
  // The surprise: this one builds the way up, and wakes the mountain. Do not look down.
  a = m.land(18, 5); m.roof(a, a + 18, 48); m.box(a + 16, 5, 2, 27); m.plate(a + 8, 5, 26, [[a + 1, 8, 4], [a + 8, 11, 4], [a + 2, 14, 4], [a + 9, 17, 4], [a + 2, 20, 4], [a + 9, 23, 4], [a + 2, 26, 4], [a + 9, 29, 4]]).tide(a, 5, 16, 22, 24, { x: a + 7, y: 8, w: 9, h: 6 }).row(a + 2, 15, "d d").row(a + 10, 18, "d d").row(a + 3, 21, "d d").row(a + 10, 24, "d d").row(a, 24, "==").seed(a, 25); a = m.land(10, 32); cap(10, 46); m.lamp(a + 4, 32).row(a + 6, 35, "W");
  // Up here two of them share one gap: the second has to be trodden on in the air.
  a = m.hot(30, 20); cap(30, 50); m.plate(a - 2, 32, 9, [[a + 1, 32, 3], [a + 7, 33, 3], [a + 13, 34, 3]]).box(a + 18, 20, 3, 14).plate(a + 19, 34, 6, [[a + 23, 34, 2], [a + 27, 33, 2]]).foe("moth", a + 4, a + 12, 39).swing(a + 11, 45, 7.6, 3); a = m.land(9, 33); cap(9, 50); m.lamp(a + 4, 33).foe("cinder", a + 6, a + 8, 33);
  // Finish: one crystal, one long bridge that breaks up behind you, all the way to the bell. Seed 3 hangs over the middle.
  a = m.hot(46, 20); cap(46, 52); const way: Rock[] = []; for (let i = 0; i < 9; i++) way.push([a + 1 + i * 5, 32 - (i > 4 ? i - 4 : 0) + (i % 2), 4]); m.plate(a - 2, 33, 8.5, way.map(([x, y, n]) => [x, y, n])).seed(a + 23, 38).foe("spark", a + 15, a + 15, 20, { amp: 9 }).foe("spark", a + 35, a + 35, 20, { amp: 8 }).foe("moth", a + 18, a + 28, 41); for (const [x, y] of way) m.row(x + 1, y + 2, "dd"); a = m.land(27, 28); cap(27, 48); m.row(a + 1, 31, "==").row(a + 4, 34, "==").bell(a + 9, 28); m.extra = { air: "fire" }; return m.done(28, "The Crystal Shaft", "flue");
}

/** 6 — pitch dark, until somebody finds the lever. */
export function dark(): Level {
  const m = new Make(36); open(m, "dip", "single", { roof: 14 }); let a = 0; const cap = (n: number, y: number) => m.roof(m.at - n, m.at, y);
  // Learn: follow the drops. You see what is near you and nothing else.
  a = m.land(12, 3); cap(12, 15); m.row(a + 2, 3, "d d d d").foe("cinder", a + 6, a + 10, 3); a = m.gap(8); cap(8, 15); m.row(a + 2, 3, "====").arc(a, 6, 8, 1); a = m.land(9, 5); cap(9, 15); m.lamp(a + 4);
  // Harder: low roofs, things on threads, and holes. Seed 1 is up where the drops do not go.
  a = m.land(16, 5); cap(16, 20); m.row(a + 4, 5, "^^").row(a + 10, 5, "^^").foe("spider", a + 8, a + 8, 18, { amp: 6 }).row(a + 1, 9, "===").row(a + 6, 12, "===").row(a + 11, 15, "===").seed(a + 12, 16); a = m.gap(17); cap(17, 17); m.row(a + 1, 5, "===").row(a + 7, 6, "===").row(a + 13, 5, "===").foe("spider", a + 5, a + 5, 15, { amp: 6 }).foe("moth", a + 7, a + 14, 11); a = m.land(9, 5); cap(9, 16); m.lamp(a + 4); a = m.land(14, 5); cap(14, 18); m.box(a + 3, 7, 3, 8).box(a + 9, 5, 2, 4).foe("toad", a + 12, a + 12, 5).row(a + 7, 5, "d");
  // The surprise: the lever. And now you can see where you have been standing.
  a = m.land(10, 5); cap(10, 20); m.lamp(a + 1); const L = m.pull("lever", a + 5, 5, 2); m.door(L, a + 9, 5, 1, 15); m.row(a + 2, 5, "d d");
  m.top = 5; a = m.land(19, 5); cap(19, 32); m.at -= 19; pals(m, 4);
  // In the light: a hall so big that you can see the end of it from the start, and everything that lives there.
  a = m.gap(48); cap(48, 34); m.row(a + 2, 6, "====").row(a + 9, 9, "====").row(a + 2, 12, "====").row(a + 9, 15, "=====").foe("moth", a + 3, a + 12, 19).swing(a + 17, 28, 9, 3.4).row(a + 19, 15, "===").wheel(a + 30, 14, 5, 4, 3, 12).foe("spider", a + 24, a + 24, 32, { amp: 8 }).row(a + 38, 17, "=====").foe("cinder", a + 39, a + 41, 18).row(a + 28, 21, "=====").seed(a + 30, 22).arc(a + 13, 19, 6, 1); a = m.land(10, 18); cap(10, 33); m.lamp(a + 4, 18).row(a + 6, 21, "%F%");
  // Finish: down the long bright slope with everybody awake.
  a = m.rise(6); m.trail(a, m.at); for (let x = a; x < m.at; x++) m.roof(x, x + 1, 32); a = m.land(12, 6); cap(12, 30); m.foe("dozer", a + 1, a + 4, 6).foe("cinder", a + 4, a + 7, 6).foe("dozer", a + 7, a + 10, 6); a = m.gap(24); cap(24, 28); m.row(a + 1, 7, "cccc").row(a + 7, 9, "cccc").row(a + 13, 9, "cccc").row(a + 19, 8, "cccc").foe("spider", a + 6, a + 6, 26, { amp: 7 }).foe("spider", a + 18, a + 18, 26, { amp: 7 }).row(a + 11, 14, "===").seed(a + 12, 15); a = m.land(28, 6); cap(28, 26); m.row(a + 2, 9, "===").row(a + 6, 12, "===").foe("burr", a + 14, a + 18, 6).bell(a + 11); m.extra = { air: "cave", dark: true, lit: L }; return m.done(29, "The Dark Crystals", "flue");
}

/** 7 — rocks on chains. Ride them, and let go at the top of the swing. */
export function rocks(): Level {
  const m = new Make(44); open(m, "shelf", "single", { h: 5 }); let a = 0;
  // Learn: one big slow rock over a small gap.
  a = m.gap(14); m.hang(a + 7, 15, 10, 4, 5).arc(a + 3, 8, 8, 0); a = m.land(12, 6); m.lamp(a + 3).foe("dozer", a + 6, a + 10, 6).row(a + 7, 9, "%o%");
  // Harder: from one to the next. Seed 1 is under the ledge between them.
  a = m.gap(36); m.hang(a + 7, 18, 11, 3, 4.6).hang(a + 18, 19, 11, 3, 4.6, 0.5).row(a + 25, 9, "===").hang(a + 31, 19, 9, 3, 4).arc(a + 11, 11, 4, 1).row(a + 11, 3, "===").seed(a + 12, 4).put(a + 13, 4, "S").foe("moth", a + 15, a + 23, 15); a = m.land(10, 10); m.lamp(a + 3, 10).foe("cinder", a + 5, a + 8, 10);
  m.top = 10; pals(m, 5);
  // The surprise: a giant. Hold on to the end of the swing and jump: it throws you further than any run.
  a = m.gap(34); m.hang(a + 12, 28, 18, 4, 6.4, 0, 0.85).arc(a + 25, 18, 7, 1).row(a + 14, 16, "===").seed(a + 15, 17); a = m.land(12, 13); m.lamp(a + 4, 13).row(a + 6, 16, "oWo").foe("burr", a + 8, a + 10, 13);
  // Rocks that carry you, and weights that do not.
  a = m.gap(34); m.hang(a + 6, 25, 11, 3, 4.6).swing(a + 12, 25, 7, 3).hang(a + 18, 26, 11, 3, 4.6, 0.5).swing(a + 24, 26, 7, 3, 0.5).hang(a + 29, 26, 10, 3, 4.6); a = m.land(10, 16); m.lamp(a + 4, 16).foe("cinder", a + 6, a + 8, 16);
  // Finish: three giants, each higher than the last.
  a = m.gap(66); m.hang(a + 11, 33, 17, 4, 6.4, 0, 0.8).row(a + 22, 19, "===").hang(a + 33, 38, 18, 4, 6.4, 0.5, 0.8).row(a + 43, 23, "=====").lamp(a + 45, 24).hang(a + 54, 41, 17, 4, 6.4, 0, 0.8).arc(a + 25, 24, 4, 1).arc(a + 46, 28, 4, 1).row(a + 32, 28, "===").seed(a + 33, 29).foe("moth", a + 20, a + 30, 30).foe("wasp", a + 41, a + 47, 31, { amp: 2 }); a = m.land(28, 25); m.row(a + 1, 28, "===").row(a + 5, 31, "===").foe("dozer", a + 13, a + 17, 25).bell(a + 10); m.extra = { air: "open" }; return m.done(30, "The Swinging Rocks", "hearth");
}

/** 8 — the top of the mountain: everything it has taught you, once more, and then the flying teapot. */
export function peak(): Level {
  const m = new Make(46); open(m, "twin", "double", { roof: 14 }); let a = 0; const cap = (n: number, y: number) => m.roof(m.at - n, m.at, y);
  // The shore.
  m.rise(7); for (let x = m.at - 12; x < m.at; x++) m.roof(x, x + 1, 18); a = m.land(6, 7); cap(6, 18); a = shore(m, 20, 4, 7, 7, [[8, 3, 8]]); cap(20, 18); m.float(a + 14, 4, 4.5).foe("cinder", a + 2, a + 6, 4).row(a + 8, 11, "%o%"); a = m.land(10, 9); cap(10, 19); m.lamp(a + 4, 9).foe("dozer", a + 6, a + 8, 9);
  // The lids. Seed 1 over the tall one.
  a = m.hot(22, 3); cap(22, 28); m.cap(a + 2, 6, 5, 4.4, 0.5).jet("burn", a + 7, 4, 1, 12, 4.4, 0.35, 0.4).cap(a + 10, 7, 8, 4.4, 0.5, 0.5).cap(a + 16, 9, 6, 4.4, 0.5, 0, 4).row(a + 10, 20, "===").seed(a + 11, 21); a = m.land(9, 14); cap(9, 27); m.lamp(a + 4, 14);
  // The chains, with the wind behind you. Seed 2 for whoever lets it carry them.
  a = m.hot(36, 4); cap(36, 38); m.hang(a + 8, 27, 12, 3, 4.6).swing(a + 15, 28, 7, 3).row(a + 17, 15, "===").gust(a + 17, 14, 19, 14, 7, 4.5, 0.6).seed(a + 28, 19).arc(a + 21, 19, 10, 1); a = m.land(9, 15); cap(9, 30); m.lamp(a + 4, 15).row(a + 5, 18, "BWB");
  // The crystal, and the mountain waking up under it. Seed 3 on the way.
  a = m.land(18, 8); m.roof(a, a + 18, 43); m.box(a + 16, 8, 2, 23); m.plate(a + 8, 8, 24, [[a + 1, 11, 4], [a + 8, 14, 4], [a + 2, 17, 4], [a + 9, 20, 4], [a + 2, 23, 4], [a + 9, 26, 4]]).row(a + 3, 29, "====").tide(a, 8, 16, 19, 21, { x: a + 7, y: 11, w: 9, h: 5 }).row(a, 26, "=").seed(a, 27).swing(a + 8, 40, 7, 3); a = m.land(12, 31); m.roof(a, a + 12, 43).lamp(a + 3, 31).row(a + 6, 34, "BWB");
  // The teapot.
  a = m.land(2, 31); m.roof(a, a + 2, 37).box(a, 31, 2, 6, "E"); a = m.land(30, 24); m.row(a + 6, 27, "===").row(a + 21, 27, "==="); m.boss = { shut: true, a, b: a + 30, y: 24, hops: false, kind: "teapot", hp: 6, name: "Pilfer's Teapot" }; const g = m.land(2, 24); m.box(g, 24, 2, 14, "G"); a = m.land(30, 24); m.wind(a + 2, 24, 3, 9).row(a + 7, 30, "cc").hang(a + 9, 43, 9, 3, 4).row(a + 14, 31, "cc").foe("wasp", a + 13, a + 17, 36, { amp: 2 }).bell(a + 19, 24); m.extra = { air: "high" }; m.mood("fire", 0, 0, 120, 46); return m.done(31, "Pilfer's Peak", "hearth");
}

/**
 * lib/mb/sands.ts — World 3, the Sunny Isles, built again the way Worlds 1 and 2 were (Mikey, 30 Dec 2026: "keep working"). One
 * great idea for each place, in four steps: learn it somewhere safe, the same but harder, a surprise that changes it, one big
 * finish. The second place, the turtle, is in moments.ts.
 *
 * Pieces: gust under water is a current; flood fills a room; warm winds that come and go, or start with a lever; the lighthouse
 * is dark until you light it (lit).
 */
import { Make, type Level } from "./make"; import { open } from "./openers"; import { pals } from "./kitchen";

/** 1 — springs: higher, further, and at last from one to the next right across the sea. */
export function beach(): Level {
  const m = new Make(48); open(m, "dip", "slant"); let a = 0;
  // Learn: one spring, one high dune.
  a = m.land(12, 3); m.put(a + 6, 3, "S").row(a + 6, 6, "d").row(a + 6, 8, "d"); a = m.land(12, 10); m.foe("chick", a + 4, a + 9, 10).row(a + 5, 13, "o%o"); m.rise(4); a = m.land(9); m.lamp(a + 3).foe("dozer", a + 5, a + 8, 4);
  // Harder: out over the water. Each one stands on a rock of its own.
  a = m.gap(38); for (const [x, h] of [[4, 4], [13, 5], [22, 6], [31, 7]] as const) m.box(a + x, 0, 3, h).put(a + x + 1, h, "S").arc(a + x + 4, h + 8, 4, 1); m.row(a + 16, 15, "===").seed(a + 17, 16).foe("moth", a + 7, a + 12, 14); a = m.land(9, 8); m.lamp(a + 4).foe("burr", a + 6, a + 8, 8);
  m.top = 8; pals(m, 3);
  // The surprise: the way on is under your feet. Slam through, and what waits down there throws you into the sky.
  a = m.land(22, 9); m.box(a + 4, 3, 14, 5, " ").row(a + 8, 8, "xxx").put(a + 9, 3, "S").seed(a + 16, 3).row(a + 12, 3, "ddd").foe("chick", a + 13, a + 15, 3); m.box(a + 19, 9, 3, 9);
  // Up from spring to spring.
  m.row(a + 1, 16, "====").put(a + 2, 17, "S").row(a + 7, 24, "=====").put(a + 10, 25, "S").row(a + 7, 25, "dd").row(a + 14, 33, "======").row(a + 15, 34, "%F%").foe("wasp", a + 2, a + 6, 27, { amp: 2 }); a = m.land(10, 28); m.lamp(a + 4, 28).foe("dozer", a + 6, a + 9, 28);
  // Finish: all the way down, bounce by bounce, on rocks no wider than you are. Seed 3 hangs over the longest one.
  a = m.gap(74); const R = [[6, 20], [16, 17], [26, 14], [36, 12], [47, 10], [57, 8], [66, 7]] as const; R.forEach(([x, h], i) => { m.box(a + x, h - 2, 3, 2).put(a + x + 1, h, "S").arc(a + x + 3, h + 8, 6, 1); if (i === 3) m.seed(a + x + 6, h + 10); }); m.foe("moth", a + 20, a + 24, 26).foe("wasp", a + 40, a + 44, 24, { amp: 2 }); a = m.land(27, 5); m.foe("chick", a + 2, a + 6, 5).put(a + 9, 5, "S").row(a + 11, 12, "==").bell(a + 15); return m.done(32, "Golden Beach", "sands");
}

/** 3 — currents: some take you where you want to go. Some do not. */
export function coral(): Level {
  const m = new Make(34); open(m, "posts", "row", { h: 14, roof: 25 }); let a = 0; const cap = (n: number, y: number) => m.roof(m.at - n, m.at, y);
  // Learn: let it carry you.
  a = m.pool(30, 3, 14); cap(30, 23); m.box(a + 6, 8, 18, 4).gust(a + 4, 3, 22, 5, 5).row(a + 7, 5, "d d d d d d d d"); a = m.land(9, 14); cap(9, 23); m.lamp(a + 3).foe("toad", a + 7, a + 7, 14);
  // Harder: with you above, against you below. Seed 1 is at the end of the one that is against you.
  a = m.pool(46, 2, 14); cap(46, 24); m.box(a + 6, 7, 34, 2).box(a + 38, 2, 2, 5).gust(a + 5, 9, 36, 5, 4).gust(a + 4, 2, 34, 5, -3.4).box(a + 14, 2, 2, 2).box(a + 24, 5, 2, 2).foe("jelly", a + 13, a + 13, 10, { amp: 2.4 }).foe("jelly", a + 23, a + 23, 10, { amp: 2.4 }).foe("jelly", a + 32, a + 32, 10, { amp: 2.4 }).foe("fin", a + 16, a + 22, 3).row(a + 8, 11, "ddd").row(a + 17, 11, "ddd").row(a + 27, 11, "ddd").seed(a + 36, 3); a = m.land(9, 14); cap(9, 24); m.lamp(a + 4).row(a + 6, 17, "F");
  m.top = 14; a = m.land(19, 14); cap(19, 29); m.at -= 19; pals(m, 4);
  // The surprise: this one does not let go. Steer.
  a = m.pool(74, 2, 14); cap(74, 24); m.box(a + 8, 9, 58, 5).gust(a + 3, 2, 66, 7, 8.5); for (const [x, y, h] of [[14, 2, 3], [22, 6, 3], [30, 2, 4], [38, 5, 4], [47, 2, 3], [55, 6, 3]] as const) m.box(a + x, y, 2, h); m.row(a + 18, 3, "ddd").row(a + 26, 7, "ddd").row(a + 34, 3, "ddd").row(a + 42, 7, "ddd").row(a + 51, 3, "ddd").seed(a + 43, 3).foe("fin", a + 58, a + 63, 5); a = m.land(9, 14); cap(9, 25); m.lamp(a + 4).foe("burr", a + 6, a + 8, 14);
  // Finish: they change their minds. Wait for yours, and go up with the last one.
  a = m.pool(48, 2, 14); cap(48, 30); m.gust(a + 4, 2, 32, 12, 7, 6, 0.46).gust(a + 4, 2, 32, 12, -7, 6, 0.46, 0.5).box(a + 9, 2, 2, 7).box(a + 17, 7, 2, 23).box(a + 25, 2, 2, 7).box(a + 33, 7, 2, 23).foe("jelly", a + 13, a + 13, 4, { amp: 4 }).foe("jelly", a + 29, a + 29, 5, { amp: 4 }).foe("fin", a + 19, a + 24, 11).row(a + 12, 11, "ddd").row(a + 20, 4, "ddd").row(a + 28, 11, "ddd").seed(a + 14, 3).jet("lift", a + 41, 2, 3, 20, 4.4, 0.6); a = m.land(26, 18); cap(26, 32); m.row(a + 1, 21, "===").row(a + 5, 24, "==").bell(a + 10, 18); m.extra = { air: "cave" }; return m.done(34, "Coral Cave", "reef");
}

/** 4 — warm winds that come and go, and one that is only waiting to be let out. */
export function cliffs(): Level {
  const m = new Make(56); open(m, "cliff", "chime"); let a = 0; const puffs = (x: number, y: number, h: number) => { for (let i = 1; i < h; i += 3) m.put(x + 1, y + i, "d"); };
  // Learn: it blows, it rests, it blows.
  a = m.land(12, 3); m.wind(a + 6, 3, 4, 10, { every: 4, on: 0.6 }); puffs(a + 6, 3, 9); a = m.land(12, 11); m.foe("chick", a + 4, a + 9, 11).row(a + 5, 14, "%o%"); m.rise(5); a = m.land(9); m.lamp(a + 4);
  // Harder: from one to the next, while they take turns. Seed 1 is above the second.
  a = m.gap(40); m.wind(a + 2, 1, 4, 13, { every: 4.4, on: 0.55 }).row(a + 8, 10, "====").wind(a + 14, 3, 4, 17, { every: 4.4, on: 0.55, phase: 0.5 }).row(a + 20, 14, "====").wind(a + 27, 5, 4, 17, { every: 4.4, on: 0.55 }).row(a + 32, 17, "===").row(a + 9, 20, "===").seed(a + 10, 21).foe("wasp", a + 8, a + 11, 14, { amp: 2 }).foe("moth", a + 20, a + 30, 23); a = m.land(9, 16); m.lamp(a + 4).foe("burr", a + 6, a + 8, 16);
  m.top = 16; pals(m, 2);
  // The surprise: a cliff nobody could climb, and a lever. Let it out.
  a = m.land(30, 16); m.box(a + 28, 16, 2, 26); const L = m.pull("lever", a + 5, 16, 2); m.wind(a + 9, 16, 16, 27, { pull: L }); for (let y = 19; y < 42; y += 4) m.arc(a + 12, y, 9, 1); m.foe("wasp", a + 11, a + 20, 30, { amp: 3 }).foe("moth", a + 12, a + 22, 37).row(a + 9, 33, "===").seed(a + 10, 34); a = m.land(10, 42); m.lamp(a + 4, 42).row(a + 6, 45, "%K%");
  // Finish: down over the sea with nothing under you but air. Seed 3 for whoever stays up longest.
  a = m.gap(70); m.wind(a + 6, 20, 5, 13).row(a + 14, 30, "=====").wind(a + 23, 16, 5, 15, { every: 4, on: 0.7 }).row(a + 30, 26, "=====").wind(a + 38, 12, 5, 15).row(a + 46, 22, "=====").wind(a + 54, 8, 5, 15, { every: 4, on: 0.7, phase: 0.5 }).row(a + 61, 17, "=====").lamp(a + 63, 18).arc(a + 10, 34, 6, 1).arc(a + 26, 31, 5, 1).arc(a + 42, 28, 5, 1).arc(a + 57, 23, 5, 1).row(a + 32, 32, "==").seed(a + 32, 33).foe("wasp", a + 28, a + 34, 30, { amp: 2 }).foe("moth", a + 44, a + 52, 27); a = m.land(26, 12); m.wind(a + 3, 12, 3, 9).foe("chick", a + 14, a + 18, 12).bell(a + 10); m.extra = { air: "high" }; return m.done(35, "Windy Cliffs", "sands");
}

/** 5 — the wreck: pull the plug, and swim up to where you could not climb. */
export function ship(): Level {
  const m = new Make(52); open(m, "crates", "split"); let a = 0, p = 0;
  // Learn: a hold too deep to jump out of, and a plug.
  m.rise(9); a = m.land(8, 9); m.foe("chick", a + 3, a + 6, 9); a = m.land(14, 2); p = m.pull("plug", a + 8, 2, 3); m.flood(p, a, 2, 14, 6.8, 3.5); m.row(a + 2, 5, "ddd").row(a + 4, 7, "ddd"); a = m.land(11, 9); m.lamp(a + 3).row(a + 6, 12, "o%o").foe("dozer", a + 6, a + 10, 9);
  // Harder: the same thing in two floors, with company. Seed 1 is in the locker on the way.
  a = m.land(24, 2); m.roof(a, a + 24, 27).box(a + 22, 2, 2, 12); p = m.pull("plug", a + 14, 2, 3); m.flood(p, a, 2, 22, 13.6, 7).box(a + 5, 8, 17, 1).box(a + 12, 8, 3, 1, " ").box(a + 17, 9, 1, 3).box(a + 18, 11, 4, 1).box(a + 19, 8, 2, 1, " ").seed(a + 20, 9).row(a + 6, 9, "ddd").foe("jelly", a + 9, a + 9, 10, { amp: 2 }).foe("fin", a + 3, a + 11, 5).row(a + 8, 13, "ddd"); a = m.land(9, 14); m.lamp(a + 4).foe("burr", a + 6, a + 8, 14);
  m.top = 14; pals(m, 5);
  // The surprise: the whole ship. It fills from the keel to the deck, and so do you.
  a = m.land(8, 14); m.row(a + 2, 17, "%F%"); const W = 38, x = m.land(W, 2); m.box(x + W - 2, 2, 2, 32); for (const [q, y, n] of [[0, 9, 6], [9, 6, 6], [20, 9, 7], [30, 13, 6], [15, 14, 9], [0, 17, 9], [22, 19, 8], [9, 22, 8], [28, 25, 8], [14, 28, 9]] as const) m.box(x + q, y, n, 1); m.lamps.push({ x: x + 5.5, y: 2 }); p = m.pull("plug", x + 27, 2, 3); m.flood(p, x, 2, W - 2, 31.6, 15).foe("chick", x + 10, x + 14, 2).foe("dozer", x + 16, x + 20, 2).foe("fin", x + 10, x + 26, 11).foe("jelly", x + 12, x + 12, 16, { amp: 3 }).foe("fin", x + 12, x + 30, 17).foe("jelly", x + 25, x + 25, 22, { amp: 3 }).foe("fin", x + 4, x + 22, 25).seed(x + 34, 14).row(x + 16, 15, "d d d d").row(x + 2, 18, "d d d").row(x + 23, 20, "d d d").row(x + 10, 23, "d d d").row(x + 29, 26, "d d d"); m.box(x - 1, 17, 1, 17);
  a = m.land(10, 34); m.lamp(a + 4, 34).foe("chick", a + 6, a + 9, 34);
  // Finish: along the masts, over a sea that is now full of ship. Seed 3 is in the crow's nest.
  a = m.gap(52); m.box(a + 5, 0, 2, 31).row(a + 3, 31, "======").box(a + 18, 0, 2, 33).row(a + 15, 28, "========").row(a + 16, 33, "======").row(a + 16, 39, "====").seed(a + 17, 40).box(a + 32, 0, 2, 28).row(a + 29, 28, "=======").swing(a + 26, 43, 8, 3.2).swing(a + 11, 44, 8, 3.2, 0.5).row(a + 40, 24, "====").foe("moth", a + 20, a + 30, 37).foe("wasp", a + 38, a + 44, 28, { amp: 2 }).arc(a + 9, 35, 6, 1).arc(a + 23, 34, 6, 1).arc(a + 36, 30, 5, 1); a = m.land(26, 20); m.row(a + 1, 23, "===").row(a + 5, 26, "==").foe("burr", a + 13, a + 17, 20).bell(a + 9); m.extra = { air: "open" }; return m.done(36, "The Sunken Ship", "sands");
}

/** 6 — the mill: it has stood still for years. You start it. */
export function mill(): Level {
  const m = new Make(54); open(m, "pillar", "double", { h: 4 }); let a = 0; const slow = (L: number, k: number) => { for (const l of m.lifts.slice(-k)) l.pull = L; };
  // Learn: one small wheel that turns by itself.
  a = m.gap(15); m.wheel(a + 7, 6, 4, 4, 3, 14).arc(a + 5, 12, 6, 1); a = m.land(12, 7); m.lamp(a + 3).foe("chick", a + 6, a + 10, 7).row(a + 6, 10, "%o%");
  // Harder: two of them, turning against each other. Seed 1 over the place where they meet.
  a = m.gap(30); m.wheel(a + 8, 9, 5, 5, 3, 15).wheel(a + 21, 12, 5, 5, 3, -15).row(a + 13, 21, "===").seed(a + 14, 22).foe("moth", a + 10, a + 19, 17).arc(a + 11, 18, 7, 0); a = m.land(9, 13); m.lamp(a + 4).foe("burr", a + 6, a + 8, 13);
  m.top = 13; pals(m, 6);
  // The surprise: this one is as big as a house, and it does not move. Until you pull the lever.
  a = m.land(9, 13); const L = m.pull("lever", a + 4, 13, 2); a = m.gap(34); m.wheel(a + 16, 24, 13, 8, 4, 26); slow(L, 8); m.row(a + 15, 24, "===").seed(a + 16, 25).foe("moth", a + 8, a + 24, 30).foe("wasp", a + 12, a + 20, 18, { amp: 2 }).arc(a + 11, 40, 11, 1); a = m.land(11, 36); m.lamp(a + 4, 36).row(a + 6, 39, "%F%");
  // Finish: the mill race. Three in a row, down to the bell, and the last one is in a hurry.
  a = m.gap(62); m.wheel(a + 9, 31, 6, 5, 3, 15).wheel(a + 27, 26, 7, 6, 3, -17).wheel(a + 46, 19, 8, 6, 3, 14).row(a + 17, 34, "==").row(a + 36, 33, "===").seed(a + 37, 34).row(a + 56, 14, "====").foe("moth", a + 14, a + 24, 37).foe("wasp", a + 33, a + 39, 23, { amp: 2 }).arc(a + 14, 38, 5, 1); a = m.land(28, 10); m.wheel(a + 6, 15, 3.6, 4, 2, 11).foe("dozer", a + 15, a + 18, 10).bell(a + 12); return m.done(37, "The Water Mill", "sands");
}

/** 7 — the lighthouse has gone out. Up through the storm in the dark, and light it. */
export function lighthouse(): Level {
  const m = new Make(68); open(m, "spring", "single"); let a = 0;
  // Learn: dark, and the wind pushes. Duck and it cannot.
  a = m.land(26, 3); m.gust(a + 2, 3, 24, 16, -7, 4.6, 0.45).row(a + 5, 3, "d d d d d d d").foe("chick", a + 16, a + 21, 3); m.rise(8); a = m.land(9); m.lamp(a + 4);
  // Harder: over the rocks with it behind you, then against you.
  a = m.gap(36); m.gust(a - 2, 3, 40, 22, 6.5, 6, 0.46).gust(a - 2, 3, 40, 22, -6.5, 6, 0.46, 0.5).box(a + 7, 0, 4, 9).box(a + 18, 0, 4, 10).box(a + 29, 0, 3, 11).row(a + 12, 16, "===").seed(a + 13, 17).arc(a + 12, 13, 5, 1).arc(a + 23, 14, 5, 1).foe("wasp", a + 13, a + 17, 12, { amp: 1.6 }); a = m.land(9, 11); m.lamp(a + 4).foe("burr", a + 6, a + 8, 11);
  m.top = 11; pals(m, 7);
  // Up the lighthouse, round and round it, with the storm on both sides.
  a = m.land(32, 11); const T = a + 12; m.box(T, 11, 8, 3); m.box(T + 7, 14, 13, 39); const S = [[-6, 14, 5], [-1, 18, 5], [-7, 21, 5], [-1, 25, 5], [-7, 28, 5], [-1, 32, 5], [-7, 35, 5], [-1, 39, 5], [-7, 42, 5], [-1, 46, 5], [-7, 49, 6]] as const; for (const [x, y, n] of S) m.row(T + x, y, "=".repeat(n)).row(T + x + 1, y + 1, "d d"); m.gust(a, 20, 19, 38, 5, 6, 0.4).gust(a, 20, 19, 38, -5, 6, 0.4, 0.5).lamp(T, 33).foe("chick", a + 2, a + 9, 11).foe("moth", T - 5, T + 4, 17).foe("moth", T - 5, T + 4, 30).foe("moth", T - 5, T + 4, 44).row(T - 12, 38, "===").seed(T - 11, 39);
  // The surprise: the lever. All at once there is an island under you.
  m.row(T - 1, 53, "=======").box(T + 6, 53, 14, 1); const L = m.pull("lever", T + 3, 54, 2); m.box(T + 7, 54, 1, 7).door(L, T + 7, 54, 1, 7).lamp(T + 1, 54); m.row(T + 10, 57, "%F%").foe("chick", T + 10, T + 14, 54);
  // Finish: down the bright side in great steps, barrels and all.
  a = m.land(8, 46); m.lamp(a + 4, 46); let b = m.rise(34); m.trail(b, m.at); m.spud(b, m.at - 1, 1, 2, 6); a = m.land(8, 34); m.gap(6); m.arc(a + 8, 37, 6, 1); m.land(4, 32); b = m.rise(20); m.trail(b, m.at); m.spud(b, m.at - 1, 1, 2, 6.5); a = m.land(8, 20); m.lamp(a + 4, 20); m.gap(7); m.row(a + 9, 26, "===").seed(a + 10, 25.6).arc(a + 8, 23, 7, 1); m.land(4, 18); b = m.rise(8); m.trail(b, m.at); m.spud(b, m.at - 1, 1, 2, 7); a = m.land(28, 8); m.row(a + 2, 11, "===").row(a + 6, 14, "==").bell(a + 11); m.extra = { storm: true, dark: true, lit: L, air: "storm" }; return m.done(38, "Storm Lighthouse", "sands");
}

/** 8 — the Shell Castle: everything the islands have taught you, then Old Gulp. */
export function shell(): Level {
  const m = new Make(44); open(m, "tunnel", "heap", { roof: 18 }); let a = 0; const cap = (n: number, y: number) => m.roof(m.at - n, m.at, y);
  // The springs.
  a = m.gap(24); cap(24, 24); for (const [x, h] of [[3, 3], [11, 4], [19, 5]] as const) m.box(a + x, 0, 3, h).put(a + x + 1, h, "S"); m.arc(a + 6, 12, 5, 1).arc(a + 14, 13, 5, 1).foe("moth", a + 8, a + 14, 9); a = m.land(9, 9); cap(9, 21); m.lamp(a + 4).foe("burr", a + 6, a + 8, 9);
  // The current. Seed 1 in the pocket it wants to carry you past.
  a = m.pool(44, 1, 9); cap(44, 19); m.box(a + 6, 6, 32, 3).gust(a + 3, 1, 37, 5, 7).box(a + 12, 1, 2, 2).box(a + 20, 4, 2, 2).box(a + 28, 1, 2, 2).box(a + 23, 6, 4, 2, " ").seed(a + 24, 6).row(a + 15, 2, "ddd").row(a + 31, 3, "ddd").foe("fin", a + 32, a + 37, 3); a = m.land(9, 9); cap(9, 21); m.lamp(a + 4).row(a + 6, 12, "F");
  // The tower, which fills with water when you ask it to. Seed 2 is in its wall.
  a = m.land(20, 3); m.roof(a, a + 20, 38).box(a + 18, 3, 2, 21); const p = m.pull("plug", a + 11, 3, 3); m.flood(p, a, 3, 18, 20.6, 11).box(a + 5, 9, 13, 1).box(a, 14, 12, 1).box(a + 6, 19, 12, 1).box(a + 15, 10, 1, 3).box(a + 15, 12, 3, 1).box(a + 16, 9, 2, 1, " ").seed(a + 16, 10).foe("jelly", a + 9, a + 9, 10.5, { amp: 2 }).foe("fin", a + 3, a + 13, 16.5).row(a + 7, 10, "ddd").row(a + 3, 15, "ddd").row(a + 9, 20, "ddd"); m.box(a - 1, 9, 1, 14); m.box(a - 1, 9, 1, 3, " "); a = m.land(9, 24); cap(9, 36); m.lamp(a + 4);
  // The wind and the wheel. Seed 3 over the hub.
  a = m.gap(30); cap(30, 40); m.wind(a + 2, 12, 4, 15, { every: 4, on: 0.6 }).row(a + 8, 25, "===").wheel(a + 18, 23, 5, 5, 3, 13).row(a + 17, 32, "===").seed(a + 18, 33).foe("wasp", a + 9, a + 12, 30, { amp: 2 }).row(a + 26, 21, "==="); a = m.land(9, 18); cap(9, 32); m.lamp(a + 3).row(a + 6, 21, "%W%"); a = m.land(2, 18); m.roof(a, a + 2, 24).box(a, 18, 2, 6, "E");
  // Old Gulp.
  a = m.land(8, 12); m.pool(14, 6, 12); m.land(8, 12); m.roof(a, a + 30, 28).row(a + 10, 14, "===").row(a + 17, 14, "==="); m.boss = { shut: true, a, b: a + 30, y: 12, hops: false, kind: "carp", hp: 5, name: "Old Gulp" }; const g = m.land(2, 12); m.roof(g, g + 2, 26).box(g, 12, 2, 14, "G"); a = m.land(26, 12); m.roof(a, a + 26, 32).put(a + 6, 12, "S").row(a + 8, 19, "==").bell(a + 12); m.extra = { air: "cave" }; return m.done(39, "Shell Castle", "reef");
}

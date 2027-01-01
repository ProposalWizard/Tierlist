/**
 * lib/mb/fair.ts — World 5, the Night Carnival, built again the way Worlds 1 to 4 were (Mikey, 30 Dec 2026: "keep working"). One
 * great idea for each place, in four steps: learn it somewhere safe, the same but harder, a surprise that changes it, one big
 * finish. The seventh place, the roller coaster, is in moments.ts.
 *
 * New pieces (make.ts): bump (round bumpers that throw you off again) and rideOn("rocket") (a firework). A hang is a trapeze here.
 */
import { Make, type Level } from "./make"; import { open } from "./openers"; import { pals } from "./kitchen";
type P = [number, number]; const from = (x: number, y: number, p: P[]) => p.map(([q, r]) => [x + q, y + r] as P);

/** 1 — press a lamp and its lights make a bridge, for as long as they burn. */
export function lanterns(): Level {
  const m = new Make(44); open(m, "tunnel", "wide"); let a = 0;
  // Learn: one lamp, one bridge.
  a = m.land(9, 3); a = m.gap(14); m.plate(a - 3, 3, 6, [[a, 2, 14]]).arc(a + 2, 5, 10, 1); a = m.land(12, 3); m.foe("chick", a + 5, a + 10, 3).row(a + 5, 6, "%B%"); m.rise(7); a = m.land(9); m.lamp(a + 3);
  // Harder: lights that climb. Seed 1 is at the top, for whoever is quick.
  a = m.gap(32); m.plate(a - 2, 7, 8, [[a + 1, 8, 4], [a + 8, 10, 4], [a + 15, 12, 4], [a + 22, 10, 4], [a + 28, 8, 3], [a + 9, 15, 4]]).seed(a + 10, 17).foe("moth", a + 6, a + 16, 14).foe("wasp", a + 20, a + 26, 14, { amp: 1.8 }).arc(a + 5, 12, 3, 0).arc(a + 12, 14, 3, 0); a = m.land(9, 8); m.lamp(a + 4).foe("burr", a + 6, a + 8, 8);
  m.top = 8; pals(m, 6);
  // The surprise: the next lamp hangs on the bridge itself. Each one lights the way to the next, and behind you it goes dark.
  a = m.gap(66); m.plate(a - 2, 8, 6, [[a + 1, 8, 9]]).row(a + 11, 9, "====").plate(a + 13, 10, 5, [[a + 16, 10, 9]]).row(a + 26, 12, "====").plate(a + 28, 13, 5, [[a + 31, 13, 4], [a + 36, 15, 4]]).row(a + 41, 17, "====").plate(a + 43, 18, 5, [[a + 46, 17, 6], [a + 54, 15, 6]]).arc(a + 2, 10, 7, 0).arc(a + 17, 12, 7, 0).arc(a + 32, 16, 7, 1).arc(a + 47, 20, 10, 0).row(a + 26, 19, "===").seed(a + 27, 17).foe("moth", a + 18, a + 25, 15).foe("moth", a + 34, a + 40, 20).foe("wasp", a + 48, a + 54, 21, { amp: 1.6 }); a = m.land(10, 14); m.lamp(a + 4).row(a + 6, 17, "F");
  // Finish: one lamp, and a road of light right up into the night. Do not stop.
  a = m.gap(70); m.plate(a - 2, 14, 13, [[a + 1, 14, 6], [a + 9, 16, 6], [a + 17, 18, 6], [a + 25, 21, 6], [a + 33, 24, 6], [a + 41, 27, 6], [a + 50, 25, 6], [a + 59, 22, 8], [a + 42, 30, 4]]).seed(a + 43, 32).foe("moth", a + 12, a + 22, 22).foe("wasp", a + 28, a + 32, 28, { amp: 1.4 }).foe("moth", a + 50, a + 58, 30); for (const [x, y] of [[3, 16], [11, 18], [19, 20], [27, 23], [35, 26], [43, 29], [52, 27], [61, 24]] as const) m.arc(a + x, y, 3, 0); a = m.land(26, 20); m.foe("dozer", a + 13, a + 17, 20).plate(a + 1, 20, 7, [[a + 3, 23, 3], [a + 7, 26, 3]]).lamp(a + 1, 20).bell(a + 11); return m.done(48, "Lantern Lane", "fair");
}

/** 2 — big wheels: get on, look round, get off at the top. */
export function bigwheel(): Level {
  const m = new Make(72); open(m, "steps", "chime", { h: 4 }); let a = 0;
  // Learn: one wheel.
  a = m.gap(17); m.wheel(a + 8, 8, 5, 6, 3, 17).arc(a + 6, 15, 5, 1); a = m.land(12, 9); m.foe("chick", a + 5, a + 10, 9).row(a + 4, 12, "%o%").lamp(a + 2);
  // Harder: from one to the other while they turn. Seed 1 is where they nearly touch.
  a = m.gap(38); m.wheel(a + 8, 12, 5.4, 5, 3, 15).wheel(a + 20, 16, 5.4, 5, 3, -15).wheel(a + 31, 20, 4.6, 4, 3, 13).row(a + 13, 24, "===").seed(a + 14, 25).foe("moth", a + 10, a + 20, 22).foe("wasp", a + 24, a + 28, 27, { amp: 1.6 }).arc(a + 11, 20, 7, 0); a = m.land(9, 22); m.lamp(a + 4).foe("burr", a + 6, a + 8, 22);
  m.top = 22; pals(m, 3);
  // The surprise: the biggest wheel in the world. It goes up into the clouds, and so do you.
  a = m.gap(46); m.wheel(a + 22, 38, 19, 12, 4, 44).row(a + 20, 38, "=====").put(a + 22, 39, "S").seed(a + 22, 45).arc(a + 10, 32, 24, 0).arc(a + 10, 46, 24, 0).foe("moth", a + 14, a + 30, 50).foe("wasp", a + 8, a + 12, 42, { amp: 2 }); m.row(a + 42, 51, "===="); a = m.land(16, 52); m.lamp(a + 4, 52).row(a + 8, 55, "%W%").foe("chick", a + 8, a + 13, 52);
  // Finish: a long way down, over three that turn against each other. Seed 3 under the middle one.
  a = m.gap(66); m.row(a + 1, 48, "====").wheel(a + 12, 42, 5, 5, 3, 13).row(a + 20, 38, "===").wheel(a + 30, 33, 5.4, 5, 3, -13).wheel(a + 45, 27, 5.4, 5, 3, 13).row(a + 55, 24, "=====").row(a + 28, 23, "=====").put(a + 32, 24, "S").seed(a + 29, 24).foe("moth", a + 18, a + 26, 42).foe("wasp", a + 36, a + 40, 36, { amp: 1.8 }).arc(a + 9, 50, 7, 0).arc(a + 27, 41, 7, 0).arc(a + 42, 35, 7, 0); a = m.land(28, 20); m.wheel(a + 7, 25, 3.4, 4, 2, 10).foe("dozer", a + 15, a + 19, 20).bell(a + 13); m.extra = { sky: 40, air: "high" }; m.mood("open", 0, 0, a - 130, 34); return m.done(49, "The Big Wheel", "fair");
}

/** 3 — the trapeze: swing with it, let go at the end of the swing. */
export function bigtop(): Level {
  const m = new Make(48); open(m, "spring", "double", { roof: 18 }); let a = 0; const cap = (n: number, y: number) => m.roof(m.at - n, m.at, y), net = (x: number, n: number, y: number) => { m.row(x, y, "=".repeat(n)); for (let i = 1; i < n; i += 4) m.put(x + i, y + 1, "S"); };
  // Learn: one trapeze over a net. If you fall, the net throws you up again.
  m.rise(9); a = m.land(9, 9); cap(9, 30); a = m.gap(17); cap(17, 32); m.hang(a + 8, 25, 15, 4, 4.4).arc(a + 5, 13, 7, 0); net(a + 1, 15, 3); a = m.land(12, 9); cap(12, 30); m.lamp(a + 3).foe("chick", a + 6, a + 10, 9).row(a + 6, 12, "%F%");
  // Harder: from one to the next, in the dark between two lamps. Seed 1 is out at the far end of the second.
  a = m.gap(40); cap(40, 36); m.hang(a + 7, 28, 17, 3, 4.4).hang(a + 20, 30, 17, 3, 4.4, 0.5).hang(a + 33, 31, 16, 3, 4.4).row(a + 12, 21, "===").seed(a + 13, 20).foe("spider", a + 26, a + 26, 28, { amp: 5 }).arc(a + 11, 16, 5, 1).arc(a + 24, 18, 5, 1); net(a + 14, 13, 4); a = m.land(9, 15); cap(9, 32); m.lamp(a + 4).foe("burr", a + 6, a + 8, 15);
  m.top = 15; a = m.at; pals(m, 4); m.roof(a, m.at, 36);
  // The surprise: ring for the rest of the show, and down it all comes: steps on ropes, up to the roof of the tent.
  a = m.land(9, 15); cap(9, 46); const L = m.pull("lever", a + 5, 15, 2); a = m.gap(38); cap(38, 46); m.spikes(L, 26, [[a + 3, 17, 4], [a + 10, 20, 4], [a + 17, 23, 4], [a + 24, 26, 4], [a + 31, 28, 4]]); m.foe("moth", a + 8, a + 18, 29).foe("spider", a + 28, a + 28, 41, { amp: 5 }).arc(a + 7, 22, 4, 1).arc(a + 14, 25, 4, 1).arc(a + 21, 28, 4, 1).row(a + 10, 30, "===").seed(a + 11, 28); a = m.land(10, 30); cap(10, 46); m.lamp(a + 4).row(a + 6, 33, "%W%");
  // Finish: the great flight. Four trapezes, higher than all the others, and nothing under them.
  a = m.gap(58); cap(58, 47); m.hang(a + 8, 45, 15, 3, 4.2).hang(a + 21, 44, 16, 3, 4.2, 0.5).hang(a + 34, 42, 16, 3, 4.2).hang(a + 47, 40, 16, 3, 4.2, 0.5).seed(a + 28, 31).arc(a + 12, 34, 5, 1).arc(a + 38, 31, 5, 1).foe("moth", a + 14, a + 18, 38).foe("wasp", a + 40, a + 42, 34, { amp: 1.4 }); a = m.land(28, 20); cap(28, 40); m.put(a + 5, 20, "S").row(a + 8, 27, "==").foe("dozer", a + 15, a + 19, 20).bell(a + 13); m.extra = { air: "cave" }; return m.done(50, "The Big Top", "tent");
}

/** 4 — bumpers: they throw you off, and that is how you get about. */
export function dodgems(): Level {
  const m = new Make(50); open(m, "posts", "single"); let a = 0;
  // Learn: one to bounce on, one in the way.
  a = m.land(26, 3); m.bump([[a + 5, 4.6]]).row(a + 5, 9, "d").row(a + 5, 11, "d").row(a + 9, 8, "====").row(a + 9, 9, "dddd").bump([[a + 19, 4.6]]).foe("chick", a + 11, a + 15, 3); m.rise(7); a = m.land(9); m.lamp(a + 4);
  // Harder: over a hole, from one to the next. Seed 1 above the third: hold jump.
  a = m.gap(38); m.bump([[a + 4, 6], [a + 12, 7], [a + 20, 8], [a + 28, 9]], 1.4).row(a + 33, 11, "====").seed(a + 20, 15).foe("moth", a + 8, a + 16, 14).foe("wasp", a + 24, a + 26, 16, { amp: 1.6 }).arc(a + 6, 11, 5, 1).arc(a + 14, 12, 5, 1).arc(a + 22, 13, 5, 1); a = m.land(9, 9); m.lamp(a + 4).foe("burr", a + 6, a + 8, 9);
  m.top = 9; pals(m, 0);
  // The surprise: a pinball machine as high as a house, and you are the ball.
  a = m.land(26, 9); m.box(a + 24, 9, 2, 25).box(a, 15, 2, 24).bump([[a + 7, 11.4], [a + 15, 13.4], [a + 6, 18.4], [a + 14, 21], [a + 20, 25], [a + 6, 26], [a + 13, 30]], 1.3).row(a + 2, 15, "===").row(a + 20, 17, "====").row(a + 2, 22, "===").row(a + 9, 25, "==").row(a + 20, 29, "====").row(a + 7, 33, "=====").row(a + 16, 34, "====").seed(a + 3, 29).foe("moth", a + 8, a + 18, 28).row(a + 6, 14, "d").row(a + 14, 17, "d").row(a + 6, 21, "d").row(a + 14, 24, "d").row(a + 13, 34, "d"); a = m.land(10, 34); m.lamp(a + 4).row(a + 6, 37, "%F%");
  // Finish: down the whole table. Every one of them sends you somewhere: steer. Seed 3 past the last.
  a = m.gap(66); m.bump([[a + 6, 30], [a + 15, 27], [a + 24, 24], [a + 33, 21], [a + 42, 19], [a + 51, 17], [a + 60, 15]], 1.4).row(a + 19, 18, "====").row(a + 37, 15, "====").seed(a + 38, 27).arc(a + 8, 35, 5, 1).arc(a + 17, 32, 5, 1).arc(a + 26, 29, 5, 1).arc(a + 44, 24, 5, 1).arc(a + 53, 22, 5, 1).foe("wasp", a + 28, a + 30, 32, { amp: 1.6 }).foe("moth", a + 46, a + 50, 28); a = m.land(28, 10); m.bump([[a + 5, 12]]).row(a + 8, 17, "==").foe("dozer", a + 15, a + 19, 10).bell(a + 13); return m.done(51, "The Dodgems", "fair");
}

/** 5 — the hall of lights: pitch dark, and the floor is only there while the lamps burn. */
export function mirrors(): Level {
  const m = new Make(46); open(m, "bank", "split", { roof: 14 }); let a = 0; const cap = (n: number, y: number) => m.roof(m.at - n, m.at, y);
  // Learn.
  a = m.land(8, 3); cap(8, 14); a = m.gap(12); cap(12, 14); m.plate(a - 3, 3, 7, [[a, 3, 5], [a + 7, 4, 4]]); a = m.land(11, 4); cap(11, 16); m.foe("toad", a + 8, a + 8, 4).lamp(a + 3);
  // Harder: up. Seed 1 is on the way that looks wrong.
  a = m.land(28, 4); cap(28, 34); m.box(a + 26, 4, 2, 18).plate(a + 3, 4, 9, [[a + 6, 7, 4], [a + 12, 10, 4], [a + 18, 13, 4], [a + 1, 11, 3], [a + 1, 15, 3]]).seed(a + 2, 17).row(a + 21, 16, "=====").plate(a + 23, 17, 8, [[a + 15, 19, 4], [a + 21, 22, 5]]).foe("spider", a + 10, a + 10, 24, { amp: 5 }).foe("burr", a + 12, a + 20, 4).row(a + 7, 9, "dd").row(a + 13, 12, "dd").row(a + 19, 15, "dd"); a = m.land(9, 22); cap(9, 36); m.lamp(a + 4).row(a + 6, 25, "F");
  m.top = 22; a = m.at; pals(m, 7); m.roof(a, m.at, 40);
  // The surprise: here the lamps take the floor for a walk: each piece is only lit while you stand near the one before.
  a = m.gap(56); cap(56, 40); m.plate(a - 2, 22, 3.4, [[a + 1, 22, 5], [a + 7, 23, 3]]).plate(a + 8, 24, 3.4, [[a + 11, 24, 5], [a + 17, 25, 3]]).row(a + 21, 25, "===").plate(a + 22, 26, 3.4, [[a + 25, 24, 5], [a + 32, 22, 4]]).row(a + 37, 21, "===").plate(a + 38, 22, 4, [[a + 41, 21, 4], [a + 46, 19, 4], [a + 51, 18, 4]]).row(a + 21, 30, "===").seed(a + 22, 31).foe("moth", a + 12, a + 18, 30).foe("spider", a + 34, a + 34, 35, { amp: 6 }).arc(a + 3, 24, 4, 0).arc(a + 12, 27, 4, 0).arc(a + 26, 27, 5, 0).arc(a + 42, 24, 8, 0); a = m.land(9, 18); cap(9, 34); m.lamp(a + 4).foe("burr", a + 6, a + 8, 18);
  // Finish: find the great lamp in the dark. And then look: it was a palace all the time.
  a = m.land(26, 18); cap(26, 44); m.box(a + 24, 18, 2, 15).row(a + 4, 21, "===").row(a + 9, 24, "===").row(a + 3, 27, "====").row(a + 10, 30, "====").row(a + 18, 33, "======").foe("moth", a + 6, a + 16, 28).foe("chick", a + 8, a + 16, 18); const L = m.pull("lever", a + 20, 34, 2); a = m.gap(38); cap(38, 46); m.wheel(a + 9, 29, 5, 5, 3, 13).row(a + 17, 28, "===").hang(a + 26, 43, 16, 3, 4.4).row(a + 34, 21, "====").row(a + 17, 36, "===").seed(a + 18, 34).arc(a + 6, 37, 7, 0).arc(a + 23, 31, 7, 0).foe("wasp", a + 18, a + 21, 32, { amp: 1 }); a = m.land(28, 22); cap(28, 40); m.lamp(a + 2).plate(a + 4, 22, 7, [[a + 6, 25, 3], [a + 10, 28, 2]]).bell(a + 14); m.extra = { air: "cave", dark: true, lit: L }; return m.done(52, "Hall of Lights", "tent");
}

/** 6 — cannon row: they fire at you, all the way up. And at the top there is something to fire back with. */
export function cannons(): Level {
  const m = new Make(60); open(m, "nook", "wide"); let a = 0, b = 0;
  // Learn: one cannon on the flat.
  b = m.land(20, 3); m.spud(b + 3, b + 18, -1, 1, 5).row(b + 5, 6, "d").row(b + 10, 6, "d").row(b + 15, 6, "d"); m.rise(5); a = m.land(9); m.lamp(a + 4);
  // Harder: up a hill, and on two floors. Seed 1 between them.
  b = m.rise(12); a = m.land(9); m.spud(b + 1, a + 6, -1, 2, 6).trail(b, a); m.gap(5); b = m.land(30, 12); m.spud(b + 2, b + 28, -1, 3, 7).row(b + 4, 15, "=====").row(b + 12, 16, "=======").row(b + 22, 15, "=====").foe("chick", b + 13, b + 17, 17).row(b + 14, 20, "===").seed(b + 15, 21).row(b + 6, 12, "d").row(b + 18, 12, "d"); a = m.land(9, 15); m.lamp(a + 4).row(a + 6, 18, "K");
  m.top = 15; pals(m, 2);
  // The surprise: a firework. Sit on it. It waits for everybody.
  a = m.land(8, 15); m.lamp(a + 2); a = m.gap(66); m.rideOn("rocket", from(a, 16, [[0, 0], [10, 1], [24, 14], [34, 14], [46, 24], [62, 26]]), 10, 4).foe("moth", a + 14, a + 18, 30).foe("wasp", a + 28, a + 33, 34, { amp: 1.2 }).foe("moth", a + 44, a + 50, 38).arc(a + 10, 23, 5, 1).arc(a + 28, 33, 6, 0).arc(a + 50, 44, 8, 0).seed(a + 40, 40); a = m.land(12, 41); m.lamp(a + 4, 41).foe("burr", a + 6, a + 9, 41);
  // Finish: from one to the next, right through the fireworks, before it goes out. Seed 3 off the top of the last.
  a = m.gap(92); m.rideOn("rocket", from(a, 41, [[0, 0], [12, -6], [24, -6]]), 9.5, 4).rideOn("rocket", from(a + 30, 34, [[0, 0], [10, -8], [22, -4]]), 9.5, 4).rideOn("rocket", from(a + 58, 29, [[0, 0], [8, 0], [18, -11], [29, -13]]), 10.5, 4).seed(a + 70, 28).foe("wasp", a + 16, a + 19, 41, { amp: 1.4 }).foe("moth", a + 42, a + 48, 36).foe("moth", a + 76, a + 84, 27).arc(a + 14, 40, 6, 0).arc(a + 40, 32, 6, 1).arc(a + 60, 33, 5, 0); m.land(5, 16); b = m.rise(9); a = m.land(28); m.spud(b, a + 4, 1, 1, 6).put(a + 9, 9, "S").row(a + 11, 16, "==").bell(a + 15); return m.done(53, "Cannon Row", "fair");
}

/** 8 — the Ringmaster's Tent: the whole show once more, then the Paper Queen. */
export function ringmaster(): Level {
  const m = new Make(50); open(m, "crates", "row", { roof: 14 }); let a = 0; const cap = (n: number, y: number) => m.roof(m.at - n, m.at, y);
  // Bumpers, with cannons under them.
  a = m.land(30, 3); cap(30, 22); m.spud(a + 3, a + 28, -1, 2, 6).bump([[a + 8, 8], [a + 16, 9], [a + 24, 10]], 1.3).row(a + 4, 6, "===").seed(a + 16, 16).arc(a + 10, 13, 4, 1).arc(a + 18, 14, 4, 1); m.rise(8); cap(12, 24); a = m.land(9, 8); cap(9, 24); m.lamp(a + 4).foe("burr", a + 6, a + 8, 8);
  // The trapezes, over lights that go out. Seed 2 between them.
  a = m.gap(42); cap(42, 32); m.hang(a + 7, 24, 15, 3, 4.4).hang(a + 20, 25, 15, 3, 4.4, 0.5).seed(a + 13, 18).row(a + 28, 12, "====").plate(a + 29, 13, 5, [[a + 33, 14, 3], [a + 38, 16, 3]]).arc(a + 11, 14, 5, 1).foe("moth", a + 30, a + 38, 20); a = m.land(9, 16); cap(9, 32); m.lamp(a + 4).row(a + 6, 19, "F");
  // The wheel, and out through the roof on a rocket. Seed 3 in the smoke.
  a = m.gap(22); cap(22, 42); m.wheel(a + 10, 20, 6, 6, 3, 16).arc(a + 7, 28, 7, 0); a = m.land(10, 24); cap(10, 42); m.lamp(a + 3); a = m.gap(46); cap(46, 48); m.rideOn("rocket", [[a, 25], [a + 10, 26], [a + 20, 36], [a + 30, 36], [a + 41, 24]], 9.5, 4).seed(a + 26, 41).foe("moth", a + 14, a + 18, 41).foe("wasp", a + 31, a + 34, 41, { amp: 1.2 }).arc(a + 22, 39, 3, 0); a = m.land(9, 20); cap(9, 32); m.lamp(a + 3).row(a + 5, 23, "%W%"); a = m.land(2, 20); m.roof(a, a + 2, 26).box(a, 20, 2, 6, "E");
  // The Paper Queen.
  a = m.land(28, 16); m.roof(a, a + 28, 32).row(a + 12, 19, "===="); m.boss = { shut: true, a, b: a + 28, y: 16, hops: false, kind: "hornet", hp: 6, name: "The Paper Queen" }; const g = m.land(2, 16); m.roof(g, g + 2, 28).box(g, 16, 2, 12, "G"); a = m.land(28, 16); m.roof(a, a + 28, 36).wheel(a + 8, 21, 3.4, 4, 2, 10).bell(a + 15); m.extra = { air: "cave" }; return m.done(55, "The Ringmaster's Tent", "tent");
}

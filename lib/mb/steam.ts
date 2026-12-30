/**
 * lib/mb/steam.ts — World 6, the Steam Works, built again the way Worlds 1 to 5 were (Mikey, 30 Dec 2026: "keep working"). One great
 * idea for each place, in four steps: learn it somewhere safe, the same but harder, a surprise that changes it, one big finish.
 * The fifth place, Hammer Hall, is in moments.ts.
 *
 * New piece (make.ts): rideOn("tube"), a tray that shoots through a glass tube. A hang is a load on a crane here.
 */
import { Make, type Level } from "./make"; import { open } from "./openers"; import { pals } from "./kitchen";
type P = [number, number]; const from = (x: number, y: number, p: P[]) => p.map(([q, r]) => [x + q, y + r] as P);
const belt = (m: Make, n: number, h: number, c: string) => { const a = m.land(n, h); m.row(a, h - 1, c.repeat(n)); return a; };
/** The last `k` jets only blow once `pull` is pulled, and then for `secs`. */
const valve = (m: Make, k: number, pull: number, secs: number) => { for (const j of m.jets.slice(-k)) { j.pull = pull; j.secs = secs; } };

/** 1 — steam: white lifts you, orange burns you. And then somebody finds the valve. */
export function copperyard(): Level {
  const m = new Make(50); open(m, "planks", "single"); let a = 0;
  // Learn: the kind that lifts, then the kind that burns.
  a = m.land(12, 3); m.jet("lift", a + 7, 3, 3, 8, 4, 0.75).row(a + 8, 8, "d").row(a + 8, 10, "d"); a = m.land(12, 10); m.jet("burn", a + 5, 10, 1, 5, 3.2, 0.4).foe("chick", a + 7, a + 11, 10); m.rise(5); a = m.land(9); m.lamp(a + 4);
  // Harder: up on one, past the other. Seed 1 off the top of the second.
  a = m.gap(34); m.row(a + 1, 5, "====").jet("lift", a + 2, 6, 2, 8, 3.8, 0.65).jet("burn", a + 7, 1, 1, 15, 3, 0.35).row(a + 9, 8, "====").jet("lift", a + 10, 9, 2, 9, 3.8, 0.65, 0.4).jet("burn", a + 15, 3, 1, 16, 3, 0.35, 0.5).row(a + 17, 11, "====").jet("lift", a + 18, 12, 2, 8, 3.8, 0.65).row(a + 25, 14, "====").row(a + 9, 20, "===").seed(a + 10, 21).foe("moth", a + 12, a + 22, 22); a = m.land(9, 14); m.lamp(a + 4).foe("burr", a + 6, a + 8, 14);
  m.top = 14; pals(m, 2);
  // The surprise: a yard full of cold pipes, and a lever. Twelve seconds of steam. Go.
  a = m.land(9, 14); const L = m.pull("lever", a + 5, 14, 2); a = m.gap(52); m.row(a + 1, 12, "====").row(a + 10, 13, "====").row(a + 19, 17, "====").row(a + 28, 21, "====").row(a + 37, 25, "====").row(a + 46, 28, "====").jet("lift", a + 2, 13, 2, 9, 1, 1).jet("lift", a + 11, 14, 2, 10, 1, 1).jet("lift", a + 20, 18, 2, 10, 1, 1).jet("lift", a + 29, 22, 2, 10, 1, 1).jet("lift", a + 38, 26, 2, 9, 1, 1); valve(m, 5, L, 14); m.row(a + 28, 35, "===").seed(a + 29, 33).foe("moth", a + 14, a + 24, 27).foe("wasp", a + 33, a + 35, 32, { amp: 1.4 }); a = m.land(10, 30); m.lamp(a + 4).row(a + 6, 33, "%F%");
  // Finish: the whole works at once. Up the white, between the orange, and off the very top.
  a = m.gap(58); m.row(a + 1, 27, "====").jet("lift", a + 2, 28, 2, 9, 3.6, 0.6).jet("burn", a + 7, 14, 1, 22, 3, 0.35, 0.5).row(a + 9, 29, "====").jet("lift", a + 10, 30, 2, 9, 3.6, 0.6, 0.3).jet("burn", a + 15, 14, 1, 24, 3, 0.35).row(a + 17, 32, "====").row(a + 25, 26, "=====").jet("lift", a + 26, 27, 3, 12, 3.6, 0.6).jet("burn", a + 31, 12, 1, 22, 3, 0.35).row(a + 33, 28, "====").jet("burn", a + 39, 10, 1, 22, 3, 0.35, 0.5).row(a + 41, 22, "====").row(a + 49, 16, "====").seed(a + 27, 41).foe("wasp", a + 18, a + 21, 38, { amp: 1.4 }).foe("moth", a + 42, a + 50, 27); a = m.land(28, 12); m.jet("lift", a + 5, 12, 2, 10, 4, 0.55).row(a + 9, 19, "==").foe("dozer", a + 15, a + 19, 12).bell(a + 13); m.extra = { air: "open" }; return m.done(56, "Copper Yard", "brass");
}

/** 2 — the long belt: with it you fly, against it you crawl, and the presses do not wait. */
export function longbelt(): Level {
  const m = new Make(44); open(m, "shelf", "row"); let a = 0;
  // Learn: a belt that helps, and a jump only it can give you.
  a = belt(m, 18, 3, ">"); m.row(a + 4, 3, "ddd").row(a + 11, 3, "ddd"); a = m.gap(11); m.arc(a, 6, 11, 2); a = m.land(9, 3); m.lamp(a + 4).foe("chick", a + 5, a + 8, 3);
  // Harder: presses. Then the other way. Seed 1 on the road above, where the belt runs backwards.
  a = belt(m, 32, 5, ">"); m.stamp(a + 7, 5, 3, 8, 3.4, 7).row(a + 11, 5, "ddd").row(a + 19, 5, "ddd"); m.gap(4); a = belt(m, 28, 6, "<"); m.stamp(a + 6, 6, 2, 11, 3.4, 5).row(a + 1, 9, "===").row(a + 10, 12, "<<<<<<<<<<<<").seed(a + 20, 14).foe("burr", a + 12, a + 16, 6).row(a + 4, 11, "==").row(a + 11, 6, "ddd"); a = m.land(9, 8); m.lamp(a + 4).row(a + 6, 11, "F");
  m.top = 8; pals(m, 7);
  // The surprise: up the packing tower, where every shelf wants to throw you back down.
  a = m.land(26, 8); m.box(a + 24, 8, 2, 24).row(a + 2, 11, ">>>>>>>>").row(a + 13, 14, "<<<<<<<<<").row(a + 3, 17, ">>>>>>>>").row(a + 13, 20, "<<<<<<<<<").row(a + 3, 23, ">>>>>>>>").row(a + 13, 26, "<<<<<<<<<").row(a + 4, 29, ">>>>>>>").row(a + 16, 31, "========").stamp(a + 16, 21, 1, 5, 3.4, 4.6, 2).row(a, 26, "===").seed(a + 1, 27).foe("moth", a + 6, a + 18, 19).foe("moth", a + 6, a + 18, 32).foe("chick", a + 8, a + 18, 8); a = m.land(9, 32); m.lamp(a + 4).foe("burr", a + 6, a + 8, 32);
  // Finish: all of it, faster and faster, and every gap needs the belt before it. Seed 3 for a held jump.
  a = belt(m, 14, 32, ">"); m.stamp(a + 6, 32, 1, 5, 3.2, 6); a = m.gap(9); m.arc(a, 35, 9, 2); a = belt(m, 16, 28, ">"); m.stamp(a + 7, 28, 1, 5, 3.2, 6).row(a + 2, 28, "ddd"); a = m.gap(10); m.arc(a, 31, 10, 2).seed(a + 4, 33.4); a = belt(m, 18, 22, ">"); m.stamp(a + 5, 22, 2, 7, 3.2, 6); a = m.gap(10); m.arc(a, 25, 10, 2).foe("wasp", a + 5, a + 7, 18, { amp: 1.6 }); a = belt(m, 14, 15, ">"); m.foe("dozer", a + 4, a + 9, 15); m.gap(5); a = m.land(28, 10); m.stamp(a + 4, 10, 1, 5, 3, 6, 3).row(a + 3, 17, "==").row(a + 8, 18, "==").lamp(a + 1).bell(a + 13); return m.done(57, "The Long Belt", "brass");
}

/** 3 — the tubes: sit on the tray, and whoosh. */
export function pipes(): Level {
  const m = new Make(56); open(m, "cliff", "wide", { roof: 18 }); let a = 0; const cap = (n: number, y: number) => m.roof(m.at - n, m.at, y);
  // Learn: over a hole, up a little, down again.
  a = m.land(8, 4); cap(8, 20); a = m.gap(28); cap(28, 24); m.rideOn("tube", from(a, 4, [[0, 0], [8, 0], [14, 7], [25, 7]]), 9, 3).row(a + 3, 5, "d d").row(a + 16, 12, "d d d d"); a = m.land(10, 11); cap(10, 24); m.lamp(a + 4).foe("chick", a + 5, a + 9, 11).row(a + 5, 14, "%K%");
  // Harder: two of them. One goes on. The other goes to seed 1, and you have to jump for the first from there.
  a = m.land(9, 11); cap(9, 34); a = m.gap(46); cap(46, 36); m.rideOn("tube", from(a, 11, [[0, 0], [10, 0], [18, -6], [28, -6], [28, 2], [42, 2]]), 9.5, 4).row(a - 7, 15, "====").row(a - 3, 18, "===").rideOn("tube", from(a, 20, [[0, 0], [12, 0], [12, 8], [24, 8]]), 8.5, 4).row(a + 28, 24, "====").seed(a + 29, 25).foe("moth", a + 12, a + 24, 15).foe("spider", a + 35, a + 35, 30, { amp: 5 }).row(a + 13, 13, "d").row(a + 20, 6, "d d d d").row(a + 33, 14, "d d d d"); a = m.land(9, 13); cap(9, 34); m.lamp(a + 4).foe("burr", a + 6, a + 8, 13);
  m.top = 13; a = m.at; pals(m, 5); m.roof(a, m.at, 34);
  // The surprise: straight up. All the way up.
  a = m.land(26, 13); cap(26, 52); m.box(a + 24, 13, 2, 29).rideOn("tube", from(a + 6, 13.3, [[0, 0], [0, 27], [9, 29]]), 12, 3); for (let y = 17; y < 40; y += 3) m.put(a + 7, y, "d"); m.row(a + 19, 41, "=====").row(a + 13, 27, "=====").seed(a + 15, 26).foe("moth", a + 11, a + 20, 32).foe("chick", a + 12, a + 20, 13).row(a + 1, 30, "==").row(a + 12, 20, "====").row(a + 19, 23, "===="); a = m.land(9, 42); cap(9, 53); m.lamp(a + 4).row(a + 6, 45, "%F%");
  // Finish: down, round, up, and out at the far end of the works, with a jump from tray to tray in the middle.
  a = m.gap(92); cap(92, 53); m.rideOn("tube", from(a, 42, [[0, 0], [7, 0], [7, -24], [18, -24], [18, -10], [30, -10], [40, -20], [46, -20]]), 13, 4).rideOn("tube", from(a + 52, 21, [[0, 0], [9, 0], [9, 16], [20, 16], [28, 4], [28, -4], [36, -4]]), 13, 4).seed(a + 50, 26).foe("wasp", a + 48, a + 50, 30, { amp: 1 }).foe("moth", a + 26, a + 34, 24).foe("moth", a + 68, a + 78, 30); for (let k = 0; k < 7; k++) m.put(a + 8, 39 - k * 3, "d").put(a + 62, 23 + k * 2, "d"); m.row(a + 22, 34, "d d d d").row(a + 63, 39, "d d d d"); a = m.land(28, 16); cap(28, 36); m.lamp(a + 1).jet("lift", a + 5, 16, 2, 9, 4, 0.55).row(a + 9, 22, "==").foe("dozer", a + 15, a + 19, 16).bell(a + 13); m.extra = { air: "cave" }; return m.done(58, "The Pipe Maze", "pipes");
}

/** 4 — the clockwork tower: it has stopped. Get inside and set it going. */
export function clockwork(): Level {
  const m = new Make(72); open(m, "pillar", "heap", { roof: 14 }); let a = 0; const cap = (n: number, y: number) => m.roof(m.at - n, m.at, y);
  // Learn: one cog.
  a = m.gap(16); cap(16, 20); m.wheel(a + 8, 6, 4.4, 5, 3, 15).arc(a + 6, 12, 5, 1); a = m.land(10, 7); cap(10, 20); m.lamp(a + 3).foe("chick", a + 5, a + 9, 7);
  // Harder: two cogs and the pendulum. Seed 1 at the end of its swing.
  a = m.gap(42); cap(42, 34); m.wheel(a + 8, 10, 4.6, 5, 3, 14).hang(a + 21, 32, 19, 4, 4.8).wheel(a + 34, 14, 4.6, 5, 3, -14).seed(a + 13, 22).foe("moth", a + 16, a + 26, 23).arc(a + 18, 17, 7, 0).foe("spider", a + 28, a + 28, 28, { amp: 4 }); a = m.land(9, 16); cap(9, 32); m.lamp(a + 4).foe("burr", a + 6, a + 8, 16);
  m.top = 16; a = m.at; pals(m, 4); m.roof(a, m.at, 36);
  // The surprise: everything in here stands still. One lever, and the whole tower wakes.
  a = m.land(34, 16); cap(34, 70); m.box(a + 32, 16, 2, 40).box(a, 28, 2, 42); const L = m.pull("lever", a + 5, 16, 2), k = m.lifts.length; m.wheel(a + 14, 23, 5, 5, 3, 13).wheel(a + 23, 32, 5, 5, 3, -13).wheel(a + 12, 41, 5, 5, 3, 13).wheel(a + 23, 49, 4.6, 5, 3, -12); for (const l of m.lifts.slice(k)) l.pull = L; m.row(a + 2, 32, "====").seed(a + 3, 33).row(a + 28, 40, "====").row(a + 2, 49, "===").row(a + 28, 54, "====").foe("moth", a + 6, a + 16, 34).foe("moth", a + 14, a + 26, 56).foe("chick", a + 14, a + 24, 16).arc(a + 12, 31, 5, 0).arc(a + 20, 40, 5, 0).arc(a + 10, 48, 5, 0); a = m.land(9, 56); cap(9, 70); m.lamp(a + 4).row(a + 6, 59, "%W%");
  // Finish: across the face of the clock, on its hands. Seed 3 on the hub.
  a = m.gap(66); cap(66, 71); m.row(a + 1, 53, "===").wheel(a + 24, 46, 16, 10, 4, 34).row(a + 23, 46, "===").seed(a + 24, 47).hang(a + 48, 66, 25, 4, 4.8).row(a + 56, 38, "========").foe("moth", a + 12, a + 34, 54).foe("wasp", a + 42, a + 44, 52, { amp: 1.6 }).arc(a + 16, 64, 15, 0).arc(a + 45, 44, 7, 0); a = m.land(28, 34); cap(28, 52); m.wheel(a + 7, 39, 3.4, 4, 2, 10).foe("dozer", a + 15, a + 19, 34).bell(a + 13); m.extra = { air: "cave" }; return m.done(59, "The Clockwork Tower", "pipes");
}

/** 6 — the boiler is rising: three tanks, each filling faster. */
export function boiler(): Level {
  const m = new Make(56); open(m, "steps", "single", { roof: 14 }); let a = 0; const cap = (n: number, y: number) => m.roof(m.at - n, m.at, y);
  // Learn: it fills slowly. Up.
  a = m.land(20, 3); cap(20, 30); m.box(a + 18, 3, 2, 12).row(a + 2, 6, "=====").row(a + 9, 9, "=====").row(a + 3, 12, "=====").row(a + 11, 14, "=======").row(a, 16, "===").seed(a + 1, 17).tide(a, 3, 18, 10, 16, { x: a + 4, y: 6, w: 14, h: 4 }); a = m.land(9, 15); cap(9, 28); m.lamp(a + 4).foe("burr", a + 6, a + 8, 15);
  m.top = 15; a = m.at; pals(m, 1); m.roof(a, m.at, 34);
  // Harder: steps that give way, and steam that helps.
  a = m.land(24, 15); cap(24, 46); m.box(a + 22, 15, 2, 19).row(a + 2, 18, "ccccc").row(a + 9, 20, "====").jet("lift", a + 10, 21, 2, 8, 3.6, 0.65).row(a + 14, 27, "=====").row(a + 5, 30, "=====").row(a + 13, 33, "=========").foe("moth", a + 4, a + 14, 26).row(a, 33, "===").seed(a + 1, 34).tide(a, 15, 22, 17, 20, { x: a + 5, y: 18, w: 14, h: 4 }); a = m.land(9, 34); cap(9, 48); m.lamp(a + 4).row(a + 6, 37, "%F%");
  // The surprise: the wall gives. It comes after you, along the pipes.
  a = m.gap(16); cap(16, 50); m.row(a + 1, 34, "ccc").row(a + 6, 35, "ccc").jet("burn", a + 4, 28, 1, 14, 3, 0.35).row(a + 11, 35, "====").arc(a + 2, 38, 11, 1); a = m.land(52, 24); cap(52, 50); m.box(a + 50, 24, 2, 12).row(a + 1, 32, "=====").row(a + 8, 30, "=====").row(a + 15, 28, "=====").row(a + 22, 30, "=====").row(a + 29, 32, "=====").row(a + 37, 34, "====").row(a + 44, 36, "======").row(a + 22, 36, "===").seed(a + 23, 37).tide(a, 24, 50, 13, 13, { x: a + 1, y: 32, w: 9, h: 6 }).foe("moth", a + 12, a + 22, 36).foe("wasp", a + 32, a + 34, 37, { amp: 1.4 }).arc(a + 3, 35, 3, 0).arc(a + 10, 33, 3, 0).arc(a + 17, 31, 3, 0).arc(a + 24, 33, 3, 0).arc(a + 31, 35, 3, 0); a = m.land(9, 36); cap(9, 50); m.lamp(a + 4).foe("burr", a + 6, a + 8, 36);
  // Finish: the escape pipe, straight out through the top.
  a = m.gap(50); cap(50, 54); m.rideOn("tube", from(a, 36, [[0, 0], [8, 0], [8, -14], [20, -14], [20, 8], [30, 8], [45, -4]]), 12.5, 3).foe("moth", a + 24, a + 34, 50).foe("wasp", a + 12, a + 15, 31, { amp: 1.4 }); for (let k = 0; k < 5; k++) m.put(a + 9, 33 - k * 2, "d").put(a + 21, 25 + k * 3, "d"); a = m.land(28, 30); cap(28, 48); m.jet("lift", a + 6, 30, 2, 10, 4, 0.55).row(a + 10, 36, "==").lamp(a + 2).foe("dozer", a + 15, a + 19, 30).bell(a + 14); m.extra = { air: "cave" }; return m.done(61, "Boiler Rising", "pipes");
}

/** 7 — the crane yard in the rain: ride the loads, and then drive the crane. */
export function craneyard(): Level {
  const m = new Make(54); open(m, "tunnel", "slant", { h: 4 }); let a = 0;
  // Learn: one load, on one long chain.
  m.rise(8); a = m.land(8, 8); a = m.gap(20); m.hang(a + 9, 24, 16, 5, 5).arc(a + 6, 12, 7, 0); a = m.land(12, 9); m.lamp(a + 3).foe("chick", a + 6, a + 11, 9).row(a + 6, 12, "%o%");
  // Harder: loads that swing and loads that climb. Seed 1 at the top of the hoist.
  a = m.gap(44); m.hang(a + 7, 27, 17, 4, 4.8).lift(a + 17, 9, 4, 0, 12, 7).hang(a + 31, 34, 17, 4, 4.8, 0.5).row(a + 16, 24, "====").seed(a + 17, 25.6).foe("moth", a + 20, a + 30, 27).foe("wasp", a + 11, a + 13, 19, { amp: 1.6 }).row(a + 38, 18, "====").arc(a + 28, 21, 7, 0); a = m.land(9, 18); m.lamp(a + 4).foe("burr", a + 6, a + 8, 18);
  m.top = 18; pals(m, 3);
  // The surprise: the big crane is only waiting for somebody to pull the lever. Then it carries everything across at once: get on.
  a = m.land(9, 18); const L = m.pull("lever", a + 5, 18, 2); a = m.gap(56); const k = m.lifts.length; m.lift(a + 1, 17, 4, 11, 4, 7).lift(a + 27, 20, 4, -11, 4, 7).lift(a + 30, 25, 4, 12, 3, 7).lift(a + 51, 31, 3, -6, 0, 5); for (const l of m.lifts.slice(k)) l.pull = L; m.row(a + 14, 25, "===").seed(a + 15, 26).foe("moth", a + 8, a + 20, 26).foe("wasp", a + 34, a + 38, 33, { amp: 1.6 }).arc(a + 4, 22, 9, 1).arc(a + 32, 30, 9, 1); a = m.land(10, 32); m.lamp(a + 4).row(a + 6, 35, "%W%");
  // Finish: right over the harbour in the storm, load to load. Seed 3 out on the long chain.
  a = m.gap(70); m.hang(a + 8, 50, 18, 4, 4.6).row(a + 18, 32, "====").hang(a + 30, 50, 20, 4, 5, 0.5).row(a + 39, 29, "======").lamp(a + 41, 30).hang(a + 52, 46, 19, 4, 4.8).row(a + 63, 25, "====").seed(a + 45, 35).foe("moth", a + 20, a + 38, 40).foe("wasp", a + 42, a + 43, 36, { amp: 1.2 }).foe("moth", a + 54, a + 62, 34).arc(a + 5, 34, 7, 0).arc(a + 27, 32, 7, 0).arc(a + 49, 29, 7, 0); let b = m.land(5, 22); b = m.rise(12); a = m.land(28); m.spud(b, a + 4, 1, 1, 6).lift(a + 6, 13, 3, 3, 6, 5).bell(a + 14); m.extra = { storm: true, air: "storm" }; return m.done(62, "The Crane Yard", "brass");
}

/** 8 — the Great Boiler: every machine once more, and the biggest kettle in the world. */
export function greatboiler(): Level {
  const m = new Make(54); open(m, "stones", "chime", { roof: 14 }); let a = 0; const cap = (n: number, y: number) => m.roof(m.at - n, m.at, y);
  // Belts, presses and flames.
  a = belt(m, 28, 3, ">"); cap(28, 18); m.stamp(a + 6, 3, 1, 5, 3.2, 7).jet("burn", a + 12, 3, 1, 5, 3, 0.4).stamp(a + 17, 3, 1, 5, 3.2, 7).row(a + 10, 3, "d").row(a + 14, 3, "d").row(a + 22, 8, "===").seed(a + 23, 9); a = m.gap(11); cap(11, 22); m.arc(a, 7, 11, 2); a = m.land(9, 4); cap(9, 22); m.lamp(a + 4).foe("burr", a + 6, a + 8, 4);
  // A tube, a cog, and a pendulum. Seed 1 at the end of its swing.
  a = m.gap(28); cap(28, 34); m.rideOn("tube", from(a, 4, [[0, 0], [7, 0], [7, 14], [16, 14]]), 11, 3); for (let k = 0; k < 4; k++) m.put(a + 8, 7 + k * 3, "d"); m.row(a + 21, 16, "======"); a = m.gap(26); cap(26, 38); m.hang(a + 12, 36, 20, 4, 4.8).seed(a + 20, 24).foe("moth", a + 6, a + 18, 28).arc(a + 9, 18, 7, 0); a = m.land(9, 17); cap(9, 34); m.lamp(a + 4).row(a + 6, 20, "F");
  // The tank, with a valve: steam for a moment, and water for good. Seed 2 on the wrong side.
  a = m.land(24, 17); cap(24, 50); m.box(a + 22, 17, 2, 20); const L = m.pull("lever", a + 5, 17, 2); m.jet("lift", a + 9, 17, 3, 11, 1, 1).jet("lift", a + 15, 27, 3, 12, 1, 1); valve(m, 2, L, 16); m.row(a + 13, 26, "=======").row(a + 2, 23, "====").row(a + 2, 28, "====").seed(a + 3, 29).row(a + 17, 36, "=====").foe("chick", a + 13, a + 19, 17).foe("moth", a + 4, a + 12, 33).row(a + 8, 32, "===").tide(a, 17, 22, 17, 22, { x: a + 8, y: 20, w: 12, h: 6 }); a = m.land(9, 37); cap(9, 50); m.lamp(a + 4).row(a + 6, 40, "%W%"); a = m.land(2, 37); m.roof(a, a + 2, 43).box(a, 37, 2, 6, "E");
  // The Great Kettle.
  a = m.land(30, 32); m.roof(a, a + 30, 50).row(a + 6, 35, "===").row(a + 21, 35, "===").jet("burn", a + 14, 32, 2, 5, 5, 0.3); m.boss = { shut: true, a, b: a + 30, y: 32, hops: false, kind: "teapot", hp: 7, name: "The Great Kettle" }; const g = m.land(2, 32); m.roof(g, g + 2, 46).box(g, 32, 2, 14, "G"); a = m.land(28, 32); m.roof(a, a + 28, 51).jet("lift", a + 6, 32, 2, 10, 4, 0.55).row(a + 10, 38, "==").bell(a + 15); m.extra = { air: "cave" }; return m.done(63, "The Great Boiler", "pipes");
}

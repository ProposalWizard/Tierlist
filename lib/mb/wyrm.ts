/**
 * lib/mb/wyrm.ts — World 8, the Dragon's Back, built again the way Worlds 1 to 7 were (Mikey, 30 Dec 2026: "keep working"). One
 * great idea for each place, in four steps: learn it somewhere safe, the same but harder, a surprise that changes it, one big
 * finish. The seventh place, the flight, is in moments.ts. The last castle asks for something from every world before it.
 */
import { Make, type Level } from "./make"; import { open } from "./openers"; import { pals } from "./kitchen";
type P = [number, number]; const from = (x: number, y: number, p: P[]) => p.map(([q, r]) => [x + q, y + r] as P);
const belt = (m: Make, n: number, h: number, c: string) => { const a = m.land(n, h); m.row(a, h - 1, c.repeat(n)); return a; };

/** 1 — over the scales of its tail. It is not quite asleep. */
export function tail(): Level {
  const m = new Make(58); open(m, "cliff", "split"); let a = 0, b = 0;
  // Learn: scales are slides.
  m.rise(9); a = m.land(7); m.foe("cinder", a + 2, a + 5, 9); b = m.hill(4, true); m.trail(b, m.at); m.land(5); m.rise(9); a = m.land(9); m.lamp(a + 4);
  // Harder: with something rolling down them. Seed 1 between two spines.
  for (let i = 0; i < 3; i++) { b = m.hill(5, true); m.trail(b, m.at); m.land(3); a = m.gap(6); m.jet("burn", a + 2, 0, 2, 9, 3.2, 0.35, i * 0.33).arc(a, 8, 6, 1); if (i === 1) m.seed(a + 3, 13); a = m.land(6, 8); if (i) m.foe(i > 1 ? "goon" : "cinder", a + 1, a + 4, 8); } b = m.rise(16); a = m.land(9); m.spud(b + 1, a + 6, -1, 2, 6).lamp(a + 7);
  m.top = 16; pals(m, 4);
  // The surprise: it has felt you. Run, all the way along the back, with what it has shaken loose behind you.
  m.rise(24); a = m.land(18); const x = a; m.lamp(a + 2); b = m.hill(16); m.trail(b, m.at); m.land(6); a = m.gap(4); m.arc(a, 19, 4, 1); a = m.land(8, 16); b = m.rise(20); m.trail(b, m.at); m.land(5); b = m.hill(12); m.trail(b, m.at); a = m.land(7); m.gap(4); a = m.land(10, 12); m.row(a + 4, 12, "ddd"); b = m.hill(6); m.trail(b, m.at); a = m.land(8); m.boulder(x + 1.5, m.at - 1, 7.6, { x: x + 9, y: 24, w: 6, h: 9 }); m.seed(x + 24, 25); a = m.gap(9); m.arc(a, 9, 9, 1); a = m.land(10, 7); m.lamp(a + 4).row(a + 6, 10, "%F%");
  // Finish: up the ridge of its back, spine by spine, before each one drops. Seed 3 over the tallest.
  a = m.gap(62); [[2, 9, 4], [10, 12, 4], [18, 15, 4], [26, 19, 4], [34, 23, 5], [44, 21, 4], [53, 18, 5]].forEach(([q, y, n], i) => { m.row(a + q, y, "c".repeat(n)).arc(a + q + n, y + 4, 3, 1); if (i % 2) m.jet("burn", a + q - 3, 0, 2, y + 6, 3.2, 0.35, i * 0.2); }); m.seed(a + 36, 27.4).foe("moth", a + 12, a + 22, 23).foe("wasp", a + 30, a + 32, 29, { amp: 1.4 }).foe("moth", a + 44, a + 54, 28); a = m.land(28, 16); m.foe("goon", a + 14, a + 18, 16).put(a + 6, 16, "S").row(a + 8, 23, "==").bell(a + 12); m.extra = { air: "fire" }; return m.done(72, "The Dragon's Tail", "dragon");
}

/** 2 — the bone bridge: it falls behind you, over fire. */
export function bones(): Level {
  const m = new Make(56); open(m, "tunnel", "row", { h: 6 }); let a = 0;
  // Learn.
  a = m.gap(18); m.row(a, 5, "c".repeat(18)).arc(a + 3, 8, 12, 1).jet("burn", a + 8, 0, 1, 9, 3.4, 0.3); a = m.land(11, 6); m.lamp(a + 3).foe("goon", a + 6, a + 10, 6);
  // Harder: ribs that swing. Seed 1 between them.
  a = m.gap(46); m.hang(a + 8, 24, 16, 4, 4.6).row(a + 15, 9, "ccccc").hang(a + 26, 27, 17, 4, 4.6, 0.5).row(a + 33, 12, "ccccc").row(a + 40, 13, "cccc").row(a + 16, 17, "===").seed(a + 17, 17).jet("burn", a + 21, 0, 1, 15, 3, 0.35).foe("moth", a + 12, a + 22, 21).foe("wasp", a + 36, a + 37, 18, { amp: 1.4 }); a = m.land(9, 14); m.lamp(a + 4).foe("cinder", a + 6, a + 8, 14);
  m.top = 14; pals(m, 2);
  // The surprise: pull it down yourself. What was the roof is now the way.
  a = m.land(9, 14); const L = m.pull("lever", a + 5, 14, 2); a = m.gap(44); m.spikes(L, 24, [[a + 3, 15, 4], [a + 11, 18, 4], [a + 19, 21, 4], [a + 27, 24, 4], [a + 35, 27, 4]]).jet("burn", a + 9, 0, 1, 22, 3, 0.35).jet("burn", a + 25, 0, 1, 28, 3, 0.35, 0.5).row(a + 11, 26, "===").seed(a + 12, 25).foe("moth", a + 14, a + 26, 31).arc(a + 7, 20, 4, 1).arc(a + 15, 23, 4, 1).arc(a + 23, 26, 4, 1).arc(a + 31, 29, 4, 1); a = m.land(10, 29); m.lamp(a + 4).row(a + 6, 32, "%K%");
  // Finish: the spine, from one end to the other. It never stops falling, so nor do you.
  a = m.gap(92); m.row(a, 28, "c".repeat(16)).row(a + 19, 29, "c".repeat(9)).row(a + 31, 31, "c".repeat(9)).row(a + 43, 29, "c".repeat(12)).row(a + 58, 26, "c".repeat(9)).row(a + 70, 23, "c".repeat(9)).row(a + 82, 20, "c".repeat(8)).jet("burn", a + 9, 14, 1, 18, 3, 0.35).jet("burn", a + 29, 14, 1, 18, 3, 0.35, 0.5).jet("burn", a + 49, 14, 1, 19, 3, 0.35).jet("burn", a + 68, 10, 1, 18, 3, 0.35, 0.5).seed(a + 41, 35.6).foe("spark", a + 23, a + 26, 30).foe("moth", a + 34, a + 46, 38).foe("wasp", a + 63, a + 64, 32, { amp: 1.4 }).foe("spark", a + 73, a + 77, 24).arc(a + 15, 32, 5, 1).arc(a + 39, 34, 5, 0).arc(a + 54, 32, 5, 1).arc(a + 66, 29, 5, 1); a = m.land(28, 18); m.row(a + 3, 21, "cc").row(a + 7, 24, "cc").foe("goon", a + 14, a + 18, 18).bell(a + 11); m.extra = { air: "fire" }; return m.done(73, "The Bone Bridge", "dragon");
}

/** 3 — the forge: belts, hammers, and iron that floats. */
export function forge(): Level {
  const m = new Make(50); open(m, "stones", "row", { roof: 14 }); let a = 0; const cap = (n: number, y: number) => m.roof(m.at - n, m.at, y);
  // Learn: hammer, flame, hammer.
  a = belt(m, 26, 3, ">"); cap(26, 16); m.stamp(a + 6, 3, 1, 5, 3.2, 7).jet("burn", a + 12, 3, 1, 5, 3.2, 0.4).stamp(a + 17, 3, 1, 5, 3.2, 7).row(a + 9, 3, "dd").row(a + 14, 3, "dd"); a = m.land(9, 5); cap(9, 17); m.lamp(a + 4).foe("goon", a + 5, a + 8, 5);
  // Harder: over the melt, on belts that go the wrong way. Seed 1 on the slow road.
  a = m.hot(38, 2); cap(38, 28); m.row(a + 1, 5, ">>>>>>").stamp(a + 3, 6, 1, 5, 3, 6).row(a + 10, 7, "<<<<<<").jet("burn", a + 13, 8, 1, 5, 3, 0.4).row(a + 19, 9, ">>>>>>").stamp(a + 21, 10, 1, 5, 3, 6).row(a + 28, 11, "<<<<<<<").row(a + 10, 13, "=====").row(a + 16, 16, "====").seed(a + 17, 17).foe("moth", a + 20, a + 30, 18); a = m.land(9, 12); cap(9, 28); m.lamp(a + 4).foe("cinder", a + 6, a + 8, 12);
  m.top = 12; a = m.at; pals(m, 3); m.roof(a, m.at, 32);
  // The surprise: the furnace is filling. That is iron on it, and iron floats here.
  a = m.land(5, 12); cap(5, 46); a = m.gap(40); cap(40, 46); m.sea(a, 40, 4, 22, 11).box(a + 9, 0, 3, 11).float(a + 1, 5, 5).float(a + 14, 5, 5).box(a + 22, 0, 3, 16).float(a + 27, 5, 5).row(a + 35, 23, "=====").row(a + 8, 24, "=====").seed(a + 10, 27).arc(a + 5, 30, 8, 1).arc(a + 19, 30, 7, 1).foe("moth", a + 12, a + 22, 34); a = m.land(12, 23); cap(12, 44); m.lamp(a + 4).row(a + 6, 26, "%W%");
  // Finish: the long line, all to one beat. Left foot, right foot.
  a = belt(m, 24, 25, ">"); cap(24, 40); m.stamp(a + 5, 25, 3, 6, 3, 7).row(a + 8, 25, "d").row(a + 14, 25, "d"); a = m.gap(8); cap(8, 40); m.arc(a, 28, 8, 1); a = belt(m, 26, 22, "<"); cap(26, 38); m.jet("burn", a + 5, 22, 1, 5, 3, 0.35).stamp(a + 9, 22, 1, 5, 3, 7).jet("burn", a + 15, 22, 1, 5, 3, 0.35, 0.5).stamp(a + 19, 22, 1, 5, 3, 7).row(a + 7, 28, "===").row(a + 13, 31, "===").seed(a + 14, 32); a = m.gap(8); cap(8, 38); m.arc(a, 25, 8, 1); a = belt(m, 18, 19, ">"); cap(18, 36); m.stamp(a + 5, 19, 2, 7, 3, 7).foe("goon", a + 14, a + 16, 19); a = m.land(28, 16); cap(28, 34); m.stamp(a + 5, 16, 1, 5, 3, 6, 3).row(a + 3, 23, "==").row(a + 9, 24, "==").lamp(a + 1).bell(a + 14); m.extra = { air: "cave" }; return m.done(74, "The Forge", "keep");
}

/** 4 — dragon's breath: when it breathes in, you go. When it breathes out, get down. */
export function breath(): Level {
  const m = new Make(56); open(m, "crates", "wide", { h: 4 }); let a = 0;
  // Learn: out, and in.
  a = m.land(30, 4); m.gust(a + 2, 4, 28, 14, -8, 5, 0.45).gust(a + 2, 4, 28, 14, 6, 5, 0.45, 0.5).row(a + 5, 4, "d d d d d d d d d").box(a + 12, 4, 2, 2).foe("cinder", a + 16, a + 22, 4); a = m.land(9, 6); m.lamp(a + 4);
  // Harder: over the fire, on the breath in. Seed 1 in the hot air above it.
  a = m.hot(40, 2); m.gust(a - 2, 3, 44, 24, 7.5, 6, 0.5).gust(a - 2, 3, 44, 24, -6, 6, 0.4, 0.5).row(a + 9, 7, "=====").jet("burn", a + 16, 2, 1, 12, 3, 0.4).row(a + 19, 9, "=====").jet("burn", a + 26, 2, 1, 14, 3, 0.4, 0.5).row(a + 29, 11, "=====").row(a + 19, 15, "===").seed(a + 20, 16).arc(a + 2, 10, 6, 1).arc(a + 14, 12, 4, 1).arc(a + 24, 14, 4, 1).foe("wasp", a + 31, a + 33, 17, { amp: 1.4 }); a = m.land(9, 12); m.lamp(a + 4).foe("goon", a + 6, a + 8, 12);
  m.top = 12; pals(m, 6);
  // The surprise: up its throat. Hot on one side, warm on the other, and it swallows.
  a = m.land(26, 12); m.box(a + 24, 12, 2, 29).jet("lift", a + 4, 12, 3, 11, 3.6, 0.7).jet("burn", a + 9, 12, 1, 9, 3.6, 0.4, 0.3).row(a + 11, 19, "=====").jet("lift", a + 13, 20, 2, 9, 3.6, 0.7, 0.4).row(a + 17, 27, "======").row(a + 5, 29, "=====").jet("burn", a + 11, 26, 1, 9, 3.6, 0.35).jet("lift", a + 6, 30, 2, 9, 3.6, 0.7, 0.2).row(a + 11, 37, "=====").row(a + 18, 40, "======").row(a, 35, "===").seed(a + 1, 36).foe("moth", a + 8, a + 20, 33).foe("spark", a + 18, a + 21, 28); a = m.land(9, 41); m.lamp(a + 4).row(a + 6, 44, "%F%");
  // Finish: it breathes out, and there is nothing under you. Fly.
  a = m.gap(78); m.gust(a - 2, 6, 82, 50, 9).row(a + 17, 34, "====").wind(a + 28, 18, 5, 20).row(a + 41, 32, "====").jet("burn", a + 37, 6, 1, 20, 3, 0.4).wind(a + 52, 14, 5, 19).row(a + 65, 25, "====").arc(a + 2, 45, 13, 1).arc(a + 21, 38, 7, 1).arc(a + 33, 38, 7, 0).arc(a + 45, 36, 7, 1).arc(a + 57, 32, 7, 0).seed(a + 36, 38.4).foe("wasp", a + 22, a + 25, 42, { amp: 1.6 }).foe("moth", a + 44, a + 52, 40); a = m.land(28, 18); m.jet("lift", a + 6, 18, 2, 10, 3.8, 0.55).row(a + 10, 25, "==").foe("goon", a + 16, a + 20, 18).bell(a + 14); m.extra = { air: "fire" }; return m.done(75, "Dragon's Breath", "dragon");
}

/** 5 — the armoury: axes, chains, and a cannonball as tall as a house. */
export function armoury(): Level {
  const m = new Make(50); open(m, "knoll", "single", { h: 4, roof: 15 }); let a = 0; const cap = (n: number, y: number) => m.roof(m.at - n, m.at, y);
  // Learn: axes.
  a = m.gap(24); cap(24, 22); m.row(a + 1, 4, "=====").swing(a + 7, 16, 7.4, 3).row(a + 9, 6, "=====").swing(a + 15, 18, 7.4, 3, 0.5).row(a + 17, 8, "=====").arc(a + 6, 9, 3, 1).arc(a + 14, 11, 3, 1); a = m.land(9, 9); cap(9, 22); m.lamp(a + 4).foe("goon", a + 5, a + 8, 9);
  // Harder: a shield on a chain to stand on, and axes in between. Seed 1 over the second axe.
  a = m.gap(48); cap(48, 36); m.hang(a + 7, 27, 17, 4, 4.6).row(a + 14, 11, "====").swing(a + 20, 27, 9, 3).hang(a + 27, 30, 17, 4, 4.6, 0.5).row(a + 34, 14, "====").swing(a + 40, 30, 9, 3, 0.4).row(a + 43, 15, "====").row(a + 19, 21, "===").seed(a + 20, 20).foe("moth", a + 10, a + 18, 20); a = m.land(9, 15); cap(9, 30); m.lamp(a + 4).foe("cinder", a + 6, a + 8, 15);
  m.top = 15; a = m.at; pals(m, 5); m.roof(a, m.at, 32);
  // The surprise: the cannon at the end of the hall is loaded.
  const r = m.land(16, 15); m.gap(4); let q = m.land(13, 15); m.arc(q - 4, 18, 4, 1).row(q + 5, 15, "x").row(q + 5, 16, "x"); m.gap(4); q = m.land(13, 15); m.arc(q - 4, 18, 4, 1).put(q + 3, 15, "S").row(q + 5, 22, "===").seed(q + 6, 23); m.gap(5); q = m.land(12, 15); m.arc(q - 5, 18, 5, 1).row(q + 3, 15, "ddd"); m.gap(4); q = m.land(9, 15); m.arc(q - 4, 18, 4, 1); m.roof(r, q + 9, 29); m.roller(r + 2.5, 15, q + 8.6, 7.8, { x: r + 9, y: 15, w: 6, h: 9 }); a = m.gap(7); cap(7, 30); m.arc(a, 18, 7, 1); a = m.land(9, 13); cap(9, 30); m.lamp(a + 4).row(a + 6, 16, "%K%");
  // Finish: the hall of blades. Lever first: the shields come down, and the axes are already swinging.
  a = m.land(9, 13); cap(9, 44); const L = m.pull("lever", a + 5, 13, 2); a = m.gap(60); cap(60, 48); m.spikes(L, 24, [[a + 3, 14, 4], [a + 12, 17, 4], [a + 21, 20, 4], [a + 30, 23, 4], [a + 40, 21, 4], [a + 50, 18, 4]], 0.3).swing(a + 10, 34, 13, 3).swing(a + 19, 37, 13, 3, 0.4).swing(a + 28, 40, 13, 3, 0.8).swing(a + 37, 40, 13, 3, 0.2).swing(a + 47, 37, 13, 3, 0.6).row(a + 30, 31, "===").seed(a + 31, 27.2).foe("moth", a + 40, a + 50, 29).arc(a + 7, 19, 5, 1).arc(a + 25, 26, 5, 1).arc(a + 44, 25, 5, 1); a = m.land(28, 17); cap(28, 36); m.lamp(a + 1).swing(a + 7, 29, 7, 2.8).put(a + 10, 17, "S").row(a + 12, 24, "==").foe("goon", a + 18, a + 21, 17).bell(a + 16); m.extra = { air: "cave" }; return m.done(76, "The Armoury", "keep");
}

/** 6 — under the dark wing: a storm, no light, and at the end of it the wing lifts. */
export function darkwing(): Level {
  const m = new Make(62); open(m, "pillar", "single"); let a = 0;
  // Learn: lights in the dark, and wind over a drop.
  m.rise(8); a = m.land(9); m.lamp(a + 2); a = m.gap(26); m.plate(a - 2, 8, 8, [[a + 1, 9, 4], [a + 8, 11, 4], [a + 15, 12, 4]]).wind(a + 21, 4, 4, 14).arc(a + 5, 13, 3, 0).arc(a + 12, 15, 3, 0).foe("moth", a + 6, a + 14, 18); a = m.land(11, 13); m.lamp(a + 3).foe("goon", a + 6, a + 10, 13).row(a + 6, 16, "%C%");
  // Harder: the storm comes from both sides. Seed 1 where only the warm air goes.
  a = m.gap(48); m.gust(a - 2, 6, 52, 34, 7, 6, 0.46).gust(a - 2, 6, 52, 34, -7, 6, 0.46, 0.5).row(a + 7, 13, "=====").wind(a + 17, 4, 5, 19).row(a + 25, 17, "=====").hang(a + 38, 37, 18, 4, 4.8).seed(a + 19, 26).foe("wasp", a + 12, a + 14, 21, { amp: 1.6 }).foe("moth", a + 26, a + 34, 25).arc(a + 2, 16, 5, 1).arc(a + 29, 22, 5, 1); a = m.land(9, 19); m.lamp(a + 4).foe("cinder", a + 6, a + 8, 19);
  m.top = 19; pals(m, 0);
  // The surprise: climb the wing itself. There is a lever where it joins the back.
  a = m.land(34, 19); m.box(a + 32, 19, 2, 22).row(a + 3, 22, "=====").row(a + 10, 25, "=====").row(a + 17, 28, "=====").row(a + 9, 31, "=====").row(a + 2, 34, "=====").row(a + 10, 37, "=====").row(a + 18, 40, "==============").row(a + 26, 32, "===").seed(a + 27, 33).foe("moth", a + 8, a + 20, 35).foe("spark", a + 18, a + 20, 29).foe("cinder", a + 12, a + 24, 19).foe("wasp", a + 6, a + 7, 30, { amp: 1.6 }); const L = m.pull("lever", a + 28, 41, 2); m.box(a + 32, 41, 1, 7).door(L, a + 32, 41, 1, 7).lamp(a + 24, 41); a = m.land(8, 41); m.row(a + 5, 44, "F");
  // Finish: it lifts, there is the sky again, and you are on the wind under it.
  a = m.gap(84); m.gust(a - 2, 8, 88, 54, 8.5, 5, 1, 0, L).row(a + 17, 37, "====").wind(a + 28, 22, 5, 20).row(a + 41, 36, "====").hang(a + 56, 52, 18, 4, 4.6).wind(a + 68, 14, 5, 17).arc(a + 2, 45, 13, 1).arc(a + 21, 41, 7, 1).arc(a + 33, 43, 7, 0).arc(a + 45, 40, 7, 1).arc(a + 73, 32, 7, 0).seed(a + 36, 42.4).foe("moth", a + 18, a + 26, 47).foe("wasp", a + 44, a + 46, 45, { amp: 1.6 }).foe("moth", a + 62, a + 70, 42); a = m.land(28, 24); m.wind(a + 6, 24, 3, 9).row(a + 11, 31, "==").foe("goon", a + 16, a + 20, 24).bell(a + 14); m.extra = { storm: true, air: "storm", dark: true, lit: L }; return m.done(77, "The Dark Wing", "dragon");
}

/** 8 — Dragon Castle: something from every world on the way here. Pilfer has nowhere left to run. */
export function dragoncastle(): Level {
  const m = new Make(58); open(m, "posts", "heap", { h: 4, roof: 15 }); let a = 0; const cap = (n: number, y: number) => m.roof(m.at - n, m.at, y);
  // The mountain: iron on the melt. The isles: up with the wind.
  a = m.gap(34); cap(34, 30); m.sea(a, 34, 2, 7, 7).float(a + 2, 4, 3).box(a + 10, 0, 3, 8).float(a + 16, 4, 3).wind(a + 24, 9, 4, 13, { every: 4, on: 0.65 }).row(a + 29, 17, "====").arc(a + 6, 12, 4, 0).foe("moth", a + 12, a + 20, 17); a = m.land(9, 18); cap(9, 34); m.lamp(a + 4).foe("goon", a + 5, a + 8, 18);
  // The snow: a lever, and the way falls out of the roof. The fair: off the bumpers. Seed 1 over the last of them.
  a = m.land(8, 18); cap(8, 40); const L = m.pull("lever", a + 4, 18, 2); a = m.gap(44); cap(44, 46); m.spikes(L, 20, [[a + 3, 19, 4], [a + 11, 22, 4]]).bump([[a + 20, 23], [a + 28, 25], [a + 36, 27]], 1.4).seed(a + 36, 34).jet("burn", a + 9, 4, 1, 22, 3, 0.35).foe("wasp", a + 7, a + 10, 27, { amp: 1.4 }).foe("moth", a + 22, a + 32, 34).arc(a + 22, 29, 4, 1).arc(a + 30, 31, 4, 1); a = m.land(9, 28); cap(9, 44); m.lamp(a + 4).row(a + 6, 31, "F");
  // The works: a belt, a hammer, and a tube. The cake: nothing you stand on stays.
  a = belt(m, 16, 28, "<"); cap(16, 44); m.stamp(a + 6, 28, 1, 5, 3, 7).foe("cinder", a + 11, a + 14, 28); a = m.gap(34); cap(34, 50); m.rideOn("tube", from(a, 28, [[0, 0], [6, 0], [6, -16], [16, -16], [16, 8], [28, 8]]), 12, 3); for (let k = 0; k < 5; k++) m.put(a + 7, 25 - k * 3, "d").put(a + 17, 15 + k * 4, "d"); a = m.gap(28); cap(28, 50); m.row(a + 1, 35, "ccccc").row(a + 9, 34, "cccc").row(a + 16, 35, "cccc").row(a + 22, 34, "cccc").jet("burn", a + 14, 20, 1, 19, 3, 0.35).row(a + 9, 40, "===").seed(a + 10, 40).foe("wasp", a + 18, a + 19, 41, { amp: 1.4 }); a = m.land(9, 34); cap(9, 48); m.lamp(a + 4).foe("goon", a + 5, a + 8, 34);
  // And the castle's own: the great roller, one last time. Seed 3 is off the spring, if you dare to stop.
  const r = m.land(14, 34); m.gap(4); let q = m.land(12, 34); m.arc(q - 4, 37, 4, 1).row(q + 5, 34, "x").row(q + 5, 35, "x"); m.gap(4); q = m.land(13, 34); m.arc(q - 4, 37, 4, 1).put(q + 3, 34, "S").row(q + 5, 41, "===").seed(q + 6, 42); m.gap(5); q = m.land(9, 34); m.roof(r, q + 9, 48); m.roller(r + 2.5, 34, q + 8.6, 7.8, { x: r + 7, y: 34, w: 6, h: 9 }); a = m.gap(8); cap(8, 48); m.arc(a, 36, 8, 1);
  a = m.land(12, 30); m.roof(a, a + 12, 43).lamp(a + 3).row(a + 5, 33, "FWK"); a = m.land(2, 30); m.roof(a, a + 2, 36).box(a, 30, 2, 6, "E"); a = m.land(30, 25); m.roof(a, a + 30, 42).row(a + 6, 28, "===").row(a + 21, 28, "==="); m.boss = { shut: true, a, b: a + 30, y: 25, hops: true, kind: "magpie", hp: 9, name: "Pilfer the Magpie", last: true }; const g = m.land(2, 25); m.roof(g, g + 2, 39).box(g, 25, 2, 14, "G"); a = m.land(28, 25); m.roof(a, a + 28, 45).jet("lift", a + 6, 25, 2, 10, 3.8, 0.6).row(a + 10, 31, "==").bell(a + 15); m.extra = { air: "fire" }; return m.done(79, "Dragon Castle", "keep");
}

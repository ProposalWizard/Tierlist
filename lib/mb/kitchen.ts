/**
 * lib/mb/kitchen.ts — the first seven places of World 1, built again (Mikey, 29 Dec 2026, from the plan "Give every level one
 * great idea"). Every place has ONE idea and works in four steps: learn it somewhere safe, the same but harder, a surprise
 * that changes it, one big finish. Whatever belongs to another place is left out of this one. Each hides a secret beside its
 * three seeds' dares, and places 3 and 4 a second bell that opens another way on the map (map.ts, `sly`).
 *
 * New pieces (make.ts): pull (levers, plugs, lids, great stones), door, boulder, rideOn, and water that drains.
 */
import { Make, type Level } from "./make"; import { open } from "./openers";

/**
 * Something to do together, and always a way to do it alone. A ledge that a throw from standing still just reaches (alone: three
 * running jumps in a row), and a great stone: two of you slam it together, or one of you three times, and the store beside it opens.
 */
export function pals(m: Make, kind = 0, prize = "C") {
  const h = m.top, a = m.land(19, h); if (kind === 1 && h < 6) kind = 5;
  /* A ledge to throw a friend up to, with a jar over it. */ const ledge = (x: number) => m.row(x, h + 5, "===").put(x + 1, h + 8, prize).row(x, h + 6, "d d");
  if (kind === 1) { /* a cellar: the stone opens a hatch in the floor */ const s = m.pull("stone", a + 4, h, 3); m.hollow(a + 9, h - 4, 7, 3).box(a + 11, h - 1, 3, 1, " ").door(s, a + 11, h - 1, 3, 1); m.row(a + 9, h - 4, "dd").row(a + 13, h - 4, "ddd").row(a + 9, h - 3, "dd").row(a + 13, h - 3, "ddd").put(a + 9, h - 2, "d").put(a + 15, h - 2, "d").row(a + 11, h + 4, "%" + prize + "%"); }
  else if (kind === 2) { /* a loft: over your heads, and its floor falls open */ const s = m.pull("stone", a + 2, h, 3); m.box(a + 8, h + 5, 8, 4).box(a + 9, h + 6, 6, 2, " ").row(a + 9, h + 6, "dddddd").row(a + 9, h + 7, "dd").row(a + 13, h + 7, "dd").box(a + 11, h + 5, 2, 1, " ").door(s, a + 11, h + 5, 2, 1); m.row(a + 5, h + 3, "=="); m.put(a + 17, h + 4, prize); }
  else if (kind === 3) { /* a button, and stairs that do not wait */ m.plate(a + 2, h, 6, [[a + 5, h + 2, 2], [a + 9, h + 4, 2], [a + 5, h + 6, 2]]).row(a + 9, h + 8, "=====").row(a + 9, h + 9, "d d d").put(a + 13, h + 11, prize).row(a + 14, h, "dd"); }
  else if (kind === 4) { /* a stone on a vent: move it and up you go */ const s = m.pull("stone", a + 5, h, 3); m.wind(a + 5, h, 3, 9, { pull: s }); for (let y = h + 2; y < h + 9; y += 2) m.put(a + 6, y, "d"); m.row(a + 10, h + 7, "====").row(a + 10, h + 8, "dddd").put(a + 12, h + 11, prize); }
  else if (kind === 5) { /* one stone, two stores */ const s = m.pull("stone", a + 8, h, 3); for (const [x, d] of [[a + 2, a + 5], [a + 13, a + 13]]) { m.box(x, h, 4, 4).box(x === a + 2 ? x + 1 : x + 1, h, 2, 3, " ").row(x + 1, h, "dd").row(x + 1, h + 1, "dd").door(s, d, h, 1, 3); } m.row(a + 8, h + 5, "%" + prize + "%"); }
  else if (kind === 6) { /* a heap of crates with something in the middle of it */ m.row(a + 5, h, "xxxxxxx").put(a + 8, h, prize).row(a + 6, h + 1, "xxxxx").row(a + 7, h + 2, "x%x").row(a + 14, h, "xx").row(a + 14, h + 1, "x"); ledge(a + 15); m.put(a + 16, h + 9, " ").put(a + 16, h + 8, "o"); }
  else if (kind === 7) { /* ring it and run: two of you get them all */ m.chime(a + 9, h, 6, [[a + 1, h], [a + 3, h + 2], [a + 5, h], [a + 7, h + 3], [a + 11, h + 3], [a + 13, h], [a + 15, h + 2], [a + 17, h]]).put(a + 9, h + 5, prize); }
  else { ledge(a + 1); const s = m.pull("stone", a + 6, h, 3); m.box(a + 11, h, 6, 5).box(a + 12, h, 4, 3, " ").row(a + 12, h, "dddd").row(a + 12, h + 1, "dddd").put(a + 14, h + 2, "d").door(s, a + 11, h, 1, 3); }
  return a;
}
const steep = (m: Make, h: number) => { const b = m.hill(h, true); m.trail(b, m.at, 2); return b; };

/** 1 — hills are slides. Hold down on any slope: you go on your belly, bowl over whoever is in the way, and fly off the end. */
export function peas(): Level {
  const m = new Make(34); open(m, "bank", "wide"); let a = 0, b = 0;
  // Learn: one hill, one snail at the bottom of it.
  b = m.rise(8); m.trail(b + 2, m.at); m.land(5); steep(m, 3); a = m.land(14); m.foe("chick", a + 3, a + 6, 3).row(a + 8, 6, "o%o"); b = m.rise(9); m.trail(b + 2, m.at); m.land(4); steep(m, 3); a = m.land(16); for (let i = 0; i < 3; i++) m.foe("chick", a + 3 + i * 2, a + 5 + i * 2, 3); m.lamp(a + 13);
  pals(m, 0);
  // Harder: from slide to slide. The lip throws you over the gap and onto the next one.
  b = m.rise(17); m.trail(b + 2, m.at); a = m.land(5); m.row(a + 1, 20, "%F%"); steep(m, 11); a = m.gap(6); m.arc(a, 14, 6, 1); m.land(2, 10); steep(m, 6); a = m.gap(6); m.arc(a, 9, 6, 1); a = m.land(12, 5); m.foe("dozer", a + 2, a + 7, 5).lamp(a + 9);
  // Seed 1: only somebody flying off the slide gets this far out.
  b = m.rise(12); m.trail(b + 2, m.at); m.land(4); steep(m, 7); a = m.gap(8); m.seed(a + 5, 12).arc(a, 10, 4, 1); a = m.land(9, 5); m.foe("burr", a + 4, a + 7, 5);
  // The highest hill, five snails, and at the end of the run a wall of crates. Hit it at full speed and you are through: seed 2.
  b = m.rise(20); m.trail(b + 2, m.at); a = m.land(7); m.lamp(a + 5).row(a + 1, 23, "o%o").foe("moth", a + 1, a + 9, 25).foe("wasp", a + 12, a + 18, 18); steep(m, 5); a = m.land(14, 5); for (let i = 0; i < 5; i++) m.foe("chick", a + 1 + i * 2.2, a + 2.4 + i * 2.2, 5); m.row(a + 10, 7, "===").row(a + 10, 8, "ddd"); a = m.land(14, 10); m.box(a, 5, 11, 2, " ").box(a, 5, 1, 2, "x").row(a + 3, 5, "d d d").seed(a + 9, 5).lamp(a + 6, 10);
  // Seed 3: the little hop between two slides, over the high road.
  b = m.rise(15); m.land(3); steep(m, 11); a = m.gap(5); m.row(a + 1, 19, "===").seed(a + 2, 20); m.land(2, 10); m.row(m.at, 14, "==="); steep(m, 6); a = m.land(8); m.foe("chick", a + 2, a + 6, 6);
  // Finish: down all of it, off the lip, and straight at the bell.
  b = m.rise(21); m.trail(b + 2, m.at); a = m.land(6); m.lamp(a + 2).row(a + 2, 25, "%").foe("wasp", a + 7, a + 14, 24).foe("moth", b + 2, b + 10, 21); steep(m, 8); a = m.gap(9); m.arc(a, 11, 9, 1); a = m.land(26, 3); m.bell(a + 3); return m.done(16, "Pea Pod Row", "plot");
}

/** 2 — water throws you up, and one jet that never stops throws you above the clouds. */
export function sprinkler(): Level {
  const m = new Make(52); open(m, "dip", "double"); let a = 0;
  // Learn: one slow jet, one wall.
  a = m.land(9, 3); m.jet("lift", a + 4, 3, 3, 8, 5, 0.8).row(a + 4, 8, "ddd"); a = m.land(12, 9); m.foe("dozer", a + 3, a + 9, 9).row(a + 5, 12, "o%o"); a = m.land(10, 3); m.foe("chick", a + 4, a + 8, 3); a = m.land(6, 3); m.jet("lift", a + 2, 3, 3, 9, 4.4, 0.7); a = m.land(10, 11); m.lamp(a + 3);
  // Harder: wait for your moment. Seed 1 hangs over the second one.
  a = m.gap(26); m.row(a + 1, 7, "=====").jet("lift", a + 2, 8, 2, 8, 4, 0.62).row(a + 7, 9, "========").jet("lift", a + 11, 10, 2, 8, 4, 0.62, 0.4).row(a + 17, 11, "=========").jet("lift", a + 20, 12, 2, 7, 4, 0.62, 0.75).arc(a + 5, 14, 5, 1).arc(a + 14, 17, 5, 1).row(a + 12, 22, "===").seed(a + 13, 23); a = m.land(12, 13); m.foe("burr", a + 3, a + 6, 13).lamp(a + 9, 13);
  // The surprise: this one never stops.
  pals(m, 1); a = m.land(12, 13); m.jet("lift", a + 5, 13, 3, 24, 4, 2); for (let y = 17; y < 36; y += 3) m.put(a + 6, y, "d");
  // Up here it is all cloud. (Seed 2 is back over your shoulder.)
  m.row(a - 5, 37, "=======").seed(a - 4, 38).row(a + 9, 36, "======").row(a + 10, 37, "d d d"); m.lamp(a + 12, 37); a = m.gap(50); m.row(a + 3, 36, "===").row(a + 5, 38, "=====").foe("moth", a + 2, a + 9, 41).jet("lift", a + 12, 32, 2, 8, 4, 0.62).row(a + 11, 31, "====").row(a + 15, 38, "========").row(a + 18, 39, "%W%").row(a + 26, 36, "====").jet("lift", a + 27, 37, 2, 8, 3.8, 0.62, 0.5).row(a + 32, 41, "========").foe("wasp", a + 31, a + 39, 47, { amp: 2.4 }).lamp(a + 35, 42).row(a + 41, 39, "====");
  // The secret: stay on this one past the top of the picture. Seed 3, on a path nobody can see from below.
  m.jet("lift", a + 46, 27, 2, 21, 4.6, 0.7).row(a + 45, 26, "====").row(a + 38, 48, "=====").row(a + 38, 49, "ddd").seed(a + 41, 49);
  // Finish: from jet to jet, all the way down.
  a = m.gap(28); m.row(a + 4, 20, "=====").jet("lift", a + 5, 21, 2, 7, 4, 0.62, 0.3).arc(a + 9, 24, 5, 1).row(a + 11, 14, "=======").jet("lift", a + 14, 15, 2, 7, 4, 0.62, 0.6).arc(a + 18, 17, 5, 1).row(a + 20, 8, "=======").jet("lift", a + 23, 9, 2, 6, 4, 0.62); a = m.land(26, 4); m.jet("lift", a + 3, 4, 2, 9, 4, 0.6).bell(a + 9); m.extra = { sky: 33 }; return m.done(17, "The Sprinkler", "plot");
}

/** 3 — the floor falls away, and under it there is a whole cave you did not know about. */
export function under(): Level {
  const m = new Make(44); open(m, "pillar", "row", { h: 24, roof: 34 }); let a = 0; const cap = (n: number, y: number) => m.roof(m.at - n, m.at, y);
  // Learn: roots that give way, over solid ground.
  a = m.land(14, 24); cap(14, 35); m.row(a + 1, 26, "ccc").row(a + 5, 28, "ccc").row(a + 9, 30, "ccc").row(a + 9, 31, "o%o"); a = m.gap(7); cap(7, 35); m.row(a, 23, "ccccccc").arc(a + 1, 26, 5, 1); a = m.land(9, 24); cap(9, 35); m.lamp(a + 2).foe("dozer", a + 5, a + 8, 24);
  // Harder: keep moving, there are spiders.
  a = m.gap(20); cap(20, 36); m.row(a, 23, "cccc").row(a + 6, 24, "ccc").row(a + 11, 25, "ccc").row(a + 16, 24, "cccc").foe("spider", a + 7, a + 7, 34, { amp: 6 }).foe("spider", a + 12, a + 12, 34, { amp: 5 }).row(a + 7, 29, "cc").row(a + 11, 31, "===").seed(a + 12, 32); a = m.land(10, 24); cap(10, 36); m.lamp(a + 3).row(a + 6, 27, "oFo");
  // The surprise: the biggest floor of all, and no other side to run to.
  a = m.gap(18); cap(18, 34); m.row(a, 23, "c".repeat(18)).row(a + 3, 24, "d d d d d d"); const drop = a; m.land(9, 40); m.at -= 9;
  m.box(drop - 34, 0, 34, 3).box(drop - 20, 3, 20, 7, " "); // the cave runs back under where you came from: the dark gap, and the second bell
  for (let x = drop; x < drop + 18; x++) m.box(x, 0, 1, 3); m.arc(drop + 2, 6, 14, 2); m.sly = { x: drop - 15.5, y: 3 }; m.hollows.push({ x: drop - 20, y: 3, w: 14, h: 7 }); m.row(drop - 5, 3, "d d"); m.box(drop - 30, 10, 22, 3).row(drop - 30, 13, "^".repeat(20)); // its roof, with thorns on: nobody drops in by accident
  a = m.at; for (let x = a; x < a + 9; x++) { m.box(x, 0, 1, 40); m.box(x, 3, 1, 7, " "); } m.at = a + 9; m.top = 3; m.lamp(a + 3, 3);
  const R = 17; a = m.gap(14); cap(14, R); m.row(a, 2, "cccc").row(a + 5, 4, "ccc").row(a + 9, 6, "cccc").row(a + 5, 9, "ccc").row(a, 11, "===").seed(a + 1, 12).foe("moth", a + 2, a + 10, 10); a = m.land(12, 5); cap(12, R); m.foe("toad", a + 9, a + 9, 5); a = m.gap(16); cap(16, R + 1); m.row(a, 4, "ccc").row(a + 5, 5, "cc").row(a + 9, 6, "cc").row(a + 13, 5, "ccc").foe("spider", a + 6, a + 6, 15, { amp: 6 }).foe("spider", a + 10, a + 10, 15, { amp: 6 }); a = m.land(10, 6); cap(10, R); m.lamp(a + 2, 6);
  m.top = 6; a = m.land(19, 6); cap(19, 34); m.at -= 19; pals(m, 5);
  // Finish: up and out, with every step going behind you. Seed 3 wants you to go back one.
  a = m.gap(30); cap(30, 42); m.row(a, 5, "cccc").row(a + 6, 8, "cccc").row(a + 12, 11, "cccc").row(a + 18, 14, "ccc").row(a + 12, 17, "ccc").row(a + 5, 19, "===").seed(a + 6, 20).row(a + 18, 20, "cccc").row(a + 24, 23, "ccccc").foe("moth", a + 8, a + 17, 24).arc(a + 6, 12, 5, 1); a = m.land(28, 26); m.row(a + 1, 30, "cc").row(a + 4, 32, "cc").foe("dozer", a + 11, a + 15, 26).bell(a + 8); m.extra = { air: "cave" }; m.moods.push({ kind: "open", x: a, y: 24, w: 40, h: 20 }); return m.done(18, "Under the Rows", "roots");
}

/** 4 — up. One giant beanpole, round and round it, through the clouds, and then all the way down on your back. */
export function beanpole(): Level {
  const m = new Make(92); open(m, "planks", "row"); pals(m, 2); const s = m.land(12, 3), P = m.at + 12, L = (dx: number, y: number, n = 5, c = "=") => m.row(P + dx, y, c.repeat(n)); m.land(26, 3); m.foe("chick", s + 4, s + 10, 3);
  // Learn: wide leaves, close together, first one side of the pole and then the other.
  L(-9, 6, 6); L(-1, 9, 6); L(5, 12, 6); L(-2, 15, 6); L(-9, 18, 7); m.row(P - 8, 7, "d d").row(P + 6, 13, "d d").lamp(P - 7, 19).foe("chick", P - 1, P + 3, 16).row(P - 11, 22, "===").seed(P - 10, 23);
  // Harder: leaves that sink under you, and watering cans swinging between them.
  L(-1, 21, 4, "c"); L(5, 24, 5); m.swing(P + 1, 35, 7.5, 3.4); L(-1, 27, 4, "c"); L(-8, 30, 6); m.lift(P - 1, 30, 3, 0, 6, 5); L(5, 36, 6); m.lamp(P + 8, 37).foe("moth", P - 6, P + 4, 40); L(12, 39, 3); m.seed(P + 13, 40);
  // The surprise: through the clouds.
  L(-1, 39, 4, "c"); L(-8, 42, 6); L(-1, 45, 5); L(5, 48, 6); m.swing(P + 0, 57, 7, 3.2, 0.3); L(-1, 51, 4, "c"); L(-9, 54, 7); m.lamp(P - 6, 55).row(P - 8, 58, "%W%"); L(-1, 57, 4); m.lift(P + 5, 57, 3, 0, 6, 5, 0.4); L(-1, 63, 5); L(-8, 66, 6); L(-1, 69, 5); L(5, 72, 8); m.lamp(P + 7, 73);
  // The secret: one more jump, to a cloud that takes you somewhere else.
  L(-1, 76, 3); m.rideOn("cloud", [[P - 7, 78], [P - 16, 79], [P - 24, 82], [P - 31, 81]], 4.5, 4); m.row(P - 41, 80, "=========").row(P - 40, 81, "ddd"); m.sly = { x: P - 36, y: 81 };
  // Finish: jump off the top, and slide the whole way down.
  const down = (n: number, y: number) => { const a = m.gap(n); for (let i = 0; i < n; i++) { m.put(a + i, y - i - 1, "\\"); m.box(a + i, Math.max(0, y - i - 4), 1, 3); if (i % 2) m.put(a + i, y - i, "d"); } return a; };
  let a = m.gap(5); m.arc(a - 2, 74, 6, 1); down(14, 70); a = m.gap(6); m.arc(a, 58, 6, 1); down(12, 55); a = m.gap(3); a = m.gap(4); m.box(a - 3, 40, 6, 2).lamp(a, 42); m.gap(3); down(12, 41); a = m.gap(6); m.seed(a + 3, 34).arc(a, 31, 6, 1); down(13, 26); a = m.gap(5); m.arc(a, 14, 5, 1); m.land(3, 11); steep(m, 3); a = m.land(12, 3); for (let i = 0; i < 3; i++) m.foe("chick", a + 2 + i * 2, a + 4 + i * 2, 3); m.gap(4); a = m.land(26, 3); m.row(a + 1, 6, "===").row(a + 4, 9, "===").bell(a + 9);
  m.extra = { sky: 41, pole: { x: P + 1.5, y: 3, h: 76 } }; return m.done(19, "Beanpole Climb", "plot");
}

/** A dip in the ground just deep enough to duck in while something rolls over your head. */
function dip(m: Make, x: number, n = 2, deep = 2) { for (let i = 0; i < n; i++) { let y = 0; while (y < m.H && m.g[y][x + i] === "#") y++; if (m.g[y][x + i] !== " ") y++; for (let j = y - 1; j >= y - deep; j--) m.g[j][x + i] = " "; } }
/** Rolls things from a to b as if the dips were not there. `bounce`: it comes down in great hops. */
function volley(m: Make, a: number, b: number, k: number, speed: number, dips: number[], bounce = false) {
  const from = m.foes.length; m.spud(a, b, -1, k, speed); for (const f of m.foes.slice(from)) { const ys = f.ys!.slice(); for (const d of dips) { let wide = 2; while (wide < 9 && m.ground(d + wide) < m.ground(d - 1) - 1.5) wide++; const i = Math.round((d - a - 0.6) * 4), j = Math.round((d + wide - a - 0.1) * 4); if (i > 0 && j < ys.length) for (let q = i; q <= j; q++) ys[q] = f.ys![i - 1] + ((f.ys![j + 1] - f.ys![i - 1]) * (q - i + 1)) / (j - i + 2); } f.ys = ys; if (bounce) { f.amp = 3; f.phase = (f.phase + 0.5) % 1; } }
}
/** 5 — potatoes roll at you; then the biggest one of all rolls after you. */
export function hill(): Level {
  const m = new Make(44); open(m, "cliff", "single"); let a = 0, b = 0;
  // Learn: one slow potato, and a dip to hide in.
  b = m.rise(8); a = m.land(16); dip(m, a + 4); volley(m, b + 1, a + 14, 1, 4, [a + 4]); m.row(a + 3, 12, "d d").row(a + 8, 11, "o%o"); a = m.land(8); m.lamp(a + 4);
  // Harder: two at a time, one rolling and one in great hops.
  b = m.rise(17); a = m.land(14); const d1 = b + 7, d2 = a + 4; dip(m, d1); dip(m, d2); volley(m, b + 1, a + 12, 2, 5, [d1, d2]); m.row(a + 1, 21, "===").seed(a + 2, 22); a = m.land(9); m.lamp(a + 5).row(a + 2, 20, "%F%");
  // The secret: this dip has no bottom. Duck in as one goes over and follow the tunnel: seed 2.
  b = m.rise(27); a = m.land(16); dip(m, a + 6, 2, 2); volley(m, b + 1, a + 14, 1, 6, [a + 6]); volley(m, b + 1, a + 14, 1, 4.4, [a + 6], true); m.box(a + 6, 21, 2, 6, " ").box(a + 1, 21, 5, 2, " ").seed(a + 2, 21).row(a + 4, 21, "d").put(a + 7, 21, "S"); a = m.land(8); m.lamp(a + 4);
  m.top = 27; pals(m, 4);
  // The surprise: it was never the small ones you had to worry about. Run.
  a = m.land(14, 27); m.row(a + 3, 30, "d d d"); const from = a; b = m.rise(20); m.trail(b, m.at); a = m.land(6); m.gap(4); m.arc(a + 6, 23, 4, 1); a = m.land(8, 20); m.row(a + 3, 23, "ddd"); b = steep(m, 14); a = m.land(7); m.gap(5); m.arc(a + 7, 17, 5, 1); a = m.land(6, 14); m.box(a + 3, 14, 2, 2); b = m.rise(8); m.trail(b, m.at); a = m.land(9); m.box(a + 4, 8, 2, 2); m.row(a + 1, 14, "===").seed(a + 2, 15); m.gap(4); m.land(4, 8); steep(m, 4); a = m.land(8, 4); const to = m.at; m.boulder(from + 1, to - 0.5, 7, { x: from + 8, y: 24, w: 5, h: 8 });
  // It cannot stop at the pit.
  m.gap(6); m.arc(to, 7, 6, 1); a = m.land(6, 4); m.lamp(a + 2); a = m.land(28, 4); m.row(a + 1, 7, "===").row(a + 5, 10, "===").foe("chick", a + 10, a + 14, 4).bell(a + 10); m.extra = { storm: true, air: "storm" }; return m.done(20, "Scarecrow Hill", "plot");
}

/** 6 — one great barrel. Swim down it, pull the plug, and the same place is something else. */
export function butt(): Level {
  const m = new Make(50); open(m, "stones", "split", { h: 30 }); let a = m.land(8, 30); m.lamp(a + 3);
  // Learn: a calm swim, following the drops. Everything you pass will be a ledge or a wall later.
  const W = 64, x = m.pool(W, 2, 30); m.trail; for (let i = 0; i < 9; i++) m.put(x + 3 + i * 2, 25 - i * 2, "d");
  m.box(x, 26, 5, 1).box(x + 9, 2, 3, 15).box(x + 20, 14, 3, 17).box(x + 20, 2, 3, 6).box(x + 32, 2, 3, 13).box(x + 43, 10, 3, 21); m.lamps.push({ x: x + 27.5, y: 2 });
  // The secret: a door in the wall. Once the water has gone nobody can reach it. Seed 1.
  m.box(x + 23, 21, 6, 1).box(x + 23, 26, 6, 1).box(x + 28, 22, 1, 1).seed(x + 24, 22);
  // Harder: jellies in the narrow parts, fish in the wide ones.
  m.foe("jelly", x + 17, x + 17, 5, { amp: 4 }).foe("jelly", x + 29, x + 29, 4, { amp: 5 }).foe("fin", x + 13, x + 18, 11).foe("fin", x + 24, x + 30, 16).foe("fin", x + 36, x + 41, 6).foe("jelly", x + 39, x + 39, 9, { amp: 5 }).foe("fin", x + 47, x + 60, 5).foe("fin", x + 48, x + 56, 14); m.row(x + 14, 4, "dd").row(x + 24, 4, "ddd").row(x + 36, 4, "dddd").row(x + 47, 4, "dddd");
  // The plug, at the very bottom.
  const p = m.pull("plug", x + 57, 2, 3); m.waters[m.waters.length - 1].drain = { pull: p, to: 1.2, secs: 8 }; m.lamps.push({ x: x + 51.5, y: 2 });
  // The surprise and the finish: up the walls you just swam past. The hatch at the top was held shut by the water.
  m.box(x + 46, 5, 3, 1).box(x + 53, 8, 5, 1).box(x + 46, 11, 3, 1).box(x + 60, 11, 4, 1).box(x + 52, 15, 5, 1).box(x + 59, 18, 5, 1).box(x + 46, 18, 3, 1).seed(x + 47, 19).box(x + 52, 21, 5, 1).box(x + 59, 25, 5, 1).row(x + 53, 28, "===").foe("chick", x + 53, x + 56, 22).foe("drip", x + 60, x + 62, 12);
  a = m.at; m.land(6, 30); m.box(a, 30, 2, 20); m.box(a, 26, 6, 3, " ").box(a, 26, 6, 1).door(p, a, 27, 1, 2); m.box(a, 25, 6, 1); a = m.land(8, 27); m.lamp(a + 2, 27).foe("chick", a + 4, a + 7, 27); m.top = 27; pals(m, 1);
  // A last look at what is left of it, from outside: over the puddles. Seed 3 is under the spout.
  a = m.gap(4); m.arc(a, 30, 4, 1); a = m.land(8, 24); m.jet("lift", a + 4, 24, 2, 9, 4, 0.6).row(a, 34, "===").seed(a + 1, 35); steep(m, 12); a = m.land(6); m.gap(5); m.arc(a + 6, 15, 5, 1); a = m.land(28, 10); m.row(a + 1, 13, "===").row(a + 4, 16, "===").foe("chick", a + 10, a + 15, 10).bell(a + 9); return m.done(21, "The Water Butt", "plot");
}

/** 7 — the muck is rising. It starts slowly, and then it does not stop. */
export function compost(): Level {
  const m = new Make(78); open(m, "tunnel", "single", { roof: 18 }); let a = 0; const cap = (n: number, y: number) => m.roof(m.at - n, m.at, y), shelf = (x: number, y: number, n = 5) => m.row(x, y, "=".repeat(n));
  // Learn: it rises once, not very far, and goes down again.
  a = m.land(16, 3); cap(16, 22); shelf(a + 3, 6); shelf(a + 9, 9); shelf(a + 3, 12, 4); m.row(a + 4, 7, "ddd").row(a + 10, 10, "ddd").tide(a, 3, 16, 7, 10, { x: a + 5, y: 3, w: 9, h: 3 }); m.box(a + 15, 3, 1, 8); a = m.land(12, 12); cap(12, 22); m.lamp(a + 3).foe("dozer", a + 6, a + 10, 12).row(a + 7, 15, "oFo");
  // Harder: twice as far, with moths about. The store in the wall opens as the muck reaches it: seed 1, if you are quick.
  a = m.land(18, 5); m.box(a - 7, 5, 7, 7); cap(18, 34); shelf(a + 2, 8); shelf(a + 10, 10); shelf(a + 3, 13, 4); shelf(a + 11, 16, 4); shelf(a + 2, 19); shelf(a + 9, 22, 4); m.foe("moth", a + 5, a + 13, 14).foe("moth", a + 4, a + 12, 21).tide(a, 5, 18, 18, 17, { x: a + 4, y: 5, w: 13, h: 3 }); m.box(a + 17, 5, 1, 19); { const b = m.land(9, 24); m.box(b, 10, 6, 3, " ").seed(b + 4, 10).row(b + 1, 10, "dd"); m.box(a + 17, 10, 1, 3, " "); m.doors.push({ pull: -1, tide: 1, at: 4, tiles: [0, 1, 2].map((j) => [a + 17, 10 + j] as [number, number]) }); for (let j = 0; j < 3; j++) m.put(a + 17, 10 + j, "Q"); cap(9, 36); m.lamp(b + 4); }
  a = m.land(3, 24); cap(3, 38); m.top = 24; pals(m, 2); for (let x = m.at - 19; x < m.at; x++) m.roof(x, x + 1, 38);
  // Seed 2: over the hot heap, before the long one.
  a = m.hot(16, 20); cap(16, 38); m.row(a, 23, "ccc").row(a + 5, 24, "ccc").row(a + 10, 23, "ccc").row(a + 6, 28, "===").seed(a + 7, 29).foe("moth", a + 2, a + 12, 27); a = m.land(9, 24); cap(9, 38); m.lamp(a + 4);
  // Finish: the long one. No rest, all the way to the lid.
  a = m.land(20, 14); m.box(a - 6, 14, 6, 10); cap(20, 74); const S = [[2, 17, 5], [11, 19, 5], [3, 23, 4], [10, 26, 5], [2, 29, 5], [11, 32, 4], [4, 35, 4], [12, 38, 5], [2, 41, 5], [10, 44, 4], [3, 47, 5], [11, 50, 5]] as const; for (const [x, y, n] of S) { shelf(a + x, y, n); m.row(a + x + 1, y + 1, "d d"); } m.foe("moth", a + 4, a + 14, 30).foe("moth", a + 3, a + 13, 45).swing(a + 9, 48, 6.4, 3.2).seed(a + 17, 41).row(a + 16, 40, "=="); m.tide(a, 14, 20, 37, 31, { x: a + 6, y: 14, w: 13, h: 3 });
  // The surprise: a lid. Slam it, and the muck fires you out of the top.
  a = m.land(20, 53); m.box(m.at - 21, 14, 1, 38); cap(20, 74); m.lamp(a + 2, 53); m.box(a + 8, 40, 5, 13, " "); const lid = m.pull("lid", a + 8, 53, 5); m.door(lid, a + 8, 52, 5, 1); m.jets.push({ kind: "lift", x: a + 8, y: 40, w: 5, h: 31, every: 4, on: 1, phase: 0, pull: lid, secs: 4.5 }); for (let x = a + 3; x < a + 20; x++) m.box(x, 74, 1, 4, " "); m.row(a + 14, 68, "======").row(a + 15, 69, "ddd");
  m.box(a + 13, 53, 7, 12); a = m.land(26, 65); m.foe("chick", a + 9, a + 14, 65).bell(a + 6); m.moods.push({ kind: "open", x: a - 20, y: 62, w: 60, h: 20 }); m.extra = { air: "cave" }; return m.done(22, "The Compost Heap", "roots");
}

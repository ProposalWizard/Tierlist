/**
 * lib/mb/worlds.ts — Mo and Barry's story: two worlds of eight places each
 * (Leo and Mikey, 26 Dec 2026).
 *
 * The garden is lit by Wick, a small firefly. Lord Pilfer, a magpie who cannot
 * leave a shiny thing alone, has put Wick in his lantern. World 1 is the
 * Kitchen Garden, up to his castle in the potting shed. He gets away in a
 * flying teapot, so world 2 is Ember Mountain: the volcano behind the garden
 * (Mikey, 28 Dec 2026: the map and the levels must show the same place). It was a
 * fireplace before, which is why its two looks are still called hearth and flue.
 *
 * Every place has ONE idea of its own. It is shown safely first, then used,
 * then turned round. Later places borrow the ideas of the earlier ones. Each
 * place hides three moon seeds, and each seed is a small dare: a climb, a race
 * or a risk, never just "look behind a wall".
 *
 * New letters: B bean pot · F chilli pot · W wing pot · c ledge that gives way ·
 * < > moving belt · q a bridge that is only there while its button counts down.
 */
import { ISLES } from "./isles"; import { SHOWS } from "./shows"; import { PEAKS } from "./peaks"; import { Make, type Level } from "./make"; import { open } from "./openers";
export interface WorldInfo { name: string; sub: string; first: number }
export const WORLDS: WorldInfo[] = [{ name: "The Kitchen Garden", sub: "World 1", first: 16 }, { name: "Ember Mountain", sub: "World 2", first: 24 }, { name: "The Sunny Isles", sub: "World 3", first: 32 }, { name: "The Snow Peaks", sub: "World 4", first: 40 }, { name: "The Night Carnival", sub: "World 5", first: 48 }, { name: "The Steam Works", sub: "World 6", first: 56 }, { name: "Cake Mountain", sub: "World 7", first: 64 }, { name: "The Dragon's Back", sub: "World 8", first: 72 }];

/* ── Pieces with more than one way through (27 Dec 2026) ── */
export interface Extra { roof?: number; /** what waits on top */ pots?: string; foe?: "chick" | "burr" | "dozer" | "cinder" | "toad" | "goon"; /** steam in the tunnel: [where, when] */ burn?: [number, number][]; /** no lantern at the end */ dim?: boolean }
/** A low tunnel, one tile high: crawl it for the drops, or climb over it for the pots and whatever walks there. */
export function crawl(m: Make, n: number, o: Extra = {}) {
  const h = m.top, a = m.land(n + 7, h); if (o.roof) m.roof(a, a + n + 7, o.roof); m.box(a + 4, h + 1, n, 4).row(a, h + 2, "==").row(a + 5, h, "d ".repeat(Math.floor(n / 2) - 1)); for (const [x, t] of o.burn ?? []) m.jet("burn", a + 4 + x, h, 1, 1, 2.8, 0.42, t);
  if (o.pots) m.row(a + 4 + Math.floor((n - o.pots.length) / 2), h + 8, o.pots); if (o.foe) m.foe(o.foe, a + 5, a + 2 + n, h + 5); if (!o.dim) m.lamp(a + n + 5, h); return a;
}
/** Up between two walls, jumping from one to the other. The next ground is `up` higher. */
export function shaft(m: Make, up: number, o: Extra = {}) {
  const h = m.top, a = m.land(8, h); if (o.roof) m.roof(a, a + 16, o.roof); m.box(a + 3, h + 3, 2, up); for (let y = h + 4, k = 0; y < h + up; y += 3, k++) m.put(a + (k % 2 ? 7 : 5), y, "d"); const b = m.land(8, h + up); if (o.roof) m.roof(b, b + 8, o.roof); if (o.pots) m.row(b + 3, h + up + 3, o.pots); if (o.foe) m.foe(o.foe, b + 2, b + 5, h + up); if (!o.dim) m.lamp(b + 6, h + up); return b;
}
/*
 * Every place ends with a high bell. Anybody can ring it low by walking up to it. The top (BELL_TOP in sim.ts) is out of
 * reach of every jump from the ground beside it, so each place has its own way up, made of the idea of that place:
 * tests/mb/round9.mts proves both halves.
 */

/* ── World 1: the Kitchen Garden ── */
/**
 * 1 — big rolling hills (Mikey, 29 Dec 2026: "Hills, I didn't really notice"): the first one fills the picture within
 * five seconds, and there is always another behind it. Run up, slide down through whoever walks at the bottom. The
 * bean, a high road over the deepest valley, and the first spinning jump. Nothing can hurt you until the second hill.
 */
function peas() {
  const m = new Make(28); open(m, "bank", "wide"); let a = 0; let b = m.rise(8); m.trail(b + 2, b + 12); a = m.land(9); m.row(a + 3, 11, "o%o").foe("chick", a + 4, a + 7, 8);
  b = m.rise(3); m.trail(b, b + 11); a = m.land(12); m.foe("chick", a + 1, a + 5, 3).foe("chick", a + 4, a + 9, 3).row(a + 4, 6, "%o%o%");
  // Two humps, then the big one.
  m.rise(7); a = m.land(6); m.foe("dozer", a + 1, a + 4, 7).row(a + 1, 10, "ddd"); m.rise(4); m.land(5); b = m.rise(10); m.trail(b + 2, b + 14); a = m.land(9); m.lamp(a + 1).foe("chick", a + 3, a + 7, 10);
  // Seed 1, and the high road: over the valley, from pod to pod, to the chime.
  m.row(a + 9, 13, "=====").row(a + 17, 14, "=====").row(a + 25, 14, "=====").row(a + 33, 17, "===").seed(a + 34, 18).chime(a + 10, 14, 7, [[13, 15], [15, 16], [17, 16], [19, 15], [21, 15], [23, 17], [25, 16], [28, 15]].map(([x, y]) => [a + x, y] as [number, number]));
  b = m.rise(4); m.trail(b, b + 13); a = m.land(12); m.foe("burr", a + 5, a + 9, 4).row(a + 3, 7, "%F%"); m.rise(8); a = m.land(6); m.foe("dozer", a + 1, a + 4, 8);
  m.gap(4); m.arc(a + 6, 11, 4, 1); m.land(5, 7); m.gap(4); m.land(5, 9); m.gap(4); a = m.land(15, 5); m.lamp(a + 1).foe("chick", a + 5, a + 9, 5).foe("chick", a + 8, a + 12, 5).row(a + 6, 8, "ooo");
  // Seed 2: slam through the crates into the mouse hole.
  a = m.land(14, 9); m.box(a + 4, 5, 8, 3, " ").row(a + 5, 8, "xx").row(a + 5, 5, "ddd").seed(a + 10, 5).foe("dozer", a + 7, a + 12, 9); m.gap(6); m.arc(a + 14, 12, 6, 2);
  a = m.land(12, 7); m.put(a + 5, 7, "S").row(a + 9, 15, "====").row(a + 9, 16, "dddd").foe("moth", a + 1, a + 9, 11); m.row(a + 14, 18, "===").seed(a + 15, 19); m.rise(4); m.land(4); m.gap(5); crawl(m, 8, { pots: "oo", foe: "chick" });
  // Something new before the end: a turning wheel of pods.
  a = m.gap(15); m.wheel(a + 7, 5, 4, 4, 3, 14).arc(a + 4, 12, 7, 1); a = m.land(8, 4); m.foe("chick", a + 3, a + 6, 4);
  // The last hill is the highest, and all the way down is for sliding.
  b = m.rise(12); m.trail(b + 2, b + 18); a = m.land(8); m.row(a + 2, 15, "%o%"); b = m.rise(4); m.trail(b, b + 17); m.foe("chick", b + 18, b + 21, 4).foe("chick", b + 20, b + 24, 4); a = m.land(28); m.row(a + 2, 10, "===").row(a + 2, 11, "d d").bell(a + 14); return m.done(16, "Pea Pod Row", "plot");
}
/** 2 — sprinklers: columns of water that lift you, on and off. */
function sprinkler() {
  const m = new Make(28); open(m, "dip", "double"); let a = 0, b = 0; a = m.land(8, 3); m.jet("lift", a + 4, 3, 3, 8, 4, 0.75).row(a + 4, 8, "ddd"); a = m.land(12, 9); m.foe("dozer", a + 3, a + 9, 9).row(a + 4, 12, "o%o");
  a = m.gap(16); m.row(a + 2, 5, "====").jet("lift", a + 3, 6, 2, 8, 4, 0.65).row(a + 9, 5, "====").jet("lift", a + 10, 6, 2, 8, 4, 0.65, 0.5).arc(a + 5, 12, 5, 1).seed(a + 10, 15); a = m.land(10, 7); m.lamp(a + 2).foe("burr", a + 5, a + 8, 7);
  a = m.gap(10); m.lift(a + 1, 7, 3, 4, 0, 5).arc(a + 2, 10, 7, 1); a = m.land(18, 4); m.row(a + 3, 7, "%W%").foe("chick", a + 6, a + 11, 4).foe("chick", a + 9, a + 15, 4); m.jet("lift", a + 13, 4, 2, 13, 4.4, 0.6).row(a + 16, 18, "====").seed(a + 18, 19);
  // A wall to get over: the water is the only way.
  a = m.land(6, 14); m.foe("moth", a + 1, a + 7, 17); m.gap(4); a = m.land(8, 9); m.lamp(a + 3); a = m.gap(22); m.row(a, 6, "======").jet("lift", a + 2, 7, 2, 7, 3.6, 0.65).row(a + 8, 6, "======").jet("lift", a + 10, 7, 2, 7, 3.6, 0.65, 0.35).row(a + 16, 6, "======").jet("lift", a + 18, 7, 2, 7, 3.6, 0.65, 0.7).arc(a + 5, 13, 4, 1).arc(a + 13, 13, 4, 1).row(a + 14, 3, "===").seed(a + 15, 4).put(a + 14, 4, "S");
  a = m.land(12, 7); m.foe("dozer", a + 3, a + 9, 7).row(a + 5, 10, "ooo"); b = m.rise(12); m.trail(b + 2, b + 12); a = m.land(7); m.foe("burr", a + 2, a + 5, 12); b = m.rise(5); m.trail(b, b + 15); a = m.land(6); m.lamp(a + 2);
  // Something new: the paddling pool it has all been filling. The way out is the jet at the bottom, over the wall.
  a = m.pool(20, 1, 5); m.row(a + 3, 2, "ddd").row(a + 9, 3, "ddd").foe("fin", a + 4, a + 13, 3).jet("lift", a + 16, 1, 2, 14, 3.8, 0.6); a = m.land(7, 13); m.foe("moth", a + 1, a + 6, 16).row(a + 3, 16, "%o%"); m.gap(4); m.land(4, 10); b = m.rise(4); m.trail(b, b + 11); a = m.land(24); m.jet("lift", a + 4, 4, 2, 10, 4, 0.55).row(a + 8, 10, "===").row(a + 8, 12, "ddd").bell(a + 16); return m.done(17, "The Sprinkler", "plot");
}
/** 3 — under the rows: dark earth, old roots that give way under you. */
function under() {
  const m = new Make(26); open(m, "pillar", "row", { roof: 14 }); let a = 0; a = m.gap(8); m.roof(a, a + 8, 13).row(a, 2, "cccccccc").arc(a + 1, 5, 6, 1); a = m.land(8, 3); m.roof(a, a + 8, 13).foe("toad", a + 6, a + 6, 3);
  a = m.gap(15); m.roof(a, a + 15, 16).row(a + 1, 4, "ccc").row(a + 6, 6, "ccc").row(a + 11, 8, "ccc").row(a + 2, 10, "ccc").row(a + 6, 9, "c").seed(a + 3, 12).foe("spider", a + 9, a + 9, 13, { amp: 4 }); a = m.land(10, 9); m.roof(a, a + 10, 16).lamp(a + 3).row(a + 6, 12, "oFo");
  // Seed 2: up the well, wall to wall, on roots that will not wait.
  a = m.land(16, 4); m.roof(a, a + 16, 24).box(a + 4, 7, 2, 12).box(a + 9, 4, 2, 11).row(a + 6, 8, "d").row(a + 8, 11, "d").row(a + 6, 14, "d").row(a, 17, "cccc").seed(a + 1, 19).foe("burr", a + 12, a + 14, 4); a = m.land(10, 7); m.roof(a, a + 10, 16).foe("spider", a + 5, a + 5, 13, { amp: 4.5 }); a = m.gap(12); m.roof(a, a + 12, 16).row(a, 7, "cc").row(a + 4, 7, "cc").row(a + 8, 7, "cccc").foe("moth", a + 2, a + 9, 11).arc(a + 2, 10, 8, 1);
  a = m.land(9, 5); m.roof(a, a + 9, 14).lamp(a + 3).row(a + 6, 8, "oo"); // Seed 3: a crumbling stair, then slam the crates below it.
  a = m.land(14, 5); m.roof(a, a + 14, 18).box(a + 3, 1, 9, 3, " ").row(a + 4, 4, "xx").seed(a + 10, 1).row(a + 7, 1, "^").foe("dozer", a + 7, a + 12, 5); m.gap(4); a = m.land(4, 5); m.gap(4); m.roof(a - 4, a + 8, 15); m.top = 4; crawl(m, 12, { roof: 17, pots: "oFo", foe: "burr" }); a = m.land(5, 7); m.roof(a, a + 5, 18); a = m.land(24, 4); m.roof(a, a + 24, 19).row(a + 2, 8, "cc").row(a + 6, 9, "cc").row(a + 10, 10, "cc").arc(a + 3, 12, 7, 1).foe("toad", a + 8, a + 8, 4).bell(a + 16); return m.done(18, "Under the Rows", "roots");
}
/** 4 — up the beanpoles, past swinging watering cans. */
function beanpole() {
  const m = new Make(56); open(m, "planks", "row"); let a = 0; const leaf = (x: number, y: number, n = 4) => m.row(x, y, "=".repeat(n));
  // The first pole: leaf to leaf, with a can swinging through the middle.
  a = m.land(20, 3); m.box(a + 18, 3, 2, 15); leaf(a + 2, 6); leaf(a + 9, 8, 5); leaf(a + 3, 11, 5); leaf(a + 10, 14, 5); leaf(a + 2, 16); m.swing(a + 9, 25, 7, 3.6).foe("chick", a + 3, a + 6, 12).row(a + 10, 9, "ddd").row(a + 3, 17, "ddd"); leaf(a - 2, 19, 3); m.seed(a - 1, 20); a = m.land(10, 18); m.lamp(a + 2).foe("burr", a + 5, a + 8, 18).row(a + 5, 21, "%W%");
  // Beans that ride up and down.
  a = m.gap(15); m.lift(a + 1, 18, 3, 0, 8, 5).lift(a + 6, 29, 3, 0, -8, 5); leaf(a + 11, 28, 3); m.foe("moth", a + 1, a + 9, 31).arc(a + 2, 24, 4, 1); a = m.land(9, 28); m.lamp(a + 2).foe("chick", a + 4, a + 7, 28); // Seed 2: under the ledge, back the way you came.
  leaf(a - 7, 21); m.seed(a - 5, 22).put(a - 7, 22, "S");
  // The second pole: leaves that give way, and two cans.
  a = m.land(21, 28); m.box(a + 19, 28, 2, 14).row(a + 3, 31, "cccc").row(a + 9, 33, "ccccc").row(a + 3, 36, "ccccc").row(a + 11, 38, "=====").row(a + 5, 40, "ccccc").swing(a + 7, 49, 7.4, 3.2).swing(a + 14, 46, 6.6, 3.2, 0.5).row(a + 10, 34, "ddd").row(a + 4, 37, "ddd").foe("moth", a + 4, a + 14, 43); a = m.land(8, 42); m.lamp(a + 3);
  // And all the way down again on your back, over one gap in the bean row.
  let b = m.hill(30, true); m.trail(b, b + 12); a = m.land(4); m.row(a, 30, "d d"); m.gap(6); m.arc(a + 4, 33, 6, 2); m.land(4, 29); b = m.hill(18, true); m.trail(b, b + 11); a = m.land(5); m.gap(5); leaf(a + 6, 21, 3); leaf(a + 9, 24, 3); m.seed(a + 10, 25).put(a + 7, 22, "S"); a = m.land(9, 17); m.foe("dozer", a + 3, a + 7, 17); m.gap(5); a = m.land(20, 15); leaf(a + 1, 19, 3); leaf(a + 4, 22, 3); m.row(a + 2, 20, "d").bell(a + 9, 15); return m.done(19, "Beanpole Climb", "plot");
}
/** 5 — the hill in a storm: potatoes roll down it, and you can slide. */
function hill() {
  const m = new Make(30); open(m, "cliff", "single"); let a = 0; a = m.hill(8); m.land(9); m.spud(a + 1, a + 14, -1, 1, 5); m.hill(5); m.land(5); let b = m.hill(12); m.land(11); m.spud(b + 1, b + 20, -1, 2, 5.5); m.row(b + 5, 13, "===").arc(b + 5, 14, 3, 0); m.lamp(b + 18);
  // Seed 1: slide off the lip and carry the speed over the gap.
  a = m.hill(5); m.land(3); m.foe("dozer", a + 15, a + 16, 5).seed(a + 18, 11); m.gap(6); a = m.land(9, 5); m.row(a + 3, 8, "%F%").foe("chick", a + 3, a + 7, 5); m.hill(9); a = m.land(5); m.gap(7); m.arc(a + 5, 12, 7, 2); m.land(3, 9); b = m.hill(4); a = m.land(8); m.spud(b, a + 6, 1, 1, 6).lamp(a + 6);
  // Seed 2: over the potato run, on ledges that give way.
  b = m.hill(13); a = m.land(11); m.spud(b + 1, a + 6, -1, 2, 6).row(b + 2, 10, "ccc").row(b + 7, 13, "ccc").row(b + 12, 16, "ccc").row(b + 17, 19, "===").seed(b + 18, 20); m.gap(5); a = m.land(6, 11); m.foe("burr", a + 1, a + 4, 11); m.gap(5); a = m.land(4, 9); m.box(a, 4, 4, 3, " ").seed(a + 1, 4).row(a - 4, 4, "===");
  a = crawl(m, 10, { pots: "BoF" }); m.spud(a + 5, a + 12, -1, 1, 5); m.foes[m.foes.length - 1].ys = m.foes[m.foes.length - 1].ys!.map(() => 14); m.foes[m.foes.length - 1].y = 14; m.hill(15, true); m.land(5); m.hill(11); a = m.land(26, 4); m.arc(a + 1, 12, 7, 1).foe("dozer", a + 2, a + 7, 4).bell(a + 10); m.extra = { storm: true, air: "storm" }; return m.done(20, "Scarecrow Hill", "plot");
}
/** 6 — the water butt: swim, breathe jets of bubbles, and mind the fish. */
function butt() {
  const m = new Make(28); open(m, "stones", "split", { h: 8 }); let a = 0; a = m.pool(26, 2); m.box(a + 7, 2, 2, 3).box(a + 13, 5, 4, 11).foe("fin", a + 3, a + 10, 5).foe("jelly", a + 17, a + 17, 2.6, { amp: 2.5 }).row(a + 9, 3, "dddd").row(a + 18, 3, "ddd").jet("lift", a + 21, 2, 2, 8, 4, 0.6);
  a = m.land(10, 8); m.lamp(a + 2).foe("chick", a + 4, a + 8, 8).row(a + 5, 11, "%W%"); a = m.pool(34, 1); m.box(a + 6, 1, 3, 4).box(a + 6, 6, 3, 2).box(a + 16, 1, 3, 3).box(a + 25, 3, 3, 13).foe("fin", a + 10, a + 15, 3).foe("fin", a + 19, a + 24, 5).foe("jelly", a + 12, a + 12, 2, { amp: 3 }).foe("jelly", a + 22, a + 22, 1.6, { amp: 3 }).seed(a + 26, 1.4).row(a + 10, 4, "ddd").row(a + 20, 2, "dddd");
  a = m.land(8, 8); m.lamp(a + 3); // Seed 2: out of the water, up the drips.
  m.jet("lift", a + 5, 8, 2, 8, 4, 0.6).row(a + 1, 17, "===").seed(a + 2, 18); a = m.gap(3); m.arc(a, 11, 3, 1); a = m.land(4, 8); a = m.pool(22, 2); m.box(a + 5, 5, 12, 10).box(a + 9, 2, 1, 1).foe("fin", a + 6, a + 15, 3).seed(a + 11, 3).row(a + 7, 3, "dd"); a = m.land(10, 8); m.foe("toad", a + 7, a + 7, 8); shaft(m, 6, { foe: "chick" }); m.hill(8, true); m.land(3); a = m.pool(13, 1); m.foe("jelly", a + 3, a + 3, 2, { amp: 3 }).jet("lift", a + 9, 1, 2, 16, 4, 0.55).row(a + 6, 3, "d d"); a = m.land(16, 8); m.bell(a + 4); m.extra = { air: "open" }; return m.done(21, "The Water Butt", "plot");
}
/** 7 — the compost heap: buttons and bridges, and warm muck that rises. */
function compost() {
  const m = new Make(34); open(m, "tunnel", "single", { roof: 18 }); let a = 0; a = m.hot(12, 1); m.roof(a, a + 12, 13).plate(a - 3, 3, 6, [[a, 2, 12]]).arc(a + 2, 5, 8, 1); a = m.land(10, 3); m.roof(a, a + 10, 13).foe("dozer", a + 3, a + 7, 3); a = m.hot(16, 1); m.roof(a, a + 16, 15).plate(a - 2, 3, 7, [[a, 2, 5], [a + 6, 4, 4], [a + 11, 6, 5]]).row(a + 6, 9, "q").seed(a + 7, 10).foe("moth", a + 4, a + 12, 9); m.plates[1].tiles.push([a + 7, 8]); m.put(a + 7, 8, "q");
  a = m.land(9, 7); m.roof(a, a + 9, 15).lamp(a + 3).row(a + 6, 10, "F");
  // The rising: climb the left shelves, right shelves, out at the top.
  a = m.land(20, 3); m.box(a, 3, 1, 1, " ").roof(a, a + 20, 32); m.box(a + 18, 3, 2, 18); m.row(a + 2, 6, "=====").row(a + 9, 9, "=====").row(a + 3, 12, "=====").row(a + 9, 15, "=====").row(a + 3, 18, "=====").row(a + 11, 20, "======").row(a, 24, "===").seed(a + 1, 25).row(a + 4, 21, "==").tide(a, 3, 18, 15, 19, { x: a + 4, y: 6, w: 14, h: 5 }); a = m.land(8, 21); m.roof(a, a + 8, 32).lamp(a + 4);
  a = m.land(10, 12); m.roof(a, a + 10, 24).foe("burr", a + 4, a + 8, 12); a = m.hot(20, 6); m.roof(a, a + 20, 22).plate(a - 2, 12, 8, [[a + 1, 11, 4], [a + 7, 12, 3], [a + 12, 11, 3], [a + 17, 12, 3], [a + 8, 7, 3]]).seed(a + 9, 9).foe("spider", a + 10, a + 10, 18, { amp: 4 }); crawl(m, 10, { roof: 24, pots: "oBo", foe: "burr" }); a = m.land(26, 12); m.roof(a, a + 26, 28).plate(a + 2, 12, 6, [[a + 5, 14, 3], [a + 9, 16, 3], [a + 13, 18, 2]]).foe("chick", a + 8, a + 13, 12).bell(a + 19, 12); m.extra = { air: "cave" }; return m.done(22, "The Compost Heap", "roots");
}
/**
 * 8 — Lord Pilfer's castle in the potting shed. Its own ideas, used nowhere else in World 1 (Mikey, 28 Dec 2026: "almost
 * identical to the previous level … more creative and a little bit more challenging"): the pots that slam, the clock
 * tower with its turning wheels, the garden roller that comes after you, the rafters, then him.
 */
function shed() {
  const m = new Make(44); open(m, "steps", "slant", { roof: 14 }); let a = 0;
  // The slamming pots: one to look at, then two together. Seed 1: bounce on top of one, up to the shelf.
  a = m.land(11, 3); m.roof(a, a + 11, 17).stamp(a + 4, 3, 1, 5, 3.4, 7).row(a + 1, 3, "d").row(a + 9, 3, "d"); a = m.land(25, 3); m.roof(a, a + 25, 23).stamp(a + 3, 3, 1, 5, 3.4, 7).stamp(a + 11, 3, 2, 6, 3.4, 7).row(a + 7, 3, "ddd").row(a + 15, 3, "d").row(a + 6, 12, "=====").seed(a + 7, 13).foe("chick", a + 21, a + 23, 3).row(a + 21, 6, "%F%");
  // The clock tower: up on the wheels, past the weights.
  a = m.land(30, 3); m.roof(a, a + 30, 42).box(a, 14, 2, 28).box(a + 28, 3, 2, 22).lamp(a + 2).row(a + 4, 5, "===").wheel(a + 11, 9, 4.2, 4, 3, 12).arc(a + 8, 15, 6, 1).row(a + 17, 13, "====").swing(a + 19, 24, 6.6, 3).wheel(a + 23, 18, 4.2, 4, 3, -12).row(a + 13, 21, "=====").foe("moth", a + 9, a + 18, 24).row(a + 5, 23, "====").row(a + 2, 26, "===").seed(a + 3, 27).swing(a + 9, 34, 7, 2.8).row(a + 11, 24, "===").row(a + 16, 25, "===").swing(a + 21, 35, 7, 2.8, 0.5).row(a + 20, 25, "===").row(a + 24, 25, "====").row(a + 17, 30, "d d d");
  // The garden roller: run. It cannot stop at the pit.
  a = m.land(13, 25); m.roof(a, a + 13, 36).box(a + 4, 36, 5, 8, " ").lamp(a + 2); const r = a + 4; m.gap(3); a = m.land(12, 25); m.arc(a - 3, 28, 3, 1).row(a + 5, 25, "d d d"); m.gap(4); a = m.land(9, 25); m.arc(a - 4, 28, 4, 1).put(a + 2, 25, "S").row(a + 3, 31, "===").seed(a + 4, 32).row(a + 4, 25, "ddd"); m.gap(3); a = m.land(12, 25); m.arc(a + 4, 27, 5, 1); m.gap(4); a = m.land(7, 25); m.roof(r + 9, a + 7, 37); m.roller(r + 2.5, 25, a + 6.6, 7.6, { x: r + 7, y: 25, w: 8, h: 8 });
  a = m.gap(6); m.roof(a, a + 6, 37).arc(a, 28, 6, 1); a = m.land(9, 25); m.roof(a, a + 9, 36).lamp(a + 3).row(a + 6, 28, "W");
  // Down through the rafters, on boards that give way.
  a = m.gap(26); m.roof(a, a + 26, 36).row(a + 1, 23, "cccc").swing(a + 7, 32, 7.4, 2.8).row(a + 8, 21, "ccc").foe("spider", a + 12, a + 12, 30, { amp: 5 }).row(a + 13, 18, "cccc").swing(a + 18, 27, 7.4, 2.8, 0.4).row(a + 19, 15, "ccc").arc(a + 9, 24, 3, 1).row(a + 23, 11, "ccc"); a = m.land(14, 6); m.roof(a, a + 14, 20).stamp(a + 3, 6, 1, 5, 3, 7).lamp(a + 9).row(a + 11, 9, "%B").row(a + 11, 9, "FBF");
  a = m.land(2, 6); m.roof(a, a + 2, 12).box(a, 6, 2, 6, "E"); a = m.land(28, 3); m.roof(a, a + 28, 17).row(a + 9, 6, "===").row(a + 16, 6, "==="); m.boss = { shut: true, a, b: a + 28, y: 3, hops: false, kind: "magpie", hp: 9, name: "Lord Pilfer" }; const g = m.land(2, 3); m.roof(g, g + 2, 13).box(g, 3, 2, 10, "G"); a = m.land(24, 3); m.roof(a, a + 24, 21).row(a + 2, 5, "cc").row(a + 5, 7, "cc").row(a + 8, 9, "cc").swing(a + 6, 18, 7, 2.8).bell(a + 14); m.extra = { air: "cave" }; return m.done(23, "Potting Shed Castle", "shed");
}

/* ── World 2: Ember Mountain ── */
/** 1 — the shore of the lava: hot gaps and cinders that glow and go dark. */
function grate() {
  const m = new Make(26); open(m, "posts", "split"); let a = 0; m.hot(5); a = m.land(8, 5); m.foe("cinder", a + 3, a + 6, 5); m.hot(5); a = m.land(4, 7); m.hot(5); a = m.land(10, 4); m.foe("cinder", a + 2, a + 7, 4).row(a + 3, 7, "%o%"); m.hot(6); m.arc(a + 10, 7, 6, 2); a = m.land(5, 6); a = m.hot(14); m.row(a + 1, 6, "===").row(a + 6, 7, "===").row(a + 11, 6, "==").foe("spark", a + 4, a + 4, 1, { amp: 8 }).foe("spark", a + 9, a + 9, 1, { amp: 8 }).row(a + 6, 12, "===").seed(a + 7, 13).put(a + 7, 8, "S"); a = m.land(10, 5); m.lamp(a + 2).foe("dozer", a + 4, a + 8, 5).row(a + 6, 8, "W");
  a = m.land(12, 9); m.box(a + 3, 5, 8, 3, " ").row(a + 4, 8, "xx").seed(a + 9, 5).foe("cinder", a + 6, a + 10, 9); m.hot(7); m.arc(a + 12, 12, 7, 1); a = m.land(4, 7); m.hot(6); a = m.land(4, 7); m.hot(6); a = m.land(14, 5); m.lamp(a + 2).foe("cinder", a + 4, a + 8, 5).foe("cinder", a + 7, a + 12, 5);
  a = m.hot(16); m.lift(a + 1, 5, 3, 9, 0, 6).foe("spark", a + 5, a + 5, 1, { amp: 7 }).foe("spark", a + 10, a + 10, 1, { amp: 7 }).row(a + 12, 11, "===").seed(a + 13, 12); a = m.land(6, 6); m.row(a + 2, 9, "ooo"); m.rise(11); a = m.land(6); m.foe("dozer", a + 1, a + 4, 11); a = m.rise(6); m.trail(a, a + 11); m.land(3); m.hot(4); m.top = 4; crawl(m, 10, { burn: [[4, 0]], pots: "%o%", foe: "cinder" }); a = m.hot(16); m.row(a + 1, 3, "===").row(a + 7, 3, "===").row(a + 13, 3, "==").foe("moth", a + 2, a + 7, 7).foe("moth", a + 8, a + 13, 8, { phase: 0.5 }); a = m.land(16, 4); m.bell(a + 3); m.extra = { air: "fire" }; return m.done(24, "Cinder Shore", "hearth");
}
/** 2 — geysers: steam that burns, steam that lifts. */
function kettle() {
  const m = new Make(30); open(m, "pillar", "chime"); let a = 0, b = 0; a = m.land(20, 3); m.jet("burn", a + 3, 3, 1, 5, 3.2, 0.4).jet("burn", a + 9, 3, 1, 5, 3.2, 0.4, 0.33).jet("burn", a + 15, 3, 1, 5, 3.2, 0.4, 0.66).row(a + 5, 3, "ddd").row(a + 11, 3, "ddd").foe("cinder", a + 16, a + 18, 3); a = m.hot(9); m.row(a + 3, 5, "=====").jet("lift", a + 4, 6, 3, 9, 4, 0.65).arc(a + 2, 14, 5, 0); a = m.land(12, 11); m.lamp(a + 2, 11).foe("dozer", a + 4, a + 9, 11).row(a + 6, 14, "%W%");
  a = m.hot(20, 3); m.row(a + 1, 9, "=====").jet("lift", a + 3, 10, 2, 7, 3.6, 0.62).jet("burn", a + 7, 4, 1, 14, 3, 0.3).row(a + 9, 9, "====").jet("lift", a + 9, 10, 2, 8, 3.6, 0.62, 0.4).jet("burn", a + 14, 4, 1, 14, 3, 0.3, 0.5).row(a + 15, 9, "=====").row(a + 11, 17, "===").seed(a + 12, 18); a = m.land(9, 9); m.lamp(a + 3, 9); a = m.rise(5); m.trail(a, a + 10); a = m.land(24, 5); m.jet("burn", a + 4, 5, 2, 4, 2.8, 0.45).jet("burn", a + 9, 5, 2, 4, 2.8, 0.45, 0.5).row(a + 13, 8, "%F%").foe("cinder", a + 12, a + 16, 5).jet("lift", a + 19, 5, 2, 12, 4, 0.6).row(a + 14, 17, "====").seed(a + 15, 18).jet("burn", a + 17, 18, 1, 4, 3, 0.45);
  a = m.land(8, 14); m.foe("burr", a + 3, a + 6, 14); a = m.hot(12, 3); m.row(a + 1, 12, "ccc").row(a + 6, 11, "ccc").jet("burn", a + 4, 4, 1, 12, 3, 0.4).row(a + 8, 6, "===").put(a + 10, 7, "S").seed(a + 8, 7); m.land(6, 9); b = shaft(m, 8, { pots: "%o%", foe: "cinder" }); m.jet("burn", b - 2, 9, 1, 4, 3.4, 0.35); a = m.land(26, 5); m.jet("lift", a + 3, 5, 2, 10, 4, 0.5).jet("burn", a + 7, 5, 1, 12, 3, 0.4).row(a + 9, 11, "==").bell(a + 16); m.extra = { air: "fire" }; return m.done(25, "Geyser Field", "hearth");
}
/** 3 — rolling boulders, and slopes to slide down through them. */
function logs() {
  const m = new Make(30); open(m, "spring", "row"); let a = 0; let b = m.hill(9); a = m.land(10); m.spud(b + 1, a + 6, -1, 2, 6).lamp(a + 3); a = m.hot(8, 5); m.arc(a, 12, 8, 1).row(a + 3, 9, "=="); a = m.land(6, 10); b = m.hill(4); a = m.land(7); m.foe("dozer", b + 4, b + 7, 8).foe("dozer", a + 2, a + 5, 4).row(a + 2, 7, "F");
  a = m.hot(18, 1); m.row(a + 1, 4, "cccc").row(a + 7, 6, "cccc").row(a + 13, 4, "cccc").foe("spark", a + 5, a + 5, 1, { amp: 8 }).foe("spark", a + 11, a + 11, 1, { amp: 8 }).row(a + 3, 10, "ccc").row(a + 7, 12, "ccc").row(a + 11, 14, "===").seed(a + 12, 15); a = m.land(5, 5); b = m.hill(13); a = m.land(9); m.spud(b + 1, a + 5, -1, 2, 6.5).row(b + 4, 12, "===").row(b + 9, 15, "===").seed(b + 10, 16).lamp(a + 4);
  a = m.hot(6, 5); m.arc(a, 16, 6, 1); a = m.land(4, 13); a = m.hot(6, 5); b = m.land(5, 11); b = m.hill(5); a = m.land(10); m.spud(b, a + 8, 1, 2, 6).row(a + 3, 8, "%o%").foe("cinder", a + 5, a + 9, 5); a = m.land(12, 9); m.box(a + 2, 5, 9, 3, " ").row(a + 3, 8, "xx").row(a + 6, 5, "^").seed(a + 9, 5).foe("burr", a + 6, a + 10, 9); m.hot(6, 3); m.top = 6; crawl(m, 12, { burn: [[3, 0], [8, 0.5]], pots: "ooo", foe: "cinder" }); a = m.land(26, 6); m.box(a + 3, 9, 2, 8).box(a + 8, 9, 2, 5).row(a + 5, 11, "d").row(a + 7, 14, "d").foe("cinder", a + 11, a + 14, 6).bell(a + 17); m.extra = { air: "fire" }; return m.done(26, "Boulder Run", "hearth");
}
/** 4 — the gorge: belts that carry you and gusts that throw you. */
function bellows() {
  const m = new Make(30); const belt = (n: number, h: number, c: string) => { const a = m.land(n, h); m.row(a, h - 1, c.repeat(n)); return a; }; open(m, "stones", "wide"); let a = 0; a = belt(14, 3, ">"); m.foe("burr", a + 9, a + 12, 3).row(a + 3, 5, "ddd"); m.hot(6); a = belt(14, 5, "<"); m.row(a + 4, 8, "%o%").box(a + 10, 5, 1, 2, "%"); a = m.land(6, 5); m.lamp(a + 2);
  a = m.hot(18, 1); m.wind(a + 3, 2, 3, 17).wind(a + 11, 2, 3, 16).row(a + 4, 13, "d").row(a + 4, 15, "d").row(a + 4, 17, "d").row(a + 5, 19, "d").row(a + 6, 9, "===").row(a + 14, 11, "===").arc(a + 1, 11, 5, 1).foe("wasp", a + 6, a + 11, 13, { amp: 3 }).row(a + 6, 16, "===").seed(a + 7, 17); a = belt(12, 9, ">"); m.foe("cinder", a + 5, a + 9, 9).row(a + 3, 12, "W"); a = m.hot(14, 4); m.row(a + 2, 8, "<<<<").row(a + 8, 10, "<<<<").swing(a + 7, 18, 6.6, 3).row(a + 9, 5, ">>>>>").seed(a + 10, 6).put(a + 13, 6, "S"); a = m.land(8, 10); m.lamp(a + 3);
  a = belt(16, 6, "<"); m.jet("burn", a + 4, 6, 1, 5, 3, 0.4).jet("burn", a + 9, 6, 1, 5, 3, 0.4, 0.5).foe("dozer", a + 11, a + 14, 6); a = m.land(10, 6); m.wind(a + 4, 6, 3, 13).row(a + 7, 18, "===").row(a + 1, 20, "===").seed(a + 2, 21); m.hot(6); a = belt(10, 6, ">"); m.hot(7); m.top = 6; shaft(m, 9, { foe: "cinder" });
  // Something new: a raft on the wind, and wasps that would like it back.
  a = m.hot(24, 1); m.lift(a + 1, 14, 4, 15, -6, 8).arc(a + 4, 18, 4, 1).arc(a + 12, 14, 4, 1).foe("wasp", a + 6, a + 11, 19, { amp: 3.4 }).foe("wasp", a + 14, a + 19, 16, { amp: 3.4, phase: 0.6 }).foe("spark", a + 12, a + 12, 1, { amp: 9 }); a = m.land(28, 5); m.wind(a + 3, 5, 3, 11).row(a + 8, 11, "<<<<").foe("wasp", a + 9, a + 13, 15, { amp: 2 }).bell(a + 17); m.extra = { air: "fire" }; m.mood("high", a - 200, 14, 260, 16); return m.done(27, "Firewind Gorge", "hearth");
}
/** 5 — up inside the mountain, with the embers coming up behind you. */
function chimney() {
  const m = new Make(40); open(m, "nook", "row", { roof: 18 }); let a = 0; a = m.land(20, 3); m.roof(a, a + 20, 38).box(a + 18, 3, 2, 14).row(a + 1, 6, "====").row(a + 8, 8, "====").row(a + 13, 11, "====").row(a + 6, 13, "=====").row(a + 13, 16, "=====").row(a, 16, "====").seed(a + 1, 17).tide(a, 3, 18, 11, 15, { x: a + 1, y: 6, w: 16, h: 4 }); a = m.land(10, 17); m.roof(a, a + 10, 30).lamp(a + 4, 17).row(a + 7, 20, "W");
  a = m.land(12, 12); m.roof(a, a + 12, 38).foe("spark", a + 6, a + 6, 12, { amp: 5 }); a = m.land(18, 12); m.roof(a, a + 18, 39).box(a + 4, 15, 2, 12).box(a + 9, 12, 2, 12).box(a + 16, 12, 2, 15).row(a + 6, 16, "d").row(a + 8, 19, "d").row(a + 6, 22, "d").row(a + 11, 26, "=====").row(a, 27, "cccc").seed(a + 1, 28).tide(a, 12, 16, 11, 17, { x: a + 5, y: 14, w: 5, h: 5 }); a = m.land(9, 27); m.roof(a, a + 9, 38).lamp(a + 4, 27);
  a = m.gap(12); m.roof(a, a + 12, 39).row(a + 1, 27, "ccc").row(a + 6, 29, "ccc").row(a + 10, 26, "==").foe("moth", a + 1, a + 9, 32); m.row(a + 8, 22, "===").seed(a + 8, 23).put(a + 10, 23, "S"); a = m.land(8, 24); m.roof(a, a + 8, 38).foe("cinder", a + 2, a + 6, 24); crawl(m, 10, { roof: 39, burn: [[2, 0], [5, 0.33], [8, 0.66]], pots: "oFo", foe: "burr" }); a = m.gap(14); m.roof(a, a + 14, 39).row(a + 5, 21, "===").row(a + 2, 25, "cc").row(a + 7, 27, "cc").swing(a + 5, 38, 7.4, 2.8); a = m.land(18, 20); m.roof(a, a + 18, 39).row(a - 1, 28, "cc").bell(a + 6, 20); m.extra = { air: "fire" }; m.mood("high", 60, 22, 200, 18); return m.done(28, "The Crystal Shaft", "flue");
}
/** 6 — the deep caves: dark, and only lit round the two of you. */
function ash() {
  const m = new Make(28); open(m, "dip", "single", { roof: 14 }); let a = 0; a = m.gap(12); m.roof(a, a + 12, 15).row(a + 1, 4, "===").row(a + 6, 5, "===").foe("spider", a + 5, a + 5, 12, { amp: 5 }).arc(a + 2, 8, 7, 1); a = m.land(12, 5); m.roof(a, a + 12, 14).foe("toad", a + 9, a + 9, 5).row(a + 4, 5, "^^"); a = m.land(14, 3); m.roof(a, a + 14, 22).box(a + 4, 6, 2, 10).box(a + 9, 3, 2, 10).row(a, 14, "===").seed(a + 1, 15).row(a + 6, 7, "d").row(a + 8, 10, "d"); a = m.land(9, 6); m.roof(a, a + 9, 15).lamp(a + 3).row(a + 6, 9, "F");
  a = m.hot(18, 1); m.roof(a, a + 18, 17).plate(a - 2, 6, 7, [[a + 1, 6, 4], [a + 7, 7, 4], [a + 13, 6, 4], [a + 7, 11, 3]]).seed(a + 8, 13).foe("spark", a + 6, a + 6, 1, { amp: 9 }).foe("spark", a + 12, a + 12, 1, { amp: 9 }); a = m.land(10, 6); m.roof(a, a + 10, 15).foe("cinder", a + 3, a + 8, 6); a = m.land(12, 6); m.roof(a, a + 12, 15).box(a + 2, 2, 9, 3, " ").row(a + 3, 5, "xx").row(a + 6, 2, "^").seed(a + 9, 2).foe("burr", a + 6, a + 10, 6);
  a = m.gap(14); m.roof(a, a + 14, 17).lift(a + 1, 6, 3, 7, 2, 5).foe("moth", a + 3, a + 11, 11).foe("spider", a + 8, a + 8, 14, { amp: 3 }); a = m.land(9, 8); m.roof(a, a + 9, 16).lamp(a + 3); a = m.land(10, 4); m.roof(a, a + 10, 13).foe("mole", a + 3, a + 7, 4); shaft(m, 8, { roof: 24, foe: "burr" }); a = m.land(30, 4); m.roof(a, a + 30, 21).row(a + 2, 6, "==").row(a + 5, 8, "==").box(a + 8, 8, 7, 1).box(a + 8, 10, 7, 3).row(a + 9, 9, "d d d").jet("burn", a + 12, 9, 1, 1, 2.6, 0.45).row(a + 16, 10, "cc").foe("spider", a + 18, a + 18, 17, { amp: 5 }).bell(a + 22); m.extra = { air: "cave", dark: true }; return m.done(29, "The Dark Crystals", "flue");
}
/** 7 — the swinging rocks: wheels, pendulums and belts, all keeping time. */
function mantel() {
  const m = new Make(34); open(m, "shelf", "single", { h: 5 }); let a = 0; a = m.gap(16); m.wheel(a + 8, 7, 4.5, 4, 3, 13).arc(a + 5, 14, 7, 1); a = m.land(10, 7); m.foe("dozer", a + 3, a + 8, 7).swing(a + 5, 16, 7, 2.6); a = m.gap(16); m.wheel(a + 8, 9, 5, 5, 3, 14).row(a + 6, 18, "====").seed(a + 7, 20); a = m.land(10, 11); m.lamp(a + 2, 11).row(a + 6, 14, "W");
  a = m.gap(18); m.row(a + 1, 11, ">>>>").swing(a + 6, 20, 7.4, 2.8).row(a + 7, 12, "<<<<").swing(a + 12, 21, 7.4, 2.8, 0.5).row(a + 13, 13, ">>>>").row(a + 9, 7, "===").put(a + 11, 8, "S").seed(a + 9, 8); a = m.land(8, 13); m.foe("cinder", a + 2, a + 6, 13); a = m.gap(20); m.wheel(a + 5, 12, 4, 4, 2, 11).wheel(a + 14, 15, 4, 4, 2, -11).row(a + 9, 22, "===").seed(a + 10, 23).foe("moth", a + 6, a + 13, 24); a = m.land(9, 16); m.lamp(a + 3, 16).row(a + 6, 19, "F");
  a = m.gap(18); m.swing(a + 3, 25, 7.4, 2.6).row(a + 1, 16, "ccc").row(a + 6, 16, "ccc").swing(a + 8, 25, 7.4, 2.6, 0.33).row(a + 11, 16, "ccc").swing(a + 13, 25, 7.4, 2.6, 0.66).row(a + 15, 14, "==="); a = m.land(8, 12); m.foe("burr", a + 2, a + 6, 12); a = m.gap(6); m.top = 12; shaft(m, 9, { foe: "cinder", pots: "o%o" }); a = m.gap(6); a = m.land(6, 12); a = m.gap(15); m.wheel(a + 7, 12, 4.6, 4, 2, 11).swing(a + 11, 25, 7, 2.6); a = m.land(16, 9); m.bell(a + 4, 9); m.extra = { air: "open" }; return m.done(30, "The Swinging Rocks", "hearth");
}
/** 8 — the top of the mountain, and the flying teapot. */
function nest() {
  const m = new Make(38); open(m, "twin", "double", { roof: 14 }); let a = 0; a = m.hot(16, 1); m.roof(a, a + 16, 16).row(a + 1, 4, ">>>").swing(a + 6, 13, 7, 2.8).row(a + 7, 5, "<<<").foe("spark", a + 5, a + 5, 1, { amp: 8 }).row(a + 13, 5, "===").foe("spark", a + 11, a + 11, 1, { amp: 8 }); a = m.land(14, 5); m.roof(a, a + 14, 16).jet("burn", a + 3, 5, 1, 6, 3, 0.4).jet("burn", a + 8, 5, 1, 6, 3, 0.4, 0.5).row(a + 5, 9, "%%%").seed(a + 6, 11).foe("cinder", a + 9, a + 12, 5); a = m.land(8, 8); m.roof(a, a + 8, 17).lamp(a + 2, 8).row(a + 5, 11, "W");
  a = m.hot(20, 3); m.roof(a, a + 20, 22).wheel(a + 6, 9, 4, 4, 3, 13).plate(a - 2, 8, 9, [[a + 12, 10, 3], [a + 17, 10, 3], [a + 12, 15, 3]]).seed(a + 13, 17); a = m.land(8, 10); m.roof(a, a + 8, 20).foe("burr", a + 2, a + 6, 10); crawl(m, 12, { roof: 24, burn: [[2, 0], [6, 0.3], [9, 0.6]], pots: "oBo", foe: "cinder" });
  a = m.land(20, 5); m.roof(a, a + 20, 37).box(a + 18, 5, 2, 20).row(a + 2, 8, "=====").row(a + 9, 11, "ccccc").row(a + 3, 14, "=====").swing(a + 8, 25, 7, 3).row(a + 10, 16, "=====").row(a + 3, 19, "ccccc").row(a + 9, 22, "ccccc").row(a + 14, 24, "====").row(a, 25, "===").seed(a + 1, 26).tide(a, 5, 18, 17, 20, { x: a + 4, y: 8, w: 14, h: 6 }); a = m.land(12, 25); m.roof(a, a + 12, 36).lamp(a + 3, 25).row(a + 6, 28, "BWB");
  a = m.land(2, 25); m.roof(a, a + 2, 31).box(a, 25, 2, 6, "E"); a = m.land(30, 18); m.row(a + 6, 21, "===").row(a + 21, 21, "==="); m.boss = { shut: true, a, b: a + 30, y: 18, hops: false, kind: "teapot", hp: 6, name: "Pilfer's Teapot" }; const g = m.land(2, 18); m.box(g, 18, 2, 14, "G"); a = m.land(30, 18); m.wind(a + 2, 18, 3, 9).row(a + 7, 24, "cc").swing(a + 9, 35, 7.6, 2.6).row(a + 12, 25, "cc").foe("wasp", a + 13, a + 17, 29, { amp: 2 }).bell(a + 19, 18); m.extra = { air: "high" }; m.mood("fire", 0, 0, 100, 40); return m.done(31, "Pilfer's Peak", "hearth");
}
export const WORLD_PLACES = (): Level[] => [peas(), sprinkler(), under(), beanpole(), hill(), butt(), compost(), shed(), grate(), kettle(), logs(), bellows(), chimney(), ash(), mantel(), nest(), ...ISLES(), ...SHOWS(), ...PEAKS()];

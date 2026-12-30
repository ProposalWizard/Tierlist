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
import { minecart } from "./moments"; import { cinder, crystals, dark, geysers, gorge, peak, rocks } from "./ember"; import { ISLES } from "./isles"; import { SHOWS } from "./shows"; import { PEAKS } from "./peaks"; import { Make, type Level } from "./make"; import { open } from "./openers"; import { beanpole, butt, compost, hill, peas, sprinkler, under } from "./kitchen";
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
/* Places 1 to 7 are in kitchen.ts. */
/**
 * 8 — Lord Pilfer's castle in the potting shed: he is always one step ahead (Mikey, 29 Dec 2026: "Do it all", the World 1
 * plan). You see him steal the key at the start and he stays just in front of you all the way (peek). The pots that slam:
 * one to look at, then pairs, then the clock tower and the garden roller. The surprise is in the fight: when he is nearly
 * beaten he pulls a chain, the floor goes, and it is finished in the cellar. Secret: the loose bricks behind the first pot.
 */
function shed() {
  const m = new Make(44); open(m, "steps", "slant", { h: 6, roof: 17 }); let a = 0; const peek: [number, number][] = [[12, m.ground(12)]];
  // Learn it: one slamming pot, and time to look. Seed 1: bounce on top of one, up to the shelf. Behind it, loose bricks: slam through into the old drain, which comes out past the pairs.
  a = m.land(12, 6); m.roof(a, a + 12, 20).stamp(a + 4, 6, 1, 5, 3.4, 7).row(a + 1, 6, "d"); const drain = a + 8;
  // Harder: in pairs, with no floor to rest on between.
  a = m.land(27, 6); m.roof(a, a + 27, 26).stamp(a + 2, 6, 2, 3.4, 3.2, 7).stamp(a + 12, 6, 2, 3.4, 2.9, 7).row(a + 9, 6, "ddd").row(a + 19, 6, "d").row(a + 6, 15, "=====").seed(a + 7, 16).row(a + 19, 9, "%F%");
  m.hollow(drain, 2, a + 25 - drain, 3).row(drain + 1, 5, "xx").row(a + 22, 5, "==").put(a + 23, 2, "S").row(drain + 4, 2, "d d d d d d").row(drain + 17, 4, "W").arc(a + 14, 2, 4, 0); peek.push([a + 21, 6]);
  // The clock tower: up on the wheel, past the weights.
  a = m.land(30, 6); m.roof(a, a + 30, 35).box(a, 17, 2, 18).box(a + 28, 6, 2, 13).lamp(a + 2).row(a + 4, 8, "===").wheel(a + 11, 12, 4.2, 4, 3, 12).arc(a + 8, 18, 6, 1).row(a + 17, 16, "=====").swing(a + 20, 27, 6.6, 3).row(a + 23, 18, "===").row(a + 13, 19, "===").foe("moth", a + 9, a + 18, 23).row(a + 6, 21, "====").row(a + 2, 24, "===").seed(a + 3, 25).swing(a + 10, 32, 7, 2.8).row(a + 17, 19, "d d d"); peek.push([a + 28, 19]);
  // The garden roller: run. It cannot stop at the pit.
  a = m.land(13, 19); m.roof(a, a + 13, 30).box(a + 4, 30, 5, 8, " ").lamp(a + 2); const r = a + 4; m.gap(3); a = m.land(12, 19); m.arc(a - 3, 22, 3, 1).row(a + 5, 19, "d d d"); m.gap(4); a = m.land(9, 19); m.arc(a - 4, 22, 4, 1).put(a + 2, 19, "S").row(a + 3, 25, "===").seed(a + 4, 26).row(a + 4, 19, "ddd"); m.gap(3); a = m.land(12, 19); m.arc(a + 4, 21, 5, 1); m.gap(4); a = m.land(7, 19); m.roof(r + 9, a + 7, 31); m.roller(r + 2.5, 19, a + 6.6, 7.6, { x: r + 7, y: 19, w: 8, h: 8 });
  a = m.gap(6); m.roof(a, a + 6, 31).arc(a, 22, 6, 1); a = m.land(9, 19); m.roof(a, a + 9, 30).lamp(a + 3).row(a + 5, 22, "W"); peek.push([a + 7, 19]);
  // Down through the rafters, on boards that give way.
  a = m.gap(18); m.roof(a, a + 18, 30).row(a + 1, 17, "cccc").swing(a + 7, 27, 7.4, 2.8).row(a + 7, 16, "ccc").foe("spider", a + 10, a + 10, 25, { amp: 5 }).row(a + 12, 15, "cccc").arc(a + 8, 19, 3, 1); a = m.land(14, 13); m.roof(a, a + 14, 27).stamp(a + 3, 13, 1, 5, 3, 7).lamp(a + 9).row(a + 11, 16, "FBF"); peek.push([a + 12, 13]);
  // The fight, in two rooms: nine tiles down when he pulls the chain.
  a = m.land(2, 13); m.roof(a, a + 2, 19).box(a, 13, 2, 6, "E"); a = m.land(28, 3); m.roof(a, a + 28, 26).row(a + 9, 6, "===").row(a + 16, 6, "===").trapdoor(a, 12, 28, [[a + 9, 15, 3], [a + 16, 15, 3]]); m.boss = { shut: true, a, b: a + 28, y: 12, drop: 9, hops: false, kind: "magpie", hp: 9, name: "Lord Pilfer" };
  const g = m.land(2, 3); m.roof(g, g + 2, 11).box(g, 3, 2, 8, "G"); a = m.land(24, 3); m.roof(a, a + 24, 21).row(a + 2, 5, "cc").row(a + 5, 7, "cc").row(a + 8, 9, "cc").swing(a + 6, 18, 7, 2.8).bell(a + 14); m.extra = { air: "cave", peek }; return m.done(23, "Potting Shed Castle", "shed");
}

/* ── World 2: Ember Mountain ── (ember.ts, and its mine carts in moments.ts) */
export const WORLD_PLACES = (): Level[] => [peas(), sprinkler(), under(), beanpole(), hill(), butt(), compost(), shed(), cinder(), geysers(), minecart(), gorge(), crystals(), dark(), rocks(), peak(), ...ISLES(), ...SHOWS(), ...PEAKS()];

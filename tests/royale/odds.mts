/** How often each way of playing wins: npx tsx tests/royale/odds.mts [games]. Three raiders, from no thought to a plan, on every rival. */
import { CALL_IDS, LAD_IDS, LADS, type Lad, type Call } from "../../lib/royale/data";
import { FOES } from "../../lib/royale/foes";
import { Raid, CLOCK } from "../../lib/royale/raid";
import { goes, NEED, themFor, usFor } from "../../lib/royale/squad";
import { Match, STEP } from "../../lib/royale/pitch/match";
import { Thumb } from "../../lib/royale/pitch/bots";
const R = (s: number) => () => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x7fffffff; };
const zero = () => Object.fromEntries(LAD_IDS.map((l) => [l, 0])) as Record<Lad, number>;
type Plan = (r: Raid, rnd: () => number) => (() => void);
/** everything at once, one random place, one cheap crowd; the calls never used */
const dump: Plan = (r, rnd) => { const a = rnd() * 6.283, todo = LAD_IDS.flatMap((l) => Array(r.army[l]).fill(l) as Lad[]); return () => { const l = todo.shift(); if (l) edge(r, l, a + (rnd() - 0.5) * 0.25); }; };
const edge = (r: Raid, l: Lad, a: number, far = 0) => { for (let d = 8; d < 30; d += 0.5) { const x = 20 + Math.cos(a) * (d + far), y = 20 + Math.sin(a) * (d + far); if (r.free(x, y) && clear(r, a, d)) return r.drop(l, Math.max(-4, Math.min(44, x)), Math.max(-4, Math.min(44, y))); } return false; };
const clear = (r: Raid, a: number, d: number) => { for (let e = d; e < 30; e += 1) if (!r.free(Math.max(-4, Math.min(44, 20 + Math.cos(a) * e)), Math.max(-4, Math.min(44, 20 + Math.sin(a) * e)))) return false; return true; };
/** spread round, tanks first, but any side; calls when somebody is hurt */
const some: Plan = (r, rnd) => { const a = rnd() * 6.283; return wave(r, rnd, a, 0.5, false); };
/** looks for the side with the least in the way, tanks in front, a beat, headers, then the shooters; calls on time */
const plan: Plan = (r, rnd) => { let best = 0, b = 1e9; for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283, x = 20 + Math.cos(a) * 14, y = 20 + Math.sin(a) * 14; let v = 0; for (const q of r.blocks) if (q.up) { const d = Math.hypot(q.cx - x, q.cy - y); if (q.kind === "lobber") v += d < 11 && d > 4 ? 3 : 0; else if (q.kind === "cannon" || q.kind === "tower") v += d < 8 ? 3 : 0; else if (q.kind === "sprinkler") v += d < 7 ? 2 : 0; } if (v + rnd() < b) { b = v + rnd(); best = a; } } return wave(r, rnd, best, 0.35, true); };
function wave(r: Raid, rnd: () => number, a: number, wide: number, smart: boolean): () => void {
  const order: [Lad, number][] = smart ? [["half", 0], ["header", 2.6], ["leaguer", 3], ["kicker", 3.4], ["winger", 9]] : [["leaguer", 0], ["half", 0.5], ["header", 1], ["kicker", 1.5], ["winger", 2]]; let next = 0;
  return () => { if (r.t >= next || !r.started) for (const [l, t] of order) if (r.army[l] && (r.t >= t || !r.started)) { if (l === "header" && r.t < t + 1.4 * ((3 - r.army[l]) % 3) && smart) continue; edge(r, l, a + (rnd() - 0.5) * wide); next = r.t + 0.1; break; }
    if (r.t > 5) { const up = r.standing, x = up.reduce((n, m) => n + m.x, 0) / (up.length || 1), y = up.reduce((n, m) => n + m.y, 0) / (up.length || 1), hurt = up.filter((m) => m.hp < m.max * 0.65).length; if (up.length > 2 && hurt > up.length * 0.3 && r.calls.sponge) r.call("sponge", x, y); else if (smart && r.t > 14 && r.calls.roar) r.call("roar", x, y); } };
}
/** the thumb inside: shoots before he looks, fair, or picks his corner */
type Hand = "wild" | "fair" | "sharp"; const thumb = (h: Hand, seed: number) => h === "wild" ? new Thumb(seed, 0.42, 0.5, 0.5, true) : new Thumb(seed, 0.42, 0.5, h === "fair" ? 0.16 : 0.04);
export function play(foe: number, army: Partial<Record<Lad, number>>, who: Plan, seed: number, calls: Partial<Record<Call, number>> = { sponge: 1, roar: 1 }, hand: Hand = "fair") {
  const r = new Raid(FOES[foe], { ...zero(), ...army }, { ...Object.fromEntries(CALL_IDS.map((c) => [c, 0])), ...calls } as Record<Call, number>, seed, [1, 1, 2, 2, 3, 3][foe]), rnd = R(seed * 97 + 13), go = who(r, rnd); let at = 0;
  for (let i = 0; i < 60 * 200 && !r.over; i++) { go(); r.step(); if (r.broken) { at ||= r.t; const few = r.standing.length <= 4, q = r.inside; if (who === dump ? r.t > at + 1 : few || (who === plan ? !q.keeper && !q.tackle && r.down >= 0.5 : r.t > at + 12) || r.left < 2) { r.stop(); } } }
  let match = false, goals = 0, last = 0; if (r.broken && r.standing.length) { const q = r.inside, m = new Match(usFor(q.lads, 1), themFor(q.stadium, q.keeper, q.tackle, FOES[foe].seed, q.down), seed * 31 + 7, goes(q.down)), t = thumb(hand, seed); let i = 0; while (m.phase !== "done" && i++ < 20000) { t.step(m); m.step(); } goals = m.score[0]; match = goals >= NEED; last = i * STEP; }
  return { down: r.down, broken: r.broken, match, goals, stars: +r.stars[0] + +r.broken + +match, t: r.t, last, left: r.standing.length, cash: r.cash };
}
export { dump, some, plan };
if (process.argv[1]?.endsWith("odds.mts")) {
  const n = Number(process.argv[2] ?? 60), A: [string, number, Partial<Record<Lad, number>>, Partial<Record<Call, number>>][] = [["Mudlark, 20 room", 0, { leaguer: 10, half: 1, header: 2 }, { sponge: 1 }], ["Coldharbour, 20", 1, { leaguer: 11, half: 1, header: 2 }, { sponge: 1, roar: 1 }], ["Coldharbour, 30", 1, { leaguer: 12, half: 2, header: 4 }, { sponge: 1, roar: 1 }], ["Saltmarsh, 30", 2, { leaguer: 8, half: 2, header: 3, kicker: 3 }, { sponge: 1, roar: 1, smoke: 1 }], ["Beacon Hill, 35", 3, { leaguer: 9, half: 2, header: 3, kicker: 4, winger: 1 }, { sponge: 1, roar: 1, smoke: 1 }], ["Kingsway, 60", 4, { leaguer: 14, half: 4, header: 4, kicker: 7, winger: 2 }, { sponge: 1, roar: 1, smoke: 1 }], ["Crown Park, 60", 5, { leaguer: 14, half: 4, header: 4, kicker: 7, winger: 2 }, { sponge: 1, roar: 1, smoke: 1 }]];
  for (const [name, foe, army, calls] of A) for (const [w, f, h] of [["careless", dump, "fair"], ["some care", some, "fair"], ["careful", plan, "fair"], ["careful+sharp", plan, "sharp"]] as const) { const t0 = Date.now(), all = Array.from({ length: n }, (_, i) => play(foe, army, f, i + 1, calls, h)), m = (k: (x: typeof all[0]) => number) => all.reduce((s, x) => s + k(x), 0) / n, pc = (k: (x: typeof all[0]) => boolean) => `${Math.round(m((x) => +k(x)) * 100)}%`.padStart(4);
    console.log(`${name.padEnd(22)} ${w.padEnd(15)} half ${pc((x) => x.down >= 0.5)}  in ${pc((x) => x.broken)}  match ${pc((x) => x.match)}  THREE ${pc((x) => x.stars === 3)}  stars ${m((x) => x.stars).toFixed(2)}  down ${Math.round(m((x) => x.down) * 100)}%  left ${m((x) => x.left).toFixed(1)}  raid ${m((x) => x.t).toFixed(0)}s + match ${m((x) => x.last).toFixed(0)}s  (${Math.round((Date.now() - t0) / n)}ms)`); }
}

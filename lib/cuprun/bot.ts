/** Computer players, for checking the balance. The sensible one tries every attack; the careless one plays the first thing it sees. */
import { KINDS, readMove, type Card } from "./cards";
import { MANAGER } from "./managers";
import { attack, upgrade, seated, bendOf, blocked, buy, buyPack, cardOf, count, kickOff, lookAgain, looks, onward, sell, seatsOf, skipTalk, swap, take, talk, TALK, toShop, whyNot, worth, PACKS, type Run, type TalkId } from "./run";
const SETS: number[][][] = Array.from({ length: 14 }, (_, n) => { const out: number[][] = []; for (let b = 1; b < 1 << n; b++) { const s: number[] = []; for (let i = 0; i < n; i++) if (b & (1 << i)) s.push(i); if (s.length <= 5) out.push(s); } return out; });
const half = () => 0.5, by = (r: Run, ids: number[]) => ids.map((i) => cardOf(r, i));
/** Crosses first, a shot last, the biggest number at the end: a sound order for nearly everyone in the dugout. */
function order(cs: Card[]): number[] { const w = (c: Card) => (c.kind === "shot" ? 100 : c.kind === "cross" ? 0 : 50) + c.num + (c.extra === "gold" ? 20 : 0); return [...cs].sort((a, b) => w(a) - w(b)).map((c) => c.id); }
const VALUE: Record<string, number> = { long: 5, onetwo: 40, double: 80, triangle: 160, team: 260, style: 270, overload: 300, rondo: 650, dream: 1100, telepathy: 2000, century: 3500 };
type Rough = { cs: Card[]; v: number; m: string }[]; const kept = new Map<string, Rough>(), KI = { pass: 0, dribble: 1, cross: 2, shot: 3 };
/** The move by counting only: fast enough for every one of 218 choices. Bent rules go the long way round. */
function plain(cs: Card[]): string {
  let two = 0, three = 0, four = 0, five = 0, lo = 99, hi = 0, bits = 0, dup = false; for (const c of cs) { const b = 1 << c.num; if (bits & b) dup = true; bits |= b; if (c.num < lo) lo = c.num; if (c.num > hi) hi = c.num; }
  if (dup) for (let n = lo; n <= hi; n++) { let k = 0; for (const c of cs) if (c.num === n) k++; if (k === 2) two++; else if (k === 3) three++; else if (k === 4) four++; else if (k === 5) five++; }
  const same = cs.length === 5 && cs.every((c) => KI[c.kind] === KI[cs[0].kind]), row = cs.length === 5 && !dup && hi - lo === 4;
  return five ? (same ? "century" : "telepathy") : row && same ? "dream" : four ? "rondo" : three && two ? "overload" : same ? "style" : row ? "team" : three ? "triangle" : two > 1 ? "double" : two ? "onetwo" : "long";
}
function roughly(r: Run, hand: Card[]): Rough {
  const bend = bendOf(r), bent = bend.four || bend.gap || bend.both, key = `${hand.map((c) => c.kind[0] + c.num + (c.extra ?? "") + c.id).join()}|${JSON.stringify(bend)}|${JSON.stringify(r.levels)}`, had = kept.get(key); if (had) return had;
  const rough: Rough = []; for (const s of SETS[Math.min(13, hand.length)]) { const cs = s.map((i) => hand[i]), m = bent ? readMove(cs, bend).move : plain(cs); let v = VALUE[m] * (r.levels[m as "long"] ?? 1) + cs.length * 0.5; for (const c of cs) v += c.num + (c.extra ? 12 : 0); rough.push({ cs, m, v }); }
  rough.sort((a, b) => b.v - a.v); if (kept.size > 400) kept.clear(); kept.set(key, rough); return rough;
}
export function bestAttack(r: Run, wide = 24): { ids: number[]; score: number } {
  const hand = by(r, r.m.hand), rough = roughly(r, hand), seen = new Map<string, number>(); let best = { ids: [hand[0].id], score: -1 };
  let n = 0; for (const { cs, m: k } of rough) { const had = seen.get(k) ?? 0; if (had >= Math.min(5, 1 + wide / 6)) continue; seen.set(k, had + 1); if (n++ > wide + 16) break; const o = order(cs), tries = r.managers.some((x) => ["overlap", "target", "poacher", "thunder"].includes(x.id)) ? [o, [...o].reverse()] : [o]; for (const ids of tries) { if (blocked(r, ids)) continue; const sc = count(r, ids, half, false).score; if (sc > best.score) best = { ids, score: sc }; } }
  if (best.score < 0) { const ok = rough.map((x) => order(x.cs)).find((ids) => !blocked(r, ids)); best = { ids: ok ?? [hand[0].id], score: 0 }; } return best;
}
/** What to keep when swapping: the pull towards sets, one action, or a row, whichever this side is built for. */
function toss(r: Run, best: { ids: number[]; score: number }): number[] {
  const hand = by(r, r.m.hand), own = new Set(r.managers.map((o) => o.id)), nums = new Map<number, number>(), kinds = new Map<string, number>(); for (const c of hand) { nums.set(c.num, (nums.get(c.num) ?? 0) + 1); kinds.set(c.kind, (kinds.get(c.kind) ?? 0) + 1); }
  const top = KINDS.reduce((a, b) => ((kinds.get(b) ?? 0) > (kinds.get(a) ?? 0) ? b : a)), pairs = Array.from(nums.values()).filter((n) => n > 1).length, three = Math.max(...Array.from(nums.values())), wantStyle = (r.levels.style ?? 1) + (own.has("stylist") ? 2 : 0) + (own.has("fourfour") ? 1 : 0), wantSets = (r.levels.overload ?? 1) + (r.levels.rondo ?? 1) + (r.levels.triangle ?? 1) - 2 + (own.has("professor") ? 2 : 0);
  const n = kinds.get(top) ?? 0, style = n >= 4 && (wantStyle >= wantSets || three < 3) && !(three >= 3 && pairs >= 2); let keep: Set<number>;
  if (style) keep = new Set(hand.filter((c) => c.kind === top).map((c) => c.id)); else { keep = new Set(hand.filter((c) => (nums.get(c.num) ?? 0) > 1).map((c) => c.id)); if (!keep.size) keep = new Set(best.ids.slice(0, 2)); }
  return hand.filter((c) => !keep.has(c.id)).sort((a, b) => a.num - b.num).slice(0, 5).map((c) => c.id);
}
export function playMatch(from: Run): Run {
  let r = kickOff(from);
  while (r.phase === "match") {
    const b = bestAttack(r), left = r.m.target - r.m.score, need = left / r.m.attacks;
    if (r.m.swaps > 0 && b.score < left && b.score < need * 1.25) { const out = toss(r, b); if (out.length) { const s = swap(r, out); if (s) { r = s; continue; } } }
    const done = attack(r, b.ids); if (!done) throw new Error(`stuck ${r.round}.${r.match} ${JSON.stringify(b)} ${blocked(r, b.ids)}`); r = done.run;
  }
  return r;
}
/** The worth of a dugout: the best attack over a few fixed hands. */
function strength(r: Run, hands = 4): number {
  let total = 0; for (let h = 0; h < hands; h++) { const ids = r.deck.map((c) => c.id), pile = ids.map((id) => ({ id, k: Math.sin(id * 12.9898 + (h + 1) * 78.233) * 43758.5453 % 1 })).sort((a, b) => a.k - b.k).map((x) => x.id), t: Run = { ...r, m: { ...r.m, hand: pile.slice(0, 8 + Math.min(1, h % 3)), pile: [], attacks: h % 4 === 3 ? 1 : 3, made: h % 4 === 0 ? 0 : 1, used: [], quiet: -1, swapped: 5, favourite: 8 }, match: 0 }; total += Math.log(Math.max(1, bestAttack(t, 9).score)); } return total / hands;
}
const EXTRA_WORTH: Record<string, number> = { agent: 0.75, tout: 0.45, chairman: 0.3, academy: 0.35, groundsman: 0.2, butcher: 0.25, supersub: 0.15, physio: 0.45, kitman: 0.45, engine: 0.6, scout: 0.25, door: 0.1, owner: 0.2, ghost: 0.15, fourfour: 0.2, target: 0.1, late: 0.15, wonderkid: 0.55, songbook: 0.25, mascot: 0.3, collector: 0.3, mogul: 0.4, binman: 0.15, banker: 0.4, bookie: 0.3, seven: 0.12, analyst: 0.4, lawyer: 0.3, goldman: 0.3, doctor: 0.1, rita: 0.1, shootcoach: 0.1, hatchet: -0.4, referee: 0.3, superfan: 0.1, memory: 0.15, cobbler: 0.1 };
/** A side he is told to build: these people are worth more to him, all others less. */
let plan: ReadonlySet<string> | null = null; export const steer = (ids: readonly string[] | null) => { plan = ids && new Set(ids); };
const taste = (id: string) => (!plan ? 0 : plan.has(id) ? 0.5 : -0.2);
const early = (r: Run) => Math.max(0, 1 - (r.round - 1) / 5);
const lift = (r: Run, id: string) => { const now = strength(r), next = strength({ ...r, managers: [...r.managers, { id, n: MANAGER[id].start ?? 0, paid: 5, key: -1 }] }); return next - now + taste(id) + (EXTRA_WORTH[id] ?? 0) * (0.35 + early(r)); };
function talkBest(r: Run): Run {
  if (r.open?.from !== "talk") return r; const { id, cards } = r.open, t = TALK[id as TalkId], cs = by(r, cards), count2 = (n: number) => r.deck.filter((c) => c.num === n).length, high = [...cs].sort((a, b) => count2(b.num) - count2(a.num) || b.num - a.num), low = [...high].reverse(), kinds = KINDS.map((k) => ({ k, n: r.deck.filter((c) => c.kind === k).length })).sort((a, b) => b.n - a.n)[0].k; let use: number[];
  if (id === "release") use = low.slice(0, 2).map((c) => c.id); else if (id === "copy") use = [low[0].id, high[0].id]; else if (id.startsWith("to")) use = low.filter((c) => `to${c.kind}` !== id).slice(0, id === `to${kinds}` ? 3 : 1).map((c) => c.id); else if (id === "older") use = cs.filter((c) => c.num < 11).slice(0, 2).map((c) => c.id); else use = high.slice(0, t.pick).map((c) => c.id);
  return talk(r, use) ?? skipTalk(r)!;
}
export function shopWell(from: Run): Run {
  let r = from;
  for (let guard = 0; guard < 14; guard++) {
    let bought = false; const save = r.round <= 2 ? 0 : Math.min(15, r.cash > 20 ? 0 : 10);
    const people = r.shop!.goods.map((g, i) => ({ g, i })).filter((x) => x.g?.is === "manager").map((x) => ({ ...x, up: lift(r, x.g!.id) })).sort((a, b) => b.up - a.up);
    for (const { g, i, up } of people) {
      if (up < 0.12) continue; if (whyNot(r, g!) === "seats") { const worst = r.managers.map((o) => { const less = { ...r, managers: r.managers.filter((x) => x.key !== o.key) }; return { o, loss: strength(r) - strength(less) + taste(o.id) + (EXTRA_WORTH[o.id] ?? 0) * (0.35 + early(r)) }; }).sort((a, b) => a.loss - b.loss)[0]; if (up > worst.loss + 0.15 && r.cash + worth(worst.o) >= g!.price) r = sell(r, worst.o.key)!; else continue; }
      const n = buy(r, i); if (n) { r = n; bought = true; break; }
    }
    if (bought) continue;
    if (r.offer?.id && r.managers.length >= 3 && r.cash >= r.offer.price) { r = upgrade(r)!; continue; }
    for (let i = 0; i < r.shop!.goods.length; i++) { const g = r.shop!.goods[i]; if (!g || g.is === "manager" || r.cash - g.price < save) continue; const fav = Object.entries(r.played).sort((a, b) => b[1]! - a[1]!)[0]?.[0]; if (g.is === "training" && g.id !== fav && !["style", "overload", "team", "triangle", "double"].includes(g.id)) continue; const n = buy(r, i); if (n) { r = talkBest(n); bought = true; break; } }
    if (bought) continue;
    for (let i = 0; i < r.shop!.packs.length; i++) { const p = r.shop!.packs[i]; if (!p || r.cash - p.price < save || (p.id === "dugout" && seated(r) >= seatsOf(r))) continue; r = buyPack(r, i)!; if (r.open?.from !== "pack") continue; const o = r.open.options; let k = 0; if (p.id === "dugout") k = o.map((x, j) => ({ j, v: x.is === "manager" ? lift(r, x.id) : 0 })).sort((a, b) => b.v - a.v)[0].j; else if (p.id === "players") k = o.map((x, j) => ({ j, v: x.is === "card" ? x.card.num + (x.card.extra ? 12 : 0) : 0 })).sort((a, b) => b.v - a.v)[0].j; else if (p.id === "training") k = o.map((x, j) => ({ j, v: x.is === "training" ? r.played[x.id] ?? 0 : 0 })).sort((a, b) => b.v - a.v)[0].j; r = talkBest(take(r, k)!); bought = true; break; }
    if (bought) continue;
    if (r.cash - looks(r) >= Math.max(save, r.managers.length < 3 ? 4 : 12) && r.shop!.rolls < 5) { r = lookAgain(r)!; continue; } break;
  }
  // Multiplying people belong at the end of the row.
  const late = (id: string) => (["poacher", "professor", "driver", "stylist", "lone", "purist", "showman", "starter", "late", "loner", "door", "wonderkid", "collector", "cobbler", "mogul", "binman", "skipper"].includes(id) ? 2 : id === "hatchet" ? 3 : id === "copycat" ? 1 : 0); r = { ...r, managers: [...r.managers].sort((a, b) => late(a.id) - late(b.id)) }; return r;
}
export function playSensible(start: Run): Run { let r = start; for (;;) { r = playMatch(r); if (r.phase === "lost" || r.phase === "champion") return r; r = onward(shopWell(toShop(r))); } }
/** Plays the best plain pair or set it notices, swaps badly, and buys whatever is first. */
export function playCareless(start: Run, chance: () => number): Run {
  let r = start;
  for (;;) {
    r = kickOff(r);
    while (r.phase === "match") {
      const hand = by(r, r.m.hand); if (r.m.swaps && chance() < 0.35) { const s = swap(r, hand.slice(0, 1 + Math.floor(chance() * 4)).map((c) => c.id)); if (s) { r = s; continue; } }
      let ids: number[] = []; if (chance() < 0.55) ids = bestAttack(r, 6).ids; else { const g = hand.filter((c) => hand.filter((d) => d.num === c.num).length > 1); ids = (g.length ? g.filter((c) => c.num === g[0].num) : hand.slice(0, 5)).map((c) => c.id).slice(0, 5); } const a = attack(r, ids) ?? attack(r, bestAttack(r).ids); if (!a) throw new Error("careless stuck"); r = a.run;
    }
    if (r.phase !== "won") return r; r = toShop(r); for (let i = 0; i < 3; i++) if (chance() < 0.7) { const n = buy(r, i); if (n) r = n.open ? skipTalk(n)! : n; } r = onward(r);
  }
}
export { PACKS };

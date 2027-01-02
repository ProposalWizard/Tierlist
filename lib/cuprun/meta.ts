/** What is kept between runs, and the saved run itself. */
import { DECKS, LEVELS, ROUNDS, RULE } from "./cup";
import { MANAGERS, type Stat } from "./managers";
import { mend, RUN_VERSION, type Run } from "./run";
export const SAVE_KEY = "kib-cuprun", SAVE_VERSION = 1;
export interface Meta { v: number; runs: number; cups: number; best: number; round: number; stats: Record<Stat, number>; known: string[]; muted: boolean; deck: string; daily: { day: string; round: number; match: number; best: number; won: boolean } | null; /** the hardest cup won with each deck */ won: Record<string, number>; /** the cup chosen for each deck */ level: Record<string, number>; /** the furthest round after the Final */ far: number }
export const fresh = (): Meta => ({ v: SAVE_VERSION, runs: 0, cups: 0, best: 0, round: 0, stats: { ties: 0, long: 0, team: 0, style: 0, sold: 0, goals: 0, swaps: 0, round: 0, rondo: 0 }, known: [], muted: false, deck: "first", daily: null, won: {}, level: {}, far: 0 });
interface Lock { stat: Stat; need: number; say: string }
export const open = (m: Meta, l?: Lock) => !l || m.stats[l.stat] >= l.need;
export const along = (m: Meta, l: Lock) => Math.min(1, m.stats[l.stat] / l.need);
const locks = () => [...MANAGERS.filter((x) => x.lock).map((x) => ({ id: x.id, lock: x.lock! })), ...DECKS.filter((x) => x.lock).map((x) => ({ id: `deck:${x.id}`, lock: x.lock! as Lock }))];
/** How many of the six cups are open for a deck, and the one chosen. */
export const levelsOpen = (m: Meta, deck: string) => Math.min(LEVELS.length, (m.won[deck] ?? 0) + 1);
export const levelFor = (m: Meta, deck: string) => Math.min(levelsOpen(m, deck), Math.max(1, m.level[deck] ?? levelsOpen(m, deck)));
/** Counts what changed between two states of a run, and says what that has opened. */
export function note(m: Meta, a: Run | null, b: Run | null): { meta: Meta; got: string[] } {
  if (!b || a === b) return { meta: m, got: [] }; const was = a && a.seed === b.seed ? a : null, d = (f: (r: Run) => number) => Math.max(0, f(b) - (was ? f(was) : 0)), s = { ...m.stats };
  s.ties += d((r) => r.ties); s.goals += d((r) => r.goals); s.sold += d((r) => r.sold); s.swaps += d((r) => r.swaps); for (const k of ["long", "team", "style", "rondo"] as const) s[k] += d((r) => r.played[k] ?? 0); s.round = Math.max(s.round, Math.min(ROUNDS, b.round));
  const ended = (b.phase === "lost" || b.phase === "champion") && was?.phase !== b.phase, meta: Meta = { ...m, stats: s, best: Math.max(m.best, b.best.score), round: Math.max(m.round, Math.min(ROUNDS, b.round)), cups: m.cups + (ended && b.phase === "champion" ? 1 : 0) };
  if (ended && b.phase === "champion" && !b.daily) meta.won = { ...m.won, [b.deckId]: Math.max(m.won[b.deckId] ?? 0, b.level) }; if (b.on) meta.far = Math.max(m.far, b.round);
  if (ended && b.daily && !b.on) { const day = b.seed.slice(4); if (m.daily?.day !== day) meta.daily = { day, round: b.round, match: b.match, best: b.best.score, won: b.phase === "champion" }; }
  return { meta, got: locks().filter((x) => !open(m, x.lock) && open(meta, x.lock)).map((x) => x.id) };
}
/** A run is only trusted when it hangs together. */
function sound(r: unknown): r is Run { const x = r as Run; return !!x && x.v === RUN_VERSION && typeof x.seed === "string" && Number.isInteger(x.round) && x.round >= 1 && (x.round <= ROUNDS || (!!x.on && x.round < 500)) && [0, 1, 2].includes(x.match) && Array.isArray(x.deck) && x.deck.length > 0 && Array.isArray(x.managers) && x.managers.every((o) => MANAGERS.some((m) => m.id === o.id)) && DECKS.some((d) => d.id === x.deckId) && !!x.m && Array.isArray(x.m.hand) && x.m.hand.every((i) => x.deck.some((c) => c.id === i)) && Array.isArray(x.rules) && x.rules.length >= Math.max(ROUNDS, x.round) && x.rules.every((k) => k in RULE) && Number.isFinite(x.cash) && ["road", "match", "won", "shop", "lost", "champion"].includes(x.phase) && (x.phase !== "shop" || !!x.shop) && (x.phase !== "won" || !!x.pay); }
export function load(s: Storage | null): { meta: Meta; run: Run | null } {
  try { const raw = JSON.parse(s?.getItem(SAVE_KEY) ?? "null"); if (!raw || raw.meta?.v !== SAVE_VERSION || typeof raw.meta.stats !== "object") return { meta: fresh(), run: null }; const f = fresh(), meta: Meta = { ...f, ...raw.meta, stats: { ...f.stats, ...raw.meta.stats } }; if (!Array.isArray(meta.known) || Object.values(meta.stats).some((n) => !Number.isFinite(n))) return { meta: f, run: null }; for (const k of ["won", "level"] as const) if (!meta[k] || typeof meta[k] !== "object" || Object.values(meta[k]).some((n) => !Number.isFinite(n))) meta[k] = {}; if (!Number.isFinite(meta.far)) meta.far = 0; if (!DECKS.some((d) => d.id === meta.deck)) meta.deck = "first"; return { meta, run: sound(raw.run) ? mend(raw.run) : null }; } catch { return { meta: fresh(), run: null }; }
}
export function store(s: Storage | null, d: { meta: Meta; run: Run | null }) { try { s?.setItem(SAVE_KEY, JSON.stringify(d)); } catch { /* full or shut: play on */ } }

/**
 * UNSAVEABLE: the rules.
 *
 * A 3 x 3 grid drawn as a goal. Three conditions along the crossbar, three
 * down the post. Name a footballer who fits both and you hit that square.
 * The rarer the name, the better the goal.
 *
 * How rare: every player who fits a square gets a weight, how well known he
 * is times how strongly people link him with the two conditions (30 games for
 * a club count for more than one). Sort by weight, and the first names, the
 * ones most people would say, are Tap-ins; the far end of the list is Worldies.
 * It is our estimate, so the game shows the kind of goal and never a percentage.
 */
import { condition, meets, type Player } from "./data";

export type TierId = "tapin" | "header" | "volley" | "screamer" | "worldie";
export interface Tier { id: TierId; name: string; pts: number; upTo: number; emoji: string; colour: string; say: string }
export const TIERS: Tier[] = [
  { id: "tapin", name: "Tap-in", pts: 10, upTo: 0.35, emoji: "⬜", colour: "#cdd8e6", say: "An obvious one" },
  { id: "header", name: "Header", pts: 25, upTo: 0.6, emoji: "🟩", colour: "#46e39a", say: "Good shout" },
  { id: "volley", name: "Volley", pts: 50, upTo: 0.8, emoji: "🟦", colour: "#5bb6ff", say: "Rare" },
  { id: "screamer", name: "Screamer", pts: 75, upTo: 0.95, emoji: "🟪", colour: "#c58bff", say: "Very rare" },
  { id: "worldie", name: "Worldie", pts: 100, upTo: 1.01, emoji: "🟨", colour: "#ffd84d", say: "One of the rarest" },
];
export const tier = (id: TierId): Tier => TIERS.find((t) => t.id === id)!;

export interface Answer { p: Player; w: number; tier: Tier; rank: number }

const LINK: Record<string, number[]> = {
  club: [0.35, 0.55, 0.8, 1],
  nation: [0.4, 0.6, 0.85, 1],
};

/** Everyone who fits both, most obvious first. */
export function answersFor(players: Player[], a: string, b: string): Answer[] {
  const ca = condition(a), cb = condition(b);
  const la = LINK[ca.kind] ?? LINK.club, lb = LINK[cb.kind] ?? LINK.club;
  const out: Answer[] = [];
  for (const p of players) {
    const x = meets(p, ca.n);
    if (x < 0) continue;
    const y = meets(p, cb.n);
    if (y < 0) continue;
    const w = Math.pow(p.fame + 1, 0.7) * la[x] * lb[y];
    out.push({ p, w, tier: TIERS[0], rank: 0 });
  }
  return ranked(out);
}
/** The same, when the board itself says who counts: how well known he is, and nothing else. */
export const answersOf = (men: Player[]) => ranked(men.map((p) => ({ p, w: Math.pow(p.fame + 1, 0.7), tier: TIERS[0], rank: 0 })));

function ranked(out: Answer[]): Answer[] {
  const total = out.reduce((n, a) => n + a.w, 0);
  out.sort((m, n) => n.w - m.w || (m.p.name < n.p.name ? -1 : 1));
  let before = 0;
  out.forEach((r, i) => {
    r.rank = i + 1;
    r.tier = TIERS.find((t) => before / total < t.upTo)!;
    before += r.w;
  });
  return out;
}

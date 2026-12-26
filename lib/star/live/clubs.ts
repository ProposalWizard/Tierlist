/**
 * PRO CAREER: who you play for (26 Dec 2026). A season is five league matches.
 * Your club asks one thing of you; do it and a bigger club makes an offer. Stay
 * instead and your team-mates get to know you and play better. Miss it and
 * nothing is taken away. Every offer follows from what you did: none is random.
 */
import type { Skills } from "./base";

export type Kind = "finish" | "create" | "guard";
export const KINDS: Record<Kind, { line: string; lean: Partial<Skills> }> = {
  finish: { line: "Team-mates who finish what you make.", lean: { shoot: 6, power: 3 } },
  create: { line: "Team-mates who find you with the ball.", lean: { pass: 6, tech: 4 } },
  guard: { line: "Hard to score against.", lean: { def: 5, keep: 5, phys: 3 } },
};
export interface Club { id: string; name: string; tier: number; kind: Kind; shirt: string; trim: string; shorts: string; socks: string }
const c = (tier: number, kind: Kind, id: string, name: string, shirt: string, trim: string, shorts: string): Club => ({ id: `c-${id}`, name, tier, kind, shirt, trim, shorts, socks: shirt });
/** Three made-up clubs at each of the league's seven levels. */
export const CLUBS: Club[] = [
  c(0, "finish", "dock", "Dock Lane", "#2f6db5", "#ffffff", "#1b2b45"), c(0, "create", "park", "Parkside", "#3f9b4b", "#ffffff", "#ffffff"), c(0, "guard", "quarry", "Old Quarry", "#8a5a2b", "#f3e3c3", "#1b1b1f"),
  c(1, "finish", "red", "Redbrook", "#b8252f", "#ffffff", "#ffffff"), c(1, "create", "hath", "Hatherley", "#f2c230", "#1d3b78", "#1d3b78"), c(1, "guard", "bran", "St Brannock", "#123c69", "#ffffff", "#ffffff"),
  c(2, "finish", "wex", "Wexcombe", "#e56a1f", "#1b1b1f", "#1b1b1f"), c(2, "create", "cold", "Coldwater City", "#58b7dc", "#10314a", "#ffffff"), c(2, "guard", "fern", "Fernhill Athletic", "#14573a", "#e9d27a", "#14573a"),
  c(3, "finish", "king", "Kingsmere", "#5a2a91", "#f2d16b", "#ffffff"), c(3, "create", "port", "Port Adair", "#0f8b8d", "#ffffff", "#0b3a3b"), c(3, "guard", "thorn", "Thornley United", "#7a1230", "#a9d6ee", "#ffffff"),
  c(4, "finish", "mira", "Atletico Miravel", "#d62839", "#ffffff", "#1f3c88"), c(4, "create", "sol", "Racing Soleil", "#ffb11a", "#7a1c1c", "#7a1c1c"), c(4, "guard", "nord", "Nordhaven", "#dfe7ee", "#17324d", "#17324d"),
  c(5, "finish", "corv", "Corvano", "#16181d", "#2d7ff0", "#16181d"), c(5, "create", "mont", "Real Montara", "#f6f3ea", "#7b3fb3", "#f6f3ea"), c(5, "guard", "stahl", "Union Stahlberg", "#c21f2b", "#ffffff", "#c21f2b"),
  c(6, "finish", "aur", "Imperial Aurora", "#0b1f4b", "#e3b02c", "#0b1f4b"), c(6, "create", "olym", "Olympia Prime", "#9b1c31", "#f4d58d", "#f6f3ea"), c(6, "guard", "gal", "Galacta", "#e9ecf2", "#c8a02a", "#e9ecf2"),
];
export const clubOf = (id?: string) => CLUBS.find((q) => q.id === id);

export const SEASON = 5, KEPT_XP = 150, MOST_STAY = 3;
export type AskId = "goals" | "keyPasses" | "wins" | "beaten" | "tackles";
export interface Ask { id: AskId; n: number; text: string }
const ASKS: Record<Kind, Ask[]> = {
  finish: [{ id: "goals", n: 7, text: "score 7 goals" }, { id: "wins", n: 3, text: "win 3 matches" }],
  create: [{ id: "keyPasses", n: 4, text: "set up 4 shots" }, { id: "beaten", n: 18, text: "beat 18 men" }],
  guard: [{ id: "wins", n: 3, text: "win 3 matches" }, { id: "tackles", n: 15, text: "win the ball back 15 times" }],
};
/** You at your club: which one, matches into this season, how the thing they asked is going, seasons stayed. */
export interface Deal { id: string; games: number; got: number; stay: number }
export const askOf = (d: Pick<Deal, "id" | "stay">): Ask => { const a = ASKS[clubOf(d.id)?.kind ?? "finish"]; return a[d.stay % a.length]; };
export const kept = (d: Deal) => d.got >= askOf(d).n;

/** What's on the table: your first club, or the end of a season. Null while a season is on. */
export function offers(d: Deal | null, best: number): { clubs: Club[]; stay: boolean; kept: boolean; up: boolean } | null {
  const mine = clubOf(d?.id); if (!d || !mine) return { clubs: CLUBS.filter((q) => q.tier === 0), stay: false, kept: false, up: false };
  if (d.games < SEASON) return null;
  const k = kept(d), tier = k ? Math.max(mine.tier, Math.min(6, mine.tier + 1, best + 1)) : mine.tier, up = tier > mine.tier;
  return { clubs: CLUBS.filter((q) => q.tier === tier && q.id !== mine.id).slice(0, up ? 3 : 2), stay: true, kept: k, up };
}
export const sign = (d: Deal | null, id: string): Deal => ({ id, games: 0, got: 0, stay: d?.id === id ? d.stay + 1 : 0 });
/** One more league match for your club. */
export function played(d: Deal, m: { goals: number; keyPasses: number; beaten: number; tackles: number }, won: boolean): Deal {
  if (d.games >= SEASON) return d; const a = askOf(d); return { ...d, games: d.games + 1, got: d.got + (a.id === "wins" ? (won ? 1 : 0) : m[a.id]) };
}
/** What your club's men add to your side. */
export function mates(d: Deal | null): Partial<Skills> | undefined {
  const q = clubOf(d?.id); if (!d || !q) return undefined; const all = q.tier * 0.8 - 2.5 + Math.min(MOST_STAY, d.stay) * 1.2, o: Partial<Skills> = {};
  for (const k of ["pace", "power", "tech", "pass", "shoot", "drib", "def", "phys", "head", "keep"] as const) o[k] = all + (KINDS[q.kind].lean[k] ?? 0); return o;
}

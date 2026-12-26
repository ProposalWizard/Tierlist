/** LIVE MATCH: two made-up sides (no real names), and the three kinds of player you can be. */
import { clamp, ROLES, type Role, type Skills, type Way } from "./base";
import type { MatchIn, PlayerIn, TeamIn } from "./sim";

const NAMES = ["Okafor", "Bennett", "Silva", "Marsh", "Lindqvist", "Adeyemi", "Costa", "Hughes", "Novak", "Reid", "Mbaye", "Fraser", "Duarte", "Kane-Smith", "Iversen", "Osei", "Walsh", "Romero", "Petrov", "Ellis", "Diallo", "Murray", "Santos", "Berg", "Quinn", "Traore", "Hale", "Vidal", "Cole-Ray", "Stone"];
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Added to a man's overall for the job he does. */
const LEAN: Record<Role, Partial<Skills>> = {
  GK: { keep: 0, shoot: -45, drib: -35, pace: -20, def: -25 }, LB: { pace: 7, def: 3, shoot: -18, pass: 0 }, RB: { pace: 7, def: 3, shoot: -18 },
  LCB: { def: 8, head: 9, phys: 9, pace: -7, drib: -16, shoot: -25, pass: -4 }, RCB: { def: 7, head: 8, phys: 9, pace: -5, drib: -16, shoot: -25, pass: -4 },
  DM: { def: 5, pass: 3, phys: 5, shoot: -8 }, LCM: { pass: 6, tech: 4, def: -4 }, RCM: { pass: 4, tech: 3, def: 0, phys: 2 },
  LW: { pace: 9, drib: 8, tech: 4, def: -26, head: -10 }, RW: { pace: 9, drib: 8, tech: 3, def: -26, head: -10 }, ST: { shoot: 8, head: 5, power: 6, def: -28, phys: 3 },
};
const KEYS: (keyof Skills)[] = ["pace", "power", "tech", "pass", "shoot", "drib", "def", "phys", "head", "keep"];

export function makeTeam(seed: number, overall: number): TeamIn {
  const r = rng(seed), names = [...NAMES].map((n) => [r(), n] as const).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
  const nums: Record<Role, number> = { GK: 1, RB: 2, LB: 3, DM: 4, RCB: 5, LCB: 6, RW: 7, RCM: 8, ST: 9, LCM: 10, LW: 11 };
  return { players: ROLES.map((role, i): PlayerIn => {
    const o = overall + (r() - 0.5) * 8, sk = {} as Skills;
    for (const k of KEYS) sk[k] = clamp(Math.round(o + (LEAN[role][k] ?? 0) + (r() - 0.5) * 8), 20, 97);
    sk.keep = role === "GK" ? Math.round(o + 2) : 10;
    const cb = role === "LCB" || role === "RCB", big = cb ? 0.06 : role === "GK" ? 0.07 : role === "LW" || role === "RW" ? -0.05 : 0;
    return { name: names[i], num: nums[role], sk, tall: 1.81 + big + (r() - 0.5) * 0.09, build: (cb ? 1.13 : role === "ST" ? 1.05 : role === "LW" || role === "RW" ? 0.94 : 1) + (r() - 0.5) * 0.06 };
  }) };
}

/** PLAYER STYLES: a strong striker, a quick winger, a clever playmaker. Each plays differently, none is simply better. */
export type StyleId = "striker" | "winger" | "playmaker";
export const STYLES: Record<StyleId, { label: string; line: string; role: Role; sk: Skills; tall: number; build: number }> = {
  striker: { label: "Strong striker", line: "Holds defenders off, wins headers, hits it hard.", role: "ST", tall: 1.89, build: 1.1, sk: { pace: 74, power: 88, tech: 74, pass: 68, shoot: 85, drib: 72, def: 35, phys: 88, head: 86, keep: 10 } },
  winger: { label: "Quick winger", line: "Beats a man for pace and cuts inside.", role: "LW", tall: 1.76, build: 0.93, sk: { pace: 93, power: 72, tech: 82, pass: 74, shoot: 78, drib: 89, def: 38, phys: 58, head: 52, keep: 10 } },
  playmaker: { label: "Clever playmaker", line: "Sees passes others miss and shoots from range.", role: "LCM", tall: 1.8, build: 1, sk: { pace: 74, power: 78, tech: 91, pass: 92, shoot: 80, drib: 82, def: 55, phys: 66, head: 60, keep: 10 } },
};

/** THE ROAD: eight made-up clubs, each harder than the last and each with its own way of playing. */
export interface Rival { id: string; name: string; short: string; level: number; line: string; kit: { shirt: string; trim: string; shorts: string; socks: string }; lean: Partial<Skills>; tod: "golden" | "day" | "night"; rain: number; way: Way }
export const ROAD: Rival[] = [
  { id: "harbour", name: "Harbour Rovers", short: "HAR", level: 0.8, way: { room: 1.25, press: -0.2 }, line: "Friendly lot. Plenty of space.", kit: { shirt: "#e8792b", trim: "#1b1b1f", shorts: "#1b1b1f", socks: "#e8792b" }, lean: { pass: 7, shoot: 9 }, tod: "day", rain: 0 },
  { id: "millbrook", name: "Millbrook Town", short: "MIL", level: 0.99, way: { line: 3, room: 1 }, line: "They stand high up and they're slow. Run behind them.", kit: { shirt: "#7b1e3b", trim: "#f2d16b", shorts: "#f2d16b", socks: "#7b1e3b" }, lean: { pace: -3, shoot: 5 }, tod: "golden", rain: 0 },
  { id: "kestrel", name: "Kestrel Park", short: "KES", level: 1.06, way: { line: 2, press: 0.8 }, line: "They press in packs. Move it early.", kit: { shirt: "#f4d03f", trim: "#1c5d3a", shorts: "#1c5d3a", socks: "#f4d03f" }, lean: { phys: 5, pace: 3 }, tod: "day", rain: 0 },
  { id: "northgate", name: "Northgate", short: "NOR", level: 1.17, way: { line: -4, room: 1 }, line: "Big, strong and packed in deep. Shoot from range.", kit: { shirt: "#f3f5f8", trim: "#1b1b1f", shorts: "#1b1b1f", socks: "#f3f5f8" }, lean: { phys: 9, head: 9, pace: -2, shoot: 6 }, tod: "night", rain: 0.7 },
  { id: "valmora", name: "Real Valmora", short: "VAL", level: 1.32, way: { keep: 1 }, line: "They keep the ball. Win it when you can.", kit: { shirt: "#7fd1e8", trim: "#ffffff", shorts: "#ffffff", socks: "#7fd1e8" }, lean: { pass: 8, tech: 7 }, tod: "golden", rain: 0 },
  { id: "ironside", name: "Ironside", short: "IRO", level: 1.44, way: { shadow: true, press: 0.3 }, line: "Hard tacklers, and one of them follows you everywhere.", kit: { shirt: "#3b3f46", trim: "#ff5a2b", shorts: "#3b3f46", socks: "#ff5a2b" }, lean: { def: 8, phys: 6 }, tod: "night", rain: 0 },
  { id: "sporting", name: "Sporting Aurelia", short: "AUR", level: 1.6, way: { line: 3 }, line: "Quick all over the pitch.", kit: { shirt: "#1e8f56", trim: "#ffffff", shorts: "#ffffff", socks: "#1e8f56" }, lean: { pace: 7, drib: 6 }, tod: "golden", rain: 0 },
  { id: "crown", name: "The Crown", short: "CRO", level: 1.8, way: { shadow: true, press: -0.2, line: 9, room: 1.45 }, line: "The champions. They pour forward and leave space behind.", kit: { shirt: "#c62828", trim: "#f4c542", shorts: "#ffffff", socks: "#c62828" }, lean: {}, tod: "night", rain: 0 },
];

/** Two people, two sides just as good as each other: the same eleven ability for ability, with other names. Nothing you have earned counts. */
export interface Who { name: string; style: StyleId }
export function duelFor(o: { seed: number; a: Who; b: Who; minutes: number }): MatchIn {
  const base = makeTeam(o.seed * 7 + 1, 77), names = makeTeam(o.seed * 13 + 5, 77), side = (w: Who, t: TeamIn): TeamIn => { const st = STYLES[w.style], i = ROLES.indexOf(st.role); return { players: base.players.map((p, j) => (j === i ? { name: w.name, num: p.num, sk: { ...st.sk }, tall: st.tall, build: st.build } : { ...p, sk: { ...p.sk }, name: t.players[j].name })) }; };
  return { seed: o.seed, teams: [side(o.a, base), side(o.b, names)], you: STYLES[o.a.style].role, pal: STYLES[o.b.style].role, help: 0.5, level: 1, wear: 0.3, knock: true, playSeconds: o.minutes * 84 };
}

export function matchFor(o: { seed: number; style: StyleId; name: string; level?: number; rain?: number; wear?: number; playSeconds?: number; rival?: Rival; help?: number; sk?: Skills; perks?: string[]; nemesis?: string; mates?: Partial<Skills>; knock?: boolean; bench?: [number, number] }): MatchIn {
  const edge = o.rival ? clamp((o.rival.level - 0.8) / 1, 0, 1) : undefined; // your own side grows with you up the road
  const st = STYLES[o.style], a = makeTeam(o.seed * 7 + 1, 74 + (edge ?? 0) * 5.5), b = makeTeam(o.seed * 13 + 5, 74 + ((o.level ?? 1) - 1) * 28);
  const i = ROLES.indexOf(st.role); a.players[i] = { name: o.name, num: st.role === "ST" ? 9 : st.role === "LW" ? 11 : 10, sk: { ...(o.sk ?? st.sk) }, tall: st.tall, build: st.build };
  if (o.perks?.includes("captain")) a.players.forEach((p, j) => { if (j !== i) for (const k of KEYS) if (p.sk[k] > 20) p.sk[k] = clamp(p.sk[k] + 4, 20, 97); });
  if (o.mates) a.players.forEach((p, j) => { if (j !== i) for (const k of KEYS) if (p.sk[k] > 20) p.sk[k] = clamp(p.sk[k] + (o.mates![k] ?? 0), 20, 97); });
  if (o.rival) for (const p of b.players) for (const k of Object.keys(o.rival.lean) as (keyof Skills)[]) if (p.sk[k] > 20) p.sk[k] = clamp(p.sk[k] + (o.rival.lean[k] ?? 0), 20, 97);
  if (edge !== undefined) b.players[0].sk.keep = clamp(b.players[0].sk.keep + 18 - edge * 8, 20, 97); // match keepers earn their money, the first clubs' most of all
  return { seed: o.seed, teams: [a, b], help: o.help, you: st.role, rain: o.rain, wear: o.wear, level: o.level, way: o.rival?.way, edge, perks: o.perks, nemesis: o.nemesis, playSeconds: o.playSeconds, knock: o.knock, bench: o.bench };
}

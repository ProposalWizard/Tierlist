/** What you keep between matches. Pure: the page decides where it is stored. */
import { BETTER, GROUNDS, SQUAD, type Feat, type GroundId, type PassiveId } from "./data";
export interface Save { v: 1; cash: number; better: Partial<Record<PassiveId, number>>; feats: Record<Feat, number>; who: string; played: number; best: number; won: number; quiet?: boolean; /** footballers already shown as new */ met: string[]; /** where he plays next */ ground?: GroundId; /** what the first match has already taught */ learnt?: string[]; /** your name online */ name?: string; /** most men knocked over in one match */ most?: number }
export const fresh = (): Save => ({ v: 1, cash: 0, better: {}, feats: { goals: 0, downs: 0, bosses: 0, minutes: 0, tunnels: 0, pens: 0, caught: 0, quick: 0, finals: 0 }, who: "sonny", played: 0, best: 0, won: 0, met: ["sonny"] });
export const read = (s: string | null): Save => { try { const q = s ? JSON.parse(s) : null; if (!q || q.v !== 1) return fresh(); const f = fresh(); return { ...f, ...q, better: { ...q.better }, feats: { ...f.feats, ...q.feats }, met: Array.isArray(q.met) ? q.met : f.met }; } catch { return fresh(); } };
/** 0 to 1: how near a footballer is to joining */
export const nearness = (s: Save, id: string) => { const w = SQUAD.find((f) => f.id === id)?.wants; return w ? Math.min(1, s.feats[w.feat] / w.n) : 1; };
/** once he has joined he stays, even if what it takes has changed since */
export const has = (s: Save, id: string) => nearness(s, id) >= 1 || s.met.includes(id);
export const costOf = (s: Save, id: PassiveId): number | null => BETTER.find((b) => b.id === id)?.cost[s.better[id] ?? 0] ?? null;
export const buy = (s: Save, id: PassiveId): Save => { const c = costOf(s, id); return c === null || c > s.cash ? s : { ...s, cash: s.cash - c, better: { ...s.better, [id]: (s.better[id] ?? 0) + 1 } }; };
export interface Took { t: number; won: boolean; downs: number; goals: number; bosses: number; coins: number; ground?: GroundId; /** how many places he saw, and what he did there */ places?: number; tunnels?: number; pens?: number; caught?: number; third?: number }
/** getting to the third place in this many seconds is quick */
export const QUICK = 250;
export const payOf = (g?: GroundId) => GROUNDS.find((q) => q.id === g)?.pay ?? 1;
/** 0 to 1: how near a ground is to opening */
export const groundNear = (s: Save, id: string) => { const w = GROUNDS.find((g) => g.id === id)?.wants; return w ? Math.min(1, s[w.feat] / w.n) : 1; };
export const groundOpen = (s: Save, id: string) => groundNear(s, id) >= 1;
export const wages = (r: Took) => ({ downs: Math.round(r.downs * 0.045), goals: r.goals * 20, bosses: r.bosses * 35, places: ((r.places ?? 1) - 1) * 30, coins: Math.round(r.coins * 0.3), win: r.won ? 200 : 0 });
/** what the harder grounds add on top */
export const extra = (r: Took) => Math.round(Object.values(wages(r)).reduce((a, b) => a + b, 0) * (payOf(r.ground) - 1));
export const total = (r: Took) => Object.values(wages(r)).reduce((a, b) => a + b, 0) + extra(r);
export const bank = (s: Save, r: Took): Save => ({ ...s, cash: s.cash + total(r), played: s.played + 1, best: Math.max(s.best, r.t), most: Math.max(s.most ?? 0, r.downs), won: s.won + (r.won ? 1 : 0), feats: { goals: s.feats.goals + r.goals, downs: s.feats.downs + r.downs, bosses: s.feats.bosses + r.bosses, minutes: s.feats.minutes + Math.round(r.t), tunnels: s.feats.tunnels + (r.tunnels ?? 0), pens: s.feats.pens + (r.pens ?? 0), caught: s.feats.caught + (r.caught ?? 0), quick: Math.max(s.feats.quick, r.third ? Math.min(1, QUICK / r.third) : 0), finals: s.feats.finals + (r.won ? 1 : 0) } });
/** what a footballer walks on with: his own gifts and everything you have paid for */
export const gifts = (s: Save, id = s.who): Record<PassiveId, number> => { const f = SQUAD.find((q) => q.id === id) ?? SQUAD[0], g: Record<PassiveId, number> = { power: 0, pace: 0, stamina: 0, touch: 0, bag: 0, quick: 0, luck: 0, reach: 0 }; for (const k in f.good) g[k as PassiveId] += f.good[k as PassiveId]!; for (const b of BETTER) g[b.id] += b.each * (s.better[b.id] ?? 0); return g; };

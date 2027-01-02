/**
 * YOUR CLUB: what stands where, what it makes, who is building, who is signed. Pure: every function takes the club and the time and gives a new club.
 * Time is real time in milliseconds, so everything carries on while you are away.
 */
import { at, CALLS, CALL_IDS, LADS, LAD_IDS, MAP, MAX, ROOM, ROOM_EACH, THINGS, type Call, type Kind, type Lad } from "./data";
import type { Base } from "./raid";
export const VERSION = 1;
export interface Own { id: number; kind: Kind; level: number; x: number; y: number; /** last emptied */ from: number; /** the job on it ends then; 0 = none */ done: number }
export interface Club { v: number; name: string; cash: number; talent: number; cups: number; things: Own[]; next: number; army: Record<Lad, number>; /** being signed, one after another */ queue: { lad: Lad; done: number }[]; best: number[]; raids: number; learnt: string[]; seen: number; /** goals, saves and stops in practice, by school */ form: Record<School, number>; /** who came to you: how many, how many you saw off, and the next: after so many raids of yours, or at this time */ met: number; held: number; next_: { raids: number; at: number }; /** you have lifted the cup */ champion: boolean }
export type School = "range" | "keeper" | "tackle";
export const SCHOOLS: School[] = ["range", "keeper", "tackle"], GOES = 3;
const more = () => ({ form: { range: 0, keeper: 0, tackle: 0 }, met: 0, held: 0, next_: { raids: 2, at: 0 }, champion: false });
const none = (): Record<Lad, number> => Object.fromEntries(LAD_IDS.map((l) => [l, 0])) as Record<Lad, number>;
export function fresh(now: number, name = "Riverside"): Club { return { v: VERSION, name, cash: 350, talent: 300, cups: 0, things: [{ id: 1, kind: "stadium", level: 1, x: 16, y: 16, from: now, done: 0 }, { id: 2, kind: "turnstile", level: 1, x: 26, y: 20, from: now - 240e3, done: 0 }, { id: 3, kind: "scout", level: 1, x: 26, y: 15, from: now - 240e3, done: 0 }, { id: 4, kind: "training", level: 1, x: 11, y: 11, from: now, done: 0 }], next: 5, army: { ...none(), leaguer: 12, half: 1, header: 1 }, queue: [], best: [], raids: 0, learnt: [], seen: now, ...more() }; }
export const stadium = (c: Club) => c.things.find((t) => t.kind === "stadium")!;
export const level = (c: Club) => stadium(c).level;
export const count = (c: Club, k: Kind) => c.things.filter((t) => t.kind === k).length;
export const most = (c: Club, k: Kind) => at(THINGS[k].most, level(c));
/** the first stadium level that lets you have one more of these */
export const opens = (c: Club, k: Kind) => THINGS[k].most.findIndex((m) => m > count(c, k)) + 1;
export const size = (k: Kind) => THINGS[k].size;
export function fits(c: Club, k: Kind, x: number, y: number, but = 0) { const s = size(k); if (x < 0 || y < 0 || x + s > MAP || y + s > MAP) return false; return !c.things.some((t) => t.id !== but && x < t.x + size(t.kind) && t.x < x + s && y < t.y + size(t.kind) && t.y < y + s); }
/** the free spot nearest to a point, with a square of air round it if there is one */
export function spot(c: Club, k: Kind, x: number, y: number): [number, number] | null { const s = size(k), px = Math.round(x - s / 2), py = Math.round(y - s / 2); for (const air of k === "wall" ? [0] : [1, 0]) { let best: [number, number] | null = null, n = 1e9; for (let j = 0; j <= MAP - s; j++) for (let i = 0; i <= MAP - s; i++) { const d = (i - px) ** 2 + (j - py) ** 2; if (d >= n) continue; if (c.things.some((t) => i - air < t.x + size(t.kind) && t.x < i + s + air && j - air < t.y + size(t.kind) && t.y < j + s + air)) continue; n = d; best = [i, j]; } if (best) return best; } return null; }
const up = (c: Club, now: number, k: Kind) => c.things.filter((t) => t.kind === k && !(t.done > now && t.level === 1));
export const room = (c: Club, what: "cash" | "talent", now: number) => at(THINGS.stadium.holds!, level(c)) + up(c, now, what === "cash" ? "office" : "academy").reduce((n, t) => n + at(THINGS[t.kind].holds!, working(t, now)), 0);
/** the level it works at: one below while a job is on it */
export const working = (t: Own, now: number) => (t.done > now ? Math.max(1, t.level - 1) : t.level);
export const waiting = (t: Own, now: number) => { const q = THINGS[t.kind]; if (!q.makes || t.done > now) return 0; return Math.min(at(q.holds!, t.level), Math.floor((at(q.makes, t.level) * (now - t.from)) / 3600e3)); };
export const builders = (c: Club) => 1 + count(c, "hut");
export const busy = (c: Club, now: number) => c.things.filter((t) => t.done > now).length;
export const price = (k: Kind, lvl = 1) => at(THINGS[k].cost, lvl);
const pay = (c: Club, what: "cash" | "talent", n: number): Club | null => (c[what] < n ? null : { ...c, [what]: c[what] - n });
export const bed = (c: Club, now: number) => at(ROOM, level(c)) + up(c, now, "changing").reduce((n, t) => n + at(ROOM_EACH, working(t, now)), 0);
export const space = (c: Club) => LAD_IDS.reduce((n, l) => n + c.army[l] * LADS[l].space, 0) + c.queue.reduce((n, q) => n + LADS[q.lad].space, 0);
export const pitchLevel = (c: Club, now: number) => up(c, now, "training").reduce((n, t) => Math.max(n, working(t, now)), 0);
/** practice never goes past what the school can teach */
export const isSchool = (k: Kind): k is School => (SCHOOLS as Kind[]).includes(k);
export const school = (c: Club, k: School, now: number) => up(c, now, k).reduce((n, t) => Math.max(n, working(t, now)), 0);
/** how full its practice bar is, 0 to 1 */
export const sharp = (c: Club, k: School, now: number) => { const l = school(c, k, now); return l ? Math.min(1, c.form[k] / (l * GOES * 2)) : 0; };
/** what it gives you in a match, 0 to 3: half from the building, half from practice in it */
export const power = (c: Club, k: School, now: number) => { const l = school(c, k, now); return l * 0.5 + l * 0.5 * sharp(c, k, now); };
export function practised(c: Club, k: School, n: number, now: number): Club { const l = school(c, k, now); return { ...c, form: { ...c.form, [k]: Math.max(c.form[k], Math.min(l * GOES * 2, c.form[k] + n)) } }; }
export const guns = (c: Club, now: number) => c.things.filter((t) => THINGS[t.kind].gun && !(t.done > now && t.level === 1)).length;
/** is somebody at the gate? Never before you have a gun and have been out twice yourself */
export const knocking = (c: Club, now: number) => guns(c, now) > 0 && c.raids >= 2 && (c.raids >= c.next_.raids || (c.next_.at > 0 && now >= c.next_.at));
export const AGAIN = 15 * 60e3;
export const visitPay = (c: Club) => 90 + level(c) * 80;
/** After they have been: they take a little of what you hold, or you take the gate money. Nothing is ever broken. */
export function visited(c: Club, stars: number, took: { cash: number; talent: number }, now: number): { club: Club; cups: number; pay: number } { const won = stars < 2, pay = won ? visitPay(c) * (stars ? 1 : 2) : 0, cups = Math.max(-c.cups, [20, 10, -4, -8][stars]); return { cups, pay, club: { ...c, cash: Math.max(0, Math.min(Math.max(room(c, "cash", now), c.cash), c.cash - took.cash + pay)), talent: Math.max(0, c.talent - took.talent), cups: c.cups + cups, met: c.met + 1, held: c.held + +won, next_: { raids: c.raids + 3, at: now + AGAIN } } }; }
export const callsFor = (c: Club): Record<Call, number> => Object.fromEntries(CALL_IDS.map((k) => [k, CALLS[k].from <= level(c) ? 1 : 0])) as Record<Call, number>;

export type Answer = { ok: true; club: Club } | { ok: false; why: string };
const no = (why: string): Answer => ({ ok: false, why }), yes = (club: Club): Answer => ({ ok: true, club });
/** Everything that ended while nobody looked. */
export function tick(c: Club, now: number): Club { const ready = c.queue.filter((q) => q.done <= now); if (!ready.length) return c; const army = { ...c.army }; ready.forEach((q) => army[q.lad]++); return { ...c, army, queue: c.queue.filter((q) => q.done > now) }; }
export function build(c: Club, k: Kind, x: number, y: number, now: number): Answer { const q = THINGS[k]; if (count(c, k) >= most(c, k)) return no("No more at this stadium level"); if (!fits(c, k, x, y)) return no("Something is in the way"); if (q.time[0] && busy(c, now) >= builders(c)) return no("Your builder is busy"); const p = pay(c, q.pays, q.cost[0]); if (!p) return no(`Not enough ${q.pays}`); return yes({ ...p, next: c.next + 1, things: [...c.things, { id: c.next, kind: k, level: 1, x, y, from: now + q.time[0] * 1000, done: q.time[0] ? now + q.time[0] * 1000 : 0 }] }); }
export function raise(c: Club, id: number, now: number): Answer { const t = c.things.find((q) => q.id === id)!, q = THINGS[t.kind]; if (t.level >= Math.min(MAX, q.hp.length) || (t.kind !== "stadium" && t.level >= level(c))) return no(t.kind !== "stadium" && t.level < q.hp.length ? "Raise the stadium first" : "As good as it gets"); if (t.done > now) return no("A builder is on it"); const secs = at(q.time, t.level + 1); if (secs && busy(c, now) >= builders(c)) return no("Your builder is busy"); const p = pay(c, q.pays, at(q.cost, t.level + 1)); if (!p) return no(`Not enough ${q.pays}`); return yes({ ...p, things: p.things.map((o) => (o.id === id ? { ...o, level: o.level + 1, done: secs ? now + secs * 1000 : 0, from: now } : o)) }); }
export function move(c: Club, id: number, x: number, y: number): Answer { const t = c.things.find((q) => q.id === id)!; if (!fits(c, t.kind, x, y, id)) return no("Something is in the way"); return yes({ ...c, things: c.things.map((o) => (o.id === id ? { ...o, x, y } : o)) }); }
export function sell(c: Club, id: number): Answer { const t = c.things.find((q) => q.id === id)!; if (t.kind !== "wall" && t.kind !== "flag") return no("This one stays"); return yes({ ...c, cash: c.cash + Math.round(price(t.kind, t.level) / 2), things: c.things.filter((o) => o.id !== id) }); }
export function collect(c: Club, id: number, now: number): Answer { const t = c.things.find((q) => q.id === id)!, what = THINGS[t.kind].job as "cash" | "talent", n = Math.min(waiting(t, now), Math.max(0, room(c, what, now) - c[what])); if (n <= 0) return no(waiting(t, now) ? (what === "cash" ? "Your ticket office is full" : "Your academy is full") : "Nothing yet"); return yes({ ...c, [what]: c[what] + n, things: c.things.map((o) => (o.id === id ? { ...o, from: now } : o)) }); }
export function sign(c: Club, l: Lad, now: number): Answer { const q = LADS[l]; if (pitchLevel(c, now) < q.from) return no("Raise the training pitch first"); if (space(c) + q.space > bed(c, now)) return no("No room. Build a changing room"); const p = pay(c, "talent", q.cost); if (!p) return no("Not enough talent"); const last = c.queue.length ? c.queue[c.queue.length - 1].done : now; return yes({ ...p, queue: [...c.queue, { lad: l, done: Math.max(now, last) + q.time * 1000 }] }); }
export function unsign(c: Club, l: Lad): Answer { if (!c.army[l]) return no("None to send home"); return yes({ ...c, army: { ...c.army, [l]: c.army[l] - 1 }, talent: c.talent + LADS[l].cost }); }
/** After a raid: everybody you dropped is tired and gone, the loot is yours as far as it fits. */
export function home(c: Club, foe: number, stars: number, cash: number, talent: number, left: Record<Lad, number>, now: number): { club: Club; cups: number } { const cups = stars ? 8 + stars * 7 + foe * 4 : -6, best = [...c.best]; while (best.length <= foe) best.push(0); best[foe] = Math.max(best[foe], stars); return { cups: Math.max(-c.cups, cups), club: { ...c, cash: Math.max(c.cash, Math.min(room(c, "cash", now), c.cash + cash)), talent: Math.max(c.talent, Math.min(room(c, "talent", now), c.talent + talent)), cups: Math.max(0, c.cups + cups), best, raids: c.raids + 1, army: { ...left } } }; }
export const asBase = (c: Club, now: number): Base => ({ name: c.name, seed: 1, cash: Math.round(c.cash * 0.12), talent: Math.round(c.talent * 0.12), things: c.things.filter((t) => !(t.done > now && t.level === 1)).map((t) => ({ kind: t.kind, level: working(t, now), x: t.x, y: t.y })) });

/** what an older save of this game may lack, kept if it is there and makes sense */
const pick = (c: Partial<Club>) => { const o: Partial<Club> = {}, n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : 0); if (c.form) o.form = { range: n(c.form.range), keeper: n(c.form.keeper), tackle: n(c.form.tackle) }; o.met = n(c.met); o.held = n(c.held); if (c.next_) o.next_ = { raids: n(c.next_.raids), at: n(c.next_.at) }; o.champion = c.champion === true; return o; };
/** A save from this phone: this game's, or the club from the game before it (its name, money, cups and the size of its stadium come along). */
export function load(text: string | null, old: string | null, now: number): Club {
  try { const c = JSON.parse(text ?? "null") as Partial<Club> | null, n = (v: unknown, most = 1e7) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(most, v)) : 0); if (c && c.v === VERSION && Array.isArray(c.things)) {
    const things = c.things.filter((t) => t && t.kind in THINGS && Number.isFinite(t.x) && Number.isFinite(t.y)).map((t, i) => ({ id: n(t.id) || 1000 + i, kind: t.kind, level: Math.max(1, Math.min(THINGS[t.kind].hp.length, Math.floor(n(t.level)))), x: Math.floor(Math.min(MAP - THINGS[t.kind].size, n(t.x))), y: Math.floor(Math.min(MAP - THINGS[t.kind].size, n(t.y))), from: n(t.from, now), done: n(t.done, now + 864e5) }));
    if (things.some((t) => t.kind === "stadium")) { const army = none(); LAD_IDS.forEach((l) => (army[l] = Math.floor(n(c.army?.[l], 200)))); return tick({ ...fresh(now), ...more(), ...pick(c), name: (typeof c.name === "string" && c.name.trim().slice(0, 18)) || "Riverside", cash: n(c.cash), talent: n(c.talent), cups: n(c.cups), raids: n(c.raids), things, next: Math.max(n(c.next), ...things.map((t) => t.id + 1)), army, queue: (Array.isArray(c.queue) ? c.queue : []).filter((q) => q && q.lad in LADS).map((q) => ({ lad: q.lad, done: n(q.done, now + 36e5) })), best: (Array.isArray(c.best) ? c.best : []).map((b) => Math.min(3, n(b))), learnt: (Array.isArray(c.learnt) ? c.learnt : []).filter((l) => typeof l === "string"), seen: now }, now); } } } catch { /* not ours */ }
  try { const o = JSON.parse(old ?? "null") as { club?: Old } & Old | null, c = o?.club ?? o; if (c && Array.isArray(c.buildings)) { const f = fresh(now, c.name || undefined), l = Math.max(1, Math.min(MAX, c.buildings.find((b) => b.type === "stadium")?.level ?? 1)); f.things[0].level = l; f.cash = Math.min(room(f, "cash", now), Math.max(f.cash, Math.round(c.cash) || 0)); f.talent = Math.min(room(f, "talent", now), Math.max(f.talent, Math.round(c.talent) || 0)); f.cups = Math.max(0, Math.round(c.cups) || 0); return f; } } catch { /* start fresh */ }
  return fresh(now);
}
interface Old { name?: string; cash: number; talent: number; cups: number; buildings: { type: string; level: number }[] }

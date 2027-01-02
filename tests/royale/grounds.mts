/** Real players' grounds, with the yard kept in memory: npx tsx tests/royale/grounds.mts */
import { FOES } from "../../lib/royale/foes";
import { packBase } from "../../lib/royale/friend";
import { again, GroundsDesk, metBase, openTold, toldOf, type Ground, type Visit, type Yard } from "../../lib/royale/grounds";
import { Raid } from "../../lib/royale/raid";
let bad = 0; const ok = (n: string, v: boolean) => { if (!v) bad++; console.log(`${v ? "ok  " : "FAIL"} ${n}`); };
const G = new Map<string, Ground>(), V = new Map<string, Visit>(); const yard: Yard = {
  ground: async (u) => structuredClone(G.get(u) ?? null), keep: async (g) => void G.set(g.user, structuredClone(g)), near: async (u, lo, hi, since, now) => Array.from(G.values()).filter((g) => g.user !== u && g.rating >= lo && g.rating <= hi && g.at > since && g.shield <= now),
  open: async (v) => void V.set(v.id, structuredClone(v)), visit: async (id) => structuredClone(V.get(id) ?? null), close: async (v) => { if (V.get(v.id)!.done) return false; V.set(v.id, structuredClone(v)); return true; }, been: async (u, s) => Array.from(V.values()).filter((v) => v.by === u && v.opened > s).map((v) => v.on), news: async (u) => Array.from(V.values()).filter((v) => v.on === u && v.done && !v.seen), saw: async (_, ids) => ids.forEach((i) => (V.get(i)!.seen = true)) };
let k = 0; const desk = new GroundsDesk(yard, () => `v${++k}`, () => 0.4), T = 1.8e12, pack = packBase(FOES[0]);
async function main() {
ok("a ground is kept", await desk.keep("ann", "Ann Rovers", 400, pack, ["boot", "nonsense"], T)); ok("nonsense is not", !(await desk.keep("bob", "Bob", 400, [1, 2, 3], [], T)) && !(await desk.keep("bob", "Bob", NaN, pack, [], T))); ok("a name is cleaned", (await desk.keep("bob", "<b>Bob</b> \u202e FC", 450, pack, [], T)) && !/[<>\u202e]/.test(G.get("bob")!.name));
ok("a rating cannot jump", (await desk.keep("ann", "Ann", 4000, pack, ["boot"], T + 1000)) && G.get("ann")!.rating < 430); ok("nobody near: nobody given", (await desk.keep("cat", "Cat", 1000, pack, [], T)) && (await desk.find("cat", T)) === null);
const m = (await desk.find("bob", T + 5000))!; ok("bob is sent to ann", m.name === "Ann" && m.finds[0] === "boot"); ok("and not twice in a day", (await desk.find("bob", T + 6000)) === null);
const army = { leaguer: 14, half: 2, header: 3, kicker: 2, winger: 1 }, calls = { sponge: 1, roar: 1, smoke: 0 }, r = new Raid(metBase(m)!, army, calls, m.seed, 2); let n = 0; while (!r.over && r.t < 100) { if (n % 7 === 0) for (const l of ["half", "header", "leaguer", "kicker", "winger"] as const) if (r.army[l]) { r.drop(l, -1.37, 12.1 + (n % 11)); break; } if (n === 200) r.call("roar", 14, 18); r.step(); n++; } const told = JSON.parse(JSON.stringify(toldOf(r, army, calls, 2)));
{ const q = again(metBase(m)!, m.seed, openTold(told)!); while (q.step()); ok("the same raid comes out of its orders", q.raid.down === r.down && q.raid.cash === r.cash && q.raid.standing.length === r.standing.length && r.log.length > 15); }
ok("somebody else cannot report it", !(await desk.done("cat", m.id, told, true, T + 90e3))); ok("nor can he say it took no time", !(await desk.done("bob", m.id, told, true, T + 5100))); ok("nor with men he made up", !(await desk.done("bob", m.id, { ...told, army: { leaguer: 900 } }, true, T + 90e3)));
const was = G.get("ann")!.rating; ok("bob reports", await desk.done("bob", m.id, told, true, T + 90e3)); ok("only once", !(await desk.done("bob", m.id, told, true, T + 91e3)));
const v = V.get(m.id)!, s = v.stars!.filter(Boolean).length; ok(`the server counts the stars itself (${s})`, v.stars![0] === r.down >= 0.5 && v.stars![1] === r.broken); ok("ann's number moves the right way", s < 2 ? G.get("ann")!.rating > was : G.get("ann")!.rating < was); ok("she gets a shield if they got anything", s === 0 || G.get("ann")!.shield > T);
const news = await desk.news("ann"); ok("ann hears who came, once", news.length === 1 && /Bob/.test(news[0].name) && (await desk.news("ann")).length === 0); ok("ann may go back, once", (await desk.revenge("ann", m.id, T + 100e3)) !== null && (await desk.revenge("ann", m.id, T + 101e3)) === null); ok("bob may not", (await desk.revenge("bob", m.id, T + 100e3)) === null);
console.log(bad ? `${bad} FAILED` : "all good"); process.exit(bad ? 1 : 0);
}
void main();

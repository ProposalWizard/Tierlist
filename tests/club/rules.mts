/** The rules hold: npx tsx tests/club/rules.mts */
import assert from "node:assert/strict";
import fs from "node:fs";
import { BUILDINGS, BUILDING_IDS, DIVISIONS, FOOT, LAND, LANDS, PLAYER_IDS, TOP_STADIUM } from "../../lib/club/data";
import { gameTime, pack, unpack } from "../../lib/club/clock";
import { reachable, act, advance, buildersOf, byId, clashes, divisionOf, holds, newClub, nextTime, openLand, priceOf, spotFor, stadiumLevel, standing, waiting, type Action, type Club , SAVE_VERSION} from "../../lib/club/rules";
import { lesson, LESSONS } from "../../lib/club/lessons";

const MIN = 60e3, HOUR = 60 * MIN; let n = 0;
const ok = (name: string, f: () => void) => { f(); n++; console.log("ok  " + name); };
const go = (c: Club, a: Action, t: number) => { const r = act(c, a, t); assert(r.ok, `${JSON.stringify(a)}: ${r.ok ? "" : r.why}`); return r; };
const put = (c: Club, type: (typeof BUILDING_IDS)[number], t: number) => { const at = spotFor(c, type, 34, 40)!; assert(at, type); return go(c, { do: "place", type, ...at }, t); };

ok("a table with a price, a time and a stadium level for every level", () => {
  for (const id of BUILDING_IDS) { const d = BUILDINGS[id]; for (const list of [d.secs, d.needs, d.flow?.hour, d.flow?.holds, d.batch?.short.pay, d.batch?.long.pay, d.store?.adds, d.room, d.cheer]) if (list) assert.equal(list.length, d.cost.length, id); assert.equal(d.limit.length, TOP_STADIUM, id); for (let i = 1; i < d.cost.length; i++) { assert(d.needs[i] >= d.needs[i - 1], id); if (d.flow) assert(d.flow.hour[i] > d.flow.hour[i - 1] && d.flow.holds[i] > d.flow.holds[i - 1], id); } }
});
ok("a new club: nothing on top of anything, 60 seeds", () => {
  for (let s = 0; s < 60; s++) { const c = newClub(0, s), seen = new Set<string>(); for (const k of [...c.buildings, ...c.obstacles]) for (let i = 0; i < FOOT[k.type][0]; i++) for (let j = 0; j < FOOT[k.type][1]; j++) { const q = `${k.x + i},${k.y + j}`; assert(!seen.has(q), `seed ${s} ${k.type} ${q}`); assert(k.x + i >= 0 && k.x + i < LAND && k.y + j >= 0 && k.y + j < LAND); seen.add(q); } }
});
ok("everything stadium 1 offers fits on the first land, 60 seeds, nothing cleared", () => {
  for (let s = 0; s < 60; s++) { let c = { ...newClub(0, s), cash: 1e6, talent: 1e6, tickets: 999 }, t = 0; for (const id of BUILDING_IDS) if (id !== "stadium") while (c.buildings.filter((b) => b.type === id).length < BUILDINGS[id].limit[0]) { t += MIN; c = put(c, id, t).club; } }
});
ok("can't build outside the fence, on something, for free, past the limit, or with no builder", () => {
  const c = newClub(0, 1), { from } = openLand(c); let r = act(c, { do: "place", type: "pies", x: from - 1, y: from }, 1); assert(!r.ok && r.why === "space");
  r = act(c, { do: "place", type: "pies", x: c.buildings[0].x, y: c.buildings[0].y }, 1); assert(!r.ok && r.why === "space");
  r = act({ ...c, talent: 0 }, { do: "place", type: "pies", x: 40, y: 40 }, 1); assert(!r.ok && r.why === "money"); assert(!act(c, { do: "place", type: "shop", x: 40, y: 40 }, 1).ok);
  const one = put(c, "turnstiles", 1).club; r = act(one, { do: "place", type: "scout", ...spotFor(one, "scout", 34, 40)! }, 2); assert(!r.ok && r.why === "builders");
  assert(!act(c, { do: "place", type: "pies", x: 40.5, y: 40 }, 1).ok); assert(!act(c, { do: "place", type: "nonsense" as "pies", x: 40, y: 40 }, 1).ok); assert(!act(c, { do: "upgrade", id: 999 }, 1).ok);
  assert.equal(clashes(c, "pies", from, from).length > 0, true);
});
ok("the same moves at the same times give the same club, however often the screen looks", () => {
  const plan = (looks: boolean) => { let c = newClub(0, 7), t = 0; const see = (to: number) => { if (looks) for (let k = t + 700; k < to; k += 700) c = advance(c, k).club; t = to; };
    see(1000); const a = put(c, "turnstiles", t); c = a.club; see(15000); c = put(c, "scout", t).club; see(100000); c = go(c, { do: "collect", id: a.id! }, t).club; see(140000); c = put(c, "pies", t).club; see(200000); c = go(c, { do: "move", id: a.id!, ...spotFor(c, "turnstiles", 40, 28)! }, t).club; see(500000); return JSON.stringify(advance(c, t).club); };
  assert.equal(plan(true), plan(false));
});
ok("things finish and fill while you are away, stores have a top, nothing is lost above it", () => {
  let c = newClub(0, 3); const r = put(c, "turnstiles", 0), id = r.id!; c = advance(r.club, 20 * HOUR).club; const w = waiting(c, byId(c, id)!, c.t)!; assert.equal(w.n, BUILDINGS.turnstiles.flow!.holds[0]);
  c = { ...c, cash: holds(c, "cash") - 50 }; const g = go(c, { do: "collect", id }, c.t); assert.equal(g.got, 50); assert.equal(waiting(g.club, byId(g.club, id)!, c.t)!.n, w.n - 50); const again = act(g.club, { do: "collect", id }, c.t); assert(!again.ok && again.why === "full");
});
ok("land is bought: one piece, at once, when the stadium and the cash allow; and a ticket finishes a job", () => {
  let c = { ...newClub(0, 4), cash: 1500, talent: 1500, tickets: 50 }, t = 0; for (const id of ["turnstiles", "scout", "pies", "training", "changing", "tickets"] as const) { t += MIN; c = put(c, id, t).club; }
  t += MIN; const was = openLand(c); c = { ...c, cash: 1500 }; c = go(c, { do: "upgrade", id: 1 }, t).club; assert.equal(buildersOf(c).free, 0); const f = go(c, { do: "finish", id: 1 }, t + 5); assert.equal(stadiumLevel(f.club), 2); assert.deepEqual(openLand(f.club), was, "a stadium gives no land away"); { const why = (k: Club) => (act(k, { do: "land" }, t + 6) as { why?: string }).why; assert.equal(why(c), "stadium"); assert.equal(why({ ...f.club, cash: LANDS[1].cost - 1 }), "money"); const b = go({ ...f.club, cash: LANDS[1].cost }, { do: "land" }, t + 6).club; assert.equal(b.cash, 0); assert.equal(openLand(b).to - openLand(b).from, LANDS[1].wide); assert(b.obstacles.filter((o) => o.type === "allotment" && reachable(b, o)).length >= 2); assert.equal(why({ ...b, cash: 1e7 }), "stadium"); let all = { ...b, buildings: b.buildings.map((k) => (k.type === "stadium" ? { ...k, level: TOP_STADIUM } : k)) }; while (all.land < LANDS.length - 1) all = go({ ...all, cash: 1e7 }, { do: "land" }, t + 7).club; assert.equal(why(all), "top"); assert.deepEqual(openLand(all), { from: 0, to: LAND }); } assert.equal(f.club.tickets, c.tickets - 1);
});
ok("players: cost talent, need room, come out one after another", () => {
  let c = { ...newClub(0, 5), cash: 1500, talent: 1500 }, t = 0; const p = put(c, "training", t); c = p.club; t += MIN; assert.equal((act(c, { do: "train", id: p.id!, player: "sunday" }, t) as { why?: string }).why, "room"); c = put(c, "changing", t).club; t += MIN;
  for (let i = 0; i < 7; i++) c = go(c, { do: "train", id: p.id!, player: "sunday" }, t).club; assert.equal((act(c, { do: "train", id: p.id!, player: "sunday" }, t) as { why?: string }).why, "room"); assert.equal(advance(c, t + 1000).club.players.sunday, 6); assert.equal(advance(c, t + HOUR).club.players.sunday, 10);
});
ok("the clock put back, put forward a year, or broken does not hurt the club", () => {
  assert.equal(gameTime(5000, 1e12, 1e12 - 9e9), 5000); assert.equal(gameTime(5000, 1e12, 1e12 + 1000), 6000); assert.equal(gameTime(0, 0, 365 * 864e5), 30 * 864e5); assert.equal(gameTime(5000, 1e12, NaN), 5000);
  const c = newClub(1e12, 1), far = advance(c, gameTime(c.t, 1e12, 1e12 + 365 * 864e5)).club, back = unpack(pack(far, 1e12 + 365 * 864e5), 1e12, 1); assert(!back.fresh); assert.equal(gameTime(back.club.t, back.wall, 1e12), far.t); assert.equal(gameTime(far.t, 1e12, 1e12 + 60000), far.t + 60000);
  assert.equal(advance(c, c.t - 5).club, c); assert.equal(act(c, { do: "collect", id: 2 }, -5).club.t, c.t);
});
ok("a save from every version there has ever been still opens, with everything in it", () => {
  for (let v = 1; v < SAVE_VERSION; v++) {
    const text = fs.readFileSync(new URL(`./saves/v${v}.json`, import.meta.url), "utf8"), was = JSON.parse(text), u = unpack(text, was.wall + 5000, 1); assert(!u.fresh && !u.broken, `version ${v} did not open`);
    assert.equal(u.club.v, SAVE_VERSION); assert.equal(u.wall, was.wall); for (const k of ["cash", "talent", "tickets", "t", "seed", "nextId", "claimed", "tally"] as const) assert.deepEqual(u.club[k], was.club[k], `${k} changed`); const by = v < 6 ? 10 : 0; for (const k of ["buildings", "obstacles"] as const) assert.deepEqual(u.club[k], was.club[k].map((b: { x: number; y: number }) => ({ ...b, x: b.x + by, y: b.y + by })), `${k} changed`); const own = openLand(u.club); assert(u.club.buildings.every((b) => b.x >= own.from && b.y >= own.from && b.x + FOOT[b.type][0] <= own.to && b.y + FOOT[b.type][1] <= own.to), "a building is off your land"); for (const p of Object.keys(was.club.players)) assert.equal((u.club.players as Record<string, number>)[p], was.club.players[p]);
    const on = advance(u.club, u.club.t + 9 * 3600e3).club; assert(on.buildings.every((b) => !b.job)); assert(!unpack(pack(on, 1), 2, 1).fresh);
  }
});
ok("a broken or strange save starts again and says so", () => { for (const s of ["{", "null", "{}", '{"club":{"v":1},"wall":1}', JSON.stringify({ club: { ...newClub(0, 1), v: 99 }, wall: 0 })]) { const u = unpack(s, 5, 1); assert(u.fresh && u.broken, s); } assert(!unpack(null, 5, 1).broken); });
ok("40 players who press anything at all are never stuck, and no number goes below nought", () => {
  let least = 9; for (let s = 0; s < 40; s++) {
    let c = newClub(0, s), x = s * 7919 + 1; const r = (k: number) => { x = (x * 48271) % 2147483647; return x % k; };
    for (let i = 0; i < 2500; i++) { const t = c.t + [200, 3000, 30000, 600000][r(4)], b = c.buildings[r(c.buildings.length)], o = c.obstacles[r(c.obstacles.length || 1)], type = BUILDING_IDS[r(BUILDING_IDS.length)], a: Action = [{ do: "place", type, x: 15 + r(32), y: 15 + r(32) }, { do: "upgrade", id: b.id }, { do: "collect", id: b.id }, { do: "collect", id: b.id }, { do: "batch", id: b.id, size: r(2) ? "long" : "short" }, { do: "train", id: b.id, player: PLAYER_IDS[r(3)] }, { do: "clear", id: o?.id ?? 0 }, { do: "move", id: b.id, x: 15 + r(32), y: 15 + r(32) }, { do: "finish", id: b.id }, { do: "land" }][r(10)] as Action;
      c = act(c, a, t).club; assert(c.cash >= 0 && c.talent >= 0 && c.tickets >= 0 && Number.isInteger(c.t)); }
    // However badly they spent it, it must still be possible to earn both.
    const makes = (coin: string) => c.buildings.some((b) => { const d = BUILDINGS[b.type]; return (d.flow?.coin ?? d.batch?.coin) === coin; }); assert(makes("cash") || c.talent >= 60 || makes("talent"), `seed ${s}: no way to earn cash`); assert(makes("talent") || c.cash >= 100 || makes("cash") || c.talent >= 60 /* turnstiles are paid for in talent, and earn cash */, `seed ${s}: no way to earn talent`); assert(makes("cash") || makes("talent") || c.talent >= 60 || c.cash >= 100, `seed ${s} stuck`); least = Math.min(least, stadiumLevel(c)); assert(nextTime(c) > c.t);
  } console.log(`    (the unluckiest of them has stadium ${least})`);
});
ok("walls: up at once with no builder, one level for them all, and never a building for the stadium to count", () => {
  let c = newClub(0, 1); c.buildings[0].level = 4; c.cash = 90000; const was = standing(c); for (let i = 0; i < 10; i++) { const at = spotFor(c, "wall", 40, 40)!, r = act(c, { do: "place", type: "wall", ...at }, i + 1); assert(r.ok); c = r.club; } assert.equal(c.cash, 90000 - 10 * BUILDINGS.wall.cost[0]); assert.equal(standing(c), was); const w = c.buildings.find((b) => b.type === "wall")!, r = act(c, { do: "upgrade", id: w.id }, 20); assert(r.ok); assert(r.club.buildings.every((b) => b.type !== "wall" || b.level === 2)); assert.equal(c.cash - r.club.cash, 10 * BUILDINGS.wall.cost[1]); assert.equal(priceOf(r.club, "wall", 1).cash, BUILDINGS.wall.cost[0] + BUILDINGS.wall.cost[1]);
});
ok("cups, divisions, the kit bag, home matches and the captain", () => {
  let c = newClub(0, 5); assert.equal((act(c, { do: "match", goals: 3 }, 5) as { why?: string }).ok, false, "no match before a first win"); assert.equal(act(c, { do: "bag" }, 5).ok, false); assert.equal(act(c, { do: "rise" }, 5).ok, false); assert.equal(act(c, { do: "captain" }, 5).ok, false, "no captain at stadium 1");
  c = go(c, LESSONS[0].robot(c, 10) as Action, 10).club; assert(c.cups > 0 && c.bag.stars === c.stars[0]); const cash = c.cash, m = act(c, { do: "match", goals: 2 }, 20); assert(m.ok); assert(m.club.cash > cash && m.club.match.played === 1); assert.equal(act(m.club, { do: "match", goals: 2 }, 30).ok, false, "one, then a wait"); assert.equal(act(c, { do: "match", goals: 9 as 3 }, 20).ok && (act(c, { do: "match", goals: 9 as 3 }, 20) as { won?: { cash: number } }).won!.cash > 99999, false);
  let d: Club = { ...c, bag: { stars: 5, from: 0 } }; const b = act(d, { do: "bag" }, 40); assert(b.ok); assert(b.won!.cash > 0 && b.won!.tickets > 0); assert.equal(b.club.bag.stars, 0); assert.equal(act({ ...b.club, bag: { ...b.club.bag, stars: 5 } }, { do: "bag" }, 50).ok, false, "one a day");
  d = { ...c, cups: 9999, rose: 0 }; const seen = divisionOf(9999), r = act(d, { do: "rise" }, 60); assert(r.ok); assert.equal(seen, DIVISIONS.length - 1); assert.equal(act({ ...r.club, rose: seen }, { do: "rise" }, 70).ok, false);
  const n = act(c, { do: "name", name: "  <b>Foxhill</b>   Town Athletic Club  " }, 80); assert(n.ok); assert(!/[<>/]/.test(n.club.name) && n.club.name.length <= 18); assert.equal(act(c, { do: "name", name: "???" }, 80).ok, false); assert.equal(act(c, { do: "kit", kit: 99 }, 80).ok, false);
});
ok("the first lessons can all be done, in order, with what you start with", () => {
  let c = newClub(0, 1), t = 0; const seen: string[] = []; for (let i = 0; i < 400 && lesson(c); i++) { const l = lesson(c)!; if (seen[seen.length - 1] !== l.id) seen.push(l.id); t += 3000; c = advance(c, t).club; const a = l.robot(c, t); if (a) { const r = act(c, a, t); if (r.ok) c = r.club; } } assert.equal(lesson(c), null, `stuck on ${lesson(c)?.id}`); assert.deepEqual(seen, LESSONS.map((l) => l.id)); console.log(`    (a quick hand is through them in ${(t / MIN).toFixed(1)} min)`);
});
console.log(`\n${n} checks passed`);

/**
 * SIMPLE MODE (lib/star/life/simpleMode.ts, pause.ts): just the football. A story you are in waits: after any
 * number of weeks away its promises, offers, visits and "two weeks later" are exactly as far off as when you
 * left, nothing breaks, nothing you did meanwhile is told as news, and an ordinary save is not touched.
 */
const store = new Map<string, string>();
const ls = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: () => null, length: 0 } as Storage;
(globalThis as unknown as { localStorage: Storage }).localStorage = ls;
(globalThis as unknown as { window: unknown }).window = { localStorage: ls, location: { search: "" } };

const A = await import("../../lib/star/life/arcs.ts");
const { makePromise, openPromises, promiseDef } = await import("../../lib/star/life/promises.ts");
const { pauseStories, wakeStories } = await import("../../lib/star/life/pause.ts");
const S = await import("../../lib/star/life/simpleMode.ts");
const F = await import("../../lib/star/life/flag.ts");
const { setTestCareerOn } = await import("../../lib/star/testCareerFlag.ts");
const { migrateLife } = await import("../../lib/star/life/migrate.ts");
const { freshLife, lifeWeek } = await import("../../lib/star/life/people.ts");
const { ARCS } = await import("../../lib/star/life/arcBook.ts");
const { makeInitialCareer } = await import("../../lib/star/careerFlow.ts");
const { CHAMPIONSHIP_CLUBS } = await import("../../lib/star/clubs.ts");
const { mulberry32 } = await import("../../lib/star/season.ts");
import type { CareerState, StarPlayer } from "../../lib/star/types";

const bad: string[] = [];
const ok = (yes: boolean, what: string) => { if (!yes) bad.push(what); };
const rng = mulberry32(5);
const player = { firstName: "Test", lastName: "Player", age: 22, skinTone: "medium", club: CHAMPIONSHIP_CLUBS[3], clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as unknown as StarPlayer;
const base = (): CareerState => ({ ...makeInitialCareer(player, [...CHAMPIONSHIP_CLUBS], "championship"), season: 2, week: 10, money: 50_000, fame: 30, energy: 80, girlfriend: { name: "Sam", happiness: 60, gifts: 0 }, life: freshLife() });
const later = (c: CareerState, weeks: number): CareerState => { const w = lifeWeek(c) + weeks; const season = Math.floor((w - 1) / 50) + 1; return { ...c, season, week: w - (season - 1) * 50 }; };

// ── the setting ──
ok(!S.simpleModeOn() && !S.simpleModeTold(), "off, and not explained yet, on a new device");
setTestCareerOn(true);
ok(F.livingWorldHere() && F.lifeInCareer(), "a career with the living world: things happen");
S.setSimpleMode(true);
ok(F.livingWorldHere() && !F.lifeInCareer(), "Simple mode: the career has it, but nothing happens");
S.setSimpleMode(false); setTestCareerOn(false);
ok(F.livingWorldHere() === F.LIFE_IN_CAREER, "a real career: whatever the one switch says");

// ── a story with a promise with a date, wherever the book has one ──
const pArc = ARCS.flatMap((a) => Object.entries(a.promises ?? {}).filter(([, d]) => d.due.weeks).map(([id]) => ({ a, id })));
ok(pArc.length > 0, "the book has promises with a date");
let tried = 0;
for (const { a, id } of pArc.slice(0, 60)) {
  const o = A.forceBeat(base(), a.id, a.beats[0].id);
  if (!o) continue;
  const run = A.arcsOf(o.career)[a.id];
  const made = makePromise(o.career, a.id, id, run.cast);
  if (!made) continue;
  tried++;
  const c = made.career, def = promiseDef(a.id, id)!;
  // away far longer than the promise allows, straight through a season's end
  const away = def.due.weeks![1] + 61;
  let s = A.simpleMoment(c, "after-match");
  const off = s.life!.off;
  ok(off === lifeWeek(c), `${a.id}: the week you left is noted`);
  for (let w = 1; w <= away; w += 9) s = A.simpleMoment(later(c, w).life === c.life ? { ...later(c, w), life: s.life } : s, "after-match");
  ok(s.life!.off === off, `${a.id}: noted once, not every week`);
  s = { ...later(c, away), life: migrateLife(JSON.parse(JSON.stringify(s.life))) }; // through a save and back
  ok(s.life!.off === off, `${a.id}: a save keeps it`);
  const back = wakeStories(s);
  const p0 = openPromises(c).find((p) => p.id === id)!, p1 = openPromises(back).find((p) => p.id === id);
  ok(!!p1 && p1.due - lifeWeek(back) === p0.due - lifeWeek(c), `${a.id}/${id}: as many weeks left as when you left`);
  ok(back.life!.off === undefined, `${a.id}: awake again`);
  const m = A.arcMoment(s, "arrive:training", { rng });
  ok(!m.notices.some((n) => n.kind === "broken" && n.arc === a.id), `${a.id}/${id}: coming back breaks no promise`);
  // the same time away WITHOUT Simple mode does break it: the test would catch a pause that does nothing
  const gone = A.arcMoment({ ...later(c, away), life: c.life }, "arrive:training", { rng });
  ok(gone.notices.some((n) => n.kind === "broken" && n.arc === a.id) || !openPromises(gone.career).some((p) => p.id === id), `${a.id}/${id}: without it, the date passes`);
}
ok(tried >= 10, `promises tried: ${tried}`);

// ── every date a story counts to moves together ──
{
  const a = ARCS.find((x) => x.beats.length > 3)!;
  const o = A.forceBeat(base(), a.id, a.beats[0].id)!;
  const l0 = o.career.life!, now = lifeWeek(o.career);
  const run = l0.arcs![a.id];
  const c: CareerState = { ...o.career, life: { ...l0, arcs: { [a.id]: { ...run, s: { [a.beats[1].id]: now + 2 }, f: { [a.beats[0].id]: [now - 1] }, o: [a.beats[1].id, "staff:kitman", now] } }, pending: [{ event: "x", due: now + 3, cast: {} }], ech: [[now + 40, "staff:kitman", "abcd", "zzz"]], mp: [{ k: "m", p: "park", t: "town", w: now, u: now + 2 }, { k: "for-good", p: "park", t: "town", w: now }], ms: [22, 1, 0, 0, 0, "x"], msw: { bd: now } } };
  const s = wakeStories({ ...later(c, 70), life: pauseStories(c).life });
  const r = s.life!.arcs![a.id], w = lifeWeek(s);
  ok(r.s[a.beats[1].id] === w + 2 && r.f[a.beats[0].id][0] === w - 1 && r.o![2] === w && r.at - run.at === 70, "the next visit, the last one, the offer and the start");
  ok(s.life!.pending[0].due === w + 3 && s.life!.ech![0][0] === w + 40, "what is waiting to come back, and an old friend's text");
  ok(s.life!.mp![0].u === w + 2 && s.life!.mp![1].u === undefined, "a place on the map for a while; a place there for good is left alone");
  ok(s.life!.ms === undefined && s.life!.msw === undefined, "nothing you did meanwhile is told as news");
  const same = wakeStories({ ...c, life: pauseStories(c).life });
  ok(JSON.stringify(Object.entries(same.life!).sort()) === JSON.stringify(Object.entries(c.life!).sort()), "off and on again in one week: the same story");
}
// ── what a story changed on the pitch still runs out ──
{
  let c: CareerState = { ...base(), playAs: "LB" as CareerState["playAs"] };
  c = { ...c, life: { ...c.life!, pa: ["ST", 2], pick: ["bench", 1] } };
  c = A.simpleMoment(c, "after-match");
  ok(c.life!.pa![1] === 1 && !c.life!.pick, "one match fewer at left back; the bench is done");
  c = A.simpleMoment(c, "after-match");
  ok(!c.life!.pa && c.playAs === "ST", "then back to your own position");
}
// ── an ordinary save: not one byte moves ──
{
  const c = base();
  ok(wakeStories(c) === c, "never paused: the same career");
  ok(pauseStories({ ...c, life: undefined }).life === undefined, "a save with no life block gets none");
  ok(!("off" in migrateLife(JSON.parse(JSON.stringify(c.life)))), "a save with no pause loads with none");
}
if (bad.length) { console.error(`lifeSimple: ${bad.length} wrong\n  ${Array.from(new Set(bad)).slice(0, 20).join("\n  ")}`); process.exit(1); }
console.log(`lifeSimple: all held (${tried} promises with a date waited through more than a season)`);

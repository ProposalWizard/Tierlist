/**
 * One post on its way out, and the worst luck at every single moment of it: the site is switched off between any two steps, or one request
 * goes wrong in every way a request can. It has to go out exactly once, or people have to hear that it didn't. The judge knows what is really there.
 */
import { afterEach, describe, expect, test } from "vitest";
import { dice, FINE, MIN, SEC, seen, SWEEP } from "./posting/site";
import { HOUR, LUCK, over, PLACES, scene, START, steps, wrong } from "./posting/scene";
import { harry, helper, mikey } from "./world";

afterEach(over);

describe(`switched off at every single step, ${SWEEP.name}`, () => {
  for (const place of PLACES) test(place, async () => {
    const n = await steps(place), bad: string[] = []; expect(n).toBeGreaterThan(8); let runs = 0, pair = 0;
    for (let k = 0; k <= n; k++) for (const off of [0, 30 * SEC, 50 * MIN, 5 * HOUR]) for (const again of [true, false]) {
      if (!SWEEP.has(pair++)) continue;
      const x = await scene(place); for (let i = 0; i < k; i++) await x.w.time.next(x.at + HOUR);
      x.s.stop(); await x.w.time.on(off); x.s.start(again); await x.w.time.to(Math.max(x.at, x.w.time.now) + 100 * MIN); runs++;
      const why = wrong(x, off > 3 * HOUR ? "either" : "done"); if (why) bad.push(`off for ${off / MIN} min after step ${k}${again ? "" : ", clock lost"}: ${why}`);
    }
    process.stderr.write(`${place}: ${n} steps, ${runs} runs\n`); expect(bad).toEqual([]);
  });
});

describe(`one request goes wrong, ${SWEEP.name}`, () => {
  for (const place of PLACES) test(place, async () => {
    const asks: string[] = []; const q = await scene(place, { fate: (a) => { asks.push(a.do); return FINE; } }); await q.w.time.to(q.at + HOUR); const bad: string[] = []; let runs = 0, pair = 0;
    for (let k = 0; k < asks.length; k++) for (const [how, fate] of Object.entries(LUCK)) {
      if (!SWEEP.has(pair++) || (how === "says no" && !["make", "send", "publish"].includes(asks[k]!))) continue;
      let n = 0; const x = await scene(place, { fate: () => (n++ === k ? fate : FINE) }); await x.w.time.to(x.at + 10 * MIN); if (fate.says === 401) await x.s.join(harry, place, "It", x.a.id); await x.w.time.to(x.at + 3 * HOUR); runs++;
      const why = wrong(x, how === "says no" ? "failed" : fate.says === 401 ? "either" : "done"); if (why) bad.push(`request ${k} (${asks[k]}): ${place} ${how}: ${why}`);
    }
    process.stderr.write(`${place}: ${asks.join(", ")}; ${runs} runs\n`); expect(bad).toEqual([]);
  });
});

/** Many computers stand behind one platform, and the one that answers may not have heard yet of what another one did. */
describe(`for ten minutes it says "never heard of it", ${SWEEP.name}`, () => {
  for (const place of PLACES) test(place, async () => {
    const n = await steps(place), bad: string[] = []; let pair = 0;
    for (let k = 0; k <= n; k++) for (const [what, change] of Object.entries({ "nobody does anything": null, "it is cancelled": "post.cancel", "its time is taken away": "post.move" } as const)) {
      if (!SWEEP.has(pair++)) continue;
      let deaf = false; const x = await scene(place, { fate: (a) => (deaf && (a.do === "look" || a.do === "find") ? { ...FINE, says: "none" } : FINE) }); for (let i = 0; i < k; i++) await x.w.time.next(x.at + HOUR); deaf = true; const then = x.w.time.now;
      if (change) { const r = await x.s.ask(mikey, change as "post.cancel", { id: x.p.id, ...(change === "post.move" ? { at: null } : {}) }); if (r.ok) x.w.judge.takesBack(x.p.id); }
      await x.w.time.on(10 * MIN); deaf = false; await x.w.time.to(x.at + 3 * HOUR); const wanted = !!x.w.judge.said(x.p.id), t = x.target();
      const why = wanted ? wrong(x, "done") : x.w.judge.wrong[0] ?? (x.w.judge.live.some((l) => l.at > then) && !x.told().length ? `it is out, nobody wants it, and nobody was told (${t.state})` : null); if (why) bad.push(`from step ${k}, ${what}: ${why}`);
    }
    expect(bad).toEqual([]);
  });
});

describe("somebody puts the video there with their phone, and writes it down in the hub", () => {
  for (const place of PLACES) test(place, async () => {
    const n = await steps(place), bad: string[] = []; let stopped = 0;
    for (let k = 0; k <= n; k++) {
      const x = await scene(place); for (let i = 0; i < k; i++) await x.w.time.next(x.at + HOUR); const busy = ["sending", "checking", "done"].includes(x.target().state) || x.w.judge.live.length > 0;
      x.w.judge.byHand(x.v.id, x.a.id); await x.s.must(helper, "post.log", { accountId: x.a.id, videoId: x.v.id, /* Also when ours is out there already: then it is there twice, and they say so. */ again: true }); await x.w.time.on(MIN); const t = x.target(); await x.w.time.to(x.at + 2 * HOUR);
      const why = wrong(x, busy ? "done" : "failed"); if (why) bad.push(`step ${k}: ${why}`); if (busy) continue; stopped++;
      // It says so within the minute, not when the time comes, and trying again says why not.
      if (t.state !== "failed" || !/^This video already went to It on .*\. It was not sent again\.$/.test(t.error ?? "")) bad.push(`step ${k}: a minute later it is ${t.state}: ${t.error}`); if (x.w.judge.boxes.size && [...x.w.judge.boxes.values()].some((b) => b.timer != null)) bad.push(`step ${k}: its time is still on the platform`);
      const r = await x.s.ask(harry, "post.retry", { targetId: x.id }); if (r.ok || !/already went to It.*make a new post/.test(r.message)) bad.push(`step ${k}: it can be tried again without a word`);
    }
    expect(stopped).toBeGreaterThan(2); expect(bad).toEqual([]);
  });
  test("one that the hub finds there itself stops it too, but the hub's own upload that somebody made public early doesn't count as another one", async () => {
    const x = await scene("youtube", { in: 2 * HOUR }); await x.w.time.on(30 * MIN); const box = [...x.w.judge.boxes.values()][0]!; expect(box.timer).toBe(x.at);
    x.w.judge.takesBack(x.p.id); x.w.judge.says({ ...seen(x.p), at: x.w.time.now }); expect(x.w.judge.does({ do: "publish", box: box.id }).state).toBe("live"); x.s.engine.do("sync.save", { accountId: x.a.id, posts: [{ externalId: box.id, title: "One of the videos", at: x.w.time.now }] }); x.s.rows("UPDATE published SET videoId=?", x.v.id);
    await x.w.time.on(3 * HOUR); expect(x.target().state).toBe("done"); expect(x.told()).toEqual([]);
    const y = await scene("youtube", { in: 2 * HOUR }); await y.w.time.on(30 * MIN); const found = y.s.engine.do("sync.save", { accountId: y.a.id, posts: [{ externalId: "phone1", title: "Something else", at: y.w.time.now }] }); expect(found.found).toBe(1); y.w.judge.byHand(y.v.id, y.a.id);
    await y.s.must(harry, "published.match", { id: y.s.rows<{ id: string }>("SELECT id FROM published")[0]!.id, videoId: y.v.id }); await y.w.time.on(3 * HOUR); expect(wrong(y, "failed")).toBeNull();
  });
});

test(`bad luck on top of bad luck, ${SWEEP.name}`, async () => {
  const bad: string[] = [], all = Object.values(LUCK); let out = 0, failed = 0;
  for (const seed of SWEEP.seeds(60)) {
    const d = dice(seed), place = d.one(PLACES), rough = d.one([0.3, 0.6, 0.9]), calm = START + d.n(100) * MIN, x = await scene(place, { in: d.one([5 * MIN, 45 * MIN]), fate: (_a, s) => (s.w.time.now < calm && d.may(rough) ? d.one(all) : FINE) });
    while (x.w.time.now < calm + 4 * HOUR) {
      const till = x.w.time.now + d.n(12 * MIN); while (await x.w.time.next(till)); await x.w.time.to(till);
      if (x.w.time.now < calm && d.may(0.3)) { x.s.stop(); await x.w.time.on(d.may(0.2) ? d.n(30 * MIN) : d.n(20 * SEC)); x.s.start(d.may(0.7)); }
      if (x.s.rows("SELECT 1 FROM accounts WHERE state='lost'").length) await x.s.join(harry, place, "It", x.a.id);
    }
    const why = wrong(x, "either"); if (why) bad.push(`${seed} ${place}: ${why}`); if (x.target().state === "done") out++; else failed++;
  }
  process.stderr.write(`luck: ${out} out, ${failed} failed\n`); expect(bad).toEqual([]);
});

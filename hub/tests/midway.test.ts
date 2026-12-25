/**
 * Two rarer things, at every single step of a post on its way out: a second clock that wakes up on the same profile while the first is still busy,
 * and somebody who brings an old copy back in the middle of it. One post, or a person who knows that it didn't go out, and never two.
 */
import { afterEach, describe, expect, test } from "vitest";
import { FINE, HUB, MIN, SEC, seen, SWEEP, type Fate } from "./posting/site";
import { AFTER, BEFORE, HOUR, LUCK, over, PLACES, scene, steps, wrong, type Scene } from "./posting/scene";
import { harry } from "./world";

afterEach(over);
describe(`two clocks at once, ${SWEEP.name}`, () => {
  const TROUBLE = [null, LUCK["did it, and the answer got lost"]!, LUCK["did it and hangs for ever"]!, LUCK["gets the question ten minutes later"]!];
  for (const place of PLACES) test(place, async () => {
    const n = await steps(place), bad: string[] = []; let pair = 0;
    for (let k = 0; k <= n; k++) for (const [i, trouble] of TROUBLE.entries()) {
      if (!SWEEP.has(pair++)) continue;
      let next: Fate | null = null; const x = await scene(place, { fate: () => { const f = next ?? FINE; next = null; return f; } }); for (let j = 0; j < k; j++) await x.w.time.next(x.at + HOUR);
      next = trouble; x.s.twin(); x.s.ring(); await x.w.time.to(x.at + 3 * HOUR); const why = wrong(x, "done"); if (why) bad.push(`a second clock from step ${k}, trouble ${i}: ${why}`);
    }
    expect(bad).toEqual([]);
  });
});

describe(`an old copy is brought back in the middle, ${SWEEP.name}`, () => {
  /** What people do afterwards. */
  const PEOPLE: Record<string, (x: Scene) => Promise<void>> = {
    "nobody does anything": async () => undefined,
    // Reads what the hub says. When that is to look first, they look, and mark it when it is there.
    "Harry reads, looks and says yes again": async (x) => {
      const p = await x.s.must(harry, "post.get", { id: x.p.id }), t = p.targets[0]!, says = [t.error, ...p.problems.map((q) => q.text), ...t.problems.map((q) => q.text)].join(" "), there = x.w.judge.sees(x.v.id, x.a.id), looked = /look on|already went/i.test(says); if (["done", "sending"].includes(p.state)) return;
      if (looked && there) { if (t.state === "failed") await x.s.must(harry, "post.handDone", { targetId: t.id, link: `https://pretend.test/${there.box}` }); return; }
      const late = p.at! < x.w.time.now, r = t.state === "failed" ? await x.s.ask(harry, "post.retry", { targetId: t.id, seen: p.print, ...(late ? { now: true as const } : {}) }) : await x.s.ask(harry, "post.approve", { id: p.id, seen: p.print, ...(late ? { now: true as const } : {}) }); if (r.ok) x.w.judge.says({ ...seen(r.value), looked: looked ? [x.a.id] : [] });
    },
    "Harry says yes without reading": async (x) => { const p = await x.s.must(harry, "post.get", { id: x.p.id }), late = p.at! < x.w.time.now, r = await x.s.ask(harry, "post.approve", { id: p.id, ...(late ? { now: true as const } : {}) }); if (r.ok) x.w.judge.says(seen(r.value)); },
  };
  for (const place of PLACES) test(place, async () => {
    const n = await steps(place), bad: string[] = []; let pair = 0;
    for (let k = 0; k <= n; k++) for (const copy of [BEFORE, AFTER]) for (const [who, then] of Object.entries(PEOPLE)) for (const wait of [5 * SEC, 4 * MIN]) {
      if (!SWEEP.has(pair++)) continue;
      const x = await scene(place); for (let j = 0; j < k; j++) await x.w.time.next(x.at + HOUR); const r = await x.s.space.restore(copy); if (!r.ok) { bad.push(r.message); continue; } await x.s.must(HUB, "people.set", x.s.sheet()); x.w.judge.takesBack(x.p.id);
      await x.w.time.on(wait); await then(x); await x.w.time.on(4 * HOUR); const p = await x.s.must(harry, "post.get", { id: x.p.id }), t = p.targets[0]!, live = x.w.judge.live.length, told = x.s.rows<{ text: string }>("SELECT text FROM events WHERE kind IN ('post_failed','post_unsure','post_back','post_missed') AND text IS NOT NULL").map((e) => e.text);
      const say = (what: string) => bad.push(`step ${k}, the copy from ${copy === BEFORE ? "before" : "after"} the yes, ${wait / SEC} s later ${who}: ${what} (${p.state}, ${t.state}: ${t.error ?? "no words"}; ${live} on the platform; told: ${told.join(" | ") || "nothing"})`);
      if (x.w.judge.wrong.length) say(x.w.judge.wrong[0]!); else if (live > 1) say("it is out twice"); else if (p.state === "approved" || p.state === "sending") say("it hangs"); else if (live && t.state !== "done" && !/look on|already went/i.test([t.error, ...p.problems.map((q) => q.text)].join(" "))) say("it is out, and nobody knows"); else if (!live && t.state === "done") say("it says it is out, and it isn't");
      else if (live && x.w.judge.live[0]!.at <= x.at + MIN && told.some((m) => /nobody said yes/.test(m))) say("it went out in time, and people were told that nobody said yes");
    }
    expect(bad).toEqual([]);
  });
});

/**
 * Somebody changes their mind while a post is on its way out, at every single step of it, up to the very second it goes live.
 * Either the hub says "too late, this is going out right now" and it goes out as it was approved, or the change counts and the old one never shows.
 */
import { afterEach, describe, expect, test } from "vitest";
import { HUB, MIN, seen, Site, SWEEP, world, type World } from "./posting/site";
import { claude, harry, helper, mikey } from "./world";
import type * as T from "../shared/types";
import type { Actor } from "../worker/core/kit";
import type { RuleName } from "../worker/core/areas";

const HOUR = 60 * MIN, START = Date.parse("2026-12-28T10:00:00Z"), PLACES = ["instagram", "youtube", "tiktok"] as const;
let now: World | null = null; afterEach(() => { now?.end(); now = null; });
type Place = (typeof PLACES)[number];
async function scene(place: Place) {
  now?.end(); const w = (now = world(START)), s = await new Site(w, "one", [harry, mikey, helper]).open(), a = await s.join(harry, place, "It"), b = await s.join(harry, "practice", "Practice"); s.rows("DELETE FROM jobs WHERE kind='account.sync'");
  const v = await s.must(harry, "video.create", { kind: "short", title: "One" }); await s.upload(harry, v.id); const at = START + 5 * MIN;
  const p = await s.must(harry, "post.send", { videoId: v.id, at, accounts: [{ accountId: a.id }] }); w.judge.says(seen(p)); const id = p.targets[0]!.id, post = () => s.must(harry, "post.get", { id: p.id });
  /** Does it as this person, and tells the judge what it means: a new yes, no yes any more, or nothing because the hub said no. */
  const does = async (who: Actor, name: RuleName, args: object) => {
    const r = await s.ask(who, name as "post.get", args as never); if (!r.ok) return r.message; const q = await post(), boss = who.via === "site" && who.canApprove;
    if (q.state === "draft" || q.state === "cancelled") w.judge.takesBack(p.id); else if (boss) w.judge.says(seen(q)); return null;
  };
  return { w, s, a, b, v, p, at, id, post, does };
}
type Scene = Awaited<ReturnType<typeof scene>>;
/** Every change, and whether it leaves a yes behind. */
const CHANGES: Record<string, (x: Scene) => Promise<string | null>> = {
  "it is cancelled": (x) => x.does(mikey, "post.cancel", { id: x.p.id }), "the account is left out": (x) => x.does(mikey, "post.handSkip", { targetId: x.id }),
  "Sam changes the words": (x) => x.does(helper, "post.words", { targetId: x.id, words: { caption: "Other words" } }), "Mikey changes the words": (x) => x.does(mikey, "post.words", { targetId: x.id, words: { caption: "Better words" } }), "a chat changes the words": (x) => x.does(claude, "post.words", { targetId: x.id, words: { title: "Other title" } }),
  "Sam moves it": (x) => x.does(helper, "post.move", { id: x.p.id, at: x.at + HOUR }), "Mikey moves it to later": (x) => x.does(mikey, "post.move", { id: x.p.id, at: x.at + HOUR }), "Mikey wants it now": (x) => x.does(mikey, "post.move", { id: x.p.id, now: true }), "Mikey takes its time away": (x) => x.does(mikey, "post.move", { id: x.p.id, at: null }),
  "Sam picks another version": async (x) => { const f = await x.s.upload(helper, x.v.id); return x.does(helper, "post.version", { id: x.p.id, versionId: f.version!.id }); }, "Mikey picks another version": async (x) => { const f = await x.s.upload(mikey, x.v.id); return x.does(mikey, "post.version", { id: x.p.id, versionId: f.version!.id }); },
  "Sam changes the cover": async (x) => { await x.s.upload(helper, x.v.id, "cover"); return x.does(helper, "post.get", { id: x.p.id }); }, "Mikey changes the cover": async (x) => { await x.s.upload(mikey, x.v.id, "cover"); return x.does(mikey, "post.get", { id: x.p.id }); },
  "Sam picks another account": (x) => x.does(helper, "post.accounts", { id: x.p.id, accountIds: [x.b.id] }), "the account is put away": (x) => x.does(harry, "account.archive", { id: x.a.id }), "the video is put away": (x) => x.does(harry, "video.archive", { id: x.v.id }), "the account becomes by hand": (x) => x.does(harry, "account.update", { id: x.a.id, byHand: true }),
  "Harry may not approve any more": async (x) => { x.s.rights.set("u_harry", false); await x.s.must(HUB, "people.set", x.s.sheet()); return null; },
};
function wrong(x: Scene, p: T.PostView): string | null {
  const t = x.s.rows<{ state: string; error: string | null; how: string }>("SELECT t.state,t.error,a.how FROM targets t JOIN accounts a ON a.id=t.accountId WHERE t.id=?", x.id)[0], live = x.w.judge.live, told = x.s.rows<{ text: string }>("SELECT text FROM events WHERE kind='post_failed'").map((e) => e.text);
  const say = (what: string) => `${what} (post ${p.state}, account ${t?.state ?? "gone"}: ${t?.error ?? "no words"}; ${live.length} on the platform; told: ${told.join(" | ") || "nothing"})`;
  if (x.w.judge.wrong.length) return say(x.w.judge.wrong[0]!); if (live.length > 1) return say("it is out twice"); if (["approved", "sending"].includes(p.state) && t?.state !== "hand") return say("it hangs");
  if (t?.state === "done" && !live.length) return say("it says it is out, and it isn't"); if (t?.state !== "done" && live.length && !told.some((m) => /already gone out|may be public now|may have gone out/.test(m))) return say("it is out, and nobody was told"); return null;
}
/** How many things happen from the yes until it is out. Asking the hub would be one more thing each time, so this looks in its tables. */
const steps = async (place: Place) => { const x = await scene(place); let n = 0; while (x.s.rows<{ state: string }>("SELECT state FROM posts")[0]!.state !== "done" && (await x.w.time.next(x.at + HOUR))) n++; return n + 1; };

describe(`at every step, ${SWEEP.name}`, () => {
  for (const place of PLACES) test(place, async () => {
    const n = await steps(place), bad: string[] = [], sum = { late: 0, out: 0, not: 0 }; let pair = 0;
    for (let k = 0; k <= n; k++) for (const [what, change] of Object.entries(CHANGES)) {
      if (!SWEEP.has(pair++)) continue;
      const x = await scene(place); for (let i = 0; i < k; i++) await x.w.time.next(x.at + HOUR); const no = await change(x); await x.w.time.to(x.at + 3 * HOUR); const p = await x.post(), why = wrong(x, p) ?? (no && !/right now|already gone out|has already|post on its way|nothing to skip/i.test(no) ? `it said "${no}"` : no && !x.w.judge.live.length ? `it said "${no}", and then it did not go out` : null);
      if (why) bad.push(`step ${k} of ${n}, ${what}: ${why}`); if (no) sum.late++; else if (x.w.judge.live.length) sum.out++; else sum.not++;
    }
    process.stderr.write(`${place}: ${n} steps, ${JSON.stringify(sum)}\n`); expect(bad).toEqual([]);
  });
});

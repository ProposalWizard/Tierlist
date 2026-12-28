/**
 * The yes is taken away while YouTube is wrong about what it has, or doesn't answer. YouTube puts a video out by itself at the time it was given, so here it is doing
 * nothing that publishes. Three ways to take a yes away, at ten moments around the time, with eight kinds of trouble that last from a minute to three hours: 2,880 scenes.
 * What has to hold in every one: nothing stays up that nobody wants, unless people were told to look there; there are never two; and nobody hears the same thing all day.
 */
import { afterAll, afterEach, describe, expect, it } from "vitest";
import { google } from "../worker/connect/google";
import { harry, helper } from "./world";
import { AT, closeStage, DAY, HOUR, MIN, SEC, stage, type Stage } from "./stage";

type Any = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
let s: Stage; afterAll(closeStage); afterEach(() => { expect(s.leaks()).toEqual([]); expect(s.strayed()).toEqual([]); expect(s.google.oops).toEqual([]); });
type Post = ReturnType<Stage["post"]>;
const ACTS: Record<string, (p: Post) => unknown> = {
  "somebody changes the words": (p) => s.w.as(helper, "post.words", { targetId: p.t().id, words: { caption: "Sam's words." } }),
  "somebody cancels it": (p) => s.w.as(harry, "post.cancel", { id: p.id }),
  "somebody changes the words, and then it gets a new yes for the next day": (p) => { s.w.as(helper, "post.words", { targetId: p.t().id, words: { caption: "Sam's words." } }); s.w.as(harry, "post.move", { id: p.id, day: "2026-12-29", time: "18:00" }); s.w.as(harry, "post.approve", { id: p.id }); },
};
const all = (does: unknown, what = "GET|PUT|POST|DELETE") => ({ next: [{ match: `^(${what}) www.googleapis.com/youtube`, do: does, times: 1e9 }] }), broken = "Internal error encountered.";
/** What YouTube says or does meanwhile. The last four are about what it put out by itself, and count from that moment. */
const YOUTUBE: Record<string, { how: (ms: number) => Any; stays?: true }> = {
  "knows no such video": { how: () => ({ google: { blank: true } }) }, "is down": { how: () => all({ status: 500, body: { error: { code: 500, message: broken, errors: [{ message: broken, domain: "global", reason: "internalError" }] } } }) },
  "does what the hub asks, and the answer is lost": { how: () => all("cut-after", "PUT|DELETE") }, "never gets what the hub asks": { how: () => all("cut-before", "PUT|DELETE") },
  "has it out and says it is private": { how: (ms) => ({ google: { denies: ms, wrong: "private" } }), stays: true }, "has it out and says there is no such video": { how: (ms) => ({ google: { denies: ms, wrong: "gone" } }), stays: true },
  "has it out and says it is broken": { how: (ms) => ({ google: { denies: ms, wrong: "failed" } }), stays: true }, "is late with its own time": { how: (ms) => ({ google: { laggy: ms } }), stays: true },
};
const SCENES = Object.keys(YOUTUBE).flatMap((what) => [100 * MIN, 40 * MIN, 16 * MIN, 12 * MIN, 5 * MIN, MIN, 10 * SEC, SEC, -SEC, -20 * SEC].flatMap((before) => [MIN, 5 * MIN, 14 * MIN, 16 * MIN, 40 * MIN, 3 * HOUR].flatMap((lasts) => [0, 30 * SEC].map((early) => ({ what, before, lasts, early })))));

async function scene(act: string, x: (typeof SCENES)[number]) {
  s = await stage(); const a = await s.join(google), p = s.post({ accounts: [a] }), then = AT - x.before, from = then - x.early, honest = from + x.lasts, trouble = YOUTUBE[x.what]!; let no = "";
  await s.to(from); Object.assign(s.how, trouble.how(x.lasts)); await s.to(then); try { ACTS[act]!(p); } catch (e) { no = (e as Error).message; }
  await s.to(honest); if (!trouble.stays) { s.how.google = {}; s.how.next = []; } await s.pass(); const again = act.includes("new yes") && !no; await s.to(Math.max(AT, honest) + 5 * HOUR); if (again) await s.to(AT + DAY + 5 * HOUR);
  const mine = (Object.values(s.google.videos) as { id: string; status: { privacyStatus: string; publishAt: number | null } }[]).filter((v) => !v.id.startsWith("old")), up = mine.filter((v) => v.status.privacyStatus === "public"), t = p.t(), told = s.told().map((e) => e.text);
  const what = `${act}, ${x.before / SEC} s before its time. YouTube ${x.what} for ${x.lasts / MIN} min${x.early ? ", from half a minute before" : ""}${no ? ` (the hub said no: ${no})` : ""}: ${up.length} up, ${t.state} ${t.error ?? ""} ${JSON.stringify(told)}`;
  // Never two. A post with a new yes for the next day may go out once more, when the first one is gone again.
  expect(up.length, what).toBeLessThanOrEqual(1); expect(s.went.length, what).toBeLessThanOrEqual(again ? 2 : 1);
  // What is up is written down as posted, or people were told to look there. Without a yes it is never written down as posted.
  if (!up.length) expect(t.state, what).not.toBe("done"); else if (t.state !== "done") expect(told.some((l) => /look (there|on )/i.test(l)), what).toBe(true); else if (!again && !no) expect(x.before, what).toBeLessThanOrEqual(0);
  // YouTube was itself again minutes before the time: then it could be stopped, and it was.
  if (!again && !no && x.before > 0 && honest < AT - 3 * MIN) expect(up, what).toEqual([]);
  // The new yes: it is out, or people read why it isn't.
  if (again && !up.length) { expect(t.state, what).toBe("failed"); expect(told.some((l) => l.includes(t.error!)), what).toBe(true); }
  // Nothing still has a time there, and nobody hears the same thing all day.
  expect(mine.filter((v) => v.status.publishAt != null), what).toEqual([]); expect(told.length, what).toBeLessThanOrEqual(4); for (const l of told) expect(told.filter((y) => y === l).length, what).toBeLessThanOrEqual(2);
}
/** SWEEP=full plays them all (six minutes). Otherwise thirty that are far apart. */
const FULL = process.env.SWEEP === "full";
describe(`a yes is taken away while YouTube is wrong or silent, ${FULL ? "every way there is" : "a good mix"}`, () => {
  Object.keys(ACTS).forEach((act, n) => it(act, async () => { for (const [i, x] of SCENES.entries()) if (FULL || (n * SCENES.length + i) % 97 === 10) await scene(act, x); }, 1_500_000));
});

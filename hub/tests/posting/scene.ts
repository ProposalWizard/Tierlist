/** One post on its way out, and what has to be true in the end whatever happened to it. The judge knows what is really there. */
import { expect } from "vitest";
import { FINE, MIN, SEC, seen, Site, world, type Fate, type World } from "./site";
import { harry, helper, mikey } from "../world";

export const BEFORE = "2026-12-26", AFTER = "2026-12-27", HOUR = 60 * MIN, START = Date.parse("2026-12-28T10:00:00Z"), PLACES = ["instagram", "youtube", "tiktok"] as const;
let now: World | null = null;
/** For `afterEach`: the last scene gives its memory back. */
export const over = () => { now?.end(); now = null; };
export type Place = (typeof PLACES)[number];
/** One profile, one account, one video, and a post with a yes for `in` from now. There is a copy from just before the yes, and one from just after it. */
export async function scene(place: Place, o: { in?: number; fate?: World["fate"] } = {}) {
  now?.end(); const w = (now = world(START, { fate: o.fate })), s = await new Site(w, "one", [harry, mikey, helper]).open(), a = await s.join(harry, place, "It"); s.rows("DELETE FROM jobs WHERE kind='account.sync'");
  const v = await s.must(harry, "video.create", { kind: "short", title: "One" }); await s.upload(harry, v.id); const at = START + (o.in ?? 5 * MIN);
  const q = await s.must(harry, "post.prepare", { videoId: v.id, at, accounts: [{ accountId: a.id }] }); s.copy(BEFORE); const p = await s.must(harry, "post.approve", { id: q.id, seen: q.print }); s.copy(AFTER); w.judge.says(seen(p)); const id = p.targets[0]!.id;
  const target = () => s.rows<{ state: string; error: string | null }>("SELECT state,error FROM targets WHERE id=?", id)[0]!, told = () => s.rows<{ text: string }>("SELECT text FROM events WHERE kind='post_failed'").map((e) => e.text);
  return { w, s, a, v, p, at, id, target, told };
}
export type Scene = Awaited<ReturnType<typeof scene>>;
/** What has to be true in the end, whatever happened. Gives a sentence when it isn't. */
export function wrong(x: Scene, must: "done" | "failed" | "either"): string | null {
  const t = x.target(), live = x.w.judge.live.filter((l) => l.box !== "phone").length, told = x.told(), say = (what: string) => `${what} (${t.state}: ${t.error ?? "no words"}; ${live} on the platform; ${told.length} messages)`;
  if (x.w.judge.wrong.length) return say(x.w.judge.wrong[0]!); if (live > 1) return say("it went out twice"); if (t.state !== "done" && t.state !== "failed") return say("it hangs"); if (must !== "either" && t.state !== must) return say(`it should be ${must}`);
  if (t.state === "done" && live !== 1) return say("it says it is out, and it isn't"); if (t.state === "failed" && live && !/look on/i.test(t.error!)) return say("it is out, and nobody knows");
  if (told.length !== (t.state === "failed" ? 1 : 0)) return say("wrong number of messages"); return null;
}
/** How many things happen from the yes until it is out. */
export async function steps(place: Place) { const x = await scene(place); let n = 0; while (x.target().state !== "done" && (await x.w.time.next(x.at + HOUR))) n++; expect(x.target().state).toBe("done"); return n + 1; }

/** Everything that can happen to one request. */
export const LUCK: Record<string, Fate> = {
  "did it, and says it broke": { done: 500, answer: 900, says: 500 }, "broke": { done: null, answer: 900, says: 500 }, "did it, and the answer got lost": { done: 800, answer: null }, "never got the question": { done: null, answer: null },
  "gets the question ten minutes later": { done: 10 * MIN, answer: null }, "answers after ten minutes, and can't be given up": { done: 400, answer: 10 * MIN, deaf: true }, "did it and hangs for ever": { done: 500, answer: null, deaf: true }, "hangs for ever": { done: null, answer: null, deaf: true },
  "signed us out": { done: null, answer: 700, says: 401 }, "did it, and signed us out": { done: 300, answer: 700, says: 401 }, "says no": { done: null, answer: 700, says: "no" },
};

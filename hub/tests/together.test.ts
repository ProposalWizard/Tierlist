/** Holes the long random test found in the rules of posting (./soak.test.ts), each one on its own, and two people at the same post. */
import { describe, expect, it } from "vitest";
import type { Platform } from "../shared/lists";
import type { Account } from "../shared/types";
import { targetDone, targetFailed, targetsOf } from "../worker/core/posts";
import { harry, world } from "./world";

const MIN = 60_000, HOUR = 60 * MIN;
function ready(platforms: Platform[]) {
  const w = world(), a = Object.fromEntries(platforms.map((p) => {
    const row = w.as(harry, "account.add", { platform: p, name: `My ${p}` }); if (row.how === "own" || row.how === "service") w.hub("account.joined", { id: row.id, platform: p, how: row.how, externalId: `x-${p}`, name: row.name, personId: harry.personId, sealed: "x" }); return [p, row];
  })) as unknown as Record<Platform, Account>;
  const v = w.as(harry, "video.create", { title: "Real Madrid 2018", words: { caption: "Who is still there?" } }); w.upload(harry, v.id);
  const on = (ps: Platform[]) => ps.map((p) => ({ accountId: a[p].id })), get = (id: string) => w.as(harry, "post.get", { id }), target = (id: string, p: Platform) => w.in((c) => targetsOf(c, id).find((t) => t.accountId === a[p].id)!), jobs = (kind: string) => w.jobs().filter((j) => j.kind === kind).map((j) => j.key);
  const out = (id: string, p: Platform) => w.in((c) => targetDone(c, target(id, p), { externalId: `${p}-${id}`, link: `https://example.com/${p}/${id}`, at: c.now, source: "hub" })), fail = (id: string, p: Platform) => w.in((c) => targetFailed(c, target(id, p), "It said no."));
  return { w, a, v, on, get, target, jobs, out, fail };
}

describe("one account marked as posted by hand", () => {
  it("on a post nobody approved: the others are not approved with it, and nothing hangs", () => {
    const { w, v, on, get, target, jobs } = ready(["instagram", "facebook_profile"]), p = w.as(harry, "post.prepare", { videoId: v.id, at: w.clock.now + HOUR, accounts: on(["instagram", "facebook_profile"]) });
    w.as(harry, "post.handDone", { targetId: target(p.id, "facebook_profile").id });
    expect(get(p.id)).toMatchObject({ state: "draft", approvedBy: null }); expect(target(p.id, "facebook_profile").state).toBe("done"); expect(jobs("post.missed")).toEqual([p.id]); expect(jobs("post.step")).toEqual([]);
    w.as(harry, "post.approve", { id: p.id }); expect(get(p.id)).toMatchObject({ state: "approved", approvedBy: "u_harry" }); expect(jobs("post.step")).toEqual([target(p.id, "instagram").id]);
  });
  it("the only one left: then the whole post is out", () => { const { w, v, on, get, target } = ready(["facebook_profile"]), p = w.as(harry, "post.prepare", { videoId: v.id, accounts: on(["facebook_profile"]) }); w.as(harry, "post.handDone", { targetId: target(p.id, "facebook_profile").id }); expect(get(p.id)).toMatchObject({ state: "done", approvedBy: "u_harry" }); });
});

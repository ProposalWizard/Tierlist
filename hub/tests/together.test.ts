/** Holes the long random test found in the rules of posting (./soak.test.ts), each one on its own, and two people at the same post. */
import { describe, expect, it, vi } from "vitest";
import type { Platform } from "../shared/lists";
import type { Account } from "../shared/types";
import { migrate, run, within } from "../worker/core/areas";
import { MIGRATIONS } from "../worker/core/schema";
import { afterRestore, beforeRestore, pack, unpack } from "../worker/core/copies";
import { postMissed, settle, targetDone, targetFailed, targetsOf } from "../worker/core/posts";
import { HUB } from "../worker/core/kit";
import { harry, helper, world } from "./world";

const HOUR = 3_600_000;
function ready(platforms: Platform[]) {
  const w = world(), a = Object.fromEntries(platforms.map((p) => {
    const row = w.as(harry, "account.add", { platform: p, name: `My ${p}` }); if (row.how === "own" || row.how === "service") w.hub("account.joined", { id: row.id, platform: p, how: row.how, externalId: `x-${p}`, name: row.name, personId: harry.personId, sealed: "x" }); return [p, row];
  })) as unknown as Record<Platform, Account>;
  const v = w.as(harry, "video.create", { title: "Real Madrid 2018", words: { caption: "Who is still there?" } }); w.upload(harry, v.id);
  const on = (ps: Platform[]) => ps.map((p) => ({ accountId: a[p].id })), get = (id: string) => w.as(harry, "post.get", { id }), target = (id: string, p: Platform) => w.in((c) => targetsOf(c, id).find((t) => t.accountId === a[p].id)!), jobs = (kind: string) => w.jobs().filter((j) => j.kind === kind).map((j) => j.key);
  const out = (id: string, p: Platform) => w.in((c) => targetDone(c, target(id, p), { externalId: `${p}-${id}`, link: `https://example.com/${p}/${id}`, at: c.now, source: "hub" })), fail = (id: string, p: Platform) => w.in((c) => targetFailed(c, target(id, p), "It said no."));
  return { w, a, v, on, get, target, jobs, out, fail };
}

describe("the same video on the same account through two posts", () => {
  /** It failed on Instagram, and before anyone tried again it went there with another post. */
  const twice = () => { const r = ready(["instagram", "facebook_profile"]), { w, v, on, out, fail } = r, now = () => w.clock.now, one = w.as(harry, "post.send", { videoId: v.id, at: now(), accounts: on(["instagram"]) }); fail(one.id, "instagram"); const two = w.as(harry, "post.send", { videoId: v.id, at: now(), accounts: on(["instagram"]) }); return { ...r, one, two, out: () => out(two.id, "instagram") }; };
  it("trying the failed one again says so, on its way or out already, and doesn't send it", () => {
    const { w, one, target, jobs, out } = twice(), again = (more: object = {}) => w.as(harry, "post.retry", { targetId: target(one.id, "instagram").id, ...more });
    expect(() => again()).toThrow(/already set to go to My instagram.*make a new post/); out(); expect(() => again()).toThrow(/already went to My instagram/); expect(() => again({ all: true })).toThrow(/already went/); expect(() => again({ at: w.clock.now + HOUR })).toThrow(/already went/); expect(jobs("post.step")).toEqual([]);
  });
  it("a new yes for the failed one asks too, and sends it when they say \"post it again\"", () => {
    const { w, one, out, get, target } = twice(); out(); const yes = (more: object = {}) => w.as(harry, "post.approve", { id: one.id, at: w.clock.now + HOUR, ...more }); expect(() => yes()).toThrow(/already went to My instagram/); expect(get(one.id).state).toBe("failed"); yes({ repeatOk: true }); expect(get(target(one.id, "instagram").postId)).toMatchObject({ state: "approved", repeatOk: true });
  });
  it("a new post after a try that may have gone out anyway says to look there first, until somebody says how that one ended", () => {
    const { w, v, on, target } = ready(["instagram"]), first = w.as(harry, "post.send", { videoId: v.id, at: w.clock.now, accounts: on(["instagram"]) }), t = target(first.id, "instagram"), again = (more: object = {}) => w.as(harry, "post.send", { videoId: v.id, at: w.clock.now + HOUR, accounts: on(["instagram"]), ...more });
    w.in((c) => targetFailed(c, t, "Instagram didn't answer. It may have gone out anyway, so look on My instagram before you try again.")); expect(() => again()).toThrow(/may have gone out anyway, so look there first.*post it again/);
    for (const says of ["Instagram has not said for two whole days whether it went out. Look on My instagram before you try again.", "This was on its way out when the copy was made. Look on the account first, then mark it as posted or try again."]) { w.db.run("UPDATE targets SET error=? WHERE id=?", says, t.id); expect(() => again()).toThrow(/look there first/); } expect(again({ repeatOk: true }).state).toBe("approved");
    const r = ready(["instagram"]), one = r.w.as(harry, "post.send", { videoId: r.v.id, at: r.w.clock.now, accounts: r.on(["instagram"]) }); r.w.in((c) => targetFailed(c, r.target(one.id, "instagram"), "It may have gone out anyway, so look on My instagram before you try again.")); r.w.as(harry, "post.handSkip", { targetId: one.targets[0]!.id }); expect(r.w.as(harry, "post.send", { videoId: r.v.id, at: r.w.clock.now + HOUR, accounts: r.on(["instagram"]) }).state).toBe("approved");
  });
  it("an account that was left out of the post doesn't ask for \"post it again\" any more", () => {
    const { w, v, on, out, target, get } = ready(["instagram", "facebook_profile"]), first = w.as(harry, "post.send", { videoId: v.id, at: w.clock.now, accounts: on(["instagram"]) }); out(first.id, "instagram");
    const p = w.as(harry, "post.prepare", { videoId: v.id, at: w.clock.now + HOUR, accounts: on(["instagram", "facebook_profile"]) }); expect(() => w.as(harry, "post.approve", { id: p.id })).toThrow(/post it again/);
    w.as(harry, "post.handSkip", { targetId: target(p.id, "instagram").id }); expect(get(p.id).problems.filter((x) => x.level === "stop")).toEqual([]); expect(w.as(harry, "post.approve", { id: p.id })).toMatchObject({ state: "approved", repeatOk: false });
  });
});

describe("a yes that would come to nothing", () => {
  it("is refused when every account was taken out: before, the post was cancelled without a word", () => {
    const { w, v, on, target } = ready(["instagram"]), p = w.as(harry, "post.prepare", { videoId: v.id, at: w.clock.now + HOUR, accounts: on(["instagram"]) }); w.as(harry, "post.handSkip", { targetId: target(p.id, "instagram").id }); expect(() => w.as(harry, "post.approve", { id: p.id })).toThrow(/Pick at least one account/); expect(w.as(harry, "post.get", { id: p.id }).state).toBe("draft");
  });
  it("is refused for an account that was put away, also one that is posted to by hand", () => { const { w, v, a, on } = ready(["facebook_profile"]), p = w.as(harry, "post.prepare", { videoId: v.id, at: w.clock.now + HOUR, accounts: on(["facebook_profile"]) }); w.as(harry, "account.archive", { id: a.facebook_profile.id }); expect(() => w.as(harry, "post.approve", { id: p.id })).toThrow(/My facebook_profile was put away/); });
  it("a cancelled post whose version was removed doesn't take the video's whole page with it", () => {
    const { w, v, on } = ready(["instagram"]), p = w.as(harry, "post.prepare", { videoId: v.id, accounts: on(["instagram"]) }); w.upload(harry, v.id); w.as(harry, "post.cancel", { id: p.id }); w.as(harry, "version.remove", { id: p.versionId }); expect(w.as(harry, "video.get", { id: v.id }).video.id).toBe(v.id); expect(w.as(harry, "post.get", { id: p.id })).toMatchObject({ state: "cancelled", files: [] });
  });
});

describe("a profile brought back from its copy of last night", () => {
  const back = (r: ReturnType<typeof ready>, copy: Uint8Array) => r.w.in((c) => { const was = beforeRestore(c.db); unpack(c.db, copy); return afterRestore(c, "2026-12-27", was); });
  it("remembers what went out since, also from a post the copy doesn't know: the same video asks before it goes there again", () => {
    const r = ready(["instagram"]), { w, v, on, out } = r, copy = pack(w.db), p = w.as(harry, "post.send", { videoId: v.id, at: w.clock.now, accounts: on(["instagram"]) }); out(p.id, "instagram"); back(r, copy); back(r, copy);
    expect(w.as(harry, "posts.list", {})).toEqual([]); expect(w.db.all("SELECT videoId FROM published")).toEqual([{ videoId: v.id }]); expect(() => w.as(harry, "post.send", { videoId: v.id, at: w.clock.now, accounts: on(["instagram"]) })).toThrow(/already went to My instagram/);
  });
  it("a draft in it still says when its time goes by without a yes, once, and the numbers go on being read", () => {
    const r = ready(["instagram"]), { w, v, on, jobs, a } = r, old = w.as(harry, "post.prepare", { videoId: v.id, at: w.clock.now + HOUR, accounts: on(["instagram"]) }); w.clock.now += 2 * HOUR; w.in((c) => postMissed(c, old.id));
    const p = w.as(harry, "post.prepare", { videoId: v.id, at: w.clock.now + HOUR, accounts: on(["instagram"]) }), copy = pack(w.db); w.clock.now += 5 * HOUR; back(r, copy); expect(jobs("post.missed")).toEqual([p.id]); expect(jobs("account.sync")).toEqual([a.instagram.id]);
  });
  it("what was being sent this very minute keeps being looked at, and is never sent again without a new yes", () => {
    const r = ready(["tiktok"]), { w, v, on, get, target, jobs } = r, p = w.as(harry, "post.prepare", { videoId: v.id, at: w.clock.now + 60_000, accounts: on(["tiktok"]) }), copy = pack(w.db); w.as(harry, "post.approve", { id: p.id });
    for (const old of [copy, pack(w.db)]) {
      w.in((c) => { c.t.targets.patch(target(p.id, "tiktok").id, { state: "checking", step: { asked: 1 } }); settle(c, p.id); }); back(r, old);
      expect(target(p.id, "tiktok")).toMatchObject({ state: "checking", step: { asked: 1 } }); expect(jobs("post.step")).toEqual([target(p.id, "tiktok").id]); expect(get(p.id)).toMatchObject({ state: "draft", approvedBy: null });
    }
  });
  it("what was going out when the copy was made is a message on the phones, not only a red line somewhere", () => {
    const r = ready(["instagram"]), { w, v, on, get, target } = r, p = w.as(harry, "post.send", { videoId: v.id, at: w.clock.now, accounts: on(["instagram"]) }); w.in((c) => { c.t.targets.patch(target(p.id, "instagram").id, { state: "sending" }); settle(c, p.id); });
    const copy = pack(w.db); w.clock.now += 9 * HOUR; w.events.length = 0; back(r, copy); expect(get(p.id)).toMatchObject({ state: "failed" }); expect(target(p.id, "instagram").error).toMatch(/Look on the account first/); expect(w.events.filter((e) => e === "post_failed")).toHaveLength(1);
  });
  it("into a hub that has lost everything: what may have gone out since is never sent again without somebody looking first", () => {
    const r = ready(["instagram", "youtube"]), { w, v, a } = r, at = (hours: number, p: Platform) => w.as(harry, "post.send", { videoId: v.id, at: w.clock.now + hours * HOUR, accounts: r.on([p]), repeatOk: true }), out = at(5, "instagram"), later = at(11, "instagram"), timer = at(11, "youtube"), copy = pack(w.db);
    // Nine hours on. The first one's time went by, the second starts forty minutes before its time, and YouTube has had the third for an hour, with a timer.
    const n = ready([]).w; n.clock.now = w.clock.now + 9 * HOUR; n.events.length = 0; n.in((c) => { const was = beforeRestore(c.db); unpack(c.db, copy); return afterRestore(c, "2026-12-27", was); });
    const now = (id: string) => n.as(harry, "post.get", { id }); for (const p of [out, timer]) { expect(now(p.id)).toMatchObject({ state: "failed" }); expect(now(p.id).targets[0]!.error).toMatch(/can't know whether this went out. Look on the account first/); }
    expect(now(later.id)).toMatchObject({ state: "draft", approvedBy: null }); expect(n.events.filter((e) => e === "post_failed")).toHaveLength(2); expect(n.jobs().filter((j) => j.kind === "post.step")).toEqual([]);
    expect(() => n.as(harry, "post.retry", { targetId: now(out.id).targets[0]!.id })).toThrow(); expect(() => n.as(harry, "post.send", { videoId: v.id, at: n.clock.now + HOUR, accounts: [{ accountId: a.instagram.id }] })).toThrow(/look there first/);
  });
  it("from before the last change to the tables: the hub still starts afterwards", () => {
    const { w } = ready(["instagram"]), copy = pack(w.db); MIGRATIONS.push("ALTER TABLE videos ADD COLUMN later TEXT"); try { migrate(w.db); unpack(w.db, copy); expect(() => migrate(w.db)).not.toThrow(); expect(w.as(harry, "videos.list", {})).toBeTruthy(); } finally { MIGRATIONS.pop(); }
  });
  it("comes back even when what is there now can't be read any more", () => { const r = ready(["instagram"]), { w } = r, copy = pack(w.db), warn = vi.spyOn(console, "warn").mockImplementation(() => undefined); w.db.run("INSERT INTO targets (id,postId,accountId,words,state,step,changedAt) VALUES ('t1','s1','a1','{','ready','{',1)"); expect(() => back(r, copy)).not.toThrow(); expect(warn).toHaveBeenCalled(); warn.mockRestore(); expect(w.db.all("SELECT id FROM targets")).toEqual([]); });
});

describe("a page somebody else has open", () => {
  it("hears that a post went back for a new yes, and how one ended that has no yes any more", () => {
    const { w, v, on, get, target, fail } = ready(["instagram"]), p = w.as(harry, "post.send", { videoId: v.id, at: w.clock.now, accounts: on(["instagram"]) }), t = () => target(p.id, "instagram"); fail(p.id, "instagram"); w.as(helper, "post.words", { targetId: t().id, words: { caption: "Other" } });
    const moved = run(w.db, harry, w.out, "post.move", { id: p.id, at: w.clock.now + HOUR }); expect(moved.result.state).toBe("draft"); expect(moved.changed).toContain("posts");
    // It was still running somewhere when the yes went away.
    const x = t(), ended = within(w.db, HUB, w.out, (c) => targetFailed(c, x, "It said no.")); expect(get(p.id).state).toBe("draft"); expect(t().state).toBe("failed"); expect(ended.changed).toContain("posts");
  });
});

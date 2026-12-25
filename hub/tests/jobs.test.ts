/** Every key has a job. These hold each job's own sentence (shared/jobs.ts) to what the rules really allow. */
import { describe, expect, it } from "vitest";
import { JOB_WORDS, KEY_JOBS, KEY_JOB_IDS, keyJob, onlyFor, type KeyJobId } from "../shared/jobs";
import { RULES, type RuleName } from "../worker/core/areas";
import type { Actor } from "../worker/core/kit";
import { claude, harry, world } from "./world";

const bot = (job: KeyJobId, canApprove = false): Actor => ({ ...claude, via: "bot", label: "The bot", only: onlyFor(job), canApprove });
const names = Object.keys(RULES) as RuleName[], posts = names.filter((n) => n.startsWith("post.") || n.startsWith("published."));
const ready = () => { const w = world(), v = w.as(harry, "video.create", { title: "Real Madrid 2018", script: "One" }); w.upload(harry, v.id); return { w, v }; };

describe("jobs for keys", () => {
  it("name only things that exist and that a key may ever do", () => {
    for (const id of KEY_JOB_IDS) { const j = keyJob(id);
      for (const n of j.may ?? []) { if ((JOB_WORDS as readonly string[]).includes(n)) continue; const d = RULES[n as RuleName]; expect(d, `${id}: ${n}`).toBeTruthy(); expect(d.type, `${id}: ${n}`).toBe("action"); expect((d.opts as { site?: true; hub?: true }).site ?? (d.opts as { hub?: true }).hub, `${id}: ${n}`).toBeUndefined(); }
      for (const n of j.asks ?? []) expect(RULES[n as RuleName]?.type, `${id}: ${n}`).toBe("query");
    }
  });
  it("every bot can look at its profile, apart from the browser button", () => {
    const { w, v } = ready(); for (const id of KEY_JOB_IDS) { if (id === "button") { expect(() => w.as(bot(id), "videos.list", {})).toThrow(/isn't allowed/); continue; } expect(JSON.stringify(w.as(bot(id), "video.get", { id: v.id }))).toContain("Real Madrid 2018"); expect(w.as(bot(id), "today", {})).toBeTruthy(); }
  });
  it("only the posting job touches posts, and only a passed-on yes sends one. The video maker writes down what a person posted already", () => {
    for (const id of KEY_JOB_IDS) { const only = onlyFor(id); if (!only || id === "social") continue; for (const n of posts) if (id !== "maker" || !["post.log", "post.handDone", "published.link", "published.match", "published.numbers"].includes(n)) expect(only, `${id}: ${n}`).not.toContain(n); expect(KEY_JOBS[id].yes, id).toBe(false); }
    const { w } = ready(); expect(() => w.as(bot("social"), "post.approve", { id: "pabcdefgh" } as never)).toThrow(/A person has to say yes/); expect(() => w.as(bot("social", true), "post.approve", { id: "pabcdefgh" } as never)).toThrow(/gone/);
  });
  it("the game and looking-around bots add ideas and pages, but can't change a video", () => {
    const { w, v } = ready();
    for (const id of ["game", "scout"] as const) {
      expect(w.as(bot(id), "video.create", { title: "The new header engine" }).title).toBe("The new header engine"); expect(w.as(bot(id), "doc.save", { title: "This week in the game", body: "Headers are in." }).kind).toBe("page"); w.as(bot(id), "note.add", { videoId: v.id, text: "This is live in the game now." });
      expect(() => w.as(bot(id), "video.update", { id: v.id, title: "Mine now" })).toThrow(/can only change an idea it brought itself/); expect(() => w.as(bot(id), "doc.save", { videoId: v.id, body: "Mine now" })).toThrow(/can write pages, not a video's script/); const d = w.as(harry, "doc.get", { videoId: v.id })!; expect(() => w.as(bot(id), "doc.save", { id: d.id, body: "Mine now", rev: d.rev })).toThrow(/can write pages/);
      expect(() => w.as(bot(id), "file.start", { name: "a.mp4", type: "video/mp4", bytes: 5, what: { to: "version", videoId: v.id } })).toThrow(id === "game" ? /can hand over a clip .* can't send a version/ : /isn't allowed/);
    }
  });
  it("the video maker writes scripts and uploads, and can't post", () => {
    const { w, v } = ready(), m = bot("maker"), d = w.as(m, "doc.get", { videoId: v.id })!; expect(w.as(m, "doc.save", { videoId: v.id, body: "Two", rev: d.rev }).body).toBe("Two"); expect(w.as(m, "file.start", { name: "a.mp4", type: "video/mp4", bytes: 5, what: { to: "version", videoId: v.id } }).state).toBe("uploading"); for (const n of ["post.prepare", "post.move", "post.accounts", "post.words", "post.version", "post.cancel", "post.retry", "post.handSkip", "post.approve", "version.approve", "published.remove"] as const) expect(() => w.as(m, n, {} as never), n).toThrow(/isn't allowed|Only a person/);
    // Ticking off by hand is no way round the yes.
    const a = w.as(harry, "account.add", { platform: "facebook_profile", name: "By hand", byHand: true }), p = w.as(harry, "post.prepare", { videoId: v.id, accounts: [{ accountId: a.id }] }); expect(() => w.as(m, "post.handDone", { targetId: p.targets[0]!.id })).toThrow("This post hasn't been approved yet."); expect(w.as(harry, "post.get", { id: p.id }).state).toBe("draft");
  });
  it("the posting job can't touch scripts or whiteboards", () => { const { w, v } = ready(); expect(() => w.as(bot("social"), "doc.save", { videoId: v.id, body: "x" })).toThrow(/isn't allowed/); expect(() => w.as(bot("social"), "board.open", { videoId: v.id } as never)).toThrow(/isn't allowed/); expect(w.as(bot("social"), "video.update", { id: v.id, planDate: "2027-01-02" }).planDate).toBe("2027-01-02"); });
  it("only looks means only looks", () => { const { w } = ready(); for (const n of names) if (RULES[n].type === "action") expect(() => w.as(bot("look"), n, {} as never), n).toThrow(/isn't allowed|Only the hub|Only a person/); });
  it("the browser button only adds files to the swipe file", () => { const { w, v } = ready(); expect(() => w.as(bot("button"), "file.start", { name: "a.mp4", type: "video/mp4", bytes: 5, what: { to: "version", videoId: v.id } })).toThrow(/only add files to the swipe file/); });
});

import { tick, type EngineApi } from "../../lib/publish/engine";
import { videoPost, postVideoToDiscord } from "../../lib/publish/discordVideo";
import type { PublishPost } from "../../lib/publish/types";

/** Harry, 28 Nov 2026 (closed beta step 5): a public YouTube upload tells Discord once; private ones don't; no setting → nothing. */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

const post = (id: string): PublishPost => ({
  id, space: "kib", video_key: "v.mp4", title: "Wave 4 is open", captions: { youtube: "c" }, platforms: ["youtube"],
  scheduled_at: "2026-11-28T10:00:00Z", status: "scheduled" as PublishPost["status"], results: {}, attempts: 0,
  created_by: "x", created_at: "2026-11-28T09:00:00Z", updated_at: "2026-11-28T09:00:00Z",
});

async function run(privacy: string | undefined, withHook: boolean) {
  const told: string[] = [];
  const api = {
    now: () => new Date("2026-11-28T10:05:00Z"),
    due: async () => [post("p1")],
    recent: async () => [],
    save: async () => {},
    video: async () => ({ url: "https://x/v.mp4", size: 1, type: "video/mp4" }),
    youtubeUpload: async () => ({ id: "yt1", link: "https://youtu.be/yt1", privacy }),
    stats: async () => ({}),
    ...(withHook ? { youtubeLive: async (_p: PublishPost, link: string) => { told.push(link); } } : {}),
  } as unknown as EngineApi;
  const report = await tick(api);
  return { told, report };
}

const pub = await run("public", true);
check(pub.told.length === 1 && pub.told[0] === "https://youtu.be/yt1", "public upload → told once with the link");
check(pub.report.moved[0]?.stage === "done", "the post itself is done");
const priv = await run("private", true);
check(priv.told.length === 0, "private upload → not told");
const none = await run("public", false);
check(none.report.moved[0]?.stage === "done", "without the hook nothing changes (Mikey's engine as before)");

// A throwing hook never fails the post.
{
  const api = {
    now: () => new Date(), due: async () => [post("p2")], recent: async () => [], save: async () => {},
    video: async () => ({ url: "u", size: 1, type: "video/mp4" }),
    youtubeUpload: async () => ({ id: "y", link: "https://youtu.be/y", privacy: "public" }),
    stats: async () => ({}),
    youtubeLive: async () => { throw new Error("discord down"); },
  } as unknown as EngineApi;
  const r = await tick(api);
  check(r.moved[0]?.stage === "done" && !r.moved[0]?.note, "a Discord failure never fails the YouTube post");
}

const v = videoPost("  New   short ", "https://youtu.be/a");
check(v.content.includes("New short") && v.content.includes("https://youtu.be/a") && v.allowed_mentions.parse.length === 0, "video post words, no pings");
check((await postVideoToDiscord("t", "https://youtu.be/a", "football")) === "skipped", "Mikey's football space is never posted");
delete process.env.DISCORD_VIDEO_WEBHOOK; delete process.env.DISCORD_BOT_TOKEN;
check((await postVideoToDiscord("t", "https://youtu.be/a", "kib")) === "skipped", "no webhook and no token → nothing");

if (problems.length) { console.error(`betaDiscordPosts: ${problems.length} problem(s)\n - ${problems.join("\n - ")}`); process.exit(1); }
console.log("betaDiscordPosts: all checks passed");

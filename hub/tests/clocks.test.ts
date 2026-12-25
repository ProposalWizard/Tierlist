import { afterEach, expect, test } from "vitest";
import { harry, mikey, helper } from "./world";
import { Site, seen, world, MIN, type World } from "./posting/site";

let w: World; afterEach(() => w.end());
test("smoke", async () => {
  w = world(Date.parse("2026-12-28T10:00:00Z")); const s = await new Site(w, "one", [harry, mikey, helper]).open();
  const ig = await s.join(harry, "instagram", "Insta"), tt = await s.join(harry, "tiktok", "Tik"), yt = await s.join(harry, "youtube", "Tube");
  const v = await s.must(harry, "video.create", { kind: "short", title: "One" }); await s.upload(harry, v.id);
  const p = await s.must(harry, "post.send", { videoId: v.id, at: w.time.now + 60 * MIN, accounts: [ig, tt, yt].map((a) => ({ accountId: a.id })) }); w.judge.says(seen(p));
  await w.time.on(65 * MIN); const q = await s.must(harry, "post.get", { id: p.id });
  console.log(w.log.join("\n")); console.log(q.state, q.targets.map((t) => `${t.account.name} ${t.state} ${t.link}`)); expect(w.judge.wrong).toEqual([]); expect(w.judge.live).toHaveLength(3);
});

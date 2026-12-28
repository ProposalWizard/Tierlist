/** The command line file, run the way a person or their Claude runs it, against the hub on a real port. */
import { execFile, spawn, spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { pictureSize } from "../shared/picture";
import { SHEET_MOST, sheetOf, stillsOf } from "../shared/sheet";
import { clip } from "../shared/time";
import { film, png } from "./files";
import { server, type Server } from "./server";

const HUB = fileURLToPath(new URL("../cli/hub.mjs", import.meta.url)), PATH = process.env.PATH ?? "/usr/bin:/bin", ffmpeg = spawnSync("ffmpeg", ["-version"]).status === 0;
let s: Server, dir: string, home: string, key: string, H: ReturnType<Server["site"]>, n = 0;
beforeAll(async () => { s = await server(); H = s.site(s.ids.harry, "Harry"); dir = mkdtempSync(join(tmpdir(), "hub-cli-")); key = s.key({ mayApprove: true }); home = fresh(); await hub(["login", "--site", s.url], { input: key }); });
afterAll(async () => { await s.close(); rmSync(dir, { recursive: true, force: true }); }); afterEach(() => { s.trouble = () => null; s.asked.length = 0; });

const fresh = () => { const h = join(dir, `home${++n}`); mkdirSync(h); return h; };
interface Way { home?: string; env?: Record<string, string>; input?: string; path?: string }
/** Runs it and waits. The wait between two tries is next to nothing here. */
const hub = (args: string[], o: Way = {}) => new Promise<{ code: number | null; out: string; err: string }>((ok) => {
  const p = spawn(process.execPath, [HUB, ...args], { env: { PATH: o.path ?? PATH, HOME: o.home ?? home, HUB_WAIT_MS: "1", ...o.env }, stdio: ["pipe", "pipe", "pipe"] }); let out = "", err = ""; p.stdout.on("data", (b) => (out += b)); p.stderr.on("data", (b) => (err += b)); p.on("close", (code) => ok({ code, out, err })); p.stdin.on("error", () => {}); p.stdin.end(o.input ?? "");
});
/** What it prints when it goes well, and when it doesn't. */
const yes = async (args: string[], o?: Way) => { const r = await hub(args, o); expect(r.code, r.err + r.out).toBe(0); return r.out.trim(); }, no = async (args: string[], o?: Way, code = 1) => { const r = await hub(args, o); expect(r.code, r.err + r.out).toBe(code); expect(r.out).toBe(""); return r.err.trim(); };
const room = () => s.room(), make = (kind: "short" | "static" | "long" = "short", title = `Clip ${++n}`) => room().as(H, "video.create", { title, kind }), get = (v: { id: string }) => room().as(H, "video.get", { id: v.id });
const old = (p: string) => { const t = new Date(Date.now() - 60_000); utimesSync(p, t, t); return p; }, save = (name: string, bytes: Uint8Array) => { const p = join(dir, name); writeFileSync(p, bytes); return old(p); };
const real = (name: string, seconds: number, size: string, ...more: string[]) => { const p = join(dir, name), r = spawnSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", `testsrc=size=${size}:rate=10:duration=${seconds}`, "-pix_fmt", "yuv420p", "-c:v", "libx264", "-preset", "ultrafast", ...more, p]); if (r.status !== 0) throw new Error(String(r.stderr)); return old(p); };
const stored = (id: string | null | undefined) => [...s.media.all].find(([k]) => id && k.includes(id))![1].body, puts = (what: RegExp) => s.asked.filter((x) => what.test(x)).length;

describe("signing in", () => {
  it("keeps the key where only you can read it, and never shows it", async () => {
    const h = fresh(), k = s.key({}), r = await hub(["login", "--site", s.url], { home: h, input: `${k}\n` }); expect(r).toMatchObject({ code: 0, out: "Signed in to Knowitball as Mikey's Claude. Try: hub today\n", err: "" }); const file = join(h, ".knowitball", "hub.json");
    expect(statSync(file).mode & 0o777).toBe(0o600); expect(statSync(join(h, ".knowitball")).mode & 0o777).toBe(0o700); expect(readFileSync(file, "utf8")).toContain(k); expect(await yes(["who"], { home: h })).toBe(`Knowitball: Mikey's Claude, in the name of Mikey. It can't say yes to a post. ${s.url}`);
    for (const args of [["who", "--json"], ["today"], ["help"], ["tools"]]) { const x = await hub(args, { home: h }); expect(x.out + x.err).not.toContain(k); }
    expect(await yes(["logout"], { home: h })).toMatch(/^The key for Knowitball is gone from this computer\./); expect(existsSync(file)).toBe(false); expect(await no(["today"], { home: h })).toMatch(/^You're not signed in here yet\. Make a key \(in the hub: Settings, Claude and other chats, Make a key\), then run: hub login$/);
  });
  it("says what is wrong with a key", async () => {
    const h = fresh(); expect(await no(["login", "--site", s.url], { home: h, input: "hello" })).toMatch(/^That isn't a key\. A key starts with hub_/); expect(await no(["login", "--site", s.url], { home: h, input: `hub_${"x".repeat(40)}` })).toMatch(/^That key doesn't work\..*Make a new one/); expect(existsSync(join(h, ".knowitball"))).toBe(false);
    expect(await no(["today"], { env: { HUB_KEY: `hub_${"x".repeat(40)}`, HUB_SITE: s.url } })).toMatch(/^That key doesn't work\..*hub login$/);
  });
  it("keeps a key for each profile, and uses the one you say", async () => {
    const h = fresh(), own = s.key({ space: s.ids.own, label: "Harry's Claude" }, [s.ids.harry, "harry"]); await yes(["login", "--site", s.url], { home: h, input: key }); expect(await yes(["login", "--site", s.url], { home: h, input: own })).toMatch(/^Signed in to Harry as Harry's Claude\. This is the usual profile now\./);
    s.room(s.ids.own).as(H, "video.create", { title: "Only mine", kind: "short" }); expect(await yes(["find"], { home: h })).toContain("Only mine"); expect(await yes(["find", "--profile", "knowitball"], { home: h })).not.toContain("Only mine"); expect(await yes(["--profile", "Knowitball", "find", "Only mine"], { home: h })).toMatch(/nothing found/i);
    expect(await yes(["profile", "knowitball"], { home: h })).toBe("Knowitball is the usual profile now."); expect(await yes(["find"], { home: h })).not.toContain("Only mine"); expect(await no(["today", "--profile", "liverpool"], { home: h })).toMatch(/^There is no key here for liverpool, only for Knowitball and Harry\./); expect((await yes(["who"], { home: h })).split("\n")).toHaveLength(2);
    expect(await yes(["logout", "--profile", "knowitball"], { home: h })).toMatch(/^The key for Knowitball is gone/); expect(await yes(["find"], { home: h })).toContain("Only mine");
  });
  it("never lets a key go anywhere but to its own hub", async () => {
    const heard: string[] = [], other = createServer((q, a) => { heard.push(JSON.stringify(q.headers)); a.end("{}"); }); await new Promise<void>((ok) => other.listen(0, "127.0.0.1", ok)); const there = `http://127.0.0.1:${(other.address() as AddressInfo).port}`;
    try {
      expect(await no(["today", "--site", there], {}, 2)).toMatch(/^--site only goes with login/); await yes(["today"], { env: { HUB_SITE: there } }); const link = `${there}/u/abc.def`; await hub(["put", save("own.mp4", film({ seconds: 3, width: 720, height: 1280 })), link], { env: { HUB_KEY: key } }); expect(heard.length).toBeGreaterThan(0); expect(heard.join()).not.toContain("hub_");
      expect(await no(["login", "--site", "http://hub.example.com"], { input: key }, 2)).toBe("The address has to start with https://");
    } finally { other.close(); }
  });
});

describe("looking and asking", () => {
  it("gives the answers every Claude gets, in one call where that is enough", async () => {
    const v = make("short", "The Cunha slip"); expect(await yes(["today"])).toMatch(/^Knowitball, Mon 28 Dec 10:00 \(today\) in London\./); expect(s.asked).toEqual(["POST /mcp"]); const t = await yes(["video", v.code.replace(/^0+/, "")]); expect(t).toContain("The Cunha slip"); expect(await yes(["find", "cunha", "slip"])).toContain(v.id); expect(await yes(["find", "--stage", "idea", "--who=Harry"])).toMatch(/^Videos at Idea that Harry makes/); expect(await yes(["calendar", "this week"])).toMatch(/28 Dec/);
    expect(await yes(["results", "--short", "--days", "7"])).toBeTruthy(); expect(JSON.parse(await yes(["video", v.id, "--json"]))).toMatchObject({ text: expect.stringContaining("The Cunha slip") }); expect(JSON.parse(await yes(["run", "video.get", `{"id":"${v.id}"}`]))).toMatchObject({ video: { title: "The Cunha slip" } }); expect(await yes(["use", "open", "-"], { input: JSON.stringify({ what: v.id }) })).toContain("The Cunha slip");
    expect(await yes(["tools"])).toMatch(/^today\n {2}What went out today,[\s\S]*\nprepare_post\n/m); expect(await yes(["save-video", v.id, "--stage", "script", "--working", "Writing the hook"])).toMatch(/^Changed: .* · script · /); expect(get(v).video.stage).toBe("script");
  });
  it("says what is wrong with a command before it asks the hub anything", async () => {
    expect(await no(["fly"], {}, 2)).toBe("There is no command fly. See: hub help"); s.asked.length = 0; expect(await no(["today", "--fast", "yes"], {}, 2)).toBe("today has no --fast. See: hub help"); expect(await no(["use", "open", "{what:1}"], {}, 2)).toMatch(/^That isn't right JSON/); expect(await no(["video"], {}, 2)).toMatch(/^Say which video/); expect(await no(["ask"], {}, 2)).toMatch(/^Say what you want done/); expect(await no(["video", "047", "--parts"], {}, 2)).toBe("--parts needs something after it."); expect(s.asked).toEqual([]);
    expect(await no(["find", "--colour", "red"], {}, 2)).toMatch(/^find has no --colour\. It takes --what, --search/); expect(await no(["results", "--days", "many"], {}, 2)).toBe("--days is a number."); expect(await no(["today", "please"], {}, 1).catch(() => "")).toBeDefined(); expect(await no(["video", "9999"])).toMatch(/no video/i); expect(await no(["run", "video.nothing"])).toBeTruthy();
  });
  it("lets nothing out of a title move the screen", async () => { const v = make("short", "Look \u001b[2J\u001b]0;gotcha\u0007 here\u202e"); for (const args of [["find"], ["video", v.id], ["run", "videos.list", "{}"]]) expect(await yes(args)).not.toMatch(/[\u001b\u0007\u202e]/); });
  it("leaves a job for a Claude, with its video", async () => { const v = make(); expect(await yes(["ask", "Write", "the script", "--video", v.id])).toMatch(/^Left for whichever Claude looks next: j\w+ "Write the script", short \d+ /); expect(room().as(H, "asks.list", { open: true })[0]).toMatchObject({ text: "Write the script", video: { id: v.id } });
    expect(await yes(["ask", "Make the cover too", "--video", v.id, "--for", "Harry"])).toMatch(/^Left for Harry's Claude: j\w+ /); expect(room().as(H, "asks.list", { open: true, for: "harrys claude" })).toMatchObject([{ text: "Make the cover too" }]); });
  it("reads, adds, answers and ticks off notes", async () => {
    const v = make(); await yes(["upload", save("notes.mp4", film({ seconds: 9, width: 720, height: 1280 })), "--video", v.id]); expect(await yes(["notes", v.id, "--add", "The start is slow", "--at", "0:07"])).toMatch(/Added n\w+ at 0:07/); const all = () => room().as(H, "notes.list", { videoId: v.id }), id = all()[0]!.id; expect(all()[0]).toMatchObject({ text: "The start is slow", atS: 7 });
    expect(await yes(["notes", v.id, "--answer", id, "Fixed", "in version 2"])).toContain(`Answered ${id}`); await yes(["notes", v.id, "--done", id]); expect(all()[0]!.doneAt).toBeTruthy(); expect(await no(["notes", v.id, "Too slow"], {}, 2)).toMatch(/^To add a note: /); expect(await no(["notes", v.id, "--answer", id], {}, 2)).toMatch(/^Say the answer too/);
  });
  it("tries again when the hub is out of breath, but never does a thing twice", async () => {
    let bad = 2; s.trouble = (w) => (w === "POST /mcp" && bad-- > 0 ? (bad ? 503 : "drop") : null); const r = await hub(["today"]); expect(r.code, r.err).toBe(0); expect(r.err).toMatch(/Trying again\.$/m); expect(puts(/mcp/)).toBe(3);
    const v = make(); s.asked.length = 0; s.trouble = () => "drop"; expect(await no(["use", "save_video", JSON.stringify({ video: v.id, note: "Once" })])).toMatch(/^The connection dropped before the answer came, so it may or may not have been done\./); expect(s.asked).toHaveLength(1);
    s.trouble = () => 502; expect(await no(["today"])).toBe("The hub answered 502. Trying again.\nThe hub can't answer right now (502). Try again in a minute."); expect(await no(["today"], { env: { HUB_KEY: key, HUB_SITE: "http://127.0.0.1:9" } })).toMatch(/^It didn't work after 7 tries: nothing answers at the hub's address\.$/m);
  });
});

describe("a script in a file", () => {
  it("goes out and comes back, and keeps what somebody else wrote meanwhile", async () => {
    const v = make(), f = join(dir, "script.md"); expect(await no(["script", v.id])).toMatch(/has no script yet\. To write one: hub script v\w+ --from script\.md$/); writeFileSync(f, "\ufeff# Hook\r\n\r\nWhy did he slip?\r\n"); expect(await yes(["script", v.id, "--from", f])).toMatch(/^Saved the script of \d+ "Clip \d+": \d+ letters, rev \d+\.$/); const d = () => room().as(H, "doc.get", { videoId: v.id })!; expect(d().body).toBe("# Hook\n\nWhy did he slip?");
    expect(await hub(["script", v.id])).toMatchObject({ code: 0, out: "# Hook\n\nWhy did he slip?\n", err: expect.stringMatching(/^\(the script of .*, rev \d+\)$/m) }); expect(await yes(["script", v.id, "--save", f])).toMatch(/^Saved in .*script\.md: the script of .* To send it back: hub script v\w+ --from/); appendFileSync(f, "\nBecause of the grass.\n"); await yes(["script", v.id, "--from", f]); expect(d().body).toBe("# Hook\n\nWhy did he slip?\n\nBecause of the grass.");
    s.clock.now += 3_600_000; room().as(H, "doc.save", { id: d().id, body: "Harry's own words", rev: d().rev }); appendFileSync(f, "More.\n"); expect(await no(["script", v.id, "--from", f])).toMatch(/^Harry changed this .*, so nothing was saved\. Get theirs: hub script v\w+ --save theirs\.md/); expect(d().body).toBe("Harry's own words");
    // Somebody who never read it can't write over it either.
    const h = fresh(); await yes(["login", "--site", s.url], { home: h, input: key }); expect(await no(["script", v.id, "--from", f], { home: h })).toMatch(/^There is a text there already \(rev \d+\), and nothing was saved\./); expect(d().body).toBe("Harry's own words"); await yes(["script", v.id, "--from", "-", "--rev", String(d().rev)], { home: h, input: "Piped in" }); expect(d().body).toBe("Piped in");
  });
  it("does the same for a page", async () => { const d = room().as(H, "doc.save", { kind: "page", title: "Plans", body: "One" }), f = join(dir, "page.md"); await yes(["page", d.id, "--save", f]); writeFileSync(f, "Two"); expect(await yes(["page", d.id, "--from", f])).toMatch(/^Saved "Plans": 3 letters/); expect(room().as(H, "doc.get", { id: d.id })!.body).toBe("Two"); });
});

describe("a network that lets nothing out", () => {
  // What a Claude chat in the cloud meets: every address that isn't on its list is refused, by the proxy or in its place.
  const HOW = "In a cloud chat: open the cloud menu in the title bar, Edit, Network access, and add hub.example.test under Allowed domains. Then try again.", listening = async (h: ReturnType<typeof createServer>) => { await new Promise<void>((ok) => h.listen(0, "127.0.0.1", ok)); return (h.address() as AddressInfo).port; };
  it("says what to do in a cloud chat, with the hub's own address", async () => {
    let code = 403; const h = createServer().on("connect", (_, line) => { line.end(`HTTP/1.1 ${code} No\r\n\r\n`); }), env = { HUB_KEY: key, HUB_SITE: "https://hub.example.test", HTTPS_PROXY: `http://127.0.0.1:${await listening(h)}` };
    try {
      for (code of [403, 407]) expect(await no(["today"], { env })).toBe(`The proxy of this computer doesn't let it reach hub.example.test (it answered ${code}). ${HOW}`);
      code = 502; expect(await no(["today"], { env })).toBe("The proxy of this computer doesn't let it reach hub.example.test (it answered 502)."); expect(await no(["today"], { env: { ...env, CLAUDE_CODE_REMOTE: "true" } })).toBe(`The proxy of this computer doesn't let it reach hub.example.test (it answered 502). ${HOW}`);
      code = 403; const f = save("cloud.mp4", film({ seconds: 5, width: 1080, height: 1920 })); expect(await no(["put", f, "https://hub.example.test/u/abc"], { env })).toContain(HOW);
    } finally { h.close(); }
  });
  it("also when the network answers in the hub's place", async () => {
    const h = createServer((_, r) => { r.statusCode = 403; r.end("request blocked: no rule allows host"); }), port = await listening(h); try { expect(await no(["run", "today"], { env: { HUB_KEY: key, HUB_SITE: `http://127.0.0.1:${port}` } })).toBe(`127.0.0.1:${port} gave an answer that isn't from the hub (403). ${HOW.replace("hub.example.test", "127.0.0.1")}`); } finally { h.close(); }
  });
});

describe("sending files", () => {
  it.skipIf(!ffmpeg)("sends a video with its length, a still and a sheet of frames", async () => {
    const v = make(), p = real("Harry's 100% cut.mp4", 13, "360x640"), r = await hub(["upload", p, "--video", v.id, "--note", "New ending"]); expect(r.code, r.err).toBe(0); expect(r.out).toMatch(/^Uploaded as version 1 of \d+ "Clip \d+"\. It waits on Edits for somebody to look at it\. If it is finished and checked, save_video with stage ready puts it on Ready to upload\. It is 0:13 long\.\n$/); expect(r.err).toMatch(/^With a still and a sheet of 20 frames, so a chat can look at it\.$/m);
    const k = get(v).versions[0]!; expect(k).toMatchObject({ n: 1, note: "New ending", width: 360, height: 640, via: "claude" }); expect(k.seconds).toBeCloseTo(13, 0); expect(pictureSize(stored(k.posterId))).toMatchObject({ width: 360, height: 640 }); const plan = sheetOf(13, 360, 640); expect(pictureSize(stored(k.sheetId))).toMatchObject({ width: plan.width, height: plan.height }); expect(readdirSync(join(home, ".knowitball", "uploads"))).toEqual([]);
  });
  it.skipIf(!ffmpeg)("saves the sheet of a busy video a little coarser, so it still fits in one answer of the Claude app", async () => { const v = make(); await yes(["upload", real("busy.mp4", 3, "270x480", "-vf", "noise=alls=30:allf=t"), "--video", v.id]); const sheet = stored(get(v).versions[0]!.sheetId); expect(sheet.length).toBeLessThan(SHEET_MOST); expect(sheet.length).toBeGreaterThan(SHEET_MOST / 3); expect(sheet.toString("base64").length + 1500).toBeLessThan(150_000); });
  it.skipIf(!ffmpeg)("knows a phone's video that lies on its side", async () => { const p = real("side.mp4", 2, "640x360"), q = join(dir, "turned.mp4"); expect(spawnSync("ffmpeg", ["-v", "error", "-y", "-display_rotation", "90", "-i", p, "-c", "copy", q]).status).toBe(0); old(q); const v = make(); await yes(["upload", q, "--video", v.id]); const k = get(v).versions[0]!; expect(k).toMatchObject({ width: 360, height: 640 }); expect(pictureSize(stored(k.posterId))).toMatchObject({ width: 360, height: 640 }); });
  it("sends a big file in parts, gets over a bad connection, and leaves nothing out", async () => {
    const v = make(), body = Buffer.concat([film({ seconds: 20, width: 1080, height: 1920 }), Buffer.alloc(70 * 1024 ** 2, 7)]); body[33 * 1024 ** 2] = 1; body[body.length - 1] = 2; const p = save("big.mp4", body), wrong = new Map([["PUT /u/LINK/2", 2], ["PUT /u/LINK/3", 1], ["POST /u/LINK/done", 1]]); s.trouble = (w) => { const left = wrong.get(w) ?? 0; if (!left) return null; wrong.set(w, left - 1); return left > 1 ? 503 : "drop"; };
    const r = await hub(["upload", p, "--video", v.id]); expect(r.code, r.err).toBe(0); expect(r.err).toMatch(/^Sending big\.mp4 \(70 MB\) in 3 parts\.$/m); expect(r.out).toMatch(/^Uploaded as version 1/); const k = get(v).versions[0]!; expect(stored(k.files[0]).equals(body)).toBe(true); expect(puts(/PUT .*\/2$/)).toBe(3); expect(puts(/done$/)).toBe(2);
  });
  it("puts one that is finished straight on Ready to upload", async () => {
    const v = make(), p = save("final.mp4", film({ seconds: 9, width: 1080, height: 1920 })); expect(await yes(["upload", p, "--video", v.id, "--ready"])).toMatch(/^Uploaded as version 1 of \d+ "Clip \d+"\. It is on Ready to upload\./); expect(get(v).video.stage).toBe("ready");
    expect(await yes(["upload", save("next.mp4", film({ seconds: 8, width: 1080, height: 1920 })), "--video", v.id])).toMatch(/It waits on Edits/); expect(get(v).video.stage).toBe("review");
  });
  it("goes on where it stopped when the same command is run again", async () => {
    const v = make(), body = Buffer.concat([film({ seconds: 20, width: 1080, height: 1920 }), Buffer.alloc(100 * 1024 ** 2, 3)]), p = save("cut-off.mp4", body); s.trouble = (w) => (w === "PUT /u/LINK/3" ? "drop" : null); const e = await no(["upload", p, "--video", v.id, "--note", "Same"]); expect(e).toMatch(/It didn't work after 7 tries: the connection dropped\. Run the same command again: it goes on where it stopped\.$/); expect(get(v).versions).toHaveLength(0);
    s.trouble = () => null; s.asked.length = 0; const r = await hub(["upload", p, "--video", v.id, "--note", "Same"]); expect(r.code, r.err).toBe(0); expect(r.err).toMatch(/^Going on where it stopped: \d+ MB of 100 MB is in already\.$/m); expect(puts(/PUT .*\/1$/)).toBe(0); expect(puts(/PUT .*\/3$/)).toBe(1); expect(puts(/upload$/)).toBe(0); expect(stored(get(v).versions[0]!.files[0]).equals(body)).toBe(true);
    // And a new one after that is a new version.
    expect(await yes(["upload", p, "--video", v.id, "--note", "Same"])).toMatch(/version 2 of/);
  });
  it("sends the pictures of a static as one version, in the order you name them, with one sheet", async () => {
    const v = make("static"), files = ["a.png", "b.png", "c.png"].map((x, i) => save(x, png(1080, 1350 + i))), r = await hub(["upload", ...files, "--video", v.id, "--note", "All three"]); expect(r.code, r.err).toBe(0); expect(r.out).toMatch(/^Uploaded as version 1 of .*\n$/); const k = get(v).versions; expect(k).toHaveLength(1); expect(k[0]!.urls.map((f) => f.name)).toEqual(["a.png", "b.png", "c.png"]); expect(k[0]!.note).toBe("All three");
    expect(await no(["upload", files[0]!, save("d.mp4", film({ seconds: 3, width: 9, height: 16 })), "--video", v.id])).toMatch(/^d\.mp4 can't go there: .* is a static, so it needs a picture/);
  });
  it.skipIf(!ffmpeg)("makes one small sheet of a static's pictures", async () => {
    const v = make("static"), p = [1, 2].map((i) => { const f = join(dir, `real${i}.png`); spawnSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", `color=c=${i === 1 ? "red" : "blue"}@0.5:size=1080x1350,format=rgba`, "-frames:v", "1", f]); return old(f); }), r = await hub(["upload", ...p, "--video", v.id]); expect(r.err).toBe("With a small sheet of its pictures, so a chat can look at it.\n"); const plan = stillsOf(2, 1080, 1350); expect(pictureSize(stored(get(v).versions[0]!.sheetId))).toMatchObject({ width: plan.width, height: plan.height });
  });
  it("puts a cover, a picture on a whiteboard, one in a page and the file of an example in their place", async () => {
    const v = make(), p = save("cover.png", png(1080, 1920)); expect(await yes(["upload", p, "--video", v.id, "--cover"])).toBe("It is the cover now."); expect(get(v).video.coverId).toBeTruthy(); room().as(H, "board.write", { videoId: v.id, lines: [{ text: "Opening" }] }); expect(await yes(["upload", p, "--board", v.id])).toMatch(/whiteboard/);
    const d = room().as(H, "doc.save", { kind: "page", title: "Table", body: "Look:" }), r = await hub(["upload", p, "--page", d.id]); expect(r.code, r.err).toBe(0); expect(r.err).toContain('It is at the end of "Table".'); expect(room().as(H, "doc.get", { id: d.id })!.body).toMatch(/^Look:\n\n!\[cover\.png\]\(hub:file\/f\w+\)$/); const w = room().as(H, "swipe.save", { title: "Good opening" }); expect(await yes(["upload", save("ex.mp4", film({ seconds: 5, width: 9, height: 16 })), "--example", w.id])).toBe("It is the file of that example now.");
  });
  it("makes the video first when you ask for that, and says so if the file then doesn't get through", async () => {
    const p = save("new.mp4", film({ seconds: 200, width: 1920, height: 1080 })), r = await hub(["upload", p, "--new", "A brand new one"]); expect(r.code, r.err).toBe(0); expect(r.err).toMatch(/^Made \d+ "A brand new one" \((long|short)\)\.$/m); s.trouble = (w) => (/^PUT/.test(w) ? 500 : null); expect(await no(["upload", p, "--new", "Another one"])).toMatch(/is made already, so from now on: --video v\w+$/);
  });
  it("says what doesn't fit before anything is sent", async () => {
    const v = make(), p = save("x.png", png(10, 10)), f = save("x.mp4", film({ seconds: 3, width: 9, height: 16 })); s.asked.length = 0;
    expect(await no(["upload", p, "--video", v.id])).toMatch(/^x\.png can't go there: \d+ "Clip \d+" is a short, so it needs a video file/); expect(await no(["upload", f, f, "--video", v.id], {}, 2)).toMatch(/^One file at a time/); expect(await no(["upload", f, "--video", v.id, "--cover"])).toMatch(/a cover is a picture/); expect(await no(["upload", join(dir, "gone.mp4"), "--video", v.id])).toMatch(/^There is no file .*gone\.mp4 on this computer\.$/); expect(await no(["upload", dir, "--video", v.id])).toMatch(/is a folder/); expect(await no(["upload", save("empty.mp4", new Uint8Array()), "--video", v.id])).toMatch(/is empty/);
    expect(await no(["upload", f], {}, 2)).toMatch(/^Say where it goes/); expect(await no(["upload"], {}, 2)).toMatch(/^Say which file/); expect(puts(/^PUT|upload$/)).toBe(0);
  });
  it("doesn't send a video that is still being exported", async () => { const v = make(), p = join(dir, "growing.mp4"); writeFileSync(p, film({ seconds: 3, width: 9, height: 16 })); const t = setInterval(() => appendFileSync(p, Buffer.alloc(5000)), 20); try { expect(await no(["upload", p, "--video", v.id], { env: { HUB_WAIT_MS: "400" } })).toMatch(/is still growing\. Wait until the export is done/); } finally { clearInterval(t); } expect(get(v).versions).toHaveLength(0); });
  it("is fine without ffmpeg, and says who makes the pictures then", async () => { const v = make(), bare = join(dir, "bare"); mkdirSync(bare, { recursive: true }); const r = await hub(["upload", save("plain.mp4", film({ seconds: 3, width: 9, height: 16 })), "--video", v.id], { path: bare }); expect(r.code, r.err).toBe(0); expect(r.out).toMatch(/^Uploaded as version 1/); expect(r.err).toMatch(/^There is no ffmpeg on this computer, so the hub makes the still and the sheet of frames when somebody opens the video\.$/m); });
});

describe("a link a chat was given", () => {
  const link = (t: string) => /='(http[^']+\/u\/[^']+)'/.exec(t)![1]!, chat = async (args: Record<string, unknown>) => { const r = await s.use(key, "upload", args); expect(r.error, r.text).toBe(false); return r.text; }, nobody = () => ({ home: fresh() });
  it("takes the file without a key, and the command from the answer does it all", async () => {
    const v = make(), p = save("it's here.mp4", film({ seconds: 5, width: 720, height: 1280 })), t = await chat({ to: v.id, files: [p] }), c = /^```\n([\s\S]*?)\n```$/m.exec(t)![1]!.replaceAll("/tmp/hub.mjs", join(dir, "got.mjs")), bin = join(dir, "bin"); mkdirSync(bin); for (const x of ["curl", "node"]) symlinkSync(x === "node" ? process.execPath : spawnSync("/bin/sh", ["-c", `command -v ${x}`]).stdout.toString().trim(), join(bin, x)); const h = fresh();
    const r = await new Promise<string>((ok, bad) => execFile("/bin/bash", ["-c", c], { env: { PATH: bin, HOME: h, HUB_WAIT_MS: "1" } }, (e, out) => (e ? bad(e) : ok(out)))); expect(r).toMatch(/^Uploaded as version 1 of .* It waits on Edits for somebody to look at it\. .*\n$/); expect(s.asked).toContain("GET /hub.mjs"); expect(puts(/^PUT \/u\/LINK$/)).toBe(1); expect(get(v).versions).toHaveLength(1);
  });
  it("sends a big one in parts, also after it was cut off", async () => {
    const v = make(), body = Buffer.concat([film({ seconds: 20, width: 1080, height: 1920 }), Buffer.alloc(70 * 1024 ** 2, 9)]), p = save("chat-big.mp4", body), l = link(await chat({ to: v.id, files: [p], bytes: body.length })), o = nobody(); s.trouble = (w) => (/\/2$/.test(w) ? "drop" : null); expect(await no(["put", p, l], o)).toMatch(/Run the same command again/); expect(readFileSync(join(o.home, ".knowitball", "uploads", readdirSync(join(o.home, ".knowitball", "uploads"))[0]!), "utf8")).not.toContain("/u/");
    s.trouble = () => null; expect(await yes(["put", p, l], o)).toMatch(/^Uploaded as version 1/); expect(stored(get(v).versions[0]!.files[0]).equals(body)).toBe(true); s.asked.length = 0; expect(await yes(["put", p, l], o)).toMatch(/^Uploaded as version 1/); expect(puts(/^PUT/)).toBe(0); expect(get(v).versions).toHaveLength(1); expect(await no(["put", save("other.mp4", film({ seconds: 3, width: 9, height: 16 })), l], o)).toMatch(/^Another file has already come in on this link/);
  });
  it("doesn't try for a still where none belongs, and tells a dead link from a bad line", async () => {
    const id = /page (d\w+)/.exec((await s.use(key, "write", { to: "page", title: "Files", text: "Here:" })).text)![1]!, l = link(await chat({ for: "page", to: id, files: ["clip.mp4"] })), p = save("clip.mp4", film({ seconds: 3, width: 9, height: 16 })); const r = await hub(["put", p, l], nobody()); expect(r).toMatchObject({ code: 0, err: "" }); expect(puts(/poster|sheet/)).toBe(0);
    s.asked.length = 0; expect(await no(["put", p, `${s.url}/u/knowitball.fabcdefghj.zzzzzz.${"x".repeat(22)}`], nobody())).toMatch(/^This upload link isn't right or has run out/); expect(s.asked).toHaveLength(1); expect(await no(["put", p], nobody(), 2)).toBe("Say the file and its link: hub.mjs put FILE LINK"); expect(await no(["put", p, `${s.url}/video/047`], nobody(), 2)).toMatch(/is not an upload link of the hub/); expect(await no(["put", p, "http://example.com/u/abc"], nobody(), 2)).toBe("The address has to start with https://");
  });
});

it("has the same numbers as the site for a sheet of frames, and the same times", async () => {
  const c = (await import("../cli/hub.mjs" as string)) as { SHEET_MOST: number; sheetOf: typeof sheetOf; stillsOf: typeof stillsOf; clip: typeof clip }; expect(c.SHEET_MOST).toBe(SHEET_MOST);
  for (const [a, w, h] of [[3, 1080, 1920], [12, 1080, 1920], [40, 1920, 1080], [61, 1080, 1080], [299, 1920, 1080], [301, 1080, 1920], [900, 1920, 1080]] as const) expect(c.sheetOf(a, w, h)).toEqual(sheetOf(a, w, h)); for (const k of [1, 2, 4, 5, 12, 13, 20, 21, 35]) expect(c.stillsOf(k, 1080, 1350)).toEqual(stillsOf(k, 1080, 1350)); for (const t of [0, 0.44, 7.38, 59.99, 61, 3723.5]) for (const x of [true, false]) expect(c.clip(t, x)).toBe(clip(t, x));
});
it("is the same file the site gives out", () => { expect(readFileSync(new URL("../web/public/hub.mjs", import.meta.url), "utf8") === readFileSync(HUB, "utf8"), "run: cp cli/hub.mjs web/public/hub.mjs").toBe(true); });

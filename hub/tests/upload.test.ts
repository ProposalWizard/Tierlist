/** Files on their way in: the commands from the connector's answer are really run with curl, against the real file door. */
import { execFile, execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { pictureSize, pictureType } from "../shared/picture";
import { sheetOf, SHEET_WIDE, stillsOf } from "../shared/sheet";
import type * as T from "../shared/types";
import { film, jpeg, png } from "./files";
import { server, type Server } from "./server";

let s: Server, me: string, dir: string, H: ReturnType<Server["site"]>, n = 0; const run = promisify(execFile), PATH = process.env.PATH ?? "/usr/bin:/bin";
/** A computer with curl, dd and wc, which every computer has, but without Node. */
let bare = "";
beforeAll(async () => { s = await server(); H = s.site(s.ids.harry, "Harry"); me = s.key({ mayApprove: true }); dir = mkdtempSync(join(tmpdir(), "hub-")); bare = join(dir, "bin"); mkdirSync(bare); for (const x of ["curl", "dd", "wc"]) symlinkSync(execFileSync("/bin/sh", ["-c", `command -v ${x}`], { env: { PATH } }).toString().trim(), join(bare, x)); }); afterAll(async () => { await s.close(); rmSync(dir, { recursive: true, force: true }); });
const room = () => s.room(), make = (kind: "short" | "static" = "short") => room().as(H, "video.create", { title: `Upload ${++n}`, kind }), get = (v: { id: string }) => room().as(H, "video.get", { id: v.id });
const say = async (tool: string, args: Record<string, unknown>) => { const r = await s.use(me, tool, args); expect(r.error, r.text).toBe(false); return r.text; }, no = async (tool: string, args: Record<string, unknown>) => { const r = await s.use(me, tool, args); expect(r.error, r.text).toBe(true); return r.text; };
const save = (name: string, bytes: Uint8Array) => { const p = join(dir, name); writeFileSync(p, bytes); return p; }, commands = (t: string) => [...t.matchAll(/^```\n([\s\S]*?)\n```$/gm)].map((m) => m[1]!), sh = async (c: string, path = bare) => (await run("/bin/bash", ["-c", c.replaceAll("/tmp/hub.mjs", join(dir, "hub.mjs")).replaceAll("/tmp/hub.part", join(dir, "hub.part"))], { env: { PATH: path } })).stdout;
const link = (t: string) => /='(http[^']+\/u\/[^']+)'/.exec(t)![1]!, send = async (method: string, url: string, body?: Uint8Array | string) => { const r = await fetch(url, { method, ...(body !== undefined ? { body: body as BodyInit } : {}) }); return { status: r.status, ...((await r.json()) as { value?: Record<string, unknown> & { says?: string }; message?: string }) }; };

describe("what a chat gets for a file", () => {
  it("sends a video with the command from the answer, whatever its name, and the hub reads the length and size from it", async () => {
    const v = make(), p = save(`Harry's "last" cut $1.mp4`, film({ seconds: 12, width: 1080, height: 1920 })), t = await say("upload", { to: v.id, files: [p], note: "New ending" }); expect(commands(t)).toHaveLength(1);
    const out = JSON.parse(await sh(commands(t)[0]!)) as { value: { version: T.Version; says: string } }; expect(out.value.says).toBe(`Uploaded as version 1 of ${out.value.version ? get(v).video.code : ""} "${v.title}". It waits on Edits for somebody to look at it. If it is finished and checked, save_video with stage ready puts it on Ready to upload.`);
    expect(get(v).versions[0]).toMatchObject({ n: 1, note: "New ending", seconds: null, width: null, via: "claude" }); await s.work(); expect(get(v).versions[0]).toMatchObject({ seconds: 12, width: 1080, height: 1920 }); expect(get(v).video.stage).toBe("review");
    // The same command again is fine: the first file stays, and there is still one version.
    expect(JSON.parse(await sh(commands(t)[0]!))).toMatchObject({ value: { says: out.value.says } }); expect(get(v).versions).toHaveLength(1);
  });
  it("puts a finished one on Ready to upload, and says so before and after", async () => {
    const v = make(), p = save("final.mp4", film({ seconds: 9, width: 1080, height: 1920 })), t = await say("upload", { to: v.id, files: [p], finished: true }); expect(t).toContain("says where it stands now (finished: on Ready to upload).");
    const out = JSON.parse(await sh(commands(t)[0]!)) as { value: { says: string } }; expect(out.value.says).toBe(`Uploaded as version 1 of ${get(v).video.code} "${v.title}". It is on Ready to upload.`); expect(get(v).video.stage).toBe("ready"); expect(get(v).versions[0]!.approved).toBe(false);
    const all = await say("today", {}); expect(all).toMatch(new RegExp(`READY TO UPLOAD[\\s\\S]*${v.title}`)); expect(all.split("READY TO UPLOAD")[0]).not.toContain(v.title);
  });
  it("sends the pictures of a static as one version, in the order they were named", async () => {
    const v = make("static"), files = [save("one.png", png(1080, 1350)), save("two.jpg", jpeg(1080, 1350))], t = await say("upload", { to: v.id, files }); const out = (await sh(commands(t)[0]!)).split("}{").length; expect(out).toBe(2);
    const r = get(v).versions; expect(r).toHaveLength(1); expect(r[0]!.files).toHaveLength(2); await s.work(); expect(get(v).versions[0]).toMatchObject({ width: 1080, height: 1350 }); expect([...s.media.all.keys()].filter((k) => r[0]!.files.some((f) => k.includes(f))).map((k) => k.split("/").pop())).toEqual(["one.png", "two.jpg"]);
  });
  it("puts a picture on a whiteboard under what is there, once, in the name of whose chat it is", async () => {
    const v = make(); await say("write", { to: "whiteboard", video: v.id, lines: [{ text: "Opening" }, { text: "Ending" }] }); const b = room().as(H, "board.read", { videoId: v.id }).boardId!, items = () => room().as(H, "board.get", { id: b }).items, low = Math.max(...items().map((i) => i.y + i.h));
    await sh(commands(await say("upload", { for: "whiteboard", to: v.id, files: [save("table.png", png(1600, 900))] }))[0]!); await s.work(); const pic = items().filter((i) => i.kind === "image"); expect(pic).toHaveLength(1); expect(pic[0]).toMatchObject({ by: s.ids.mikey, w: 320, h: 180 }); expect(pic[0]!.y).toBeGreaterThanOrEqual(low);
    room().hub("file.facts", { id: String(pic[0]!.data.fileId) }); expect(items().filter((i) => i.kind === "image")).toHaveLength(1);
  });
  it("gives the line for a page, and the page then shows the picture", async () => {
    const id = /page (d\w+)/.exec(await say("write", { to: "page", title: "Table", text: "Look:" }))![1]!, t = await say("upload", { for: "page", to: id, files: [save("t.png", png(800, 600))] }); await sh(commands(t)[0]!); const l = /^When it is in, .*: (!\[.*\))$/m.exec(t)![1]!; await say("write", { to: "page", id, add: l }); expect(room().as(H, "doc.get", { id })!.body).toContain(l);
  });
  it("fills in how long an example is", async () => { const id = /\b(w[a-hj-km-np-z2-9]{9})\b/.exec(await say("save_example", { title: "Good opening", note: "Fast start" }))![1]!; await sh(commands(await say("upload", { for: "example", to: id, files: [save("ex.mp4", film({ seconds: 31, width: 576, height: 1024 }))] }))[0]!); await s.work(); expect(room().as(H, "swipe.get", { id })).toMatchObject({ seconds: 31, file: { name: "ex.mp4" } }); });
  it("says what doesn't fit before anything is sent, and what to do without a file", async () => {
    const v = make(), st = make("static"); expect(await no("upload", { to: v.id, files: ["a.png"] })).toMatch(/"a\.png" can't go there: .* is a short, so it needs a video file/); expect(await no("upload", { to: st.id, files: ["a.mp4"] })).toMatch(/is a static, so it needs a picture/); expect(await no("upload", { to: v.id, files: ["a.mp4", "b.mp4"] })).toMatch(/One file at a time/);
    expect(await no("upload", { for: "cover", to: v.id, files: ["a.mp4"] })).toMatch(/a cover needs a picture/); expect(await say("upload", { to: v.id })).toMatch(/say which file.*drop it here: http.*tab=review/s); const [big] = commands(await say("upload", { to: v.id, files: ["a.mp4"], bytes: 3e8 })); expect(big).toContain("hub.mjs put"); expect(big).not.toContain("curl -sS -T"); expect(big).toContain("$L/done");
  });
  it("gives a link a chat can copy without a slip, and one that can't be bent to another file or profile", async () => {
    const v = make(), u = link(await say("upload", { to: v.id, files: ["a.mp4"] })), t = u.split("/u/")[1]!; expect(t.length).toBeLessThan(60); const [sp, f, e, m] = t.split(".") as [string, string, string, string], other = link(await say("upload", { to: make().id, files: ["b.mp4"] })).split("/u/")[1]!.split(".")[1]!;
    for (const bad of [[sp, other, e, m], [s.ids.own, f, e, m], [sp, f, "zzzzzz", m], [sp, f, e, m.slice(0, -1) + (m.endsWith("A") ? "B" : "A")], [sp, f, e], [sp, f, e, ""]]) expect(await send("PUT", `${s.url}/u/${bad.join(".")}`, new Uint8Array(9))).toMatchObject({ status: 403 }); expect(get(v).versions).toHaveLength(0);
  });
  it("says it first when a post still sends the version before", async () => {
    const v = make(), up = async () => JSON.parse(await sh(commands(await say("upload", { to: v.id, files: [save("c.mp4", film({ seconds: 5, width: 720, height: 1280 }))] }))[0]!)) as { value: { says: string } }; expect((await up()).value.says).toMatch(/^Uploaded as version 1 of \d+ "Upload \d+"\. It waits on Edits for somebody to look at it\. If it is finished and checked, save_video with stage ready puts it on Ready to upload\.$/);
    const g = room().as(H, "group.save", { name: `Group ${v.id}` }), a = room().as(H, "account.add", { groupId: g.id, platform: "practice", name: `Practice ${v.id}` }), p = room().as(H, "post.send", { videoId: v.id, day: "2026-12-29", time: "21:00", accounts: [{ accountId: a.id }] }), out = await up();
    expect(Object.keys(out)).toEqual(["value"]); expect(Object.keys(out.value)[0]).toBe("says"); expect(out.value.says).toMatch(/^Uploaded as version 2 of .* It waits on Edits for somebody to look at it\. Version 1 is booked for tomorrow, 21:00, with Harry's yes; this one is not in it\.$/); room().as(H, "post.cancel", { id: p.id }); expect((await up()).value.says).toMatch(/version 3 of .* It waits on Edits for somebody to look at it\. If it is finished and checked, .*$/);
    // One that waits for a yes goes along with a version once that is approved. One where somebody chose the version doesn't.
    const w = room().as(H, "post.prepare", { videoId: v.id, day: "2026-12-30", time: "18:00", accounts: [{ accountId: a.id }], repeatOk: true }); expect((await up()).value.says).toMatch(/ The post for Wed 30 Dec, 18:00 still waits, and a yes to it sends version 1\. To send this one, put it in that post first, or approve this version\.$/); const four = get(v).versions.find((x) => x.n === 4)!; room().as(H, "version.approve", { id: four.id }); expect(room().as(H, "post.get", { id: w.id }).version.n).toBe(4);
    room().as(H, "post.version", { id: w.id, versionId: get(v).versions.find((x) => x.n === 1)!.id }); expect((await up()).value.says).toMatch(/a yes to it sends version 1\. To send this one, put it in that post first\.$/);
  });
  it("is never a way into another profile, or for somebody who only looks", async () => {
    const mine = s.room(s.ids.own).as(s.site(s.ids.harry, "Harry"), "video.create", { title: "Private", kind: "short" }); expect(await no("upload", { to: mine.id, files: ["a.mp4"] })).toMatch(/no video/i); const v = make(), look = s.key({ job: "look" }), r = await s.use(look, "upload", { to: v.id, files: ["a.mp4"] }); expect(r.error).toBe(true); expect(r.text).toMatch(/isn't allowed to do that/); expect(r.text).not.toMatch(/\/u\//);
  });
});

describe("a file, without the hub's own command line file", () => {
  const big = (name: string, mb: number) => { const p = join(dir, name); writeFileSync(p, Buffer.concat([film({ seconds: 20, width: 1080, height: 1920 }), Buffer.alloc(mb * 1024 ** 2, 7)])); return p; }, stored = () => [...s.media.all.values()].at(-1)!.body;
  it("takes 9 MB with one plain curl, whether its size was said or not", async () => {
    for (const bytes of [undefined, 9 * 1024 ** 2]) { const v = make(), p = big("nine.mp4", 9), t = await say("upload", { to: v.id, files: [p], ...(bytes ? { bytes } : {}) }); s.asked.length = 0; const out = await sh(commands(t)[0]!); expect(out).toMatch(/^\{"value":\{"says":"Uploaded as version 1 of /); expect(s.asked.filter((x) => x.includes("/u/"))).toEqual(["PUT /u/LINK"]); expect(stored().equals(readFileSync(p))).toBe(true); expect(get(v).versions).toHaveLength(1); }
  });
  it("cuts a big one up with nothing but curl and dd, and it comes out whole", async () => {
    const v = make(), p = big("forty.mp4", 40), t = await say("upload", { to: v.id, files: [p], bytes: 3e8 }); expect(t).toMatch(/Without Node, the second half sends the file in parts/); s.asked.length = 0; const out = await sh(commands(t)[0]!); expect(out).toMatch(/"says":"Uploaded as version 1 of /); expect(s.asked.filter((x) => x.includes("/u/"))).toEqual(["PUT /u/LINK/1", "PUT /u/LINK/2", "POST /u/LINK/done"]); expect(stored().equals(readFileSync(p))).toBe(true); expect(statSync(join(dir, "hub.part")).size).toBe(0);
  });
  it("tells whoever goes wrong the whole way, in the refusal itself", async () => {
    const v = make(), u = link(await say("upload", { to: v.id, files: ["a.mp4"] })), way = /in parts of exactly 33554432 bytes, the last one smaller: PUT the first to this link with \/1 at the end, the next with \/2, and so on\. Then POST to this link with \/done at the end: \{"parts":\[FIRST,SECOND\],"bytes":SIZE\}/;
    for (const [m, x, b] of [["POST", "", "{}"], ["POST", "/done", "{}"], ["POST", "/done", "no"], ["PUT", "/what", "a"], ["PUT", "", ""]] as const) expect((await send(m, `${u}${x}`, b)).message, `${m} ${x}`).toMatch(way);
    const one = await send("PUT", `${u}/1`, new Uint8Array(1000)); expect((await send("POST", `${u}/done`, JSON.stringify({ parts: [one, { code: "clash", message: "That part did not arrive." }] }))).message).toMatch(/place 2 is not one of a part that arrived/); expect(await send("POST", `${u}/done`, JSON.stringify({ parts: [one] }))).toMatchObject({ status: 200, value: { says: expect.stringMatching(/version 1/) } });
  });
});

describe("the file door", () => {
  const fresh = async (bytes?: number) => { const v = make(); return { v, u: link(await say("upload", { to: v.id, files: ["cut.mp4"], ...(bytes ? { bytes } : {}) })) }; }, cut = film({ seconds: 5, width: 720, height: 1280 });
  const inParts = async (u: string, size: number, more: object = {}, all = cut) => { const parts: { part: number; etag: string }[] = []; for (let i = 0; i * size < all.length; i++) parts.push((await send("PUT", `${u}/${i + 1}`, all.slice(i * size, (i + 1) * size))).value as never); return send("POST", `${u}/done`, JSON.stringify({ parts, ...more })); };
  it("tells a sender what a link wants", async () => { const { u } = await fresh(400_000_000); expect(await send("GET", u)).toMatchObject({ status: 200, value: { name: "cut.mp4", type: "video/mp4", partSize: 32 * 1024 ** 2 } }); });
  it("takes a file in parts, with the facts the sender knows", async () => { const { v, u } = await fresh(); expect(await inParts(u, 90_000, { seconds: 5, width: 720, height: 1280, bytes: cut.length })).toMatchObject({ status: 200, value: { version: { n: 1 } } }); expect(get(v).versions[0]).toMatchObject({ seconds: 5, width: 720, height: 1280 }); expect([...s.media.all.values()].at(-1)!.body.equals(Buffer.from(cut))).toBe(true); expect(get(v).versions).toHaveLength(1); });
  it("doesn't lose a file because a chat guessed its size wrong, and still notices half a file", async () => {
    const a = await fresh(1234); expect(await inParts(a.u, 90_000, { bytes: cut.length })).toMatchObject({ status: 200, value: { version: { n: 1 } } }); const b = await fresh(); expect(await inParts(b.u, 90_000, { bytes: cut.length + 1 })).toMatchObject({ status: 409 }); expect(get(b.v).versions).toHaveLength(0);
  });
  it("keeps the first file when another one comes on the same link, in one go or in parts", async () => {
    const { v, u } = await fresh(); expect((await send("PUT", u, cut)).status).toBe(200); expect(await send("PUT", u, film({ seconds: 9, width: 10, height: 10, pad: 900 }))).toMatchObject({ status: 409, message: expect.stringMatching(/already come in on this link/) }); expect((await send("PUT", `${u}/1`, cut)).status).not.toBe(200); expect(get(v).versions).toHaveLength(1); expect([...s.media.all.values()].at(-1)!.body.length).toBe(cut.length);
  });
  it("takes a still and a sheet after the file: small pictures only, the first of each, and never before it", async () => {
    const { v, u } = await fresh(), still = jpeg(720, 1280), sheet = jpeg(1000, 1400); expect((await send("PUT", `${u}/poster`, still)).status).toBe(409); await send("PUT", u, cut);
    expect(await send("PUT", `${u}/poster`, new TextEncoder().encode("<svg onload=alert(1)>"))).toMatchObject({ status: 400 }); expect((await send("PUT", `${u}/poster`, new Uint8Array(3_200_000).fill(255))).status).toBe(400); expect(await send("PUT", `${u}/poster`, still)).toMatchObject({ status: 200, value: { says: "Saved." } }); expect(await send("PUT", `${u}/sheet`, sheet)).toMatchObject({ status: 200 });
    const r = get(v).versions[0]!; expect(r.poster).toBeTruthy(); expect(r.sheet).toBeTruthy(); const keep = r.posterId; expect(await send("PUT", `${u}/poster`, jpeg(10, 10))).toMatchObject({ status: 200, value: { says: expect.stringMatching(/has one already/) } }); expect(get(v).versions[0]!.posterId).toBe(keep);
    expect((await fetch(r.sheet!)).headers.get("content-type")).toBe("image/jpeg");
  });
  it("refuses a link that was made up, changed or has run out", async () => { const { u } = await fresh(); for (const bad of [`${s.url}/u/nothing`, `${u.slice(0, -3)}abc`, `${s.url}/u/`]) expect((await send("PUT", bad, cut)).status).not.toBe(200); });
});

describe("what a picture says about itself", () => {
  it("knows the kind and the size of the four kinds, also of a phone photo that is turned", () => {
    expect([pictureType(png(3, 4)), pictureSize(png(1080, 1350))]).toEqual(["image/png", { width: 1080, height: 1350 }]); expect([pictureType(jpeg(3, 4)), pictureSize(jpeg(1600, 900))]).toEqual(["image/jpeg", { width: 1600, height: 900 }]); expect(pictureSize(jpeg(4000, 3000, 6))).toEqual({ width: 3000, height: 4000 }); expect(pictureSize(jpeg(4000, 3000, 3))).toEqual({ width: 4000, height: 3000 });
    const w = (kind: string, body: number[]) => new Uint8Array([...Buffer.from("RIFF"), 0, 0, 0, 0, ...Buffer.from(`WEBP${kind}`), 0, 0, 0, 0, ...body, 0, 0, 0, 0]); expect(pictureSize(w("VP8X", [0, 0, 0, 0, 0x37, 4, 0, 0x45, 5, 0]))).toEqual({ width: 1080, height: 1350 }); expect(pictureSize(w("VP8 ", [0, 0, 0, 0x9d, 1, 0x2a, 0x38, 4, 0x46, 5]))).toEqual({ width: 1080, height: 1350 });
    const v = (1080 - 1) | ((1350 - 1) << 14); expect(pictureSize(w("VP8L", [0x2f, v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255]))).toEqual({ width: 1080, height: 1350 }); expect(pictureSize(new Uint8Array([...Buffer.from("GIF89a"), 0x40, 1, 0xf0, 0]))).toEqual({ width: 320, height: 240 });
  });
  it("never falls over a damaged or strange file", () => { const j = jpeg(1600, 900, 6), p = png(10, 10); for (let i = 0; i < j.length; i++) { pictureSize(j.slice(0, i)); const x = j.slice(); x[i] = 255 - x[i]!; pictureSize(x); } for (let i = 0; i < p.length; i++) pictureSize(p.slice(0, i)); expect(pictureSize(new Uint8Array(0))).toBeNull(); expect(pictureType(new TextEncoder().encode("<html>"))).toBeNull(); });
});

describe("the sheet of frames", () => {
  it("is never wider than a chat should pay for, and shows the whole video evenly", () => {
    for (const [sec, w, h] of [[8, 1080, 1920], [45, 1080, 1920], [200, 1080, 1920], [900, 1080, 1920], [45, 1920, 1080], [900, 1920, 1080], [30, 1080, 1080]] as const) { const p = sheetOf(sec, w, h); expect(p.width).toBeLessThanOrEqual(SHEET_WIDE); expect(p.height).toBeLessThanOrEqual(1600); expect(p.times).toHaveLength(p.at.length); expect(p.times[0]).toBeGreaterThan(0); expect(p.times.at(-1)).toBeLessThan(sec); for (const a of p.at) { expect(a.x + p.w).toBeLessThanOrEqual(p.width); expect(a.y + p.h).toBeLessThanOrEqual(p.height); } expect(p.cols * p.rows - p.at.length).toBeLessThan(p.cols); }
    for (const k of [1, 2, 5, 9, 20, 35]) { const p = stillsOf(k, 1080, 1350); expect(p.width).toBeLessThanOrEqual(SHEET_WIDE); expect(p.at).toHaveLength(k); }
  });
});

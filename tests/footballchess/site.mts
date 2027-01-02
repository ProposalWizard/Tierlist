/**
 * The real page of the site in two separate browsers, a phone and a computer, playing each other over the site's own live line.
 * The live service itself is not reached: this file stands in for it on this machine (it speaks the same messages), and for the rating's tables (kept in memory).
 *   NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:33110 NEXT_PUBLIC_SUPABASE_ANON_KEY=dummy next dev -p 3311
 *   tsx tests/footballchess/site.mts --part=rated|friend|off --pics=<folder>
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
import path from "node:path";
import { Memory, RatedDesk } from "../../lib/footballchess/rated";
import type { Side } from "../../lib/footballchess/rules";
/* eslint-disable @typescript-eslint/no-explicit-any */
const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, AT = arg("at", "http://localhost:3311"), PART = arg("part", "rated"), pics = arg("pics", "/tmp/football-chess-pics"), need = (n: string) => { for (const at of [process.cwd(), "/opt/node22/lib"]) try { return createRequire(path.join(at, "x.js"))(n); } catch { /* look in the next place */ } throw new Error(`no ${n}`); };
fs.mkdirSync(pics, { recursive: true }); const T = Date.now(), ok = (s: string) => console.log(`ok  ${s} (${((Date.now() - T) / 1000).toFixed(0)} s)`);

/** the live line: everybody in a room hears everybody else */
let passed = 0; const { WebSocketServer } = need("ws"), rooms = new Map<string, Set<any>>(), line = http.createServer((_, r) => { r.writeHead(404, { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }); r.end("{}"); });
new WebSocketServer({ server: line }).on("connection", (ws: any) => {
  ws.on("close", () => rooms.forEach((r) => r.delete(ws)));
  ws.on("message", (raw: Buffer, binary: boolean) => {
    if (binary) { const [, j, f, t, e, m] = raw, at = 7 + j + f, topic = raw.subarray(at, at + t).toString(), event = raw.subarray(at + t, at + t + e).toString(), payload = JSON.parse(raw.subarray(at + t + e + m).toString()); passed++; rooms.get(topic)?.forEach((q) => { if (q !== ws) q.send(JSON.stringify([null, null, topic, "broadcast", { type: "broadcast", event, payload }])); }); return; }
    const [join, ref, topic, event, payload] = JSON.parse(raw.toString()); if (event === "phx_join") rooms.set(topic, (rooms.get(topic) ?? new Set()).add(ws)); if (event === "phx_leave") rooms.get(topic)?.delete(ws);
    if (event === "broadcast") { passed++; rooms.get(topic)?.forEach((q) => { if (q !== ws) q.send(JSON.stringify([null, null, topic, event, payload])); }); } else if (event !== "access_token") ws.send(JSON.stringify([join, ref, topic, "phx_reply", { status: "ok", response: event === "phx_join" ? { postgres_changes: [] } : {} }]));
  });
});
await new Promise<void>((r) => line.listen(33110, "127.0.0.1", r));
const book = new Memory(), desk = new RatedDesk(book); book.people.set("ann", { rating: 1180, games: 24, won: 15 });
const pw = need("playwright"), bad: string[] = [], open = async (user: string, view: object, save: object) => {
  const b = await pw.chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), c = await b.newContext({ deviceScaleFactor: 1, ...view, reducedMotion: "reduce" }), p = await c.newPage(); p.on("pageerror", (e: Error) => bad.push(`${user}: ${e.message}`));
  if (PART !== "off") await p.route("**/api/football-chess/rated", async (r: any) => { const q = r.request().postDataJSON(); await r.fulfill({ json: await (q.do === "sit" ? desk.sit(user, q.id, q.seed, q.side as Side) : q.do === "report" ? desk.report(user, q.id, q.winner, q.moves) : q.do === "look" ? desk.look(user, q.id) : desk.mine(user)) }); });
  await c.addInitScript((s: object) => { localStorage.setItem("kib-cookie-consent", "no"); if (!localStorage.getItem("kib-footballchess-1")) localStorage.setItem("kib-footballchess-1", JSON.stringify({ v: 1, learnt: true, beat: 3, wins: [1, 1, 1, 1], men: 6, ...s })); }, save); return { b, p, user };
};
const ready = async (q: any) => { await q.p.waitForFunction(() => (window as any).chess?.ready && (window as any).chess.busts.length, null, { timeout: 90000 }); await q.p.evaluate(() => { setInterval(() => { (window as any).chess.view.speed = (window as any).slow ? 1 : 60; }, 30); }); }, pic = (q: any, n: string) => q.p.screenshot({ path: path.join(pics, `${n}.jpg`), type: "jpeg", quality: 84 }), t = (q: any, f: any, a?: any) => q.p.evaluate(f, a), until = (q: any, f: any, a?: any) => q.p.waitForFunction(f, a ?? null, { timeout: 100000 });
const A = await open("ann", { viewport: { width: 390, height: 844 }, deviceScaleFactor: +arg("dots", "1"), hasTouch: true, isMobile: true }, { name: "Annie", look: 1 }), B = await open("bob", { viewport: { width: 1440, height: 900 } }, { name: "Bobby", look: 3 }), both = (f: (q: any) => Promise<any>) => Promise.all([f(A), f(B)]);
await A.p.goto(`${AT}/football-chess?test`, { timeout: 110000, waitUntil: "domcontentloaded" }); await ready(A); ok("the site's own page opens on a phone");
if (PART === "friend") {
  await A.p.click("text=Play a friend"); await A.p.click(".fc-do >> text=Play a friend"); await until(A, () => (window as any).chess.net.view?.line === "on"); await pic(A, "table-phone"); const code = await t(A, () => (window as any).chess.net.view.code); await B.p.goto(`${AT}/football-chess?test&join=${code}`, { waitUntil: "domcontentloaded" }); await ready(B); await both((q) => until(q, () => (window as any).chess.net?.him)); await A.p.waitForTimeout(600); await pic(B, "table-pc"); ok(`came in by the link, code ${code}`); await both((q) => q.p.click(".fc-do > .fc-go"));
} else {
  await B.p.goto(`${AT}/football-chess?test`, { waitUntil: "domcontentloaded" }); await ready(B); await both((q) => q.p.click("text=Play a friend")); await until(A, (r: boolean) => (r ? (window as any).chess.rating === 1180 : (window as any).chess.standing !== null), PART === "rated"); await pic(A, "door-phone"); await pic(B, "door-pc"); await A.p.click(".fc-do >> text=Find a match"); await A.p.waitForTimeout(1200); await pic(A, "looking-phone"); await B.p.click(".fc-do >> text=Find a match");
}
await both((q) => until(q, () => (window as any).chess.mode === "net" && (window as any).chess.page === "table")); ok("two browsers at one board"); if (PART === "rated") await both((q) => until(q, () => (window as any).chess.hisRating)); else if (PART === "off") { assert.deepEqual(await t(A, () => (window as any).chess.standing), { on: false }); assert.equal(await t(A, () => (window as any).chess.swing), "friendly"); }
await A.p.waitForTimeout(700); await pic(A, "before-phone"); await pic(B, "before-pc");
await both((q) => t(q, () => { let on = false; const w = window as any; w.bot = setInterval(async () => { const g = w.chess; if (on || g.mode !== "net" || !g.mine) return; on = true; const n = g.g.moves.length, m = await g.think(g.save.name === "Bobby" ? 7 : 0); if (g.mine && g.g.moves.length === n) void g.make(m); on = false; }, 120); }));
await until(A, () => (window as any).chess.g.moves.length > 7 || (window as any).chess.over); await A.p.click(".fc-undo"); await A.p.click(".fc-talk >> text=Good move").catch(() => undefined); await B.p.waitForTimeout(300); await pic(B, "during-pc"); await pic(A, "during-phone");
await both((q) => until(q, () => (window as any).chess.over).catch(async (e: Error) => { console.log(q.user, await t(q, () => { const g = (window as any).chess; return [g.g.moves.length, g.g.score, g.g.turn, g.me, g.busy, g.thinking, g.away, g.clock, g.g.clock]; })); throw e; })); const list = (q: any) => t(q, () => (window as any).chess.g.moves.join()), [x, y] = [await list(A), await list(B)]; assert.equal(x, y); assert.notEqual(await t(A, () => (window as any).chess.over.win), await t(B, () => (window as any).chess.over.win)); ok(`a whole game, ${x.split(",").length} moves, the same in both; ${passed} messages went over the line`);
if (PART === "rated") { await both((q) => until(q, () => (window as any).chess.swing?.after)); const s = await both((q) => t(q, () => (window as any).chess.swing)); console.log("    ", JSON.stringify(s)); assert.equal(s[0].before, 1180); assert.equal(s[0].after, book.people.get("ann")!.rating); assert.equal(s[1].after, book.people.get("bob")!.rating); ok("both numbers moved, and both pages say so"); } else { assert.equal(book.people.get("bob"), undefined); await both(async (q) => { assert.equal(await t(q, () => (window as any).chess.swing), "friendly"); assert.ok(await q.p.isVisible("text=Friendly game. Not rated.")); }); ok("not rated, and it says so"); }
await A.p.waitForTimeout(900); await pic(A, "after-phone"); await pic(B, "after-pc");
await A.p.click("text=Play again"); await until(B, () => (window as any).chess.net.hisReady); await B.p.click("text=Play again"); await both((q) => until(q, () => !(window as any).chess.over && (window as any).chess.g.moves.length > 1)); ok("play again"); await B.p.click(".fc-menu"); await B.p.click("text=Give up"); await until(A, () => (window as any).chess.over?.win === true); if (PART === "rated") { await both((q) => until(q, () => (window as any).chess.swing?.after)); assert.equal(book.people.get("bob")!.games, 2); } ok(`gave up: ${await t(A, () => (window as any).chess.over.line)}`);
assert.deepEqual(bad, []); await A.b.close(); await B.b.close(); console.log("passed"); process.exit(0);

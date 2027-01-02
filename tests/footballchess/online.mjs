/**
 * Two pages in one browser play each other over a line between tabs: meet by code, a whole game, play again, one refreshes, one leaves; and Find a match.
 *   node tools/footballchess/page.mjs --tools=<tools> --out=<folder> --serve=3171 &
 *   node tests/footballchess/online.mjs --at=http://localhost:3171 --part=game|refresh|find
 */
import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";
const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, AT = arg("at", "http://localhost:3171"), PART = arg("part", "game");
let pw; for (const at of [process.cwd(), "/opt/node22/lib"]) { try { pw = createRequire(path.join(at, "x.js"))("playwright"); break; } catch { /* look in the next place */ } }
const b = await pw.chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), c = await b.newContext({ viewport: { width: 300, height: 560 }, deviceScaleFactor: 0.25, reducedMotion: "reduce" }), bad = [], T = Date.now(), ok = (s) => console.log(`ok  ${s} (${((Date.now() - T) / 1000).toFixed(0)} s)`);
await c.addInitScript(() => { if (!localStorage.getItem("kib-footballchess-1")) localStorage.setItem("kib-footballchess-1", JSON.stringify({ v: 1, learnt: true, beat: 0, wins: [1], men: 6, name: "Player 1" })); });
const until = (p, f, ms = 100000) => p.waitForFunction(f, null, { timeout: ms }), t = (p, f) => p.evaluate(f), both = (f) => Promise.all([f(A), f(B)]), fast = async (p) => { await until(p, () => window.chess?.ready); await t(p, () => { setInterval(() => { window.chess.view.speed = 60; }, 30); }); };
const open = async (q = "") => { const p = await c.newPage(); p.on("pageerror", (e) => bad.push(e.message)); await p.goto(`${AT}/?test&wire=local${q}`); await fast(p); return p; };
/** plays the page's own side with the game's own thinking, until the game ends; side 0 is the weaker, so games end */
const bot = (p) => t(p, () => { clearInterval(window.bot); let on = false; window.bot = setInterval(async () => { const g = window.chess; if (on || g.mode !== "net" || !g.mine) return; on = true; const n = g.g.moves.length, m = await g.think(g.me ? 7 : 0); if (g.mine && g.g.moves.length === n) void g.make(m); on = false; }, 40); });
const moves = (p) => t(p, () => window.chess.g.moves.join()), A = await open(); let B;
if (PART === "find") {
  await t(A, () => { window.chess.lobby(); window.chess.net.seek(); }); await A.waitForTimeout(600); B = await open(); await t(B, () => { window.chess.lobby(); window.chess.net.seek(); }); await both((p) => until(p, () => window.chess.mode === "net" && window.chess.page === "table")); assert.notEqual(await t(A, () => window.chess.me), await t(B, () => window.chess.me)); ok("find a match sits two strangers down");
} else {
  await t(A, () => { window.chess.lobby(); window.chess.net.open(); }); const code = await t(A, () => window.chess.net.view.code); B = await open(`&join=${code}`); await until(A, () => window.chess.net.him); await both((p) => t(p, () => window.chess.net.setReady(true))); await both((p) => until(p, () => window.chess.mode === "net" && window.chess.page === "table")); ok("met by code");
  await t(A, () => window.chess.say(1)); await until(B, () => window.chess.said === "Good move"); ok("a word gets across");
  // a move that is not allowed, and one out of turn, are thrown away
  await t(A, () => { const g = window.chess; g.net.party.say({ t: "m", r: g.net.seat.round, n: 0, m: 5 }); g.net.party.say({ t: "m", r: g.net.seat.round, n: 9, m: 77 }); g.net.party.say({ t: "all", r: g.net.seat.round, l: [1, 2, 3] }); g.net.party.say({ t: "m", r: g.net.seat.round, n: -1, m: "x" }); }); await B.waitForTimeout(500); assert.equal(await moves(B), ""); ok("nonsense is thrown away");
}
await both(bot);
if (PART === "refresh") {
  await until(B, () => window.chess.g.moves.length >= 5); await B.reload(); await fast(B); await until(B, () => window.chess.mode === "net" && window.chess.g.moves.length >= 5); ok("refreshed and back at the same board"); const n = await t(B, () => window.chess.g.moves.length); await bot(B); await until(A, `window.chess.g.moves.length > ${n + 2}`); ok("and the game goes on");
  await t(B, () => window.chess.home()); await until(A, () => window.chess.over); assert.equal(await t(A, () => window.chess.over.win), true); ok(`one leaves: ${await t(A, () => window.chess.over.line)}`);
} else if (PART === "game") {
  await both((p) => until(p, () => window.chess.over)); assert.equal(await moves(A), await moves(B)); assert.notEqual(await t(A, () => window.chess.over.win), await t(B, () => window.chess.over.win)); ok(`a whole game, ${(await moves(A)).split(",").length} moves, the same on both`);
  await t(A, () => window.chess.again()); await until(B, () => window.chess.net.hisReady); await t(B, () => window.chess.again()); await both((p) => until(p, () => !window.chess.over && window.chess.g.moves.length > 1)); ok("play again");
}
assert.deepEqual(bad, []); await b.close(); console.log("passed");

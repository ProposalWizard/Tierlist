#!/usr/bin/env node
// scripts/star-sandbox/tap-to-move.mjs — DOES A TAP ON THE FLOOR MOVE YOU, in every walk-around 3D place?
//
// Harry, 3 Dec 2026: "When you get to the training compound, you can't even click to move anymore. And that
// happens in quite a few areas." This opens each place at phone size (390x844, a real touch screen), enters it the
// way a player does (straight in, after the drive's arrival, through a door, back out of a door), taps the floor
// with a real finger tap, and reads where you stand before and after. Then the keys and the joystick where the
// place has them. One page at a time (memory is tight; software 3D is slow, so it waits).
//
//   npm run dev -- -p 3147 &
//   node scripts/star-sandbox/tap-to-move.mjs --base http://localhost:3147            # every place
//   node scripts/star-sandbox/tap-to-move.mjs --only compound                          # names containing "compound"
//   node scripts/star-sandbox/tap-to-move.mjs --shots DIR                              # a still of each place as tested
//   node scripts/star-sandbox/tap-to-move.mjs --json out.json
//
// Five checks per place: one floor tap; eight taps all over the picture (how many walk you); a slow press; the
// keys; the joystick. Exit code 1 if any place fails one.
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 && i + 1 < args.length ? args[i + 1] : d; };
const base = opt("base", "http://localhost:3147");
const only = opt("only", "");
const shots = opt("shots", "");
const jsonOut = opt("json", "");
const W = 390, H = 844;
if (shots) fs.mkdirSync(shots, { recursive: true });

// ── how to read where you stand, per kind of place ──
const POS = {
  world: "(() => { const y = window.__world3d?.debug?.().you; return y ? { x: y.x, z: y.z } : null; })()",
  home: "(() => { const w = window.__home3d?.where?.(); return w ? { x: w.x, z: w.z } : null; })()",
  garden: "(() => { const w = window.__garden3d?.where?.(); return w ? { x: w.x, z: w.z } : null; })()",
  street: "(() => { const w = window.__street3d?.where?.(); return w ? { x: w.x, z: w.z } : null; })()",
  shop: "(() => { const w = window.__shop3d?.where?.(); return w ? { x: w.x, z: w.z } : null; })()",
  casino: "(() => { const w = window.__casino3d?.where?.(); return w ? { x: w.x, z: w.z } : null; })()",
  story: "(() => { const y = window.__storyPlace?.debug?.().you; return y ? { x: y.x, z: y.z } : null; })()",
};
const worldReady = (pg, place) => pg.waitForFunction((p) => document.querySelector("[data-world3d]")?.getAttribute("data-world3d") === "ready" && window.__world3d?.debug?.().place === p, place, { timeout: 420000 });
const sleep = (pg, ms) => pg.waitForTimeout(ms);
/** Through one of the compound's doors, the way a player does: tap the door, "Go in" on its card, the fade, the room. */
const throughDoor = async (pg, door, place) => {
  await pg.evaluate((d) => window.__world3d.tapId(d), door);
  await pg.waitForSelector("[data-act=use]", { timeout: 180000 });
  await pg.click("[data-act=use]");
  await worldReady(pg, place);
};
const STORY_PLACES = ["kit-room", "physio-room", "cafe", "hotel-room", "team-coach", "park-pitch", "away-tunnel", "den-corner", "cage-pitch", "town-mural", "old-club-room", "legends-lounge"];

const world = (q) => `/star-world3d-dev?bare=1&${q}`;
/** Every case: a name, how you got in (words for the table), the page, how to get ready, what moves you there. */
const CASES = [
  { name: "compound", entered: "straight in (you have just parked)", url: world("place=compound"), kind: "world", keys: true, stick: true, ready: (pg) => worldReady(pg, "compound") },
  { name: "compound after the drive (Skip)", entered: "the drive's arrival, Skip pressed", url: world("place=compound&arrive=sports"), kind: "world", keys: true, stick: true,
    ready: async (pg) => { await worldReady(pg, "compound"); await pg.click("[data-arrive-skip]", { timeout: 120000 }).catch(() => {}); await pg.waitForFunction(() => { const a = window.__world3d?.debug?.().arrival; return a && a.phase === "done" && a.fade < 0.02; }, null, { timeout: 420000 }); } },
  { name: "compound after the drive (watched)", entered: "the drive's arrival, watched to the end", url: world("place=compound&arrive=hatch"), kind: "world", keys: true, stick: true,
    ready: async (pg) => { await worldReady(pg, "compound"); await pg.waitForFunction(() => { const a = window.__world3d?.debug?.().arrival; return a && a.phase === "done" && a.fade < 0.02; }, null, { timeout: 900000 }); } },
  { name: "compound gym (door)", entered: "the compound's gym door", url: world("place=compound"), kind: "world", keys: true, stick: true, ready: async (pg) => { await worldReady(pg, "compound"); await throughDoor(pg, "door-gym", "gym"); } },
  { name: "compound reception (door)", entered: "the compound's reception door", url: world("place=compound"), kind: "world", keys: true, stick: true, ready: async (pg) => { await worldReady(pg, "compound"); await throughDoor(pg, "door-reception", "reception"); } },
  { name: "compound canteen (door)", entered: "the compound's canteen door", url: world("place=compound"), kind: "world", keys: true, stick: true, ready: async (pg) => { await worldReady(pg, "compound"); await throughDoor(pg, "door-canteen", "canteen"); } },
  { name: "compound, back out of the gym", entered: "gym door in, \"‹ Compound\" back out", url: world("place=compound"), kind: "world", keys: true, stick: true,
    ready: async (pg) => { await worldReady(pg, "compound"); await throughDoor(pg, "door-gym", "gym"); await sleep(pg, 2500); await pg.click("[data-world3d-back]"); await worldReady(pg, "compound"); } },
  { name: "compound, back out of the canteen", entered: "canteen door in, \"‹ Compound\" back out", url: world("place=compound"), kind: "world", keys: true, stick: true,
    ready: async (pg) => { await worldReady(pg, "compound"); await throughDoor(pg, "door-canteen", "canteen"); await sleep(pg, 2500); await pg.click("[data-world3d-back]"); await worldReady(pg, "compound"); } },
  { name: "compound after the drive, then the gym door", entered: "the drive's arrival (Skip), then the gym door", url: world("place=compound&arrive=sports"), kind: "world", keys: true, stick: true,
    ready: async (pg) => { await worldReady(pg, "compound"); await pg.click("[data-arrive-skip]", { timeout: 120000 }).catch(() => {}); await pg.waitForFunction(() => window.__world3d?.debug?.().arrival?.phase === "done", null, { timeout: 420000 }); await throughDoor(pg, "door-gym", "gym"); } },
  { name: "gym", entered: "straight in", url: world("place=gym"), kind: "world", keys: true, stick: true, ready: (pg) => worldReady(pg, "gym") },
  { name: "home gym (villa)", entered: "straight in", url: world("place=gym&homeGym=villa"), kind: "world", keys: true, stick: true, ready: (pg) => worldReady(pg, "gym") },
  { name: "reception", entered: "straight in", url: world("place=reception"), kind: "world", keys: true, stick: true, ready: (pg) => worldReady(pg, "reception") },
  { name: "canteen", entered: "straight in", url: world("place=canteen"), kind: "world", keys: true, stick: true, ready: (pg) => worldReady(pg, "canteen") },
  { name: "world kit lounge", entered: "straight in", url: world("place=house"), kind: "world", keys: true, stick: true, ready: (pg) => worldReady(pg, "house") },
  { name: "world kit garden", entered: "straight in", url: world("place=garden"), kind: "world", keys: true, stick: true, ready: (pg) => worldReady(pg, "garden") },
  { name: "house", entered: "straight in (front room)", url: "/star-home3d-dev?bare=1", kind: "home", keys: true, stick: true, ready: (pg) => pg.waitForFunction(() => !!window.__home3d, null, { timeout: 420000 }) },
  { name: "house, next room (door)", entered: "through a room door (the room dots)", url: "/star-home3d-dev?bare=1&tier=villa", kind: "home", keys: true, stick: true,
    ready: async (pg) => { await pg.waitForFunction(() => !!window.__home3d, null, { timeout: 420000 }); await sleep(pg, 2000); const dots = pg.locator("[data-home3d-dot]"); const n = await dots.count(); if (n > 1) { await dots.nth(1).click(); await sleep(pg, 6000); } } },
  { name: "living house (villa)", entered: "straight in", url: world("place=house&tier=villa"), kind: "home", keys: true, stick: true, ready: (pg) => pg.waitForFunction(() => !!window.__home3d, null, { timeout: 420000 }) },
  { name: "garden", entered: "straight in (from Home)", url: "/star-garden3d-dev?bare=1", kind: "garden", keys: true, stick: true, ready: (pg) => pg.waitForFunction(() => !!window.__garden3d, null, { timeout: 420000 }) },
  { name: "garden, back from the shop", entered: "out of the shop's doors", url: "/star-garden3d-dev?bare=1&arrive=shop", kind: "garden", keys: true, stick: true, ready: (pg) => pg.waitForFunction(() => !!window.__garden3d, null, { timeout: 420000 }) },
  { name: "street", entered: "from the garden's gate", url: "/star-street-dev?bare=1", kind: "street", keys: true, stick: true, ready: (pg) => pg.waitForFunction(() => !!window.__street3d, null, { timeout: 420000 }) },
  { name: "street, out of the barber's", entered: "out of the barber's door", url: "/star-street-dev?bare=1&arrive=barber", kind: "street", keys: true, stick: true, ready: (pg) => pg.waitForFunction(() => !!window.__street3d, null, { timeout: 420000 }) },
  { name: "shop", entered: "straight in", url: "/star-shop3d-dev?bare=1", kind: "shop", keys: true, stick: true, ready: (pg) => pg.waitForFunction(() => !!window.__shop3d, null, { timeout: 420000 }) },
  { name: "shop, in at the doors", entered: "through the front doors", url: "/star-shop3d-dev?bare=1&door=1", kind: "shop", keys: true, stick: true, ready: (pg) => pg.waitForFunction(() => !!window.__shop3d, null, { timeout: 420000 }) },
  { name: "casino", entered: "the garden's casino door", url: "/star-garden3d-dev?bare=1&place=casino", kind: "casino", keys: true, stick: true, ready: (pg) => pg.waitForFunction(() => !!window.__casino3d, null, { timeout: 420000 }) },
  ...STORY_PLACES.map((id) => ({ name: `story: ${id}`, entered: "the story opens it", url: `/star-life-dev?place=${id}&bare=1`, kind: "story", keys: true, stick: true, ready: (pg) => pg.waitForFunction(() => !!window.__storyPlace, null, { timeout: 420000 }) })),
];

const exe = fs.existsSync("/opt/pw-browsers/chromium") && fs.statSync("/opt/pw-browsers/chromium").isFile() ? "/opt/pw-browsers/chromium" : undefined;
const launch = () => chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl", "--disable-dev-shm-usage"] });

/** A place fails when a tap, most taps, a slow press, the keys or the joystick do not walk you. */
const failed = (r) => r.tap !== "yes" || r.keys !== "yes" || r.stick !== "yes" || r.slow !== "yes" || !(Number(String(r.many).split("/")[0]) >= MANY_MIN);
const dist = (a, b) => (a && b ? Math.hypot(a.x - b.x, a.z - b.z) : 0);
/** Wait until you have moved `min` metres from `from` (true), or `ms` pass (false). */
async function moved(pg, expr, from, min, ms) {
  const t0 = Date.now();
  let far = 0;
  while (Date.now() - t0 < ms) {
    await pg.waitForTimeout(350);
    const p = await pg.evaluate(expr).catch(() => null);
    far = Math.max(far, dist(from, p));
    if (far >= min) return { ok: true, far };
  }
  return { ok: false, far };
}
/** Wait until you stand still (the walk from the last check has ended), so the next check measures only itself. */
async function still(pg, expr, ms = 14000) {
  const t0 = Date.now();
  let last = await pg.evaluate(expr).catch(() => null), calm = 0;
  while (Date.now() - t0 < ms) {
    await pg.waitForTimeout(400);
    const p = await pg.evaluate(expr).catch(() => null);
    calm = dist(last, p) < 0.02 ? calm + 1 : 0;
    last = p;
    if (calm >= 3) return true;
  }
  return false;
}
/** What is under this point of the screen (the thing a finger would hit). */
const under = (pg, x, y) => pg.evaluate(([px, py]) => {
  const e = document.elementFromPoint(px, py);
  if (!e) return "nothing";
  const a = [...e.attributes].filter((t) => t.name.startsWith("data-")).map((t) => `${t.name}=${t.value}`).join(" ");
  const cs = getComputedStyle(e);
  return `${e.tagName.toLowerCase()}${a ? `[${a}]` : ""}${e.className && typeof e.className === "string" ? `.${e.className.split(" ").slice(0, 2).join(".")}` : ""} z=${cs.zIndex} pe=${cs.pointerEvents} ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`;
}, [x, y]);
/** Close any card a tap opened (a tap can land on a thing), so the next tap is on a clear screen. */
const closeCards = async (pg) => { for (const sel of ["[data-act=close]", "[data-act=leave]"]) { const b = pg.locator(sel).first(); if (await b.count().catch(() => 0)) await b.click({ timeout: 1500 }).catch(() => {}); } };

// floor points to try, low on the screen first (the floor in front of the camera), never on the corner buttons
const TAPS = [[195, 640], [110, 600], [285, 600], [195, 540], [300, 700], [240, 480]];
// eight taps all over the picture, top to bottom (walls and sky count: a player taps where he wants to go)
const MANY = [[110, 600], [285, 560], [195, 420], [100, 330], [290, 300], [250, 620], [150, 500], [300, 440]];
/** Of the eight, how many must walk you (a tap can land on yourself, or on a person you already stand beside). */
const MANY_MIN = 5;

/** The three checks at the place the page is in now: a floor tap, the keys, the joystick. Fills `row`. */
async function probe(pg, ctx, c, row) {
  const expr = POS[c.kind];
  if (!(await pg.evaluate(expr))) throw new Error("no position readout");
  // 1. tap the floor (a real finger tap)
  const hits = [];
  row.tap = "NO";
  for (const [x, y] of TAPS) {
    await closeCards(pg);
    const from = await pg.evaluate(expr);
    hits.push(await under(pg, x, y));
    await pg.touchscreen.tap(x, y);
    const m = await moved(pg, expr, from, 0.3, 7000);
    if (m.ok) { row.tap = "yes"; row.note = `tap (${x},${y}) moved ${m.far.toFixed(2)} m`; break; }
  }
  if (row.tap === "NO") row.note = `no tap moved you; under the finger: ${[...new Set(hits)].join(" | ")}`;
  if (shots) await pg.screenshot({ path: path.join(shots, `${c.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.png`) });
  await closeCards(pg);
  await still(pg, expr);
  // 2. the keys (W / arrow up, then S: one of them is free to walk)
  if (c.keys) {
    row.keys = "NO";
    for (const k of ["KeyW", "KeyS", "KeyA", "KeyD"]) {
      await still(pg, expr);
      const from = await pg.evaluate(expr);
      await pg.keyboard.down(k);
      const m = await moved(pg, expr, from, 0.3, 4000);
      await pg.keyboard.up(k);
      if (m.ok) { row.keys = "yes"; break; }
    }
  }
  // 3. the joystick (bottom left): press, push up, hold
  if (c.stick) {
    row.stick = "NO";
    const s = pg.locator('[aria-label="Walk"]').first();
    const box = (await s.count()) ? await s.boundingBox() : null;
    if (!box) row.stick = "no stick on screen";
    else {
      const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
      for (const [dx, dy] of [[0, -40], [0, 40], [40, 0], [-40, 0]]) {
        await closeCards(pg);
        await still(pg, expr);
        const from = await pg.evaluate(expr);
        const cdp = await ctx.newCDPSession(pg);
        await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: cx, y: cy, id: 1 }] });
        await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: cx + dx / 2, y: cy + dy / 2, id: 1 }] });
        await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: cx + dx, y: cy + dy, id: 1 }] });
        const m = await moved(pg, expr, from, 0.3, 4000);
        await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        await cdp.detach();
        if (m.ok) { row.stick = "yes"; break; }
      }
    }
  }
  await closeCards(pg);
  // 4. a slow, careful press (held about a second, quite still); a second one elsewhere if you stood on the first
  row.slow = "NO";
  for (const [x, y] of [TAPS[0], TAPS[1]]) {
    await closeCards(pg);
    await still(pg, expr);
    const from = await pg.evaluate(expr);
    const cdp = await ctx.newCDPSession(pg);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] });
    await pg.waitForTimeout(900);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await cdp.detach();
    if ((await moved(pg, expr, from, 0.2, 3500)).ok) { row.slow = "yes"; break; }
  }
  // 5. tap again and again, all over the screen (floor, walls, the sky): how many of the taps walk you?
  //     Last, because a tap can open a thing's own screen (a shop item, a casino table). One good tap is not enough: in the house the first tap worked and then every tap hit a wall and did nothing.
  let walked = 0;
  const missed = [];
  for (const [x, y] of MANY) {
    await closeCards(pg);
    await still(pg, expr);
    const from = await pg.evaluate(expr);
    const hit = await under(pg, x, y);
    await pg.touchscreen.tap(x, y);
    if ((await moved(pg, expr, from, 0.2, 3500)).ok) walked++;
    else missed.push(`(${x},${y}) on ${hit.slice(0, 60)}`);
  }
  row.many = `${walked}/${MANY.length}`;
  if (missed.length) row.note += `; taps that did nothing: ${missed.join(" · ")}`;
  if (shots) await pg.screenshot({ path: path.join(shots, `${c.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-end.png`) });
}

async function runCase(browser, c) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { try { localStorage.setItem("kib-cookie-consent", "no"); } catch { /* fine */ } });
  const pg = await ctx.newPage();
  const errors = [];
  pg.on("pageerror", (e) => errors.push(e.message.slice(0, 160)));
  const row = { name: c.name, entered: c.entered, tap: "?", many: "?", slow: "?", keys: c.keys ? "?" : "none", stick: c.stick ? "?" : "none", note: "" };
  try {
    await pg.goto(base + c.url, { waitUntil: "domcontentloaded", timeout: 240000 });
    await c.ready(pg);
    await pg.waitForTimeout(3500); // the fade in, the camera settling
    await probe(pg, ctx, c, row);
  } catch (e) {
    row.note = `COULD NOT TEST: ${String(e.message ?? e).split("\n")[0].slice(0, 160)}`;
    if (shots) await pg.screenshot({ path: path.join(shots, `${c.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-stuck.png`) }).catch(() => {});
  }
  if (errors.length) row.note += ` · page errors: ${[...new Set(errors)].slice(0, 2).join(" / ")}`;
  await ctx.close();
  return row;
}

// ── THE CAREER: the compound reached the way a player reaches it ──
// Default: the career's own drive-to-training screen on a made-up career (/star-drive3d-dev?career=1: the same
// component and wiring as the career page, on a page small enough for a 16 GB machine): the drive (Skip) → the
// compound → each door in and back out.
// --star-dev: the whole career page instead (a signed-out save, the drive's setting on): Home → Training → "Drive to
// training" → the same, then Home → Garden → the house, the street, the shop, the casino through the garden's cards.
// The career page needs about 5 GB for the dev server alone.
const fullCareer = args.includes("--star-dev");
async function runCareer(browser) {
  const { execFileSync } = await import("node:child_process");
  const save = fullCareer ? JSON.parse(execFileSync("npx", ["tsx", "scripts/star-sandbox/lunch-save.mts", "540"], { encoding: "utf8", maxBuffer: 64 << 20 })) : null;
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const pg = await ctx.newPage();
  const errors = [];
  pg.on("pageerror", (e) => errors.push(e.message.slice(0, 160)));
  const out = [];
  const step = async (name, entered, kind, extra, get) => {
    const c = { name: `career: ${name}`, entered, kind, ...extra };
    const row = { name: c.name, entered, tap: "?", many: "?", slow: "?", keys: c.keys ? "?" : "none", stick: c.stick ? "?" : "none", note: "" };
    const t0 = Date.now();
    try { await get(); await pg.waitForTimeout(3500); await probe(pg, ctx, c, row); }
    catch (e) { row.note = `COULD NOT TEST: ${String(e.message ?? e).split("\n")[0].slice(0, 160)}`; if (shots) await pg.screenshot({ path: path.join(shots, `${c.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-stuck.png`) }).catch(() => {}); }
    if (errors.length) { row.note += ` · page errors: ${[...new Set(errors)].slice(0, 2).join(" / ")}`; errors.length = 0; }
    out.push(row);
    console.log(`${failed(row) ? "FAIL" : "ok  "} ${row.name.padEnd(44)} tap ${row.tap.padEnd(4)} taps ${String(row.many).padEnd(4)} slow ${String(row.slow).padEnd(4)} keys ${row.keys.padEnd(5)} stick ${row.stick.padEnd(5)} ${Math.round((Date.now() - t0) / 1000)}s  ${row.note}`);
    return row;
  };
  const dismiss = async () => { for (let i = 0; i < 8; i++) { const b = pg.locator("button:visible").filter({ hasText: /^(Skip|Got it|OK|Not now|Close)$/i }).first(); if (!(await b.count())) break; try { await b.click({ timeout: 1500 }); } catch { break; } await pg.waitForTimeout(300); } };
  const gymReady = () => pg.waitForFunction(() => document.querySelector("[data-gym3d]")?.getAttribute("data-gym3d") === "ready" && window.__world3d?.debug?.().place === "gym", null, { timeout: 420000 });
  const compoundReady = async () => { await pg.waitForSelector("[data-drive-career=compound]", { timeout: 120000 }); await worldReady(pg, "compound"); await pg.waitForSelector("[data-drive-home]", { timeout: 420000 }); };
  const door = async (id) => { await pg.evaluate((d) => window.__world3d.tapId(d), id); await pg.waitForSelector("[data-act=use]", { timeout: 180000 }); await pg.click("[data-act=use]"); };
  const toHome = async () => { await pg.locator('[data-tour="nav-home"]').first().click(); await pg.waitForTimeout(1500); await dismiss(); };
  const garden = async (stand) => {
    if (!(await pg.evaluate(() => !!window.__garden3d))) { await toHome(); await pg.locator("button:visible").filter({ hasText: /Garden/i }).first().click(); }
    await pg.waitForFunction(() => !!window.__garden3d, null, { timeout: 420000 });
    await pg.waitForTimeout(3000);
    if (stand) { await pg.evaluate((s) => window.__garden3d.showView?.(s), stand); await pg.waitForTimeout(2500); }
  };
  const card = async (re) => { const b = pg.locator("button:visible").filter({ hasText: re }).first(); await b.waitFor({ state: "visible", timeout: 30000 }); await b.click(); };
  const W3 = { keys: true, stick: true };
  try {
    if (fullCareer) {
      await pg.goto(`${base}/star-dev`, { waitUntil: "domcontentloaded", timeout: 300000 });
      await pg.waitForTimeout(3000);
      await pg.evaluate((kv) => { localStorage.clear(); for (const [k, v] of Object.entries(kv)) localStorage.setItem(k, v); localStorage.setItem("kib-drive-to-training", "on"); }, save);
      await pg.reload({ waitUntil: "domcontentloaded" });
      await pg.locator('[data-tour="nav-training"]').first().waitFor({ state: "visible", timeout: 300000 });
      await pg.waitForTimeout(1500); await dismiss();
    } else {
      await pg.addInitScript(() => { try { localStorage.setItem("kib-cookie-consent", "no"); } catch { /* fine */ } });
      await pg.goto(`${base}/star-drive3d-dev?career=1`, { waitUntil: "domcontentloaded", timeout: 300000 });
    }
    // 1. the drive in, to the compound
    await step("compound after the drive", fullCareer ? "Training → Drive to training → the drive (Skip) → out of your car" : "the drive (Skip) → out of your car", "world", W3, async () => {
      if (fullCareer) {
        await pg.locator('[data-tour="nav-training"]').first().click(); await pg.waitForTimeout(1500); await dismiss();
        await pg.locator("[data-drive-card]").first().click();
      }
      await pg.waitForFunction(() => document.querySelector("[data-drive3d]")?.getAttribute("data-drive3d") === "ready", null, { timeout: 420000 });
      await pg.waitForTimeout(2500);
      await pg.click("[data-drive-skip]");
      await compoundReady();
    });
    await step("compound gym", "the compound's gym door", "world", W3, async () => { await door("door-gym"); await gymReady(); });
    await step("compound, back out of the gym", "the gym's \"‹ Outside\"", "world", W3, async () => { await pg.click("[data-gym-back]"); await compoundReady(); });
    await step("compound reception", "the compound's reception door", "world", W3, async () => { await door("door-reception"); await pg.waitForSelector("[data-drive-career=reception]", { timeout: 120000 }); await worldReady(pg, "reception"); });
    await step("compound, back out of reception", "reception's \"‹ Compound\"", "world", W3, async () => { await pg.click("[data-world3d-back]"); await compoundReady(); });
    await step("compound canteen", "the compound's canteen door", "world", W3, async () => { await door("door-canteen"); await pg.waitForSelector("[data-drive-career=canteen]", { timeout: 120000 }); await worldReady(pg, "canteen"); });
    await step("compound, back out of the canteen", "the canteen's \"‹ Compound\"", "world", W3, async () => { await pg.click("[data-world3d-back]"); await compoundReady(); });
    if (!fullCareer) { await ctx.close(); return out; }
    // 2. out of the compound without driving
    await pg.click("[data-drive-leave]").catch(() => {});
    await pg.waitForTimeout(2500);
    // 3. Home → Garden and its doors
    await step("garden", "Home → Garden", "garden", W3, () => garden(null));
    await step("house", "the garden's house door", "home", W3, async () => { await garden("house"); await card(/Your house/i); await pg.waitForFunction(() => !!window.__home3d, null, { timeout: 420000 }); });
    await step("garden, back out of the house", "the house's Back", "garden", W3, async () => { await pg.click("[data-home3d-back]"); await pg.waitForFunction(() => !!window.__garden3d && !window.__home3d, null, { timeout: 420000 }); });
    await step("street", "the garden's gate → High Street", "street", W3, async () => { await garden("gate"); await card(/High Street/i); await pg.waitForFunction(() => !!window.__street3d, null, { timeout: 420000 }); });
    await step("garden, back from the street", "the street's Back", "garden", W3, async () => { await pg.click("[data-street-back]"); await pg.waitForFunction(() => !!window.__garden3d && !window.__street3d, null, { timeout: 420000 }); });
    await step("shop", "the garden's shop doors", "shop", W3, async () => { await garden("shop"); await card(/^Shop/i); await pg.waitForFunction(() => !!window.__shop3d, null, { timeout: 420000 }); });
    await step("garden, back out of the shop", "the shop's Back", "garden", W3, async () => { await pg.locator('button[aria-label^="Back to the"]').first().click(); await pg.waitForFunction(() => !!window.__garden3d && !window.__shop3d, null, { timeout: 420000 }); });
    await step("casino", "the garden's casino door", "casino", W3, async () => { await garden("casino"); await card(/^Casino/i); await pg.waitForFunction(() => !!window.__casino3d, null, { timeout: 420000 }); });
  } catch (e) {
    console.log(`career run stopped: ${String(e.message ?? e).split("\n")[0]}`);
    if (shots) await pg.screenshot({ path: path.join(shots, "career-stopped.png") }).catch(() => {});
  }
  await ctx.close();
  return out;
}

const exact = args.includes("--exact"); // --only is ONE place name, matched in full (names have commas in them)
const todo = CASES.filter((c) => !only || (exact ? [only] : only.split(",")).some((o) => (exact ? c.name.toLowerCase() === o.toLowerCase() : c.name.toLowerCase().includes(o.toLowerCase()))));
const rows = [];
for (const c of todo) {
  // a fresh browser per place: software 3D leaks memory between places
  const browser = await launch();
  const t0 = Date.now();
  let row;
  try { row = await runCase(browser, c); } finally { await browser.close().catch(() => {}); }
  rows.push(row);
  console.log(`${failed(row) ? "FAIL" : "ok  "} ${row.name.padEnd(44)} tap ${row.tap.padEnd(4)} taps ${String(row.many).padEnd(4)} slow ${String(row.slow).padEnd(4)} keys ${row.keys.padEnd(5)} stick ${row.stick.padEnd(5)} ${Math.round((Date.now() - t0) / 1000)}s  ${row.note}`);
}
if (!only || only.split(",").some((o) => "career".includes(o.toLowerCase()))) {
  const browser = await launch();
  try { rows.push(...(await runCareer(browser))); } finally { await browser.close().catch(() => {}); }
}
console.log("\n| Place | How you got in | Tap to move | Taps that walked you | Slow press | Keys | Joystick |\n|---|---|---|---|---|---|---|");
for (const r of rows) console.log(`| ${r.name} | ${r.entered} | ${r.tap} | ${r.many} | ${r.slow} | ${r.keys} | ${r.stick} |`);
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(rows, null, 2));
const bad = rows.filter(failed);
process.exit(bad.length ? 1 : 0);

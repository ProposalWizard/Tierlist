#!/usr/bin/env node
/**
 * THE TRANSITION CLIPS' PROOF (lib/star/transitions/plan.ts, 28 Nov 2026): phone-size stills of each clip
 * on two careers, the contacts measured on the real meshes, and frame-by-frame films.
 *
 *   node scripts/transitions/stills.mjs [--base=http://localhost:3117] [--out=DIR] [--q=medium] [--film=garden-car:a] [kind:career ...]
 *
 * Stills: 390 × 844 at one pixel per point, 4 moments a clip (cookie banner and chat badge hidden).
 * Contacts (every 1/30 s, from window.__cutsceneDebug): the gripping hand's palm to the handle while it
 * grips (cm), and the body against your car's real triangles: each bone line (hips-chest-head, the arms,
 * the legs) tested against the car's body meshes (the door's gap is open; the cabin's dark pieces are not
 * counted, they are inside), the worst depth printed. Draw calls and triangles at each still.
 * Film: every frame stepped (window.__frameStep), then ffmpeg at 30 fps.
 */
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const args = process.argv.slice(2);
const flag = (k, d) => args.find((a) => a.startsWith(`--${k}=`))?.split("=").slice(1).join("=") ?? d;
const BASE = flag("base", "http://localhost:3117");
const OUT = flag("out", "/tmp/transitions");
const Q = flag("q", "medium");
const FILM = flag("film", "");
const only = args.filter((a) => !a.startsWith("--"));
const JOBS = only.length ? only : ["garden-car:a", "garden-car:b", "bay-out:a", "bay-out:b", "front-door:a", "front-door:b"];
const AT = { "garden-car": [0.5, 1.5, 2.55, 3.55], "bay-out": [0.4, 1.3, 2.2, 3.2], "front-door": [0.6, 1.5, 2.25, 3.05] };
fs.mkdirSync(OUT, { recursive: true });

const exe = fs.existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined;
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--disable-dev-shm-usage"] });
const log = (...a) => console.log(...a);

async function open(kind, career) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await ctx.addInitScript((q) => { try { localStorage.setItem("kib-cookie-consent", "no"); localStorage.setItem("star-3d-quality", q); } catch { /* fine */ } }, Q);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => log("  pageerror", e.message.slice(0, 240)));
  page.on("console", (m) => { if (m.type() === "error") log("  console", m.text().slice(0, 240)); });
  await page.goto(`${BASE}/star-transitions-dev?kind=${kind}&career=${career}&play=1&t=0`, { waitUntil: "load", timeout: 300000 });
  await page.waitForFunction(() => !!window.__transition && !!window.__frameStep && !!window.__cutsceneDebug, null, { timeout: 300000 });
  await page.addStyleTag({ content: "[data-cookie-banner],[data-chat-badge],#kib-cookie,.kib-chat-badge,.tr-float,[data-page-guide]{display:none!important}" });
  await page.waitForTimeout(600);
  return { ctx, page };
}

/** The contacts at t (in the page): hand to handle, body against the car's triangles. */
const measure = (page, ts) => page.evaluate(async (ts) => {
  const D = window.__cutsceneDebug, F = window.__frameStep, S = window.__cutscene;
  const you = D.cast.get("you").actor;
  const script = S.script;
  const reaches = script.tracks.filter((t) => t.type === "reach" && t.target && "prop" in t.target);
  const car = D.props.get("car"), door = D.props.get("door") ?? D.props.get("hdoor");
  const out = { grip: [], body: 0, bodyAt: null, bodyPart: null, seen: 0, seenAt: null, seenPart: null };
  const V = you.root.position.constructor;
  // the car's body meshes (not the cabin)
  const solids = [];
  if (car) car.group.traverse((o) => { if (o.isMesh && !o.userData.cameraPass && o.name !== "arch-liner") solids.push(o); });
  if (door) door.group.traverse((o) => { if (o.isMesh) solids.push(o); });
  const Raycaster = D.T.Raycaster;
  for (const t of ts) {
    F.seek(t);
    for (const r of reaches) {
      // at 95% weight and over (the director blends a reach in and out over 0.35 s)
      if (t < r.at + 0.3 || t > Math.max(r.at + 0.34, r.at + r.dur - 0.3)) continue;
      // the grip point (the palm's hold), not the wrist: what touches the handle
      const hand = you.gripFrame(r.hand, "grip").pos;
      door.group.updateMatrixWorld(true);
      const h = door.handles[r.target.handle];
      const hp = new V(h[0], h[1], h[2]).applyMatrix4(door.group.matrixWorld);
      out.grip.push([+t.toFixed(2), r.hand, +(hand.distanceTo(hp) * 100).toFixed(1)]);
    }
    if (Raycaster && solids.length) {
      const P = (n) => you.point(n);
      const segs = [["hips", "chest"], ["chest", "head"], ["shoulder.L", "hand.L"], ["shoulder.R", "hand.R"], ["hips", "knee.L"], ["hips", "knee.R"], ["knee.L", "feet"], ["knee.R", "feet"]];
      for (const [a, b] of segs) {
        const A = P(a), B = P(b);
        const dir = B.clone().sub(A); const len = dir.length(); if (len < 1e-3) continue; dir.normalize();
        const rc = new Raycaster(A, dir, 0, len);
        const hits = rc.intersectObjects(solids, false);
        if (hits.length) {
          // depth: how far past the surface the segment's end lies (the shorter side)
          const d = Math.min(hits[0].distance, len - hits[hits.length - 1].distance);
          let o = hits[0].object, inDoor = false; while (o) { if (o === door?.group) inDoor = true; o = o.parent; }
          if (d > out.body) { out.body = d; out.bodyAt = +t.toFixed(2); out.bodyPart = `${a}-${b} into the ${inDoor ? "door" : "car"} at ${hits[0].point.toArray().map((v) => v.toFixed(2)).join(",")}`; }
          // can the lens SEE it? the overlap's middle against the car between it and the camera
          const mid = A.clone().addScaledVector(dir, (hits[0].distance + hits[hits.length - 1].distance) / 2 || hits[0].distance);
          const cam = D.camera.position.clone(), toP = mid.clone().sub(cam), dist = toP.length();
          const vis = new Raycaster(cam, toP.normalize(), 0, dist - 0.04).intersectObjects(solids, false).length === 0;
          if (vis && d > out.seen) { out.seen = d; out.seenAt = +t.toFixed(2); out.seenPart = `${a}-${b}`; }
        }
      }
    }
  }
  out.body = +(out.body * 100).toFixed(1);
  out.seen = +(out.seen * 100).toFixed(1);
  return out;
}, ts);

/** The whole frame's draws and triangles (every pass: shadows, the scene, the post), at second t. */
const frameNumbers = (page, t) => page.evaluate((t) => {
  const r = window.__cutsceneDebug?.renderer; if (!r) return null;
  r.info.autoReset = false; r.info.reset();
  window.__frameStep.seek(t);
  const out = { draws: r.info.render.calls, tris: r.info.render.triangles };
  r.info.autoReset = true;
  return out;
}, t);

const summary = [];
for (const job of JOBS) {
  const [kind, career] = job.split(":");
  log(`${kind} · career ${career}`);
  const { ctx, page } = await open(kind, career);
  const info = await page.evaluate(() => window.__transition);
  log("  native", JSON.stringify({ car: info?.native?.car, tier: info?.native?.tier, wears: info?.native?.worn?.kind === "casual" ? info.native.worn.set.id : "kit", extras: (info?.native?.worn?.extras ?? []).map((e) => e.slot) }));
  const nums = [];
  for (const [i, t] of AT[kind].entries()) {
    await page.evaluate((t) => window.__frameStep.seek(t), t);
    await page.waitForTimeout(150);
    await page.evaluate((t) => window.__frameStep.seek(t), t);
    const f = path.join(OUT, `${kind}-${career}-${i + 1}.png`);
    await page.screenshot({ path: f });
    nums.push(await frameNumbers(page, t));
  }
  const dur = info?.duration ?? 4;
  const ts = []; for (let t = 0; t <= dur; t += 1 / 30) ts.push(t);
  const m = await measure(page, ts);
  const worstGrip = m.grip.reduce((a, g) => Math.max(a, g[2]), 0);
  log(`  frames ${JSON.stringify(nums)}`);
  log(`  hand on the handle: worst ${worstGrip} cm over ${m.grip.length} frames gripping; body into the car ${m.body} cm${m.bodyAt !== null ? ` (t=${m.bodyAt}, ${m.bodyPart})` : ""}; of it SEEN by the camera ${m.seen} cm${m.seenAt !== null ? ` (t=${m.seenAt}, ${m.seenPart})` : ""}`);
  summary.push({ job, worstGrip, grips: m.grip.length, body: m.body, bodyAt: m.bodyAt, bodyPart: m.bodyPart, seen: m.seen, seenAt: m.seenAt, frames: nums });
  if (FILM === job) {
    const dir = path.join(OUT, `film-${kind}-${career}`); fs.mkdirSync(dir, { recursive: true });
    let n = 0;
    for (let t = 0; t <= dur + 0.001; t += 1 / 30) { await page.evaluate((t) => window.__frameStep.seek(t), t); await page.screenshot({ path: path.join(dir, `f${String(n++).padStart(4, "0")}.png`) }); }
    // the clip twice and a beat of the hold, about ten seconds
    const mp4 = path.join(OUT, `${kind}-${career}.mp4`);
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-stream_loop", "1", "-framerate", "30", "-i", path.join(dir, "f%04d.png"), "-vf", "tpad=stop_mode=clone:stop_duration=1.5", "-pix_fmt", "yuv420p", "-c:v", "libx264", mp4]);
    log(`  film ${mp4}`);
  }
  await ctx.close();
}
fs.writeFileSync(path.join(OUT, "contacts.json"), JSON.stringify(summary, null, 1));
await browser.close();

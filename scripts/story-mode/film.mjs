#!/usr/bin/env node
/**
 * PICTURES OF THE STORY, one for every beat, with a check of each (6a, 25 Dec 2026). No website needed: it opens the
 * story bench by itself (scripts/story-mode/bench/bench.mjs); SITE=http://localhost:3000 uses a running one.
 *
 *   node scripts/story-mode/film.mjs --out=/tmp/ch1 --scene=rec-late
 *     It waits for the shared graphics lock by itself (GL_LOCK, else ../gl.lock) in turns of --turn=240 seconds at the
 *     most and lets go of it between them: never put it inside flock. NO_LOCK=1: on a machine of your own.
 *     --skip=6             the first six pictures are passed over   --dpr=1   a quicker, smaller picture (2)
 *     --scene=a,b,c        these scenes, each from its start   (or --ch=1: the chapter from its start)
 *     --flags=told=chips   what is already true                 --pick=shirt:boots,late:watch   which answers (else the first)
 *     --goals=0            nothing goes in                      --size=390x844,844x390,1440x900
 *     --beats=12           stop after so many pictures          --end=van-home   stop when this scene comes
 *     --want=line,answers,silence,match   which kinds of beat (default all)
 *     --q=medium|low       the 3D quality                       --list=pictures.json   what was seen, as data
 *     --kick=card,open,back,turned  play the matches for real, with a picture of these stages (kick.mjs; 1: all); else they are passed over
 *
 * Pictures: <out>/<size>/<scene>-<nn>-<kind>.png and a sheet per scene: <out>/<scene>-<size>.png.
 * It ends with 1 and says which when a speaker's head is out of the picture, words lie over a face, or an answer is off
 * the screen. This machine draws about a frame a second, so the scene is moved on by its own clock between pictures.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { openBench, openBrowser } from "./bench/bench.mjs";
import { playMatch } from "./kick.mjs";

const arg = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith("--")).map((a) => { const [k, ...v] = a.slice(2).split("="); return [k, v.length ? v.join("=") : "1"]; }));
const out = path.resolve(arg.out ?? "/tmp/story-film"), sizes = (arg.size ?? "390x844").split(","), want = new Set((arg.want ?? "line,answers,silence,match").split(","));
const picks = Object.fromEntries((arg.pick ?? "").split(",").filter(Boolean).map((x) => x.split(":"))), most = Number(arg.beats ?? 400);
const jobs = arg.scene ? arg.scene.split(",").map((id) => ({ name: id, q: `scene=${id}` })) : [{ name: `ch${arg.ch ?? 1}`, q: `ch=${arg.ch ?? 1}` }];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SHEET = `
import sys
from PIL import Image
out, W, cols, files = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
ims = []
for f in files:
    im = Image.open(f).convert("RGB"); ims.append(im.resize((W, round(im.height * W / im.width)), Image.LANCZOS))
H = max(i.height for i in ims); rows = -(-len(ims) // cols)
sheet = Image.new("RGB", (cols * (W + 6) + 6, rows * (H + 6) + 6), (14, 14, 16))
for k, im in enumerate(ims): sheet.paste(im, (6 + (k % cols) * (W + 6), 6 + (k // cols) * (H + 6)))
sheet.save(out)
`;

// ── the one that waits for its turns: one scene and one size at a time, a few pictures a turn ──
if (!process.env.FILM_TURN) {
  const bench = process.env.SITE ? null : await openBench(), site = process.env.SITE ?? bench.base, turn = Number(arg.turn ?? 240);
  const lock = process.env.GL_LOCK ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../gl.lock");
  const all = [], pass = process.argv.slice(2).filter((a) => !/^--(scene|size|skip|list|turn)=/.test(a));
  for (const size of sizes) for (const job of jobs) {
    let skip = Number(arg.skip ?? 0), idle = 0;
    for (;;) {
      const note = path.join(out, `.turn-${process.pid}.json`); fs.mkdirSync(out, { recursive: true }); fs.rmSync(note, { force: true });
      const cmd = ["timeout", "-k", "8", String(turn), "nice", "-n", "10", process.execPath, fileURLToPath(import.meta.url), ...pass, ...(arg.scene ? [`--scene=${job.name}`] : []), `--size=${size}`, `--skip=${skip}`];
      if (!process.env.NO_LOCK) cmd.unshift("flock", "-w", "7200", lock);
      await new Promise((ok) => spawn(cmd[0], cmd.slice(1), { stdio: "inherit", env: { ...process.env, SITE: site, FILM_TURN: String(turn), FILM_NOTE: note } }).on("exit", ok));
      const r = fs.existsSync(note) ? JSON.parse(fs.readFileSync(note, "utf8")) : { at: skip, seen: [] };
      fs.rmSync(note, { force: true });
      all.push(...r.seen);
      if (r.done) break;
      idle = r.at > skip ? 0 : idle + 1; skip = r.at;
      if (idle > 1) { console.log(`${job.name} ${size}: stuck after picture ${skip}`); all.push({ file: "-", bad: ["stuck"] }); break; }
      await sleep(1500);
    }
    for (const id of new Set(all.filter((f) => f.size === size).map((f) => f.scene))) {
      const [w, h] = size.split("x").map(Number), list = fs.readdirSync(path.join(out, size)).filter((f) => f.startsWith(`${id}-`) && /-\d\d-/.test(f)).sort().map((f) => path.join(out, size, f)).filter((f) => new RegExp(`/${id}-\\d\\d-`).test(f));
      try { execFileSync("python3", ["-I", "-c", SHEET, path.join(out, `${id}-${size}.png`), String(w > h ? 480 : 260), String(w > h ? 4 : 7), ...list]); console.log("sheet", path.join(out, `${id}-${size}.png`)); } catch (e) { console.log("no sheet:", String(e).slice(0, 200)); }
    }
  }
  bench?.close();
  if (arg.list) fs.writeFileSync(path.resolve(arg.list), JSON.stringify(all, null, 1));
  const bad = all.filter((r) => r.bad?.length);
  console.log(`${all.length} pictures, ${bad.length} with something wrong`);
  for (const r of bad) console.log(` - ${path.basename(r.file)} ${r.bad.join("; ")}`);
  process.exit(bad.length ? 1 : 0);
}
// ── one turn ──
const began = Date.now(), last = (Number(process.env.FILM_TURN) - 45) * 1000, skipTo = Number(arg.skip ?? 0);
const tell = (at, done) => fs.writeFileSync(process.env.FILM_NOTE, JSON.stringify({ at, done, seen }));
const stages = arg.kick && arg.kick !== "1" ? new Set(arg.kick.split(",")) : null;

const bench = null;
const base = process.env.SITE ?? bench.base;
const browser = await openBrowser();
const seen = [], wrong = [];
for (const size of sizes) {
  const [w, h] = size.split("x").map(Number), dir = path.join(out, size);
  fs.mkdirSync(dir, { recursive: true });
  for (const job of jobs) {
    const small = Math.min(w, h) < 560;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: small ? Number(arg.dpr ?? 2) : 1, isMobile: small, hasTouch: small });
    await ctx.addInitScript((q) => { try { localStorage.setItem("star-3d-quality", q); localStorage.setItem("kib-cookie-consent", "no"); } catch {} window.__talkHold = true; }, arg.q ?? "medium");
    const page = await ctx.newPage(), errs = [];
    page.on("pageerror", (e) => errs.push(String(e).slice(0, 240)));
    page.on("console", (m) => { if (/\[story\]|\[cutscene\]/.test(m.text()) || (arg.log && m.type() !== "debug")) errs.push(m.text().slice(0, 240)); });
    const files = [], shots = {};
    let n = 0, scene = "", t0 = Date.now(), over = false;
    try {
      await page.goto(`${base}/star-story-mode-dev?film=1&bare=1${arg.kick ? "&kick=1" : ""}&${job.q}${arg.flags ? `&flags=${encodeURIComponent(arg.flags)}` : ""}${arg.said ? `&said=${encodeURIComponent(arg.said)}` : ""}`, { waitUntil: "domcontentloaded", timeout: 120000 });
      await page.waitForFunction(() => window.__story, null, { timeout: 60000 });
      // the words over the picture are there from its first frame, and stay as long as a player would see them
      await page.addStyleTag({ content: ".sty-card0{animation:none!important;opacity:1}.sty-hint{animation:none!important}.sty-play[data-later='1'] .sty-card0{opacity:0}" });
      const state = () => page.evaluate(() => { const s = window.__story, v = s.view; return { waiting: s.waiting, scene: v.scene?.id ?? null, who: v.speaker, heard: v.heard, text: v.line?.text ?? null, answers: v.answers?.map((a) => a.id) ?? null, match: v.match?.match.id ?? null, black: v.black, title: v.title, shutter: window.__shutter?.seconds ?? null }; });
      const on = (secs) => page.evaluate((s) => { window.__story.stage.still?.(); window.__story.stage.skip?.(s); }, secs);
      const shoot = async (kind, st, secs) => {
        if (!want.has(kind) || n < skipTo) { if (want.has(kind)) n++; shots[st.scene ?? "-"] = (shots[st.scene ?? "-"] ?? 0) + 1; await page.evaluate((s) => { window.__story.stage.pause?.(true); window.__story.stage.skip?.(s); }, secs); return; }
        if (Date.now() - began > last) { over = true; return; }
        await on(secs);
        await page.evaluate((later) => { document.querySelector(".sty-play")?.setAttribute("data-later", later ? "1" : "0"); }, (shots[st.scene ?? "-"] = (shots[st.scene ?? "-"] ?? 0) + 1) > 2);
        await page.evaluate(() => new Promise((ok) => { window.__story.stage.still?.(); let k = 14; const f = () => (k-- > 0 ? requestAnimationFrame(f) : ok()); f(); }));
        await sleep(380);
        if (kind === "line") await page.waitForFunction(() => /line|answers/.test(document.querySelector("[data-talkui]")?.dataset.phase ?? ""), null, { timeout: 6000 }).catch(() => console.log("      (no words on the screen)"));
        const info = await page.evaluate((who) => {
          const box = (e) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.width, b.height].map(Math.round); };
          const s = window.__story.stage, P = s.on?.place, words = document.querySelector("[data-talk-words]");
          const head = who && P?.is?.(who) ? s.headOf(who) : null;
          return {
            words: words ? box(words) : null, answers: [...document.querySelectorAll("[data-choice],[data-silent]")].map(box), head: head && [head.x, head.y, head.r].map(Math.round),
            others: (head?.others ?? []).map((o) => [o.x, o.y, o.r].map(Math.round)), here: P?.here?.() ?? [], shot: P?.cam?.ask ? { ...P.cam.ask, at: undefined } : null, three: !!s.on,
          };
        }, st.who);
        const file = path.join(dir, `${st.scene ?? "-"}-${String(++n).padStart(2, "0")}-${kind}.png`);
        await page.screenshot({ path: file, timeout: 90000 });
        files.push({ file, scene: st.scene ?? "-" });
        const bad = [];
        const speaks = kind === "line" && st.who && st.who !== "narr" && !st.heard && info.here.includes(st.who), insert = ["thing", "hands", "feet", "eyes", "spot"].includes(info.shot?.on);
        if (speaks && info.three && !insert && (!info.head || info.head[0] < 0 || info.head[0] > w || info.head[1] < 0 || info.head[1] > h)) bad.push(`${st.who} speaks and his head is out of the picture`);
        if (info.words) for (const [x, y, r] of [...(info.head ? [info.head] : []), ...info.others]) {
          const [l, t, ww, hh] = info.words, dx = Math.max(l - x, 0, x - (l + ww)), dy = Math.max(t - y, 0, y - (t + hh));
          if (r > 9 && Math.hypot(dx, dy) < r * 0.75) { bad.push("the words are over a face"); break; }
        }
        for (const [l, t, ww, hh] of info.answers) if (l < -1 || t < -1 || l + ww > w + 1 || t + hh > h + 1) { bad.push("an answer is off the screen"); break; }
        const row = { file, size, scene: st.scene, kind, who: st.who, text: st.text, ...info, bad };
        seen.push(row); if (bad.length) wrong.push(row);
        tell(n, false);
        console.log(`${String(Math.round((Date.now() - t0) / 1000)).padStart(4)}s ${path.basename(file)}  ${st.who ?? ""}: ${(st.text ?? "").slice(0, 70)}${bad.length ? `   <<< ${bad.join("; ")}` : ""}`);
      };
      let quiet = 0;
      for (let k = 0; k < 4000 && n < most && !over; k++) {
        const st = await state();
        if (st.scene && st.scene !== scene) { if (arg.end === st.scene || (arg.scene && scene && st.scene !== job.name)) break; scene = st.scene; }
        if (st.shutter !== null) {
          quiet = 0;
          if (st.shutter > 0.6 && !st.black) await shoot("silence", st, Math.max(0.5, st.shutter * 0.72)); else await on(st.shutter);
          await page.evaluate(() => window.__shutter?.done());
        } else if (st.waiting === "line") {
          quiet = 0;
          await shoot("line", st, 1.15);
          await on(Math.min(3, 0.35 + 0.28 * (st.text ?? "").split(/\s+/).length) * 0.6);
          await page.evaluate(() => window.__story.next());
        } else if (st.waiting === "answer") {
          quiet = 0;
          await shoot("answers", st, 1.2);
          const id = await page.evaluate((p) => { const v = window.__story.view.answers; const id = (v.find((a) => Object.values(p).includes(a.id)) ?? v[0]).id; window.__story.pick(id); return id; }, picks);
          void id;
        } else if (st.waiting === "match") {
          quiet = 0;
          if (arg.kick && n >= skipTo) {
            const stage = (k) => k.replace(/^.*-/, "");
            await playMatch(page, async (kind) => { if (stages && !stages.has(stage(kind))) return; const file = path.join(dir, `${scene}-${String(++n).padStart(2, "0")}-match-${kind}.png`); await page.screenshot({ path: file, timeout: 90000 }); files.push({ file, scene }); seen.push({ file, size, scene, kind: `match-${kind}`, bad: [] }); tell(n, false); console.log(`${String(Math.round((Date.now() - t0) / 1000)).padStart(4)}s ${path.basename(file)}`); }, { goals: arg.goals !== "0" });
          } else await page.evaluate((goals) => { const m = window.__story.view.match.match; window.__story.player.matchDone(Object.fromEntries(m.moments.map((x) => [x.id, goals]))); }, arg.goals !== "0");
        } else if (st.waiting === "nothing" && scene) break;
        else if (++quiet > 900) { wrong.push({ file: "-", scene, bad: ["stuck"] }); console.log("stuck", JSON.stringify(st)); break; }
        await sleep(st.waiting === "place" ? 250 : 60);
      }
    } catch (e) { wrong.push({ file: "-", scene, bad: [String(e).slice(0, 200)] }); console.log("failed:", String(e).slice(0, 300)); await page.screenshot({ path: path.join(dir, `${job.name}-failed.png`) }).catch(() => {}); }
    if (errs.length) console.log("errors:", [...new Set(errs)].slice(0, 6));
    await ctx.close();
    tell(over ? n : n, !over && !wrong.some((r) => r.file === "-" && !/stuck/.test(String(r.bad))));
  }
}
await browser.close();
process.exit(0);

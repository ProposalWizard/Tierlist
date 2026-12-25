#!/usr/bin/env node
/**
 * PICTURES OF THE STORY, one for every beat, with a check of each (6a, 25 Dec 2026). No website needed: it opens the
 * story bench by itself (scripts/story-mode/bench/bench.mjs); SITE=http://localhost:3000 uses a running one.
 *
 *   flock -w 600 /home/user/wt/gl.lock nice -n 10 node scripts/story-mode/film.mjs --out=/tmp/ch1 --scene=rec-late
 *     --scene=a,b,c        these scenes, each from its start   (or --ch=1: the chapter from its start)
 *     --flags=told=chips   what is already true                 --pick=shirt:boots,late:watch   which answers (else the first)
 *     --goals=0            nothing goes in                      --size=390x844,844x390,1440x900
 *     --beats=12           stop after so many pictures          --end=van-home   stop when this scene comes
 *     --want=line,answers,silence,match   which kinds of beat (default all)
 *     --q=medium|low       the 3D quality                       --list=pictures.json   what was seen, as data
 *     --kick=1             play the matches for real, with a picture of every stage (kick.mjs); else they are passed over
 *
 * Pictures: <out>/<size>/<scene>-<nn>-<kind>.png and a sheet per scene: <out>/<scene>-<size>.png.
 * It ends with 1 and says which when a speaker's head is out of the picture, words lie over a face, or an answer is off
 * the screen. This machine draws about a frame a second, so the scene is moved on by its own clock between pictures.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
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

const bench = process.env.SITE ? null : await openBench();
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
    let n = 0, scene = "", t0 = Date.now();
    try {
      await page.goto(`${base}/star-story-mode-dev?film=1&bare=1${arg.kick ? "&kick=1" : ""}&${job.q}${arg.flags ? `&flags=${encodeURIComponent(arg.flags)}` : ""}${arg.said ? `&said=${encodeURIComponent(arg.said)}` : ""}`, { waitUntil: "domcontentloaded", timeout: 120000 });
      await page.waitForFunction(() => window.__story, null, { timeout: 60000 });
      // the words over the picture are there from its first frame, and stay as long as a player would see them
      await page.addStyleTag({ content: ".sty-card0{animation:none!important;opacity:1}.sty-hint{animation:none!important}.sty-play[data-later='1'] .sty-card0{opacity:0}" });
      const state = () => page.evaluate(() => { const s = window.__story, v = s.view; return { waiting: s.waiting, scene: v.scene?.id ?? null, who: v.speaker, heard: v.heard, text: v.line?.text ?? null, answers: v.answers?.map((a) => a.id) ?? null, match: v.match?.match.id ?? null, black: v.black, title: v.title, shutter: window.__shutter?.seconds ?? null }; });
      const on = (secs) => page.evaluate((s) => { window.__story.stage.still?.(); window.__story.stage.skip?.(s); }, secs);
      const shoot = async (kind, st, secs) => {
        await on(secs);
        if (!want.has(kind)) return;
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
        console.log(`${String(Math.round((Date.now() - t0) / 1000)).padStart(4)}s ${path.basename(file)}  ${st.who ?? ""}: ${(st.text ?? "").slice(0, 70)}${bad.length ? `   <<< ${bad.join("; ")}` : ""}`);
      };
      let quiet = 0;
      for (let k = 0; k < 4000 && n < most; k++) {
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
          if (arg.kick) {
            await playMatch(page, async (kind) => { const file = path.join(dir, `${scene}-${String(++n).padStart(2, "0")}-match-${kind}.png`); await page.screenshot({ path: file, timeout: 90000 }); files.push({ file, scene }); }, { goals: arg.goals !== "0" });
          } else await page.evaluate((goals) => { const m = window.__story.view.match.match; window.__story.player.matchDone(Object.fromEntries(m.moments.map((x) => [x.id, goals]))); }, arg.goals !== "0");
        } else if (st.waiting === "nothing" && scene) break;
        else if (++quiet > 900) { wrong.push({ file: "-", scene, bad: ["stuck"] }); console.log("stuck", JSON.stringify(st)); break; }
        await sleep(st.waiting === "place" ? 250 : 60);
      }
    } catch (e) { wrong.push({ file: "-", scene, bad: [String(e).slice(0, 200)] }); console.log("failed:", String(e).slice(0, 300)); await page.screenshot({ path: path.join(dir, `${job.name}-failed.png`) }).catch(() => {}); }
    if (errs.length) console.log("errors:", [...new Set(errs)].slice(0, 6));
    await ctx.close();
    // a sheet per scene
    for (const id of new Set(files.map((f) => f.scene))) {
      const list = files.filter((f) => f.scene === id).map((f) => f.file), W = w > h ? 480 : 260, cols = w > h ? 4 : 7;
      try { execFileSync("python3", ["-I", "-c", SHEET, path.join(out, `${id}-${size}.png`), String(W), String(cols), ...list]); console.log("sheet", path.join(out, `${id}-${size}.png`)); } catch (e) { console.log("no sheet:", String(e).slice(0, 200)); }
    }
  }
}
await browser.close(); bench?.close();
if (arg.list) fs.writeFileSync(path.resolve(arg.list), JSON.stringify(seen, null, 1));
console.log(`${seen.length} pictures, ${wrong.length} with something wrong`);
for (const r of wrong) console.log(` - ${path.basename(r.file)} ${r.bad.join("; ")}`);
process.exit(wrong.length ? 1 : 0);

/**
 * FILM THE TRAINING DRILLS BEING PASSED, level by level, in the real game (Everything Left O20, 25 Dec 2026).
 *
 *   npx tsx scripts/film/scenes/drills.mts <base url> <save.json> <out dir> pace:1 pace:15 power:1 technique:30 vision:15 freeKick:1 ...
 *
 * Each one: opens the career on the save with every level below it done, goes Training > the skill > the level, and
 * plays it with real touches. The kick is one the robot found for that level (scripts/training/kicks.mts); Pace waits
 * for the ring and flicks; Vision picks the free man. Frame-stepped (vclock.mjs), so the film is smooth and in time.
 * Writes <out>/<skill>-<level>/f00000.jpg ... and <skill>-<level>.json (seconds, tries, result). Join and caption them
 * with scripts/film/reel.py. A take that fails all three tries is taken again with another kick, up to 5 times.
 */
import fs from "node:fs";
import path from "node:path";
import { chromium, type Page } from "playwright";
import { installVClock, vStart, vCapture, vStep, vFrames } from "../vclock.mjs";
import { showTouches } from "../rec.mjs";
import { kick, matchPhase, pitchToGlass, tap } from "../hands.mts";
import { findKick, kickDir, rowAndSeed, type StrikeKind } from "../../training/kicks.mts";
import { buildStrikeFrom } from "../../../components/star/TrainingMinigame";
import { mulberry32 } from "../../../lib/star/season";
import { skillForLevel } from "../../../lib/star/trainingLevels";

const [BASE, SAVE, OUT, ...want] = process.argv.slice(2);
const FPS = 30, NAMES: Record<string, string> = { pace: "pace", power: "power", technique: "technique", vision: "vision", freeKick: "free kick" };
/** KICKS='[{"deg":2,"power":0.9,"cx":0,"cy":0.4}, …]': try these instead of the robot's best (a check, not a film). */
const TRY: { deg: number; power: number; cx: number; cy: number }[] = JSON.parse(process.env.KICKS ?? "[]");
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const raw = JSON.parse(fs.readFileSync(SAVE, "utf8")) as Record<string, string>;

function saveFor(skill: string, level: number): Record<string, string> {
  const out = { ...raw };
  for (const k of Object.keys(out)) {
    let c: Record<string, unknown>; try { c = JSON.parse(out[k]); } catch { continue; }
    if (!c?.contract) continue;
    const stars = Array.from({ length: 90 }, (_, i) => (i < level - 1 ? 3 : 0)), v = Math.round(skillForLevel(level));
    c.trainingStars = { ...(c.trainingStars as object), [skill]: stars };
    c.skills = { pace: v, power: v, technique: v, vision: v, freeKick: v, aerial: v };
    c.skillKeep = {}; c.energy = 100; c.trainedThisWeek = 0;
    const u = c.unlocks as { seen?: string[] } | undefined;
    if (u) u.seen = [...new Set([...(u.seen ?? []), "level-tut", ...Object.keys(NAMES).map((s) => `drill-${s}`)])];
    out[k] = JSON.stringify(c);
  }
  return out;
}

/** The stars card at the end of the drill: its words. */
const card = (p: Page) => p.evaluate(() => { const t = document.body.innerText.replace(/\s+/g, " "); const m = t.match(/first time!|(?:second|third) (?:go|try|time)|got there|try again|not this time|no stars|levels? \d+(?: to \d+)? (?:unlocked|open)/i); return m ? m[0] : null; });

for (const job of want) {
  const [skill, lv] = job.split(":"), level = Number(lv), dir = path.join(OUT, `${skill}-${level}`);
  const strike = skill === "power" || skill === "technique" || skill === "freeKick";
  const found = strike && !TRY.length ? findKick(skill as StrikeKind, level) : null;
  let done = false;
  for (let take = 0; take < 5 && !done; take++) {
    fs.rmSync(dir, { recursive: true, force: true });
    const b = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    await showTouches(ctx); await installVClock(ctx, { fps: FPS });
    await ctx.addInitScript(({ save }) => {
      sessionStorage.setItem("star-3d-notice-seen", "1"); if (sessionStorage.getItem("s")) return; sessionStorage.setItem("s", "1");
      localStorage.clear(); for (const [k, v] of Object.entries(save)) localStorage.setItem(k, v);
      localStorage.setItem("kib-cookie-consent", "no"); localStorage.setItem("star-career-saved-at-v1::anon", String(Date.now() + 1e6));
    }, { save: saveFor(skill, level) });
    const p = await ctx.newPage(), errs: string[] = []; p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(`${BASE}/star-dev`);
    for (let i = 0; i < 300; i++) { const st = await p.evaluate(() => { const e = document.querySelector<HTMLElement>("[data-intro-start]"); if (e) { e.click(); return ""; } return /next match|season over/i.test(document.body.innerText) ? "in" : ([...document.querySelectorAll("button")].find((x) => /^continue/i.test(x.innerText.trim()))?.click(), ""); }); if (st) break; await wait(200); }
    await wait(500); await tap(p, "^\\W*\\d* ?training"); await wait(700); await tap(p, `^\\W*${NAMES[skill]}`); await wait(700);
    if (level > 30) { await p.locator(`[data-level-set="${Math.ceil(level / 30)}"]`).click(); await wait(300); }
    const opened = await tap(p, `^level ${level}, `) || await p.evaluate((n) => { const e = document.querySelector<HTMLElement>(`[aria-label^="Level ${n}, "]`); e?.click(); return e?.getAttribute("aria-label") ?? ""; }, level);
    if (!opened) { console.log(job, "level not found"); await b.close(); break; }
    // The how-it-works card (level 1 of an old save): closed before the film starts.
    await wait(500); await tap(p, "^got it$"); await wait(350);
    await vStart(p, { scale: 2 }); if (!TRY.length || process.env.FILM) await vCapture(p, dir); let tries = 0, result: string | null = null;
    const t0 = Date.now(); let was = "", down = false;
    while ((tries < 3 || was === "result") && !result && vFrames(p) < FPS * 60) {
      if (skill === "pace") {
        // Tap to start, then wait for the ring to go green and flick away from him.
        const s = await p.evaluate(() => (window as unknown as { __fpKnock?: () => { phase: string; stage: string | null; away: number; grades: string[] } | null }).__fpKnock?.() ?? null);
        if (s?.phase === "ready") { await vStep(p, 10); await p.mouse.click(195, 520); await vStep(p, 2); continue; }
        // The thumb goes down as his ring closes and flicks the moment it is green (two frames, as quick as a person).
        if (s?.phase === "run" && s.stage === "wait" && !down) { await p.mouse.move(195, 610); await p.mouse.down(); down = true; }
        if (s?.phase === "run" && s.stage === "go") {
          if (!down) { await p.mouse.move(195, 610); await p.mouse.down(); }
          await p.mouse.move(195 + s.away * 60, 606); await vStep(p, 1); await p.mouse.move(195 + s.away * 130, 602); await p.mouse.up(); down = false;
        }
        if (s?.phase !== "run" && down) { await p.mouse.up(); down = false; }
        if (s?.phase === "result" && was !== "result") tries++;   // once a try, however long its word stays up
        was = s?.phase ?? "";
        await vStep(p, 1); result = await card(p); continue;
      }
      if (skill === "vision") {
        const v = await p.evaluate(() => { const w = (window as unknown as { __vision?: { phase(): string; best(): number; onGlass(): { x: number; y: number }[] | null; ball(): { x: number; y: number } | null } }).__vision; return w ? { phase: w.phase(), best: w.best(), men: w.onGlass(), ball: w.ball() } : null; });
        if (v?.phase === "play" && v.men && v.best >= 0) {
          tries++; await vStep(p, 11); const m = v.men[v.best];
          const kicks = await matchPhase(p).then(() => level >= 10);
          if (!kicks) await p.mouse.click(m.x, m.y);
          else { const d = Math.hypot(m.x - v.ball!.x, m.y - v.ball!.y); await kick(p, { from: v.ball!, to: { x: 2 * v.ball!.x - m.x, y: 2 * v.ball!.y - m.y } }, Math.min(0.95, 0.42 + d / 900 + take * 0.08), 0, 0.05); }
          for (let i = 0; i < FPS * 4 && !(result = await card(p)); i++) { await vStep(p, 1); const ph = await p.evaluate(() => (window as unknown as { __vision?: { phase(): string } }).__vision?.phase()); if (i > 10 && ph === "count") break; }
        } else { await vStep(p, 1); result = await card(p); }
        continue;
      }
      if ((await matchPhase(p)) !== "aim") { await vStep(p, 1); result = await card(p); continue; }
      await vStep(p, 16); tries++;
      const f = await p.evaluate(() => (window as unknown as { __starMatch: { frame(): { men: { role: string; x: number; y: number; cx: number; cy: number }[] } } }).__starMatch.frame().men);
      const by = (r: string) => f.find((m) => m.role === r)!, map = pitchToGlass([by("postL"), by("postR"), by("ball"), by("you")]);
      const v = Math.round(skillForLevel(level)), { row, seed } = rowAndSeed(skill as StrikeKind, level, v), setup = buildStrikeFrom(skill as StrikeKind, row, mulberry32(seed));
      const k = TRY.length ? TRY[(take * 3 + tries - 1) % TRY.length] : found!.kick!, d = kickDir(setup, k), ball = by("ball"), back = map(ball.x - d.x * 3, ball.y - d.y * 3);
      await kick(p, { from: { x: ball.cx, y: ball.cy }, to: back }, k.power, k.cx, k.cy);
      let said = "";
      for (let i = 0; i < FPS * 6 && !(result = await card(p)); i++) { await vStep(p, 1); if (TRY.length && !said) said = await p.evaluate(() => document.body.innerText.match(/\b(goal!?|saved|wide|over the bar|top corner!?|in the wall|blocked|off the (?:post|bar)|post|too high|short)\b/i)?.[0] ?? ""); if (i > 20 && (await matchPhase(p)) === "aim") break; }
      if (TRY.length) console.log(`   kick ${JSON.stringify(k)} → ${said || "?"}`);
    }
    await vStep(p, Math.round(FPS * 1.6));
    const words = await card(p); done = !!words && !/try again|not this|no stars/i.test(words);
    const n = vFrames(p);
    fs.writeFileSync(path.join(OUT, `${skill}-${level}.json`), JSON.stringify({ skill, level, take: take + 1, tries, result: words, seconds: +(n / FPS).toFixed(1), kick: found?.kick ?? null, errors: errs.slice(0, 3) }));
    console.log(job, `take ${take + 1}`, "tries", tries, "→", words, `${(n / FPS).toFixed(1)} s`, `(made in ${((Date.now() - t0) / 1000).toFixed(0)} s)`, errs.length ? "ERRORS " + errs[0].slice(0, 120) : "");
    await vCapture(p, null); await b.close();
  }
}

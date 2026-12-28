/**
 * FILM THE SIX RELATIONSHIP GAMES being played, on their test page (Everything Left O21 and O23, 25 Dec 2026).
 *
 *   npx tsx scripts/film/scenes/relgames.mts <base url> <out dir> [penalties talk session woodwork signing advert]
 *   ALL=1 …   plays every kick, to the result screen (without it: the first two)
 *
 * Real touches, frame-stepped (vclock.mjs). The kicks come from the robot (scripts/training/kicks.mts): it aims where
 * the manager points, at the woodwork, or past the keeper. Writes <out>/<game>/f00000.jpg ...; join them with reel.py.
 */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { installVClock, vStart, vCapture, vStep, vFrames } from "../vclock.mjs";
import { showTouches } from "../rec.mjs";
import { kick, matchPhase, pitchToGlass, tap } from "../hands.mts";
import { bestKick, kickThat, type Kick } from "../../training/kicks.mts";
import { buildStrike } from "../../../components/star/TrainingMinigame";
import { mulberry32 } from "../../../lib/star/season";
import { spotOf } from "../../../lib/star/bossPenalties";
import { SESSION_FIRST_LEVEL } from "../../../lib/star/bossSession";
import { touchingFrame } from "../../../lib/star/relationships";
import { CX } from "../../../lib/star/pitch";

const [BASE, OUT, ...asked] = process.argv.slice(2), FPS = 30, FEET = { power: 40, technique: 40 };
const GAMES: Record<string, { page: string; boss?: string; most: number }> = {
  penalties: { page: "The manager", boss: "penalties", most: 2 }, talk: { page: "The manager", boss: "talk", most: 2 }, session: { page: "The manager", boss: "session", most: 2 },
  woodwork: { page: "Woodwork", most: 3 }, signing: { page: "Signing", most: 6 }, advert: { page: "Shoot an advert", most: 5 },
};
for (const game of asked.length ? asked : Object.keys(GAMES)) {
  const g = { ...GAMES[game] }, dir = path.join(OUT, game); fs.rmSync(dir, { recursive: true, force: true });
  if (process.env.ALL && g.boss) g.most = 9;
  const b = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  await showTouches(ctx); await installVClock(ctx, { fps: FPS });
  await ctx.addInitScript(() => { sessionStorage.setItem("star-3d-notice-seen", "1"); localStorage.setItem("kib-cookie-consent", "no"); localStorage.setItem("star-3d-quality", "medium"); });
  const p = await ctx.newPage(); p.on("pageerror", (e) => console.log(`[${game}]`, e.message.slice(0, 160)));
  await p.goto(`${BASE}/star-relgames-dev`); await p.waitForSelector(`button[aria-label^="Play ${g.page}"]`, { timeout: 60000 });
  await p.click(`button[aria-label^="Play ${g.page}"]`); await p.waitForTimeout(800);
  if (g.boss) { await p.click(`[data-boss-game="${g.boss}"]`); await p.waitForTimeout(game === "talk" ? 9000 : 1500); }
  const t0 = Date.now(); await vStart(p, { scale: 2 }); await vCapture(p, dir); await vStep(p, 14);
  const men = () => p.evaluate(() => (window as unknown as { __starMatch: { frame(): { men: { role: string; x: number; y: number; cx: number; cy: number }[] } } }).__starMatch.frame().men);
  let done = 0;
  if (game === "signing") {
    await p.click("[data-start]");
    for (let i = 0; i < FPS * 25 && done < g.most; i++) {
      await vStep(p, 1); const want = await p.evaluate(() => document.querySelector("[data-fan]")?.getAttribute("data-fan") ?? "");
      if (!want) continue;
      if (want === "press") { await vStep(p, 40); done++; continue; }   // a journalist: let them pass
      for (const item of want.split("+")) { await vStep(p, 9); await p.click(`[data-item="${item}"]`); await vStep(p, 2); }
      done++; await vStep(p, 6);
    }
  } else if (game === "advert") {
    for (let i = 0; i < FPS * 30 && done < g.most; i++) {
      await vStep(p, 1);
      const on = await p.evaluate(() => { const m = document.querySelector<HTMLElement>("[data-mark]")?.getBoundingClientRect(), line = document.querySelector("[data-mark]")?.nextElementSibling?.getBoundingClientRect(); return !!m && !!line && Math.abs(line.x + line.width / 2 - (m.x + m.width / 2)) < m.width * 0.3; });
      if (on && i > 8) { await p.click("[data-action]"); done++; i = 0; await vStep(p, 10); }
    }
  } else if (game === "talk") {
    for (; done < g.most; done++) { await vStep(p, 34); const r = await p.locator("[data-reply]").all(); if (!r.length) break; await r[done % r.length].click(); await vStep(p, Math.round(FPS * 1.9)); }
  } else {
    for (; done < g.most; done++) {
      let over = false; const ended = () => p.evaluate(() => [...document.querySelectorAll("button")].some((x) => /^continue/i.test(x.textContent?.trim() ?? "")));
      for (let i = 0; i < FPS * 5 && (await matchPhase(p)) !== "aim" && !(over = await ended()); i++) await vStep(p, 1);
      if (over || (await ended())) break;
      await vStep(p, 12);
      const f = await men(), by = (r: string) => f.find((m) => m.role === r)!, ball = by("ball"), map = pitchToGlass([by("postL"), by("postR"), by("ball"), by("you")]);
      let k: Kick | null, setup = buildStrike("power", 1, done, mulberry32(1), { trainingLevel: 1, power: FEET.power });
      setup.scenario.ball = { x: ball.x, y: ball.y }; setup.scenario.defenders = [];
      if (game === "penalties") { const want = await p.evaluate(() => document.querySelector("[data-boss-ask]")?.getAttribute("data-boss-ask") ?? ""); k = kickThat((n, was) => was.y > 0 && n.y <= 0 && spotOf(n.x, n.z) === want, setup, FEET); }
      else if (game === "woodwork") k = kickThat((n) => touchingFrame(n), setup, FEET);
      else { const seed = 1 * 5113 + 1 * 173, make = () => buildStrike("power", 1, done, mulberry32(seed + done * 911), { trainingLevel: SESSION_FIRST_LEVEL + done, power: FEET.power }); setup = make(); k = bestKick("power", make, 0.5, 40).kick; }
      if (!k) { console.log(game, "no kick found"); break; }
      const a = Math.atan2(-ball.y, CX - ball.x) + (k.deg * Math.PI) / 180;
      await kick(p, { from: { x: ball.cx, y: ball.cy }, to: map(ball.x - Math.cos(a) * 3, ball.y - Math.sin(a) * 3) }, k.power, k.cx, k.cy);
      await vStep(p, Math.round(FPS * 2.6));
    }
  }
  await vStep(p, FPS); const n = vFrames(p);
  console.log(game, "played", done, `${(n / FPS).toFixed(1)} s (made in ${((Date.now() - t0) / 1000).toFixed(0)} s)`, (await p.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 120))));
  await vCapture(p, null); await b.close();
}

/**
 * EVERY SCREEN BETWEEN FULL TIME AND HOME, one still each (Everything Left N2, 25 Dec 2026).
 *
 *   node scripts/film/scenes/after-sim.mjs <base url> <save.json> <out dir>
 *
 * save.json: scripts/star-sandbox/match-save.mts. Presses Play, sims the match, then takes a still of each screen
 * once it has settled and presses its own way on, until Home. TAP="<selector>": also tap that and take one more. A simmed match skips the phone's reactions (the game's rule).
 */
import fs from "node:fs"; import path from "node:path"; import { chromium } from "playwright";
const [BASE, SAVE, OUT] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), t0 = Date.now(), at = () => (Date.now() - t0) / 1000, log = (...a) => console.log(at().toFixed(1), ...a);
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
await ctx.addInitScript((save) => { if (sessionStorage.getItem("s")) return; sessionStorage.setItem("s", "1"); localStorage.clear(); for (const [k, v] of Object.entries(save)) localStorage.setItem(k, v);
  localStorage.setItem("star-career-phase-v1::anon", JSON.stringify({ phase: "dashboard" })); localStorage.setItem("star-career-saved-at-v1::anon", String(Date.now() + 1e6)); localStorage.setItem("kib-cookie-consent", "no"); localStorage.setItem("kib-admin-mode", "off"); }, JSON.parse(fs.readFileSync(SAVE, "utf8")));
const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
await p.goto(BASE + "/star-dev", { waitUntil: "domcontentloaded", timeout: 180000 });
const text = () => p.evaluate(() => document.body.innerText.replace(/\s+/g, " ").trim()).catch(() => "");
const press = async (re) => { const q = p.locator("button:visible:enabled").filter({ hasText: re }).first(); if (!(await q.count())) return ""; const t = (await q.innerText().catch(() => "")).replace(/\s+/g, " ").trim(); return (await q.click({ timeout: 2500 }).then(() => true).catch(() => false)) ? t.slice(0, 40) || "button" : ""; };
let sim = false;
while (!sim && at() < 90) {
  const intro = p.locator("[data-intro-start]").first(); if (await intro.isVisible().catch(() => false)) { await intro.click().catch(() => {}); await wait(1200); continue; }
  if (await press(/^\s*got it\s*$/i)) { await wait(500); continue; }
  const talk = await p.evaluate(() => { const e = [...document.querySelectorAll(".fixed.inset-0")].find((x) => x.innerText.trim() && x.getBoundingClientRect().height > 0 && !x.querySelector("button")); return e ? e.innerText.replace(/\s+/g, " ").slice(0, 60) : ""; }).catch(() => "");
  if (talk) { log("someone talks:", talk); await p.mouse.click(240, 700); await wait(700); continue; }
  const simBtn = p.locator('button[aria-label="Sim this match"]:visible').first();
  if (await simBtn.count()) { if (await simBtn.click({ timeout: 2500 }).then(() => true).catch(() => false)) { log("pressed Sim"); sim = true; break; } }
  const h = await press(/^\s*(thanks!?|got it|ok|not now|close|load.*|continue.*)\s*$/i) || await press(/^▶? ?play$/i); if (h) { log("pressed", h); await wait(250); continue; }
  if (process.env.PEEK) await p.screenshot({ path: path.join(OUT, "peek.jpg"), type: "jpeg", quality: 60 });
  await wait(900);
}
let n = 0, last = "";
while (sim && at() < 170) {
  await wait(3800); const now = await text();
  const home = await p.locator('[data-tour="nav-play"]').isVisible().catch(() => false);
  if (process.env.HTML) fs.writeFileSync(path.join(OUT, `${n + 1}.html`), await p.content());
  n++; await p.screenshot({ path: path.join(OUT, `${n}${home ? "-home" : ""}.jpg`), type: "jpeg", quality: 88 }); log("still", n, home ? "HOME" : now.slice(0, 90)); if (home) break;
  const extra = process.env.TAP && p.locator(process.env.TAP).first(); if (extra && await extra.isVisible().catch(() => false)) { await extra.click(); await wait(900); await p.screenshot({ path: path.join(OUT, `${n}b.jpg`), type: "jpeg", quality: 88 }); log("tapped", process.env.TAP); }
  for (let i = 0; i < 8; i++) { const h = await press(/^\W*(run the draw|start negotiation|push for more|higher|sign for .*|sign contract)\W*$/i) || await press(/^\s*(got it|skip ›|next|next ▸|continue\b.*|done|see the.*|skip.*|home|show.*|ok|close)\W*$/i); if (h) log("  pressed", h); else await p.mouse.click(195, 700); await wait(700); const t = await text(); if (t.slice(0, 60) !== now.slice(0, 60)) break; }
  if (now === last) { log("stuck"); break; } last = now;
}
log("done", n, errs.slice(0, 3).join(" | ")); await b.close();

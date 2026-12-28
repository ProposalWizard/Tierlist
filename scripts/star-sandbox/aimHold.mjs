// node scripts/star-sandbox/aimHold.mjs PORT [seconds]
// The real match in 3D, every kind of chance: ten seconds standing over the ball, every man watched. Fails when what is laid
// over a man's clip (style3d/boneLean.ts) turns a bone further than it did in the first second, or a bone is not its own size:
// that is how a crouching defender's head once swelled until it filled the screen. Needs the site running; about a minute.
import { chromium } from "playwright";
import { installVClock, vStart, vStep } from "../film/vclock.mjs";
const port = process.argv[2] ?? "3000", seconds = Number(process.argv[3] ?? 10), FPS = 30;
const br = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const cx = await br.newContext({ viewport: { width: 390, height: 844 } });
await installVClock(cx, { fps: FPS });
await cx.addInitScript(() => localStorage.setItem("star-3d-quality", "medium"));
const p = await cx.newPage(); let bad = 0, men = 0;
await p.goto(`http://127.0.0.1:${port}/star-mss-dev?tod=day&wide=1`, { waitUntil: "domcontentloaded", timeout: 200000 });
await p.waitForFunction(() => window.__starMatch?.phase, null, { timeout: 150000 });
const press = (t) => p.evaluate((s) => { const b = [...document.querySelectorAll("button")].find((x) => x.textContent.trim().toLowerCase() === s); b?.click(); return !!b; }, t.toLowerCase());
const KINDS = ["one on one", "through ball", "long range", "cutback", "byline cross", "corner", "free kick", "penalty", "header", "volley", "tight angle", "midfield pass", "buildup"];
let first = true;
for (const kind of KINDS) {
  if (!(await press(kind))) { console.log(`- ${kind}: not on the page`); continue; }
  if (first) { await p.waitForFunction(() => window.__starMatch?.phase?.() === "aim" && window.__engineView3dBall, null, { timeout: 150000 }); await p.waitForTimeout(1500); await vStart(p); await p.evaluate(() => { window.__view3dSkipDraw = true; window.__ev3dDiag = { bones: ["Head"] }; }); first = false; }
  for (let k = 0; k < 900; k++) { await vStep(p, 1); await new Promise((r) => setTimeout(r, 15)); if (await p.evaluate(() => window.__starMatch?.phase?.() === "aim" && !window.__starMatch.leadIn?.() && !!window.__ev3dDiag?.now)) break; }
  const seen = {}; let n = 0;
  for (let k = 1; k <= seconds * FPS; k++) {
    await vStep(p, 1);
    const s = await p.evaluate(() => (window.__starMatch?.phase?.() === "aim" ? Object.entries(window.__ev3dDiag.now.men).map(([id, m]) => [id, m.laid.turn, m.laid.size, m.st]) : null));
    if (!s) break;
    n = k;
    for (const [id, turn, size, st] of s) { const m = (seen[id] ??= { a: 0, b: 0, size: 1, st }); if (k <= FPS) m.a = Math.max(m.a, turn); else if (turn > m.b) { m.b = turn; m.st = st; } m.size = Math.max(m.size, size); }
  }
  // (his eyes may follow a ball or a man that moves: a turn may grow, but never past what a neck does)
  const wrong = Object.entries(seen).filter(([, m]) => m.b > Math.max(m.a + 12, 45) || m.size > 1.02);
  men += Object.keys(seen).length; bad += wrong.length;
  const most = Object.entries(seen).sort((x, y) => y[1].b - x[1].b)[0];
  console.log(`${wrong.length ? "✗" : "✓"} ${kind}: ${Object.keys(seen).length} men, ${(n / FPS).toFixed(1)} s; most turned ${most?.[1].b.toFixed(0)}° (${most?.[0]}, ${most?.[1].st}), worst size ${Math.max(1, ...Object.values(seen).map((m) => m.size)).toFixed(3)}${wrong.map(([id, m]) => ` | ${id} ${m.st}: ${m.a.toFixed(0)}° to ${m.b.toFixed(0)}°, size ${m.size.toFixed(2)}`).join("")}`);
}
await br.close(); console.log(bad ? `${bad} men wrong` : `all right: ${men} men`); process.exit(bad ? 1 : 0);

import { createRequire } from 'node:module'; import fs from 'node:fs';
const { chromium } = createRequire('/home/user/Tierlist/')('playwright');
import { installVClock, vStart, vCapture, vDiscard, vStep, vUntil, vStopAudio, encode, vFrames } from '/home/user/Tierlist/scripts/film/vclock.mjs';
const O = process.argv[2], MAX = +(process.argv[3] || 8), T0 = Date.now(), LIM = +(process.argv[4] || 100) * 1000;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] });
const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await installVClock(c, { fps: 60 }); const p = await c.newPage(); p.on('pageerror', e => { if (!/ydrat/.test(e.message)) console.log('ERR', e.message.slice(0, 120)) });
const cl = async r => { await p.getByRole('button', { name: r }).last().click(); await p.waitForTimeout(400) };
await p.goto('http://localhost:3907/star-dev', { waitUntil: 'load', timeout: 60000 }); await p.waitForTimeout(1500);
const inp = p.locator('input[type=text], input:not([type])'); await inp.nth(0).fill('Harry'); await inp.nth(1).fill('Star'); await cl(/Continue/); await cl(/^ST$/); await cl(/Continue/);
await p.waitForFunction(() => !/Loading clubs/.test(document.body.innerText), null, { timeout: 40000 }); await p.waitForTimeout(300);
await p.locator('button').filter({ hasText: /^Arsenal$/ }).first().click(); console.log('club', ((Date.now()-T0)/1000)|0); await cl(/Start Career/); await p.waitForTimeout(700);
await cl(/Play/); await p.addStyleTag({ content: 'nextjs-portal{display:none!important}' }); await cl(/Play Match/); await p.waitForTimeout(900);
await p.evaluate(() => { const cv = document.querySelector('canvas'); window.scrollTo(0, cv.getBoundingClientRect().top + scrollY - 200) }); console.log('in match', ((Date.now() - T0) / 1000) | 0);
await vStart(p); const kept = []; let k = 0;
const st = () => p.evaluate(() => { const s = window.__jul.s.current, cv = document.querySelector('canvas'), r = cv.getBoundingClientRect(), v = s.viewport; return { kind: s.kind, ball: s.ball, gk: s.keeper.pos ?? s.keeper, def: s.defenders, v, r: { x: r.left, y: r.top, w: r.width, h: r.height } } });
for (let i = 0; i < MAX && Date.now() - T0 < LIM; i++) {
  const s = await st(); const P = (x, y) => [s.r.x + (x - s.v.x1) / (s.v.x2 - s.v.x1) * s.r.w, s.r.y + (y - s.v.y1) / (s.v.y2 - s.v.y1) * s.r.h];
  const dir = `${O}/t${i}`; fs.mkdirSync(dir, { recursive: true }); await p.evaluate(() => { window.__julOut = null });
  const mark = await vCapture(p, dir); await vStep(p, 24);
  const gx = s.gk.x ?? 50, tx = gx > 50 ? 43.5 : 56.5, dx = s.ball.x - tx, dy = s.ball.y - 0, L = Math.hypot(dx, dy), pull = 30; const ex = s.ball.x + dx / L * pull, ey = s.ball.y + dy / L * pull;
  const [ax, ay] = P(s.ball.x, s.ball.y), [zx, zy] = P(ex, ey); await p.mouse.move(ax, ay); await p.mouse.down();
  for (let q = 1; q <= 30; q++) { const e = 1 - (1 - q / 30) ** 3; await p.mouse.move(ax + (zx - ax) * e, ay + (zy - ay) * e); await vStep(p, 1) } await vStep(p, 14); await p.mouse.up(); await vStep(p, 26);
  const cb = await p.evaluate(() => { const e = [...document.querySelectorAll('svg')].find(x => x.querySelector('#ballShade')); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width / 2] });
  if (!cb) { console.log(i, s.kind, 'no contact ball', JSON.stringify(s.ball)); await vCapture(p, null); await vDiscard(p, mark); await vStep(p, 60); continue }
  await p.mouse.click(cb[0] + cb[2] * .05, cb[1] - cb[2] * .1); const got = await vUntil(p, () => !!window.__julOut, 420); const out = await p.evaluate(() => window.__julOut); await vStep(p, 84); await vCapture(p, null);
  const n = fs.readdirSync(dir).length; console.log(i, s.kind, out, n, 'frames', ((Date.now() - T0) / 1000) | 0, 's');
  if (out === 'goal') { kept.push({ i, dir, mark, n, kind: s.kind }) } else { await vDiscard(p, mark); fs.rmSync(dir, { recursive: true }) }
  if (kept.length >= 2) break;
  const s0 = JSON.stringify(s.ball); await vUntil(p, z => JSON.stringify(window.__jul.s.current.ball) !== z && !document.body.innerText.includes('SIM') , 700, s0); await vStep(p, 20);
}
fs.writeFileSync(`${O}/kept.json`, JSON.stringify(kept)); if (kept.length) { await vStopAudio(p, `${O}/a.wav`); for (const q of kept) encode(q.dir, `${O}/a.wav`, `${O}/jul-goal-${q.i}.mp4`, { fps: 60, outFps: 60, audioAtS: q.mark + 1 / 60, width: 780, crf: 16 }) } console.log('kept', kept.length, ((Date.now() - T0) / 1000) | 0); await b.close();

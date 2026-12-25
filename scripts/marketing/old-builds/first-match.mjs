import { createRequire } from 'node:module'; import fs from 'node:fs';
const { chromium } = createRequire('/home/user/Tierlist/')('playwright');
import { installVClock, vStart, vCapture, vStep, vUntil, vStopAudio, encode } from '/home/user/Tierlist/scripts/film/vclock.mjs';
const O = process.argv[2], T0 = Date.now(), LIM = +(process.argv[3] || 300) * 1000; const el = () => ((Date.now() - T0) / 1000) | 0;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] });
const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await installVClock(c, { fps: 30 }); const p = await c.newPage(); p.on('pageerror', e => { if (!/ydrat/.test(e.message)) console.log('ERR', e.message.slice(0, 120)) });
const cl = async r => { await p.getByRole('button', { name: r }).last().click(); await p.waitForTimeout(400) };
await p.goto('http://localhost:3908/star-dev', { waitUntil: 'load', timeout: 60000 }); await p.waitForTimeout(1500);
const inp = p.locator('input[type=text], input:not([type])'); await inp.nth(0).fill('Harry'); await inp.nth(1).fill('Star'); await cl(/Continue/); await cl(/^ST$/); await cl(/Continue/);
await p.waitForFunction(() => !/Loading clubs/.test(document.body.innerText), null, { timeout: 40000 }); await p.waitForTimeout(300);
await p.locator('button').filter({ hasText: /^Arsenal$/ }).first().click(); await cl(/Start Career/); await p.waitForTimeout(700);
await cl(/Play/); await p.addStyleTag({ content: 'nextjs-portal{display:none!important}' }); await vStart(p); await p.getByRole('button', { name: /Play Match/ }).last().click(); await vStep(p, 2); await p.evaluate(() => { const q = [...document.querySelectorAll('div')].find(d => /aspect-\[3\/4\]/.test(d.className)); window.scrollTo(0, q.getBoundingClientRect().top + scrollY - 56) }); await vStep(p, 1); console.log('top', await p.evaluate(() => [...document.querySelectorAll('div')].find(d => /aspect-\[3\/4\]/.test(d.className)).getBoundingClientRect().top));
const dir = O + '/m'; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); await vCapture(p, dir); const log = []; let f = 0; const step = async n => { await vStep(p, n); f += n };
const txt = () => p.evaluate(() => { const t = document.body.innerText; const m = t.split('COMMENTARY')[1] || ''; return { prompt: /TAP where to aim/.test(t), ft: /Full Time/.test(t), line: m.trim().split('\n').slice(0, 3).join(' / ') } });
let last = '';
while (Date.now() - T0 < LIM) {
  const s = await txt(); if (s.line !== last) { log.push([+(f / 30).toFixed(2), s.line]); last = s.line }
  if (s.ft) { await step(30); break }
  if (s.prompt) { await step(14); const r = await p.evaluate(() => { const q = [...document.querySelectorAll('div')].find(d => /aspect-\[3\/4\]/.test(d.className)); const k = q.getBoundingClientRect(); const g = [...q.querySelectorAll('div')].find(d => d.textContent === 'GK')?.getBoundingClientRect(); return { x: k.left, y: k.top, w: k.width, h: k.height, gk: g ? (g.left + g.width / 2 - k.left) / k.width * 100 : 50 } });
    const tx = r.gk > 50 ? 43 : 57; await p.mouse.click(r.x + r.w * tx / 100, r.y + r.h * .015); await step(18); const e = await txt(); log.push([+(f / 30).toFixed(2), 'AFTER TAP: ' + e.line]); last = e.line; await step(44) } else await step(4);
}
await vCapture(p, null); await vStopAudio(p, O + '/a.wav').catch(() => { }); fs.writeFileSync(O + '/log.json', JSON.stringify(log, null, 0)); encode(dir, null, O + '/first-version-match.mp4', { fps: 30, outFps: 30, width: 780, crf: 16 }); console.log('done', f, 'frames', el(), 's'); for (const l of log) console.log(l.join(' | ').slice(0, 170)); await b.close();

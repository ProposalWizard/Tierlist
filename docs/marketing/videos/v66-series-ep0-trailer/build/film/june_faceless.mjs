// The June film again (scripts/marketing/old-builds/june-draft.mjs), with every player's photo swapped for the grey silhouette (faceless.py). node june_faceless.mjs <out folder> <pictures folder> [port] [seed]
// The seed only makes the spin repeatable: 6 lands on Liverpool 2019/20.
import { createRequire } from 'node:module'; import fs from 'node:fs';
const { chromium } = createRequire('/home/user/Tierlist/')('playwright');
import { installVClock, vStart, vCapture, vStep, vUntil, encode } from '/home/user/Tierlist/scripts/film/vclock.mjs';
const O = process.argv[2], CARDS = process.argv[3], PORT = process.argv[4] || 3183, SEED = +(process.argv[5] || 6), T0 = Date.now();
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] });
const c = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2.25 }); await installVClock(c, { fps: 30 });
await c.addInitScript(s => { let a = s * 7919; window.__seed = () => { Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } } }, SEED);
await c.route(/sofifa\.net|player-portraits/, r => r.fulfill({ path: CARDS + '/plain.png', contentType: 'image/png' }));
const p = await c.newPage(); p.on('pageerror', e => { if (!/ydrat/.test(e.message)) console.log('ERR', e.message.slice(0, 120)) });
await p.goto(`http://localhost:${PORT}/draft`, { waitUntil: 'load', timeout: 60000 }); await p.waitForTimeout(1500);
await p.evaluate(() => { const m = document.createElement('div'); m.id = '__cur'; m.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;width:24px;height:24px;pointer-events:none;transform:translate(700px,560px)'; m.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24"><path d="M4 2l15 11.5-6.6 1 3.8 7-3 1.6-3.7-7.1L4 20.6z" fill="#fff" stroke="#111" stroke-width="1.4"/></svg>'; document.body.appendChild(m) });
await p.addStyleTag({ content: 'nextjs-portal{display:none!important}' }); await p.getByRole('button', { name: /Start Draft/ }).click();
await p.waitForFunction(() => /SPIN/.test(document.body.innerText) && !/Loading clubs/.test(document.body.innerText), null, { timeout: 40000 }); await p.waitForTimeout(400);
let cur = [700, 560]; const go = async (to, n) => { const a = cur; for (let q = 1; q <= n; q++) { const u = q / n, e = u * u * (3 - 2 * u), x = a[0] + (to[0] - a[0]) * e, y = a[1] + (to[1] - a[1]) * e; await p.mouse.move(x, y); await p.evaluate(([x, y]) => { document.getElementById('__cur').style.transform = `translate(${x}px,${y}px)` }, [x, y]); await vStep(p, 1) } cur = to };
const mid = async l => { const r = await l.boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2] };
await vStart(p); fs.rmSync(O + '/m', { recursive: true, force: true }); fs.mkdirSync(O + '/m', { recursive: true }); await vCapture(p, O + '/m'); await vStep(p, 8);
const spin = p.getByRole('button', { name: /^SPIN/ }).first(); await go(await mid(spin), 14); await p.evaluate(() => window.__seed()); await p.mouse.down(); await p.mouse.up();
await vUntil(p, () => /Pick any player/.test(document.body.innerText), 400); for (let k = 0; k < 20; k++) { if (await p.evaluate(() => !/Loading roster/i.test(document.body.innerText))) break; await p.waitForTimeout(400); await vStep(p, 1) }
await vStep(p, 30); const names = await p.evaluate(() => [...document.querySelectorAll('button')].map(e => e.textContent.trim().slice(0, 24)).filter(x => /^\d\d/.test(x)).slice(0, 8)); console.log(names.join(' | '));
const who = p.locator('button').filter({ hasText: /Salah|van Dijk|Dijk/ }).first(); if (await who.count()) { await who.scrollIntoViewIfNeeded(); await go(await mid(who), 16); await p.mouse.down(); await p.mouse.up(); await vStep(p, 40) }
console.log((await p.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').slice(60, 420));
await vCapture(p, null); const r = encode(O + '/m', null, O + '/june.mp4', { fps: 30, outFps: 30, width: 2880, crf: 17 }); console.log('done', JSON.stringify(r), ((Date.now() - T0) / 1000) | 0, 's'); await b.close();

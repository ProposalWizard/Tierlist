// A bot plays version 1 with the clock sped up: set-up, then a whole season.
// [LATE=1] node season.cjs <index.html> <picture folder> [max matches]
const { chromium } = require('playwright'); const [, , F, O, MAX = 99] = process.argv;
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 2, hasTouch: true });
  const p = await c.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() == 'error' && errs.push(m.text()));
  const t0 = Date.now(), run = ms => p.clock.runFor(ms), txt = () => p.innerText('body'), seen = {};
  const shot = async n => { if (!seen[n]) { seen[n] = 1; await p.screenshot({ path: `${O}/t-${n}.png` }) } };
  const btn = async r => { const l = p.getByRole('button', { name: r }).last(); return await l.count() && await l.isVisible() && await l.isEnabled() ? l : null };
  const press = async (r, ms = 400) => { const l = await btn(r); if (!l) return false; await l.click({ timeout: 3000 }); await run(ms); return true };
  await p.clock.install(); await p.goto('file://' + F); await run(500); await shot('1-setup');
  const i = p.locator('input'); await i.nth(0).fill('Jack'); await i.nth(1).fill('Miles');
  await press(/Continue/); await press(/^ST$/); await press(/Continue/, 800); await shot('2-clubs');
  await p.getByRole('button', { name: /Brentford/ }).first().click(); await run(200); await press(/Start Career/, 800); await shot('3-home');
  if (process.env.LATE) { // jump to the last two weeks
    await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k == 'golden-ball-version-1') { const v = JSON.parse(localStorage[k]); const c = v.career || v; c.fixtures.forEach(f => { if (f.week < 37) f.played = true }); c.week = 37; localStorage[k] = JSON.stringify(v) } });
    await p.reload(); await run(800) }
  let m = 0, idle = 0, scores = [], t = '';
  while (Date.now() - t0 < 900000 && idle < 25) {
    t = await txt();
    if (/all of version 1/.test(t)) { await shot('9-end'); break }
    if (/Where do you strike it/.test(t)) {
      await shot('5-contact'); const q = await p.locator('.cursor-pointer svg').last().boundingBox();
      await p.mouse.click(q.x + q.width * (.3 + Math.random() * .4), q.y + q.height * (.45 + Math.random() * .3));
      await run(700); await shot('6-flight'); await run(4500); idle = 0; continue;
    }
    const cv = p.locator('canvas');
    if (await cv.count()) {
      const x = await cv.first().boundingBox(); let hit = false; await shot('4-match');
      if (/\d+'\s+\S+.*\n?.*-/.test(t) && await p.locator('.z-10.absolute').count()) { await shot('7-clock'); await run(1500); idle = 0; continue }
      for (const fy of [.55, .7, .4, .85, .25]) { for (const fx of [.5, .25, .75]) {
        const X = x.x + x.width * fx, Y = x.y + x.height * fy; await p.mouse.move(X, Y); await p.mouse.down();
        await p.mouse.move(X + Math.random() * 40 - 20, Y + 80); await p.mouse.up(); await run(20);
        if (/Where do you strike it/.test(await txt())) { hit = true; break } } if (hit) break }
      if (!hit) { await run(1200); idle++ } continue;
    }
    if (/PLAYER RATING|Match Rating|FULL.?TIME/i.test(t)) { await shot('8-after'); scores.push((t.match(/\b\d+\s*[-–\n]\s*\d+\b/) || ['?'])[0].replace(/\s+/g, '')) }
    if (await btn(/Play Match/)) { if (m >= MAX) break; m++; await press(/Play Match/, 600); idle = 0; continue }
    if (await press(/Continue/i, 1500) || await press(/^(Accept|Sign|Later|Not now|Walk away|Back to)/i) || await press(/Start negotiation/i) || await press(/Higher/i, 1500)) { idle = 0; continue }
    const mod = p.locator('button.text-left'); if (await mod.count() && /Energy|Fans|Team|Boss|★/.test(t) && !/Contract\n/.test(t)) { await shot('d-choice'); await mod.first().click(); await run(3000); idle = 0; continue }
    if (await press(/Play$/)) { idle++; continue } idle++; await run(800);
  }
  if (!seen['9-end']) { await shot('x-stopped'); console.log(t.slice(0, 500)) } else {
    console.log((await txt()).replace(/\s+/g, ' ').slice(0, 260)); await p.reload(); await run(600);
    console.log('after reload still on end card:', /all of version 1/.test(await txt())); await p.locator('#broken').click(); await run(200); await shot('a-help'); }
  console.log(JSON.stringify({ matches: m, secs: Math.round((Date.now() - t0) / 1000), errs: [...new Set(errs)].slice(0, 5), scores }));
  await b.close();
})().catch(e => { console.log(String(e).slice(0, 700)); process.exit(1) });

// shared: start a career at week w, play chances with a planned aim
const { chromium } = require('playwright');
exports.open = async (html, dsf = 1, week = 1) => {
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 390, height: 693 }, deviceScaleFactor: dsf, hasTouch: true });
  const p = await c.newPage(); p.on('pageerror', e => console.log('ERR', e.message)); await p.clock.install({ time: new Date('2027-01-01') }); await p.goto('file://' + html);
  await p.clock.pauseAt(new Date('2027-01-01T01:00:00')); const run = ms => p.clock.runFor(ms); await run(300); const i = p.locator('input'); await i.nth(0).fill('Jack'); await i.nth(1).fill('Miles');
  const press = async (r, ms = 300) => { await p.getByRole('button', { name: r }).last().click(); await run(ms) };
  return { b, p, run, press, setup: async () => { await press(/Continue/); await press(/^ST$/); await press(/Continue/, 600); await p.getByRole('button', { name: /Brentford/ }).first().click(); await run(100); await press(/Start Career/, 500);
    await p.evaluate(w => { const k = 'golden-ball-version-1'; if (!localStorage[k]) return; const v = JSON.parse(localStorage[k]), c = v.career || v; c.fixtures.forEach(f => f.played = f.week < w); c.week = w; localStorage[k] = JSON.stringify(v) }, week); await p.reload(); await run(500) } } };
const M = p => p.evaluate(() => { const m = window.__m; return m && { phase: m.phase, min: m.min, opp: m.opp, user: m.user, kind: m.sc.kind, b: m.sc.ball, k: { x: m.sc.keeper.x, y: m.sc.keeper.y }, g: m.sc.goal, mates: m.sc.teammates, defs: m.sc.defenders, pt: m.sc.passTarget, vp: m.vp } });
exports.M = M;
exports.aim = async (p, run, m, tx, ty, pw, step = async () => { }) => {
  const r = await p.locator('canvas').first().boundingBox(); const X = x => r.x + (x - m.vp.x1) / (m.vp.x2 - m.vp.x1) * r.width, Y = y => r.y + (y - m.vp.y1) / (m.vp.y2 - m.vp.y1) * r.height;
  const dx = m.b.x - tx, dy = m.b.y - ty, l = Math.hypot(dx, dy); await p.mouse.move(X(m.b.x), Y(m.b.y)); await p.mouse.down();
  for (let i = 1; i <= 12; i++) { const q = pw * 35 * i / 12; await p.mouse.move(X(m.b.x + dx / l * q), Y(m.b.y + dy / l * q)); await step() } await step(); await p.mouse.up(); await step();
};
exports.hit = async (p, fx = .5, fy = .55) => { const q = await p.locator('.cursor-pointer svg').last().boundingBox(); await p.mouse.click(q.x + q.width * fx, q.y + q.height * fy) };
// the plan: where to shoot for chance n
exports.plan = (m, n) => m.pt ? [m.pt.x, m.pt.y, .55] : [m.g.x1 + (m.g.x2 - m.g.x1) * [.12, .88, .3, .7, .5][n % 5], 0, [.75, .9, .6][n % 3]];

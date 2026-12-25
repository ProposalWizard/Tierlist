// Takes pictures of pages: node scripts/shot.cjs <port> <folder> <harry | mikey | leo | - for signed out> /knowitball/plan[@name] ... [--size=390,1280,1440] [--look=light,dark] [--full] [--scale=2] [--wait=900]
// Prints the height of each page, whether it is too wide, and every error the browser saw.
const { chromium } = require('playwright'); const a = process.argv.slice(2), o = Object.fromEntries(a.filter((x) => x.startsWith('--')).map((x) => x.slice(2).split('='))), p = a.filter((x) => !x.startsWith('--')), [port, out, who, ...paths] = p, base = `http://127.0.0.1:${port}`;
(async () => {
  require('fs').mkdirSync(out, { recursive: true }); const b = await chromium.launch(), sizes = (o.size ?? '390,1280').split(',').map(Number), looks = (o.look ?? 'light').split(','), said = [];
  for (const w of sizes) for (const look of looks) {
    const c = await b.newContext({ viewport: { width: w, height: w < 600 ? 844 : 800 }, colorScheme: look, deviceScaleFactor: Number(o.scale ?? 1), hasTouch: w < 600, isMobile: w < 600 }), g = await c.newPage();
    g.on('console', (m) => { if (['error', 'warning'].includes(m.type())) said.push(`${w} ${m.type()}: ${m.text().slice(0, 300)}`); }); g.on('pageerror', (e) => said.push(`${w} broke: ${e.message.slice(0, 300)}`)); g.on('response', (r) => { if (r.status() >= 400 && !(who === '-' && r.status() === 401)) said.push(`${w} ${r.status()} ${r.url().slice(0, 120)}`); });
    if (who !== '-') { const r = await c.request.post(base + '/api/login', { data: { login: who, password: 'three-random-words' }, headers: { origin: base } }); if (!r.ok()) throw new Error('sign in ' + r.status() + await r.text()); }
    for (const x of paths) { const [path, name] = x.split('@'); await g.goto(base + path, { waitUntil: 'load' }); await g.waitForTimeout(Number(o.wait ?? 900)); const f = `${out}/${name ?? (path.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'home')}-${w}${look === 'dark' ? '-dark' : ''}.png`; await g.screenshot({ path: f, fullPage: 'full' in o }); const d = await g.evaluate(() => ({ h: document.documentElement.scrollHeight, over: document.documentElement.scrollWidth - innerWidth })); console.log(f, `${d.h}px tall`, d.over > 0 ? `TOO WIDE by ${d.over}` : ''); }
    await c.close();
  }
  console.log(said.length ? [...new Set(said)].join('\n') : 'no errors'); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });

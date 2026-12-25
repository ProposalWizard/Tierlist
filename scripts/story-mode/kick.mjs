/**
 * Plays the story match that is on the screen with a real thumb (pull, lift, tap the ball), a picture at every stage.
 * film.mjs --kick=1 uses it. `pic(kind)` takes a picture; `goals` false: every kick goes wide.
 */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function playMatch(page, pic, { goals = true, seconds = 240 } = {}) {
  const state = () => page.evaluate(() => {
    const r = document.querySelector("[data-story-match-root]"), h = document.querySelector(".sty-held canvas");
    return { ...(r ? { ...r.dataset } : { gone: 1 }), held: h ? 1 : 0, ask: document.querySelector('[data-sm="on"]') ? 1 : 0, waiting: window.__story.waiting };
  });
  const until = async (ok, most = 60000) => { const end = Date.now() + most; for (;;) { const s = await state(); if (ok(s) || s.gone && s.waiting !== "match" || Date.now() > end) return s; await sleep(90); } };
  const t0 = Date.now(), say = (w) => console.log(`${String(Math.round((Date.now() - t0) / 1000)).padStart(5)}s   match: ${w}`);
  let s = await state(), was = "", n = 0;
  if (s.held) { await pic("held"); say("the last picture of the scene is held"); }
  while (Date.now() - t0 < seconds * 1000) {
    s = await state();
    const key = `${s.stage}/${s.phase}/${s.moment}/${s.picture}/${s.held}`;
    if (key !== was) { say(key); was = key; }
    if (s.gone) { if (s.waiting !== "match") return; await sleep(120); continue; }
    if (s.stage === "live" && s.phase === "aim" && s.picture !== "loading" && !s.held) {
      await sleep(900);
      await pic(`${s.moment}-open`);
      await kick(s.moment, n++);
    } else if (s.stage === "card" && !s.held) { await pic("card"); await sleep(1200); } else if (s.stage === "cut") { await pic("cut"); await sleep(600); } else if (s.stage === "end") { await pic("end"); await sleep(3000); } else if (s.stage === "after" && s.ask) { await pic("ask"); await page.click('[data-sm="on"]', { timeout: 4000 }).catch(() => {}); await sleep(400); } else await sleep(120);
  }
  throw new Error("the match never ended");

  async function kick(moment) {
    const b = await page.evaluate(() => { const g = window.__engineView3dBall; return g ? { x: g.x, y: g.y } : { x: innerWidth / 2, y: innerHeight * 0.66 }; });
    const a = goals ? 0 : 0.9, len = 78, dx = -Math.sin(a) * len, dy = Math.cos(a) * len;
    await page.mouse.move(b.x, b.y); await page.mouse.down();
    for (let i = 1; i <= 8; i++) { await page.mouse.move(b.x + (dx * i) / 8, b.y + (dy * i) / 8); await sleep(30); }
    await sleep(500); await pic(`${moment}-pull`);
    await page.mouse.up();
    await until((x) => x.phase === "contact" || x.stage !== "live", 15000);
    await sleep(500); await pic(`${moment}-strike`);
    const q = await page.evaluate(() => { const im = document.querySelector('[data-story-match] img[src*="ball.webp"]'), el = im?.closest(".cursor-pointer") ?? im?.parentElement, r = el?.getBoundingClientRect(); return r ? { x: r.x + r.width / 2, y: r.y + r.height * 0.56 } : null; });
    if (q) await page.mouse.click(q.x, q.y);
    await until((x) => x.phase === "flight" || x.stage !== "live", 15000);
    await pic(`${moment}-flight`);
    await until((x) => x.stage !== "live", 40000);
    await pic(`${moment}-after`);
    // the match's own last picture, held while the place comes back
    const e = await until((x) => x.held || x.stage !== "after" || x.ask, 40000);
    if (e.held) await pic("last");
  }
}

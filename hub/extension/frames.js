/* Steps through the video you are watching and takes small pictures of it: the frames Claude reads. Then it puts the video back as it was. */
(() => {
  if (globalThis.HubFrames) return;

  const LONGEST = 25_000, wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const heard = (el, name, ms) => new Promise((ok) => { const t = setTimeout(end, ms); function end() { clearTimeout(t); el.removeEventListener(name, end); ok(); } el.addEventListener(name, end); });
  const canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
  const clock = (s, fine) => { const m = Math.floor(s / 60), h = Math.floor(m / 60), two = (n) => String(n).padStart(2, "0"), end = two(Math.floor(s % 60)) + (fine ? `.${Math.floor((s % 1) * 10)}` : ""); return h ? `${h}:${two(m % 60)}:${end}` : `${m}:${end}`; };

  /** Evenly spread moments, in an order that is spread at any point. Stop early, and what you have still covers the whole video. */
  function moments(length, n) {
    const order = []; for (let step = 2 ** Math.ceil(Math.log2(n)); step >= 1; step /= 2) for (let i = 0; i < n; i += step) if (!order.includes(i)) order.push(i);
    return order.map((i) => (length * (i + 0.5)) / n);
  }
  /** Can the picture be read, or does the video come from somewhere that forbids it? */
  function open(v) { try { const g = canvas(2, 2).getContext("2d"); g.drawImage(v, 0, 0, 2, 2); g.getImageData(0, 0, 1, 1); return true; } catch { return false; } }
  /** How much there is to see: about 0 for a plain black or white frame. */
  function interest(c) { const s = canvas(24, 24), g = s.getContext("2d", { willReadFrequently: true }); g.drawImage(c, 0, 0, 24, 24); const d = g.getImageData(0, 0, 24, 24).data; let sum = 0, sq = 0; for (let i = 0; i < d.length; i += 4) { const y = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; sum += y; sq += y * y; } const n = d.length / 4, m = sum / n; return Math.sqrt(Math.max(0, sq / n - m * m)); }

  async function go(v, t) {
    if (Math.abs(v.currentTime - t) < 0.02 && v.readyState >= 2) return true;
    const shown = v.requestVideoFrameCallback ? new Promise((r) => v.requestVideoFrameCallback(r)) : wait(120), there = heard(v, "seeked", 4000);
    v.currentTime = t; await there; if (v.readyState < 2) await heard(v, "canplay", 2500);
    await Promise.race([shown, wait(300)]); return v.readyState >= 2 && Math.abs(v.currentTime - t) < 2;
  }
  /** A picture of the tab, cut down to the video. Its bytes are read here, so the page's own rules don't matter. */
  async function cut(v, data) {
    const raw = atob(data.slice(data.indexOf(",") + 1)), bytes = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    const all = await createImageBitmap(new Blob([bytes], { type: "image/jpeg" })), b = HubFind.box(v), k = all.width / innerWidth, c = canvas(b.w * k, b.h * k);
    c.getContext("2d").drawImage(all, b.x * k, b.y * k, b.w * k, b.h * k, 0, 0, c.width, c.height); all.close(); return c;
  }

  /**
   * `shot`: asks for a picture of the tab (only possible after a press on the toolbar). `tell(done, of)`: how far it is. `stop`: an AbortSignal.
   * Gives back { sheet, poster } as pictures, or throws an Error whose message is one of: live, closed, blank, stopped.
   */
  async function take(v, { shot, tell = () => {}, stop }) {
    const length = v.duration, W = v.videoWidth, H = v.videoHeight; if (!W || !Number.isFinite(length) || length < 0.5) throw new Error("live");
    const own = open(v); if (!own && !shot) throw new Error("closed");
    const was = { at: v.currentTime, paused: v.paused, controls: v.controls }, tall = H > W, n = !own ? 12 : length <= 12 ? 12 : length <= 60 ? 16 : length <= 300 ? 20 : 24, end = Date.now() + LONGEST, got = [];
    const same = () => v.isConnected && Math.abs(v.duration - length) < 1 && !HubFind.advert();
    const look = async (most) => { if (own) { const k = Math.min(1, most / Math.max(W, H)), c = canvas(W * k, H * k); c.getContext("2d").drawImage(v, 0, 0, c.width, c.height); return c; } await wait(90); return cut(v, await shot()); };
    let ratio = H / W, poster = null;
    try {
      // The browser's own play bar would be in every picture of the tab.
      v.pause(); if (!own) v.controls = false; tell(0, n);
      for (const t of moments(length, n)) {
        if (stop?.aborted || Date.now() > end || !same()) break; if (!(await go(v, t)) || stop?.aborted) continue;
        try { const c = await look(tall ? 480 : 420); if (!own) ratio = c.height / c.width; got.push({ t, c, i: interest(c) }); } catch (e) { if (!own) { if (got.length) break; throw e; } } tell(got.length, n);
      }
      if (stop?.aborted) throw new Error("stopped"); got.sort((a, b) => a.t - b.t); if (!got.length || got.every((f) => f.i < 3)) throw new Error("blank");
      // Its own picture: the first frame with something on it, in full size.
      const best = got.find((f) => f.i > 24) ?? got.reduce((a, b) => (b.i > a.i ? b : a)); poster = best.c; if (same() && (await go(v, best.t))) try { poster = await look(1280); } catch { /* the small one will do */ }
    } finally { if (!own) v.controls = was.controls; if (same()) { v.currentTime = was.at; if (!was.paused) v.play().catch(() => {}); } }
    return { sheet: sheet(got, ratio, length < 20), poster: poster.toDataURL("image/jpeg", 0.84), frames: got.length };
  }
  /** Where each frame goes: the hub's own plan (shared/sheet.ts; a test holds them together). At most 1,000 wide, because a chat pays for every bit of a picture. */
  function grid(n, ratio) {
    const cols = ratio < 1 ? 4 : n > 20 ? 6 : n > 12 ? 5 : 4, gap = 6, w = Math.floor((1000 - gap * (cols + 1)) / cols), h = Math.max(1, Math.round(w * ratio));
    return { width: Math.min(n, cols) * (w + gap) + gap, height: Math.ceil(n / cols) * (h + gap) + gap, w, h, at: Array.from({ length: n }, (_, i) => ({ x: gap + (i % cols) * (w + gap), y: gap + Math.floor(i / cols) * (h + gap) })) };
  }
  /** All the frames in one picture, each with its time. `ratio` is a frame's height over its width. Never more than 140,000 letters: with that it still fits in one answer of the Claude app, so a busy one is saved a little coarser (SHEET_MOST in shared/sheet.ts). */
  function sheet(got, ratio, fine) {
    const p = grid(got.length, ratio), c = canvas(p.width, p.height), g = c.getContext("2d");
    g.fillStyle = "#111"; g.fillRect(0, 0, c.width, c.height); g.font = "600 16px sans-serif"; g.textBaseline = "top";
    got.forEach((f, i) => { const { x, y } = p.at[i], t = clock(f.t, fine), w = g.measureText(t).width; g.drawImage(f.c, x, y, p.w, p.h); g.fillStyle = "#000c"; g.fillRect(x, y, w + 10, 23); g.fillStyle = "#fff"; g.fillText(t, x + 5, y + 4); });
    let s = ""; for (const q of [0.76, 0.6, 0.45, 0.32, 0.22, 0.15]) { s = c.toDataURL("image/jpeg", q); if (s.length <= 140_000) break; } return s;
  }
  globalThis.HubFrames = { take, moments, clock, grid };
})();

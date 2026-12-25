/**
 * Runs in the page before anything else (scripts/perf3d/places.mjs). It sits between the game and WebGL and counts:
 * calls and triangles a frame, bytes of pictures and shapes held by the graphics chip, shaders built, live WebGL
 * contexts, long blocks, and every network byte. The game does not know it is there.
 * window.__gl.noDraw = true passes over the drawing itself, so a machine without a graphics chip can time the
 * page's own work (what the phone's processor does) without the software drawing in the way.
 */
(() => {
  const g = window.__gl = { noDraw: false, draws: 0, tris: 0, frames: [], tex: 0, buf: 0, rb: 0, texPeak: 0, progs: 0, shaders: 0, made: 0, lost: 0, ctxs: [], long: [], raf: 0, firstBig: null, uploads: 0, upBytes: 0, blocks: [] };
  const live = () => g.ctxs.filter((r) => { const c = r.deref(); return c && !c.isContextLost(); }).length;
  g.live = live;
  const BPP = { 0x8058: 4, 0x8C43: 4, 0x8051: 3, 0x8C41: 3, 0x881A: 8, 0x8814: 16, 0x822D: 2, 0x822E: 4, 0x822F: 4, 0x8230: 8, 0x8229: 1, 0x822B: 2, 0x81A5: 2, 0x81A6: 4, 0x8CAC: 4, 0x88F0: 4, 0x8CAD: 8, 0x8C3A: 4, 0x8D62: 2, 0x1908: 4, 0x1907: 3, 0x1909: 1, 0x1906: 1, 0x190A: 2, 0x1903: 1 };
  const bpp = (f) => BPP[f] ?? 4;
  const P = WebGL2RenderingContext.prototype;
  const st = new WeakMap(); // per context: bound textures and buffers
  const S = (c) => { let s = st.get(c); if (!s) st.set(c, s = { unit: 0, tex: {}, buf: {}, rb: null }); return s; };
  const texB = new WeakMap(), bufB = new WeakMap(), rbB = new WeakMap(), owner = new WeakMap();
  const wrap = (n, f) => { const o = P[n]; if (!o) return; P[n] = function (...a) { return f.call(this, o, a); }; };
  const cube = (t) => (t >= 0x8515 && t <= 0x851A ? 0x8513 : t);
  const cur = (c, t) => { const s = S(c); return s.tex[s.unit + ":" + cube(t)]; };
  const addT = (c, t, level, bytes, set) => { const x = cur(c, t); if (!x) return; let m = texB.get(x); if (!m) texB.set(x, m = new Map()); const k = set ? "all" : t + ":" + level; const d = bytes - (m.get(k) ?? 0); m.set(k, bytes); g.tex += d; S(c).sum = (S(c).sum ?? 0) + d; g.texPeak = Math.max(g.texPeak, g.tex); g.uploads++; g.upBytes += bytes; };
  wrap("activeTexture", function (o, a) { S(this).unit = a[0]; return o.apply(this, a); });
  wrap("bindTexture", function (o, a) { const s = S(this); s.tex[s.unit + ":" + a[0]] = a[1]; return o.apply(this, a); });
  wrap("bindBuffer", function (o, a) { S(this).buf[a[0]] = a[1]; return o.apply(this, a); });
  wrap("bindVertexArray", function (o, a) { const s = S(this); s.vao = a[0]; return o.apply(this, a); });
  wrap("bindRenderbuffer", function (o, a) { S(this).rb = a[1]; return o.apply(this, a); });
  wrap("texStorage2D", function (o, a) { const [t, lv, f, w, h] = a; let b = 0; for (let i = 0; i < lv; i++) b += Math.max(1, w >> i) * Math.max(1, h >> i); addT(this, t, 0, Math.round(b * bpp(f) * (cube(t) === 0x8513 ? 6 : 1) * (f > 0x83EF && f < 0x83F4 || f > 0x9270 && f < 0x927A || f === 0x8E8C ? 0.25 : 1)), true); return o.apply(this, a); });
  wrap("texStorage3D", function (o, a) { const [t, lv, f, w, h, d] = a; let b = 0; for (let i = 0; i < lv; i++) b += Math.max(1, w >> i) * Math.max(1, h >> i); addT(this, t, 0, Math.round(b * d * bpp(f)), true); return o.apply(this, a); });
  wrap("texImage2D", function (o, a) { let w, h; const src = a[a.length - 1]; if (a.length >= 9) { w = a[3]; h = a[4]; } else { w = src?.naturalWidth ?? src?.videoWidth ?? src?.width ?? 0; h = src?.naturalHeight ?? src?.videoHeight ?? src?.height ?? 0; } addT(this, a[0], a[1], w * h * bpp(a[2])); return o.apply(this, a); });
  wrap("compressedTexImage2D", function (o, a) { const d = a[6]; addT(this, a[0], a[1], d?.byteLength ?? 0); return o.apply(this, a); });
  wrap("generateMipmap", function (o, a) { const x = cur(this, a[0]), m = x && texB.get(x); if (m && !m.has("all") && !m.has("mip")) { let b = 0; m.forEach((v) => { b += v; }); const d = Math.round(b / 3); m.set("mip", d); g.tex += d; S(this).sum = (S(this).sum ?? 0) + d; } return o.apply(this, a); });
  wrap("deleteTexture", function (o, a) { const m = a[0] && texB.get(a[0]); if (m) { let b = 0; m.forEach((v) => { b += v; }); g.tex -= b; S(this).sum = (S(this).sum ?? 0) - b; texB.delete(a[0]); } return o.apply(this, a); });
  wrap("bufferData", function (o, a) { const x = S(this).buf[a[0]]; const n = typeof a[1] === "number" ? a[1] : a[1]?.byteLength ?? 0; if (x) { const d = n - (bufB.get(x) ?? 0); bufB.set(x, n); g.buf += d; S(this).bsum = (S(this).bsum ?? 0) + d; } return o.apply(this, a); });
  wrap("deleteBuffer", function (o, a) { const n = a[0] && bufB.get(a[0]); if (n) { g.buf -= n; S(this).bsum -= n; bufB.delete(a[0]); } return o.apply(this, a); });
  const rbs = (c, n) => { const x = S(c).rb; if (!x) return; const d = n - (rbB.get(x) ?? 0); rbB.set(x, n); g.rb += d; S(c).rsum = (S(c).rsum ?? 0) + d; };
  wrap("renderbufferStorage", function (o, a) { rbs(this, a[2] * a[3] * bpp(a[1])); return o.apply(this, a); });
  wrap("renderbufferStorageMultisample", function (o, a) { rbs(this, Math.max(1, a[1]) * a[3] * a[4] * bpp(a[2])); return o.apply(this, a); });
  wrap("deleteRenderbuffer", function (o, a) { const n = a[0] && rbB.get(a[0]); if (n) { g.rb -= n; S(this).rsum -= n; rbB.delete(a[0]); } return o.apply(this, a); });
  // a context that is thrown away gives everything back
  const gone = (c) => { const s = st.get(c); if (!s || s.gone) return; s.gone = true; g.lost++; g.tex -= s.sum ?? 0; g.buf -= s.bsum ?? 0; g.rb -= s.rsum ?? 0; };
  wrap("getExtension", function (o, a) { const e = o.apply(this, a); if (e && a[0] === "WEBGL_lose_context" && !e.__w) { const c = this, l = e.loseContext.bind(e); e.__w = 1; e.loseContext = () => { gone(c); l(); }; } return e; });
  wrap("linkProgram", function (o, a) { g.progs++; return o.apply(this, a); });
  const blk = (n) => wrap(n, function (o, a) { const t = performance.now(); const r = o.apply(this, a); const d = performance.now() - t; if (d > 4) { g.blocks.push([Math.round(t), n, Math.round(d)]); if (g.blocks.length > 4000) g.blocks.shift(); } return r; });
  ["getProgramParameter", "getProgramInfoLog", "getShaderInfoLog", "getShaderParameter", "texSubImage2D", "readPixels", "compileShader", "getUniformLocation", "getActiveUniform", "finish", "getActiveAttrib", "clientWaitSync"].forEach(blk);
  const tri = (m, n) => (m === 4 ? n / 3 : m === 5 || m === 6 ? n - 2 : 0);
  const count = (m, n, k) => { g.draws++; g.tris += tri(m, n) * k; };
  wrap("drawElements", function (o, a) { count(a[0], a[1], 1); if (!g.noDraw) return o.apply(this, a); });
  wrap("drawArrays", function (o, a) { count(a[0], a[2], 1); if (!g.noDraw) return o.apply(this, a); });
  wrap("drawElementsInstanced", function (o, a) { count(a[0], a[1], a[4]); if (!g.noDraw) return o.apply(this, a); });
  wrap("drawArraysInstanced", function (o, a) { count(a[0], a[2], a[3]); if (!g.noDraw) return o.apply(this, a); });
  ["clear", "blitFramebuffer"].forEach((n) => wrap(n, function (o, a) { if (!g.noDraw) return o.apply(this, a); }));
  const ge = WebGL2RenderingContext.prototype.getExtension;
  P.getExtension = function (n) { const e = ge.call(this, n); if (e && n === "WEBGL_multi_draw" && !e.__m) { e.__m = 1;
    const E = e.multiDrawElementsWEBGL.bind(e); e.multiDrawElementsWEBGL = (m, c, co, t, f, fo, k) => { let s = 0; for (let i = 0; i < k; i++) s += c[co + i]; count(m, s, 1); if (!g.noDraw) E(m, c, co, t, f, fo, k); }; } return e; };
  const gc = HTMLCanvasElement.prototype.getContext, seen = new WeakSet();
  HTMLCanvasElement.prototype.getContext = function (...a) { const c = gc.apply(this, a); if (c && /webgl/.test(a[0]) && !seen.has(c)) { seen.add(c); g.made++; g.ctxs.push(new WeakRef(c)); } return c; };
  // one entry a drawn frame: when, how many calls, how many triangles
  const R = window.requestAnimationFrame.bind(window);
  const roll = (t) => { if (g.draws) { if (g.draws >= 15 && g.firstBig === null) g.firstBig = t; g.frames.push([t, g.draws, Math.round(g.tris)]); if (g.frames.length > 20000) g.frames.splice(0, 5000); } g.draws = 0; g.tris = 0; g.raf++; R(roll); };
  R(roll);
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) g.long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: "longtask", buffered: true }); } catch { /* an old browser */ }
})();

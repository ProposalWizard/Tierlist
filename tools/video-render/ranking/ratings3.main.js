// ---- Team of the Night, v3 (Harry, 2 Dec 2026: "do it like this though" = Mikey's Ballon d'Or ranking layout) ----
// Mikey's page with one more mode (D.mode "xi"): gold panel on the left with the 11 positions (striker on top, keeper at the bottom,
// filled from the bottom up), one big player picture on the right, the golden ball on its column with the mark and two match stats.
// Everything that is read sits inside the safe box (x 64 to 940, y 270 to 1420, FACT-KIB-019). Built into ratings3.html by build_ratings3.py.
const X3 = { L: 64, R: 940, T: 270, B: 1420, cx: 314, BX: 64, BW: 500, NW: 70, BY: 486, RH: 66, podX: 836, podTop: 720, podH: 820 };
const ord3 = () => { const o = D.rows.slice(); const st = o.findIndex(r => r.label === "ST"), lw = o.findIndex(r => r.label === "LW"); if (st >= 0 && lw > st) { const s = o.splice(st, 1)[0]; o.push(s); } return o; };
function plan3() { const T = D.timing3 || {}, t0 = T.t0 ?? 0.3, step = T.step ?? 2.7, n = D.rows.length, bait = t0 + n * step - 1.3, endAt = t0 + n * step + (T.hold ?? 1.6); return { t0, step, n, bait, endAt, total: endAt + (T.end ?? 3) }; }
function header3() { const cx = X3.cx; g.save();
  g.font = "900 26px Mont"; g.letterSpacing = "3px"; let w = g.measureText("KNOWITBALL").width + 52; g.letterSpacing = "0px"; rr(cx - w / 2, 282, w, 46, 23); g.fillStyle = "#fff"; g.fill(); txt("KNOWITBALL", cx, 305, 26, INK, { a: "center", w: 900, ls: 3 });
  w = 500; rr(cx - w / 2, 338, w, 80, 18); g.fillStyle = DARK; g.fill(); g.strokeStyle = GOLD2; g.lineWidth = 3; g.stroke();
  const gr = g.createLinearGradient(0, 352, 0, 404); gr.addColorStop(0, GOLD1); gr.addColorStop(1, GOLD2); txt(D.title, cx, 378, 44, gr, { a: "center", w: 900, maxW: w - 48 });
  g.font = "800 20px Mont"; g.letterSpacing = "2px"; w = g.measureText(D.sub).width + 40; g.letterSpacing = "0px"; rr(cx - w / 2, 428, w, 40, 12); g.fillStyle = "rgba(14,11,7,.88)"; g.fill(); txt(D.sub, cx, 448, 20, "#fff", { a: "center", w: 800, ls: 2 }); g.restore(); }
function row3(slot, r, info) { const { BX, BW, NW, BY, RH } = X3, y = BY + slot * RH, h = RH - 10;
  g.save(); rr(BX, y, BW, h, 12); g.clip();
  let gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, GOLD1); gr.addColorStop(0.55, GOLD2); gr.addColorStop(1, "#c58f35"); g.fillStyle = gr; g.fillRect(BX, y, BW, h);
  g.fillStyle = "rgba(255,246,216,.45)"; g.fillRect(BX, y, BW, 2);
  if (info) { const sx = BX + NW, { slide, hl } = info;
    if (hl > 0) { g.fillStyle = `rgba(255,255,255,${0.96 * hl})`; g.fillRect(sx, y, (BW - NW) * ez(slide * 1.4), h); }
    const off = -420 * (1 - ez(slide)); const bd = IM["k" + r.i]; if (bd) { const bh = h * 0.82, bw2 = bh * bd.width / bd.height; g.drawImage(bd, sx + 12 + off, y + h / 2 - bh / 2, bw2, bh); }
    txt(UP(r.sur3), sx + 68 + off, y + h / 2, 29, INK, { w: 800, maxW: BW - NW - 68 - 96 });
    const k = cl(slide - 0.5); if (k > 0) { g.globalAlpha = k; rr(BX + BW - 84, y + 7, 76, h - 14, 9); g.fillStyle = DARK; g.fill(); txt(r.rating.toFixed(1), BX + BW - 46, y + h / 2, 28, GOLD1, { a: "center", w: 900 }); g.globalAlpha = 1; } }
  g.fillStyle = DARK; g.fillRect(BX, y, NW, h); g.fillStyle = "rgba(255,255,255,.08)"; g.fillRect(BX + NW - 2, y, 2, h);
  txt(r.label, BX + NW / 2, y + h / 2, 26, info ? "#fff" : "rgba(255,255,255,.55)", { a: "center", w: 900 });
  g.restore(); }
// the golden ball on its column, lifted so the three numbers end above y 1420; the column runs on down off the screen
function podium3(glow) { const im = IM.podium; if (!im) return; const { podX: x, podTop: top, podH: h } = X3, w = h * im.width / im.height, x0 = x - w * BALL.cx;
  const gr = g.createRadialGradient(x, top + h * 0.12, 10, x, top + h * 0.12, h * 0.6); gr.addColorStop(0, `rgba(255,210,120,${0.5 * glow})`); gr.addColorStop(1, "rgba(255,210,120,0)"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.save(); g.shadowColor = "rgba(0,0,0,.6)"; g.shadowBlur = 40; const cut = 0.9; g.drawImage(im, 0, 0, im.width, im.height * cut, x0, top, w, h * cut);
  g.shadowColor = "transparent"; g.drawImage(im, 0, im.height * 0.8, im.width, im.height * 0.1, x0, top + h * cut - 1, w, H - top - h * cut + 2); g.restore(); }
const stat3 = s => { const m = /^([\d.]+)(%?)\s+(.*)$/.exec(s); return m ? { v: +m[1], dec: m[1].includes(".") ? 1 : 0, suf: m[2], lab: m[3] } : { v: 1, dec: 0, suf: "", lab: s }; };
function engrave3(ph, r) { const k = cl(ph * 4); if (k <= 0) return; const cx = X3.podX + 1, items = [{ v: r.rating, dec: 1, suf: "", lab: "RATING", big: 1 }].concat((r.stats || []).slice(0, 2).map(stat3));
  g.save(); g.globalAlpha = k; let y = 1030;
  items.forEach((it, i) => { const val = it.v * ez(cl((ph - 0.25 - i * 0.16) / 0.9)), n = (it.dec ? val.toFixed(1) : String(Math.round(val))) + it.suf, size = it.big ? 96 : 70, hgt = it.big ? 150 : 118;
    [[0, -2.5, "rgba(0,0,0,.95)"], [0, 2.5, "rgba(255,226,160,.28)"], [0, 0, it.big ? "#f3cf7a" : "#d9ae55"]].forEach(([dx, dy, c]) => { txt(n, cx + dx, y + size * 0.42 + dy, size, c, { a: "center", w: 900, maxW: 190 }); txt(it.lab, cx + dx, y + size * 0.42 + size * 0.62 + 12 + dy, 17, c, { a: "center", w: 900, ls: 2, maxW: 186 }); });
    if (i < items.length - 1) { const ly = y + hgt - 14; g.fillStyle = "rgba(0,0,0,.9)"; g.fillRect(cx - 78, ly - 1.5, 156, 2); g.fillStyle = "rgba(255,226,160,.3)"; g.fillRect(cx - 78, ly + 1, 156, 2); }
    y += hgt; });
  g.restore(); }
// a small headshot (the game portrait, 120 px) or no picture at all: a large soft-edged frame in the club's colours, never stretched to mush
function frame3(r, p, step) { const k = ez(p * 3), fade = cl(p * 5) * (1 - cl((p - step + 0.12) * 9)), s = 640, cx = 800 + 200 * (1 - k) - 20 * (p / step), cy = 566, x = cx - s / 2, y = cy - s / 2, im = IM["c" + r.i] || IM["p" + r.i], bd = IM["k" + r.i];
  g.save(); g.globalAlpha = fade;
  if (bd) { g.save(); g.globalAlpha = fade * 0.2; const bh = 760, bw = bh * bd.width / bd.height; g.drawImage(bd, 800 - bw / 2, 330, bw, bh); g.restore(); }
  g.shadowColor = "rgba(0,0,0,.6)"; g.shadowBlur = 50; g.shadowOffsetY = 14; rr(x, y, s, s, 56); let gr = g.createLinearGradient(0, y, 0, y + s); gr.addColorStop(0, r.color || "#333"); gr.addColorStop(1, "#0d0a06"); g.fillStyle = gr; g.fill(); g.shadowColor = "transparent";
  g.save(); rr(x, y, s, s, 56); g.clip(); g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(x, y, s, s);
  if (im) { g.imageSmoothingQuality = "high"; g.drawImage(im, x + 30, y - 4, s - 60, s - 60); }
  else { if (bd) { const bh = 190, bw = bh * bd.width / bd.height; g.drawImage(bd, cx - bw / 2, y + 40, bw, bh); } txt(String(r.jersey || ""), cx, y + 370, 210, "#fff", { a: "center", w: 900, stroke: 10, sc: "rgba(0,0,0,.55)" }); }
  const vg = g.createRadialGradient(cx, cy, s * 0.42, cx, cy, s * 0.75); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.5)"); g.fillStyle = vg; g.fillRect(x, y, s, s); g.restore();
  rr(x, y, s, s, 56); g.strokeStyle = GOLD1; g.lineWidth = 5; g.stroke();
  g.restore(); }
function endCard3(T) { const SCX = 502; g.fillStyle = "#0a0805"; g.fillRect(0, 0, W, H); cover(IM.st[0], 540, 960, 1.15 + T * 0.02, 12, 0.55);
  let gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "rgba(0,0,0,.35)"); gr.addColorStop(1, "rgba(0,0,0,.75)"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const k = pop(cl(T / 0.35)); if (IM.icon && k > 0) { g.save(); g.translate(SCX, 420); g.scale(k, k); g.beginPath(); g.roundRect(-95, -95, 190, 190, 38); g.clip(); g.drawImage(IM.icon, -95, -95, 190, 190); g.restore(); }
  txt("KNOWITBALL", SCX, 610, 96, "#fff", { a: "center", w: 900 });
  const da = pop(cl((T - 0.15) / 0.35)); if (da > 0) { g.save(); g.translate(SCX, 850); g.scale(da, da); g.fillStyle = INK; rr(-402, -132, 820, 270, 44); g.fill(); rr(-410, -140, 820, 270, 44); g.fillStyle = "#5865f2"; g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 8; g.stroke();
    txt("JOIN THE DISCORD", 0, -42, 76, "#fff", { a: "center", w: 900, maxW: 740 }); txt("discord.gg/4kvXDZRBnh", 0, 58, 52, "#fff", { a: "center", w: 900 }); g.restore(); }
  const pa = pop(cl((T - 0.3) / 0.3)); if (pa > 0) { g.save(); g.translate(SCX, 1090); g.scale(pa, pa); rr(-290, -50, 580, 100, 50); g.fillStyle = "#22c55e"; g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 6; g.stroke(); txt("knowitball.co.uk/beta", 0, 0, 46, "#04210f", { a: "center", w: 900 }); g.restore(); }
  const fa = ez((T - 0.45) / 0.25); if (fa > 0) { g.save(); g.globalAlpha = fa; txt("FOLLOW FOR MORE", SCX, 1270, 76, GOLD2, { a: "center", w: 900, stroke: 12 }); g.restore(); } }
function drawXI(t) { const P = plan3(), O = ord3(); if (t >= P.endAt) { endCard3(t - P.endAt); safe3(); return; }
  const cur = Math.max(0, Math.min(P.n - 1, Math.floor((t - P.t0) / P.step))), started = t >= P.t0, ph = started ? t - P.t0 - cur * P.step : 0, r = O[cur], last = cur === P.n - 1;
  g.fillStyle = "#0a0805"; g.fillRect(0, 0, W, H); cover(IM.st[cur % IM.st.length], 540 + 50 * Math.min(1, ph / P.step), 960, 1.12, 9, 1);
  let gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "rgba(0,0,0,.25)"); gr.addColorStop(0.55, "rgba(0,0,0,.05)"); gr.addColorStop(1, "rgba(0,0,0,.7)"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  sparkles(t);
  if (started) { const p = last ? Math.min(ph, P.step - 0.2) : ph; const im = IM["c" + r.i];
    if (im && !r.small) { const fade = cl(p * 5) * (1 - cl((p - P.step + 0.12) * 9)); figure(im, p, P.step, PC, r.zoom || 1, r.dx || 0); g.save(); g.globalAlpha = fade; g.shadowColor = "rgba(0,0,0,.55)"; g.shadowBlur = 50; g.drawImage(PC, 0, 0); g.restore(); }
    else frame3(r, p, P.step); }
  goldPanel(t); header3();
  const { BX, BW, BY, RH } = X3; g.save(); rr(BX - 12, BY - 12, BW + 24, RH * P.n + 14, 22); g.fillStyle = "rgba(8,6,4,.45)"; g.fill(); g.restore();
  O.forEach((q, k) => { const slot = P.n - 1 - k, at = P.t0 + k * P.step; let info = null; if (t >= at) { const s = t - at; info = { slide: s * 2.4, hl: k === cur ? 1 - cl((s - 0.7) * 2.2) : 0 }; }
    row3(slot, q, info); if (info && k === cur) { g.fillStyle = "#fff"; rr(BX - 16, BY + slot * RH + 10, 8, RH - 30, 4); g.fill(); } });
  podium3(0.3 + 0.15 * Math.sin(t * 2.5)); if (started) engrave3(ph, r);
  // the source line and the picture credit, small, inside the safe box
  if (D.foot) { rr(X3.BX, 1218, X3.BW, 36, 10); g.fillStyle = "rgba(14,11,7,.9)"; g.fill(); txt(UP(D.foot), X3.cx, 1236, 15, "#fff", { a: "center", w: 900, ls: 1, maxW: 470 }); }
  if (started && r.credit) txt(r.credit + (r.credit.startsWith("Photo:") ? " · Wikimedia Commons" : ""), 936, 282, 13, "rgba(255,255,255,.7)", { a: "right", w: 800, maxW: 330, shadow: true });
  const k2 = pop(cl((t - P.bait) * 3)); if (k2 > 0) { g.save(); g.translate(X3.cx, 1318); g.scale(k2, k2); rr(-244, -44, 488, 88, 24); const b2 = g.createLinearGradient(0, -44, 0, 44); b2.addColorStop(0, GOLD1); b2.addColorStop(1, GOLD2); g.fillStyle = b2; g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); txt("WHO DID WE MISS?", 0, 0, 38, INK, { a: "center", w: 900, ls: 1 }); g.restore(); }
  safe3(); }
function safe3() { if (!window.SAFE) return; g.save(); g.strokeStyle = "#0f0"; g.lineWidth = 3; g.setLineDash([14, 10]); g.strokeRect(X3.L, X3.T, X3.R - X3.L, X3.B - X3.T); g.restore(); }
const setup0 = window.setup; window.setup = async d => { d.rows.forEach((r, k) => { r.rank = k + 1; }); await setup0(d); IM.icon = await load(d.icon);
  for (const r of D.rows) { IM["c" + r.i] = await load(r.cut); IM["k" + r.i] = await load(r.badge); IM["p" + r.i] = await load(r.portrait); const w = r.name.split(" "); r.sur3 = w.length > 1 && r.name.length > 15 ? w.slice(1).join(" ") : r.name; }
  return true; };
window.total = () => plan3().total;
window.events = () => { const P = plan3(); return { lands: D.rows.map((r, i) => +(P.t0 + i * P.step + 0.05).toFixed(3)), open: +P.bait.toFixed(3), whistle: false, bait: P.bait, end: P.endAt }; };
window.draw = t => D.mode === "xi" ? drawXI(t) : D.mode === "top5" ? drawTop5(t) : drawCount(t);
window.ready = true;

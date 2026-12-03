// ---- Team of the Night (ratings v2, Harry 2 Dec 2026). Source of the page's own code; build_ratings2.py joins it with the shared
// helpers of ratings.html (text, rounded boxes, the Discord end card) into ratings2.html. window.setup(data), window.draw(t), window.total().
// Layout, all inside the safe box (FACT-KIB-019: x 64-940, y 270-1420):
//   header y 272-392 · hero card y 404-1010 · pitch y 1034-1420 (grows to y 404-1420 for the full XI)
// Motion rules (motion-graphics skill): one main move at a time, expo-out for reveals, in-out for the card's flight to the pitch,
// back-out only for the rating box and the bait; text that must be read stands still once it has landed; frame 0 is never empty.
let D, IM = {};
const io = x => { x = cl(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };   // in-out cubic
const expo = x => { x = cl(x); return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x); };                      // expo-out
const back = x => { x = cl(x); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const lerp = (a, b, k) => a + (b - a) * k;
const CARD = { x: SL, y: 404, w: SR - SL, h: 606 }, MINI = { x: SL, y: 1034, w: SR - SL, h: 386 }, FULL = { x: SL, y: 404, w: SR - SL, h: 1016 };
const hex = c => { c = (c || "#333333").replace("#", ""); if (c.length === 3) c = c.split("").map(x => x + x).join(""); return [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16)); };
const lum = c => { const [r, g2, b] = hex(c).map(v => v / 255); return 0.2126 * r + 0.7152 * g2 + 0.0722 * b; };
const mix = (a, b, k) => { const A = hex(a), B = hex(b); return "rgb(" + A.map((v, i) => Math.round(lerp(v, B[i], k))).join(",") + ")"; };
// the club's colours as used on a dark card: accent = the kit colour unless it is nearly white or nearly black
function kit(r) { const c = r.color, a = r.alt; const ok = x => lum(x) > 0.06 && lum(x) < 0.82;
  const accent = ok(c) ? c : ok(a) ? a : "#e0ad4c"; const shirt = c, trim = Math.abs(lum(c) - lum(a)) > 0.25 ? a : (lum(c) > 0.5 ? "#16110a" : "#ffffff");
  return { accent, shirt, trim, num: Math.abs(lum(shirt) - lum(trim)) > 0.25 ? trim : (lum(shirt) > 0.5 ? "#16110a" : "#ffffff") }; }

window.setup = async (data) => { D = data; await document.fonts.load("800 40px Mont"); await document.fonts.load("900 40px Mont"); await document.fonts.load("800 40px Mont", "ÉÜÇĞÍÁ"); await document.fonts.load("40px Anton");
  IM.st = await load(D.stadium); IM.icon = await load(D.icon);
  for (const r of D.rows) { IM["c" + r.i] = await load(r.cut); IM["k" + r.i] = await load(r.badge); IM["p" + r.i] = await load(r.portrait); r.kit = kit(r); r.sur = surname(r.name); }
  return true; };
const surname = n => { const p = n.split(" "); if (p.length < 2) return n; const low = ["van", "de", "den", "der", "da", "di", "le", "la", "dos", "ter", "ten"]; let i = p.length - 1; while (i > 1 && low.includes(p[i - 1].toLowerCase())) i--; return p.slice(i).join(" "); };

function plan() { const T = D.timing, n = D.rows.length; const xi = T.intro + n * T.step, bait = xi + T.xi, end = bait + T.bait; return { intro: T.intro, step: T.step, xi, bait, end, total: end + T.end, n }; }

// ---------- background: the stadium, far out of focus, with a slow push, a green floor light and a vignette
function background(t) { g.fillStyle = "#070b0a"; g.fillRect(0, 0, W, H); cover(IM.st, 540, 900, 1.12 + 0.0022 * t, 14, 0.5);
  let gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "rgba(4,8,10,.78)"); gr.addColorStop(.45, "rgba(4,10,8,.55)"); gr.addColorStop(1, "rgba(2,14,8,.9)"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  gr = g.createRadialGradient(540, 960, 500, 540, 960, 1150); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0,.6)"); g.fillStyle = gr; g.fillRect(0, 0, W, H); }

// ---------- header (never moves): KNOWITBALL pill + date, the title, the small comment bait
function header(t, P) { g.save();
  g.font = "900 24px Mont"; g.letterSpacing = "3px"; const w = g.measureText("KNOWITBALL").width + 44; g.letterSpacing = "0px"; rr(SL, 274, w, 42, 21); g.fillStyle = "#fff"; g.fill(); txt("KNOWITBALL", SL + w / 2, 295, 24, INK, { a: "center", w: 900, ls: 3 });
  txt(D.sub, SR, 295, 24, "#fff", { a: "right", w: 800, ls: 2, shadow: 1 });
  const gr = g.createLinearGradient(0, 330, 0, 390); gr.addColorStop(0, GOLD1); gr.addColorStop(1, GOLD2); txt(D.title, SL, 360, 64, gr, { f: "Anton", shadow: 1, maxW: 540 });
  const k = t >= P.bait ? 1 - expo((t - P.bait) / 0.25) : back((t - 0.3) / 0.35);   // the small bait: in at 0.3 s, hands over to the big one
  if (k > 0.01) { g.translate(SR - 150, 360); g.scale(k, k); rr(-150, -24, 300, 48, 24); g.fillStyle = "rgba(14,11,7,.92)"; g.fill(); g.strokeStyle = GOLD2; g.lineWidth = 2.5; g.stroke(); txt("WHO DID WE MISS? 👇", 0, 0, 22, "#fff", { a: "center", w: 900, ls: 1, maxW: 262 }); }
  g.restore(); }

// ---------- the pitch. R = its box. Spots: u across, v up the pitch (keeper at the bottom)
const spot = (R, u, v) => ({ x: R.x + R.w * (0.06 + 0.88 * u), y: R.y + R.h * (1 - 0.075 - 0.86 * v) });
function pitch(R, a = 1) { g.save(); g.globalAlpha = a; rr(R.x, R.y, R.w, R.h, 24); g.save(); g.clip();
  const n = Math.max(4, Math.round(R.h / 96)); for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? "#17703a" : "#1a7a40"; g.fillRect(R.x, R.y + R.h * i / n, R.w, R.h / n + 1); }
  let gr = g.createLinearGradient(0, R.y, 0, R.y + R.h); gr.addColorStop(0, "rgba(0,0,0,.34)"); gr.addColorStop(.5, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0,.28)"); g.fillStyle = gr; g.fillRect(R.x, R.y, R.w, R.h);
  g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 3; const m = 14, cx = R.x + R.w / 2, bw = R.w * 0.46, bh = R.h * 0.13, sw = R.w * 0.2, sh = R.h * 0.05;
  g.strokeRect(R.x + m, R.y + m, R.w - 2 * m, R.h - 2 * m); g.beginPath(); g.moveTo(R.x + m, R.y + R.h / 2); g.lineTo(R.x + R.w - m, R.y + R.h / 2); g.stroke();
  g.beginPath(); g.ellipse(cx, R.y + R.h / 2, R.w * 0.11, R.w * 0.11, 0, 0, 7); g.stroke();
  g.strokeRect(cx - bw / 2, R.y + m, bw, bh); g.strokeRect(cx - bw / 2, R.y + R.h - m - bh, bw, bh); g.strokeRect(cx - sw / 2, R.y + m, sw, sh); g.strokeRect(cx - sw / 2, R.y + R.h - m - sh, sw, sh);
  g.restore(); g.strokeStyle = "rgba(255,255,255,.22)"; g.lineWidth = 2; g.stroke(); g.restore(); }
function emptySlot(R, r, glow) { const p = spot(R, r.u, r.v), rad = 26; g.save(); g.setLineDash([7, 6]); g.lineWidth = 2.5; g.strokeStyle = `rgba(255,255,255,${0.4 + 0.5 * glow})`; g.beginPath(); g.arc(p.x, p.y, rad, 0, 7); g.stroke(); g.setLineDash([]);
  if (glow > 0) { g.fillStyle = `rgba(251,227,161,${0.3 * glow})`; g.fill(); }
  txt(r.label, p.x, p.y, 16, `rgba(255,255,255,${0.65 + 0.35 * glow})`, { a: "center", w: 900 }); g.restore(); }
// the head (or the shirt number) in a ring of the club's colour
function head(r, x, y, rad) { const im = IM["c" + r.i]; g.save(); g.beginPath(); g.arc(x, y, rad, 0, 7); g.closePath();
  g.shadowColor = "rgba(0,0,0,.55)"; g.shadowBlur = rad * 0.35; g.shadowOffsetY = rad * 0.1; g.fillStyle = mix(r.kit.accent, "#0c0f12", im ? 0.45 : 0); if (!im) g.fillStyle = r.kit.shirt; g.fill(); g.shadowColor = "transparent"; g.save(); g.clip();
  if (im) { let fx, fy, fr; if (r.face) { fx = r.face[0] + r.face[2] / 2; fy = r.face[1] + r.face[3] * 0.52; fr = r.face[2] * 0.98; } else { fx = im.width / 2; fy = im.width * 0.3; fr = im.width * 0.34; }
    const k = rad / fr; g.drawImage(im, x - fx * k, y - fy * k, im.width * k, im.height * k); }
  else if (IM["p" + r.i]) { const pm = IM["p" + r.i], k = rad * 2.25 / pm.width; g.fillStyle = mix(r.kit.accent, "#0c0f12", 0.45); g.fillRect(x - rad, y - rad, rad * 2, rad * 2); g.imageSmoothingQuality = "high"; g.drawImage(pm, x - pm.width * k / 2, y - pm.height * k * 0.44, pm.width * k, pm.height * k); }
  else txt(r.jersey || r.label, x, y + rad * 0.04, rad * 1.05, r.kit.num, { a: "center", f: "Anton" });
  g.restore(); g.lineWidth = Math.max(3, rad * 0.11); g.strokeStyle = im || IM["p" + r.i] ? r.kit.accent : r.kit.trim; g.stroke(); g.lineWidth = Math.max(1.5, rad * 0.035); g.strokeStyle = "rgba(255,255,255,.9)"; g.beginPath(); g.arc(x, y, rad + Math.max(2.5, rad * 0.075), 0, 7); g.stroke(); g.restore(); }
// a player on the pitch. big 0..1 = mini pitch .. full XI. land 0..1 = the gold ring as the card lands. nameA = name pill alpha
function token(r, R, big, a, land, nameA, star) { if (a <= 0) return; const p = spot(R, r.u, r.v), rad = lerp(27, 50, big) * (1 + 0.08 * star); g.save(); g.globalAlpha = a;
  if (land > 0 && land < 1) { g.save(); g.globalAlpha = a * (1 - land); g.strokeStyle = GOLD1; g.lineWidth = 5 * (1 - land) + 1; g.beginPath(); g.arc(p.x, p.y, rad + 6 + 30 * expo(land), 0, 7); g.stroke(); g.restore(); }
  if (star > 0) { const gl = g.createRadialGradient(p.x, p.y, rad * 0.8, p.x, p.y, rad * 2.1); gl.addColorStop(0, `rgba(255,214,120,${0.75 * star})`); gl.addColorStop(1, "rgba(255,214,120,0)"); g.fillStyle = gl; g.fillRect(p.x - rad * 2.2, p.y - rad * 2.2, rad * 4.4, rad * 4.4); }
  head(r, p.x, p.y, rad);
  // rating chip: under the head on the mini pitch, on its shoulder in the full XI
  const cw = lerp(46, 66, big), ch = lerp(22, 34, big), cx = p.x + lerp(0, rad * 0.9, big), cy = p.y + lerp(rad + 1, -rad * 0.62, big);
  rr(cx - cw / 2, cy - ch / 2, cw, ch, ch / 2); const gr = g.createLinearGradient(0, cy - ch / 2, 0, cy + ch / 2); gr.addColorStop(0, GOLD1); gr.addColorStop(1, GOLD2); g.fillStyle = gr; g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke();
  txt(r.rating.toFixed(D.decimals), cx, cy + 0.5, lerp(16, 25, big), INK, { a: "center", w: 900 });
  if (nameA > 0) { g.globalAlpha = a * nameA; const s = UP(r.sur); g.font = "900 21px Mont"; const nw = Math.min(196, g.measureText(s).width + 26), ny = p.y + rad + 20 + 8 * (1 - nameA); rr(p.x - nw / 2, ny - 15, nw, 30, 10); g.fillStyle = "rgba(10,12,14,.9)"; g.fill();
    txt(s, p.x, ny, 21, "#fff", { a: "center", w: 900, maxW: nw - 16 }); }
  g.restore(); }

// ---------- the shirt card for a player with no free photo: the back of his shirt, number and name, in the club's colours
function shirt(r, cx, top, s) { const K = r.kit; g.save(); g.translate(cx, top); g.scale(s, s);
  const body = () => { g.beginPath(); g.moveTo(-70, 0); g.quadraticCurveTo(0, 34, 70, 0); g.lineTo(150, 22); g.lineTo(262, 120); g.lineTo(206, 196); g.lineTo(160, 160); g.lineTo(160, 560); g.lineTo(-160, 560); g.lineTo(-160, 160); g.lineTo(-206, 196); g.lineTo(-262, 120); g.lineTo(-150, 22); g.closePath(); };
  g.save(); g.shadowColor = "rgba(0,0,0,.55)"; g.shadowBlur = 40; g.shadowOffsetY = 14; body(); g.fillStyle = K.shirt; g.fill(); g.restore();
  g.save(); body(); g.clip(); let gr = g.createLinearGradient(-262, 0, 262, 0); gr.addColorStop(0, "rgba(0,0,0,.28)"); gr.addColorStop(.3, "rgba(255,255,255,.07)"); gr.addColorStop(.7, "rgba(255,255,255,.04)"); gr.addColorStop(1, "rgba(0,0,0,.3)"); g.fillStyle = gr; g.fillRect(-270, 0, 540, 570);
  g.fillStyle = K.trim; g.save(); g.translate(-234, 158); g.rotate(-0.72); g.fillRect(-50, -11, 100, 22); g.restore(); g.save(); g.translate(234, 158); g.rotate(0.72); g.fillRect(-50, -11, 100, 22); g.restore();   // sleeve cuffs
  g.restore(); g.beginPath(); g.moveTo(-70, 0); g.quadraticCurveTo(0, 34, 70, 0); g.lineWidth = 16; g.strokeStyle = K.trim; g.stroke();   // collar
  body(); g.lineWidth = 3; g.strokeStyle = "rgba(0,0,0,.35)"; g.stroke();
  txt(UP(r.sur), 0, 112, 44, K.num, { a: "center", w: 900, ls: 3, maxW: 280 }); txt(r.jersey || "", 0, 300, 290, K.num, { a: "center", f: "Anton" });
  g.restore(); }

// ---------- the hero card. tau = seconds since this player's turn began. Everything on it lands and then stands still.
function card(r, tau) { const C = CARD, K = r.kit, im = IM["c" + r.i]; g.save();
  g.save(); g.shadowColor = "rgba(0,0,0,.6)"; g.shadowBlur = 36; g.shadowOffsetY = 12; rr(C.x, C.y, C.w, C.h, 30); g.fillStyle = "#0d1014"; g.fill(); g.restore();
  rr(C.x, C.y, C.w, C.h, 30); g.save(); g.clip();
  let gr = g.createLinearGradient(C.x, C.y, C.x + C.w * 0.9, C.y + C.h); gr.addColorStop(0, mix(K.accent, "#0d1014", 0.25)); gr.addColorStop(.62, mix(K.accent, "#0d1014", 0.78)); gr.addColorStop(1, "#0b0d10"); g.fillStyle = gr; g.fillRect(C.x, C.y, C.w, C.h);
  g.save(); g.globalAlpha = 0.07; g.strokeStyle = "#fff"; g.lineWidth = 26; for (let i = -8; i < 16; i++) { g.beginPath(); g.moveTo(C.x + i * 90, C.y + C.h); g.lineTo(C.x + i * 90 + 380, C.y); g.stroke(); } g.restore();
  // the position, huge, BEHIND the player
  txt(r.label, C.x + 300, C.y + 330, 430, "rgba(255,255,255,.11)", { a: "center", f: "Anton" });
  // the player: rises 46 px and fades in, then a very slow push (2%) for the rest of his turn
  const pin = expo((tau - 0.12) / 0.5), push = 1 + 0.02 * cl(tau / D.timing.step);
  g.save(); g.globalAlpha = cl((tau - 0.12) / 0.25);
  if (im) { const maxH = 548, maxW = 500; let k = Math.min(maxH / im.height, maxW / im.width) * push; const w = im.width * k, h = im.height * k, px = C.x + 286, py = C.y + C.h + 46 * (1 - pin);
    g.shadowColor = "rgba(0,0,0,.55)"; g.shadowBlur = 30; g.shadowOffsetX = 10; g.shadowOffsetY = 6; g.drawImage(im, px - w / 2, py - h, w, h); }
  else { shirt(r, C.x + 286, C.y + 96 + 46 * (1 - pin), 0.86 * push); if (IM["p" + r.i]) head(r, C.x + 90, C.y + 140 + 46 * (1 - pin), 62); }
  g.restore();
  // bottom band so the name always reads
  gr = g.createLinearGradient(0, C.y + C.h - 250, 0, C.y + C.h); gr.addColorStop(0, "rgba(6,8,10,0)"); gr.addColorStop(.55, "rgba(6,8,10,.82)"); gr.addColorStop(1, "rgba(6,8,10,.96)"); g.fillStyle = gr; g.fillRect(C.x, C.y + C.h - 250, C.w, 250);
  // top band: the position label
  gr = g.createLinearGradient(0, C.y, 0, C.y + 62); gr.addColorStop(0, GOLD1); gr.addColorStop(1, GOLD2); g.fillStyle = gr; g.fillRect(C.x, C.y, C.w, 62);
  txt(r.role, C.x + 30, C.y + 32, 32, INK, { w: 900, ls: 2 }); txt(`${r.i + 1} / ${D.rows.length}`, C.x + C.w - 30, C.y + 32, 26, INK, { a: "right", w: 900, ls: 1 });
  g.restore();
  // name, club and score: left, on the band
  const na = expo((tau - 0.3) / 0.4); g.save(); g.globalAlpha = cl((tau - 0.3) / 0.2);
  txt(UP(r.name), C.x + 30 - 24 * (1 - na), C.y + C.h - 112, 74, "#fff", { f: "Anton", maxW: 500, shadow: 1 });
  const bd = IM["k" + r.i]; let bx = C.x + 30 - 24 * (1 - na); if (bd) { const bs = 46; g.drawImage(bd, bx, C.y + C.h - 78, bs * bd.width / bd.height, bs); bx += bs * bd.width / bd.height + 12; }
  txt(r.score, bx, C.y + C.h - 55, 25, GOLD1, { w: 900, ls: 1, maxW: C.x + 536 - bx });
  if (r.credit) txt(r.credit + (r.credit.startsWith("Photo:") ? " · Wikimedia Commons" : ""), C.x + 30, C.y + C.h - 15, 13, "rgba(255,255,255,.62)", { w: 800, maxW: 500 });
  g.restore();
  // rating box: pops in, the number counts up from 6.0 and then stands still for the rest of the turn
  const RX = C.x + 566, RY = C.y + 88, RW = 280, RH = 250, bk = back((tau - 0.32) / 0.36);
  if (tau > 0.32) { g.save(); g.translate(RX + RW / 2, RY + RH / 2); g.scale(lerp(0.8, 1, bk), lerp(0.8, 1, bk)); g.globalAlpha = cl((tau - 0.32) / 0.15); g.translate(-RW / 2, -RH / 2);
    g.shadowColor = "rgba(0,0,0,.5)"; g.shadowBlur = 24; g.shadowOffsetY = 8; rr(0, 0, RW, RH, 26); g.fillStyle = "rgba(12,10,6,.94)"; g.fill(); g.shadowColor = "transparent"; g.strokeStyle = GOLD2; g.lineWidth = 4; g.stroke();
    const two = D.labelSub.length > 1;
    const cu = cl((tau - 0.45) / 0.5), val = lerp(Math.min(D.from, r.rating), r.rating, 1 - Math.pow(1 - cu, 3)); const gg = g.createLinearGradient(0, 30, 0, 170); gg.addColorStop(0, GOLD1); gg.addColorStop(1, GOLD2);
    txt(val.toFixed(D.decimals), RW / 2, two ? 92 : 100, two ? 140 : 150, gg, { a: "center", f: "Anton" });
    txt(D.label, RW / 2, two ? 180 : 192, two ? 24 : 20, "#fff", { a: "center", w: 900, ls: 2, maxW: RW - 24 });
    D.labelSub.forEach((s2, j) => txt(s2, RW / 2, (two ? 208 : 222) + j * 18, two ? 14 : D.source ? 17 : 13, D.source && !two ? GOLD1 : "rgba(255,255,255,.78)", { a: "center", w: 800, ls: 1, maxW: RW - 24 }));
    g.restore(); }
  // the one or two stats that earned it: slide in from the right, one after the other, then still
  r.stats.forEach((s, j) => { const t0 = 1.0 + 0.3 * j, k = expo((tau - t0) / 0.4); if (tau <= t0) return; g.save(); g.globalAlpha = cl((tau - t0) / 0.18); const y = RY + RH + 18 + j * 70, x = RX + 60 * (1 - k);
    rr(x, y, RW, 58, 16); g.fillStyle = "#fff"; g.fill(); g.fillStyle = K.accent; rr(x, y, 12, 58, 6); g.fill(); txt(s, x + 28, y + 30, 25, INK, { w: 900, maxW: RW - 42 }); g.restore(); });
  g.restore(); }

// the hook card (0 to intro): on screen, complete, from frame 0
function hookCard() { const C = CARD; g.save(); g.save(); g.shadowColor = "rgba(0,0,0,.6)"; g.shadowBlur = 36; g.shadowOffsetY = 12; rr(C.x, C.y, C.w, C.h, 30); g.fillStyle = "rgba(10,12,15,.94)"; g.fill(); g.restore(); rr(C.x, C.y, C.w, C.h, 30); g.strokeStyle = GOLD2; g.lineWidth = 4; g.stroke();
  const gr = g.createLinearGradient(0, C.y + 60, 0, C.y + 520); gr.addColorStop(0, GOLD1); gr.addColorStop(1, GOLD2);
  txt("THE BEST", SCX, C.y + 118, 150, "#fff", { a: "center", f: "Anton" }); txt(D.hookWord === "BPS" ? "PLAYER BY BPS" : "RATED PLAYER", SCX, C.y + 268, 150, gr, { a: "center", f: "Anton", maxW: C.w - 70 }); txt("IN EVERY POSITION", SCX, C.y + 410, 112, "#fff", { a: "center", f: "Anton", maxW: C.w - 70 });
  const n = D.matches.length; txt(`${n} GAME${n > 1 ? "S" : ""} · ${D.hookSub}`, SCX, C.y + 530, 24, GOLD1, { a: "center", w: 900, ls: 2, maxW: C.w - 70 }); g.restore(); }

// run something inside a wipe that opens left to right over the card (the position-label wipe)
function wipe(k, fn) { if (k <= 0) return; g.save(); g.beginPath(); g.rect(CARD.x - 40, CARD.y - 40, (CARD.w + 80) * k, CARD.h + 100); g.clip(); fn(); g.restore();
  if (k < 1) { const x = CARD.x - 40 + (CARD.w + 80) * k; const gr = g.createLinearGradient(x - 70, 0, x, 0); gr.addColorStop(0, "rgba(251,227,161,0)"); gr.addColorStop(1, "rgba(251,227,161,.95)"); g.save(); rr(CARD.x, CARD.y, CARD.w, CARD.h, 30); g.clip(); g.fillStyle = gr; g.fillRect(x - 70, CARD.y, 70, CARD.h); g.restore(); } }
// the old card shrinks and flies down onto its spot on the pitch
const FLY = 0.56;
function fly(r, tau, R) { const k = io(tau / FLY); if (k >= 1) return; const p = spot(R, r.u, r.v), cx = CARD.x + CARD.w / 2, cy = CARD.y + CARD.h / 2;
  const s = lerp(1, 0.09, k), x = lerp(cx, p.x, k), y = lerp(cy, p.y, Math.pow(k, 1.25)); g.save(); g.globalAlpha = 1 - cl((k - 0.62) / 0.3); g.translate(x, y); g.scale(s, s); g.translate(-cx, -cy); card(r, 99); g.restore(); }

function draw(t) { const P = plan(), rows = D.rows, n = P.n; g.clearRect(0, 0, W, H); g.globalAlpha = 1;
  if (t >= P.end + 0.25) { endCard(t - P.end); if (window.SAFE) safe(); return; }
  background(t); header(t, P);
  const cur = Math.floor((t - P.intro) / P.step), tau = t - P.intro - cur * P.step;   // whose turn, and how far into it
  const inXI = t >= P.xi, tx = t - P.xi, grow = inXI ? io((tx - 0.22) / 0.7) : 0;
  const R = { x: SL, y: lerp(MINI.y, FULL.y, grow), w: SR - SL, h: lerp(MINI.h, FULL.h, grow) };
  // hero zone
  if (t < P.intro + 0.6) { g.save(); g.globalAlpha = 1; hookCard(); g.restore(); }
  if (!inXI && cur >= 0) { if (cur === 0) wipe(expo(tau / 0.5), () => card(rows[0], tau)); else wipe(expo((tau - 0.08) / 0.5), () => card(rows[cur], tau)); }
  // pitch and the players already on it
  pitch(R);
  if (grow > 0 && grow < 1) { g.save(); g.globalAlpha = 1; g.restore(); }
  const best = rows.reduce((a, b) => (b.rating > a.rating ? b : a), rows[0]);
  rows.forEach((r, i) => { const landT = P.intro + (i + 1) * P.step + FLY * 0.72;   // when his card reaches the pitch
    if (t < landT) { if (!inXI || i === n - 1) emptySlot(R, r, t < P.intro ? Math.max(0, 1 - Math.abs((t - 0.25 - i * 0.09) / 0.22)) : (i === cur ? 0.5 + 0.5 * Math.sin(tau * 5) : 0)); return; }
    const since = t - landT; const row = Math.round(r.v * 100); const nameA = inXI ? expo((tx - 1.0 - 0.9 * r.v * 0.5) / 0.35) : 0;
    const star = inXI && r === best ? Math.sin(Math.PI * cl((tx - 2.9) / 1.3)) * 0.0 + io((tx - 2.9) / 0.45) : 0;
    token(r, R, grow, cl(since / 0.14), cl(since / 0.45), nameA, star); });
  // the card in flight (drawn over the pitch)
  if (!inXI && cur >= 1 && tau < FLY) fly(rows[cur - 1], tau, R);
  if (inXI && tx < FLY) fly(rows[n - 1], tx, R);
  if (inXI) { // one light sweep up the pitch, then the star man line
    const sw = (tx - 1.9) / 0.7; if (sw > 0 && sw < 1) { g.save(); rr(R.x, R.y, R.w, R.h, 24); g.clip(); const y = R.y + R.h * (1 - io(sw)) ; const gr = g.createLinearGradient(0, y - 130, 0, y + 130); gr.addColorStop(0, "rgba(255,240,200,0)"); gr.addColorStop(.5, `rgba(255,240,200,${0.22 * Math.sin(Math.PI * sw)})`); gr.addColorStop(1, "rgba(255,240,200,0)"); g.fillStyle = gr; g.fillRect(R.x, y - 130, R.w, 260); g.restore(); }
    const sa = expo((tx - 2.9) / 0.4); if (tx > 2.9 && t < P.bait) { g.save(); g.globalAlpha = cl((tx - 2.9) / 0.2); const y = FULL.y + 34; rr(SCX - 250, y - 22, 500, 44, 22); g.fillStyle = "rgba(12,10,6,.92)"; g.fill(); g.strokeStyle = GOLD2; g.lineWidth = 2.5; g.stroke();
      txt(`STAR MAN: ${UP(best.sur)} ${best.rating.toFixed(D.decimals)}`, SCX, y, 24, GOLD1, { a: "center", w: 900, ls: 2, maxW: 460 }); g.restore(); }
    if (grow >= 1 && t < P.bait) { g.save(); g.globalAlpha = cl((tx - 1.1) / 0.3); g.font = "800 17px Mont"; const fw = Math.min(R.w - 80, g.measureText(D.foot).width + 70); rr(SCX - fw / 2, FULL.y + FULL.h - 40, fw, 30, 15); g.fillStyle = "rgba(8,10,12,.85)"; g.fill(); txt(D.foot, SCX, FULL.y + FULL.h - 25, 17, "#fff", { a: "center", w: 800, ls: 1, maxW: fw - 30 }); g.restore(); }
  }
  // the big comment bait over the dimmed XI
  if (t >= P.bait) { const tb = t - P.bait, k = back(tb / 0.4); g.save(); g.fillStyle = `rgba(4,6,8,${0.62 * cl(tb / 0.3)})`; rr(FULL.x, FULL.y, FULL.w, FULL.h, 24); g.fill();
    g.translate(SCX, 860); g.scale(lerp(0.7, 1, k), lerp(0.7, 1, k)); g.globalAlpha = cl(tb / 0.15); const gr = g.createLinearGradient(0, -90, 0, 90); gr.addColorStop(0, GOLD1); gr.addColorStop(1, GOLD2);
    g.shadowColor = "rgba(0,0,0,.6)"; g.shadowBlur = 30; g.shadowOffsetY = 10; rr(-400, -92, 800, 184, 44); g.fillStyle = gr; g.fill(); g.shadowColor = "transparent"; g.strokeStyle = INK; g.lineWidth = 6; g.stroke();
    txt("WHO DID WE MISS? 👇", 0, -22, 70, INK, { a: "center", w: 900, maxW: 730 }); txt("TELL US IN THE COMMENTS", 0, 46, 30, INK, { a: "center", w: 900, ls: 3 }); g.restore(); }
  if (t >= P.end) { g.save(); g.globalAlpha = cl((t - P.end) / 0.25); endCard(0.0001); g.restore(); }   // a short dissolve into the end card
  if (window.SAFE) safe();
}
window.draw = draw; window.total = () => plan().total;
// the moments a sound may belong to (seconds): each card landing on the pitch, and the pitch opening out
window.events = () => { const P = plan(); return { lands: D.rows.map((r, i) => +(P.intro + (i + 1) * P.step + FLY * 0.72).toFixed(3)), open: +(P.xi + 0.3).toFixed(3), bait: P.bait, end: P.end }; };

// Drawing kit for the film: one canvas, 1920 x 1080 units (smaller test renders just scale it).
import fs from "fs"; import { createRequire } from "module";
const TOOLS = "/home/user/Tierlist/.recordings/v79-ai-saves-man-united/tools/package.json", F = "/home/user/Tierlist/.recordings/fonts/", LOGO = "/home/user/Tierlist/.recordings/thumbs/_logos/";
const { createCanvas, GlobalFonts, Path2D, loadImage, ImageData } = createRequire(TOOLS)("@napi-rs/canvas");
export { createCanvas, loadImage, Path2D, ImageData };
for (const [f, n] of [["Anton-Regular", "Anton"], ["Poppins-Medium", "P5"], ["Poppins-SemiBold", "P6"], ["Poppins-Bold", "P7"], ["Poppins-ExtraBold", "P8"], ["Poppins-Black", "P9"]]) GlobalFonts.registerFromPath(`${F}${f}.ttf`, n);
export const W = 1920, H = 1080;
export const C = { ink: "#0c1730", panel: "#16264a", panel2: "#1e3463", line: "#33508f", text: "#ffffff", soft: "#b9c8e8", dim: "#7f93bd", red: "#e0312b", up: "#2fd07a", down: "#ff4d55", draw: "#ffc93c", grass: "#2c8a48", grass2: "#268040", white: "#ffffff" };

// ---- numbers
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
/** 0 to 1 while t runs from a to a + d */
export const go = (t, a, d) => clamp((t - a) / d);
export const E = { out: k => 1 - (1 - k) ** 3, in: k => k ** 3, io: k => k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2, back: k => { const c = 1.55; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; }, out5: k => 1 - (1 - k) ** 5 };
const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, k) => { const p = hx(a), q = hx(b); return `rgb(${p.map((v, i) => Math.round(lerp(v, q[i], k))).join(",")})`; };
export const alpha = (h, a) => { const p = hx(h); return `rgba(${p.join(",")},${a})`; };
export const lum = h => { const [r, g, b] = hx(h).map(v => v / 255); return 0.21 * r + 0.72 * g + 0.07 * b; };
export const rnd = seed => { let t = seed >>> 0; return () => { t = (t + 0x6D2B79F5) >>> 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
export const nth = n => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
export const num = v => Math.round(v).toLocaleString("en-GB");
export const day = iso => { const [, m, d] = iso.split("-"); return `${+d} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1]}`; };

// ---- shapes and words. Every word drawn is kept in SEEN, so the wording check reads the real film
export const SEEN = new Set(), SIZES = { on: 0, scene: "", map: new Map() }, TIGHT = new Map();   // TIGHT: words that had to be set smaller than planned to stay in their box
export function box(x, X, Y, w, h, r = 16, fill, stroke, lw = 2) { x.beginPath(); x.roundRect(X, Y, w, h, r); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = lw; x.stroke(); } }
const wide = new Map();
export function width(x, s, font, size) { const k = `${font}|${size}|${s}`; let v = wide.get(k); if (v === undefined) { x.font = `${size}px ${font}`; v = x.measureText(s).width; if (wide.size > 40000) wide.clear(); wide.set(k, v); } return v; }
/** One line of text. o: size, font (P5 to P9, Anton), color, align, max (shrinks to fit), shadow, y is the baseline */
export function say(x, s, X, Y, o = {}) {
  s = String(s); if (!s) return 0; let size = o.size || 32; const font = o.font || "P6"; if (o.max) { const w = width(x, s, font, size); if (w > o.max) size = Math.floor(size * o.max / w * 2) / 2; }
  if (SIZES.on && x.globalAlpha > .4) { const v = Math.round(size * Math.hypot(x.getTransform().c, x.getTransform().d) / SIZES.on * 2) / 2, k = `${SIZES.scene}: ${s}`; if (v > (SIZES.map.get(k) || 0)) SIZES.map.set(k, v); }   // the biggest each text gets: a word that pops in starts small
  if (/[a-z]{3}/i.test(s) && !o.quiet) SEEN.add(s); x.font = `${size}px ${font}`; x.textAlign = o.align || "left"; x.textBaseline = o.base || "alphabetic";
  if (o.shadow) { x.shadowColor = "rgba(0,0,0,.55)"; x.shadowBlur = o.shadow === true ? 14 : o.shadow; x.shadowOffsetY = 3; }
  if (o.stroke) { x.lineJoin = "round"; x.lineWidth = o.lw || size * .14; x.strokeStyle = o.stroke; x.strokeText(s, X, Y); }
  x.fillStyle = o.color || C.text; x.fillText(s, X, Y); if (o.shadow) { x.shadowColor = "transparent"; x.shadowBlur = 0; x.shadowOffsetY = 0; } return width(x, s, font, size);
}
export function wrap(x, s, max, font, size) { const out = []; let l = ""; for (const w of String(s).split(/\s+/)) { const q = l ? l + " " + w : w; if (width(x, q, font, size) > max && l) { out.push(l); l = w; } else l = q; } if (l) out.push(l); return out; }
/** The biggest size (from o.size down to o.min) at which the text fits the box. -> { size, lines }. A very long answer goes below o.min, down to 24, and is noted in TIGHT */
export function fit(x, s, w, h, o = {}) { const lh = o.lh || 1.22; for (let size = o.size || 60; ; size -= 2) { const lines = wrap(x, s, w, o.font || "P6", size), ok = lines.length * size * lh <= h && lines.every(l => width(x, l, o.font || "P6", size) <= w); if (ok || size <= Math.min(24, o.min || 24)) { if (!ok || size < (o.min || 0)) TIGHT.set(String(s), ok ? size : 0); return { size, lines, lh: size * lh }; } } }
/** Text in a box, typed out: k = 0 to 1 */
export function typed(x, s, X, Y, w, h, k = 1, o = {}) {
  if (k <= 0) return; const f = fit(x, s, w, h, o), total = f.lines.reduce((a, l) => a + l.length, 0), n = Math.ceil(total * clamp(k)); SEEN.add(String(s)); let left = n, y = Y + (o.valign === "middle" ? (h - f.lines.length * f.lh) / 2 : 0) + f.size * .86;
  for (const l of f.lines) { if (left <= 0) break; const part = l.slice(0, left); if (o.align === "center") { const ww = width(x, l, o.font || "P6", f.size); say(x, part, X + (w - ww) / 2, y, { ...o, align: "left", max: 0, size: f.size, quiet: true }); } else say(x, part, X, y, { ...o, max: 0, size: f.size, quiet: true }); if (k < 1 && part.length < l.length || (k < 1 && left === l.length)) { const cx = (o.align === "center" ? X + (w - width(x, l, o.font || "P6", f.size)) / 2 : X) + width(x, part, o.font || "P6", f.size); x.fillStyle = o.caret || o.color || C.text; x.fillRect(cx + 6, y - f.size * .78, 5, f.size * .92); } left -= l.length; y += f.lh; }
  return f;
}
export const glow = (x, X, Y, r, color, a) => { const g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, alpha(color, a)); g.addColorStop(1, alpha(color, 0)); x.fillStyle = g; x.fillRect(X - r, Y - r, 2 * r, 2 * r); };

// ---- the logos (their real shapes, one flat colour)
const svg = f => new Path2D(/ d="([^"]+)"/.exec(fs.readFileSync(LOGO + f, "utf8"))[1]), MARK = { claude: svg("claude_w.svg"), openai: svg("openai_w.svg") };
/** The round badge of a side. Test plans and nobody get a plain sign, never an AI's logo. */
export function badge(x, side, X, Y, r, o = {}) {
  x.save(); x.beginPath(); x.arc(X, Y, r, 0, 7); x.fillStyle = o.flat || side.color; x.fill(); if (o.ring) { x.lineWidth = o.ring; x.strokeStyle = o.ringColor || "#fff"; x.stroke(); }
  const m = side.name === "CLAUDE" ? MARK.claude : side.name === "CHATGPT" ? MARK.openai : null;
  if (m) { const s = r * 1.24 / 24; x.translate(X - 12 * s, Y - 12 * s); x.scale(s, s); x.fillStyle = "#fff"; x.fill(m); } else if (side.key === "n") { x.strokeStyle = "#fff"; x.lineWidth = r * .15; x.lineCap = "round"; x.beginPath(); x.arc(X, Y - r * .26, r * .25, 0, 7); x.stroke(); x.beginPath(); x.arc(X, Y + r * .62, r * .5, Math.PI * 1.04, Math.PI * 1.96); x.stroke(); } else say(x, side.name.replace(/\D/g, "") || "?", X, Y + r * .42, { size: r * 1.15, font: "Anton", align: "center", quiet: true });
  x.restore();
}
/** A plain shirt */
export function shirt(x, X, Y, s, color, trim = "#fff", o = {}) { x.save(); x.translate(X, Y); x.scale(s / 100, s / 100); x.beginPath(); x.moveTo(-18, -46); x.quadraticCurveTo(0, -34, 18, -46); x.lineTo(46, -32); x.lineTo(56, -2); x.lineTo(34, 6); x.lineTo(30, -6); x.lineTo(30, 48); x.lineTo(-30, 48); x.lineTo(-30, -6); x.lineTo(-34, 6); x.lineTo(-56, -2); x.lineTo(-46, -32); x.closePath(); if (o.shadow !== false) { x.shadowColor = "rgba(0,0,0,.45)"; x.shadowBlur = 16; x.shadowOffsetY = 6; } x.fillStyle = color; x.fill(); x.shadowColor = "transparent"; x.lineWidth = 3; x.strokeStyle = o.edge || "rgba(0,0,0,.25)"; x.stroke(); x.beginPath(); x.moveTo(-18, -46); x.quadraticCurveTo(0, -26, 18, -46); x.lineWidth = 6; x.strokeStyle = trim; x.stroke(); x.restore(); }
/** A club's two colours */
export function chip(x, c, X, Y, w = 14, h = 34) { x.save(); x.beginPath(); x.roundRect(X, Y, w, h, 4); x.clip(); x.fillStyle = c.c1; x.fillRect(X, Y, w, h); x.fillStyle = c.c2; x.fillRect(X, Y + h * .62, w, h * .38); x.restore(); x.strokeStyle = "rgba(255,255,255,.35)"; x.lineWidth = 1.5; x.beginPath(); x.roundRect(X, Y, w, h, 4); x.stroke(); }
/** The night behind everything: floodlights that move a little, so no frame is ever still */
let base = null;
export function night(x, t, tint = "#2b5fd0") {
  if (!base) { base = createCanvas(W, H); const b = base.getContext("2d"), g = b.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#1c3a7a"); g.addColorStop(.55, "#122650"); g.addColorStop(1, "#0d1b3b"); b.fillStyle = g; b.fillRect(0, 0, W, H); b.strokeStyle = "rgba(255,255,255,.035)"; b.lineWidth = 2; for (let i = -H; i < W; i += 74) { b.beginPath(); b.moveTo(i, H); b.lineTo(i + H, 0); b.stroke(); } }
  x.drawImage(base, 0, 0); x.globalCompositeOperation = "lighter"; glow(x, W * (.2 + .05 * Math.sin(t * .31)), -60, 900, tint, .26); glow(x, W * (.82 + .05 * Math.cos(t * .27)), -40, 860, tint, .22); x.globalCompositeOperation = "source-over";
}
let turf = null;
/** A mown pitch seen from behind our goal, as a trapezium; at(u, v): u 0..1 left to right, v 0 own goal .. 1 far goal */
export function pitch(X, Y, w, h) {
  const top = .74, at = (u, v) => { const k = 1 - v, p = k ** 1.18, s = lerp(top, 1, p); return [X + w / 2 + (u - .5) * w * s, Y + h * p, s]; };
  return { at, edge: y => { const s = lerp(top, 1, clamp((y - Y) / h)); return [X + w / 2 - w * s / 2, X + w / 2 + w * s / 2]; }, draw(x, a = 1) { x.save(); x.globalAlpha *= a; for (let i = 0; i < 10; i++) { const p = [at(0, i / 10), at(1, i / 10), at(1, (i + 1) / 10), at(0, (i + 1) / 10)]; x.beginPath(); p.forEach(([a, b], j) => j ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fillStyle = i % 2 ? C.grass : C.grass2; x.fill(); }
    const path = pts => { x.beginPath(); pts.forEach(([u, v], j) => { const [a, b] = at(u, v); j ? x.lineTo(a, b) : x.moveTo(a, b); }); x.stroke(); }; x.strokeStyle = "rgba(255,255,255,.6)"; x.lineWidth = 3; path([[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]); path([[0, .5], [1, .5]]); path([[.2, 0], [.2, .16], [.8, .16], [.8, 0]]); path([[.36, 0], [.36, .055], [.64, .055], [.64, 0]]); path([[.2, 1], [.2, .84], [.8, .84], [.8, 1]]); const c = []; for (let i = 0; i <= 40; i++) c.push([.5 + .135 * Math.cos(i / 40 * 6.2832), .5 + .087 * Math.sin(i / 40 * 6.2832)]); path(c); x.restore(); } };
}
export const SPOT = { GK: [.5, .045], LB: [.13, .25], CB1: [.36, .2], CB2: [.64, .2], CB3: [.82, .22], RB: [.87, .25], LWB: [.09, .42], RWB: [.91, .42], DM: [.5, .37], DM1: [.35, .4], DM2: [.65, .4], CM1: [.26, .5], CM2: [.5, .46], CM3: [.74, .5], AM: [.5, .64], AM1: [.32, .68], AM2: [.68, .68], LM: [.11, .6], RM: [.89, .6], LW: [.14, .76], RW: [.86, .76], ST: [.5, .88], ST1: [.36, .87], ST2: [.64, .87] };
/** Where each place stands, for one formation (two in the middle, three at the back, and so on, spread evenly) */
export function spots(slots) { const has = s => slots.includes(s), o = {}; for (const s of slots) o[s] = SPOT[s].slice(); if (has("CB3")) { o.CB1 = [.24, .2]; o.CB2 = [.5, .175]; o.CB3 = [.76, .2]; } if (has("CM2") && !has("CM3")) { o.CM1 = [.35, .47]; o.CM2 = [.65, .47]; } if (has("DM") && has("CM1")) { o.CM1 = [.35, .56]; o.CM2 = [.65, .56]; } if (has("LW") && !has("AM")) { o.LW = [.17, .8]; o.RW = [.83, .8]; } return o; }
/** The name on the back of a shirt. "M.Sangaré" is Sangaré, "E.Le Fée" is Le Fée, "Bruno G." stays as it is */
export const surname = n => { const s = String(n).replace(/^[A-Z][a-z]?\.(?=\S)/, ""), p = s.split(" "); return p.length < 2 || /^[A-Z]\.$/.test(p.at(-1)) ? s : /^(de|van|von|da|di|le|el|al)$/i.test(p.at(-2)) ? p.slice(-2).join(" ") : p.at(-1); };

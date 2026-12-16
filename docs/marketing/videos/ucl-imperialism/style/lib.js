// Shared helpers for the style tests (colours, paths, badges, small drawn parts).
let S, A, OPT;
const pad2 = i => String(i).padStart(2, "0");
const badge = i => `${A.badges}/trim/${pad2(i)}.png`;
const P = (pts, close) => "M" + pts.map(p => p[0] + " " + p[1]).join("L") + (close ? "Z" : "");
const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const toHex = a => "#" + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const mix = (a, b, t) => { const B = hx(b); return toHex(hx(a).map((v, i) => v + (B[i] - v) * t)); };
const luma = h => { const [r, g, b] = hx(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
const grey = h => { const l = luma(h) * 255; return toHex([l, l, l]); };
const desat = (h, t) => mix(h, grey(h), t);
const rgba = (h, a) => `rgba(${hx(h).join(",")},${a})`;
const ink = h => luma(h) > 0.62 ? "#10131a" : "#ffffff";
const html = (el, h) => { el.insertAdjacentHTML("beforeend", h); return el.lastElementChild; };
function rng(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const club = id => S.cells[id];
const ownerOf = land => S.moment.owner[land];
const isActive = land => ownerOf(land) === S.moment.att || ownerOf(land) === S.moment.def;
const NAME = id => club(id).short.toUpperCase();

// A fat arrow from a to b. w = shaft width, head = head width.
function arrowPts(a, b, w, head, notch = 0.45) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  const hl = Math.min(head * 0.95, L * 0.62), bx = b[0] - ux * hl, by = b[1] - uy * hl, q = (x, y, k, m = 0) => [+(x + nx * k + ux * m).toFixed(1), +(y + ny * k + uy * m).toFixed(1)];
  return [q(a[0], a[1], w / 2, -w * notch), q(bx, by, w / 2), q(bx, by, head / 2, -head * 0.12), [b[0], b[1]], q(bx, by, -head / 2, -head * 0.12), q(bx, by, -w / 2), q(a[0], a[1], -w / 2, -w * notch), q(a[0], a[1], 0, 0)];
}
// where the attack arrow starts and ends (edge of each medallion)
function attackLine(rFrom, rTo, gapA = 8, gapB = 6) {
  const f = club(S.moment.fromLand), t = club(S.moment.targetLand), dx = t.bx - f.bx, dy = t.by - f.by, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
  return { a: [f.bx + ux * (rFrom + gapA), f.by + uy * (rFrom + gapA)], b: [t.bx - ux * (rTo + gapB), t.by - uy * (rTo + gapB)], ux, uy, L };
}
// A simple cup (our own drawing, not a real trophy).
const cup = (col = "#d9dde6", dark = "#8a93a6") => `<svg viewBox="0 0 100 120" width="100%" height="100%"><defs><linearGradient id="cg" x1="0" x2="1"><stop offset="0" stop-color="${dark}"/><stop offset=".35" stop-color="#fff"/><stop offset=".6" stop-color="${col}"/><stop offset="1" stop-color="${dark}"/></linearGradient></defs>
<path d="M30 14 C6 10 2 44 30 52" fill="none" stroke="url(#cg)" stroke-width="7" stroke-linecap="round"/><path d="M70 14 C94 10 98 44 70 52" fill="none" stroke="url(#cg)" stroke-width="7" stroke-linecap="round"/>
<path d="M26 8 H74 C74 44 66 62 54 70 L54 86 H46 L46 70 C34 62 26 44 26 8Z" fill="url(#cg)"/><rect x="34" y="86" width="32" height="9" rx="3" fill="url(#cg)"/><rect x="26" y="95" width="48" height="13" rx="4" fill="${dark}"/></svg>`;
const star = (cx, cy, r, rot = -90) => { let d = ""; for (let i = 0; i < 10; i++) { const a = (rot + i * 36) * Math.PI / 180, R = i % 2 ? r * 0.42 : r; d += (i ? "L" : "M") + (cx + Math.cos(a) * R).toFixed(1) + " " + (cy + Math.sin(a) * R).toFixed(1); } return d + "Z"; };
const landsWord = n => n === 1 ? "1 land" : n + " lands";

// run once per page: fit the island on screen and pull the two fighting medallions apart so the arrow has room
function prep() {
  const xs = S.coast.map(p => p[0]), ys = S.coast.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  S.bbox = { x0, x1, y0, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  const s = Math.min(1800 / (x1 - x0), 890 / (y1 - y0)); FX.s = s; FX.tx = 960 - S.bbox.cx * s; FX.ty = 598 - S.bbox.cy * s;
  const f = club(S.moment.fromLand), t = club(S.moment.targetLand), dx = t.bx - f.bx, dy = t.by - f.by, L = Math.hypot(dx, dy), d = Math.min(30, Math.max(0, (2 * 56 + 104 - L) / 2));
  f.bx -= dx / L * d; f.by -= dy / L * d; t.bx += dx / L * d; t.by += dy / L * d;
}

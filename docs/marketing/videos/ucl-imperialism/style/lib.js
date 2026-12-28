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
// Side names that do not fit their box (PL Past & Present: "BOURNEMOUTH PRESENT", 19 letters). A name counts as not
// fitting when its text runs past its own box, past a clipping parent or the 1920x1080 frame, or under the facecam
// box. Then the font steps down to 60%; still too long, it may take two lines. A name that fits (every UCL name, 17 Dec)
// is never touched, so those frames stay exactly as they were.
function fitNames(stage, names, faces = []) {   // faces: where the facecam goes when the picture has no box to show it (the locked film)
  const want = new Set(names.filter(Boolean).map(n => n.toUpperCase()));
  // a score ("2-3") squeezed onto two lines by long names beside it stays on one line (one-line scores are unchanged)
  for (const e of stage.querySelectorAll("*")) if (!e.children.length && /^\d+\s*[-–]\s*\d+$/.test(e.textContent.trim()) && e.getBoundingClientRect().height > parseFloat(getComputedStyle(e).fontSize) * 1.6) e.style.whiteSpace = "nowrap";
  const sr = stage.getBoundingClientRect();
  const cams = [...stage.querySelectorAll("div")].filter(e => !e.children.length && e.textContent.trim() === "FACECAM").map(e => e.closest(".abs")).filter(Boolean).map(e => e.getBoundingClientRect()).concat(faces);
  const hit = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
  const els = [...stage.querySelectorAll("*")].filter(e => want.has(e.textContent.trim().toUpperCase()) && ![...e.children].some(c => want.has(c.textContent.trim().toUpperCase())));
  for (const el of els) {
    if (el.closest(".abs") && cams.length && cams.some(c => { const r = el.closest(".abs").getBoundingClientRect(); return r.width < 300 && hit(r, c); })) continue;   // inside the facecam box itself
    let clip = sr; for (let p = el.parentElement; p && p !== stage; p = p.parentElement) { const o = getComputedStyle(p); if (o.overflow !== "visible" || o.overflowX !== "visible") { clip = p.getBoundingClientRect(); break; } }
    const long = el.textContent.trim().length > 12;   // longer than any UCL name: keep it on one line if it can be (a wrapped name squeezes the score beside it)
    const oneLine = () => !long || el.getBoundingClientRect().height < parseFloat(getComputedStyle(el).fontSize) * 1.6;
    const fits = () => { const r = el.getBoundingClientRect();
      return oneLine() && el.scrollWidth <= el.clientWidth + 1 && r.left >= clip.left - 1 && r.right <= clip.right + 1 && r.top >= clip.top - 1 && r.bottom <= clip.bottom + 1 && r.right <= sr.right && !cams.some(c => hit(r, c)); };
    if (fits()) continue;
    const fs0 = parseFloat(getComputedStyle(el).fontSize), lh = getComputedStyle(el).lineHeight;
    let ok = false;
    for (let k = 0.95; k >= 0.6 - 1e-9 && !ok; k -= 0.05) { el.style.fontSize = (fs0 * k).toFixed(1) + "px"; el.style.whiteSpace = "nowrap"; ok = fits(); }
    const fits2 = () => { const r = el.getBoundingClientRect(); return el.scrollWidth <= el.clientWidth + 1 && r.left >= clip.left - 1 && r.right <= clip.right + 1 && r.right <= sr.right && !cams.some(c => hit(r, c)); };
    for (let k = 0.85; k >= 0.6 - 1e-9 && !ok; k -= 0.05) { el.style.fontSize = (fs0 * k).toFixed(1) + "px"; el.style.whiteSpace = "normal"; el.style.lineHeight = "1.02"; ok = fits2() && el.getBoundingClientRect().height <= fs0 * k * 2.2; }
    if (!ok) { el.style.fontSize = (fs0 * 0.6).toFixed(1) + "px"; el.style.whiteSpace = "normal"; el.style.lineHeight = "1.02"; }
  }
  const lines = [...stage.querySelectorAll("div")].filter(e => { const t = e.textContent.trim().toUpperCase(); return t.length <= 45 && !want.has(t) && [...want].some(n => t.includes(n)) && [...e.children].every(c => /^(SPAN|B|I)$/.test(c.tagName)); });
  for (const el of lines) {
    const out = () => { const g = document.createRange(); g.selectNodeContents(el); const r = g.getBoundingClientRect();   // the text itself, not its full-width box
      return r.right > sr.right + 1 || cams.some(c => hit(r, c)) || el.scrollWidth > el.clientWidth + 1; };
    if (!out()) continue;
    const fs0 = parseFloat(getComputedStyle(el).fontSize);
    for (let k = 0.95; k >= 0.6 - 1e-9; k -= 0.05) { el.style.fontSize = (fs0 * k).toFixed(1) + "px"; if (!out()) break; }
  }
}
function rng(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const club = id => S.cells[id];
const ownerOf = land => S.moment.owner[land];
// moment.lit: "none" = nobody picked out (the wheel is still turning), "att" = the attacker only (it has just stopped); unset = both sides
// litIds: a card of two or three games (video/uneven.mjs): every side in them
const isActive = land => S.moment.litIds ? S.moment.litIds.includes(ownerOf(land)) : S.moment.lit === "none" ? false : ownerOf(land) === S.moment.att || (S.moment.lit !== "att" && ownerOf(land) === S.moment.def);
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

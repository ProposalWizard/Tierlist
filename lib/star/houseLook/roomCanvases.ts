/**
 * THE HOUSE MATERIALS' RICH-ROOM PICTURES (3 Dec 2026, for the casino; Harry: "casino needs alot of work
 * texturally and to look interesting"). Five more painted surfaces for rooms that should look expensive:
 * a patterned casino carpet, wood panelling, marble, table felt and a damask wallpaper. Same rules as
 * ./materialCanvases.ts: painted once in code, every picture tiles, each has a real size in metres
 * (./materials.ts HOUSE_SURFACES). Plain-English list: docs/plans/HOUSE_MATERIALS.md.
 *
 * The carpet, panelling and marble are painted in their own colours (a carpet's pattern has several). Felt
 * and damask are near white with their pattern in tone: the colour is the material's.
 *
 * No three.js here. Nothing is downloaded.
 */

function cv(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return [c, c.getContext("2d")!];
}
/** A seeded random (the same picture every time). */
function rnd(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Draw `fn` at the picture's own place and at each wrapped copy round it, so a shape that crosses an edge tiles. */
function wrapped(S: number, H: number, fn: (dx: number, dy: number) => void) {
  for (const dx of [-S, 0, S]) for (const dy of [-H, 0, H]) fn(dx, dy);
}

/**
 * THE CASINO CARPET: 2 m to one copy, 1024 px (512 px a metre). A deep red ground; a big gold-and-teal
 * medallion every metre on a half-drop (so the rows do not line up as a grid); small eight-point stars
 * between; a gold vine lattice joining them; then the tufted pile. The world-space tone patches laid over
 * it (materials.ts GRIME) darken and lighten it every few metres, so no 2 m copy matches its neighbour.
 */
export function casinoCarpetCanvas(): HTMLCanvasElement {
  const S = 1024, [c, g] = cv(S, S);
  const r = rnd(311);
  g.fillStyle = "#4b0b17"; g.fillRect(0, 0, S, S);
  // a soft woven mottle in the ground
  for (let i = 0; i < 70; i++) {
    const x = r() * S, y = r() * S, rad = 30 + r() * 90, a = 0.03 + r() * 0.05;
    const col = r() > 0.5 ? `rgba(120,22,38,${a})` : `rgba(20,2,6,${a})`;
    wrapped(S, S, (dx, dy) => { const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad); gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x + dx - rad, y + dy - rad, rad * 2, rad * 2); });
  }
  const GOLD = "#c9993f", GOLD_D = "#8a6223", TEAL = "#1e5a57", NAVY = "#1b2347", CREAM = "#e8d4a6";
  // the vine lattice: wavy gold lines on the diagonals, under everything else
  g.lineWidth = 7; g.strokeStyle = GOLD_D; g.lineCap = "round";
  // lines x - y = c and x + y = c, c a multiple of 512, so they meet at every medallion and tile; the wave's
  // period (128 px along y) divides the picture, so it tiles too
  for (let k = -3; k <= 4; k++) {
    for (const dir of [1, -1]) {
      g.beginPath();
      for (let s = -64; s <= S + 64; s += 4) {
        const w = Math.sin((s / 128) * Math.PI * 2) * 10;
        const x = (dir > 0 ? k * 512 + s : k * 512 - s) + w * 0.7, y = s - w * 0.7 * dir;
        if (s === -64) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
    }
  }
  // leaves on the vine
  for (let i = 0; i < 140; i++) {
    const x = r() * S, y = r() * S, a = r() * Math.PI;
    wrapped(S, S, (dx, dy) => { g.save(); g.translate(x + dx, y + dy); g.rotate(a); g.fillStyle = i % 3 ? GOLD_D : TEAL; g.beginPath(); g.ellipse(0, 0, 9, 3.5, 0, 0, Math.PI * 2); g.fill(); g.restore(); });
  }
  /** A medallion: rings and petals in gold, teal, navy and cream. */
  const medallion = (x: number, y: number, R: number) => wrapped(S, S, (dx, dy) => {
    g.save(); g.translate(x + dx, y + dy);
    g.fillStyle = NAVY; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();
    g.lineWidth = R * 0.06; g.strokeStyle = GOLD; g.beginPath(); g.arc(0, 0, R * 0.97, 0, Math.PI * 2); g.stroke();
    // 12 outer petals
    for (let k = 0; k < 12; k++) {
      g.save(); g.rotate((k / 12) * Math.PI * 2);
      g.fillStyle = k % 2 ? TEAL : "#6b1424";
      g.beginPath(); g.ellipse(0, -R * 0.66, R * 0.14, R * 0.27, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = GOLD; g.lineWidth = 2.5; g.stroke();
      g.restore();
    }
    g.fillStyle = GOLD; g.beginPath(); g.arc(0, 0, R * 0.4, 0, Math.PI * 2); g.fill();
    // an eight-point star in the middle
    g.fillStyle = "#5a0e1c"; g.beginPath();
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, rr = k % 2 ? R * 0.16 : R * 0.34; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    g.closePath(); g.fill();
    g.fillStyle = CREAM; g.beginPath(); g.arc(0, 0, R * 0.08, 0, Math.PI * 2); g.fill();
    // a dotted gold ring outside the petals
    for (let k = 0; k < 36; k++) { const a = (k / 36) * Math.PI * 2; g.fillStyle = GOLD; g.beginPath(); g.arc(Math.cos(a) * R * 1.1, Math.sin(a) * R * 1.1, R * 0.025, 0, Math.PI * 2); g.fill(); }
    g.restore();
  });
  /** A small four-point gold star with a teal heart (between the medallions). */
  const star = (x: number, y: number, R: number) => wrapped(S, S, (dx, dy) => {
    g.save(); g.translate(x + dx, y + dy);
    g.fillStyle = GOLD; g.beginPath();
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + Math.PI / 8, rr = k % 2 ? R * 0.35 : R; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    g.closePath(); g.fill();
    g.fillStyle = TEAL; g.beginPath(); g.arc(0, 0, R * 0.28, 0, Math.PI * 2); g.fill();
    g.restore();
  });
  // half-drop: medallions at (256, 256) and (768, 768); stars between
  medallion(256, 256, 150); medallion(768, 768, 150);
  medallion(768, 256, 70); medallion(256, 768, 70);
  for (const [x, y] of [[0, 512], [512, 0], [512, 512], [0, 0]]) star(x, y, 46);
  // the pile: tufts of light and dark, and short rows of the weave
  for (let y = 0; y < S; y += 6) { g.fillStyle = "rgba(0,0,0,0.05)"; g.fillRect(0, y, S, 2); }
  for (let i = 0; i < 120000; i++) {
    g.fillStyle = r() < 0.5 ? `rgba(255,230,200,${0.03 + r() * 0.06})` : `rgba(0,0,0,${0.05 + r() * 0.1})`;
    g.fillRect(r() * S, r() * S, 1 + r() * 1.5, 1 + r() * 2);
  }
  return c;
}

/**
 * WOOD PANELLING: 2.4 m across, 1.2 m high to one copy, 1024 x 512 px. Mahogany, two raised panels a copy:
 * stiles and rails 9 cm, each panel's raised field with its bevel lit from above and shaded below, a thin
 * brass bead inside the moulding, and a long grain. Put it on the lower wall (a dado) with its v from the
 * floor, so the panels stand on the skirting.
 */
export function panellingCanvas(): HTMLCanvasElement {
  const W = 1024, H = 512, [c, g] = cv(W, H);
  const r = rnd(57);
  g.fillStyle = "#4a2416"; g.fillRect(0, 0, W, H);
  // grain: long thin streaks, some wavy
  for (let i = 0; i < 900; i++) {
    const y = r() * H, a = 0.05 + r() * 0.12, dark = r() > 0.45;
    g.strokeStyle = dark ? `rgba(25,10,4,${a})` : `rgba(140,72,40,${a})`;
    g.lineWidth = 0.6 + r() * 2.2;
    g.beginPath();
    const ph = r() * 6, amp = r() * 3;
    for (let x = -10; x <= W + 10; x += 16) g.lineTo(x, y + Math.sin(x / 90 + ph) * amp);
    g.stroke();
  }
  const px = W / 2.4; // pixels a metre
  const rail = 0.09 * px;
  for (let k = 0; k < 2; k++) {
    const x0 = k * (W / 2) + rail, x1 = (k + 1) * (W / 2) - rail;
    const y0 = rail * 1.15, y1 = H - rail * 1.6; // the bottom rail is wider (it meets the skirting)
    // the moulding round the field: a dark groove, then a lit bevel on the top and left, a shade on the bottom and right
    const b = 0.035 * px;
    g.fillStyle = "rgba(15,6,2,0.55)"; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.fillStyle = "rgba(255,190,140,0.16)";
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y0); g.lineTo(x1 - b, y0 + b); g.lineTo(x0 + b, y0 + b); g.lineTo(x0 + b, y1 - b); g.lineTo(x0, y1); g.closePath(); g.fill();
    g.fillStyle = "rgba(10,4,1,0.4)";
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x0, y1); g.lineTo(x0 + b, y1 - b); g.lineTo(x1 - b, y1 - b); g.lineTo(x1 - b, y0 + b); g.lineTo(x1, y0); g.closePath(); g.fill();
    // the raised field: a touch lighter in its middle
    const gr = g.createLinearGradient(0, y0, 0, y1);
    gr.addColorStop(0, "rgba(120,60,32,0.22)"); gr.addColorStop(0.5, "rgba(150,80,45,0.12)"); gr.addColorStop(1, "rgba(30,12,4,0.25)");
    g.fillStyle = gr; g.fillRect(x0 + b, y0 + b, x1 - x0 - 2 * b, y1 - y0 - 2 * b);
    // a brass bead just inside the bevel
    g.strokeStyle = "rgba(214,170,86,0.75)"; g.lineWidth = 2.2;
    g.strokeRect(x0 + b + 6, y0 + b + 6, x1 - x0 - 2 * b - 12, y1 - y0 - 2 * b - 12);
  }
  // the joints between the stiles
  g.fillStyle = "rgba(10,4,1,0.5)";
  for (const x of [0, W / 2]) g.fillRect(x - 1, 0, 2, H);
  return c;
}

/**
 * MARBLE: 1 m to one copy, 512 px, painted in its own two colours (a ground and a vein): soft clouds, then
 * veins that wander and fork, each drawn several times thinner and lighter so it reads as stone, not ink.
 */
export function marbleCanvas(ground = "#e9e1d3", vein = "#8b7f72"): HTMLCanvasElement {
  const S = 512, [c, g] = cv(S, S);
  const r = rnd(ground.length * 31 + vein.charCodeAt(1));
  g.fillStyle = ground; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 40; i++) {
    const x = r() * S, y = r() * S, rad = 40 + r() * 120, a = 0.04 + r() * 0.06;
    const col = r() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
    wrapped(S, S, (dx, dy) => { const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad); gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x + dx - rad, y + dy - rad, rad * 2, rad * 2); });
  }
  const walk = (x: number, y: number, a: number, len: number, w: number, depth: number) => {
    const pts: [number, number][] = [[x, y]];
    for (let i = 0; i < len; i++) { a += (r() - 0.5) * 0.5; x += Math.cos(a) * 6; y += Math.sin(a) * 6; pts.push([x, y]); if (depth < 2 && r() < 0.012) walk(x, y, a + (r() - 0.5) * 1.6, len * 0.4, w * 0.6, depth + 1); }
    for (const [lw, al] of [[w * 3, 0.08], [w * 1.6, 0.18], [w * 0.7, 0.5]]) {
      g.strokeStyle = vein; g.globalAlpha = al; g.lineWidth = lw;
      wrapped(S, S, (dx, dy) => { g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo(px + dx, py + dy) : g.moveTo(px + dx, py + dy))); g.stroke(); });
    }
    g.globalAlpha = 1;
  };
  for (let i = 0; i < 7; i++) walk(r() * S, r() * S, -0.6 + r() * 0.5, 60 + r() * 60, 1 + r() * 1.6, 0);
  return c;
}

/**
 * TABLE FELT: 0.8 m to one copy, 512 px, near white (the colour is the material's): fibre fuzz, a soft
 * mottle, faint brush marks in one direction. Wear (a paler, flattened band where arms rest and chips slide)
 * is laid per table on top (casino3d/scene.ts feltWear), not in this repeat.
 */
export function feltCanvas(): HTMLCanvasElement {
  const S = 512, [c, g] = cv(S, S);
  const r = rnd(19);
  g.fillStyle = "#e6e6e6"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 50; i++) {
    const x = r() * S, y = r() * S, rad = 30 + r() * 80, a = 0.03 + r() * 0.04;
    const col = r() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
    wrapped(S, S, (dx, dy) => { const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad); gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x + dx - rad, y + dy - rad, rad * 2, rad * 2); });
  }
  for (let i = 0; i < 260; i++) { const y = r() * S; g.fillStyle = `rgba(${r() > 0.5 ? "255,255,255" : "0,0,0"},0.03)`; g.fillRect(0, y, S, 1 + r() * 3); }
  for (let i = 0; i < 60000; i++) {
    g.fillStyle = r() < 0.5 ? `rgba(255,255,255,${0.05 + r() * 0.1})` : `rgba(0,0,0,${0.05 + r() * 0.1})`;
    const x = r() * S, y = r() * S, a = r() * Math.PI;
    g.fillRect(x, y, 1 + Math.abs(Math.cos(a)) * 2, 1 + Math.abs(Math.sin(a)) * 2);
  }
  return c;
}

/**
 * DAMASK WALLPAPER: 0.6 m across, 0.9 m high to one copy, 512 x 768 px, near white (the colour is the
 * material's): a classic damask flower on a half-drop, in a slightly darker and slightly shinier tone than
 * the ground, the way a printed paper reads. The casino's woven bump picture (casino3d/h/wall-nrm) still
 * lies over it on Medium and High.
 */
export function damaskCanvas(): HTMLCanvasElement {
  const W = 512, H = 768, [c, g] = cv(W, H);
  const r = rnd(73);
  g.fillStyle = "#e4e4e4"; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 18000; i++) { g.fillStyle = `rgba(0,0,0,${0.02 + r() * 0.03})`; g.fillRect(r() * W, r() * H, 1, 1 + r() * 2); }
  const motif = (x: number, y: number, s: number, ink: string) => wrapped(W, H, (dx, dy) => {
    g.save(); g.translate(x + dx, y + dy); g.scale(s, s); g.fillStyle = ink;
    for (const side of [-1, 1]) {
      g.save(); g.scale(side, 1);
      // the tall central leaf and its curls
      g.beginPath(); g.moveTo(0, -150); g.bezierCurveTo(60, -110, 70, -40, 20, 0); g.bezierCurveTo(70, 40, 60, 110, 0, 150); g.lineTo(0, -150); g.fill();
      g.beginPath(); g.moveTo(10, -60); g.bezierCurveTo(90, -100, 130, -40, 100, 0); g.bezierCurveTo(80, -30, 50, -40, 20, -20); g.fill();
      g.beginPath(); g.moveTo(10, 60); g.bezierCurveTo(90, 100, 130, 40, 100, 0); g.bezierCurveTo(80, 30, 50, 40, 20, 20); g.fill();
      for (const [cx, cy, rr] of [[110, -70, 10], [110, 70, 10], [40, -170, 8], [40, 170, 8], [130, 0, 7]]) { g.beginPath(); g.arc(cx, cy, rr, 0, Math.PI * 2); g.fill(); }
      g.restore();
    }
    // a hollow at its heart
    g.fillStyle = "#e4e4e4"; g.beginPath(); g.ellipse(0, 0, 14, 40, 0, 0, Math.PI * 2); g.fill();
    g.restore();
  });
  motif(W / 2, H / 4, 1.05, "rgba(150,150,150,0.55)");
  motif(0, (H * 3) / 4, 1.05, "rgba(150,150,150,0.55)");
  motif(W / 2, H / 4, 0.62, "rgba(110,110,110,0.35)");
  motif(0, (H * 3) / 4, 0.62, "rgba(110,110,110,0.35)");
  return c;
}

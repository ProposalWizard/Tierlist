/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE FAR SKYLINE (driving 1a, 30 Dec 2026): the sky and what stands at the end of every street, in place of a wall of
 * fog. One ring that moves with you, painted once (nothing downloaded): rooftops, trees, a church, towers, the
 * stadium's floodlights, in two hazy layers. It takes the place of the painted sky, so it costs no extra draw.
 *
 * The near layer is the fog's own colour, so a house that fades with distance fades INTO the skyline.
 * Later (docs/plans/CITY_BUILD.md "How it is built") the same ring is painted from the city's real blocks.
 */
export const SKY = { top: "#2a6cc4", mid: "#6aa8e6", low: "#fbe3ba", far: "#d8cfca", haze: "#c9bdb8" };

/** The picture (its own units): `EYE` = the row at the level of your eyes. */
const W = 1024, HT = 512, EYE = 400;
/** The picture goes round this many times (sharp enough on a phone; you never see two at once), and is this much finer across. */
const ROUND = 3, FINE = 2;

/** The same colour, darker. */
const darker = (hex: string, k: number) => { const n = parseInt(hex.slice(1), 16); return `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map((q) => Math.round(q * k)).join(",")})`; };

function skylineCanvas(seed: number, haze: string): HTMLCanvasElement {
  const c = document.createElement("canvas"); c.width = W * FINE; c.height = HT;
  const g = c.getContext("2d")!;
  g.scale(FINE, 1);
  let s = (seed * 7919 + 13) % 2147483647; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const sky = g.createLinearGradient(0, 0, 0, EYE);
  sky.addColorStop(0, SKY.top); sky.addColorStop(0.72, SKY.mid); sky.addColorStop(0.86, "#bcd8ee"); sky.addColorStop(0.96, SKY.low); sky.addColorStop(1, SKY.low);
  g.fillStyle = sky; g.fillRect(0, 0, W, HT);
  // clouds: small heaped ones, flat underneath, their tops in the sun; long thin ones low down
  for (let i = 0; i < 24; i++) {
    const low = i > 13, x = r() * W, y = low ? 310 + r() * 45 : 262 + r() * 66, w = low ? 60 + r() * 70 : 34 + r() * 50, n = low ? 16 : 54;
    for (let k = 0; k < n; k++) {
      const t = r() * 2 - 1, tall = low ? 3 : 17 * (1 - t * t), px = x + (t * w) / 2, py = y - r() * tall, pr = (low ? 3 : 4) + r() * (low ? 3 : 6) * (1 - Math.abs(t) * 0.6), up = (y - py) / 14;
      for (const o of [-W, 0, W]) {
        g.save(); g.translate(px + o, py); g.scale(low ? 3 : 1.5, 1);
        const c0 = low ? "255,226,178" : up > 0.3 ? "255,247,230" : "196,208,230", gr = g.createRadialGradient(0, 0, pr * 0.2, 0, 0, pr); gr.addColorStop(0, `rgba(${c0},${low ? 0.34 : 0.62})`); gr.addColorStop(1, `rgba(${c0},0)`);
        g.fillStyle = gr; g.fillRect(-pr, -pr, pr * 2, pr * 2); g.restore();
      }
    }
  }
  const layer = (col: string, base: number, tall: number) => {
    g.fillStyle = col;
    const box = (x: number, w: number, h: number) => { for (const o of [-W, 0, W]) g.fillRect(x + o, base - h, w, h + HT); };
    const oval = (x: number, y: number, rx: number, ry: number) => { for (const o of [-W, 0, W]) { g.beginPath(); g.ellipse(x + o, y, rx, ry, 0, 0, 7); g.fill(); } };
    let x = 0;
    while (x < W) {
      const k = r();
      if (k < 0.62) { // a row of houses: walls, a pitched roof a shade darker, chimneys, the odd window lit
        const n = 2 + Math.floor(r() * 4), w = tall > 30 ? tall * (0.24 + r() * 0.1) : tall * (0.42 + r() * 0.24), h = tall * (0.26 + r() * 0.18), up = w * (0.3 + r() * 0.12), roof = darker(col, 0.9), side = r() < 0.5;
        for (let i = 0; i < n; i++) {
          g.fillStyle = col; box(x, w, h);
          for (const o of [-W, 0, W]) { g.fillStyle = roof; g.beginPath(); if (side) { g.moveTo(x + o - 0.6, base - h); g.lineTo(x + o + w * 0.16, base - h - up); g.lineTo(x + o + w * 0.84, base - h - up); } else { g.moveTo(x + o - 0.6, base - h); g.lineTo(x + o + w / 2, base - h - up); } g.lineTo(x + o + w + 0.6, base - h); g.fill(); g.fillRect(x + o + w * 0.74, base - h - up * 1.25, w * 0.12, up * 1.1); }
          for (const q of [0.2, 0.62]) if (r() < 0.42) { g.fillStyle = "#ffcf73"; for (const o of [-W, 0, W]) g.fillRect(x + o + w * q, base - h * 0.78, w * 0.17, h * 0.34); }
          x += w;
        }
        g.fillStyle = col;
      } else if (k < 0.76) { // trees: a clump of soft tops
        const n = 1 + Math.floor(r() * 3);
        for (let i = 0; i < n; i++) { const R = tall * (0.1 + r() * 0.08); oval(x + R, base - R * 1.7, R, R * 0.95); oval(x + R * 0.5, base - R, R * 0.9, R); oval(x + R * 1.6, base - R, R * 0.9, R); x += R * 1.8; }
      } else if (k < 0.9) { // a block of flats or an office
        const w = 7 + r() * 11, h = tall * (0.5 + r() * 0.5);
        box(x, w, h); if (r() < 0.5) box(x + w * 0.3, w * 0.3, h + 2.5); g.fillStyle = "#ffcf73"; for (let yy = base - h + 2.5; yy < base - 8; yy += 4) for (let xx = x + 1.5; xx < x + w - 2; xx += 3) if (r() < 0.22) for (const o of [-W, 0, W]) g.fillRect(xx + o, yy, 1.5, 2); g.fillStyle = col; x += w + 2 + r() * 6;
      } else x += 6 + r() * 12;
      box(x - 2, 4, 2);
    }
    box(0, W, tall * 0.1);
    return box;
  };
  const far = layer(SKY.far, EYE - 2, 46);
  // the stadium: a bowl and its four floodlights; a church somewhere else
  const sx = W * (0.15 + r() * 0.7);
  g.beginPath(); g.moveTo(sx - 38, EYE); g.quadraticCurveTo(sx - 34, EYE - 25, sx - 21, EYE - 26); g.lineTo(sx + 21, EYE - 26); g.quadraticCurveTo(sx + 34, EYE - 25, sx + 38, EYE); g.fill();
  for (const o of [-40, -23, 23, 40]) { far(sx + o - 0.8, 1.6, 46); g.fillRect(sx + o - 5, EYE - 53, 10, 6.5); }
  const cx = (sx + W * 0.45) % W;
  g.fillRect(cx - 4, EYE - 30, 8, 30); g.beginPath(); g.moveTo(cx - 4.6, EYE - 29); g.lineTo(cx, EYE - 56); g.lineTo(cx + 4.6, EYE - 29); g.fill();
  layer(haze, EYE + 2, 24);
  // the ground's own haze below your eyes
  g.fillStyle = haze; g.fillRect(0, EYE, W, HT - EYE);
  return c;
}

/** The ring. `radius`: inside the camera's far end. `haze`: the fog's colour as it is drawn. */
export function buildSkyline(T: any, o: { radius: number; seed: number; haze: string }) {
  const t = new T.CanvasTexture(skylineCanvas(o.seed, o.haze));
  t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.repeat.x = ROUND; t.anisotropy = 1;
  // the picture's EYE row at the camera's height; its top row about 40 degrees up; a cap of the top colour over it
  const h = o.radius * 1.1 * (HT / EYE);
  const g = new T.CylinderGeometry(o.radius, o.radius, h, 40, 1, true);
  g.translate(0, h / 2 - h * (1 - EYE / HT), 0);
  const m = new T.MeshBasicMaterial({ map: t, side: T.BackSide, fog: false, depthWrite: false, toneMapped: false });
  // drawn after everything solid, at the very back: only the sky you can see is painted (it was painted whole, then covered)
  m.onBeforeCompile = (sh: any) => { sh.vertexShader = sh.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n  gl_Position.z = gl_Position.w * 0.99999;"); };
  m.customProgramCacheKey = () => "drive-skyline";
  const mesh = new T.Mesh(g, m);
  mesh.name = "skyline"; mesh.frustumCulled = false; mesh.renderOrder = 50; mesh.matrixAutoUpdate = true;
  return { mesh, top: SKY.top, follow: (p: { x: number; y: number; z: number }) => { mesh.position.set(p.x, p.y, p.z); } };
}

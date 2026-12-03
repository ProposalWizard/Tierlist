/**
 * THE GROUND DETAIL PICTURES (3 Dec 2026), for ./ground.ts. Harry on the scenery stills: "still flat
 * concrete, pathing and nuance needed." Everything that lies ON a surface is painted here, once, in code:
 *
 *   - groundAtlasCanvas: ONE picture for every path, worn track, edge, grime band, gutter, worn line and
 *     small mark (oil, cracks, rain stains, a scuffed patch, a drain grate, a manhole cover). One picture is
 *     one material is one draw for all the ground detail of an area.
 *   - groundRoughCanvas: the same layout, how rough each part is (a wet stain shines, gravel does not).
 *     Medium and High only.
 *   - grimeCanvas: a large soft tone-and-dirt map the house materials lay over concrete, paving, tarmac and
 *     plaster in WORLD space (./materials.ts withGrime), so it never repeats with the surface's own tile.
 *   - gritNormalCanvas: fine grit bumps (1 m to a copy) for concrete and tarmac, Medium and High only.
 *
 * No three.js here. Nothing is downloaded.
 */

function cv(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return [c, c.getContext("2d")!];
}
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

/**
 * The atlas layout, in sixteenths of the width (`x`, `w`). The STRIPS run top to bottom (u across the strip,
 * v along it, tiling: one copy is `metres` long); the last two sixteenths are eight square MARKS. Each strip
 * is as wide, and its copy as long, as makes a pixel square on the ground at the strip's usual width (gravel
 * gets four sixteenths: a path is seen close up). So a stone is round, not smeared sideways.
 */
export const ATLAS_SLOTS = 16;
export type StripKind = "gravel" | "dirt" | "worn" | "edge" | "grime" | "gutter" | "line";
export const STRIPS: Record<StripKind, { x: number; w: number; metres: number }> = {
  gravel: { x: 0, w: 4, metres: 7.2 },  // usually ~1.8 m wide: 142 pixels a metre at 1024
  dirt: { x: 4, w: 2, metres: 9.6 },    // ~1.2 m
  worn: { x: 6, w: 2, metres: 6.8 },    // ~0.85 m
  edge: { x: 8, w: 2, metres: 3.6 },    // ~0.45 m
  grime: { x: 10, w: 1, metres: 8 },    // ~0.5 m
  gutter: { x: 11, w: 2, metres: 2.8 }, // ~0.35 m
  line: { x: 13, w: 1, metres: 2 },     // ~0.12 m
};
export type MarkKind = "oil" | "oil2" | "crack" | "crack2" | "rain" | "scuff" | "grate" | "manhole";
export const MARKS: MarkKind[] = ["oil", "oil2", "crack", "crack2", "rain", "scuff", "grate", "manhole"];
/** Where the marks' column starts and how wide it is (sixteenths). */
export const MARKS_X = 14, MARKS_W = 2;

/** A strip's alpha across it: soft, a little ragged (`rag` 0..1), at one side or both. */
function strip(g: CanvasRenderingContext2D, x0: number, cw: number, H: number, r: () => number, o: { fill: (y: number) => void; both: boolean; soft: number; rag: number }) {
  // the colour first, then cut the edges away row by row (destination-out removes as much as it draws;
  // never destination-in, which would clear the rest of the column on every row)
  g.save(); g.beginPath(); g.rect(x0, 0, cw, H); g.clip();
  for (let y = 0; y < H; y += 2) o.fill(y);
  // the edge: each row a gradient; its width wanders (a slow wave plus noise) so it is never a ruled line
  g.globalCompositeOperation = "destination-out";
  const ph1 = r() * 6.28, ph2 = r() * 6.28, ph3 = r() * 6.28, ph4 = r() * 6.28;
  for (let y = 0; y < H; y += 1) {
    const t = (y / H) * Math.PI * 2;
    // whole waves only, so the strip still tiles top to bottom
    const wav = 0.5 + 0.3 * Math.sin(t * 3 + ph1) + 0.2 * Math.sin(t * 7 + ph2);
    // (smooth, not a new random number each row: that drew streaks across the strip)
    const n = o.rag * 0.5 * (0.6 * Math.sin(t * 9 + ph3) + 0.4 * Math.sin(t * 17 + ph4));
    const inner = Math.max(0.05, o.soft * (0.6 + 0.8 * wav) + n * 0.15);
    const gr = g.createLinearGradient(x0, 0, x0 + cw, 0);
    // (alpha here is what is REMOVED: 1 at a soft edge, 0 where the strip stays solid)
    if (o.both) {
      gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(Math.min(0.49, inner), "rgba(0,0,0,0)");
      gr.addColorStop(Math.max(0.51, 1 - inner * (0.8 + 0.4 * (1 - wav))), "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0,1)");
    } else {
      gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(Math.min(0.9, inner), "rgba(0,0,0,0.45)"); gr.addColorStop(1, "rgba(0,0,0,1)");
    }
    g.fillStyle = gr; g.fillRect(x0, y, cw, 1);
  }
  g.restore();
}
/** Specks over a strip that wrap top to bottom. */
function specks(g: CanvasRenderingContext2D, x0: number, cw: number, H: number, r: () => number, n: number, col: () => string, size: [number, number]) {
  for (let i = 0; i < n; i++) {
    const x = x0 + r() * cw, y = r() * H, s = size[0] + r() * (size[1] - size[0]);
    g.fillStyle = col();
    g.beginPath(); g.ellipse(x, y, s, s * (0.6 + r() * 0.5), r() * 3, 0, Math.PI * 2); g.fill();
    if (y < s) { g.beginPath(); g.ellipse(x, y + H, s, s * 0.8, 0, 0, Math.PI * 2); g.fill(); }
    if (y > H - s) { g.beginPath(); g.ellipse(x, y - H, s, s * 0.8, 0, 0, Math.PI * 2); g.fill(); }
  }
}
/** A soft-edged blob (a radial fade), wrapped top to bottom inside a strip. */
function fblob(g: CanvasRenderingContext2D, H: number, x: number, y: number, rx: number, ry: number, rgb: string, a: number) {
  for (const dy of [-H, 0, H]) {
    if (y + dy + ry < 0 || y + dy - ry > H) continue;
    g.save(); g.translate(x, y + dy); g.scale(1, ry / rx);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(0.55, `rgba(${rgb},${a * 0.6})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, Math.PI * 2); g.fill(); g.restore();
  }
}
/** A soft blob, wrapped top to bottom inside a strip. */
function sblob(g: CanvasRenderingContext2D, H: number, x: number, y: number, rx: number, ry: number, fill: string) {
  g.fillStyle = fill;
  for (const dy of [-H, 0, H]) { if (y + dy + ry < 0 || y + dy - ry > H) continue; g.beginPath(); g.ellipse(x, y + dy, rx, ry, 0, 0, Math.PI * 2); g.fill(); }
}

/** The ground detail atlas, `S` pixels square (1024 on Medium and High, 512 on Low). */
export function groundAtlasCanvas(S = 1024): HTMLCanvasElement {
  const [c, g] = cv(S, S);
  const sl = S / ATLAS_SLOTS, H = S, k = S / 1024;
  g.clearRect(0, 0, S, S);
  // ── gravel: a warm grey-buff bed, thousands of small stones, darker where it is packed (the middle) ──
  {
    const r = rnd(11), x0 = STRIPS.gravel.x * sl, cw = STRIPS.gravel.w * sl;
    strip(g, x0, cw, H, r, {
      both: true, soft: 0.16, rag: 0.9,
      fill: (y) => { const gr = g.createLinearGradient(x0, 0, x0 + cw, 0); gr.addColorStop(0, "#a49c8c"); gr.addColorStop(0.5, "#958c7c"); gr.addColorStop(1, "#a69e8e"); g.fillStyle = gr; g.fillRect(x0, y, cw, 2); },
    });
    g.save(); g.beginPath(); g.rect(x0, 0, cw, H); g.clip(); g.globalCompositeOperation = "source-atop";
    for (let i = 0; i < 6; i++) sblob(g, H, x0 + cw * (0.3 + r() * 0.4), r() * H, cw * 0.25, 40 * k + r() * 90 * k, `rgba(90,78,60,${0.08 + r() * 0.08})`);
    specks(g, x0, cw, H, r, 10400 * k * k, () => { const v = 110 + r() * 120; return `rgba(${v | 0},${(v * 0.97) | 0},${(v * 0.9) | 0},${0.55 + r() * 0.4})`; }, [0.6 * k, 1.9 * k]);
    specks(g, x0, cw, H, r, 1800 * k * k, () => `rgba(40,34,28,${0.35 + r() * 0.3})`, [0.5 * k, 1.2 * k]);
    g.restore();
  }
  // ── dirt: packed earth, a few stones, a darker wet middle ──
  {
    const r = rnd(13), x0 = STRIPS.dirt.x * sl, cw = STRIPS.dirt.w * sl;
    strip(g, x0, cw, H, r, { both: true, soft: 0.22, rag: 1, fill: (y) => { g.fillStyle = "#7d6548"; g.fillRect(x0, y, cw, 2); } });
    g.save(); g.beginPath(); g.rect(x0, 0, cw, H); g.clip(); g.globalCompositeOperation = "source-atop";
    for (let i = 0; i < 14; i++) sblob(g, H, x0 + r() * cw, r() * H, 10 * k + r() * 30 * k, 20 * k + r() * 60 * k, `rgba(${r() > 0.5 ? "60,46,32" : "150,128,96"},${0.12 + r() * 0.12})`);
    specks(g, x0, cw, H, r, 1600 * k * k, () => { const v = 70 + r() * 110; return `rgba(${v | 0},${(v * 0.85) | 0},${(v * 0.68) | 0},${0.4 + r() * 0.4})`; }, [0.5 * k, 1.6 * k]);
    g.restore();
  }
  // ── worn grass: a desire line. Patchy bare earth and flattened yellow grass, holes where grass survives ──
  {
    const r = rnd(17), x0 = STRIPS.worn.x * sl, cw = STRIPS.worn.w * sl;
    strip(g, x0, cw, H, r, { both: true, soft: 0.34, rag: 1.4, fill: (y) => { g.fillStyle = "#7c6c52"; g.fillRect(x0, y, cw, 2); } });
    g.save(); g.beginPath(); g.rect(x0, 0, cw, H); g.clip(); g.globalCompositeOperation = "source-atop";
    // flattened straw-coloured grass at the sides of the track: faint, long along the walk (never round)
    for (let i = 0; i < 140; i++) { const side = r() < 0.5 ? 0.18 : 0.82; fblob(g, H, x0 + cw * (side + (r() - 0.5) * 0.3), r() * H, 3 * k + r() * 6 * k, 14 * k + r() * 30 * k, r() > 0.5 ? "140,132,84" : "108,118,62", 0.14 + r() * 0.16); }
    // a darker, damper middle where most feet land
    for (let i = 0; i < 30; i++) fblob(g, H, x0 + cw * (0.42 + r() * 0.16), r() * H, 6 * k + r() * 10 * k, 20 * k + r() * 40 * k, "70,56,38", 0.25 + r() * 0.25);
    for (let i = 0; i < 1800 * k * k; i++) { const x = x0 + r() * cw, y = r() * H; g.strokeStyle = `rgba(${110 + r() * 60},${110 + r() * 50},${50 + r() * 30},${0.35 + r() * 0.3})`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4 * k, y - (2 + r() * 4) * k); g.stroke(); }
    specks(g, x0, cw, H, r, 600 * k * k, () => `rgba(60,48,34,${0.3 + r() * 0.3})`, [0.6 * k, 1.5 * k]);
    g.restore();
    // holes where the grass still grows through (the lawn shows through)
    g.save(); g.beginPath(); g.rect(x0, 0, cw, H); g.clip(); g.globalCompositeOperation = "destination-out";
    // small and long along the walk, more at the sides than the middle, so no round spots show
    for (let i = 0; i < 160; i++) { const u = r() < 0.7 ? (r() < 0.5 ? 0.1 + r() * 0.2 : 0.7 + r() * 0.2) : 0.3 + r() * 0.4; fblob(g, H, x0 + cw * u, r() * H, 1.5 * k + r() * 3.5 * k, 5 * k + r() * 14 * k, "0,0,0", 0.3 + r() * 0.45); }
    g.restore();
  }
  // ── edge: bare soil where grass meets a hard edge; full at u = 0 (the hard side), gone by u = 1 ──
  {
    const r = rnd(19), x0 = STRIPS.edge.x * sl, cw = STRIPS.edge.w * sl;
    strip(g, x0, cw, H, r, { both: false, soft: 0.5, rag: 1.4, fill: (y) => { g.fillStyle = "#6e5a40"; g.fillRect(x0, y, cw, 2); } });
    g.save(); g.beginPath(); g.rect(x0, 0, cw, H); g.clip(); g.globalCompositeOperation = "source-atop";
    for (let i = 0; i < 30; i++) sblob(g, H, x0 + r() * cw * 0.7, r() * H, 6 * k + r() * 18 * k, 10 * k + r() * 30 * k, `rgba(${r() > 0.5 ? "110,120,60" : "50,40,28"},${0.2 + r() * 0.25})`);
    specks(g, x0, cw, H, r, 900 * k * k, () => { const v = 80 + r() * 90; return `rgba(${v | 0},${(v * 0.86) | 0},${(v * 0.7) | 0},${0.4 + r() * 0.3})`; }, [0.5 * k, 1.4 * k]);
    g.restore();
    // ragged bites out of the soil: grass growing over it
    g.save(); g.beginPath(); g.rect(x0, 0, cw, H); g.clip(); g.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 90; i++) sblob(g, H, x0 + cw * (0.25 + r() * 0.75), r() * H, 3 * k + r() * 10 * k, 3 * k + r() * 12 * k, `rgba(0,0,0,${0.5 + r() * 0.5})`);
    g.restore();
  }
  // ── grime: the dark band at the foot of a wall or a fence (rain splash, dirt); full at u = 0 ──
  {
    const r = rnd(23), x0 = STRIPS.grime.x * sl, cw = STRIPS.grime.w * sl;
    g.save(); g.beginPath(); g.rect(x0, 0, cw, H); g.clip();
    for (let y = 0; y < H; y += 2) {
      const t = (y / H) * Math.PI * 2, reach = 0.55 + 0.18 * Math.sin(t * 4 + 1) + 0.12 * Math.sin(t * 11 + 2);
      const gr = g.createLinearGradient(x0, 0, x0 + cw, 0);
      gr.addColorStop(0, "rgba(28,26,22,0.82)"); gr.addColorStop(0.18 * reach, "rgba(32,30,25,0.55)"); gr.addColorStop(reach, "rgba(40,38,32,0.12)"); gr.addColorStop(1, "rgba(40,38,32,0)");
      g.fillStyle = gr; g.fillRect(x0, y, cw, 2);
    }
    // drip streaks running up from the foot (rain splash), soft
    for (let i = 0; i < 26; i++) { const y = r() * H, l = cw * (0.25 + r() * 0.55); const gr = g.createLinearGradient(x0, 0, x0 + l, 0); gr.addColorStop(0, `rgba(30,28,24,${0.15 + r() * 0.2})`); gr.addColorStop(1, "rgba(30,28,24,0)"); g.fillStyle = gr; for (const dy of [-H, 0, H]) g.fillRect(x0, y + dy, l, 2 * k + r() * 5 * k); }
    g.restore();
  }
  // ── gutter: the dark channel along a kerb (u = 0 at the kerb): grit, a damp line, leaves ──
  {
    const r = rnd(29), x0 = STRIPS.gutter.x * sl, cw = STRIPS.gutter.w * sl;
    g.save(); g.beginPath(); g.rect(x0, 0, cw, H); g.clip();
    for (let y = 0; y < H; y += 2) {
      const gr = g.createLinearGradient(x0, 0, x0 + cw, 0);
      // a damp dark line right at the kerb, then the pale dust and grit the rain washes into the channel
      gr.addColorStop(0, "rgba(26,25,24,0.75)"); gr.addColorStop(0.08, "rgba(40,39,37,0.55)"); gr.addColorStop(0.16, "rgba(128,124,116,0.5)"); gr.addColorStop(0.45, "rgba(120,116,108,0.36)"); gr.addColorStop(0.75, "rgba(110,106,100,0.12)"); gr.addColorStop(1, "rgba(110,106,100,0)");
      g.fillStyle = gr; g.fillRect(x0, y, cw, 2);
    }
    specks(g, x0, cw * 0.55, H, r, 1400 * k * k, () => { const v = 70 + r() * 120; return `rgba(${v | 0},${v | 0},${(v * 0.95) | 0},${0.35 + r() * 0.35})`; }, [0.5 * k, 1.3 * k]);
    specks(g, x0, cw * 0.3, H, r, 60, () => `rgba(${110 + r() * 50},${70 + r() * 40},${30 + r() * 20},${0.5 + r() * 0.3})`, [2 * k, 4.5 * k]);
    g.restore();
  }
  // ── line: a painted white line, worn: soft ragged edges, gaps where tyres and feet wear it off ──
  {
    const r = rnd(31), x0 = STRIPS.line.x * sl, cw = STRIPS.line.w * sl;
    strip(g, x0, cw, H, r, { both: true, soft: 0.08, rag: 0.6, fill: (y) => { g.fillStyle = "#f1efe6"; g.fillRect(x0, y, cw, 2); } });
    g.save(); g.beginPath(); g.rect(x0, 0, cw, H); g.clip(); g.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 160; i++) sblob(g, H, x0 + r() * cw, r() * H, 2 * k + r() * 7 * k, 2 * k + r() * 10 * k, `rgba(0,0,0,${0.3 + r() * 0.6})`);
    for (let i = 0; i < 4000 * k * k; i++) { g.fillStyle = `rgba(0,0,0,${0.2 + r() * 0.5})`; g.fillRect(x0 + r() * cw, r() * H, 1, 1); }
    g.restore();
    g.save(); g.beginPath(); g.rect(x0, 0, cw, H); g.clip(); g.globalCompositeOperation = "source-atop";
    specks(g, x0, cw, H, r, 500 * k * k, () => `rgba(80,78,72,${0.2 + r() * 0.3})`, [0.6 * k, 1.4 * k]);
    g.restore();
  }
  // ── the marks: eight squares in the last column ──
  const mx = MARKS_X * sl, ms = MARKS_W * sl;
  const at = (i: number) => [mx, i * ms] as [number, number];
  const pad = 6 * k;
  const softBlot = (x: number, y: number, rad: number, col: [number, number, number], a: number, r: () => number, n: number) => {
    for (let i = 0; i < n; i++) {
      const bx = x + (r() - 0.5) * rad, by = y + (r() - 0.5) * rad, br = rad * (0.25 + r() * 0.45);
      const gr = g.createRadialGradient(bx, by, 0, bx, by, br);
      gr.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},${a})`); gr.addColorStop(0.6, `rgba(${col[0]},${col[1]},${col[2]},${a * 0.6})`); gr.addColorStop(1, `rgba(${col[0]},${col[1]},${col[2]},0)`);
      g.fillStyle = gr; g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2); g.fill();
    }
  };
  const inCell = (i: number, draw: (x: number, y: number, s: number) => void) => { const [x, y] = at(i); g.save(); g.beginPath(); g.rect(x + pad, y + pad, ms - pad * 2, ms - pad * 2); g.clip(); draw(x + ms / 2, y + ms / 2, ms - pad * 2); g.restore(); };
  // oil: a dark blot with a rainbow-less sheen ring, drips
  inCell(0, (x, y, s) => { const r = rnd(41); softBlot(x, y, s * 0.55, [18, 17, 16], 0.5, r, 9); softBlot(x + s * 0.1, y - s * 0.05, s * 0.25, [8, 8, 8], 0.45, r, 4); });
  inCell(1, (x, y, s) => { const r = rnd(43); for (let i = 0; i < 6; i++) softBlot(x + (r() - 0.5) * s * 0.6, y + (r() - 0.5) * s * 0.6, s * (0.12 + r() * 0.15), [20, 19, 18], 0.45, r, 3); });
  // cracks: thin dark branching lines with a faint paler lip (stronger read as chalk on dark tarmac)
  const crack = (x: number, y: number, s: number, seed: number) => {
    const r = rnd(seed);
    const walk = (px: number, py: number, a: number, len: number, w: number, depth: number) => {
      g.lineCap = "round";
      let cx = px, cy = py;
      for (let t = 0; t < len; t += 3 * k) {
        a += (r() - 0.5) * 0.55;
        const nx = cx + Math.cos(a) * 3 * k, ny = cy + Math.sin(a) * 3 * k;
        g.strokeStyle = "rgba(225,222,214,0.05)"; g.lineWidth = w + 1.6 * k; g.beginPath(); g.moveTo(cx + 0.6, cy + 0.6); g.lineTo(nx + 0.6, ny + 0.6); g.stroke();
        g.strokeStyle = `rgba(22,21,19,${0.75})`; g.lineWidth = w; g.beginPath(); g.moveTo(cx, cy); g.lineTo(nx, ny); g.stroke();
        cx = nx; cy = ny; w = Math.max(0.5 * k, w * 0.985);
        if (depth < 2 && r() < 0.05) walk(cx, cy, a + (r() < 0.5 ? -1 : 1) * (0.6 + r() * 0.6), len * 0.35, w * 0.7, depth + 1);
      }
    };
    walk(x - s * 0.42, y + (r() - 0.5) * s * 0.3, (r() - 0.5) * 0.6, s * 0.95, 1.8 * k, 0);
  };
  inCell(2, (x, y, s) => crack(x, y, s, 47));
  inCell(3, (x, y, s) => { crack(x, y - s * 0.12, s * 0.8, 53); crack(x, y + s * 0.18, s * 0.55, 59); });
  // rain stain: a pale-edged damp patch (the water dried at its rim)
  inCell(4, (x, y, s) => { const r = rnd(61); softBlot(x, y, s * 0.6, [40, 40, 38], 0.3, r, 10); g.strokeStyle = "rgba(60,58,54,0.22)"; g.lineWidth = 2 * k; g.beginPath(); g.ellipse(x, y, s * 0.38, s * 0.3, 0.4, 0, Math.PI * 2); g.stroke(); });
  // scuff: worn earth, for a goalmouth or a gate (soft, ragged, brown)
  inCell(5, (x, y, s) => {
    const r = rnd(67);
    // many small soft patches, thicker in the middle, so the edge is ragged, never a disc
    for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = Math.pow(r(), 0.8) * s * 0.34; softBlot(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, s * (0.08 + r() * 0.12), [100 + r() * 30, 82 + r() * 24, 58 + r() * 16].map(Math.round) as [number, number, number], 0.35 + 0.35 * (1 - d / (s * 0.34)), r, 2); }
    for (let i = 0; i < 260; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * s * 0.33; g.fillStyle = `rgba(${70 + r() * 80},${58 + r() * 60},${40 + r() * 40},${0.4 + r() * 0.4})`; g.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, 1.2 * k, 1.2 * k); }
    // tufts of grass surviving in it
    g.save(); g.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 40; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * s * 0.4; g.fillStyle = `rgba(0,0,0,${0.5 + r() * 0.5})`; g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, (1.5 + r() * 3) * k, 0, Math.PI * 2); g.fill(); }
    g.restore();
  });
  // drain grate: a cast-iron frame, slots, rust at the corners
  inCell(6, (x, y, s) => {
    const w = s * 0.9, h = s * 0.62, x0 = x - w / 2, y0 = y - h / 2;
    g.fillStyle = "#2b2b2c"; g.fillRect(x0, y0, w, h);
    g.fillStyle = "#4a4a4b"; g.fillRect(x0 + 3 * k, y0 + 3 * k, w - 6 * k, h - 6 * k);
    for (let i = 0; i < 9; i++) { const sx = x0 + 9 * k + i * (w - 18 * k) / 8.6; g.fillStyle = "#0c0c0d"; g.fillRect(sx, y0 + 9 * k, 5 * k, h - 18 * k); }
    g.fillStyle = "rgba(120,72,40,0.35)"; for (const [cx, cy] of [[x0, y0], [x0 + w, y0], [x0, y0 + h], [x0 + w, y0 + h]]) { g.beginPath(); g.arc(cx, cy, 9 * k, 0, Math.PI * 2); g.fill(); }
  });
  // manhole: a round cover, a rim, a raised pattern, worn shiny in the middle
  inCell(7, (x, y, s) => {
    const R = s * 0.46;
    g.fillStyle = "#222223"; g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#444446"; g.beginPath(); g.arc(x, y, R - 4 * k, 0, Math.PI * 2); g.fill();
    g.save(); g.beginPath(); g.arc(x, y, R - 8 * k, 0, Math.PI * 2); g.clip();
    g.strokeStyle = "rgba(20,20,21,0.75)"; g.lineWidth = 2.2 * k;
    for (let d = -R; d < R; d += 7 * k) { g.beginPath(); g.moveTo(x + d, y - R); g.lineTo(x + d + R * 0.3, y + R); g.stroke(); g.beginPath(); g.moveTo(x - R, y + d); g.lineTo(x + R, y + d - R * 0.3); g.stroke(); }
    const gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, "rgba(140,140,142,0.35)"); gr.addColorStop(1, "rgba(140,140,142,0)"); g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2);
    g.restore();
    g.fillStyle = "#18181a"; for (const a of [0.6, 3.74]) { g.beginPath(); g.ellipse(x + Math.cos(a) * R * 0.55, y + Math.sin(a) * R * 0.55, 6 * k, 2.4 * k, a, 0, Math.PI * 2); g.fill(); }
  });
  return c;
}

/**
 * How rough each part of the atlas is, as grey (white = fully rough). Same layout as groundAtlasCanvas.
 * Oil, rain stains, the gutter's damp line and the manhole's worn middle shine; gravel and soil do not.
 */
export function groundRoughCanvas(S = 512): HTMLCanvasElement {
  const [c, g] = cv(S, S);
  const sl = S / ATLAS_SLOTS;
  g.fillStyle = "#f0f0f0"; g.fillRect(0, 0, S, S);
  const r = rnd(5);
  // gutter: damp along the kerb
  { const x0 = STRIPS.gutter.x * sl, cw = STRIPS.gutter.w * sl, gr = g.createLinearGradient(x0, 0, x0 + cw, 0); gr.addColorStop(0, "#6a6a6a"); gr.addColorStop(0.35, "#a8a8a8"); gr.addColorStop(0.7, "#ececec"); g.fillStyle = gr; g.fillRect(x0, 0, cw, S); }
  // worn track: damp in the middle, in patches
  { const x0 = STRIPS.worn.x * sl, cw = STRIPS.worn.w * sl; for (let i = 0; i < 20; i++) sblob(g, S, x0 + cw * (0.35 + r() * 0.3), r() * S, cw * 0.12, cw * (0.2 + r() * 0.4), "rgba(120,120,120,0.5)"); }
  // the paint is smoother than the road
  { const x0 = STRIPS.line.x * sl, cw = STRIPS.line.w * sl; g.fillStyle = "#b8b8b8"; g.fillRect(x0, 0, cw, S); }
  // marks: oil and rain stains shine, the manhole's middle is polished by tyres
  const mx = MARKS_X * sl, cw = (MARKS_W * sl);
  for (const [i, v] of [[0, 70], [1, 85], [4, 95], [7, 120]] as [number, number][]) {
    const x = mx + cw / 2, y = i * cw + cw / 2, gr = g.createRadialGradient(x, y, 0, x, y, cw * 0.45);
    gr.addColorStop(0, `rgb(${v},${v},${v})`); gr.addColorStop(1, "#f0f0f0"); g.fillStyle = gr; g.fillRect(mx, i * cw, cw, cw);
  }
  return c;
}

/**
 * The large soft tone-and-dirt map the house materials lay over hard surfaces in world space (512 px,
 * one copy about 31 m: ./materials.ts GRIME_METRES). Grey around 0.75 is "no change".
 *   R: the tone (darker and lighter washes, a few bigger stains), multiplied over the colour.
 *   G: wet (puddle marks and damp where water lies): the surface is smoother there on Medium and High.
 * It tiles, and the shader reads it twice at two scales and two turns, so no repeat shows.
 */
export function grimeCanvas(): HTMLCanvasElement {
  const S = 512, [c, g] = cv(S, S);
  const r = rnd(97);
  g.fillStyle = "rgb(191,128,0)"; g.fillRect(0, 0, S, S);
  const wrapBlob = (x: number, y: number, rx: number, ry: number, rot: number, fill: string) => {
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) {
      if (x + dx + rx * 1.5 < 0 || x + dx - rx * 1.5 > S || y + dy + rx * 1.5 < 0 || y + dy - rx * 1.5 > S) continue;
      g.save(); g.translate(x + dx, y + dy); g.rotate(rot); g.scale(1, ry / rx);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
      gr.addColorStop(0, fill); gr.addColorStop(1, fill.replace(/[\d.]+\)$/, "0)"));
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, Math.PI * 2); g.fill(); g.restore();
    }
  };
  // the tone (red channel only): big soft washes, then medium stains
  g.globalCompositeOperation = "source-over";
  for (let i = 0; i < 26; i++) wrapBlob(r() * S, r() * S, 60 + r() * 120, 40 + r() * 90, r() * 3, r() < 0.5 ? `rgba(130,128,0,${0.35 + r() * 0.3})` : `rgba(238,128,0,${0.3 + r() * 0.25})`);
  for (let i = 0; i < 40; i++) wrapBlob(r() * S, r() * S, 12 + r() * 40, 8 + r() * 30, r() * 3, `rgba(${120 + r() * 40},128,0,${0.25 + r() * 0.35})`);
  // wet (green channel): a few puddle marks and damp drifts, added on top in the green only
  g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 14; i++) wrapBlob(r() * S, r() * S, 18 + r() * 50, 10 + r() * 30, r() * 3, `rgba(0,${60 + r() * 60},0,${0.5 + r() * 0.4})`);
  g.globalCompositeOperation = "source-over";
  // a fine mottle so the tone is not a smooth airbrush up close
  for (let i = 0; i < 14000; i++) { const v = r() < 0.5 ? 150 : 225; g.fillStyle = `rgba(${v},128,0,0.05)`; g.fillRect(r() * S, r() * S, 2 + r() * 3, 2 + r() * 3); }
  return c;
}

/** Fine grit bumps as a normal picture (256 px, one copy 1 m): small stones and pits in concrete and tarmac. */
export function gritNormalCanvas(): HTMLCanvasElement {
  const S = 256, [c, g] = cv(S, S);
  const r = rnd(7);
  // a height field first, then its slope as the normal
  const h = new Float32Array(S * S);
  for (let i = 0; i < 2600; i++) {
    const x = r() * S, y = r() * S, rad = 0.8 + r() * 2.4, up = r() < 0.72 ? 1 : -1.3, a = 0.4 + r() * 0.6;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      const d2 = (dx * dx + dy * dy) / (rad * rad);
      if (d2 > 1) continue;
      const px = ((Math.round(x) + dx) % S + S) % S, py = ((Math.round(y) + dy) % S + S) % S;
      h[py * S + px] += up * a * (1 - d2);
    }
  }
  const img = g.createImageData(S, S);
  const at = (x: number, y: number) => h[((y + S) % S) * S + ((x + S) % S)];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const nx = (at(x - 1, y) - at(x + 1, y)) * 0.9, ny = (at(x, y + 1) - at(x, y - 1)) * 0.9, l = Math.hypot(nx, ny, 1);
    const i = (y * S + x) * 4;
    img.data[i] = Math.round((nx / l * 0.5 + 0.5) * 255); img.data[i + 1] = Math.round((ny / l * 0.5 + 0.5) * 255); img.data[i + 2] = Math.round((1 / l * 0.5 + 0.5) * 255); img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}

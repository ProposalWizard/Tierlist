/**
 * THE HOUSE MATERIALS' PAINTED PICTURES (3 Dec 2026). The surfaces that have no photo are painted here,
 * once, on a small canvas. Every picture TILES (a soft patch that crosses an edge is drawn again on the
 * other side) and has a stated real size in ./materials.ts (HOUSE_SURFACES), so one copy of it is the
 * same number of metres in every area.
 *
 * The pictures of surfaces that take a colour (plaster, tile, carpet, concrete) are near white: the
 * colour is the material's, so one picture serves every room.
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
/** A soft blob that wraps round the picture's edges (so the tile has no seam). */
function blob(g: CanvasRenderingContext2D, S: number, x: number, y: number, rx: number, ry: number, rot: number, fill: string) {
  g.fillStyle = fill;
  for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) {
    if (x + dx + rx < 0 || x + dx - rx > S || y + dy + ry < 0 || y + dy - ry > S) continue;
    g.beginPath(); g.ellipse(x + dx, y + dy, rx, ry, rot, 0, Math.PI * 2); g.fill();
  }
}

/**
 * Tarmac, from the street's grit tarmac (street3d/textures.ts asphaltCanvas) without its repair trench
 * and cracks (they would repeat every 4 m along a road). Dark grit, a few paler stones, soft worn patches.
 * "road": dark, newly laid. "yard": greyer and more worn (a car park, a cage's surround).
 */
export function tarmacCanvas(kind: "road" | "yard"): HTMLCanvasElement {
  const S = 512, [c, g] = cv(S, S);
  const r = rnd(kind === "road" ? 41 : 43);
  g.fillStyle = kind === "road" ? "#3c3e43" : "#55575b";
  g.fillRect(0, 0, S, S);
  const patches = kind === "road" ? 10 : 18;
  for (let i = 0; i < patches; i++) {
    blob(g, S, r() * S, r() * S, 40 + r() * 110, 20 + r() * 60, r() * 3, `rgba(${r() > 0.5 ? "16,16,18" : "96,96,100"},${kind === "road" ? 0.05 + r() * 0.07 : 0.03 + r() * 0.04})`);
  }
  const lo = kind === "road" ? 20 : 34, span = kind === "road" ? 46 : 52;
  for (let i = 0; i < 30000; i++) {
    const pale = r() < 0.06;
    const v = pale ? 96 + r() * 44 : lo + r() * span;
    g.fillStyle = `rgba(${v | 0},${v | 0},${(v + 4) | 0},${pale ? 0.3 + r() * 0.25 : 0.35 + r() * 0.4})`;
    g.fillRect(r() * S, r() * S, 1 + r() * 1.5, 1 + r() * 1.5);
  }
  return c;
}

/** The dark rubber the karts leave on the racing line: see-through at both edges, patchy along it. */
export function rubberLineCanvas(): HTMLCanvasElement {
  const [c, g] = cv(64, 256);
  const r = rnd(3);
  const gr = g.createLinearGradient(0, 0, 64, 0);
  gr.addColorStop(0, "rgba(14,14,16,0)"); gr.addColorStop(0.3, "rgba(14,14,16,0.5)"); gr.addColorStop(0.7, "rgba(14,14,16,0.5)"); gr.addColorStop(1, "rgba(14,14,16,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(0,0,0,${0.1 + r() * 0.25})`; const y = r() * 256, h = 10 + r() * 40; for (const dy of [-256, 0, 256]) g.fillRect(0, y + dy, 64, h); }
  return c;
}

/** Red and white kerb blocks, a little grime: 1 m of each along the picture. */
export function kerbCanvas(): HTMLCanvasElement {
  const [c, g] = cv(64, 256);
  const r = rnd(8);
  g.fillStyle = "#cf3029"; g.fillRect(0, 0, 64, 128);
  g.fillStyle = "#efeee8"; g.fillRect(0, 128, 64, 128);
  for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(30,28,26,${r() * 0.12})`; g.fillRect(r() * 64, r() * 256, 1 + r() * 2, 1 + r() * 3); }
  // tyre marks along both edges (the same picture serves the left kerb and the right), the joints between the blocks
  g.fillStyle = "rgba(20,20,22,0.14)"; g.fillRect(0, 0, 10, 256); g.fillRect(54, 0, 10, 256);
  g.fillStyle = "rgba(20,20,22,0.35)"; g.fillRect(0, 0, 64, 2); g.fillRect(0, 128, 64, 2);
  return c;
}

/** Grass painted in code: the meadow's long grass (and the lawn when the scanned grass cannot be fetched). */
export function grassCanvas(kind: "meadow" | "lawn"): HTMLCanvasElement {
  const S = 512, [c, g] = cv(S, S);
  const r = rnd(kind === "meadow" ? 23 : 17);
  g.fillStyle = kind === "meadow" ? "#62813a" : "#50873a";
  g.fillRect(0, 0, S, S);
  const n = kind === "meadow" ? 90 : 30;
  for (let i = 0; i < n; i++) {
    const a = kind === "meadow" ? 0.1 + r() * 0.14 : 0.05 + r() * 0.06;
    blob(g, S, r() * S, r() * S, 14 + r() * 44, 8 + r() * 26, r() * 3, `rgba(${r() > 0.5 ? (kind === "meadow" ? "150,150,70" : "110,160,70") : "50,85,35"},${a})`);
  }
  const blades = kind === "meadow" ? 16000 : 22000;
  for (let i = 0; i < blades; i++) {
    const x = r() * S, y = r() * S;
    g.strokeStyle = kind === "meadow" ? `hsla(${62 + r() * 40}, 40%, ${28 + r() * 30}%, 0.55)` : `hsla(${88 + r() * 22}, ${38 + r() * 14}%, ${30 + r() * 26}%, 0.5)`;
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * (kind === "meadow" ? 5 : 2.5), y - (kind === "meadow" ? 4 + r() * 7 : 2 + r() * 3)); g.stroke();
  }
  return c;
}

/**
 * Floor tiles, near white (the colour is the material's): 4 x 4 tiles of 0.6 m with grey grout, each tile
 * a slightly different tone, fine speckle, a little wear (soft scuffs, hairline scratches).
 */
export function tileCanvas(): HTMLCanvasElement {
  const S = 512, N = 4, T = S / N, [c, g] = cv(S, S);
  const r = rnd(61);
  for (let ty = 0; ty < N; ty++) for (let tx = 0; tx < N; tx++) {
    const k = 236 + Math.round(r() * 14);
    g.fillStyle = `rgb(${k},${k},${k - 2})`;
    g.fillRect(tx * T, ty * T, T, T);
    // a faint cloud in each tile (fired clay is never one flat tone)
    for (let i = 0; i < 5; i++) {
      g.fillStyle = `rgba(${r() > 0.5 ? "255,255,255" : "150,150,146"},${0.04 + r() * 0.05})`;
      g.beginPath(); g.ellipse(tx * T + 16 + r() * (T - 32), ty * T + 16 + r() * (T - 32), 10 + r() * 26, 8 + r() * 18, r() * 3, 0, Math.PI * 2); g.fill();
    }
  }
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() > 0.6 ? "255,255,255" : "110,108,104"},${0.04 + r() * 0.07})`; g.fillRect(r() * S, r() * S, 1, 1); }
  // wear: soft scuffs where people walk, a few hairline scratches
  for (let i = 0; i < 12; i++) blob(g, S, r() * S, r() * S, 30 + r() * 70, 14 + r() * 30, r() * 3, `rgba(90,86,80,${0.025 + r() * 0.035})`);
  g.lineWidth = 1;
  for (let i = 0; i < 14; i++) {
    g.strokeStyle = `rgba(80,78,74,${0.08 + r() * 0.1})`;
    const x = r() * S, y = r() * S, a = r() * Math.PI, l = 8 + r() * 26;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  // grout (about 7 mm), a pale lip on each tile's top and left edge, a shade on its bottom and right
  for (let k = 0; k < N; k++) {
    g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(0, k * T + 2, S, 1); g.fillRect(k * T + 2, 0, 1, S);
    g.fillStyle = "rgba(70,68,64,0.14)"; g.fillRect(0, k * T + T - 2, S, 1); g.fillRect(k * T + T - 2, 0, 1, S);
    g.fillStyle = "#9d9a94"; g.fillRect(0, k * T - 1, S, 3); g.fillRect(k * T - 1, 0, 3, S);
  }
  g.fillStyle = "#9d9a94"; g.fillRect(0, S - 1, S, 1); g.fillRect(S - 1, 0, 1, S);
  return c;
}

/** Painted plaster, near white (the colour is the material's): roller grain and soft uneven patches. */
export function plasterCanvas(): HTMLCanvasElement {
  const S = 256, [c, g] = cv(S, S);
  const r = rnd(71);
  g.fillStyle = "#f3f2ef"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 26; i++) blob(g, S, r() * S, r() * S, 20 + r() * 60, 14 + r() * 40, r() * 3, `rgba(${r() > 0.5 ? "255,255,255" : "120,116,108"},${0.02 + r() * 0.02})`);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,255,255" : "100,96,90"},${0.03 + r() * 0.05})`; g.fillRect(r() * S, r() * S, 1 + r(), 1 + r() * 2); }
  return c;
}

/** Carpet pile, near white (the colour is the material's): short flecks of light and dark, faint rows. */
export function carpetCanvas(): HTMLCanvasElement {
  const S = 512, [c, g] = cv(S, S);
  const r = rnd(83);
  g.fillStyle = "#dedede"; g.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 8) { g.fillStyle = "rgba(0,0,0,0.035)"; g.fillRect(0, y, S, 2); }
  for (let i = 0; i < 20; i++) blob(g, S, r() * S, r() * S, 30 + r() * 70, 20 + r() * 50, r() * 3, `rgba(${r() > 0.5 ? "255,255,255" : "60,60,60"},${0.015 + r() * 0.02})`);
  for (let i = 0; i < 46000; i++) {
    g.fillStyle = r() < 0.5 ? `rgba(255,255,255,${0.08 + r() * 0.12})` : `rgba(0,0,0,${0.08 + r() * 0.14})`;
    g.fillRect(r() * S, r() * S, 1 + r(), 1 + r() * 2);
  }
  return c;
}

/** Rubber gym tiles (the gym's own, gymPlace.ts), 2 x 2 tiles of 1 m: dark with flecks. */
export function rubberCanvas(): HTMLCanvasElement {
  const S = 512, [c, g] = cv(S, S);
  const r = rnd(41);
  g.fillStyle = "#2c2e33"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 10400; i++) { const k = r(); g.fillStyle = k < 0.15 ? "rgba(150,155,165,0.35)" : k < 0.3 ? "rgba(0,0,0,0.25)" : "rgba(80,84,92,0.3)"; g.fillRect(r() * S, r() * S, 2, 2); }
  g.fillStyle = "rgba(10,10,12,0.75)";
  for (const k of [0, 256]) { g.fillRect(0, k, S, 2); g.fillRect(k, 0, 2, S); }
  return c;
}

/** Poured concrete, pale (the colour is the material's): the arena's (style3d/real/arena.ts), bigger, with stains. */
export function concreteCanvas(): HTMLCanvasElement {
  const S = 256, [c, g] = cv(S, S);
  const r = rnd(9);
  g.fillStyle = "#d6d6d3"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 16; i++) blob(g, S, r() * S, r() * S, 20 + r() * 60, 12 + r() * 36, r() * 3, `rgba(${r() > 0.6 ? "255,255,255" : "70,68,64"},${0.015 + r() * 0.02})`);
  for (let i = 0; i < 3600; i++) { const v = 120 + Math.floor(r() * 110); g.fillStyle = `rgba(${v},${v},${v + 3},0.25)`; g.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2); }
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(50,48,46,${0.15 + r() * 0.2})`; g.beginPath(); g.arc(r() * S, r() * S, 0.6 + r() * 1.1, 0, Math.PI * 2); g.fill(); }
  return c;
}

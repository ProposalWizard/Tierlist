/**
 * The neighbourhood's pictures, drawn in code (0 KB of files): one wall atlas (eight tiles: brick and render,
 * with windows, with a door, plain; two shopfronts), a light ground grain the colours multiply. Pale on purpose:
 * each building's own colour (vertex colour, ./areaTypes.ts style) multiplies them, so one picture serves
 * every brick, render and fascia colour.
 */

const cv = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  return [c, c.getContext("2d")!];
};
const rnd = (seed: number) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };

/** Atlas tiles (4 across, 2 down; 256 px each). One tile = one bay (3 m, a door bay 4.5 m) × one storey (2.7-3 m). */
export const TILE = { brickWin: 0, renderWin: 1, shop: 2, brick: 3, render: 4, brickDoor: 5, renderDoor: 6, shopB: 7 } as const;

export function wallAtlasCanvas(): HTMLCanvasElement {
  const [c, g] = cv(1024, 512);
  const r = rnd(41);
  const T = 256;
  const brick = (ox: number, oy: number) => {
    g.fillStyle = "#cfcac2"; g.fillRect(ox, oy, T, T);
    const rows = 22, h = T / rows, w = 26;
    for (let y = 0; y < rows; y++) {
      const off = y % 2 ? w / 2 : 0;
      for (let x = -1; x < T / w + 1; x++) {
        const k = 0.88 + r() * 0.18;
        const v = Math.round(250 * k);
        g.fillStyle = `rgb(${v},${Math.round(v * 0.985)},${Math.round(v * 0.97)})`;
        const bx = ox + x * w + off, by = oy + y * h;
        g.fillRect(Math.max(ox, bx + 1), by + 1, Math.min(w - 2, ox + T - bx - 1), h - 2);
      }
    }
  };
  const render = (ox: number, oy: number) => {
    g.fillStyle = "#f6f3ee"; g.fillRect(ox, oy, T, T);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,255,255" : "120,110,100"},${r() * 0.08})`; g.fillRect(ox + r() * T, oy + r() * T, 2, 2); }
  };
  const window = (ox: number, oy: number, x: number, y: number, w: number, h: number) => {
    g.fillStyle = "#fbfaf6"; g.fillRect(ox + x - 5, oy + y - 5, w + 10, h + 10);
    const gr = g.createLinearGradient(ox + x, oy + y, ox + x + w, oy + y + h);
    gr.addColorStop(0, "#3a4a58"); gr.addColorStop(0.55, "#6f8798"); gr.addColorStop(1, "#2c3a46");
    g.fillStyle = gr; g.fillRect(ox + x, oy + y, w, h);
    g.fillStyle = "#fbfaf6"; g.fillRect(ox + x + w / 2 - 2, oy + y, 4, h); g.fillRect(ox + x, oy + y + h * 0.36, w, 4);
    g.fillStyle = "#e6e0d4"; g.fillRect(ox + x - 9, oy + y + h + 5, w + 18, 7);
  };
  const door = (ox: number, oy: number, x: number) => {
    g.fillStyle = "#fbfaf6"; g.fillRect(ox + x - 6, oy + 70, 70, 190);
    g.fillStyle = "#3b4f6b"; g.fillRect(ox + x, oy + 78, 58, 178);
    g.fillStyle = "#8aa0b4"; g.fillRect(ox + x + 10, oy + 88, 38, 30);
    g.fillStyle = "#d9c27a"; g.fillRect(ox + x + 46, oy + 170, 6, 6);
  };
  // row 0
  brick(0, 0); window(0, 0, 78, 62, 100, 118);
  render(T, 0); window(T, 0, 78, 62, 100, 118);
  // shop: a fascia band, big glass, a stall riser
  {
    const ox = 2 * T;
    render(ox, 0);
    g.fillStyle = "#e8e2d6"; g.fillRect(ox, 18, T, 46);
    g.fillStyle = "#c9c1b2"; g.fillRect(ox, 62, T, 4);
    const gr = g.createLinearGradient(ox, 70, ox, 230); gr.addColorStop(0, "#4d6170"); gr.addColorStop(0.5, "#7d93a3"); gr.addColorStop(1, "#34434f");
    g.fillStyle = gr; g.fillRect(ox + 10, 74, T - 20, 156);
    g.fillStyle = "#f1ede4"; for (const x of [ox + 10, ox + 96, ox + 172, ox + T - 14]) g.fillRect(x, 74, 4, 156);
    g.fillStyle = "#b9b1a2"; g.fillRect(ox, 230, T, 26);
    // goods in the window: a few soft blocks of colour
    for (let i = 0; i < 9; i++) { g.fillStyle = `hsla(${r() * 360},40%,${55 + r() * 20}%,0.55)`; g.fillRect(ox + 20 + r() * 200, 160 + r() * 50, 12 + r() * 20, 10 + r() * 20); }
  }
  brick(3 * T, 0);
  // row 1
  render(0, T);
  brick(T, T); window(T, T, 140, 62, 90, 118); door(T, T, 30);
  render(2 * T, T); window(2 * T, T, 140, 62, 90, 118); door(2 * T, T, 30);
  {
    // shop B: a darker fascia, a door to one side
    const ox = 3 * T, oy = T;
    brick(ox, oy);
    g.fillStyle = "#d4cdc0"; g.fillRect(ox, oy + 14, T, 50);
    const gr = g.createLinearGradient(ox, oy + 72, ox, oy + 236); gr.addColorStop(0, "#3d4f5c"); gr.addColorStop(1, "#6d8493");
    g.fillStyle = gr; g.fillRect(ox + 12, oy + 74, 160, 150);
    g.fillStyle = "#2c3a46"; g.fillRect(ox + 186, oy + 74, 56, 182);
    g.fillStyle = "#f1ede4"; g.fillRect(ox + 90, oy + 74, 4, 150); g.fillRect(ox + 172, oy + 70, 14, 186);
  }
  return c;
}

/** A pale ground grain (tarmac, paving, grass and soil all multiply it). */
export function groundGrainCanvas(): HTMLCanvasElement {
  const [c, g] = cv(256, 256);
  const r = rnd(53);
  g.fillStyle = "#f2f2f2"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 7000; i++) { const v = 200 + r() * 55; g.fillStyle = `rgba(${v | 0},${v | 0},${v | 0},0.55)`; g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2); }
  return c;
}

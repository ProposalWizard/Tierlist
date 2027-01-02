/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * What the Big match look paints for itself (bigMatch.ts), no downloads: the boards round the pitch, and the streets and
 * trees that stand behind a small ground. Every name on a board is invented.
 */
import type { TimeOfDay } from "./assets";

const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const mix = (a: string, b: string, u: number) => { const p = (h: string, i: number) => parseInt(h.slice(i, i + 2), 16); return "#" + [1, 3, 5].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * u).toString(16).padStart(2, "0")).join(""); };
const dice = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;

/** Five boards, 13 m by 1 m. Big and mid: calm navy screens, small white names. Small: painted boards of local firms. */
export function boardsCanvas(small: boolean): HTMLCanvasElement {
  const c = canvas(2048, 160), g = c.getContext("2d")!;
  const names: [string, string, string][] = small
    ? [["MILL LANE GARAGE", "#1d3a66", "#f3f1e6"], ["KNOWITBALL", "#efeadb", "#1b2c4c"], ["HARGREAVES BUTCHERS", "#7a2a2c", "#f3f1e6"], ["TOWN TAXIS", "#d9a92e", "#22283a"], ["B & P ROOFING", "#23553c", "#f3f1e6"]]
    : [["KNOWITBALL", "#1d3a7d", "#ffffff"], ["KINETIC BOOTS", "#24499a", "#ffffff"], ["VOLTA ENERGY", "#1d3a7d", "#ffffff"], ["NORTHSTAR BANK", "#24499a", "#ffffff"], ["BRIGHTWAVE", "#1a3470", "#ffffff"]];
  const w = c.width / names.length;
  g.textAlign = "center"; g.textBaseline = "middle";
  names.forEach(([t, back, ink], i) => {
    g.fillStyle = back; g.fillRect(i * w, 0, w + 1, c.height);
    if (!small) { g.fillStyle = mix(back, "#5f8fe0", 0.55); g.fillRect(i * w, c.height - 10, w + 1, 10); }
    else { g.strokeStyle = mix(back, ink, 0.55); g.lineWidth = 5; g.strokeRect(i * w + 8, 8, w - 16, c.height - 16); }
    let px = small ? 62 : 58; g.fillStyle = ink;
    do { g.font = `800 ${px}px Arial, Helvetica, sans-serif`; px -= 2; } while (g.measureText(t).width > w * 0.84 && px > 20);
    g.fillText(t, (i + 0.5) * w, c.height / 2 + (small ? 4 : 0));
  });
  return c;
}

const BRICK = ["#96604c", "#87543f", "#a06f59", "#c2b59a", "#8e5c48"], LEAF = ["#3f6a30", "#4b7634", "#386029", "#5c7f3a", "#446f35"];
/** A street of houses with trees in front, 72 m long and 12 m high, for its hour (windows are lit at night). */
export function paintStreet(g: CanvasRenderingContext2D, tod: TimeOfDay): void {
  const W = g.canvas.width, H = g.canvas.height, m = H / 12, r = dice(4271), Y = (y: number) => H - y * m;
  g.clearRect(0, 0, W, H);
  const lit = tod === "day" ? 0 : tod === "golden" ? 0.3 : 0.6, n = 12, w = W / n;
  for (let i = 0; i < n; i++) {
    const x = i * w, b = BRICK[Math.floor(r() * BRICK.length)], slate = mix("#4f5865", "#737d8a", r());
    g.fillStyle = slate; g.fillRect(x, Y(7.9), w + 1, 2.7 * m); for (let q = 0; q < 9; q++) { g.fillStyle = mix(slate, q % 2 ? "#1c222c" : "#ffffff", 0.05 + r() * 0.1); g.fillRect(x, Y(7.9 - q * 0.3), w + 1, 0.3 * m); }
    g.fillStyle = b; g.fillRect(x, Y(5.3), w + 1, 5.3 * m); g.fillStyle = "rgba(12,14,24,0.3)"; g.fillRect(x, Y(5.3), w + 1, 0.22 * m);
    const win = (wx: number, wy: number, ww: number, wh: number) => {
      g.fillStyle = "#e8e6de"; g.fillRect(x + (wx - 0.1) * m, Y(wy + wh + 0.1), (ww + 0.2) * m, (wh + 0.25) * m);
      g.fillStyle = r() < lit ? "#ffd283" : "#3a4a5e"; g.fillRect(x + wx * m, Y(wy + wh), ww * m, wh * m);
    };
    win(0.8, 3.1, 1.2, 1.4); win(3.6, 3.1, 1.2, 1.4); win(0.7, 0.8, 1.6, 1.4);
    g.fillStyle = ["#27425c", "#6a2623", "#2c4a35", "#d8d2c2"][Math.floor(r() * 4)]; g.fillRect(x + 3.9 * m, Y(2.2), 1.0 * m, 2.2 * m);
  }
  // chimneys after every roof, so none is cut by the next one
  for (let i = 0; i < n; i += 2) { const x = (i + 1) * w; if (x > W - 2 * m) continue; g.fillStyle = "#75503f"; g.fillRect(x - 0.55 * m, Y(9.1), 1.1 * m, 1.9 * m); g.fillStyle = "#a37260"; for (const d of [-0.36, 0.12]) g.fillRect(x + d * m, Y(9.6), 0.24 * m, 0.55 * m); }
  for (let k = 0; k < 9; k++) {
    const x = (k + 0.25 + r() * 0.5) * (W / 9), top = 7.5 + r() * 4, wide = 2.2 + r() * 1.4, leaf = LEAF[Math.floor(r() * LEAF.length)];
    g.fillStyle = "#4b3a2b"; g.fillRect(x - 0.18 * m, Y(3.5), 0.36 * m, 3.5 * m);
    // three layers of leaves: the shade under, the body, the lit crown towards the left
    for (const [c, dx, dy, s] of [[mix(leaf, "#132410", 0.5), 0.35, -0.35, 1], [leaf, 0, 0, 0.94], [mix(leaf, "#b9cf70", 0.22), -0.5, 0.6, 0.62]] as const) {
      g.fillStyle = c; g.beginPath();
      for (let q = 0; q < 15; q++) { const a = r() * 6.283, d = Math.sqrt(r()), cx = x + (dx + Math.cos(a) * d * wide * 0.8 * s) * m, cy = Y(top * 0.62 + dy + Math.sin(a) * d * top * 0.27 * s), q2 = (0.6 + r() * 0.55) * s * m; g.moveTo(cx + q2, cy); g.arc(cx, cy, q2, 0, 6.283); }
      g.fill();
    }
    // the leaves themselves: small dabs, lit above and shaded below
    for (let q = 0; q < 900; q++) { const a = r() * 6.283, d = Math.sqrt(r()), up = Math.sin(a) * d, s = (0.05 + r() * 0.08) * m; g.fillStyle = mix(leaf, up > 0.1 - r() * 0.5 ? "#c4d67c" : "#12240f", 0.08 + r() * 0.2); g.beginPath(); g.ellipse(x + Math.cos(a) * d * wide * 1.15 * m, Y(top * 0.62 + up * top * 0.36), s * 1.3, s, a, 0, 6.283); g.fill(); }
  }
  for (let x = 0; x < W; x += 18) { g.fillStyle = mix("#34532a", "#4d7338", r()); g.fillRect(x, Y(1.1 + r() * 0.35), 19, 1.6 * m); }
}
const STREET_LIGHT: Record<TimeOfDay, [number, number, number]> = { day: [0.62, 0.62, 0.62], golden: [0.62, 0.5, 0.38], night: [0.13, 0.17, 0.3] };

export interface Street { mesh: any; light(tod: TimeOfDay): void; dispose(): void }
/** The streets round a small ground: one picture, one draw, 24 triangles at most. */
/** (`of`: the same streets further out, in the first ones' paint.) */
export function street(T: any, halfW: number, len: number, of?: Street | null): Street {
  const p: number[] = [], uv: number[] = [], idx: number[] = [], H = 12;
  const card = (ax: number, az: number, bx: number, bz: number, u0: number) => {
    const i = p.length / 3, u1 = u0 + Math.hypot(bx - ax, bz - az) / 72;
    p.push(ax, 0, az, bx, 0, bz, bx, H, bz, ax, H, az); uv.push(u0, 0, u1, 0, u1, 1, u0, 1); idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  const x = halfW + 17.5, z = 17.5;
  card(-x, -z, x, -z, 0); card(x, -z, x, len + z, 0.4); card(x, len + z, -x, len + z, 0.2); card(-x, len + z, -x, -z, 0.7);
  const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(p, 3)); geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  if (of) { const mesh = new T.Mesh(geo, of.mesh.material); mesh.name = "h-street"; mesh.userData.dynamic = true; return { mesh, light: () => {}, dispose() { geo.dispose(); } }; }
  const c = canvas(2048, 340), g = c.getContext("2d")!, tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; tex.wrapS = T.RepeatWrapping;
  const mat = new T.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: T.DoubleSide }); mat.forceSinglePass = true; mat.userData.overhead = true;
  const mesh = new T.Mesh(geo, mat); mesh.name = "h-street"; mesh.userData.dynamic = true;
  let at: TimeOfDay | null = null;
  const light = (tod: TimeOfDay) => { if (at === tod) return; at = tod; paintStreet(g, tod); tex.needsUpdate = true; mat.color.setRGB(...STREET_LIGHT[tod]); };
  light("day");
  return { mesh, light, dispose() { geo.dispose(); mat.dispose(); tex.dispose(); } };
}

/** The paints: the lit squares, string net, the boards round the pitch. Each is painted once when the table is laid and never again; view.ts holds the scene. */
import * as THREE from "three";

/** White on nothing; the colour is given when it is laid on the board. */
function paint(px: number, draw: (c: CanvasRenderingContext2D, n: number) => void): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = c.height = px; const g = c.getContext("2d")!; g.lineCap = g.lineJoin = "round"; g.strokeStyle = g.fillStyle = "#fff"; draw(g, px);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/** Every mark that can lie on a square. */
export function marks(): Record<string, THREE.Texture> {
  const ball = (c: CanvasRenderingContext2D, x: number, y: number, r: number) => { c.fillStyle = "#fff"; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillStyle = "#06222e"; const five = (a: number, b: number, q: number, t: number) => { c.beginPath(); for (let i = 0; i < 5; i++) c.lineTo(a + Math.cos(t + i * 1.2566) * q, b + Math.sin(t + i * 1.2566) * q); c.fill(); }; five(x, y, r * 0.38, -1.571); c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); for (let i = 0; i < 5; i++) { const t = -1.571 + i * 1.2566; five(x + Math.cos(t) * r * 1.0, y + Math.sin(t) * r * 1.0, r * 0.34, t); } c.restore(); };
  return {
    fill: paint(128, (c, n) => { const g = c.createRadialGradient(n / 2, n / 2, n * 0.1, n / 2, n / 2, n * 0.72); g.addColorStop(0, "rgba(255,255,255,.55)"); g.addColorStop(1, "rgba(255,255,255,1)"); c.fillStyle = g; c.fillRect(3, 3, n - 6, n - 6); }),
    run: paint(128, (c, n) => { c.shadowColor = "rgba(0,20,10,.8)"; c.shadowBlur = n * 0.07; c.beginPath(); c.arc(n / 2, n / 2, n * 0.17, 0, 7); c.fill(); }),
    pass: paint(256, (c, n) => { c.lineWidth = n * 0.06; c.strokeRect(n * 0.05, n * 0.05, n * 0.9, n * 0.9); c.shadowColor = "rgba(0,20,10,.7)"; c.shadowBlur = n * 0.04; for (const [x, y] of [[0.17, 0.83], [0.83, 0.83]]) ball(c, n * x, n * y, n * 0.115); }),
    take: paint(256, (c, n) => { const a = 0.36; for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const d = (v: number, k: number) => n * (v ? 1 - 0.02 - k : 0.02 + k); c.beginPath(); c.moveTo(d(x, 0), d(y, 0)); c.lineTo(d(x, a), d(y, 0)); c.lineTo(d(x, 0), d(y, a)); c.fill(); } }),
    goal: paint(256, (c, n) => { c.lineWidth = n * 0.1; for (const k of [0.3, 0.58, 0.86]) { c.globalAlpha = 1.15 - k; c.beginPath(); c.moveTo(n * 0.18, n * k); c.lineTo(n * 0.5, n * (k - 0.2)); c.lineTo(n * 0.82, n * k); c.stroke(); } }),
    edge: paint(256, (c, n) => { c.lineWidth = n * 0.055; c.strokeRect(n * 0.045, n * 0.045, n * 0.91, n * 0.91); }),
    ring: paint(256, (c, n) => { c.lineWidth = n * 0.05; c.beginPath(); c.arc(n / 2, n / 2, n * 0.45, 0, 7); c.stroke(); }),
    glow: paint(128, (c, n) => { const g = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,255,255,.5)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, n, n); }),
    dash: paint(64, (c, n) => { c.lineWidth = n * 0.34; c.beginPath(); c.moveTo(n * 0.2, n / 2); c.lineTo(n * 0.8, n / 2); c.stroke(); }),
    head: paint(128, (c, n) => { c.beginPath(); c.moveTo(n * 0.12, n * 0.08); c.lineTo(n * 0.92, n / 2); c.lineTo(n * 0.12, n * 0.92); c.fill(); }),
  };
}
/** The board that runs round the pitch: one word, over and over. */
export function hoarding(word: string, ink: string, ground: string): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 80; const g = c.getContext("2d")!; g.fillStyle = ground; g.fillRect(0, 0, 1024, 80); g.fillStyle = ink; g.font = "800 58px FcRokkitt, Rockwell, Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; for (const x of [256, 768]) { g.fillText(word, x, 44, 440); } for (const x of [0, 512, 1024]) { g.save(); g.translate(x, 40); g.rotate(0.785); g.fillRect(-11, -11, 22, 22); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
/** A to G and 1 to 9, cut into the edge of the slab, read from your side. */
export function letters(turned: boolean): THREE.CanvasTexture {
  const K = 90, c = document.createElement("canvas"); c.width = Math.round(7.64 * K); c.height = Math.round(11.4 * K); const g = c.getContext("2d")!; g.fillStyle = "#dcb366"; g.font = `700 ${Math.round(K * 0.2)}px FcRokkitt, Rockwell, Georgia, serif`; g.textAlign = "center"; g.textBaseline = "middle";
  for (let i = 0; i < 7; i++) g.fillText("ABCDEFG"[turned ? 6 - i : i], (0.32 + i + 0.5) * K, (1.2 + 9 + 0.2) * K); for (let j = 0; j < 9; j++) g.fillText(String(turned ? j + 1 : 9 - j), 0.115 * K, (1.2 + j + 0.52) * K); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/** One square of string. */
export function netting(): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d")!; g.strokeStyle = "#fff"; g.lineWidth = 7; g.strokeRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
/** A picture the menus can show, from what the scene drew (upside down). */
export function still(buf: Uint8Array, w: number, h: number): string {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const im = new ImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w * 4; x++) { const v = buf[(h - 1 - y) * w * 4 + x]; im.data[y * w * 4 + x] = v; } cv.getContext("2d")!.putImageData(im, 0, 0); return cv.toDataURL("image/webp", 0.9);
}

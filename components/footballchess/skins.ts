/** The paints: chalk, leaf shade, string net, fallen leaves. Each is painted once when the table is laid and never again; view.ts holds the scene. */
import * as THREE from "three";

/** Chalk: drawn with a broken edge and holes in it. */
function chalk(px: number, draw: (c: CanvasRenderingContext2D, n: number) => void): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = c.height = px; const g = c.getContext("2d")!; g.lineCap = g.lineJoin = "round"; g.strokeStyle = g.fillStyle = "#fff"; draw(g, px); const d = g.getImageData(0, 0, px, px); let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const n = 64, no = Array.from({ length: n * n }, r); for (let y = 0; y < px; y++) for (let x = 0; x < px; x++) { const i = (y * px + x) * 4 + 3; if (!d.data[i]) continue; const a = no[(((y * 90) / px) | 0) % n * n + (((x * 90) / px) | 0) % n], b = r(); d.data[i] *= a * 0.5 + b * 0.5 < 0.2 ? 0.25 : 0.8 + 0.2 * b; }
  g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** Sun through a plane tree: bright gaps, soft leaf shadow. */
export function dapple(): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d")!; let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); g.fillStyle = "#fff"; g.fillRect(0, 0, 512, 512); g.filter = "blur(5px)";
  for (let i = 0; i < 150; i++) { const x = r() * 512, y = r() * 512, edge = Math.hypot(x - 330, y - 300) / 300; if (r() > edge * 1.1) continue; g.save(); g.translate(x, y); g.rotate(r() * 6.3); g.fillStyle = `rgba(58,84,62,${0.32 + r() * 0.3})`; g.beginPath(); for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.283; g.ellipse(Math.cos(a) * 13, Math.sin(a) * 13, 15, 6, a, 0, 7); } g.fill(); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** Every chalk mark. */
export function marks(): Record<string, THREE.Texture> {
  return {
    run: chalk(128, (c, n) => { c.beginPath(); c.arc(n / 2, n / 2, n * 0.17, 0, 7); c.fill(); }),
    ring: chalk(256, (c, n) => { c.lineWidth = n * 0.045; c.beginPath(); c.arc(n / 2, n / 2, n * 0.435, 0.25, 6.4); c.stroke(); }),
    take: chalk(256, (c, n) => { c.lineWidth = n * 0.075; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(n / 2, n / 2, n * 0.42, i * 1.571 + 0.28, i * 1.571 + 1.29); c.stroke(); } }),
    goal: chalk(256, (c, n) => { c.lineWidth = n * 0.05; for (let i = -4; i < 9; i++) { c.beginPath(); c.moveTo((i * n) / 5, n * 0.95); c.lineTo((i * n) / 5 + n * 0.5, n * 0.05); c.stroke(); } }),
    square: chalk(256, (c, n) => { c.lineWidth = n * 0.035; c.strokeRect(n * 0.07, n * 0.07, n * 0.86, n * 0.86); }), dash: chalk(64, (c, n) => { c.lineWidth = n * 0.34; c.beginPath(); c.moveTo(n * 0.2, n / 2); c.lineTo(n * 0.8, n / 2); c.stroke(); }),
    head: chalk(128, (c, n) => { c.lineWidth = n * 0.14; c.beginPath(); c.moveTo(n * 0.25, n * 0.2); c.lineTo(n * 0.75, n / 2); c.lineTo(n * 0.25, n * 0.8); c.stroke(); }),
  };
}
/** One square of string. */
export function netting(): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d")!; g.strokeStyle = "#fff"; g.lineWidth = 7; g.strokeRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
/** One plane leaf, seen from above. */
export function leaf(): THREE.CanvasTexture {
    const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!; g.translate(128, 236); const lobe = [[0, -220, 34], [-0.75, -165, 32], [0.75, -165, 32], [-1.45, -108, 26], [1.45, -108, 26]]; const gr = g.createRadialGradient(0, -60, 10, 0, -90, 190); gr.addColorStop(0, "#d9a441"); gr.addColorStop(0.6, "#c07a2c"); gr.addColorStop(1, "#8a4a1e"); g.fillStyle = gr;
    for (const [a, l, w] of lobe) { g.save(); g.rotate(a); g.beginPath(); g.moveTo(-10, 0); for (const [x, y] of [[-w * 1.1, 0.3], [-w * 0.75, 0.45], [-w * 1.15, 0.62], [-w * 0.55, 0.75], [0, 1], [w * 0.55, 0.75], [w * 1.15, 0.62], [w * 0.75, 0.45], [w * 1.1, 0.3]]) g.lineTo(x, l * y); g.lineTo(10, 0); g.fill(); g.restore(); } g.beginPath(); g.arc(0, -46, 44, 0, 7); g.fill();
    g.strokeStyle = "#ecc781"; g.lineCap = "round"; for (const [a, l] of lobe) { g.save(); g.rotate(a); g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, l * 0.88); g.stroke(); g.lineWidth = 2; for (const k of [0.4, 0.58]) { g.beginPath(); g.moveTo(0, l * k); g.lineTo(18, l * (k + 0.13)); g.moveTo(0, l * k); g.lineTo(-18, l * (k + 0.13)); g.stroke(); } g.restore(); } g.strokeStyle = "#9c6a2c"; g.lineWidth = 6; g.beginPath(); g.moveTo(0, -30); g.lineTo(0, 18); g.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
/** A picture the menus can show, from what the scene drew (upside down). */
export function still(buf: Uint8Array, w: number, h: number): string {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const im = new ImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w * 4; x++) { const v = buf[(h - 1 - y) * w * 4 + x]; im.data[y * w * 4 + x] = v; } cv.getContext("2d")!.putImageData(im, 0, 0); return cv.toDataURL("image/webp", 0.9);
}

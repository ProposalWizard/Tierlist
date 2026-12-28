/**
 * YOUR SHIRT ON THE PEG (My careers, the dressing room look): the plain white shirt in the photograph becomes your
 * club's home shirt with your name and number on the back. The main menu's own painter (lib/star/menu/career/paint.ts)
 * does the colour the same way: worked in real light, so the folds and the shadow in the photograph stay.
 *
 * Three rooms that go up with your career (a non-league peg, tiles in the Football League, walnut at the top) and one
 * bare hanger for an empty place: public/star/careers/ (made with Higgsfield, 28 Dec 2026; no real club, brand or badge).
 */
import { lum, type KitDesign, type Stage } from "../menu/career/look";
import { LIN, canvas, ctxOf, dye, fit, line, load, out } from "../menu/career/paint";

export type Room = "non" | "lea" | "top";
export const roomOf = (s: Stage): Room => (s === "lea" ? "lea" : s === "top" || s === "leg" ? "top" : "non");
export const roomPicture = (r: Room | "new") => `/star/careers/locker-${r}.webp`;

/** Where the shirt is in each picture (0 to 1): its collar, the sides of its body, and the shelf's top edge. */
export const ROOM: Record<Room, { top: number; left: number; right: number; shelf: number; gain: number }> = {
  non: { top: 0.345, left: 0.335, right: 0.667, shelf: 0.146, gain: 1.12 },
  lea: { top: 0.365, left: 0.332, right: 0.672, shelf: 0.203, gain: 1.08 },
  top: { top: 0.325, left: 0.326, right: 0.676, shelf: 0.168, gain: 1.16 },
};
export const EMPTY_SHELF = 0.146;

export async function paintPeg(q: { room: Room; kit: KitDesign | null; name: string; number: number | null; block: string }): Promise<HTMLCanvasElement> {
  const [pic, mask] = await Promise.all([load(roomPicture(q.room)), load(`/star/careers/locker-${q.room}-m.webp`)]);
  const W = pic.naturalWidth, H = pic.naturalHeight, r = ROOM[q.room];
  const all = canvas(W, H), g = ctxOf(all);
  g.drawImage(pic, 0, 0);
  const x0 = Math.round(0.19 * W), y0 = Math.round((r.top - 0.03) * H), w = Math.round(0.62 * W), h = Math.round(0.44 * H);
  const cut = (im: CanvasImageSource) => { const c = canvas(w, h), s = ctxOf(c); s.drawImage(im, 0, 0, W, H, -x0, -y0, W, H); return s.getImageData(0, 0, w, h).data; };
  const m = cut(mask), img = g.getImageData(x0, y0, w, h), px = img.data;

  const art = canvas(w, h), s = ctxOf(art);
  s.translate(-x0, -y0);
  const k = q.kit, a = k ? dye(k.a) : "#eceff3", b = k ? dye(k.b) : a, L = r.left * W, R = r.right * W, B = R - L, cx = (L + R) / 2, top = r.top * H;
  s.fillStyle = a; s.fillRect(0, 0, W, H); s.fillStyle = b;
  if (k) {
    if (k.pattern === "stripes") for (let i = -7; i <= 7; i += 2) s.fillRect(cx + (i - 0.5) * (B / 7), 0, B / 7, H);
    if (k.pattern === "hoops") for (let i = 0; i < 7; i++) s.fillRect(0, top + (0.05 + i * 0.105) * H, W, 0.052 * H);
    if (k.pattern === "halves") s.fillRect(cx, 0, W, H);
    if (k.pattern === "quarters") { s.fillRect(cx, 0, W, top + 0.17 * H); s.fillRect(0, top + 0.17 * H, cx, H); }
    if (k.pattern === "band") s.fillRect(0, top + 0.1 * H, W, 0.08 * H);
    if (k.pattern === "centre") s.fillRect(cx - B * 0.16, 0, B * 0.32, H);
    if (k.pattern === "sleeves") for (const e of [-1, 1]) {
      const at = (u: number) => cx + e * u * B;   // the seam: over the shoulder, down to the armpit
      s.beginPath(); s.moveTo(at(0.44), top - 0.03 * H); s.lineTo(at(0.47), top + 0.035 * H); s.lineTo(at(0.492), top + 0.17 * H); s.lineTo(at(1.4), top + 0.3 * H); s.lineTo(at(1.4), top - 0.05 * H); s.closePath(); s.fill();
    }
  }
  if (k?.panel) { s.fillStyle = dye(k.panel); s.beginPath(); s.roundRect(cx - B * 0.41, top + 0.036 * H, B * 0.82, 0.205 * H, 8); s.fill(); }
  s.fillStyle = k ? dye(k.ink) : "#1d2433"; s.lineWidth = 1;
  const nm = q.name.toUpperCase();
  if (nm) line(s, nm, q.block, Math.min(50, fit(s, nm, q.block, B * 0.76, 42, 0.05)), cx, top + 0.067 * H, 0.05, 5);
  if (q.number !== null) { const n = String(q.number); line(s, n, q.block, Math.min(270, fit(s, n, q.block, B * 0.7, 0.122 * H)), cx, top + 0.162 * H, 0.015); }

  const A = s.getImageData(0, 0, w, h).data, gain = r.gain / 0.86, dark = k ? lum(k.a) < 0.05 : false;
  for (let i = 0; i < px.length; i += 4) {
    const c = m[i] / 255; if (c < 0.004) continue;
    for (let o = 0; o < 3; o++) {
      const v = LIN[px[i + o]], n = v * (LIN[A[i + o]] * gain + (dark ? 0.022 : 0.012));
      px[i + o] = out(v + (n - v) * c);
    }
  }
  g.putImageData(img, x0, y0);
  return all;
}

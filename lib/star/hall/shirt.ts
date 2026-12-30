/**
 * A FRAMED SHIRT IN ANY CLUB'S COLOURS: one white shirt with real folds and the frame's own lamp on it (rendered once,
 * tools/hall/wall.py: public/star/hall/shirt.webp, and shirt-m.webp: red the sleeves, green the collar and cuffs), dyed on a
 * canvas with your name and number on the back. Colours are worked in real light, so the folds stay (menu/career/paint.ts).
 * Made once a shirt and kept for the visit.
 */
import { canvas, ctxOf, dye, fit, hexLin, line, LIN, load, out } from "../menu/career/paint";
import type { KitDesign } from "../menu/career/look";

export interface ShirtOf { kit: KitDesign; name: string; number: number | null; font: string; high?: number }
/** The shirt inside the picture: its middle, its width and height, as parts of the picture. */
const BODY = { w: 0.98, h: 0.9803, top: 0.0099 };

let files: Promise<[HTMLImageElement, HTMLImageElement]> | null = null;
const made = new Map<string, Promise<string>>();
const keyOf = (s: ShirtOf) => JSON.stringify([s.kit, s.name, s.number, s.high]);

export function shirtPicture(s: ShirtOf): Promise<string> {
  const k = keyOf(s);
  let p = made.get(k);
  if (!p) { p = paint(s); p.catch(() => made.delete(k)); made.set(k, p); }
  return p;
}

async function paint({ kit, name, number, font, high = 660 }: ShirtOf): Promise<string> {
  files ??= Promise.all([load("/star/hall/shirt.webp"), load("/star/hall/shirt-m.webp")]);
  files.catch(() => { files = null; });
  const [light, mask] = await files;
  try { await document.fonts?.load(`100px ${font}`); } catch { /* the block capitals it has */ }
  const H = Math.min(high, light.naturalHeight), W = Math.round((H * light.naturalWidth) / light.naturalHeight);
  const c = canvas(W, H), g = ctxOf(c); g.imageSmoothingQuality = "high"; g.drawImage(light, 0, 0, W, H);
  const m = canvas(W, H), mg = ctxOf(m); mg.drawImage(mask, 0, 0, W, H);
  const X = (u: number) => (0.5 + (u - 0.5) * BODY.w) * W, Y = (v: number) => (BODY.top + v * BODY.h) * H;
  const [a, b, ink] = [dye(kit.a), dye(kit.b), dye(kit.ink)];

  // the cloth's pattern
  const cloth = canvas(W, H), s = ctxOf(cloth); s.fillStyle = a; s.fillRect(0, 0, W, H); s.fillStyle = b;
  const bar = (u0: number, v0: number, u1: number, v1: number) => s.fillRect(X(u0), Y(v0), X(u1) - X(u0), Y(v1) - Y(v0));
  if (kit.pattern === "stripes") for (let i = 1; i < 11; i += 2) bar(i / 11, -0.1, (i + 1) / 11, 1.1);
  if (kit.pattern === "hoops") for (let i = 1; i < 11; i += 2) bar(-0.1, i / 11, 1.1, (i + 1) / 11);
  if (kit.pattern === "halves") bar(0.5, -0.1, 1.1, 1.1);
  if (kit.pattern === "quarters") { bar(0.5, -0.1, 1.1, 0.5); bar(-0.1, 0.5, 0.5, 1.1); }
  if (kit.pattern === "band") bar(-0.1, 0.33, 1.1, 0.56);
  if (kit.pattern === "centre") bar(0.42, -0.1, 0.58, 1.1);
  // the name and the number, on a plain panel where the pattern would eat them
  const print = canvas(W, H), t = ctxOf(print), label = name.toUpperCase().slice(0, 16);
  if (kit.panel) { t.fillStyle = dye(kit.panel); const y0 = Y(0.135), y1 = Y(number === null ? 0.29 : 0.74); t.beginPath(); t.roundRect(X(0.285), y0, X(0.715) - X(0.285), y1 - y0, W * 0.02); t.fill(); }
  t.fillStyle = ink;
  const nameSize = Math.min(W * 0.105, fit(t, label, font, W * 0.40, H * 0.09, 0.05));
  if (label) line(t, label, font, nameSize, X(0.5), Y(0.215), 0.05, W * 0.008);
  if (number !== null) line(t, String(number), font, fit(t, String(number), font, W * 0.40, H * 0.36), X(0.5), Y(0.495));

  const L = g.getImageData(0, 0, W, H), px = L.data, M = mg.getImageData(0, 0, W, H).data, C = s.getImageData(0, 0, W, H).data, P = t.getImageData(0, 0, W, H).data;
  const sleeve = hexLin(kit.pattern === "sleeves" ? b : a), trim = hexLin(b);
  for (let i = 0; i < px.length; i += 4) {
    if (!px[i + 3]) continue;
    const p = P[i + 3] / 255, tr = Math.min(1, M[i + 1] / 235), sl = kit.pattern === "sleeves" ? Math.min(1, M[i] / 235) : 0;
    for (let k = 0; k < 3; k++) {
      let v = LIN[C[i + k]]; v += (sleeve[k] - v) * sl; v += (trim[k] - v) * tr; v += (LIN[P[i + k]] - v) * p;
      px[i + k] = out(LIN[px[i + k]] * 1.5 * v);
    }
  }
  g.putImageData(L, 0, 0);
  const blob = await new Promise<Blob | null>((done) => c.toBlob(done, "image/webp", 0.86));
  for (const x of [c, m, cloth, print]) x.width = x.height = 0;
  if (!blob) throw new Error("no shirt picture");
  return URL.createObjectURL(blob);
}

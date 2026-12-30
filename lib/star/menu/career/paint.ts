/**
 * THE PAINTED MAN FROM BEHIND: the white shirt in the photograph becomes your club's, with your name and number on it. The
 * main menu had him from 28 to 30 Dec 2026 and now has your own 3D player (you3d.ts); he is still the careers page's and
 * Settings' stand-in for a phone that cannot run 3D. Done once, on a canvas (about a tenth of a second); after that only
 * the finished picture moves. Colours are worked in real light (linear), so the folds, the rain and the low sun in the
 * photograph stay: what lands on white cloth is the light, and light times your colour is your shirt.
 */
import { frameOf, pictureOf, type HairShape, type KitDesign, type Stage } from "./look";

export interface PaintIn {
  stage: Stage; wide: boolean;
  /** Your club's kit; null: no club yet (the white shirt as it is, no scarf). */
  kit: KitDesign | null;
  name: string; number: number; club: string;
  skin: string; hair: HairShape; hairHex: string;
  /** The font family of the block capitals. */
  block: string;
}
export interface Painted {
  back: HTMLCanvasElement;
  /** You, cut out to move a little on its own; where it sits in the picture (0 to 1). */
  front: HTMLCanvasElement | null; box: [number, number, number, number] | null;
}

export const LIN = new Float32Array(256);
for (let i = 0; i < 256; i++) { const x = i / 255; LIN[i] = x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }
const SRGB = new Uint8ClampedArray(4097);
for (let i = 0; i <= 4096; i++) { const x = i / 4096; SRGB[i] = Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055)); }
/** Back to a screen colour, the brightest light eased off instead of clipped. */
export const out = (v: number) => SRGB[v <= 0 ? 0 : v < 0.8 ? (v * 4096) | 0 : Math.min(4096, ((0.8 + 0.2 * (1 - Math.exp(-(v - 0.8) / 0.2))) * 4096) | 0)];
export const hexLin = (h: string) => [1, 3, 5].map((i) => LIN[parseInt(h.slice(i, i + 2), 16)]);
/** Real dye is never a pure screen colour: a kit colour as cloth. */
export const dye = (h: string) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), m = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]; return "#" + c.map((v) => Math.round(Math.min(238, v + (m - v) * 0.13 + 3)).toString(16).padStart(2, "0")).join(""); };

export const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
export const ctxOf = (c: HTMLCanvasElement) => c.getContext("2d", { willReadFrequently: true })!;
export const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.decoding = "async"; i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; });

/** How bright the photograph's white cloth is, step by step: darker scenes give coloured shirts a little more light. */
const GAIN: Record<Stage, number> = { new: 1.4, non: 1.5, lea: 1.15, top: 1.4, leg: 1.2 };

/** Text at a size that fits a box: returns the font size. */
export function fit(g: CanvasRenderingContext2D, text: string, family: string, w: number, h: number, space = 0): number {
  g.font = `100px ${family}`;
  const m = g.measureText(text);
  const tw = m.width + space * 100 * Math.max(0, text.length - 1), th = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  return 100 * Math.min(w / Math.max(1, tw), h / Math.max(1, th));
}
/** One line of text centred on x, its capitals' middle on y, letters spaced; `arch` px up in the middle. */
export function line(g: CanvasRenderingContext2D, text: string, family: string, size: number, x: number, y: number, space = 0, arch = 0, stretch = 1) {
  g.save();
  g.font = `${size}px ${family}`; g.textAlign = "left"; g.textBaseline = "alphabetic";
  const box = g.measureText(text), rise = (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2;
  const ws = Array.from(text).map((c) => g.measureText(c).width), total = ws.reduce((a, b) => a + b, 0) + space * size * (ws.length - 1);
  if (arch > 0) arch = Math.min(arch, total * 0.026);
  let at = -total / 2;
  Array.from(text).forEach((c, i) => {
    const mid = at + ws[i] / 2, t = total ? mid / (total / 2) : 0;
    g.save(); g.translate(x + mid, y - arch * (1 - t * t)); g.rotate((2 * arch * t) / Math.max(1, total / 2)); g.scale(1, stretch);
    g.fillText(c, -ws[i] / 2, rise); if (g.lineWidth > 1.01) g.strokeText(c, -ws[i] / 2, rise);
    g.restore(); at += ws[i] + space * size;
  });
  g.restore();
}

export async function paintMenu(q: PaintIn): Promise<Painted> {
  const p = q.kit ? { ...q, kit: { ...q.kit, a: dye(q.kit.a), b: dye(q.kit.b), shorts: dye(q.kit.shorts), ink: dye(q.kit.ink), panel: q.kit.panel && dye(q.kit.panel) } } : q;
  const f = frameOf(p.stage), dir = `/star/menu/you/${p.stage}`;
  const hairy = p.hair !== "short";
  const [pic, mask, hairPic, hairMask] = await Promise.all([
    load(pictureOf(p.stage, p.wide)),
    f.rect ? load(`${dir}-m.webp`) : null,
    hairy ? load(`${dir}-${p.hair}.webp`) : null,
    hairy ? load(`${dir}-${p.hair}-m.webp`) : null,
  ]);
  const W = pic.naturalWidth, H = pic.naturalHeight;
  const back = canvas(W, H), g = ctxOf(back);
  g.drawImage(pic, 0, 0);
  // the tall picture's own px (1080 x 1920) in this picture
  const [ax, bx, ay, by] = p.wide ? f.toWide : [1, 0, 1, 0];
  const X = (u: number) => (ax * u + bx) * W, Y = (v: number) => (ay * v + by) * H;
  const kx = (ax * W) / 1080, ky = (ay * H) / 1920;

  if (hairPic && f.hairRect) { const r = f.hairRect; g.drawImage(hairPic, X(r[0]), Y(r[1]), X(r[2]) - X(r[0]), Y(r[3]) - Y(r[1])); }

  const rect = f.rect!;
  const x0 = Math.max(0, Math.round(X(rect[0]))), y0 = Math.max(0, Math.round(Y(rect[1])));
  const x1 = Math.min(W, Math.round(X(rect[2]))), y1 = Math.min(H, Math.round(Y(rect[3])));
  const w = x1 - x0, h = y1 - y0;
  const img = g.getImageData(x0, y0, w, h), px = img.data;

  /** A region-sized sheet to draw on, in the tall picture's own px. */
  const sheet = () => { const c = canvas(w, h), s = ctxOf(c); s.setTransform(kx, 0, 0, ky, bx * W - x0, by * H - y0); return { c, s }; };
  const read = (c: HTMLCanvasElement) => ctxOf(c).getImageData(0, 0, w, h).data;
  /** One layer of the masks, laid over the region (row: which of the pictures stacked in the file). */
  const layer = (im: HTMLImageElement, row: number, rows: number, r: number[]) => {
    const c = canvas(w, h), s = ctxOf(c), ih = im.naturalHeight / rows;
    s.drawImage(im, 0, ih * row, im.naturalWidth, ih, X(r[0]) - x0, Y(r[1]) - y0, X(r[2]) - X(r[0]), Y(r[3]) - Y(r[1]));
    return s.getImageData(0, 0, w, h).data;
  };

  let front: HTMLCanvasElement | null = null;

  if (mask && f.rect) {
    const m1 = layer(mask, 0, 2, f.rect), m2 = layer(mask, 1, 2, f.rect);
    const hm = hairMask && f.hairRect ? layer(hairMask, 0, 1, f.hairRect) : null;
    const k = p.kit;
    const base = sheet(), print = sheet();
    const T = 1080, U = 1920;
    if (k) {
      const s = base.s; s.fillStyle = k.a; s.fillRect(0, 0, T, U); s.fillStyle = k.b;
      const L = 0.325 * T, R = 0.668 * T, top = 0.36 * U, hem = 0.745 * U;
      if (k.pattern === "hoops") for (let i = 0; i < 8; i++) s.fillRect(0, (0.405 + i * 0.088) * U, T, 0.044 * U);
      if (k.pattern === "halves") s.fillRect(0.497 * T, 0, T, U);
      if (k.pattern === "quarters") { s.fillRect(0.497 * T, 0, T, 0.55 * U); s.fillRect(0, 0.55 * U, 0.497 * T, U); }
      if (k.pattern === "band") s.fillRect(0, 0.45 * U, T, 0.075 * U);
      if (k.pattern === "centre") s.fillRect(0.44 * T, top, 0.115 * T, hem - top);
      if (k.pattern === "sleeves") {
        const poly = (pts: number[][]) => { s.beginPath(); pts.forEach(([x, y], i) => (i ? s.lineTo(x * T, y * U) : s.moveTo(x * T, y * U))); s.closePath(); s.fill(); };
        poly([[0, 0.3], [0.28, 0.402], [0.302, 0.432], [0.318, 0.47], [L / T, 0.55], [0, 0.6]]);
        if (p.stage === "leg") poly([[0.585, 0.352], [0.62, 0.362], [0.655, 0.388], [0.682, 0.43], [0.82, 0.45], [0.82, 0.28], [0.6, 0.3]]);
        else poly([[1, 0.3], [0.712, 0.402], [0.69, 0.432], [0.675, 0.47], [R / T, 0.55], [1, 0.6]]);
      }
    }
    // the back: name over number, printed on
    {
      const s = print.s, ink = k?.ink ?? "#1d2433", cx = (p.stage === "leg" ? 0.488 : 0.497) * T;
      s.lineWidth = 1;
      if (k?.panel) { s.fillStyle = k.panel; s.beginPath(); s.roundRect(cx - 0.142 * T, 0.402 * U, 0.284 * T, 0.226 * U, 10); s.fill(); }
      s.fillStyle = ink;
      const nm = p.name.toUpperCase(), size = Math.min(66, fit(s, nm, p.block, 0.255 * T, 56, 0.05));
      line(s, nm, p.block, size, cx, 0.4365 * U, 0.05, 7);
      const num = String(p.number), ns = Math.min(fit(s, num, p.block, 0.25 * T, 0.138 * U), 380);
      line(s, num, p.block, ns, cx, 0.538 * U, 0.015);
    }
    const B = k ? read(base.c) : null, P = read(print.c);
    // how light the folds are around a pixel: the print bends a little with the cloth
    const small = canvas(w / 12, h / 12), sg = ctxOf(small); sg.drawImage(back, x0, y0, w, h, 0, 0, small.width, small.height);
    const soft = canvas(w, h), so = ctxOf(soft); so.imageSmoothingEnabled = true; so.imageSmoothingQuality = "high"; so.drawImage(small, 0, 0, w, h);
    const sd = so.getImageData(0, 0, w, h).data;
    const fold = (x: number, y: number) => sd[(Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))) * 4 + 1];
    const gain = GAIN[p.stage], cb = k ? hexLin(k.b) : [1, 1, 1], cs = k ? hexLin(k.shorts) : null;
    const lift = (c: number[]) => 1 + (gain - 1) * (1 - 0.55 * Math.min(1, (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 0.8));
    // skin: the photograph's own tone moved to yours; hair: your colour in the light that falls on him
    const st = hexLin(p.skin), sb = hexLin("#cf9a6c"), skinK = st.map((v, i) => (v / sb[i]) ** 0.86);
    const hc = hexLin(p.hairHex).map((v) => v * (p.hair === "buzz" ? 0.6 : 1));
    // the light on his back: the shirt's average
    let lr = 0, lg = 0, lb = 0, n = 0, hl = 0, hn = 0;
    for (let i = 0; i < px.length; i += 4 * 97) {
      if (m1[i] > 240) { lr += LIN[px[i]]; lg += LIN[px[i + 1]]; lb += LIN[px[i + 2]]; n++; }
      if ((hm ? hm[i] : m2[i]) > 240) { hl += LIN[px[i]] * 0.3 + LIN[px[i + 1]] * 0.6 + LIN[px[i + 2]] * 0.1; hn++; }
    }
    lr /= n || 1; lg /= n || 1; lb /= n || 1; hl = hl / (hn || 1) || 0.01;
    const hx0 = X(0.35) - x0, hx1 = X(0.645) - x0, hy0 = Y(0.33) - y0, hy1 = Y(0.365) - y0;
    front = canvas(w, h); const fd = ctxOf(front).createImageData(w, h);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      const inHair = hm !== null && x > hx0 && x < hx1 && y < hy1;
      const shirt = m1[i] / 255, shorts = m2[i + 1] / 255;
      let skin = (inHair ? hm![i + 1] : m1[i + 2]) / 255;
      const hair = (inHair ? hm![i] : m2[i]) / 255;
      let r = LIN[px[i]], gg = LIN[px[i + 1]], b = LIN[px[i + 2]];
      if (shirt > 0.004) {
        let a0: number, a1: number, a2: number;
        if (B) {
          const st1 = k!.pattern === "stripes" ? Math.min(1, m1[i + 1] / Math.max(1, m1[i])) : 0;
          a0 = LIN[B[i]] * (1 - st1) + cb[0] * st1; a1 = LIN[B[i + 1]] * (1 - st1) + cb[1] * st1; a2 = LIN[B[i + 2]] * (1 - st1) + cb[2] * st1;
        } else { a0 = a1 = a2 = 0.86; }
        // the print, moved a touch by the folds
        const dx = Math.max(-5, Math.min(5, (fold(x + 8, y) - fold(x - 8, y)) * 0.07)), dy = Math.max(-5, Math.min(5, (fold(x, y + 8) - fold(x, y - 8)) * 0.07));
        // read between the pixels, so its edge stays smooth
        const qx = Math.min(w - 2, Math.max(0, x + dx)), qy = Math.min(h - 2, Math.max(0, y + dy)), ix = qx | 0, iy = qy | 0, fx = qx - ix, fy = qy - iy;
        const j = (iy * w + ix) * 4, w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy, j2 = j + w * 4;
        const pa = P[j + 3] * w00 + P[j + 7] * w10 + P[j2 + 3] * w01 + P[j2 + 7] * w11;
        if (pa > 1) {
          const mixed = (o: number) => LIN[Math.min(255, Math.round((P[j + o] * P[j + 3] * w00 + P[j + 4 + o] * P[j + 7] * w10 + P[j2 + o] * P[j2 + 3] * w01 + P[j2 + 4 + o] * P[j2 + 7] * w11) / pa))];
          const q = (pa / 255) * 0.97; a0 += (mixed(0) - a0) * q; a1 += (mixed(1) - a1) * q; a2 += (mixed(2) - a2) * q;
        }
        const G = lift([a0, a1, a2]) / 0.86, sheen = 0.014;
        const hot = Math.max(0, gg - 0.62) * 0.5;   // the rim of light on his shoulders stays light
        const nr = r * (a0 * G + sheen) + hot * r, ng = gg * (a1 * G + sheen) + hot * gg, nb = b * (a2 * G + sheen) + hot * b;
        r += (nr - r) * shirt; gg += (ng - gg) * shirt; b += (nb - b) * shirt;
      }
      if (cs && shorts > 0.004) {
        const G = lift(cs) / 0.86;
        r += (r * (cs[0] * G + 0.014) - r) * shorts; gg += (gg * (cs[1] * G + 0.014) - gg) * shorts; b += (b * (cs[2] * G + 0.014) - b) * shorts;
      }
      if (skin > 0.004) {
        const L = 0.3 * r + 0.6 * gg + 0.1 * b, hot = Math.min(1, Math.max(0, (L - 0.42) / 0.4)); skin *= 1 - hot * 0.75;
        r += r * (skinK[0] - 1) * skin; gg += gg * (skinK[1] - 1) * skin; b += b * (skinK[2] - 1) * skin;
      }
      if (hair > 0.004) {
        // each strand as light or dark as it is in the photograph, against the head's own middle; a rim of light stays
        const L = 0.3 * r + 0.6 * gg + 0.1 * b, s = Math.min(6, L / hl), warm = Math.min(1, Math.max(0, L - hl * 4) / (L || 1));
        const sh1 = 0.2 + 0.85 * s ** 0.62;
        const nr = hc[0] * lr * sh1 + r * warm, ng = hc[1] * lg * sh1 + gg * warm, nb = hc[2] * lb * sh1 + b * warm;
        r += (nr - r) * hair; gg += (ng - gg) * hair; b += (nb - b) * hair;
      }
      px[i] = out(r); px[i + 1] = out(gg); px[i + 2] = out(b);
      fd.data[i] = px[i]; fd.data[i + 1] = px[i + 1]; fd.data[i + 2] = px[i + 2];
      // round his head the plain picture's own hair is gone: only the patch's outline counts there
      const cut = (inHair ? (y < hy0 ? hm![i + 2] : Math.max(hm![i + 2], m2[i + 2])) : m2[i + 2]) / 255;
      fd.data[i + 3] = 255 * Math.min(1, Math.max(0, (cut - 0.35) / 0.5));
    }
    g.putImageData(img, x0, y0); ctxOf(front).putImageData(fd, 0, 0);
  }

  return { back, front, box: front ? [x0 / W, y0 / H, w / W, h / H] : null };
}

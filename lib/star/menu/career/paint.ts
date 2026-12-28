/**
 * PAINTING THE CAREER MENU'S PICTURE: the white shirt, scarf, sheet or wall in the photograph becomes your club's, with
 * your name and number on it. Done once, when the menu opens, on a canvas (about a tenth of a second); after that only
 * the finished picture moves. Colours are worked in real light (linear), so the folds, the rain and the low sun in the
 * photograph stay: what lands on white cloth is the light, and light times your colour is your shirt.
 */
import { NAME_BOX, contrast, frameOf, lum, pictureOf, readable, spot, type CareerLook, type HairShape, type KitDesign, type Stage } from "./look";

export interface PaintIn {
  look: CareerLook; stage: Stage; wide: boolean;
  /** Your club's kit; null: no club yet (the white shirt as it is, no scarf). */
  kit: KitDesign | null;
  name: string; number: number; club: string;
  skin: string; hair: HairShape; hairHex: string;
  /** Font families: the block capitals, and the hand-painted one. */
  block: string; hand: string;
}
export interface Painted {
  back: HTMLCanvasElement;
  /** You, or the ball, cut out to move a little on its own; where it sits in the picture (0 to 1). */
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
const GAIN: Record<CareerLook, Record<Stage, number>> = {
  you: { new: 1.4, non: 1.5, lea: 1.15, top: 1.4, leg: 1.2 },
  ball: { new: 1, non: 1.15, lea: 1.15, top: 1.15, leg: 1.1 },
  name: { new: 1, non: 1, lea: 1.25, top: 1.35, leg: 1 },
};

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

/** The club's pattern over a flat box (a mural, a tifo). */
function patternBox(g: CanvasRenderingContext2D, k: KitDesign, x: number, y: number, w: number, h: number) {
  g.fillStyle = k.a; g.fillRect(x, y, w, h); g.fillStyle = k.b;
  if (k.pattern === "stripes") for (let i = 1; i < 11; i += 2) g.fillRect(x + (w * i) / 11, y, w / 11, h);
  if (k.pattern === "hoops") for (let i = 1; i < 7; i += 2) g.fillRect(x, y + (h * i) / 7, w, h / 7);
  if (k.pattern === "halves") g.fillRect(x + w / 2, y, w / 2, h);
  if (k.pattern === "quarters") { g.fillRect(x + w / 2, y, w / 2, h / 2); g.fillRect(x, y + h / 2, w / 2, h / 2); }
  if (k.pattern === "sleeves") { g.fillRect(x, y, w * 0.09, h); g.fillRect(x + w * 0.91, y, w * 0.09, h); }
  if (k.pattern === "band") g.fillRect(x, y + h * 0.3, w, h * 0.34);
  if (k.pattern === "centre") g.fillRect(x + w * 0.4, y, w * 0.2, h);
}

/** Paint edges a brush or a roller leaves: tiny gaps, the same every time (no random: the picture must not change). */
const grain = (x: number, y: number) => { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); };
function rough(x: number, y: number, size: number) {
  const gx = x / size, gy = y / size, ix = Math.floor(gx), iy = Math.floor(gy), fx = gx - ix, fy = gy - iy;
  const a = grain(ix, iy), b = grain(ix + 1, iy), c = grain(ix, iy + 1), d = grain(ix + 1, iy + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

export async function paintMenu(q: PaintIn): Promise<Painted> {
  const p = q.kit ? { ...q, kit: { ...q.kit, a: dye(q.kit.a), b: dye(q.kit.b), shorts: dye(q.kit.shorts), ink: dye(q.kit.ink), panel: q.kit.panel && dye(q.kit.panel) } } : q;
  const f = frameOf(p.look, p.stage), dir = `/star/menu/${p.look}/${p.stage}`;
  const hairy = p.look === "you" && p.hair !== "short";
  const [pic, mask, hairPic, hairMask] = await Promise.all([
    load(pictureOf(p.look, p.stage, p.wide)),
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
  if (p.stage === "leg" && p.look === "name") return { back, front: null, box: null };   // your name is the lights in the air

  if (hairPic && f.hairRect) { const r = f.hairRect; g.drawImage(hairPic, X(r[0]), Y(r[1]), X(r[2]) - X(r[0]), Y(r[3]) - Y(r[1])); }

  const rect = f.rect ?? [NAME_BOX[p.stage][0] - 0.03, NAME_BOX[p.stage][1] - 0.03, NAME_BOX[p.stage][2] + 0.03, NAME_BOX[p.stage][3] + 0.03];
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

  if (p.look === "you" && mask && f.rect) {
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
    const gain = GAIN.you[p.stage], cb = k ? hexLin(k.b) : [1, 1, 1], cs = k ? hexLin(k.shorts) : null;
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

  if (p.look === "ball" && mask && f.rect) {
    const m = layer(mask, 0, 1, f.rect), k = p.stage === "new" ? null : p.kit, art = sheet();
    if (k) {
      const s = art.s, top = 0.644 * 1920, bot = 0.772 * 1920, hh = bot - top;
      s.fillStyle = k.a; s.fillRect(0, top - 20, 1080, hh + 40);
      s.fillStyle = k.b;
      // bars at both ends, a thin line along each edge: a real bar scarf
      for (const u of [0.0, 0.052]) { s.fillRect(u * 1080, top - 20, 0.027 * 1080, hh + 40); s.fillRect((1 - u - 0.027) * 1080, top - 20, 0.027 * 1080, hh + 40); }
      s.fillRect(0, top + 0.13 * hh, 1080, 6); s.fillRect(0, bot - 0.16 * hh, 1080, 6);
      const ink = readable(k.a, k.b, "#F2F4F7", "#15171b"); s.fillStyle = ink; s.lineWidth = 1;
      const txt = p.name.toUpperCase(), num = String(p.number), y = top + 0.485 * hh;
      const size = Math.min(150, fit(s, `${txt}   ${num}`, p.block, 0.68 * 1080, 0.56 * hh, 0.04));
      s.font = `${size}px ${p.block}`;
      const tw = s.measureText(txt).width + 0.04 * size * (txt.length - 1), nw = s.measureText(num).width, gap = size * 0.5, all = tw + gap + nw;
      line(s, txt, p.block, size, 540 - all / 2 + tw / 2, y, 0.04);
      line(s, num, p.block, size, 540 + all / 2 - nw / 2, y);
    }
    const A = k ? read(art.c) : null, G0 = GAIN.ball[p.stage];
    front = canvas(w, h); const fd = ctxOf(front).createImageData(w, h);
    for (let i = 0, q = 0; i < px.length; i += 4, q++) {
      const a = m[i] / 255;
      if (A && a > 0.004) {
        const r = LIN[px[i]], gg = LIN[px[i + 1]], b = LIN[px[i + 2]], L = 0.3 * r + 0.6 * gg + 0.1 * b;
        const knit = 0.004 + 0.02 * L, G = G0 / 0.8;
        const nr = r * LIN[A[i]] * G + knit, ng = gg * LIN[A[i + 1]] * G + knit, nb = b * LIN[A[i + 2]] * G + knit;
        px[i] = out(r + (nr - r) * a); px[i + 1] = out(gg + (ng - gg) * a); px[i + 2] = out(b + (nb - b) * a);
      }
      fd.data[i] = px[i]; fd.data[i + 1] = px[i + 1]; fd.data[i + 2] = px[i + 2];
      fd.data[i + 3] = 255 * Math.min(1, Math.max(0, (m[i + 1] / 255 - 0.35) / 0.5));
    }
    g.putImageData(img, x0, y0); ctxOf(front).putImageData(fd, 0, 0);
  }

  if (p.look === "name") {
    const m = mask && f.rect ? layer(mask, 0, 1, f.rect) : null, art = sheet(), s = art.s, k = p.kit;
    const [l, t, r, b0] = NAME_BOX[p.stage], bx0 = l * 1080, by0 = t * 1920, bw = (r - l) * 1080, bh = (b0 - t) * 1920, cx = bx0 + bw / 2;
    const nm = p.name.toUpperCase();
    s.lineWidth = 1;
    if (p.stage === "new") {
      s.fillStyle = "#fff";
      const size = Math.min(210, fit(s, nm, p.hand, bw, bh * 0.72)); line(s, nm, p.hand, size, cx, by0 + bh * 0.42);
      s.lineWidth = 9; s.strokeStyle = "#fff"; s.lineCap = "round"; s.beginPath(); const u = s.measureText("M").width * 0;
      s.moveTo(cx - bw * 0.36 + u, by0 + bh * 0.93); s.quadraticCurveTo(cx, by0 + bh * 0.86, cx + bw * 0.37, by0 + bh * 0.9); s.stroke();
    } else if (p.stage === "non" && k) {
      const ink = contrast(k.a, "#F2F4F7") > 2.2 ? k.a : contrast(k.b, "#F2F4F7") > 2.2 ? k.b : "#1d2433";
      s.fillStyle = ink;
      const size = Math.min(230, fit(s, nm, p.hand, bw * 0.94, bh * 0.6)); line(s, nm, p.hand, size, cx, by0 + bh * 0.4, 0, -4);
      const sub = `OUR NUMBER ${p.number}`; s.fillStyle = contrast(k.b, "#F2F4F7") > 2.2 ? k.b : "#1d2433";
      line(s, sub, p.hand, Math.min(62, fit(s, sub, p.hand, bw * 0.7, bh * 0.2)), cx, by0 + bh * 0.84, 0.03, -3);
    } else if (k) {
      patternBox(s, k, bx0 - 60, by0 - 60, bw + 120, bh + 120);
      const big = p.stage === "top", ink = k.ink, on = k.panel ?? k.a;
      if (k.panel) {
        s.fillStyle = on;
        if (big) { s.fillRect(bx0 - 60, by0 + bh * 0.045, bw + 120, bh * 0.555); s.fillRect(cx - bw * 0.15, by0 + bh * 0.5, bw * 0.3, bh * 0.6); }
        else s.fillRect(bx0 + 26, by0 + 26, bw - 52, bh - 52);
      }
      s.fillStyle = ink;
      if (big) {
        const size = Math.min(330, fit(s, nm, p.block, bw * 0.92, bh * 0.44, 0.02)); line(s, nm, p.block, size, cx, by0 + bh * 0.33, 0.02);
        const num = String(p.number), ns = fit(s, num, p.block, bw * 0.24, bh * 0.29); line(s, num, p.block, ns, cx, by0 + bh * 0.755);
        if (!k.panel) { s.fillRect(bx0 + bw * 0.08, by0 + bh * 0.745, bw * 0.24, 10); s.fillRect(bx0 + bw * 0.68, by0 + bh * 0.745, bw * 0.24, 10); }
      } else {
        const size = Math.min(250, fit(s, nm, p.block, bw * 0.84, bh * 0.5, 0.02)); line(s, nm, p.block, size, cx, by0 + bh * 0.42, 0.02);
        const sub = `${p.club.toUpperCase()}  ${p.number}`; line(s, sub, p.block, Math.min(56, fit(s, sub, p.block, bw * 0.8, bh * 0.15, 0.08)), cx, by0 + bh * 0.8, 0.08);
      }
    }
    const A = read(art.c), G0 = GAIN.name[p.stage] / 0.82, a1 = k ? hexLin(k.a) : [1, 1, 1], b1 = k ? hexLin(k.b) : [1, 1, 1];
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      const R = LIN[px[i]], G = LIN[px[i + 1]], B = LIN[px[i + 2]], L = 0.3 * R + 0.6 * G + 0.1 * B;
      let ta = A[i + 3] / 255;
      if (p.stage === "new") {
        if (ta < 0.01) continue;
        // chalk: catches the faces of the bricks, skips the mortar, thin where the hand was quick
        const worn = Math.min(1, Math.max(0.12, (L * 34 + 0.25) * (0.35 + 0.9 * rough(x, y, 3) * (0.55 + 0.9 * rough(x, y, 26)))));
        ta *= Math.min(1, worn * 1.12);
        const c = 0.38 + L * 5; px[i] = out(R + (Math.min(0.8, c * 0.92) - R) * ta); px[i + 1] = out(G + (Math.min(0.74, c * 0.8) - G) * ta); px[i + 2] = out(B + (Math.min(0.68, c * 0.68) - B) * ta);
        continue;
      }
      if (!m) continue;
      const cloth = m[i] / 255, red = m[i + 1] / 255, blu = m[i + 2] / 255;
      if (cloth > 0.004) {
        if (p.stage === "non") {
          ta *= 0.86 + 0.14 * rough(x, y, 5); if (rough(x + 90, y, 9) < 0.1) ta *= 0.75;
          const q = ta * cloth; px[i] = out(R + (R * (LIN[A[i]] * 1.12 + 0.012) - R) * q); px[i + 1] = out(G + (G * (LIN[A[i + 1]] * 1.12 + 0.012) - G) * q); px[i + 2] = out(B + (B * (LIN[A[i + 2]] * 1.12 + 0.012) - B) * q);
        } else {
          const old = p.stage === "lea" ? 0.93 + 0.12 * rough(x, y, 4) : 1, s2 = p.stage === "lea" ? 0.02 : 0.012;
          px[i] = out(R + (R * (LIN[A[i]] * G0 * old + s2) - R) * cloth); px[i + 1] = out(G + (G * (LIN[A[i + 1]] * G0 * old + s2) - G) * cloth); px[i + 2] = out(B + (B * (LIN[A[i + 2]] * G0 * old + s2) - B) * cloth);
        }
      } else if (p.stage === "lea" && k && (red > 0.02 || blu > 0.02)) {
        const c = red > blu ? a1 : b1, q = Math.max(red, blu);
        px[i] = out(R + (R * (c[0] * 1.3 + 0.01) - R) * q); px[i + 1] = out(G + (G * (c[1] * 1.3 + 0.01) - G) * q); px[i + 2] = out(B + (B * (c[2] * 1.3 + 0.01) - B) * q);
      }
    }
    g.putImageData(img, x0, y0);
  }
  return { back, front, box: front ? [x0 / W, y0 / H, w / W, h / H] : null };
}

/** The dots of a word (or a number) for the lights over the ground: points from 0 to 1 across, in a box this shape. */
export function lightsFor(text: string, family: string, count: number, ratio: number): [number, number][] {
  const W = 480, H = Math.round(W / ratio), c = canvas(W, H), g = ctxOf(c);
  g.fillStyle = "#fff"; g.lineWidth = 1;
  line(g, text, family, Math.min(H * 1.1, fit(g, text, family, W * 0.98, H * 0.96, 0.06)), W / 2, H / 2, 0.06);
  const d = g.getImageData(0, 0, W, H).data, on: [number, number][] = [];
  let ink = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 128) ink++;
  const step = Math.max(2, Math.sqrt(ink / count));
  for (let y = step / 2; y < H; y += step) for (let x = step / 2; x < W; x += step) if (d[((y | 0) * W + (x | 0)) * 4 + 3] > 128) on.push([x / W, y / H]);
  return on;
}
export { lum, spot };

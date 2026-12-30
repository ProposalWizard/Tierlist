/**
 * PAINTS THE 3D PLAYER WITHOUT 3D (Harry, 30 Dec 2026, card E8). "A picture of this player, this pose, this size": it fetches
 * the ready-made pictures of his head in that pose (format.ts; drawn from the real 3D by scripts/still3d) and puts his skin,
 * hair, kit, boots, number and name back in on a plain canvas, with the same tone curve the 3D uses. No WebGL anywhere here.
 */
import { drawShirtNumber } from "../signing3dTextures";
import { allowedHair } from "../people/allowedLooks";
import { apartFromSkin, HAIR_GAP } from "../style3d/toon/apartFromSkin";
import type { ToonHead } from "../style3d/toon/bodies";
import { kitPatternFor } from "../style3d/toon/kitPattern";
import type { BootLook } from "../wearables";
import { LIGHT_TOP, NUM_AREA, NUM_SMALL, numFile, OWN_TOP, PARTS, partOf, patternFile, SHARES, STILL_FRAME, STILL_VERSION, stillFile, waistUp, type StillPose } from "./format";
import { aces, linearOf, skinGain, toScreen } from "./tone";

/** Everything that changes his picture. */
export interface StillWear {
  skin: string; hair: string;
  /** His head's sculpted beard is off (the barber's cut: `beard` 1). */
  shaven?: boolean;
  shirt: string; trim: string; shorts?: string; socks?: string;
  number?: number | null; name?: string | null;
  boots?: BootLook | null;
}

const files = new Map<string, Promise<ImageData | null>>();
/** A picture's dots. Kept while the page lives: three small files a pose. */
function dots(url: string): Promise<ImageData | null> {
  let p = files.get(url);
  if (!p) {
    p = (async () => {
      const im = new Image();
      im.decoding = "async";
      im.src = `${url}?v=${STILL_VERSION}`;
      await im.decode();
      const c = document.createElement("canvas");
      c.width = im.naturalWidth; c.height = im.naturalHeight;
      const g = c.getContext("2d", { willReadFrequently: true })!;
      g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height);
      c.width = c.height = 0;
      return d;
    })().catch(() => { files.delete(url); return null; });
    files.set(url, p);
  }
  return p;
}

/** The surname, arched, as the 3D shirt has it (people3d.ts shirtNameTexture), white on clear. */
function drawName(c: HTMLCanvasElement, name: string) {
  const g = c.getContext("2d")!, text = name.trim().toUpperCase().slice(0, 14), font = (n: number) => `800 ${n}px system-ui, -apple-system, Segoe UI, Roboto, sans-serif`;
  g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
  let size = 78;
  const wide = () => Array.from(text).reduce((a, ch) => a + g.measureText(ch).width + 6, -6);
  g.font = font(size);
  while (wide() > 470 && size > 30) { size -= 4; g.font = font(size); }
  let x = -wide() / 2;
  for (const ch of Array.from(text)) {
    const w = g.measureText(ch).width, a = (x + w / 2) / 900;
    g.save(); g.translate(256 + Math.sin(a) * 900, 972 - Math.cos(a) * 900); g.rotate(a); g.fillText(ch, 0, 0); g.restore();
    x += w + 6;
  }
}
function ink(w: number, h: number, draw: (c: HTMLCanvasElement) => void): (u: number, v: number) => number {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c);
  const d = c.getContext("2d")!.getImageData(0, 0, w, h).data; c.width = c.height = 0;
  // smoothed: his number is drawn smaller than it is written
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[(y * w + x) * 4 + 3] / 255);
  return (u, v) => { const x = u * w, y = (1 - v) * h, r = w / 128; let t = 0; for (const [a, b] of [[-r, -r], [r, -r], [-r, r], [r, r], [0, 0]]) t += at(Math.floor(x + a), Math.floor(y + b)); return t / 5; };
}

const lum = (c: readonly number[]) => (c[0] + c[1] + c[2]) / 3;

/** Him, in this pose, in these colours: a canvas of the pose's own size. Null when his pictures cannot be fetched. */
export async function paintStill(head: ToonHead, pose: StillPose, look: StillWear): Promise<HTMLCanvasElement | null> {
  if (typeof document === "undefined") return null;
  const pat = pose === "suit" ? null : kitPatternFor(look.shirt, look.trim), wantNum = !waistUp(pose) && (look.number != null);
  const rgb = (c: readonly number[]) => ({ r: c[0], g: c[1], b: c[2] }), near = apartFromSkin(rgb(linearOf(allowedHair(head, look.hair, 0).hair ?? look.hair)), rgb(linearOf(look.skin)), HAIR_GAP);
  const hair: [number, number, number] = [near.r, near.g, near.b], kind = lum(hair) > 0.07 ? "fair" : "dark";
  const [L, C, P, K, N] = await Promise.all([...(["l", "c", "p"] as const).map((f) => dots(stillFile(head, pose, f, kind, look.shaven))), pat ? dots(patternFile(head, pose, pat.kind)) : null, wantNum ? dots(numFile(head, pose)) : null]);
  if (!L || !C || !P) return null;
  const { w, h } = STILL_FRAME[pose], b = look.boots;
  const shirt = linearOf(look.shirt), trim = linearOf(look.trim);
  const boot = linearOf(b?.upper ?? "#141416"), flash = b && (b.heel || b.flash) ? linearOf(b.accent) : boot;
  const cols: Record<string, [number, number, number]> = { none: [0, 0, 0], skin: linearOf(look.skin), hair, shirt, trim, shorts: linearOf(look.shorts ?? look.trim), socks: linearOf(look.socks ?? look.shirt), boot, sole: b ? linearOf(b.sole) : boot, flash, studs: b ? linearOf(b.studs) : boot };
  const col = PARTS.map((p) => cols[p]), second = pat ? linearOf(pat.colour) : shirt;
  const skinLike = [0, 1, lum(hair) < 0.05 ? 1 : 0, 0, 0, 0, 0, 0, 0, 0, 0];
  const num = N && look.number != null ? ink(256, 256, (c) => drawShirtNumber(c, look.number)) : null;
  const name = N && look.name && pose === "back" ? ink(512, 128, (c) => drawName(c, look.name!)) : null;
  // on a striped shirt the small number would sit half on a stripe of its own colour (youPicture/make.ts)
  const out = document.createElement("canvas"); out.width = w; out.height = h;
  const g = out.getContext("2d")!, im = g.createImageData(w, h), o = im.data, l = L.data, c = C.data, p = P.data, t = [0, 0, 0], sq = new Float32Array(256), own = new Float32Array(256);
  for (let i = 0; i < 256; i++) { sq[i] = (i / 255) ** 2 * LIGHT_TOP; own[i] = (i / 255) ** 2 * OWN_TOP; }
  const nw = N?.width ?? 0, nh = N?.height ?? 0;
  /** How much number or name ink is on this dot: the small map read between its four nearest dots of one area. */
  const inkAt = (x: number, y: number): number => {
    const fx = (x - 1) / NUM_SMALL, fy = (y - 1) / NUM_SMALL, x0 = Math.floor(fx), y0 = Math.floor(fy), d = N!.data;
    let u = 0, v = 0, s = 0, area = 0;
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const X = x0 + i, Y = y0 + j; if (X < 0 || Y < 0 || X >= nw || Y >= nh) continue;
      const k = (Y * nw + X) * 4; if (d[k + 2] < 45) continue;
      const m = Math.abs((i ? fx - x0 : 1 - fx + x0) * (j ? fy - y0 : 1 - fy + y0)) + 1e-4;
      if (area && Math.abs(area - d[k + 2]) > 40) continue;
      area = d[k + 2]; u += d[k] * m; v += d[k + 1] * m; s += m;
    }
    if (s < 0.5) return 0;
    const f = Math.abs(area - NUM_AREA.name) < 40 ? name : num;
    return f ? f(u / s / 255, v / s / 255) : 0;
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, a = c[i + 3];
    if (!a) continue;
    const A = partOf(p[i]), B = partOf(p[i + 1]), f = Math.round((p[i + 2] * SHARES) / 252) / SHARES;
    let r = 0, gr = 0, bl = 0;
    const mix = K ? K.data[i] / 255 : 0, n = N && (A === 3 || B === 3) ? inkAt(x, y) : 0;
    for (const [k, share] of f > 0 ? [[A, 1 - f], [B, f]] : [[A, 1]]) {
      let q = col[k];
      if (k === 3) { if (mix) q = [q[0] + (second[0] - q[0]) * mix, q[1] + (second[1] - q[1]) * mix, q[2] + (second[2] - q[2]) * mix]; if (n) q = [q[0] + (trim[0] - q[0]) * n, q[1] + (trim[1] - q[1]) * n, q[2] + (trim[2] - q[2]) * n]; }
      r += q[0] * share; gr += q[1] * share; bl += q[2] * share;
    }
    r = r * sq[l[i]] + own[c[i]]; gr = gr * sq[l[i + 1]] + own[c[i + 1]]; bl = bl * sq[l[i + 2]] + own[c[i + 2]];
    const skin = skinLike[A] * (1 - f) + skinLike[B] * f;
    if (skin > 0.5) { const m = skinGain(Math.max(r, gr, bl)); t[0] = r * m; t[1] = gr * m; t[2] = bl * m; } else aces(r, gr, bl, t);
    o[i] = toScreen(t[0]); o[i + 1] = toScreen(t[1]); o[i + 2] = toScreen(t[2]); o[i + 3] = a;
  }
  g.putImageData(im, 0, 0);
  return out;
}

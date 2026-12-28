/** What a picture says about itself in its first bytes: which kind it is, and how big. Pure: the caller fetches the bytes. */
export type PictureType = "image/jpeg" | "image/png" | "image/webp" | "image/gif";
const word = (b: Uint8Array, at: number, n: number) => String.fromCharCode(...b.subarray(at, at + n));

export function pictureType(b: Uint8Array): PictureType | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg"; if (b[0] === 0x89 && word(b, 1, 3) === "PNG") return "image/png";
  return word(b, 0, 4) === "RIFF" && word(b, 8, 4) === "WEBP" ? "image/webp" : /^GIF8[79]a$/.test(word(b, 0, 6)) ? "image/gif" : null;
}

/** Width and height, the way it is shown: a photo from a phone that was held upright is turned. Null when these bytes don't say. */
export function pictureSize(b: Uint8Array): { width: number; height: number } | null {
  const d = new DataView(b.buffer, b.byteOffset, b.byteLength), ok = (width: number, height: number) => (width > 0 && height > 0 ? { width, height } : null), three = (at: number) => b[at]! | (b[at + 1]! << 8) | (b[at + 2]! << 16);
  try {
    switch (pictureType(b)) {
      case "image/png": return ok(d.getUint32(16), d.getUint32(20));
      case "image/gif": return ok(d.getUint16(6, true), d.getUint16(8, true));
      case "image/webp": { const k = word(b, 12, 4); if (k === "VP8X") return ok(1 + three(24), 1 + three(27)); if (k === "VP8L") { const v = d.getUint32(21, true); return ok(1 + (v & 0x3fff), 1 + ((v >>> 14) & 0x3fff)); } return k === "VP8 " ? ok(d.getUint16(26, true) & 0x3fff, d.getUint16(28, true) & 0x3fff) : null; }
      case "image/jpeg": {
        let turned = false;
        for (let at = 2; at < b.length; ) {
          if (b[at] !== 0xff) return null; const mark = b[at + 1]!; if (mark === 0xff) { at++; continue; } if (mark === 1 || (mark >= 0xd0 && mark <= 0xd8)) { at += 2; continue; }
          const len = d.getUint16(at + 2); if (len < 2) return null; if (mark === 0xe1 && word(b, at + 4, 4) === "Exif") turned = turnOf(d, at + 10, at + 2 + len) >= 5;
          if (mark >= 0xc0 && mark <= 0xcf && mark !== 0xc4 && mark !== 0xc8 && mark !== 0xcc) { const h = d.getUint16(at + 5), w = d.getUint16(at + 7); return turned ? ok(h, w) : ok(w, h); } at += 2 + len;
        }
      }
    }
  } catch { /* cut off, or not a picture after all */ } return null;
}
/** How a camera was held, from its notes in the file: 1 is upright, 5 to 8 lie on their side. */
function turnOf(d: DataView, from: number, to: number): number {
  const small = d.getUint16(from) === 0x4949, list = from + d.getUint32(from + 4, small), n = Math.min(d.getUint16(list, small), 200);
  for (let i = 0, at = list + 2; i < n && at + 12 <= to; i++, at += 12) if (d.getUint16(at, small) === 0x0112) return d.getUint16(at + 8, small); return 1;
}

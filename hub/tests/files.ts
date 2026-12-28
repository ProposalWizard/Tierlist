/** Small made-up files for tests: the head is real, the picture itself is not. */
const u32 = (...n: number[]) => n.flatMap((x) => [(x >>> 24) & 255, (x >>> 16) & 255, (x >>> 8) & 255, x & 255]), u16 = (...n: number[]) => n.flatMap((x) => [(x >> 8) & 255, x & 255]), text = (s: string) => [...s].map((c) => c.charCodeAt(0));
const box = (name: string, ...inside: number[][]) => { const body = inside.flat(); return [...u32(body.length + 8), ...text(name), ...body]; };
/** An MP4 with one picture track at 30 a second. `turned`: filmed with the phone upright, so the picture inside lies on its side. */
export function film(o: { seconds: number; width: number; height: number; turned?: boolean; pad?: number }): Uint8Array {
  const scale = 30000, n = Math.round(o.seconds * 30), long = n * 1000, [w, h] = o.turned ? [o.height, o.width] : [o.width, o.height], matrix = o.turned ? u32(0, 65536, 0, -65536, 0, 0, 0, 0, 0x40000000) : u32(65536, 0, 0, 0, 65536, 0, 0, 0, 0x40000000);
  const stbl = box("stbl", box("stsd", u32(0, 1), box("avc1", u32(0, 1, 0, 0, 0, 0), u16(w, h), u32(0, 0))), box("stts", u32(0, 1, n, 1000)));
  const track = box("trak", box("tkhd", u32(0, 0, 0, 1, 0, long), u32(0, 0, 0, 0), matrix, u32(w * 65536, h * 65536)), box("mdia", box("mdhd", u32(0, 0, 0, scale, long, 0)), box("hdlr", u32(0, 0), text("vide"), u32(0, 0, 0, 0)), box("minf", stbl)));
  return new Uint8Array([...box("ftyp", text("isom"), u32(0)), ...box("mdat", Array(o.pad ?? 200_000).fill(7)), ...box("moov", box("mvhd", u32(0, 0, 0, 1000, 0)), track)]);
}
export const png = (w: number, h: number) => new Uint8Array([0x89, ...text("PNG"), 13, 10, 26, 10, ...u32(13), ...text("IHDR"), ...u32(w, h), 8, 6, 0, 0, 0, ...u32(0), ...Array(500).fill(1)]);
/** `turn`: how the camera was held, from 1 (upright) to 8. */
export const jpeg = (w: number, h: number, turn?: number) => { const exif = turn ? [0xff, 0xe1, ...u16(2 + 6 + 8 + 2 + 12 + 4), ...text("Exif"), 0, 0, ...text("MM"), ...u16(42), ...u32(8), ...u16(1), ...u16(0x0112, 3), ...u32(1), ...u16(turn, 0), ...u32(0)] : []; return new Uint8Array([0xff, 0xd8, ...exif, 0xff, 0xdb, ...u16(67), ...Array(65).fill(1), 0xff, 0xc0, ...u16(17), 8, ...u16(h, w), 3, ...Array(9).fill(1), 0xff, 0xda, ...Array(300).fill(2), 0xff, 0xd9]); };

/** Films that were made to be nasty. The hub reads the head of a film inside a profile's own live object, which has 128 MB for everything. */
import { expect, it } from "vitest";
import { readFilm } from "../shared/film";

const box = (name: string, ...kids: Uint8Array[]) => { const body = Buffer.concat(kids), h = Buffer.alloc(8); h.writeUInt32BE(body.length + 8, 0); h.write(name, 4, "latin1"); return Buffer.concat([h, body]); }, u32 = (...v: number[]) => { const b = Buffer.alloc(v.length * 4); v.forEach((x, i) => b.writeUInt32BE(x, i * 4)); return b; }, MB = 1024 ** 2;
/** `many` pictures, and `air` bytes of nothing in the head. */
const film = (many: number, air = 0) => Buffer.concat([box("ftyp", Buffer.from("isom0000")), box("moov", box("mvhd", u32(0, 0, 0, 1000, 10_000), Buffer.alloc(80)), box("trak", box("mdia", box("mdhd", u32(0, 0, 0, 60, many, 0)), box("hdlr", u32(0, 0), Buffer.from("vide"), Buffer.alloc(20)), box("minf", box("stbl", box("stsd", u32(0, 1), box("avc1", Buffer.alloc(24), Buffer.from([4, 56, 7, 128]), Buffer.alloc(50))), box("stts", u32(0, 1, many, 1)))))), box("free", Buffer.alloc(air)))]);
const read = async (b: Buffer, most?: number) => { let biggest = 0; const f = await readFilm(async (from, to) => { biggest = Math.max(biggest, to - from); return new Uint8Array(b.subarray(from, to)); }, b.length, most); return { f, biggest }; };

it("a head full of tiny empty boxes doesn't fill the memory", async () => {
  const boxes = Buffer.alloc(5 * MB); for (let at = 0; at < boxes.length; at += 8) { boxes.writeUInt32BE(8, at); boxes.write("free", at + 4, "latin1"); } const b = Buffer.concat([box("ftyp", Buffer.from("isom0000")), box("moov", boxes)]);
  const was = process.memoryUsage().heapUsed; expect((await read(b)).f).toBeNull(); expect(process.memoryUsage().heapUsed - was).toBeLessThan(25 * MB);
});
it("whoever has little memory says how much, and never gets more: no big head, no long list", async () => {
  expect((await read(film(600), 8 * MB)).f).toMatchObject({ seconds: 10, width: 1080, height: 1920 }); const long = await read(film(2_900_000), 8 * MB); expect(long.f!.times).toBeNull(); expect(long.f!.seconds).toBeCloseTo(48_333.333, 2);
  const big = await read(film(600, 9 * MB), 8 * MB); expect(big.f).toBeNull(); expect(big.biggest).toBeLessThan(MB); expect((await read(film(600, 9 * MB))).f).toMatchObject({ seconds: 10 });
});

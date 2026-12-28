/** Review and library: notes on a moment, versions, reading a video file's own frames, reading file names. */
import { describe, expect, it } from "vitest";
import { frameOf, middleOf, readFilm, readParts, wayTo } from "../shared/film";
import { aboutName, fit, inOrder, inTurn, noteFrom, readName, versionsOf, whichVideo, worries, wrongFile, type Candidate } from "../shared/names";
import { fixList, markWords, readDrawing, thin } from "../shared/notes";
import { layOut, linesOf, rowsIn } from "../web/src/screens/library/list";
import { claude, harry, helper, mikey, START, viewer, world } from "./world";

const H = 3600_000, box = { shapes: [{ k: "box", c: "red", p: [[0.1, 0.1], [0.3, 0.2]] }] };
const ready = (kind: "short" | "static" = "short") => { const w = world(), v = w.as(harry, "video.create", { title: "Where are they now", kind }); return { w, v }; };
function pictures(w: ReturnType<typeof world>, videoId: string, n: number) {
  const fs = Array.from({ length: n }, (_, index) => w.as(harry, "file.start", { name: `p${index}.png`, type: "image/png", bytes: 1000, what: { to: "version", videoId, group: "g1", of: n, index } }));
  return fs.map((f) => w.hub("file.ready", { id: f.id, bytes: 1000 }).version).at(-1)!;
}

describe("notes on a moment", () => {
  it("keeps a point, a part and a drawing, at the very start and at the last picture", () => {
    const { w, v } = ready(); w.upload(mikey, v.id, { seconds: 14 });
    const a = w.as(harry, "note.add", { videoId: v.id, atS: 0, text: "First frame" }), b = w.as(harry, "note.add", { videoId: v.id, atS: 13.98, x: 0.9, y: 0.1, text: "Last frame" }), c = w.as(viewer, "note.add", { videoId: v.id, atS: 3, toS: 5.5, drawing: box, text: "This part" });
    expect(a.atS).toBe(0); expect([b.x, b.y]).toEqual([0.9, 0.1]); expect([c.atS, c.toS]).toEqual([3, 5.5]); expect(c.drawing).toEqual(box);
    expect(w.as(harry, "notes.list", { videoId: v.id }).map((n) => n.text)).toEqual(["First frame", "This part", "Last frame"]);
  });
  it("refuses a part that runs backwards, half a point, and a drawing with nothing in it", () => {
    const { w, v } = ready(); w.upload(mikey, v.id, { seconds: 14 }); const add = (a: object) => () => w.as(harry, "note.add", { videoId: v.id, text: "x", ...a });
    expect(add({ atS: 5, toS: 3 })).toThrow(/comes after its start/); expect(add({ toS: 3 })).toThrow(/where the part starts/); expect(add({ atS: 1, x: 0.4 })).toThrow(/both x and y/); expect(add({ atS: 40 })).toThrow(/only 0:14 long/);
    expect(add({ atS: 1, drawing: { shapes: [{ k: "script", p: "alert(1)" }] } })).toThrow(/nothing in that drawing/);
    expect(w.as(harry, "note.add", { videoId: v.id, atS: 12, toS: 40, text: "to the end" }).toS).toBe(14);
  });
  it("lets only the writer change the words or the moment, and only a person on the site take a note away", () => {
    const { w, v } = ready(); w.upload(mikey, v.id, { seconds: 14 }); const n = w.as(mikey, "note.add", { videoId: v.id, atS: 2, text: "Too late" });
    expect(w.as(mikey, "note.edit", { id: n.id, atS: 1.5 })).toMatchObject({ atS: 1.5, toS: null, text: "Too late" }); expect(w.as(mikey, "note.edit", { id: n.id, text: "Half a second too late" }).atS).toBe(1.5);
    expect(() => w.as(helper, "note.edit", { id: n.id, text: "no" })).toThrow(/Only the person who wrote/); expect(() => w.as(claude, "note.edit", { id: n.id, text: "no" })).toThrow(/Only the person who wrote/);
    expect(() => w.as(helper, "note.remove", { id: n.id })).toThrow(/Only the person who wrote/); expect(() => w.as(claude, "note.remove", { id: n.id })).toThrow(/on the website/);
    // An answer has words of its own, and never a moment.
    const r = w.as(helper, "note.add", { videoId: v.id, parentId: n.id, text: "ok" }); expect(w.as(helper, "note.edit", { id: r.id, text: "Fixed in version 2", atS: 3 })).toMatchObject({ text: "Fixed in version 2", atS: null, parentId: n.id }); expect(() => w.as(mikey, "note.edit", { id: r.id, text: "no" })).toThrow(/Only the person who wrote/);
    w.as(harry, "note.remove", { id: n.id }); expect(w.as(harry, "notes.list", { videoId: v.id })).toEqual([]);
  });
  it("stays with the first person when two tick the same note, and an answer opens it again", () => {
    const { w, v } = ready(); w.upload(mikey, v.id); const n = w.as(harry, "note.add", { videoId: v.id, atS: 2, text: "Louder" });
    w.as(mikey, "note.done", { ids: [n.id] }); w.clock.now += H; w.as(harry, "note.done", { ids: [n.id, n.id] }); const l = () => w.as(harry, "notes.list", { videoId: v.id })[0]!;
    expect([l().doneBy, l().doneAt]).toEqual(["u_mikey", START]); expect(w.events.filter((e) => e === "notes_done")).toHaveLength(1);
    w.as(claude, "note.add", { videoId: v.id, parentId: n.id, text: "Done in version 2" }); expect(l().doneAt).not.toBeNull();
    w.as(harry, "note.add", { videoId: v.id, parentId: n.id, text: "Still too quiet" }); expect(l().doneAt).toBeNull(); expect(l().answers).toHaveLength(2);
    expect(() => w.as(viewer, "note.done", { ids: [n.id] })).toThrow(/look and leave notes/);
  });
  it("knows which picture of a static a note is on", () => {
    const { w, v } = ready("static"), r = pictures(w, v.id, 3); const n = w.as(harry, "note.add", { videoId: v.id, versionId: r.id, page: 1, x: 0.5, y: 0.5, atS: 4, text: "Wrong badge" });
    expect([n.page, n.atS]).toEqual([1, null]); expect(() => w.as(harry, "note.add", { videoId: v.id, page: 3, text: "x" })).toThrow(/has only 3 pictures/);
    const one = w.as(harry, "video.create", { title: "Table", kind: "static" }); w.upload(harry, one.id, { type: "image/png", name: "t.png" }); expect(w.as(harry, "note.add", { videoId: one.id, page: 0, text: "Bigger" }).page).toBeNull();
  });
  it("keeps notes from an older version within reach, newest version first", () => {
    const { w, v } = ready(); w.upload(mikey, v.id, { seconds: 14 }); w.as(harry, "note.add", { videoId: v.id, atS: 2, text: "old" }); w.upload(mikey, v.id, { seconds: 14 }); w.as(harry, "note.add", { videoId: v.id, atS: 9, text: "new" });
    expect(w.as(harry, "notes.list", { videoId: v.id, open: true }).map((n) => [n.version, n.text])).toEqual([[2, "new"], [1, "old"]]); expect(w.as(harry, "video.get", { id: v.id }).versions.map((r) => r.openNotes)).toEqual([1, 1]);
  });
});

describe("drawings and the fix list", () => {
  it("cleans a drawing from anywhere", () => {
    expect(readDrawing({ shapes: [{ k: "arrow", c: "pink", p: [[-1, 0.5], [0.2, 0.2], [2, 0.123456]] }, { k: "pen", c: "blue", p: [[0.1, 0.1]] }, null, 4] })).toEqual({ shapes: [{ k: "arrow", c: "red", p: [[0, 0.5], [1, 0.1235]] }] });
    for (const x of [null, {}, { shapes: [] }, "box", { shapes: "x" }, { shapes: [{ k: "pen", p: [["a", 1], [NaN, 2]] }] }]) expect(readDrawing(x)).toBeNull();
  });
  it("keeps the shape of a line with far fewer points", () => {
    const line = Array.from({ length: 200 }, (_, i) => [i / 400, 0.5] as [number, number]); expect(thin(line)).toEqual([line[0], line[199]]);
    const bend = [...line, ...Array.from({ length: 200 }, (_, i) => [0.5, 0.5 + i / 500] as [number, number])]; expect(thin(bend).length).toBeLessThan(6); expect(thin(bend)[0]).toEqual([0, 0.5]);
  });
  it("says when and where in words anyone can use", () => {
    expect(markWords({ x: 0.9, y: 0.1, drawing: box })).toBe("point, top right; box, top left"); expect(markWords({ x: 0.5, y: 0.5, drawing: null })).toBe("point, middle"); expect(markWords({ x: null, y: null, drawing: null })).toBeNull();
    const base = { x: null, y: null, drawing: null, toS: null, answers: [] };
    expect(fixList([{ ...base, atS: 3.24, text: "Name comes in\ntoo late", answers: [{ text: "Will move it", by: "m" }] }, { ...base, atS: 9, toS: 11.5, x: 0.1, y: 0.9, text: "Louder" }, { ...base, atS: null, text: "Love it" }], () => "Mikey"))
      .toBe("1. 0:03.2: Name comes in / too late\n   Mikey answered: Will move it\n2. 0:09.0 to 0:11.5 (point, bottom left): Louder\n3. The whole video: Love it");
    expect(fixList([{ ...base, atS: null, page: 1, text: "Badge" }, { ...base, atS: null, text: "Colours" }], () => "", true)).toBe("1. Picture 2: Badge\n2. All of it: Colours");
  });
});

describe("the frames of a video file", () => {
  /** A tiny real MP4 head: one picture track, with whatever times the test needs. */
  const u32 = (...n: number[]) => n.flatMap((x) => [(x >>> 24) & 255, (x >>> 16) & 255, (x >>> 8) & 255, x & 255]), u16 = (...n: number[]) => n.flatMap((x) => [(x >> 8) & 255, x & 255]), text = (s: string) => [...s].map((c) => c.charCodeAt(0));
  const b = (name: string, ...inside: number[][]) => { const body = inside.flat(); return [...u32(body.length + 8), ...text(name), ...body]; };
  function film(o: { stts: [number, number][]; ctts?: [number, number][]; edit?: [number, number][]; scale?: number; four?: string; turned?: boolean; sound?: boolean; parts?: { sizes: number[]; runs: [number, number][]; chunks: number[]; whole?: number[] } }) {
    const scale = o.scale ?? 30000, long = o.stts.reduce((a, [n, d]) => a + n * d, 0), flat = (l: [number, number][]) => [...u32(0, l.length), ...l.flatMap(([a, c]) => u32(a, c))];
    const matrix = o.turned ? u32(0, 65536, 0, -65536, 0, 0, 0, 0, 0x40000000) : u32(65536, 0, 0, 0, 65536, 0, 0, 0, 0x40000000);
    const track = b("trak", b("tkhd", u32(0, 0, 0, 1, 0, long), u32(0, 0, 0, 0), matrix, u32(1920 * 65536, 1080 * 65536)), o.edit ? b("edts", b("elst", u32(0, o.edit.length), o.edit.flatMap(([d, at]) => u32(d, at, 65536)))) : [],
      b("mdia", b("mdhd", u32(0, 0, 0, scale, long, 0)), b("hdlr", u32(0, 0), text("vide"), u32(0, 0, 0, 0)), b("minf", b("stbl", b("stsd", u32(0, 1), b(o.four ?? "avc1", u32(0, 1, 0, 0, 0, 0), u16(1920, 1080), u32(0, 0), o.parts ? [...Array(42).fill(0), ...b("avcC", [1, 100, 0, 40, 255, 225, 0, 0])] : [])), b("stts", flat(o.stts)), o.ctts ? b("ctts", flat(o.ctts)) : [],
        ...(o.parts ? [b("stsz", u32(0, 0, o.parts.sizes.length, ...o.parts.sizes)), b("stsc", u32(0, o.parts.runs.length), o.parts.runs.flatMap(([a, n]) => u32(a, n, 1))), b("stco", u32(0, o.parts.chunks.length, ...o.parts.chunks)), o.parts.whole ? b("stss", u32(0, o.parts.whole.length, ...o.parts.whole)) : []] : [])))));
    const moov = b("moov", b("mvhd", u32(0, 0, 0, 1000, 0)), track, o.sound ? b("trak", b("mdia", b("hdlr", u32(0, 0), text("soun"), u32(0, 0, 0)))) : []);
    const all = new Uint8Array([...b("ftyp", text("isom"), u32(0)), ...b("mdat", Array(200_000).fill(7)), ...moov]); let read = 0; return { all, bytes: async (from: number, to: number) => { read += to - from; return all.slice(from, to); }, read: () => read };
  }
  const load = async (o: Parameters<typeof film>[0]) => { const f = film(o); return (await readFilm(f.bytes, f.all.length))!; };
  it("reads rate, shape, kind and sound without reading the pictures", async () => {
    const f = film({ stts: [[90, 1001]], sound: true }), r = (await readFilm(f.bytes, f.all.length))!; expect(r).toMatchObject({ fps: 29.97, width: 1920, height: 1080, codec: "h264", sound: true }); expect(r.times!.length).toBe(90); expect(r.seconds).toBeCloseTo(3.003, 3); expect(f.read()).toBeLessThan(110_000);
    expect(await load({ stts: [[60, 500]], four: "hvc1", turned: true })).toMatchObject({ fps: 60, codec: "hevc", width: 1080, height: 1920, sound: false }); expect((await load({ stts: [[50, 1200]] })).fps).toBe(25);
  });
  it("puts pictures in the order they are shown and starts where the edit starts", async () => {
    const f = await load({ stts: [[4, 1000]], ctts: [[1, 1000], [1, 3000], [1, 0], [1, 0]], edit: [[133, 1000]] }), t = [...f.times!]; [0, 1 / 30, 2 / 30, 3 / 30].slice(0, t.length).forEach((x, i) => expect(t[i]).toBeCloseTo(x, 5));
  });
  it("steps exactly one picture at a time, for a steady file and for a phone that wanders", async () => {
    for (const stts of [[[200, 1001]], [[30, 1000], [1, 1900], [40, 700], [10, 1000]]] as [number, number][][]) { const t = (await load({ stts })).times!; let s = middleOf(t, 0); for (let i = 1; i < t.length; i++) { s = middleOf(t, frameOf(t, s) + 1); expect(frameOf(t, s)).toBe(i); } for (let i = t.length - 2; i >= 0; i--) { s = middleOf(t, frameOf(t, s) - 1); expect(frameOf(t, s)).toBe(i); } }
    const t = (await load({ stts: [[30, 1000]] })).times!; expect(frameOf(t, 0)).toBe(0); expect(frameOf(t, 99)).toBe(29); expect(middleOf(t, -5)).toBeCloseTo(1 / 60, 5); expect(middleOf(t, 99)).toBeCloseTo(29.5 / 30, 5);
  });
  it("knows which bytes are one picture, and reads no more than it needs", async () => {
    const parts = { sizes: [900, 10, 20, 30, 40, 50, 800, 60, 70, 80], runs: [[1, 4], [3, 2]] as [number, number][], chunks: [1000, 5000, 9000], whole: [1, 7] }, f = film({ stts: [[10, 15000]], parts }), p = (await readParts(f.bytes, f.all.length))!;
    expect(p.codec).toBe("avc1.640028"); expect([...p.about.slice(0, 4)]).toEqual([1, 100, 0, 40]); expect([...p.from]).toEqual([1000, 1900, 1910, 1930, 5000, 5040, 5090, 5890, 9000, 9070]); expect([...p.whole]).toEqual([1, 0, 0, 0, 0, 0, 1, 0, 0, 0]); expect(p.at[3]).toBeCloseTo(1.5, 5);
    // Exactly this one: from the last whole picture up to it. When one close by will do: the whole one, if it is near enough.
    expect(wayTo(p, 2.5)).toEqual({ first: 0, last: 5 }); expect(wayTo(p, 2.6, 0.6)).toEqual({ first: 6, last: 6 }); expect(wayTo(p, 1.8, 0.4)).toEqual({ first: 0, last: 4 }); expect(wayTo(p, 99, 0.1)).toEqual({ first: 6, last: 9 }); expect(wayTo(p, 0, 1)).toEqual({ first: 0, last: 0 });
    // Every picture stands by itself in a file without that list. Turned, or of another kind: the player has to show it.
    const all = film({ stts: [[10, 15000]], parts: { ...parts, whole: undefined } }); expect([...(await readParts(all.bytes, all.all.length))!.whole]).toEqual(Array(10).fill(1));
    for (const o of [{ turned: true }, { four: "hvc1" }, { parts: undefined }, { parts: { ...parts, sizes: [1, 2] } }, { parts: { ...parts, chunks: [1000] } }]) { const x = film({ stts: [[10, 15000]], parts, ...o }); expect(await readParts(x.bytes, x.all.length)).toBeNull(); }
  });
  it("says nothing about a file it can't read", async () => {
    const no = async (a: number[]) => readFilm(async (x, y) => new Uint8Array(a).slice(x, y), a.length); expect(await no([])).toBeNull(); expect(await no(text("RIFF....WEBPVP8 "))).toBeNull(); expect(await no([...u32(16), ...text("ftypisom"), ...u32(0), ...u32(9999), ...text("moov")])).toBeNull(); expect(await no([...u32(8), ...text("ftyp"), ...u32(3), ...text("mdat")])).toBeNull();
  });
});

describe("who makes the poster and the contact sheet", () => {
  const put = (w: ReturnType<typeof world>, versionId: string, to: "poster" | "sheet") => { const f = w.as(mikey, "file.start", { name: `${to}.jpg`, type: "image/jpeg", bytes: 900, what: { to, versionId } }); w.hub("file.ready", { id: f.id, bytes: 900 }); };
  it("gives the job to one device, and to nobody once they are there", () => {
    const { w, v } = ready(), r = w.upload(claude, v.id), ask = (who = harry, o: { failed?: true; soon?: true } = {}) => w.as(who, "version.shoot", { id: r.id, ...o }), ours = { poster: true, sheet: true, facts: false };
    expect(ask()).toMatchObject(ours); expect(ask(mikey)).toEqual({ wait: 240_000 }); w.clock.now += 60_000; expect(ask()).toEqual({ wait: 180_000 });
    // The first one couldn't read the film: the other may try at once. A device that just went away blocks it for four minutes, no longer.
    expect(ask(harry, { failed: true })).toBeNull(); expect(ask(mikey)).toMatchObject(ours); w.clock.now += 240_000; expect(ask()).toMatchObject(ours); ask(harry, { failed: true });
    // The one who uploaded it has the film at hand, so a minute is plenty.
    expect(ask(mikey, { soon: true })).toMatchObject(ours); expect(ask()).toEqual({ wait: 60_000 }); w.clock.now += 60_000;
    put(w, r.id, "poster"); expect(ask()).toMatchObject({ poster: false, sheet: true }); put(w, r.id, "sheet"); expect(ask()).toBeNull(); w.clock.now += H; expect(ask()).toBeNull();
  });
  it("is for people who may edit, on the website; a static only needs the sheet", () => {
    const { w, v } = ready(), r = w.upload(claude, v.id); expect(() => w.as(viewer, "version.shoot", { id: r.id })).toThrow(/look and leave notes/); expect(() => w.as(claude, "version.shoot", { id: r.id })).toThrow(/on the website/);
    const s = ready("static"), p = pictures(s.w, s.v.id, 3); expect(s.w.as(harry, "version.shoot", { id: p.id })).toMatchObject({ film: false, poster: false, sheet: true, facts: false, urls: { length: 3 } }); expect(w.as(harry, "version.shoot", { id: "r_gone_long_ago" })).toBeNull();
  });
});

describe("which video a file is", () => {
  const V = (id: string, num: number, kind: Candidate["kind"], title: string, changedAt = 0): Candidate => ({ id, num, kind, title, changedAt });
  const all = [V("a", 47, "short", "Where are they now: Real Madrid 2018"), V("b", 48, "short", "Guess the player from 3 clubs"), V("c", 14, "long", "What if you were born as Ronaldo?"), V("d", 47, "long", "The Football Iceberg, part 1"), V("e", 9, "static", "Combined XI: Arsenal and City"), V("f", 442, "short", "Why keepers wear gloves now"), V("g", 50, "short", "Ronaldo or Messi: 10 questions")];
  it.each([
    ["047.mp4", 47, null, ""], ["047 - Where are they now - v2.mp4", 47, 2, "Where are they now"], ["v2_Real Madrid_final.mov", null, 2, "Real Madrid"], ["KIB_047_real-madrid_v03 (1).mp4", 47, 3, "real-madrid"], ["short 47 v3.mp4", 47, 3, ""], ["7 - Goals of the week.mp4", 7, null, "Goals of the week"],
    ["keepers gloves FINAL 2.mp4", null, null, "keepers gloves"], ["Real Madrid_final2.mov", null, null, "Real Madrid"], ["Top 10 edit 3.mp4", null, null, "Top 10"], ["Champions League Final 2.mp4", null, null, "Champions League Final 2"],
    ["7-1 Brazil Germany.mp4", null, null, "7-1 Brazil Germany"], ["2018 where are they now.mp4", null, null, "2018 where are they now"], ["10 greatest goals.mp4", null, null, "10 greatest goals"], ["IMG_2034.MOV", null, null, ""], ["Screen Recording 2026-12-25 at 10.31.22.mov", null, null, ""], ["Guess the player FINAL FINAL 1080x1920 60fps.mp4", null, null, "Guess the player"],
    ["#12 born as ronaldo.mp4", 12, null, "born as ronaldo"], ["born as ronaldo version 4.mp4", null, 4, "born as ronaldo"], ["3a7d1f2e-9b1c-4c55-8a11-1c2d3e4f5a6b.mp4", null, null, ""], ["Mbappé penalty.mp4", null, null, "Mbappé penalty"],
  ] as const)("reads %s", (file, num, version, title) => { expect(readName(file)).toMatchObject({ num, version, title }); });
  it("finds it by number, by words, and asks when it isn't sure", () => {
    const at = (n: string, k: Candidate["kind"] | null = null) => { const r = whichVideo(n, all, k); return [r.id, r.sure]; };
    expect(at("048 v2.mp4", "short")).toEqual(["b", true]); expect(at("047.mp4", "short")).toEqual(["a", true]); expect(at("047.mp4", "long")).toEqual(["d", true]); expect(at("047.mp4")).toEqual(["a", false]); expect(whichVideo("047.mp4", all)).toMatchObject({ sure: false, maybe: ["a", "d"], why: "There is a short 047 and a long video 047." }); expect(whichVideo("009.mp4", all, "short")).toMatchObject({ id: null, why: "There is no short 009 yet." });
    expect(at("v2_Real Madrid_final.mov", "short")[0]).toBe("a"); expect(at("Guess the player from 3 clubs v3.mp4", "short")).toEqual(["b", true]); expect(at("born as Ronaldo.mp4", "long")).toEqual(["c", true]); expect(at("combined xi arsenal city.png", "static")).toEqual(["e", true]);
    expect(at("442 guess the player from 3 clubs.mp4", "short")).toEqual(["b", false]); expect(at("IMG_2034.MOV", "short")).toEqual([null, false]); expect(at("holiday in spain.mp4", "short")).toEqual([null, false]); expect(at("999.mp4", "short")).toEqual([null, false]); expect(at("047.png", "static")[0]).toBeNull();
  });
  describe("when the number and the title in a name disagree", () => {
    const real = [V("s1", 1, "short", "The Haaland Paradox"), V("l1", 1, "long", "The Haaland Paradox"), V("l2", 2, "long", "What If You Were Born as Cristiano Ronaldo"), V("s2", 2, "short", "UCL Top Scorers Race"), V("s11", 11, "short", "Premier League Relegation (Man United)"), V("s12", 12, "short", "Premier League Relegation (Arsenal)"), V("s13", 13, "short", "Premier League Relegation (Liverpool)"), V("s15", 15, "short", "La Liga Relegation"), V("s22", 22, "short", "Premier League Saudi Takeover"), V("s23", 23, "short", "Championship Promoted"), V("s24", 24, "short", "Premier League Winner"), V("s25", 25, "short", "Champions League Winner")];
    const go = (n: string, k: Candidate["kind"] | null = "short") => whichVideo(n, real, k);
    it("never takes a whole series numbered 023 for short 023: the guess is shown, a person decides", () => {
      for (const t of ["The Footballer Who Never Played", "The Boots Nobody Wanted", "Four Goals in One Half"]) { const r = go(`023 - ${t} - Short - v1 - 9x16.mp4`); expect(r).toMatchObject({ num: 23, kind: "short", version: 1, title: t, id: "s23", sure: false, maybe: ["s23"] }); expect(r.why).toBe('The name says 023, but 023 is "Championship Promoted".'); }
      expect(go("022 - The Keeper Who Froze - v2.mp4")).toMatchObject({ id: "s22", sure: false, title: "The Keeper Who Froze", version: 2, why: 'The name says 022, but 022 is "Premier League Saudi Takeover".' });
    });
    it("asks too when a video got a new title and its files kept the old one", () => { expect(whichVideo("008 - The Slip, Part 2 - Long - v7.mp4", [V("l8", 8, "long", "Why Is Bellingham Always On The Floor?")], "long")).toMatchObject({ id: "l8", sure: false, title: "The Slip, Part 2", version: 7 }); });
    it("lets the title settle it when two videos carry the number", () => {
      const two = [V("a", 23, "short", "Red Card Rules"), V("b", 23, "short", "Who Invented The Offside Trap"), V("c", 8, "short", "The Slip"), V("d", 8, "long", "The Slip, Part 2")];
      expect(whichVideo("023 - Red Card Rules - Short - v2.mp4", two, "short")).toMatchObject({ id: "a", sure: true }); expect(whichVideo("008 - The Slip.mp4", two)).toMatchObject({ id: "c", sure: true }); expect(whichVideo("008 - The Slip, Part 2.mp4", two)).toMatchObject({ id: "d", sure: true });
      expect(whichVideo("001 - The Haaland Paradox.mp4", real)).toMatchObject({ sure: false, maybe: ["s1", "l1"], why: "There is a short 001 and a long video 001." });
    });
    it("asks when number and title fit a video of another format, and says what is odd", () => {
      const one = [V("s", 1, "short", "Where are they now: Real Madrid 2018"), V("l", 1, "long", "What if you were born as Ronaldo?")], name = "001 Where are they now Real Madrid 2018 v1.mp4";
      expect(whichVideo(name, one, "short")).toMatchObject({ id: "s", sure: true }); expect(whichVideo(name, one)).toMatchObject({ id: "s", sure: true });
      expect(whichVideo(name, one, "long")).toMatchObject({ id: "s", sure: false, maybe: ["s", "l"], why: 'The name fits 001 "Where are they now: Real Madrid 2018", but that is a short and this file is wide.' });
      expect(whichVideo("001 - Where are they now Real Madrid 2018 - Long - v1.mp4", one, "short").why).toBe('The name fits 001 "Where are they now: Real Madrid 2018", but that is a short and the name says long video.');
    });
    it("doesn't take one plain word for a title", () => {
      const all = [V("a", 1, "short", "Where are they now: Real Madrid 2018"), V("b", 2, "short", "What if Messi had stayed?"), V("c", 3, "short", "Who am I?")];
      for (const f of ["where.mp4", "what if.mp4", "who.mp4"]) expect(whichVideo(f, all, "short"), f).toMatchObject({ id: null, sure: false, maybe: [] });
      expect(whichVideo("who am i v2.mp4", all, "short")).toMatchObject({ id: "c", sure: true }); expect(whichVideo("madrid.mp4", all, "short")).toMatchObject({ id: "a", sure: false });
    });
    it("offers nothing that only shares words every title has", () => { expect(whichVideo("003 - The Footballer Who Never Played - v1.mp4", [V("a", 3, "short", "The slip that cost the title"), V("b", 7, "short", "Penalty kings: who never misses")], "short").maybe).toEqual(["a"]); expect(fit("What if you were born as Cristiano", "What if you were born as Messi").how).toBe("near"); });
    it("goes by the title when it belongs to another video, and still asks", () => {
      expect(go("011 - Premier League Relegation (Arsenal) - v1.mp4")).toMatchObject({ id: "s12", sure: false, maybe: ["s12", "s11"], why: "The name says 011, but this title is 012." });
      expect(go("999 - Championship Promoted.mp4")).toMatchObject({ id: "s23", sure: false, why: "The name says 999, but this title is 023." });
      expect(go("002 - What If You Were Born as Cristiano Ronaldo - v1.mp4")).toMatchObject({ id: "l2", sure: false, maybe: ["l2", "s2"] });
    });
    it("knows the older long names, with a hook, a shape and a platform", () => {
      expect(go("001 - The Haaland Paradox - Short - Clock hook - v3 - 9x16.mp4")).toMatchObject({ id: "s1", sure: true, title: "The Haaland Paradox", more: "Clock hook", version: 3, only: null });
      const fb = go("001 - The Haaland Paradox - Short - Clock hook - v1 - FB.mp4"); expect(fb).toMatchObject({ id: "s1", sure: true, version: 1, only: "Facebook" }); expect(noteFrom(fb)).toBe("Clock hook, for Facebook only");
      expect(go("024 - Premier League Winner - v1 - FB.mp4")).toMatchObject({ id: "s24", sure: true, only: "Facebook", more: "" }); expect(noteFrom(go("024 - Premier League Winner - v1 - FB.mp4"))).toBe("For Facebook only"); expect(noteFrom(go("024 - Premier League Winner - v1.mp4"))).toBe("");
      expect(readName("006 - Our Followers - The Last To Stay Wins - Short - IG - v1 - 9x16.mp4")).toMatchObject({ num: 6, title: "Our Followers - The Last To Stay Wins", only: "Instagram", kind: "short", version: 1 });
      expect(go("001 - The Haaland Paradox - Long - v2 - 16x9.mp4", "long")).toMatchObject({ id: "l1", sure: true }); expect(go("v43 The Haaland Paradox (001).mp4", "long")).toMatchObject({ id: "l1", sure: true, version: null });
    });
    it("reads a name with no number at all by its title only", () => {
      expect(go("Championship Promoted - v2.mp4")).toMatchObject({ num: null, id: "s23", sure: true, version: 2 }); expect(go("premier league winner final 1080p.mp4")).toMatchObject({ id: "s24", sure: true });
      expect(go("The Footballer Who Never Played.mp4")).toMatchObject({ num: null, id: null, sure: false, maybe: [], title: "The Footballer Who Never Played", why: "No video here has this title yet." });
      expect(go("Premier League Relegation.mp4")).toMatchObject({ sure: false, why: "The name fits more than one video." }); expect(go("The Haaland Paradox.mp4", null)).toMatchObject({ sure: false, maybe: ["s1", "l1"] });
    });
    it("doesn't take one title for another that differs in the word that matters", () => {
      expect(go("La Liga Winner - v1.mp4")).toMatchObject({ id: "s15", sure: false }); expect(go("015 - La Liga Winner - v1.mp4")).toMatchObject({ id: "s15", sure: false }); expect(go("025 - Champions League Final - v1.mp4")).toMatchObject({ id: "s25", sure: false });
      expect(fit("La Liga Winner", "La Liga Relegation").how).toBe("near"); expect(fit("10 questions about Messi", "5 questions about Messi").how).toBe("near"); expect(fit("Worlds best 20 teams", "World's Best 20 Teams").how).toBe("same"); expect(fit("Haland Paradox", "The Haaland Paradox").how).toBe("same"); expect(fit("Born as Ronaldo", "What if you were born as Ronaldo?").how).toBe("inside"); expect(fit("The Slip", "The Slip, Part 2").how).toBe("inside");
    });
    it("lets a picture match a video of any format when nobody says it is a static (a cover)", () => { expect(whichVideo("023 - Championship Promoted.png", real)).toMatchObject({ id: "s23", sure: true }); expect(whichVideo("023 - Championship Promoted.png", real, "static")).toMatchObject({ id: null, sure: false }); });
    it("keeps every word of a title in a well-formed name", () => { expect(readName("053 - A Brand New One - v1.mp4").title).toBe("A Brand New One"); expect(readName("Champions League Final.mp4").title).toBe("Champions League Final"); expect(readName("047_RealMadrid_v2_FB.mp4")).toMatchObject({ title: "Real Madrid", only: "Facebook", version: 2 }); });
    it("puts several files for one video in the order of their names, whatever lies between them", () => {
      const row = (id: number, to: string | null, version: number | null) => ({ id, to, read: { version } }), rows = [row(1, "a", 8), row(2, "b", null), row(3, "a", 7), row(4, null, 3), row(5, "a", null)];
      expect(inTurn(rows).map((r) => r.id)).toEqual([3, 2, 1, 4, 5]); expect([...versionsOf(rows, (id) => (id === "a" ? 6 : 2))]).toEqual([[3, 7], [2, 3], [1, 8], [4, 3], [5, 9]]);
      expect(versionsOf([row(1, "a", 2)], () => 5).get(1)).toBe(6); expect(versionsOf([row(1, null, null)], () => 0).get(1)).toBe(1);
    });
    it("says when a file looks old, or is for one platform only", () => {
      expect(aboutName(readName("a title - v2.mp4"), 3)).toEqual(["Its name says version 2, but version 3 is already here."]); expect(aboutName(readName("a title - v4.mp4"), 3)).toEqual([]); expect(aboutName(readName("a title.mp4"), 3)).toEqual([]);
      expect(aboutName(readName("a title - v1 - FB.mp4"), 3)).toEqual(["It is for Facebook only, its name says. Once approved, new posts everywhere would use it."]);
    });
  });
  it("puts pictures in the order a person would", () => { expect(inOrder(["10.png", "2.png", "1.png"].map((name) => ({ name }))).map((f) => f.name)).toEqual(["1.png", "2.png", "10.png"]); });
  it("says what will matter later, only when it is true", () => {
    const f = { name: "a.mp4", type: "video/mp4", bytes: 40e6, seconds: 40, width: 1080, height: 1920, codec: "h264", sound: true }; expect(worries(f, "short")).toEqual([]); expect(worries({ ...f, width: 1920, height: 1080 }, "long")).toEqual([]); expect(worries({ ...f, seconds: null, width: null, height: null, codec: null, sound: null }, "short")).toEqual([]);
    expect(worries({ ...f, seconds: 204 }, "short")[0]).toMatch(/3:24 long.*3:00/); expect(worries({ ...f, width: 1920, height: 1080 }, "short")[0]).toMatch(/wide/); expect(worries({ ...f, codec: "hevc", name: "IMG_1.MOV" }, "short")[0]).toMatch(/iPhone/); expect(worries({ ...f, name: "a.mkv" }, "short")[0]).toMatch(/\.mkv/); expect(worries({ ...f, sound: false }, "short")).toEqual(["There is no sound in it."]); expect(worries({ ...f, bytes: 400 * 1024 ** 2 }, "short")[0]).toMatch(/300 MB/);
    expect(wrongFile(f, "static")).toMatch(/needs a picture/); expect(wrongFile({ ...f, name: "a.png", type: "image/png" }, "short")).toMatch(/video file/); expect(wrongFile({ ...f, name: "a.zip", type: "application/zip" }, "short")).toMatch(/isn't a video/); expect(wrongFile({ ...f, name: "a.mov", type: "" }, "long")).toBeNull();
  });
});

describe("where the cards of the library go", () => {
  const o = { least: 200, under: 100, gap: [20, 20] as [number, number] }, rowsOf = (l: ReturnType<typeof layOut>) => l.places.reduce<number[][]>((a, p, i) => { (a[p.row] ??= []).push(i); return a; }, []);
  it("gives a wide one two places and fills a hole with the next narrow one, and forgets nobody", () => {
    // 1080 wide: five columns of 200. The wide one, number 4, doesn't fit in the last place, so number 5 goes there.
    const l = layOut([false, false, false, false, true, false, false], 1080, o); expect(rowsOf(l)).toEqual([[0, 1, 2, 3, 5], [4, 6]]);
    expect(l.places[5]).toEqual({ row: 0, x: 880, w: 200 }); expect(l.places[4]).toEqual({ row: 1, x: 0, w: 420 }); expect(l.places[6]).toEqual({ row: 1, x: 440, w: 200 });
    expect(l.tops).toEqual([0, 370]); expect(l.pics).toEqual([250, 250]); expect(l.high).toBe(720); expect(l.unders).toEqual([100, 100]); expect(layOut([], 1080, o)).toEqual({ places: [], tops: [], pics: [], unders: [], high: 0 });
    for (const width of [300, 358, 700, 1140, 2000]) { const many = layOut(Array.from({ length: 500 }, (_, i) => i % 7 === 3), width, o); for (const p of many.places) { expect(p.x + p.w).toBeLessThanOrEqual(width + 0.01); expect(p.row).toBeLessThan(many.tops.length); } }
  });
  it("gives a wide one the whole width of a phone, in its own shape", () => { const l = layOut([false, false, true, false], 356, { ...o, gap: [12, 18] }); expect(rowsOf(l)).toEqual([[0, 1], [2], [3]]); expect(l.places[2]).toEqual({ row: 1, x: 0, w: 356 }); expect(l.pics[1]).toBeCloseTo(200.25); expect(l.pics[0]).toBeCloseTo(215); });
  it("makes a row as high as its longest words, and no higher", () => {
    // Two next to each other. Only the third card has a title of two lines, so only its row grows.
    const seen: [number, number][] = [], l = layOut([false, false, false, false, false], 420, { ...o, under: (i, w) => { seen.push([i, w]); return i === 2 ? 120 : 98; } });
    expect(rowsOf(l)).toEqual([[0, 1], [2, 3], [4]]); expect(l.unders).toEqual([98, 120, 98]); expect(l.tops).toEqual([0, 368, 758]); expect(l.high).toBe(1106); expect(seen).toEqual([0, 1, 2, 3, 4].map((i) => [i, 200]));
  });
  it("counts the lines of a title, rather one too many", () => { expect([linesOf("", 200), linesOf("Barcelona 2015", 200), linesOf("Barcelona 2015 Where Are They Now", 200), linesOf("x".repeat(400), 200), linesOf("x".repeat(400), 200, 9, 3), linesOf("anything", 0)]).toEqual([1, 1, 2, 2, 3, 2]); });
  it("knows which rows are near the screen", () => { const l = layOut(Array.from({ length: 50 }, () => false), 1080, o); expect(l.tops.length).toBe(10); expect(rowsIn(l, -500, 300)).toEqual([0, 0]); expect(rowsIn(l, 400, 1200)).toEqual([1, 3]); expect(rowsIn(l, 99999, 199999)).toEqual([9, 9]); expect(rowsIn(layOut([], 1080, o), 0, 900)).toEqual([0, 0]); });
});

describe("versions and the library", () => {
  it("keeps the number in the name when it is higher than what is here, and never goes back", () => {
    const { w, v } = ready(), up = (n?: number) => { const f = w.as(harry, "file.start", { name: "a.mp4", type: "video/mp4", what: { to: "version", videoId: v.id, ...(n ? { n } : {}) } }); return w.hub("file.ready", { id: f.id, bytes: 5 }).version!.n; };
    expect(up(3)).toBe(3); expect(up()).toBe(4); expect(up(2)).toBe(5); expect(up(9)).toBe(9); expect(() => up(200)).toThrow();
  });
  const fill = () => { const w = world(), a = w.as(harry, "video.create", { title: "Real Madrid" }), b = w.as(harry, "video.create", { title: "Born as Ronaldo", kind: "long" }); w.upload(mikey, a.id); w.clock.now += H; const a2 = w.upload(claude, a.id); w.clock.now += 24 * H; const b1 = w.upload(harry, b.id); return { w, a, b, a2, b1 }; };
  it("lists every file, newest first, with who and from where", () => {
    const { w, a2, b1 } = fill(), l = w.as(viewer, "library.list", {}); expect(l.map((r) => [r.video.title, r.n, r.by, r.label, r.video.isLatest])).toEqual([["Born as Ronaldo", 1, "u_harry", null, true], ["Real Madrid", 2, "u_mikey", "Mikey's Claude", true], ["Real Madrid", 1, "u_mikey", null, false]]); expect([a2.n, b1.n]).toEqual([2, 1]);
  });
  it("filters by newest, waiting, approved, day, person and words", () => {
    const { w, a2 } = fill(), got = (f: object) => w.as(harry, "library.list", f).map((r) => `${r.video.title} ${r.n}`);
    expect(got({ newest: true })).toEqual(["Born as Ronaldo 1", "Real Madrid 2"]); w.as(harry, "version.approve", { id: a2.id }); expect(got({ approved: true })).toEqual(["Real Madrid 2"]); expect(got({ waiting: true })).toEqual(["Born as Ronaldo 1"]);
    expect(got({ from: "2026-12-29" })).toEqual(["Born as Ronaldo 1"]); expect(got({ to: "2026-12-28" })).toEqual(["Real Madrid 2", "Real Madrid 1"]); expect(got({ by: "Harry" })).toEqual(["Born as Ronaldo 1"]); expect(got({ q: "madrid" })).toHaveLength(2); expect(got({ kind: "long" })).toEqual(["Born as Ronaldo 1"]);
  });
  it("comes in pages that never skip or repeat, even for files from the same second", () => {
    const { w, v } = ready(); for (let i = 0; i < 25; i++) w.upload(mikey, v.id); const seen: number[] = []; let before: string | undefined;
    for (;;) { const l = w.as(harry, "library.list", { limit: 10, ...(before ? { before } : {}) }); if (!l.length) break; seen.push(...l.map((r) => r.n)); before = l.at(-1)!.id; } expect(new Set(seen).size).toBe(25); expect(seen).toHaveLength(25);
  });
  it("keeps a scheduled post on the version it got its yes for when a newer one is approved", () => {
    const { w, v } = ready(), one = w.upload(mikey, v.id); w.as(harry, "account.add", { platform: "practice", name: "Practice" }); const p = w.as(harry, "post.prepare", { videoId: v.id, at: START + 8 * H, accounts: [{ accountId: w.as(harry, "accounts.list", {}).accounts[0]!.id }] }); w.as(harry, "post.approve", { id: p.id });
    const two = w.upload(claude, v.id); w.as(harry, "version.approve", { id: two.id }); const g = w.as(harry, "video.get", { id: v.id }); expect(g.video.approved?.n).toBe(2); expect(g.posts[0]).toMatchObject({ state: "approved", version: { n: 1 } });
    expect(() => w.as(harry, "version.unapprove", { id: one.id })).toThrow(/on its way/); expect(() => w.as(harry, "version.remove", { id: one.id })).toThrow(/used in a post/);
    expect(w.as(harry, "post.version", { id: p.id, versionId: two.id })).toMatchObject({ state: "approved", version: { n: 2 } }); w.as(harry, "version.remove", { id: one.id }); expect(w.as(harry, "video.get", { id: v.id }).versions.map((r) => r.n)).toEqual([2]);
  });
  it("a post says so when a newer version came in than the one it sends, and that version waits for a look again", () => {
    const { w, v } = ready(); w.upload(mikey, v.id); w.as(harry, "account.add", { platform: "practice", name: "Practice" }); const accounts = [{ accountId: w.as(harry, "accounts.list", {}).accounts[0]!.id }];
    const p = w.as(harry, "post.prepare", { videoId: v.id, at: START + 8 * H, accounts }), now = () => w.as(harry, "post.get", { id: p.id }), review = () => w.as(harry, "today", {}).toReview.map((x) => x.latest!.n); expect(now().newer).toBeNull(); expect(review()).toEqual([]);
    // Waiting for a yes: it moves along by itself once somebody approves the new one.
    w.clock.now += H; const two = w.upload(claude, v.id); expect(now()).toMatchObject({ version: { n: 1 }, newer: { id: two.id, n: 2, approved: false, takes: true, by: "u_mikey", via: "claude", label: "Mikey's Claude", at: w.clock.now } });
    w.as(harry, "version.approve", { id: two.id }); expect(now()).toMatchObject({ version: { n: 2 }, newer: null }); expect(review()).toEqual([]);
    // It has its yes: it stays on what was approved, whatever comes in, and the new one is not forgotten because the video is booked.
    w.as(harry, "post.approve", { id: p.id }); expect(w.as(harry, "video.get", { id: v.id }).video.stage).toBe("scheduled"); const three = w.upload(mikey, v.id); expect(now()).toMatchObject({ state: "approved", version: { n: 2 }, newer: { n: 3, approved: false, takes: false } }); expect(review()).toEqual([3]);
    expect(w.as(harry, "today", {}).next[0]).toMatchObject({ id: p.id, newer: { n: 3 } }); expect(w.as(harry, "calendar.range", { from: "2026-12-28", to: "2026-12-28" }).posts[0]).toMatchObject({ newer: { n: 3 } });
    w.as(harry, "version.approve", { id: three.id }); expect(now()).toMatchObject({ version: { n: 2 }, newer: { n: 3, approved: true, takes: false } }); expect(review()).toEqual([]); w.as(harry, "post.version", { id: p.id, versionId: three.id }); expect(now()).toMatchObject({ version: { n: 3 }, newer: null });
    // Out: there is nothing left to change, but a cut that comes in after that still waits for a look.
    const t = now().targets[0]!; w.db.run("UPDATE targets SET state='done', doneAt=? WHERE id=?", w.clock.now, t.id); w.db.run("UPDATE posts SET state='done' WHERE id=?", p.id); w.db.run("UPDATE videos SET stage='posted', stageAt=? WHERE id=?", w.clock.now, v.id); expect(review()).toEqual([]);
    w.clock.now += H; w.upload(mikey, v.id); expect(now().newer).toBeNull(); expect(review()).toEqual([4]);
  });
  describe("saying yes to many at once", () => {
    const many = (n: number) => { const w = world(), vs = Array.from({ length: n }, (_, i) => { const v = w.as(harry, "video.create", { title: `Copied ${i + 1}` }); return { v, r: w.upload(mikey, v.id) }; }); return { w, vs, ids: vs.map((x) => x.r.id) }; };
    const lines = (w: ReturnType<typeof world>) => w.as(harry, "events.list", { kinds: ["version_approved"] }).map((e) => e.text);
    it("records who said yes and when for each one, and makes one line of news", () => {
      const { w, vs, ids } = many(60); w.clock.now += H; const at = w.clock.now; expect(w.as(harry, "version.approveMany", { ids })).toEqual({ changed: ids, kept: [] });
      for (const x of vs) expect(w.as(harry, "video.get", { id: x.v.id }).versions[0]).toMatchObject({ approvedBy: "u_harry", approvedAt: at, approvedVia: "on the site, with others" });
      expect(w.as(harry, "library.list", { waiting: true })).toEqual([]); expect(w.as(harry, "videos.list", {}).every((v) => v.approved?.n === 1)).toBe(true); expect(lines(w)).toEqual(["60 videos: 001 Copied 1, 002 Copied 2, 003 Copied 3, 004 Copied 4, 005 Copied 5 and 55 more"]);
    });
    it("only says yes to what was on the screen: not to a newer version, and not to the old one it replaced", () => {
      const { w, vs, ids } = many(3), newer = w.upload(claude, vs[1]!.v.id); w.as(harry, "version.remove", { id: ids[2]! });
      expect(w.as(harry, "version.approveMany", { ids: [...ids, ids[0]!] })).toEqual({ changed: [ids[0]], kept: [{ id: ids[1], name: "002 Copied 2", why: "just got a newer version" }, { id: ids[2], name: "One of them", why: "is gone" }] });
      const v = w.as(harry, "video.get", { id: vs[1]!.v.id }); expect(v.video.approved).toBeNull(); expect(v.versions.find((r) => r.id === newer.id)?.approvedAt).toBeNull(); expect(lines(w)).toEqual(["001 Copied 1, version 1"]);
    });
    it("leaves an earlier yes with the person who said it", () => { const { w, vs, ids } = many(2); w.as(harry, "version.approve", { id: ids[0]! }); w.clock.now += H; expect(w.as(harry, "version.approveMany", { ids }).changed).toEqual([ids[1]]); expect(w.as(harry, "video.get", { id: vs[0]!.v.id }).versions[0]!.approvedVia).toBe("on the site"); });
    it("is only for a person on the site who may approve", () => { const { w, ids } = many(1); expect(() => w.as(claude, "version.approveMany", { ids })).toThrow(/Only a person/); expect(() => w.as(viewer, "version.approveMany", { ids })).toThrow(); expect(() => w.as(harry, "version.approveMany", { ids: [] })).toThrow(); });
  });
});

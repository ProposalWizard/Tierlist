import { describe, expect, it } from "vitest";
import { around, boardText, holds, inOrder, layOut, mergeWords, near, noteHeight, numbered, placeIn, type Rect } from "../shared/board";
import type { BoardItem } from "../shared/types";
import { claude, harry, mikey, viewer, world } from "./world";

const it_ = (o: Partial<BoardItem>): BoardItem => ({ id: "x", boardId: "b", kind: "note", x: 0, y: 0, w: 200, h: 100, z: 0, data: {}, by: "p", changedAt: 0, goneAt: null, ...o });
const note = (id: string, x: number, y: number, text = id, o: Partial<BoardItem> = {}) => it_({ id, x, y, data: { text }, ...o });
const box = (id: string, x: number, y: number, w: number, h: number) => it_({ id, kind: "box", x, y, w, h, data: { text: id } });
const ids = () => { let n = 0; return () => `new${n++}`; };
const order = (l: BoardItem[]) => numbered(l).map((x) => x.item.id).join(" ");
/** Nothing new lies over anything that was there or over another new thing, except a box around it. */
function clear(was: BoardItem[], add: { id: string; kind: string }[]) {
  const rects = [...was.filter((i) => i.kind !== "box" && i.kind !== "arrow"), ...add.filter((a) => a.kind !== "arrow")] as unknown as (Rect & { id: string })[];
  for (const a of rects) for (const b of rects) if (a !== b && near(a, b)) throw new Error(`${a.id} lies over ${b.id}`);
}

describe("a whiteboard as words", () => {
  it("reads rows left to right, columns one after the other, and boxes with what is inside them", () => {
    expect(order([note("d", 220, 120), note("c", 0, 125), note("b", 220, 5), note("a", 0, 0)])).toBe("a b c d");
    // three tall columns with wide lanes between them: each column is read to its end first
    const cols = [0, 1, 2].flatMap((c) => [0, 1, 2].map((r) => note(`${"abc"[c]}${r}`, c * 300, r * 116 + c * 7))); expect(order(cols)).toBe("a0 a1 a2 b0 b1 b2 c0 c1 c2");
    const boxed = [note("out", 900, 0), note("two", 330, 60), note("one", 20, 60), note("one2", 20, 180), box("Payoff", 310, 0, 280, 320), box("Hook", 0, 0, 280, 320)];
    expect(boardText(boxed)).toBe("1. Box: Hook\n   2. Note: one\n   3. Note: one2\n4. Box: Payoff\n   5. Note: two\n6. Note: out");
  });
  it("names the examples and our videos, keeps the lines of a long note, and says what the arrows join", () => {
    const l = [note("a", 0, 0, "Hook\n- goal first\n\n- no intro", { data: { text: "Hook\n- goal first\n\n- no intro", colour: "yellow" } }), it_({ id: "e", kind: "video", x: 300, data: { swipeId: "w1", text: "copy the pace" } }), it_({ id: "p", kind: "image", x: 600, data: { fileId: "f1", name: "kit.png", text: "the red one" } }), it_({ id: "v", kind: "video", x: 900, data: { videoId: "v1" } }),
      it_({ id: "z", kind: "arrow", data: { from: [0, 0], to: [9, 9], fromId: "e", toId: "p", text: "same\nidea" } }), it_({ id: "y", kind: "arrow", data: { from: [0, 0], to: [9, 9], fromId: "a", toId: "e" } }), it_({ id: "q", kind: "pen", data: { points: [0, 0, 5, 5] } })];
    expect(boardText(l, { w1: "The Slip (TikTok)", v1: "014 Kits" })).toBe("1. Note (yellow): Hook\n   - goal first\n   - no intro\n2. Example: The Slip (TikTok) · copy the pace\n3. Picture: kit.png · the red one\n4. Our video: 014 Kits\n\nArrows:\n1 → 2\n2 → 3 (same idea)\n\nDrawn by hand: 1 line.");
    expect(boardText([])).toBe("The whiteboard is empty."); expect(boardText([note("g", 0, 0, "gone", { goneAt: 5 })])).toBe("The whiteboard is empty.");
  });
  it("never loses a thing, however they lie over each other, and is quick with thousands", () => {
    let s = 7; const r = (m: number) => { s = (s * 16807) % 2147483647; return s % m; }, mess = Array.from({ length: 3000 }, (_, i) => note(`n${i}`, r(9000), r(6000), "x", { w: 80 + r(300), h: 40 + r(200) })), t = performance.now();
    expect(new Set(inOrder(mess).map((m) => m.id)).size).toBe(3000); expect(performance.now() - t).toBeLessThan(1500);
    expect(order([note("b", 10, 10), note("a", 0, 0), note("c", 20, 60)])).toBe("a b c");
  });
});

describe("words from a chat find a free place", () => {
  const big = "One name is one beat of the music, and every beat shows the same thing in the same place so nobody has to look for it. ".repeat(3);
  it("lays plain lines in rows and never over each other, on an empty whiteboard and a full one", () => {
    const lines = Array.from({ length: 14 }, (_, i) => ({ text: i % 3 ? `Idea ${i}` : big })), a = layOut([], lines, ids()); expect(a.add).toHaveLength(14); clear([], a.add);
    const was = [note("a", -500, -300), box("Hook", 0, 0, 600, 400), note("in", 20, 60), it_({ id: "p", kind: "image", x: 700, y: 20, w: 400, h: 700 })], b = layOut(was, lines, ids()); clear(was, b.add); expect(b.grow).toEqual([]);
    const all = around(was)!; for (const n of b.add) expect(near(n, all)).toBe(false);
  });
  it("puts a line under a note, inside a box, and under an earlier line, by words or by number", () => {
    const was = [note("a", 0, 0, "Hook"), note("b", 0, 120, "in the way"), box("Beats", 300, 0, 260, 300)], r = layOut(was, [{ text: "first", under: "hook" }, { text: "second", under: "Hook" }, { text: "in the box", under: "Beats" }, { text: "Payoff", colour: "green" }, { text: "under payoff", under: "Payoff" }, { text: "by number", under: "3" }], ids());
    clear(was, r.add); const at = (t: string) => r.add.find((x) => (x.data as { text?: string }).text === t)!;
    expect(at("first").x).toBe(0); expect(at("first").y).toBeGreaterThan(220); expect(at("second").y).toBeGreaterThan(at("first").y); expect(holds(was[2]!, at("in the box"))).toBe(true);
    expect(at("under payoff").x).toBe(at("Payoff").x); expect(at("under payoff").y).toBeGreaterThan(at("Payoff").y); expect(at("Payoff").data).toEqual({ text: "Payoff", colour: "green" }); expect(numbered(was)[2]!.item.id).toBe("Beats"); expect(holds(was[2]!, at("by number"))).toBe(true);
    expect(() => layOut(was, [{ text: "x", under: "Nowhere" }], ids())).toThrow('There is nothing called "Nowhere" on this whiteboard.');
  });
  it("lets a full box grow, and when it can't, uses a free place and an arrow", () => {
    const b = box("Beats", 0, 0, 260, 200), full = [b, note("a", 20, 46, "a", { w: 220, h: 130 })], g = layOut(full, [{ text: "one more", under: "Beats" }], ids());
    expect(g.grow).toHaveLength(1); expect(holds({ ...b, h: g.grow[0]!.h }, g.add[0]!)).toBe(true); clear(full, g.add);
    const shut = [...full, note("below", 0, 215)], s = layOut(shut, [{ text: "one more", under: "Beats" }], ids()); expect(s.grow).toEqual([]); clear(shut, s.add); expect(s.add.find((x) => x.kind === "arrow")!.data).toMatchObject({ fromId: "Beats", toId: "new0" }); expect(near(s.add.find((x) => x.kind === "note")!, b)).toBe(false);
  });
  it("guesses a taller note for more words", () => { expect(noteHeight("Hi")).toBe(72); expect(noteHeight(big)).toBeGreaterThan(300); expect(noteHeight("a\nb\nc\nd\ne")).toBeGreaterThan(noteHeight("a\nb")); expect(noteHeight("w".repeat(400))).toBeGreaterThan(300); });
});

describe("two people in one note", () => {
  it("keeps both changes", () => {
    expect(mergeWords("Hook", "Hook first", "The Hook")).toBe("The Hook first"); expect(mergeWords("one two three", "one 2 three", "one two 3")).toBe("one 2 3");
    expect(mergeWords("", "aaa", "bbb")).toBe("aaa\nbbb"); expect(mergeWords("Hello", "Hello world", "Hello there")).toBe("Hello world there"); expect(mergeWords("same", "same", "mine")).toBe("mine"); expect(mergeWords("same", "theirs", "same")).toBe("theirs");
    expect(mergeWords("abc", "", "abcd")).toContain("d");
  });
  it("keeps the cursor where it was in the words", () => { expect(placeIn("The end", "The very end", 7)).toBe(12); expect(placeIn("The end", "The end now", 3)).toBe(3); });
});

describe("the rules", () => {
  const ready = () => { const w = world(), v = w.as(harry, "video.create", { title: "Where are they now" }), b = w.as(harry, "board.open", { videoId: v.id }); return { w, v, b }; };
  it("answers with only what changed, and what went, since a moment", () => {
    const { w, b } = ready(), [a, c] = w.as(harry, "board.put", { boardId: b.id, items: [{ kind: "note", data: { text: "a" } }, { kind: "note", x: 300, data: { text: "c" } }] }), first = w.as(mikey, "board.get", { id: b.id }); expect(first.items).toHaveLength(2);
    w.clock.now += 1000; w.as(harry, "board.put", { boardId: b.id, items: [{ id: a!.id, x: 9 }] }); w.as(harry, "board.take", { boardId: b.id, ids: [c!.id] });
    const next = w.as(mikey, "board.get", { id: b.id, since: first.at + 1 }); expect(next.items.map((i) => [i.id, i.x])).toEqual([[a!.id, 9]]); expect(next.gone).toEqual([c!.id]); expect(next.at).toBe(first.at + 1000);
  });
  it("keeps both people's words in one note, clears a key sent as null, and brings a changed thing back", () => {
    const { w, b } = ready(), [a] = w.as(harry, "board.put", { boardId: b.id, items: [{ kind: "note", data: { text: "Hook", colour: "yellow", tall: 200 } }] });
    w.as(mikey, "board.put", { boardId: b.id, items: [{ id: a!.id, data: { text: "Hook first" }, was: "Hook" }] });
    expect(w.as(harry, "board.put", { boardId: b.id, items: [{ id: a!.id, data: { text: "The Hook", tall: null }, was: "Hook" }] })[0]!.data).toEqual({ text: "The Hook first", colour: "yellow" });
    w.as(mikey, "board.take", { boardId: b.id, ids: [a!.id] }); expect(w.as(harry, "board.put", { boardId: b.id, items: [{ id: a!.id, x: 5 }] })[0]).toMatchObject({ x: 5, goneAt: null, data: { text: "The Hook first" } }); expect(w.as(harry, "board.get", { id: b.id }).items).toHaveLength(1);
  });
  it("takes a thing off with the arrows tied to it, and brings the same ones back", () => {
    const { w, b } = ready(), n = (id: string) => ({ id, kind: "note" as const, data: { text: id } }), arrow = (id: string, fromId: string, toId: string) => ({ id, kind: "arrow" as const, data: { from: [0, 0], to: [9, 9], fromId, toId } });
    w.as(harry, "board.put", { boardId: b.id, items: [n("note01"), n("note02"), n("note03"), arrow("arrow12", "note01", "note02"), arrow("arrow23", "note02", "note03")] }); const on = () => w.as(harry, "board.get", { id: b.id }).items.map((i) => i.id).sort().join(" ");
    w.as(harry, "board.take", { boardId: b.id, ids: ["arrow23"] }); w.clock.now += 50; w.as(harry, "board.take", { boardId: b.id, ids: ["note02"] }); expect(on()).toBe("note01 note03");
    w.clock.now += 50; w.as(harry, "board.take", { boardId: b.id, ids: ["note02"], back: true }); expect(on()).toBe("arrow12 note01 note02 note03");
  });
  it("lets a Claude read and write it, and a viewer only look", () => {
    const { w, v, b } = ready(), s = w.as(harry, "swipe.save", { url: "https://www.tiktok.com/@someone/video/7300000000000000001", title: "The Slip", author: "Someone" }), f = w.as(harry, "file.start", { name: "kit.png", type: "image/png", bytes: 10, what: { to: "board", boardId: b.id } }); w.hub("file.ready", { id: f.id, bytes: 10, width: 10, height: 10 });
    w.as(harry, "board.put", { boardId: b.id, items: [{ kind: "video", data: { swipeId: s.id } }, { kind: "image", x: 300, data: { fileId: f.id, name: "kit.png" } }] });
    expect(w.as(claude, "board.read", { videoId: "001" })).toMatchObject({ boardId: b.id, title: "Where are they now", text: `1. Example: The Slip by Someone (TikTok, example ${s.id})\n2. Picture: kit.png`, pictures: [{ n: 2, name: "kit.png", url: expect.stringContaining("/m/") }] });
    const r = w.as(claude, "board.write", { videoId: v.id, lines: [{ text: "Hook", colour: "yellow" }, { text: "Start on the goal", under: "Hook" }] }); expect(r).toMatchObject({ boardId: b.id, added: 2 }); expect(r.text).toMatch(/Note \(yellow\): Hook\n\d\. Note: Start on the goal/);
    expect(() => w.as(claude, "board.write", { boardId: b.id, lines: [{ text: "x", under: "Moon" }] })).toThrow('There is nothing called "Moon"'); expect(() => w.as(viewer, "board.write", { boardId: b.id, lines: [{ text: "x" }] })).toThrow(/look and leave notes/); expect(() => w.as(viewer, "board.put", { boardId: b.id, items: [{ kind: "note" }] })).toThrow(/look and leave notes/); expect(w.as(viewer, "board.read", { boardId: b.id }).text).toContain("Hook");
    const none = w.as(harry, "video.create", { title: "No board yet" }); expect(w.as(viewer, "board.read", { videoId: none.id })).toMatchObject({ boardId: null, text: "The whiteboard is empty." }); expect(w.as(harry, "boards.list", { all: true })).toHaveLength(1);
    expect(w.as(claude, "board.write", { videoId: none.id, lines: [{ text: "First" }] }).added).toBe(1); expect(w.as(harry, "boards.list", { all: true })).toHaveLength(2); expect(w.as(harry, "boards.list", { all: true }).find((x) => x.videoTitle === "No board yet")).toMatchObject({ changedBy: "u_mikey", items: 1 });
  });
  it("writes many notes on a busy whiteboard without covering anything, again and again", () => {
    const { w, b } = ready(); w.as(harry, "board.put", { boardId: b.id, items: [{ id: "boxhook", kind: "box", x: 0, y: 0, w: 280, h: 300, data: { text: "Hook" } }, { id: "boxbeat", kind: "box", x: 0, y: 330, w: 280, h: 200, data: { text: "Beats" } }] });
    for (let k = 0; k < 6; k++) w.as(claude, "board.write", { boardId: b.id, lines: [{ text: `Hook idea ${k}`, under: "Hook" }, { text: `Beat ${k}: ${"more words ".repeat(k * 3)}`, under: "Beats" }, { text: `Loose ${k}` }] });
    const now = w.as(harry, "board.get", { id: b.id }).items; expect(now.filter((i) => i.kind === "note")).toHaveLength(18); clear(now, []); const boxes = now.filter((i) => i.kind === "box"); expect(near(boxes[0]!, boxes[1]!)).toBe(false);
    for (const n of now.filter((i) => i.kind === "note")) for (const x of boxes) if (near(n, x)) expect(holds(x, n)).toBe(true);
  });
  it("refuses what does not fit, in plain words", () => {
    const { w, b } = ready(), other = w.as(harry, "board.create", { title: "Other" }), [i] = w.as(harry, "board.put", { boardId: b.id, items: [{ kind: "note" }] });
    expect(() => w.as(harry, "board.put", { boardId: other.id, items: [{ id: i!.id, x: 1 }] })).toThrow("That thing is on another whiteboard."); expect(() => w.as(harry, "board.put", { boardId: b.id, items: [{ kind: "note", data: { text: "x".repeat(70_000) } }] })).toThrow("too big"); expect(() => w.as(harry, "board.put", { boardId: b.id, items: [{ x: 1 }] })).toThrow("what kind");
    for (let k = 0; k < 9; k++) w.as(harry, "board.put", { boardId: b.id, items: Array.from({ length: 300 }, () => ({ kind: "note" as const })) }); expect(() => w.as(harry, "board.put", { boardId: b.id, items: Array.from({ length: 300 }, () => ({ kind: "note" as const })) })).toThrow("This whiteboard is full");
    expect(() => w.as(harry, "board.get", { id: "nope" })).toThrow("That whiteboard is gone.");
  });
});

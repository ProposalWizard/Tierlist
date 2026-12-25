import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { around, boardText, dropTo, holds, inOrder, layOut, mergeWords, near, noteHeight, numbered, placeIn, type Rect } from "../shared/board";
import type { BoardItem } from "../shared/types";
import { along, boxed, curve, freeSpot, snap, thin, wordsAt, wordsWide } from "../web/src/screens/boards/geo";
import { Store, wordsOf, type Wire } from "../web/src/screens/boards/store";
import type { Actor } from "../worker/core/kit";
import { claude, harry, mikey, viewer, world } from "./world";
import { linkFound } from "../worker/core/boards";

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
  it("one line never keeps the hub busy, however big the box and whatever is in it", () => {
    const wide = [box("Huge", 0, 0, 200_000, 900_000), ...Array.from({ length: 1000 }, (_, i) => note(`n${i}`, 10, 50 + i * 40, "x", { w: 199_980, h: 20 }))], t = performance.now(), r = layOut(wide, [{ text: "one line", under: "Huge" }], ids()); expect(performance.now() - t).toBeLessThan(2000); clear(wide, r.add); expect(holds(wide[0]!, r.add[0]!)).toBe(true);
    // The quick way down finds the same place as trying again after every single thing in the way.
    const slow = (a: Rect, walls: Rect[], gap: number) => { let y = a.y; for (;;) { const hit = walls.find((b) => near({ ...a, y }, b, gap - 0.5)); if (!hit) return y; y = hit.y + hit.h + gap; } }; let s = 11; const n = (m: number) => { s = (s * 16807) % 2147483647; return s % m; };
    for (let k = 0; k < 300; k++) { const walls = Array.from({ length: n(40) }, () => ({ x: n(600), y: n(900), w: n(300), h: n(200) })), a = { x: n(600), y: n(400), w: 1 + n(220), h: 1 + n(150) }; expect(dropTo(a, walls, 16)).toBe(slow(a, walls, 16)); }
  });
  it("makes a long line a page, not a tower, and lets nothing lie over it", () => {
    const script = "Every video starts with the one second that makes somebody stop. ".repeat(40), a = layOut([], [{ text: "Short" }, { text: script }, { text: "Below it", under: script }, { text: script }, { text: "Also short" }], ids()), by = (t: string) => a.add.find((n) => (n.data as { text: string }).text === t)!;
    clear([], a.add); expect(by("Short").w).toBe(220); expect(by(script).w).toBe(480); expect(by(script).h).toBeLessThan(1700); expect(by("Below it").w).toBe(480);
    // In a box it takes what the box has. Under a small note it is as wide as it needs.
    const was = [box("Script", 0, 0, 400, 300), note("tag", 900, 0)], b = layOut(was, [{ text: script, under: "Script" }, { text: script, under: "tag" }], ids()); clear(was, b.add); expect(b.add.map((n) => n.w)).toEqual([368, 480]); expect(b.grow[0]!.h).toBeGreaterThan(b.add[0]!.h);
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
  it("a chat draws notes and arrows in one go, with names it makes up", () => {
    const { w, b } = ready(), out = w.as(harry, "board.put", { boardId: b.id, items: [{ kind: "arrow", data: { fromId: "a", toId: "b", text: "then" } }, { id: "a", kind: "note", data: { text: "Hook" } }, { id: "b", kind: "note", x: 400, data: { text: "Payoff" } }, { id: "b", data: { colour: "green" } }] });
    const [arrow, a, z] = out; expect(arrow!.data).toMatchObject({ fromId: a!.id, toId: z!.id }); expect(new Set(out.map((i) => i.id)).size).toBe(3); expect(a!.id.length).toBeGreaterThan(5); expect(w.as(harry, "board.get", { id: b.id }).items).toHaveLength(3);
    expect(w.as(harry, "board.read", { boardId: b.id }).text).toMatch(/Hook[\s\S]*Payoff[\s\S]*then/);
    // The same short names again are new things, not the first ones.
    w.as(harry, "board.put", { boardId: b.id, items: [{ id: "a", kind: "note", y: 300, data: { text: "Another" } }] }); expect(w.as(harry, "board.get", { id: b.id }).items).toHaveLength(4);
    expect(() => w.as(harry, "board.put", { boardId: b.id, items: [{ kind: "arrow", data: { fromId: a!.id, toId: "nowhere99" } }] })).toThrow(/only join things on this whiteboard/); expect(w.as(harry, "board.get", { id: b.id }).items).toHaveLength(4);
    // An arrow drawn by hand has points as well: it stays, loose at that end.
    w.as(harry, "board.put", { boardId: b.id, items: [{ kind: "arrow", data: { from: [0, 0], to: [90, 0], fromId: a!.id, toId: "nowhere99" } }] }); expect(w.as(harry, "board.get", { id: b.id }).items).toHaveLength(5);
  });
  it("the site's search finds a whiteboard by its name, or by words on it and where they are", () => {
    const { w, v, b } = ready(), own = w.as(harry, "board.create", { title: "Summer ideas" }), look = (q: string) => w.as(viewer, "find", { q }).boards; w.clock.now += 1000;
    const [low, high, , link] = w.as(harry, "board.put", { boardId: own.id, items: [{ kind: "note", y: 400, data: { text: "The keeper, again" } }, { kind: "note", y: 0, data: { text: `${"Long before that ".repeat(9)}the KEEPER\ncomes out ${"and so on ".repeat(30)}` } }, { kind: "note", y: 0, x: 900, data: { text: "Another one" } }, { kind: "link", y: 700, data: { url: "https://example.com/a", title: "Zlatan’s own words", text: "Read this first" } }] }); w.clock.now += 1000;
    w.as(harry, "board.put", { boardId: b.id, items: [{ kind: "note", data: { text: "Ask the keeper" } }] });
    // Last changed first; the highest note that says it; the words round it on one line.
    const both = look("Keeper"); expect(both.map((x) => [x.id, x.title, x.videoId, x.code])).toEqual([[b.id, v.title, v.id, v.code], [own.id, "Summer ideas", null, null]]); expect(both[0]!.words).toBe("Ask the keeper"); expect(both[1]!.thing).toBe(high!.id); expect(both[1]!.words).toMatch(/^… .*that the KEEPER comes out and so on .* …$/); expect(both[1]!.words!.length).toBeLessThan(150);
    expect(look("zlatan")).toMatchObject([{ id: own.id, thing: link!.id, words: "Zlatan’s own words" }]);
    // By its name there is no note to go to. A video is found by its own name, so its whiteboard isn't said twice. Two letters look at names only.
    expect(look("summer")).toMatchObject([{ id: own.id, thing: null, words: null }]); expect(look("where are they")).toEqual([]); expect(look("su")).toHaveLength(1); expect(look("ke")).toEqual([]); expect(look("100%")).toEqual([]);
    // What was taken off, and what was put away, isn't found.
    w.as(harry, "board.take", { boardId: own.id, ids: [high!.id] }); w.clock.now += 61_000; expect(look("keeper").find((x) => x.id === own.id)!.thing).toBe(low!.id); w.as(harry, "board.archive", { id: own.id, on: true }); expect(look("keeper").map((x) => x.id)).toEqual([b.id]);
  });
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
    const more = (k: string) => w.as(claude, "board.put", { boardId: b.id, items: [{ id: i!.id, data: { [k]: "x".repeat(40_000) } }] }); more("text"); expect(() => more("hint")).toThrow("too big"); // Bit by bit it gets just as big.
    // Two people's words put together do too.
    expect(() => w.as(harry, "board.put", { boardId: b.id, items: [{ id: i!.id, was: "", data: { text: "y".repeat(30_000) } }] })).toThrow("too big"); expect(String(w.as(harry, "board.get", { id: b.id }).items.find((x) => x.id === i!.id)!.data.text)).toBe("x".repeat(40_000));
    for (let k = 0; k < 9; k++) w.as(harry, "board.put", { boardId: b.id, items: Array.from({ length: 300 }, () => ({ kind: "note" as const })) }); expect(() => w.as(harry, "board.put", { boardId: b.id, items: Array.from({ length: 300 }, () => ({ kind: "note" as const })) })).toThrow("This whiteboard is full");
    expect(() => w.as(harry, "board.get", { id: "nope" })).toThrow("That whiteboard is gone.");
  });
});

/* ---------------------------------------------------------------- two people at the same whiteboard, with a connection that can drop */
describe("the whiteboard on the screen", () => {
  beforeEach(() => { vi.useFakeTimers(); }); afterEach(() => { vi.useRealTimers(); });
  function desk() {
    const w = world(), v = w.as(harry, "video.create", { title: "Where are they now" }), b = w.as(harry, "board.open", { videoId: v.id }), all: { s: Store; who: Actor; net: { on: boolean }; since: number | null; kept: { v: string | null }; said: string[]; sends: number }[] = [];
    const lag = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const news = () => { for (const p of all) setTimeout(() => { if (!p.net.on) return; const r = w.as(p.who, "board.get", { id: b.id, ...(p.since === null ? {} : { since: p.since }) }); setTimeout(() => { p.s.hear(r, p.since === null); p.since ??= r.at; }, 30); }, 60); };
    const join = (who: Actor, kept: { v: string | null } = { v: null }) => {
      const net = { on: true }, said: string[] = [], self = { who, net, since: null as number | null, kept, said, sends: 0 } as unknown as (typeof all)[number], over = async <R,>(fn: () => R): Promise<R> => { self.sends++; await lag(40); if (!net.on) throw Object.assign(new Error("No connection."), { code: "net" }); w.clock.now += 1; let r: R; try { r = fn(); } finally { news(); } await lag(40); if (!net.on) throw Object.assign(new Error("No connection."), { code: "net" }); return r; };
      const wire: Wire = { open: () => over(() => b.id), put: (id, items) => over(() => w.as(who, "board.put", { boardId: id, items })), take: (id, ids) => over(() => { w.as(who, "board.take", { boardId: id, ids }); return w.clock.now; }), keep: { get: () => kept.v, set: (x) => { kept.v = x; } }, says: (t) => said.push(t) };
      self.s = new Store(b.id, who.personId, wire); all.push(self); news(); return self;
    };
    const on = () => w.as(harry, "board.get", { id: b.id }).items, run = (ms = 1500) => vi.advanceTimersByTimeAsync(ms), one = (id: string) => on().find((i) => i.id === id);
    return { w, b, join, on, one, run };
  }
  const plain = { kind: "note" as const, w: 220, h: 88 };

  it("shows a change at once, saves it in one go, and the other person has it within a second", async () => {
    const { join, run, on } = desk(), h = join(harry), m = join(mikey); await run();
    const id = h.s.act(() => h.s.add({ ...plain, x: 10, y: 20, data: { text: "Hook" } })); expect(h.s.shown.get(id)).toMatchObject({ x: 10, data: { text: "Hook" } }); expect(on()).toHaveLength(0);
    h.sends = 0; for (let i = 0; i < 60; i++) { h.s.set(id, { x: 10 + i }); await run(16); } expect(h.sends).toBeLessThan(8); await run(900);
    expect(m.s.shown.get(id)).toMatchObject({ x: 69, y: 20, data: { text: "Hook" } }); expect(h.s.dirty).toBe(false); expect(m.s.tags.get(id)).toBe("u_harry"); await run(3000); expect(m.s.tags.size).toBe(0);
  });
  it("saves nothing while something is held, once when it is let go, and now and then while you write", async () => {
    const { join, run, one, w, b } = desk(), h = join(harry); await run(); const id = h.s.act(() => h.s.add({ ...plain, x: 0, y: 0, data: { text: "" } })); await run(); const row = () => w.as(harry, "boards.list", { all: true }).find((x) => x.id === b.id)!.changedAt, was = row();
    h.sends = 0; h.s.begin(); h.s.hold([id]); for (let i = 1; i <= 120; i++) { h.s.set(id, { x: i }); await run(16); } expect(h.sends).toBe(0); h.s.letGo(); h.s.end(); await run(900); expect(h.sends).toBe(1); expect(one(id)).toMatchObject({ x: 120 });
    h.sends = 0; for (let i = 0; i < 12; i++) { h.s.calm(); h.s.act(() => h.s.set(id, { y: i * 5 })); await run(90); } await run(1500); expect(h.sends).toBe(1);
    h.sends = 0; h.s.begin(); h.s.write(id, true); for (let i = 1; i <= 60; i++) { h.s.set(id, { data: { text: "word ".repeat(i) } }); await run(100); } expect(h.sends).toBeGreaterThan(2); expect(h.sends).toBeLessThan(6); h.s.write(id, false); h.s.end(); await run(300); expect(wordsOf(one(id))).toBe("word ".repeat(60));
    // The whiteboard's own row, which every list hangs on, was left alone all that time. After a minute it is brought up to date.
    expect(row()).toBe(was); w.clock.now += 61_000; h.s.act(() => h.s.set(id, { x: 1 })); await run(); expect(row()).toBeGreaterThan(was);
  });
  it("turns nonsense away in plain words, so one odd thing never spoils a whiteboard for everybody", () => {
    const w = world(), b = w.as(harry, "board.create", { title: "Odd" }), put = (kind: BoardItem["kind"], data: Record<string, unknown> = {}, o: object = {}) => w.as(claude, "board.put", { boardId: b.id, items: [{ kind, data, ...o }] })[0]!, no = (kind: BoardItem["kind"], data: Record<string, unknown>, why: string | RegExp) => expect(() => put(kind, data), `${kind} ${JSON.stringify(data)}`).toThrow(why);
    no("box", { title: "Hook" }, 'A box can\'t have "title". What it can have: text, colour.'); no("note", { text: 5 }, '"text" should be text.'); no("note", { text: "x", colour: "rainbow" }, '"colour" should be one of: yellow, green, blue, pink, orange, grey.'); no("text", { text: "x", size: "huge" }, /"size" should be one of: s, m, l/);
    no("pen", {}, "A drawn line needs its points."); no("pen", { points: "hello" }, '"points" should be a list.'); no("pen", { points: [1, null] }, '"points.1" should be a number.'); no("arrow", {}, "An arrow needs two ends"); no("arrow", { from: null, to: [0, 0] }, "An arrow needs two ends"); no("arrow", { from: [1e300, 0], to: [0, 0] }, "too big");
    no("image", {}, "A picture needs its file (fileId)."); no("video", { title: "x" }, "A video needs a saved example (swipeId), one of our own videos (videoId), a file (fileId) or an address (url)."); no("link", {}, "A link needs its address (url).");
    for (const url of ["javascript:alert(1)", "data:text/html,<b>x</b>", "https://", "example.com", " https://example.com"]) no("link", { url }, "should be a whole web address"); expect(w.as(harry, "board.get", { id: b.id }).items).toEqual([]);
    // What is right goes on, sizes that make no sense are mended, and a field is taken off with null.
    const n = put("note", { text: "A", colour: "blue", tall: null }, { w: 1, h: 0 }); expect(n).toMatchObject({ w: 40, h: 20, data: { text: "A", colour: "blue" } }); expect(n.data).not.toHaveProperty("tall"); expect(() => put("note", {}, { w: -5 })).toThrow("too small"); put("arrow", { fromId: n.id, toId: n.id });
    expect(w.as(claude, "board.put", { boardId: b.id, items: [{ id: n.id, data: { colour: null } }] })[0]!.data).toEqual({ text: "A" }); expect(() => w.as(claude, "board.put", { boardId: b.id, items: [{ id: n.id, kind: "box" }] })).toThrow("can't become another kind");
    const l = put("link", { url: "https://example.com/a" }); expect(() => w.as(claude, "board.put", { boardId: b.id, items: [{ id: l.id, data: { url: null } }] })).toThrow("A link needs its address"); expect(w.as(claude, "board.read", { boardId: b.id }).text).toContain("1. Note: A");
  });
  it("many links in one go: a link that is known here gets its name at once, and the whiteboard is read once, not once for every link", () => {
    const w = world(), b = w.as(mikey, "board.create", { title: "Links" }), link = (n: number) => ({ kind: "link" as const, data: { url: `https://example.com/${n}` } }), put = (items: ReturnType<typeof link>[]) => w.as(mikey, "board.put", { boardId: b.id, items }), [first] = put([link(1)]); w.in((c) => linkFound(c, first!.id, "https://example.com/1", { title: "The first" })); w.db.run("DELETE FROM jobs");
    let reads = 0; const all = w.db.all; w.db.all = (sql, ...a) => { if (/json_extract\(data,'\$\.url'\)/.test(sql)) reads++; return all(sql, ...a); }; const now = put([link(1), ...Array.from({ length: 40 }, (_, i) => link(i + 2)), link(1)]); w.db.all = all;
    expect(reads).toBe(1); expect([now[0], now.at(-1)].map((t) => t!.data.found)).toEqual([{ title: "The first" }, { title: "The first" }]); expect(w.jobs().filter((j) => j.kind === "board.look")).toHaveLength(40);
  });
  it("undo still takes a link off after the hub has looked it up, and its name comes back with it", async () => {
    const { join, run, one, w, b } = desk(), h = join(harry), m = join(mikey); await run(); const id = h.s.act(() => h.s.add({ kind: "link", x: 0, y: 0, w: 280, h: 76, data: { url: "https://example.com/story" } })); await run(); expect(w.jobs().filter((j) => j.kind === "board.look").map((j) => j.key)).toEqual([id]);
    w.clock.now += 5; w.in((c) => linkFound(c, id, "https://example.com/story", { title: "How one slip changed a league", by: "Sam Example" })); const news = w.as(harry, "board.get", { id: b.id }); h.s.hear(news, true); m.s.hear(news, true); expect(h.s.shown.get(id)!.data.found).toMatchObject({ title: "How one slip changed a league" }); expect(one(id)!.by).toBe("u_harry");
    expect(boardText(news.items)).toBe("1. Link: How one slip changed a league by Sam Example · https://example.com/story"); h.s.act(() => h.s.set(id, { data: { title: "The slip" } })); await run(); expect(one(id)!.data).toMatchObject({ title: "The slip", found: { by: "Sam Example" } });
    expect(h.s.undo()!.kept).toBeNull(); expect(h.s.undo()).toEqual({ ids: [], kept: null }); await run(); expect(one(id)).toBeUndefined(); h.s.redo(); await run(); expect(one(id)!.data.url).toBe("https://example.com/story");
  });
  it("never moves what I am holding, and my place wins when I let go", async () => {
    const { join, run, one } = desk(), h = join(harry), m = join(mikey); await run(); const id = h.s.add({ ...plain, x: 0, y: 0, data: { text: "a" } }); await run();
    h.s.begin(); h.s.hold([id]); h.s.set(id, { x: 100, y: 100 }); await run(600); m.s.act(() => m.s.set(id, { x: 900, y: 900 })); await run(600); expect(one(id)).toMatchObject({ x: 900 }); expect(h.s.shown.get(id)).toMatchObject({ x: 100, y: 100 });
    m.s.act(() => m.s.set(id, { data: { colour: "pink" } })); await run(600); expect(h.s.shown.get(id)!.data.colour).toBe("pink"); h.s.letGo(); h.s.end(); await run(); expect(one(id)).toMatchObject({ x: 100, y: 100, data: { colour: "pink" } }); expect(m.s.shown.get(id)).toMatchObject({ x: 100 });
  });
  it("two people writing in one note at the same time: nobody's words are lost, and both end with the same", async () => {
    const { join, run, one } = desk(), h = join(harry), m = join(mikey); await run(); const id = h.s.add({ ...plain, x: 0, y: 0, data: { text: "Hook." } }); await run();
    h.s.begin(); h.s.write(id, true); m.s.begin(); m.s.write(id, true); const type = (s: Store, at: "start" | "end", letter: string) => { const t = wordsOf(s.shown.get(id)); s.set(id, { data: { text: at === "end" ? t + letter : letter + t } }); };
    const a = "start on the goal", b = " Then one name is one beat."; for (let i = 0; i < 27; i++) { if (i < a.length) type(h.s, "start", a[a.length - 1 - i]!); type(m.s, "end", b[i]!); await run(70 + (i % 5) * 31); }
    h.s.write(id, false); h.s.end(); m.s.write(id, false); m.s.end(); await run(3000); expect(wordsOf(one(id))).toBe("start on the goalHook. Then one name is one beat."); expect(wordsOf(h.s.shown.get(id))).toBe(wordsOf(one(id))); expect(wordsOf(m.s.shown.get(id))).toBe(wordsOf(one(id)));
  });
  it("undo takes back only my own change, and leaves what someone changed after me", async () => {
    const { join, run, one } = desk(), h = join(harry), m = join(mikey); await run(); const id = h.s.act(() => h.s.add({ ...plain, x: 0, y: 0, data: { text: "Hook", colour: "yellow" } })); await run();
    h.s.act(() => h.s.set(id, { data: { colour: "green" } })); await run(); m.s.act(() => m.s.set(id, { x: 500 })); await run(); expect(h.s.undo()).toMatchObject({ kept: null, ids: [id] }); await run(); expect(one(id)).toMatchObject({ x: 500, data: { colour: "yellow" } });
    expect(h.s.undo()).toEqual({ ids: [], kept: "u_mikey" }); await run(); expect(one(id)).toBeTruthy(); expect(h.s.undo()).toBeNull();
    h.s.act(() => h.s.set(id, { data: { text: "Mine" } })); await run(); m.s.act(() => m.s.set(id, { data: { text: "Mikey's" } })); await run(); expect(h.s.undo()!.kept).toBe("u_mikey"); await run(); expect(wordsOf(one(id))).toBe("Mikey's"); expect(m.s.undo()!.kept).toBeNull(); await run(); expect(wordsOf(one(id))).toBe("Mine");
  });
  it("brings back what I took off with its arrows, and does it again", async () => {
    const { join, run, on } = desk(), h = join(harry); await run(); const a = h.s.add({ ...plain, x: 0, y: 0, data: { text: "a" } }), b = h.s.add({ ...plain, x: 400, y: 0, data: { text: "b" } }); h.s.add({ kind: "arrow", x: 0, y: 0, w: 1, h: 1, data: { from: [0, 0], to: [9, 9], fromId: a, toId: b } }); await run();
    h.s.act(() => h.s.drop([a])); expect(h.s.size).toBe(1); await run(); expect(on()).toHaveLength(1); h.s.undo(); expect(h.s.size).toBe(3); await run(); expect(on()).toHaveLength(3); expect(h.s.tiedTo(a)).toHaveLength(1); h.s.redo(); await run(); expect(on().map((i) => i.id)).toEqual([b]); h.s.undo(); h.s.undo(); expect(h.s.canRedo).toBe(true); await run(); expect(on()).toHaveLength(3);
  });
  it("puts a drag back when it is cancelled", async () => {
    const { join, run, one } = desk(), h = join(harry); await run(); const id = h.s.add({ ...plain, x: 0, y: 0, data: { text: "a" } }); await run(); h.s.begin(); h.s.hold([id]); h.s.set(id, { x: 300, data: { colour: "pink" } }); const made = h.s.add({ ...plain, x: 1, y: 1 }); await run(400); h.s.cancel(); await run(); expect(h.s.shown.get(id)).toMatchObject({ x: 0, data: { text: "a" } }); expect(h.s.shown.has(made)).toBe(false); expect(one(id)).toMatchObject({ x: 0 }); expect(one(made)).toBeUndefined(); expect(h.s.canUndo).toBe(false);
  });
  it("keeps changes made without a connection and sends them later, also after the page was closed", async () => {
    const { join, run, on, one } = desk(), h = join(harry), m = join(mikey); await run(); const id = h.s.add({ ...plain, x: 0, y: 0, data: { text: "Hook" } }); await run();
    h.net.on = false; h.s.act(() => { h.s.set(id, { x: 50, data: { text: "Hook, then" } }); h.s.add({ ...plain, x: 400, y: 0, data: { text: "new" } }); }); await run(5000); expect(h.s.off).toBe(true); expect(on()).toHaveLength(1); expect(h.kept.v).toContain("Hook, then");
    m.s.act(() => m.s.set(id, { data: { text: "The Hook" } })); await run(); h.net.on = true; h.s.nudge(); await run(); expect(h.s.off).toBe(false); expect(on()).toHaveLength(2); expect(one(id)).toMatchObject({ x: 50, data: { text: "The Hook, then" } }); expect(h.kept.v).toBeNull();
    h.net.on = false; h.s.act(() => { h.s.set(id, { x: 70, data: { text: "The Hook, then this" } }); h.s.add({ ...plain, x: 900, y: 0, data: { text: "made offline" } }); }); await run(3000); m.s.act(() => m.s.set(id, { x: 222, data: { text: "First: The Hook, then" } })); await run();
    const back = join(harry, { v: h.kept.v }); await run(); expect(on()).toHaveLength(3); expect(one(id)).toMatchObject({ x: 222, data: { text: "First: The Hook, then this" } }); expect(back.kept.v).toBeNull(); expect(back.s.dirty).toBe(false);
  });
  it("a refused thing goes back with the reason, and the rest is saved", async () => {
    const { join, run, on } = desk(), h = join(harry); await run(); h.s.act(() => { for (let i = 0; i < 9; i++) h.s.add({ ...plain, x: i * 300, y: 0, data: { text: i === 4 ? "x".repeat(61_000) : `n${i}` } }); }); await run(4000); expect(on()).toHaveLength(8); expect(h.s.size).toBe(8); expect(h.said).toEqual(["One thing on the whiteboard is too big."]); expect(h.s.dirty).toBe(false);
    const v = join(viewer); await run(); v.s.act(() => v.s.set(on()[0]!.id, { x: 5555 })); await run(); expect(v.said[0]).toMatch(/look and leave notes/); expect(v.s.shown.get(on()[0]!.id)!.x).not.toBe(5555);
  });
});

describe("lines and lining up", () => {
  const r = (x: number, y: number, w = 200, h = 100): Rect => ({ x, y, w, h });
  it("runs an arrow out of the sides that face each other", () => {
    const flat = curve({ r: r(0, 0), tied: true }, { r: r(400, 0), tied: true }).p; expect(flat[0]).toEqual({ x: 206, y: 50 }); expect(flat[3]).toEqual({ x: 394, y: 50 }); expect(flat[1].y).toBe(50);
    const down = curve({ r: r(0, 0), tied: true }, { r: r(50, 400), tied: true }).p; expect(down[0]).toEqual({ x: 100, y: 106 }); expect(down[3]).toEqual({ x: 150, y: 394 }); const back = curve({ r: r(400, 0), tied: true }, { r: r(0, 0), tied: true }).p; expect(back[0].x).toBe(394); expect(back[3].x).toBe(206);
    for (const p of curve({ r: r(0, 0, 0, 0), tied: false }, { r: r(0, 0, 0, 0), tied: false }).p) expect(Number.isFinite(p.x)).toBe(true);
  });
  it("puts words on the line of an arrow, and beside it when it is too short for them", () => {
    const note = (x: number, y: number) => ({ r: r(x, y, 200, 80), tied: true }), far = curve(note(0, 0), note(700, 0)), near = curve(note(0, 0), note(280, 0)), down = curve(note(0, 0), note(0, 140));
    expect(wordsAt(far, 80, 24)).toEqual(along(far, 0.5)); const over = wordsAt(near, 60, 24), m = along(near, 0.5); expect(over.x).toBeCloseTo(m.x); expect(over.y + 12).toBeLessThan(m.y - 3);
    const side = wordsAt(down, 60, 24), n = along(down, 0.5); expect(side.y).toBeCloseTo(n.y); expect(side.x - 30).toBeGreaterThan(n.x + 4); expect(wordsWide(near)).toBeLessThan(100); expect(wordsWide(far)).toBe(220); expect(wordsWide(down)).toBe(220);
  });
  it("lines up edges and middles, and keeps the same space as the neighbours", () => {
    expect(snap(r(303, 4), [r(0, 0)], 6)).toMatchObject({ dy: -4 }); expect(snap(r(303, 40), [r(0, 0)], 6)).toMatchObject({ dx: 0, dy: 0, guides: [] }); const e = snap(r(497, 3), [r(0, 0), r(250, 0)], 6); expect(e).toMatchObject({ dx: 3, dy: -3 }); expect(e.guides.filter((g) => g.gap)).toHaveLength(2);
  });
  it("finds the nearest free place, thins a pen line, and measures it from its corner", () => {
    const walls = [r(0, 0), r(220, 0)], p = freeSpot({ x: 100, y: 50 }, 200, 100, walls, 2000)!; expect(walls.some((b) => near({ ...p, w: 200, h: 100 }, b))).toBe(false); expect(Math.abs(p.y)).toBeLessThan(140); expect(freeSpot({ x: 100, y: 50 }, 200, 100, [r(-5000, -5000, 10000, 10000)], 400)).toBeNull();
    const line = Array.from({ length: 200 }, (_, i) => [i, i < 100 ? 0 : i - 100]).flat(); expect(thin(line, 0.5)).toEqual([0, 0, 100, 0, 199, 99]); expect(boxed([10, 20, 30, 5])).toEqual({ r: { x: 10, y: 5, w: 20, h: 15 }, points: [0, 15, 20, 0] });
  });
});

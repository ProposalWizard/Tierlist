import { expect, test } from "vitest";
import { boardText } from "../shared/board";
import { linkIn } from "../shared/link";
import { readAddress, refLine, refsIn, saySeconds } from "../shared/page";
import type { BoardItem } from "../shared/types";

test("things placed in a page are read back out", () => {
  const body = `# Plan\n\n${refLine({ what: "swipe", id: "wabcdefghi", name: "Ronaldo [or] Messi" })}\n\n${refLine({ what: "file", id: "fabcdefghi", name: "Team photo", picture: true })}\n\n[a web page](https://example.com)`;
  expect(refsIn(body)).toEqual([{ what: "swipe", id: "wabcdefghi", name: "Ronaldo or Messi", picture: false }, { what: "file", id: "fabcdefghi", name: "Team photo", picture: true }]);
  expect(readAddress("hub:video/vabcdefghi")).toEqual({ what: "video", id: "vabcdefghi" }); expect(readAddress("javascript:alert(1)")).toBeNull(); expect(readAddress("hub:video/../x")).toBeNull();
});
test("a script full of brackets that never close is read at once: a chat opens it inside the profile, and everybody else waits", () => {
  for (const run of ["[a](hub:page/abcd", "[a](", "[", "![", "[a", "](", "[[a](b "]) for (const end of ["", "]", ")", " x"]) { const text = run.repeat(60_000 / run.length) + end, at = performance.now(); saySeconds(text); refsIn(text); expect(performance.now() - at, `"${run}" again and again, then "${end}"`).toBeLessThan(1000); }
}, 60_000);
test("only what is said out loud counts towards the time", () => { expect(saySeconds("# Hook\n[show the photo]\n" + "word ".repeat(165))).toBe(60); expect(saySeconds("")).toBe(0); });
test("a whiteboard reads top to bottom, then its arrows", () => {
  const i = (o: Partial<BoardItem>): BoardItem => ({ id: "x", boardId: "b", kind: "note", x: 0, y: 0, w: 200, h: 100, z: 0, data: {}, by: "p", changedAt: 0, goneAt: null, ...o });
  const t = boardText([i({ id: "b", x: 300, data: { text: "Payoff" } }), i({ id: "a", data: { text: "Hook", colour: "yellow" } }), i({ id: "z", kind: "arrow", x: 200, y: 50, data: { from: [0, 0], to: [100, 0] } }), i({ id: "g", goneAt: 5, data: { text: "Gone" } })]);
  expect(t).toBe("1. Note (yellow): Hook\n2. Note: Payoff\n\nArrows:\n1 → 2");
});
test("a link in some text comes without what only stands around it", () => {
  for (const [text, link] of [["(see https://example.com/a)", "https://example.com/a"], ["https://example.com/a).", "https://example.com/a"], ["[https://example.com/a],", "https://example.com/a"], ["https://en.wikipedia.org/wiki/Panenka_(penalty)", "https://en.wikipedia.org/wiki/Panenka_(penalty)"], ["(https://en.wikipedia.org/wiki/Panenka_(penalty)).", "https://en.wikipedia.org/wiki/Panenka_(penalty)"]] as const) expect(linkIn(text)).toBe(link);
});
test("text that was made to be slow is read quickly, so nobody can hold up a whole profile with one link", () => {
  for (const run of [")", "),", ".", "?!", "(", "a"]) for (const [n, end] of [[3900, ""], [3900, "x"], [10_000, ""], [10_000, "x"]] as const) { const text = `https://example.com/${run.repeat(n / run.length)}${end}`, at = performance.now(); linkIn(text); expect(performance.now() - at, `${n} times ${run}`).toBeLessThan(250); }
});

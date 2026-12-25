/** A page must come back from being saved exactly as it was left, whatever is in it. */
import { describe, expect, it } from "vitest";
import { addressesIn, joinBlocks, read, readParts, tidy, waysUsed, write, writeBlock, type Block, type Mark, type Written } from "../shared/markdown";
import { dice } from "./dice";

const p = (...c: (string | Block)[]): Block => ({ type: "paragraph", ...(c.length ? { content: c.map((x) => (typeof x === "string" ? { type: "text", text: x } : x)) } : {}) });
const t = (text: string, ...marks: (string | Mark)[]): Block => ({ type: "text", marks: marks.map((m) => (typeof m === "string" ? { type: m } : m)), text });
const br: Block = { type: "hardBreak" };
const doc = (...content: Block[]): Block => ({ type: "doc", content });
const li = (...content: Block[]): Block => ({ type: "listItem", content });
const back = (d: Block) => read(write(d));

describe("a page is saved exactly", () => {
  it("keeps every kind of block", () => {
    const d = doc(
      { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Hook" }] }, p("They won ", t("everything", "bold"), " in 2018.", br, "Where are they ", t("now", "italic"), "?"),
      { type: "bulletList", content: [li(p("One")), li(p("Two"), { type: "bulletList", content: [li(p("Two, inside"))] })] },
      { type: "orderedList", attrs: { start: 1 }, content: [li(p("First")), li(p("Second"))] },
      { type: "taskList", content: [{ type: "taskItem", attrs: { checked: true }, content: [p("Record")] }, { type: "taskItem", attrs: { checked: false }, content: [p()] }] },
      { type: "blockquote", content: [p("Said by nobody")] }, { type: "horizontalRule" },
      { type: "table", content: [{ type: "tableRow", content: ["Player", "Goals"].map((x) => ({ type: "tableHeader", attrs: { align: null }, content: [{ type: "text", text: x }] })) }, { type: "tableRow", content: ["Messi | Ronaldo", "10"].map((x) => ({ type: "tableCell", attrs: { align: null }, content: [{ type: "text", text: x }] })) }] },
      { type: "placed", attrs: { what: "swipe", id: "w123", name: "Ronaldo or Messi, 10 questions", picture: false } }, { type: "placed", attrs: { what: "file", id: "f123", name: "Team photo", picture: true } },
      p("Read ", t("this", { type: "link", attrs: { href: "https://x.com/a", title: null, picture: false } }), " or https://x.com/b_c."), p(), p("After an empty line"),
    );
    expect(back(d)).toEqual(d);
    expect(write(d)).toBe(["## Hook", "They won **everything** in 2018.\nWhere are they *now*?", "- One\n- Two\n  - Two, inside", "1. First\n2. Second", "- [x] Record\n- [ ]", "> Said by nobody", "---", "| Player | Goals |\n| --- | --- |\n| Messi \\| Ronaldo | 10 |", "[Ronaldo or Messi, 10 questions](hub:swipe/w123)", "![Team photo](hub:file/f123)", "Read [this](https://x.com/a) or https://x.com/b_c.", "", "After an empty line"].join("\n\n"));
  });
  it("leaves ordinary words alone", () => {
    for (const s of ["[B-ROLL: Ronaldo crying]", "Harry & Mikey", "5 * 3", "a snake_case word", "About ~10% of them", "I <3 this", "£5m (or more)", "Messi: 10, Ronaldo: 7", "Goal!!! (no, really)", "[Harry]: Hello", "C'est la \"vie\"", "www.bbc.co.uk/sport is a site", "https://x.com/_a_/b*c*", "1.5 million", "#football", "-5 goals", "100%", "a | b"]) expect(write(doc(p(s))), s).toBe(s);
  });
  it("writes a mark at the start of a line so it is only a mark", () => {
    for (const s of ["1. not a list", "- not a list", "# not a heading", "> not a quote", "---", "[ ] not a tick", "+ one", "***", "```", "2) two", "* star", "|-|"]) { const d = doc(p(s)); expect(back(d), s).toEqual(d); expect(back(doc({ type: "bulletList", content: [li(p(s))] })), s).toEqual(doc({ type: "bulletList", content: [li(p(s))] })); }
  });
  it("keeps bold and italic in awkward places", () => {
    for (const c of [[t("Hook:", "bold"), "they won"], ["un", t("believ", "italic"), "able"], [t("a", "bold"), t("b", "italic"), "c"], [t("a", "bold"), t("b", "bold", "italic"), t("c", "italic")], ["x", t("!a!", "bold"), "y"], [t("a", "strike"), t("b", "bold")], ["*", t("a", "italic"), "*"]]) { const d = doc(p(...c)); expect(back(d), JSON.stringify(c)).toEqual(d); }
    expect(tidy(doc(p(t("Hook: ", "bold"), "they won ")))).toEqual(doc(p(t("Hook:", "bold"), " they won")));
  });
  it("comes back the same whatever is in it", () => {
    for (let i = 1; i <= 500; i++) { const d = dice(i).doc(), want = tidy(d), s = write(d), got = read(s); if (JSON.stringify(got) !== JSON.stringify(want)) expect({ seed: i, text: s, got }).toEqual({ seed: i, text: s, got: want }); }
    expect(back(doc({ type: "bulletList", content: [li(p("**"))] }))).toEqual(doc({ type: "bulletList", content: [li(p("**"))] }));
    expect(waysUsed[7], "something had to be written without its formatting").toBe(0);
  });
  it("reads anything, and settles after one save", () => {
    for (let i = 1; i <= 500; i++) { const s = dice(i).text(), a = read(s), b = read(write(a)); if (JSON.stringify(a) !== JSON.stringify(b)) expect({ seed: i, s, w: write(a), b }).toEqual({ seed: i, s, w: write(a), b: a }); }
  });
  it("never drops a word somebody else wrote", () => {
    const count = (s: string, w: string) => s.split(w).length;
    for (let i = 1; i <= 500; i++) { const s = dice(i).text(), got = JSON.stringify(read(s)); for (const w of ["Ronaldo", "Müller", "2018", "goal", "don’t"]) if (count(got, w) !== count(s, w)) expect({ seed: i, s, w, got }).toBe(0); }
  });
  it("leaves the blocks nobody touched exactly as their author wrote them", () => {
    const s = "Title words\n===\n# Hook\nThey __won__ it.\n\n* one\n* two\n\n\n\n\nA line   \nand another\n1) a\n2) b\n\n***\n| a | b |\n|--|:-:|\n| 1 | 2 |\nEnd.";
    const parts = readParts(s), was: Written[] = parts.map((x) => ({ text: x.text ?? writeBlock(x.block), gap: x.gap })); was.forEach((w, i) => { const next = was.slice(i + 1).find((x) => x.text); if (next) w.next = next; });
    const again = (i: number, not: string) => writeBlock(parts[i]!.block, not), all = (list: (Written | null)[]) => joinBlocks(list.map((w) => (w?.text ? w : null)), again);
    expect(all(was)).toBe(s);
    const at = parts.findIndex((x) => x.text?.includes("__won__")), one = [...was]; one[at] = { text: writeBlock(p("They lost it.")) };
    expect(all(one)).toBe(s.replace("# Hook\nThey __won__ it.", "# Hook\n\nThey lost it."));
    for (let i = 1; i <= 300; i++) {
      const t = dice(i).text(), ps = readParts(t), w: Written[] = ps.map((x) => ({ text: x.text ?? writeBlock(x.block), gap: x.gap })); w.forEach((x, k) => { const next = w.slice(k + 1).find((y) => y.text); if (next) x.next = next; });
      const got = joinBlocks(w.map((x) => (x.text ? x : null)), (k, not) => writeBlock(ps[k]!.block, not)); if (JSON.stringify(read(got)) !== JSON.stringify(read(t))) expect({ seed: i, t, got, now: read(got) }).toEqual({ seed: i, t, got, now: read(t) });
    }
  });
  it("never treats words as web code", () => {
    const d = read("<script>alert(1)</script>\n\n<img src=x onerror=alert(1)> **b**\n\n[go](javascript:alert(1)) ![p](https://x.com/p.png)");
    expect(JSON.stringify(d)).toContain("<script>alert(1)</script>"); expect(JSON.stringify(d)).toContain("<img src=x onerror=alert(1)>");
    expect(d.content![2]!.content!.map((x) => x.marks?.[0]?.attrs?.href ?? null)).toEqual(["javascript:alert(1)", null, "https://x.com/p.png"]);
  });
  it("shows a part that is nested absurdly deep as plain lines, keeps every letter, and leaves the rest of the page alone", () => {
    const deep = (b: Block): number => 1 + Math.max(0, ...(b.content ?? []).map(deep));
    for (const odd of [`${">".repeat(3000)} a`, `${"> - ".repeat(900)}a`, `${"1. ".repeat(3000)}a`, `${"- ".repeat(200)}a`, `${"*a ".repeat(700)}${"b*".repeat(700)}`]) {
      const page = `# Before\n\n${odd}\n\n## After`, d = read(page), parts = readParts(page); expect(d.content!.map((b) => b.type)).toEqual(["heading", "paragraph", "heading"]); expect(deep(d)).toBeLessThan(90);
      expect(parts.map((p) => p.text + p.gap).join("")).toBe(page); expect(read(write(d))).toEqual(d); // changed by somebody, it is still those words
    }
    const list = Array.from({ length: 20 }, (_, i) => `${"  ".repeat(i)}- level ${i + 1}`).join("\n"); expect(read(list).content![0]!.type).toBe("bulletList"); expect(deep(read(list))).toBeGreaterThan(40); // as deep as somebody might really go
  });
  it("finds web addresses in plain words", () => {
    expect(addressesIn("See https://x.com/a_(b), www.bbc.co.uk. or (https://y.com/z).").map((a) => a.href)).toEqual(["https://x.com/a_(b)", "https://www.bbc.co.uk", "https://y.com/z"]);
    expect(addressesIn("https:// www. xhttps://no.com http://a")).toHaveLength(1);
  });
});

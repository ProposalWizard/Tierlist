/** A page must come back from being saved exactly as it was left, whatever is in it. */
import { describe, expect, it } from "vitest";
import { addressesIn, joinBlocks, read, readParts, tidy, waysUsed, write, writeBlock, type Block, type Mark, type Written } from "../shared/markdown";

const p = (...c: (string | Block)[]): Block => ({ type: "paragraph", ...(c.length ? { content: c.map((x) => (typeof x === "string" ? { type: "text", text: x } : x)) } : {}) });
const t = (text: string, ...marks: (string | Mark)[]): Block => ({ type: "text", marks: marks.map((m) => (typeof m === "string" ? { type: m } : m)), text });
const br: Block = { type: "hardBreak" };
const doc = (...content: Block[]): Block => ({ type: "doc", content });
const li = (...content: Block[]): Block => ({ type: "listItem", content });
const back = (d: Block) => read(write(d));

/** Everything awkward somebody could type, thrown together at random but the same way every run. */
function dice(seed: number) {
  let s = seed; const r = () => { s = (s + 0x6d2b79f5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  const n = (k: number) => Math.floor(r() * k), one = <T,>(a: readonly T[]) => a[n(a.length)]!;
  const WORDS = ["Ronaldo", "the", "goal", "a", "I", "7", "2018", "é", "Müller", "⚽", "👨‍👩‍👧", "don’t", "3-0", "snake_case", "x_", "_y", "5*3", "**", "*", "_", "__", "~", "~~", "`", "``", "\\", "\\*", "[", "]", "(", ")", "[ ]", "[x]", "](", "!", "![", "<", ">", "<b>", "<br>", "</p>", "<https://x.com>", "&", "&amp;", "&#42;", "&lt;b", "#", "##", "-", "+", "1.", "2)", "12.", "---", "***", "___", "===", "|", "|-|", ":-:", "| a | b |", "~~~", "```", ":", "\"", "'", "https://knowitball.co.uk/a_b_c?x=1&y=2", "https://x.com/_a_/*b*", "www.bbc.co.uk/sport", "(https://x.com/a(b))", "a@b.com", "_a_b@c.com", "$1", "\u00a0", "  ", "\t", "é_", "*é", ".", ",", "…", "[B-ROLL: Ronaldo]", "[Harry]:", "[a]: b", "hub:swipe/abcd", "<!-- hi -->", "&nbsp;", "\u200b", "=", "{", "}", "^", "@Harry", "£5m"] as const;
  const text = () => { let o = ""; for (let i = 1 + n(6); i--;) o += (r() < 0.6 ? " " : "") + one(WORDS); return r() < 0.2 ? o + " " : o; };
  const HREF = ["https://x.com", "https://en.wikipedia.org/wiki/A_(b)", "https://x.com/?a=1&b=2", "hub:video/abcd1", "mailto:a@b.com", "https://x.com/a b", "https://x.com/)(", "https://x.com/?q=&amp;x", "/plan", "javascript:alert(1)"] as const;
  const marks = (): Mark[] => { const m: Mark[] = []; if (r() < 0.15) m.push({ type: "link", attrs: { href: one(HREF), title: r() < 0.2 ? one(["Hi", "a \"b\" \\c", "(x)"]) : null, picture: r() < 0.1 } }); for (const k of ["bold", "italic", "strike"]) if (r() < 0.22) m.push({ type: k }); if (r() < 0.08) m.push({ type: "code" }); return m; };
  const words = (breaks = true): Block[] => { const c: Block[] = []; for (let i = n(5); i--;) c.push(breaks && r() < 0.15 ? br : { type: "text", text: text(), marks: r() < 0.55 ? [] : marks() }); return c; };
  const list = (deep: number): Block => { const type = one(["bulletList", "orderedList", "taskList"]), items = Array.from({ length: 1 + n(4) }, () => ({ type: type === "taskList" ? "taskItem" : "listItem", ...(type === "taskList" ? { attrs: { checked: r() < 0.5 } } : {}), content: [{ type: "paragraph", content: words() }, ...(r() < 0.35 ? blocks(deep + 1, 2) : [])] })); return { type, attrs: type === "orderedList" ? { start: one([1, 1, 1, 0, 5, 9, 10, 99]) } : {}, content: items }; };
  const block = (deep: number): Block => {
    const k = r();
    if (k < 0.45 || deep > 3) return { type: "paragraph", content: words() };
    if (k < 0.55) return { type: "heading", attrs: { level: 1 + n(6) }, content: words(false) };
    if (k < 0.75) return list(deep);
    if (k < 0.82) return { type: "blockquote", content: blocks(deep + 1, 3) };
    if (k < 0.86) return { type: "horizontalRule" };
    if (k < 0.9) return { type: "codeBlock", attrs: { language: one([null, "js", "c++"]) }, content: r() < 0.2 ? [] : [{ type: "text", text: one(["a\nb", "```\nx", "  in\n\n out\n", "~~~", "\ttab", "\n", "# no", "> no\n- no", "a ```` b"]) }] };
    if (k < 0.95) { const w = 1 + n(3); return { type: "table", content: Array.from({ length: 1 + n(3) }, (_, y) => ({ type: "tableRow", content: Array.from({ length: w }, () => ({ type: y ? "tableCell" : "tableHeader", attrs: { align: one([null, null, "left", "right", "center"]) }, content: words() })) })) }; }
    return { type: "placed", attrs: { what: one(["swipe", "video", "board", "page", "file"]), id: one(["abcd", "w_1-2-3", "d123456"]), name: one(["Ronaldo or Messi, 10 questions", "a *b* _c_", "[x] `y` \\z", "", "!?"]), picture: r() < 0.3 } };
  };
  const blocks = (deep: number, most: number): Block[] => Array.from({ length: 1 + n(most) }, () => block(deep));
  return { doc: () => doc(...blocks(0, 7)), text: () => { let o = ""; for (let i = 1 + n(25); i--;) o += one([...WORDS, ...WORDS, "\n", "\n", "\n\n", "\n\n\n\n", "\n- ", "\n  - ", "\n    ", "\n1. ", "\n> ", "\n# ", "\n| a | b |\n|---|---|\n| c | d |\n", "\n```\n", "[n](hub:swipe/abcd)", "\n[n](hub:swipe/abcd)\n", "[l](https://x.com)", "**b**", "*i*", "\n* ", "\n- [ ] ", "\n- [x] a", "\r\n"]) + (r() < 0.6 ? " " : ""); return o; } };
}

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
    for (let i = 1; i <= 3000; i++) { const d = dice(i).doc(), want = tidy(d), s = write(d), got = read(s); if (JSON.stringify(got) !== JSON.stringify(want)) expect({ seed: i, text: s, got }).toEqual({ seed: i, text: s, got: want }); }
    expect(back(doc({ type: "bulletList", content: [li(p("**"))] }))).toEqual(doc({ type: "bulletList", content: [li(p("**"))] }));
    expect(waysUsed[7], "something had to be written without its formatting").toBe(0);
  });
  it("reads anything, and settles after one save", () => {
    for (let i = 1; i <= 3000; i++) { const s = dice(i).text(), a = read(s), b = read(write(a)); if (JSON.stringify(a) !== JSON.stringify(b)) expect({ seed: i, s, w: write(a), b }).toEqual({ seed: i, s, w: write(a), b: a }); }
  });
  it("never drops a word somebody else wrote", () => {
    const count = (s: string, w: string) => s.split(w).length;
    for (let i = 1; i <= 3000; i++) { const s = dice(i).text(), got = JSON.stringify(read(s)); for (const w of ["Ronaldo", "Müller", "2018", "goal", "don’t"]) if (count(got, w) !== count(s, w)) expect({ seed: i, s, w, got }).toBe(0); }
  });
  it("leaves the blocks nobody touched exactly as their author wrote them", () => {
    const s = "Title words\n===\n# Hook\nThey __won__ it.\n\n* one\n* two\n\n\n\n\nA line   \nand another\n1) a\n2) b\n\n***\n| a | b |\n|--|:-:|\n| 1 | 2 |\nEnd.";
    const parts = readParts(s), was: Written[] = parts.map((x) => ({ text: x.text ?? writeBlock(x.block), gap: x.gap })); was.forEach((w, i) => { const next = was.slice(i + 1).find((x) => x.text); if (next) w.next = next; });
    const again = (i: number, not: string) => writeBlock(parts[i]!.block, not), all = (list: (Written | null)[]) => joinBlocks(list.map((w) => (w?.text ? w : null)), again);
    expect(all(was)).toBe(s);
    const at = parts.findIndex((x) => x.text?.includes("__won__")), one = [...was]; one[at] = { text: writeBlock(p("They lost it.")) };
    expect(all(one)).toBe(s.replace("# Hook\nThey __won__ it.", "# Hook\n\nThey lost it."));
    for (let i = 1; i <= 1500; i++) {
      const t = dice(i).text(), ps = readParts(t), w: Written[] = ps.map((x) => ({ text: x.text ?? writeBlock(x.block), gap: x.gap })); w.forEach((x, k) => { const next = w.slice(k + 1).find((y) => y.text); if (next) x.next = next; });
      const got = joinBlocks(w.map((x) => (x.text ? x : null)), (k, not) => writeBlock(ps[k]!.block, not)); if (JSON.stringify(read(got)) !== JSON.stringify(read(t))) expect({ seed: i, t, got, now: read(got) }).toEqual({ seed: i, t, got, now: read(t) });
    }
  });
  it("never treats words as web code", () => {
    const d = read("<script>alert(1)</script>\n\n<img src=x onerror=alert(1)> **b**\n\n[go](javascript:alert(1)) ![p](https://x.com/p.png)");
    expect(JSON.stringify(d)).toContain("<script>alert(1)</script>"); expect(JSON.stringify(d)).toContain("<img src=x onerror=alert(1)>");
    expect(d.content![2]!.content!.map((x) => x.marks?.[0]?.attrs?.href ?? null)).toEqual(["javascript:alert(1)", null, "https://x.com/p.png"]);
  });
  it("finds web addresses in plain words", () => {
    expect(addressesIn("See https://x.com/a_(b), www.bbc.co.uk. or (https://y.com/z).").map((a) => a.href)).toEqual(["https://x.com/a_(b)", "https://www.bbc.co.uk", "https://y.com/z"]);
    expect(addressesIn("https:// www. xhttps://no.com http://a")).toHaveLength(1);
  });
});

/** Random pages for the tests: the same number always gives the same page. */
import type { Block, Mark } from "../shared/markdown";

const br: Block = { type: "hardBreak" };
const doc = (...content: Block[]): Block => ({ type: "doc", content });
/** Everything awkward somebody could type, thrown together at random but the same way every run. */
export function dice(seed: number) {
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

/** Texts of a trial day, as chats and people really wrote them. Only opened and left again, seven of them were saved, as if somebody had changed them. */
export const SEEN: [string, string][] = Object.entries({
  "a line break at the end": "Hello there.\n", "two line breaks at the end": "Hello there.\n\n", "nothing at the end": "Hello there.", "a list with stars": "* one\n* two", "bold with underscores": "__bold__ and _it_", "a list with 1)": "1) a\n2) b",
  "line breaks from Windows": "One\r\n\r\nTwo\r\n", "three empty lines": "One\n\n\n\nTwo", "a table": "| a | b |\n|---|---|\n| 1 | 2 |", "a line with two spaces after it": "One  \nTwo", "web code": "<b>x</b> text", "spaces at the start and the end": "   One\n\nTwo   ",
  "a bold line": "**0:33** Say \"x\"\n", "code": "```\nx = 1\n```\n", "a heading right above a list": "# A\n- x\n- y\n\n## B\ntext\n",
});

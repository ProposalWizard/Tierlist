/** Pasting from Google Docs, Word, Notion and web pages: what stays, what is left behind, and that nothing can come along that runs. */
import { describe, expect, it } from "vitest";
import { read, write } from "../shared/markdown";
import { blocksFrom, plainText, withEnds, type Spot } from "../web/src/screens/script/paste";

/** A tiny reader of web code, enough for these tests: the browser does this for real. */
const VOID = /^(br|hr|img|input|meta|link|col|base)$/;
function page(html: string): Spot {
  const make = (name: string, a: Record<string, string> = {}) => ({ nodeType: 1, nodeName: name.toUpperCase(), nodeValue: null, childNodes: [] as Spot[], getAttribute: (k: string) => a[k] ?? null }), root = make("body"), open = [root];
  const plain = (s: string) => s.replace(/&nbsp;/g, "\u00a0").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&middot;/g, "·").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
  for (const m of html.matchAll(/<!--[^]*?-->|<!\[[^>]*>|<\/([\w:]+)\s*>|<([\w:]+)((?:\s+[\w:-]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*\/?>|[^<]+/g)) {
    const at = open.at(-1)!; if (m[1]) { const i = open.findLastIndex((n) => n.nodeName === m[1]!.toUpperCase()); if (i > 0) open.length = i; continue; }
    if (m[2]) { const a: Record<string, string> = {}; for (const x of m[3]!.matchAll(/([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) a[x[1]!.toLowerCase()] = plain(x[2] ?? x[3] ?? x[4] ?? ""); const n = make(m[2], a); at.childNodes.push(n); if (!VOID.test(m[2].toLowerCase())) open.push(n); continue; }
    if (!m[0].startsWith("<!")) at.childNodes.push({ nodeType: 3, nodeName: "#text", nodeValue: plain(m[0]), childNodes: [] });
  }
  return root;
}
const paste = (html: string) => { const b = blocksFrom(page(html)); return b.length ? write({ type: "doc", content: b }) : ""; };

describe("pasting from Google Docs", () => {
  it("keeps headings, bold, links and lists, though the whole page is wrapped in a <b> that isn't bold", () => {
    expect(paste(`<meta charset='utf-8'><b style="font-weight:normal;" id="docs-internal-guid-1"><h2 dir="ltr" style="line-height:1.38;"><span style="font-size:16pt;font-weight:400;white-space:pre-wrap;">Hook</span></h2><p dir="ltr"><span style="font-weight:400;white-space:pre-wrap;">This team </span><span style="font-weight:700;white-space:pre-wrap;">won it all</span><span style="font-style:italic;white-space:pre-wrap;">. Where are they now?</span></p><br /><p dir="ltr"><a href="https://www.google.com/url?q=https://knowitball.co.uk/quiz%3Fa%3D1&amp;sa=D&amp;source=editors" style="text-decoration:none;"><span style="color:#1155cc;text-decoration:underline;">our quiz</span></a></p></b><br class="Apple-interchange-newline">`))
      .toBe("## Hook\n\nThis team **won it all**_. Where are they now?_\n\n[our quiz](https://knowitball.co.uk/quiz?a=1)");
  });
  it("keeps a list inside a list, which Google writes next to its line and not in it", () => {
    expect(paste(`<b style="font-weight:normal;"><ul><li dir="ltr" aria-level="1"><p dir="ltr" role="presentation"><span>Goalkeeper</span></p></li><ul><li dir="ltr" aria-level="2"><p role="presentation"><span>Alisson</span></p></li></ul><li dir="ltr" aria-level="1"><p role="presentation"><span>Defence</span></p></li></ul></b>`)).toBe("- Goalkeeper\n  - Alisson\n- Defence");
  });
  it("keeps tick lists with what was ticked", () => {
    expect(paste(`<ul style="list-style-type:none"><li role="checkbox" aria-checked="true" dir="ltr"><img src="data:image/png;base64,xx" alt="checked"><p>Badges</p></li><li role="checkbox" aria-checked="false"><img src="data:x"><p>Trophy</p></li></ul>`)).toBe("- [x] Badges\n- [ ] Trophy");
  });
  it("keeps a table as a plain grid", () => {
    expect(paste(`<div dir="ltr"><table style="border:none"><colgroup><col width="1"/></colgroup><tbody><tr style="height:0pt"><td style="x"><p><span style="font-weight:700">Player</span></p></td><td><p><span>Club</span></p></td></tr><tr><td><p>Salah</p></td><td><p>Liver</p><p>pool</p></td></tr></tbody></table></div>`)).toBe("| **Player** | Club |\n| --- | --- |\n| Salah | Liver pool |");
  });
});

describe("pasting from Word", () => {
  it("makes real lists out of paragraphs with a dot in front", () => {
    const li = (n: number, sign: string, words: string) => `<p class=MsoListParagraph style='text-indent:-18.0pt;mso-list:l0 level${n} lfo1'><![if !supportLists]><span style='font-family:Symbol'><span style='mso-list:Ignore'>${sign}<span style='font:7.0pt "Times New Roman"'>&nbsp;&nbsp;&nbsp; </span></span></span><![endif]>${words}<o:p></o:p></p>`;
    expect(paste(`<h1>The plan<o:p></o:p></h1><p class=MsoNormal>First <b>this</b>.<o:p></o:p></p>${li(1, "&middot;", "One")}${li(2, "o", "Inside one")}${li(1, "&middot;", "Two")}<p class=MsoNormal>Then:</p>${li(1, "1.", "Film")}${li(1, "2.", "Cut")}<p class=MsoNormal><o:p>&nbsp;</o:p></p>`))
      .toBe("# The plan\n\nFirst **this**.\n\n- One\n  - Inside one\n- Two\n\nThen:\n\n1. Film\n2. Cut");
  });
  it("leaves its page settings and hidden words behind", () => { expect(paste(`<html xmlns:o="urn"><head><title>x</title><style>p.MsoNormal{margin:0}</style><!--[if gte mso 9]><xml><w:WordDocument></w:WordDocument></xml><![endif]--></head><body><!--StartFragment--><p class=MsoTitle>Script</p><p>Say <span style='mso-hide:all;display:none'>secret</span>this</p><!--EndFragment--></body></html>`)).toBe("# Script\n\nSay this"); });
});

describe("pasting from anywhere else", () => {
  it("nothing that runs comes along", () => {
    const got = paste(`<p onclick="steal()">Hello <a href="javascript:alert(1)">press me</a> <a href="data:text/html,x">or me</a></p><script>alert(1)</script><style>*{display:none}</style><iframe src="https://evil.example"></iframe><img src=x onerror="alert(1)"><svg onload="alert(1)"><text>no</text></svg><object data="x">no</object><form action="https://evil.example"><input value="no"><button>no</button>Name</form>`);
    expect(got).toBe("Hello press me or me\n\nName"); expect(got).not.toMatch(/javascript|alert|evil|onclick/);
  });
  it("web code pasted as words stays words", () => { const got = paste("<p>&lt;img src=x onerror=alert(1)&gt; **not bold**</p>"); expect(read(got).content).toEqual([{ type: "paragraph", content: [{ type: "text", text: "<img src=x onerror=alert(1)> **not bold**" }] }]); });
  it("line breaks, quotes, code, lines and numbered lists", () => {
    expect(paste(`<div>One<br>Two</div><blockquote><p>Said <em>once</em></p></blockquote><pre><code>a  b\n  c</code></pre><hr><ol start="3"><li>Three</li><li>Four<ol><li>Deep</li></ol></li></ol>`)).toBe("One\nTwo\n\n> Said *once*\n\n```\na  b\n  c\n```\n\n---\n\n3. Three\n4. Four\n   1. Deep");
  });
  it("spaces from the way the page was written don't come along", () => { expect(paste(`<div>\n   <p>\n     Two   words\n   </p>\n\n   <p>&nbsp;</p>\n <p> <b> bold </b>next</p></div>`)).toBe("Two words\n\n**bold** next"); });
  it("a box made of a table with one column is only the words in it", () => { expect(paste("<table><tr><td><h3>Tip</h3><p>Keep it short</p></td></tr></table>")).toBe("### Tip\n\nKeep it short"); });
  it("web page tick lists", () => { expect(paste(`<ul class="contains-task-list"><li class="task-list-item"><input type="checkbox" checked=""> Done</li><li><input type="checkbox"> Not yet</li></ul>`)).toBe("- [x] Done\n- [ ] Not yet"); });
  it("a few words from a line keep the space at their ends; whole lines don't", () => {
    const ends = (html: string, words: string) => withEnds(blocksFrom(page(html)), words).map((b) => b.content?.map((c) => `${c.marks?.length ? "*" : ""}${c.text}`));
    expect(ends("<span>in <b>the</b> middle </span>", "in the middle ")).toEqual([["in ", "*the", " middle "]]);
    expect(ends("<b>bold</b>", " bold\u00a0")).toEqual([[" ", "*bold", " "]]);
    expect(ends("<p>One line</p>", "One line\n")).toEqual([["One line"]]); expect(ends("<p>One</p><p>Two</p>", " One\nTwo ")).toEqual([["One"], ["Two"]]); expect(withEnds([], " ")).toEqual([]);
  });
  it("words with nothing around them, and nothing at all", () => { expect(paste("just words")).toBe("just words"); expect(paste("<p> </p><img src=x>")).toBe(""); });
  it("a very deep page doesn't stop it", () => { expect(paste(`${"<div>".repeat(800)}deep${"</div>".repeat(800)}`)).toBe("deep"); });
});

describe("copying out of a page", () => {
  it("lists stay lists and the signs for bold are left out", () => {
    expect(plainText(read("## Hook\n\nThis **team** won\nit all\n\n- [x] Badges\n- [ ] Trophy\n\n1. One\n   - In\n2. Two\n\n[Ten questions](hub:swipe/w12345)\n\n| a | b |\n| --- | --- |\n| 1 | 2 |").content)).toBe("Hook\n\nThis team won\nit all\n\n[x] Badges\n[ ] Trophy\n\n1. One\n  - In\n2. Two\n\nTen questions\n\na\tb\n1\t2");
  });
});

/** The editor and the saved text are the same page: whatever can be saved can be opened, and opening changes nothing. */
import { EditorState, TextSelection } from "@tiptap/pm/state";
import { describe, expect, it } from "vitest";
import { read, tidy, write, type Block } from "../shared/markdown";
import { compare, counted } from "../web/src/screens/script/changes";
import { anew, Keeper, turnInto } from "../web/src/screens/script/keeper";
import { schemaOf } from "../web/src/screens/script/schema";
import { dice } from "./dice";

const schema = schemaOf(), page = (text: string) => { const k = new Keeper(schema); return { k, doc: k.open(text) }; };
const SCRIPT = "# Hook\n\nWho is __still__ there?\n* one\n* two\n\n\n\n[Guess the footballer](hub:swipe/w1234)\n\n| a | b |\n|--|--|\n| 1 | 2 |\n\nThe end, see www.bbc.co.uk";

describe("the editor", () => {
  it("opens every page that can be saved", () => {
    for (let i = 1; i <= 300; i++) { const d = tidy(dice(i).doc()), n = schema.nodeFromJSON(d); try { n.check(); } catch (e) { throw new Error(`page ${i}: ${String(e)}`); } if (JSON.stringify(tidy(n.toJSON() as Block)) !== JSON.stringify(d)) expect({ i, d: tidy(n.toJSON() as Block) }).toEqual({ i, d }); }
  });
  it("saves a page nobody touched letter for letter", () => {
    const { k, doc } = page(SCRIPT); expect(k.text(doc)).toBe(SCRIPT);
    for (let i = 1; i <= 200; i++) { const t = dice(i).text(), { k, doc } = page(t); if (JSON.stringify(read(k.text(doc))) !== JSON.stringify(read(t))) expect({ i, t, got: k.text(doc) }).toBe(""); }
  });
  it("leaves a list with dots and ticks, and words right above an example, as they were written", () => {
    const mixed = "* one\n* two\n* [ ] film it\n* [x] cut it\n\nLook at this:\n[Guess](hub:swipe/w1234)\nand then\n\nThe end", { k, doc } = page(mixed); expect(doc.childCount).toBe(6); expect(k.text(doc)).toBe(mixed);
    const typed = (d: typeof doc, before: string, add: string) => { let at = -1; d.descendants((n, p) => { if (n.isText && n.text!.includes(before)) at = p + n.text!.indexOf(before) + before.length; }); return EditorState.create({ doc: d }).tr.insertText(add, at).doc; };
    expect(k.text(typed(doc, "The end", "."))).toBe(`${mixed}.`); // a word somewhere else touches neither
    expect(k.text(typed(doc, "two", " more"))).toBe("- one\n- two more\n\n- [ ] film it\n- [x] cut it\n\nLook at this:\n[Guess](hub:swipe/w1234)\nand then\n\nThe end"); // a word in it: it is written again, in one style
    expect(k.text(typed(doc, "and then", " this"))).toBe("* one\n* two\n* [ ] film it\n* [x] cut it\n\nLook at this:\n\n[Guess](hub:swipe/w1234)\n\nand then this\n\nThe end");
  });
  it("writes only the paragraph somebody changed", () => {
    const { k, doc } = page(SCRIPT), at = doc.child(0).nodeSize + 1, tr = EditorState.create({ doc }).tr.insertText("So, ", at, at);
    expect(k.text(tr.doc)).toBe(SCRIPT.replace("Who is __still__ there?\n", "So, Who is **still** there?\n\n"));
  });
  it("puts somebody else's change in place and leaves the cursor where it was", () => {
    const { k, doc } = page(SCRIPT), end = doc.content.size - 1, state = EditorState.create({ doc, selection: TextSelection.create(doc, end - 3) }), theirs = SCRIPT.replace("there?", "here today?").replace("* two", "* two\n* three");
    const next = k.open(theirs), tr = turnInto(state.tr, next); expect(tr.doc.eq(next)).toBe(true); expect(tr.doc.textBetween(tr.selection.from, tr.doc.content.size - 1)).toBe(".uk".slice(0)); k.remember(tr.doc, theirs); expect(k.text(tr.doc)).toBe(theirs);
    // In the very paragraph the cursor is in: it stays between the same two words.
    const one = page("Who is still there today?"), s2 = EditorState.create({ doc: one.doc, selection: TextSelection.create(one.doc, 14) }), t2 = turnInto(s2.tr, one.k.open("So who is still there today, then?")); expect(t2.doc.textBetween(1, t2.selection.from)).toBe("So who is still ");
  });
  it("leaves the cursor alone wherever the other change is", () => {
    // `|` is the cursor; an empty line at the end is one the editor keeps there, and is not in the saved text.
    const stand = (from: string, to: string, spare = 0) => {
      const p = page(from.replace("|", "")), before = from.split("|")[0]!.split("\n").at(-1)!.replace(/^(?:#+ |\d+\. |[\s>*-]*(?:\[.\] )?)/, ""); let doc = p.doc; for (let i = 0; i < spare; i++) doc = doc.copy(doc.content.addToEnd(schema.nodes.paragraph!.create()));
      let at = -1; doc.descendants((n, pos) => { if (n.isText && at < 0 && n.text!.includes(before) && (before || from.startsWith("|"))) at = pos + n.text!.indexOf(before) + before.length; }); if (!from.includes("|")) at = doc.content.size - 1;
      const s = EditorState.create({ doc, selection: TextSelection.create(doc, at) }), tr = turnInto(s.tr, p.k.open(to)); expect(p.k.text(tr.doc)).toBe(to); const { $from } = tr.selection; return `${$from.parent.textBetween(0, $from.parentOffset)}|${$from.parent.textBetween($from.parentOffset, $from.parent.content.size)}`;
    };
    const was = anew.times;
    expect(stand("Top\n\nIn the middle| of it\n\n- [ ] Last", "Top, changed\n\nA new one\n\nIn the middle of it\n\n- [ ] Last", 1)).toBe("In the middle| of it"); // the page ends with a list
    expect(stand("Top\n\nMiddle| here\n\nEnd", "Top one\n\nMiddle here\n\nEnd too\n\nAnd more")).toBe("Middle| here"); // changed above and below
    expect(stand("- one\n- two| words\n- three", "- one, changed\n- two words\n- three\n- four")).toBe("two| words"); // in the same list
    expect(stand("- [ ] one\n- [ ] two| words", "- [x] one\n- [x] two words")).toBe("two| words"); // ticked by somebody else, even this very line
    expect(stand("## Hook| here\n\nWords", "# Hook here\n\nWords")).toBe("Hook| here"); expect(stand("> Said| once\n\nWords", "> Said once, or twice\n\nWords")).toBe("Said| once, or twice");
    expect(stand("Top\n\nEnd", "Top\n\nEnd\n\nMore", 2)).toBe("|"); expect(anew.times).toBe(was); // on an empty line at the end: it stays there
  });
  it("can turn any page into any other", () => {
    const was = anew.times; for (let i = 1; i <= 150; i++) { const a = schema.nodeFromJSON(tidy(dice(i).doc())), b = schema.nodeFromJSON(tidy(i % 2 ? dice(i + 9000).doc() : { type: "doc", content: [...(a.toJSON() as Block).content!.slice(0, 2), ...dice(i + 5000).doc().content!, ...(a.toJSON() as Block).content!.slice(2)] })); const tr = turnInto(EditorState.create({ doc: a }).tr, b); if (!tr.doc.eq(b) && write(tr.doc.toJSON() as Block) !== write(b.toJSON() as Block)) expect(write(tr.doc.toJSON() as Block)).toBe(write(b.toJSON() as Block)); } expect(anew.times).toBe(was);
  });
});

const side = (list: Block[], not: string): string => list.map((b) => (b.attrs?.change === not || b.marks?.some((m) => m.type === not) ? "" : b.type === "hardBreak" ? "\n" : b.type === "placed" ? String(b.attrs!.name) : (b.text ?? side(b.content ?? [], not)))).join("");
const said = (text: string) => side(read(text).content!, "").replace(/\s+/g, "");
describe("what changed", () => {
  it("holds both versions, whole", () => {
    for (let i = 1; i <= 200; i++) {
      const a = write(dice(i).doc()), b = i % 3 ? write({ type: "doc", content: [...read(a).content!.slice(0, 2), ...dice(i + 7000).doc().content!, ...read(a).content!.slice(3)] }) : write(dice(i + 7000).doc()), got = compare(a, b);
      if (side(got, "removed").replace(/\s+/g, "") !== said(b)) expect({ i, a, b, got }).toBe("the new version"); if (side(got, "added").replace(/\s+/g, "") !== said(a)) expect({ i, a, b, got }).toBe("the old version");
    }
  });
  it("never makes a live link of an address that isn't a web address, and keeps the words as they were written", () => {
    const drawn = (href: string) => { const text = `See [go](${href})`, p = page(text), m = p.doc.firstChild!.lastChild!.marks[0]; expect(p.k.text(p.doc)).toBe(text); return m && (m.type.spec.toDOM!(m, true) as readonly unknown[]); };
    for (const bad of ["javascript:alert(1)", "JaVaScRiPt:alert(1)", "data:text/html,hello", "//elsewhere.com", "/knowitball/settings", "vbscript:x", "file:///etc/hosts", "hub:nowhere/x"]) expect(drawn(bad), bad).toEqual(["span", 0]);
    for (const good of ["https://bbc.co.uk", "HTTP://bbc.co.uk/a?b=c", "mailto:a@example.com", "hub:swipe/w1234"]) expect(drawn(good)?.[0], good).toBe("a");
  });
  it("marks only the words that are different", () => {
    const got = compare("# Hook\n\nWho is still there?\n\n- one\n- two", "# Hook\n\nWho of them is still there?\n\n- one\n- two\n- three\n\nThe end.");
    expect(got[1]!.content).toEqual([{ type: "text", text: "Who " }, { type: "text", marks: [{ type: "added" }], text: "of them " }, { type: "text", text: "is still there?" }]);
    expect(got[2]!.content!.map((x) => x.attrs?.change ?? null)).toEqual([null, null, "added"]); expect(got[3]!.attrs).toEqual({ change: "added" }); expect(counted(got)).toEqual({ added: 5, removed: 0 });
    expect(compare("One line here", "Quite another thing").map((b) => b.attrs?.change)).toEqual(["removed", "added"]);
    expect(compare("- [ ] Record", "- [x] Record")[0]!.content![0]!.attrs).toEqual({ checked: true, ticked: "on" }); expect(counted(compare("a line", "# a line"))).toEqual({ added: 0, removed: 0 });
  });
  it("stays quick on a long page", () => {
    const long = Array.from({ length: 300 }, (_, i) => `Paragraph ${i} says ${"many words ".repeat(8)}and ends.`), was = long.join("\n\n"), now = long.map((l, i) => (i % 7 ? l : l.replace("many", "some"))).join("\n\n"), from = performance.now();
    expect(counted(compare(was, now))).toEqual({ added: 43, removed: 43 }); expect(performance.now() - from).toBeLessThan(1500);
  });
});

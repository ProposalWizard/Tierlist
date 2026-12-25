/** The editor and the saved text are the same page: whatever can be saved can be opened, and opening changes nothing. */
import { EditorState, TextSelection } from "@tiptap/pm/state";
import { describe, expect, it } from "vitest";
import { read, tidy, write, type Block } from "../shared/markdown";
import { compare, counted } from "../web/src/screens/script/changes";
import { Keeper, turnInto } from "../web/src/screens/script/keeper";
import { schemaOf } from "../web/src/screens/script/schema";
import { dice } from "./dice";

const schema = schemaOf(), page = (text: string) => { const k = new Keeper(schema); return { k, doc: k.open(text) }; };
const SCRIPT = "# Hook\n\nWho is __still__ there?\n* one\n* two\n\n\n\n[Guess the footballer](hub:swipe/w1234)\n\n| a | b |\n|--|--|\n| 1 | 2 |\n\nThe end, see www.bbc.co.uk";

describe("the editor", () => {
  it("opens every page that can be saved", () => {
    for (let i = 1; i <= 1500; i++) { const d = tidy(dice(i).doc()), n = schema.nodeFromJSON(d); try { n.check(); } catch (e) { throw new Error(`page ${i}: ${String(e)}`); } if (JSON.stringify(tidy(n.toJSON() as Block)) !== JSON.stringify(d)) expect({ i, d: tidy(n.toJSON() as Block) }).toEqual({ i, d }); }
  });
  it("saves a page nobody touched letter for letter", () => {
    const { k, doc } = page(SCRIPT); expect(k.text(doc)).toBe(SCRIPT);
    for (let i = 1; i <= 800; i++) { const t = dice(i).text(), { k, doc } = page(t); if (JSON.stringify(read(k.text(doc))) !== JSON.stringify(read(t))) expect({ i, t, got: k.text(doc) }).toBe(""); }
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
  it("can turn any page into any other", () => {
    for (let i = 1; i <= 600; i++) { const a = schema.nodeFromJSON(tidy(dice(i).doc())), b = schema.nodeFromJSON(tidy(i % 2 ? dice(i + 9000).doc() : { type: "doc", content: [...(a.toJSON() as Block).content!.slice(0, 2), ...dice(i + 5000).doc().content!, ...(a.toJSON() as Block).content!.slice(2)] })); const tr = turnInto(EditorState.create({ doc: a }).tr, b); if (!tr.doc.eq(b)) expect(write(tr.doc.toJSON() as Block)).toBe(write(b.toJSON() as Block)); }
  });
});

const side = (list: Block[], not: string): string => list.map((b) => (b.attrs?.change === not || b.marks?.some((m) => m.type === not) ? "" : b.type === "hardBreak" ? "\n" : b.type === "placed" ? String(b.attrs!.name) : (b.text ?? side(b.content ?? [], not)))).join("");
const said = (text: string) => side(read(text).content!, "").replace(/\s+/g, "");
describe("what changed", () => {
  it("holds both versions, whole", () => {
    for (let i = 1; i <= 800; i++) {
      const a = write(dice(i).doc()), b = i % 3 ? write({ type: "doc", content: [...read(a).content!.slice(0, 2), ...dice(i + 7000).doc().content!, ...read(a).content!.slice(3)] }) : write(dice(i + 7000).doc()), got = compare(a, b);
      if (side(got, "removed").replace(/\s+/g, "") !== said(b)) expect({ i, a, b, got }).toBe("the new version"); if (side(got, "added").replace(/\s+/g, "") !== said(a)) expect({ i, a, b, got }).toBe("the old version");
    }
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

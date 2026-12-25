/** Putting examples, tables and pictures into a page: where they land, where the cursor goes, and that undoing is one step. */
import { EditorState, NodeSelection, TextSelection, type Transaction } from "@tiptap/pm/state";
import { describe, expect, it } from "vitest";
import { write, type Block } from "../shared/markdown";
import { Keeper } from "../web/src/screens/script/keeper";
import { boxBelow, move, nextBox, placedIn, placedNode, put, putTable, takeOut, writeAfter } from "../web/src/screens/script/moves";
import { schemaOf } from "../web/src/screens/script/schema";

const schema = schemaOf(), ten = placedNode(schema, { what: "swipe", id: "w12345", name: "Ten questions" }), CARD = "[Ten questions](hub:swipe/w12345)";
/** A page with the cursor where the | is. A line with only | is an empty line. */
function at(text: string): EditorState {
  const doc = new Keeper(schema).open(text.replace(/^\|$/m, "§")); let from = 0; doc.descendants((n, p) => { const i = n.text?.search(/[|§]/) ?? -1; if (i >= 0) from = p + i; });
  const s = EditorState.create({ doc }), tr = s.tr.delete(from, from + 1); return EditorState.create({ doc: tr.doc, selection: TextSelection.create(tr.doc, from) });
}
/** The page as saved, with | where the cursor is. */
const show = (tr: Transaction | null) => { if (!tr) return "nothing"; tr.doc.check(); const s = tr.selection; if (s instanceof NodeSelection) return write(tr.doc.toJSON() as Block).replace(/\n\n+/g, "\n"); return write(tr.insertText("|").doc.toJSON() as Block).replaceAll("\\|", "|").replace(/\n\n+/g, "\n"); };
const add = (text: string) => { const s = at(text), tr = s.tr; put(tr, [ten]); return show(tr); };

describe("putting an example into the page", () => {
  it("takes the place of the empty line the cursor is on", () => { expect(add("Before\n\n|\n\nAfter")).toBe(`Before\n${CARD}\n|\nAfter`); expect(add("|")).toBe(`${CARD}\n|`); });
  it("goes under the paragraph the cursor is in, and never cuts it", () => { expect(add("One | two\n\nThree")).toBe(`One  two\n${CARD}\n|\nThree`); expect(add("# He|ad")).toBe(`# Head\n${CARD}\n|`); expect(add("> quo|te\n\nAfter")).toBe(`> quote\n${CARD}\n|\nAfter`); });
  it("goes right under the line of a list, and a numbered list counts on", () => {
    expect(add("- a|\n- b\n- c")).toBe(`- a\n${CARD}\n|\n- b\n- c`); expect(add("1. a\n2. b|\n3. c")).toBe(`1. a\n2. b\n${CARD}\n|\n3. c`); expect(add("- a\n- b|")).toBe(`- a\n- b\n${CARD}\n|`);
    expect(add("- a\n  - in|side\n- b")).toBe(`- a\n  - inside\n${CARD}\n|\n- b`); expect(add("- [ ] a|\n- [x] b")).toBe(`- [ ] a\n${CARD}\n|\n- [x] b`);
  });
  it("takes the place of an empty line in a list", () => {
    const s = at("- a|\n- b"), split = EditorState.create({ doc: s.doc, selection: s.selection }), tr = split.tr.split(s.selection.from, 2); put(tr, [ten]); expect(show(tr)).toBe(`- a\n${CARD}\n|\n- b`);
    const last = at("- a\n- b|"), t2 = last.tr.split(last.selection.from, 2); put(t2, [ten]); expect(show(t2)).toBe(`- a\n- b\n${CARD}\n|`); const only = at("- §"), t3 = only.tr; put(t3, [ten]); expect(show(t3)).toBe(`${CARD}\n|`);
  });
  it("goes under a table, not into it", () => { expect(add("| a | b |\n| --- | --- |\n| 1§ | 2 |")).toBe(`| a | b |\n| --- | --- |\n| 1 | 2 |\n${CARD}\n|`); });
  it("with words below it, it can be picked up instead of leaving an empty line", () => {
    const s = at("One|\n\nTwo"), tr = s.tr; put(tr, [ten], undefined, true); expect(tr.selection instanceof NodeSelection && tr.selection.node.attrs.id).toBe("w12345"); expect(write(tr.doc.toJSON() as Block)).toBe(`One\n\n${CARD}\n\nTwo`);
    const end = at("One|"), t2 = end.tr; put(t2, [ten], undefined, true); expect(show(t2)).toBe(`One\n${CARD}\n|`);
  });
  it("several at once, in order", () => { const s = at("x|"), tr = s.tr; put(tr, [ten, placedNode(schema, { what: "video", id: "v12345", name: "Ours" })]); expect(show(tr)).toBe(`x\n${CARD}\n[Ours](hub:video/v12345)\n|`); });
});

describe("a card in the page", () => {
  const s = at(`A\n\n${CARD}\n\nB|`), pos = placedIn(s.doc)[0]!.pos;
  it("moves up and down, and stops at the ends", () => { expect(show(move(s, pos, -1))).toBe(`${CARD}\nA\nB`); expect(show(move(s, pos, 1))).toBe(`A\nB\n${CARD}`); expect(move(at(`${CARD}\n\nx|`), 0, -1)).toBeNull(); });
  it("can be taken out, even when it is all there is", () => { expect(show(takeOut(s, pos))).toBe("A|\nB"); const lone = EditorState.create({ doc: schema.node("doc", null, [ten]) }); expect(show(takeOut(lone, 0))).toBe("|"); });
  it("typing while it is selected writes under it and never wipes it", () => { const on = s.apply(s.tr.setSelection(NodeSelection.create(s.doc, pos))); expect(show(writeAfter(on, "Hi"))).toBe(`A\n${CARD}\nHi|\nB`); expect(writeAfter(s, "x")).toBeNull(); });
});

describe("tables", () => {
  const go = (s: EditorState, f: typeof nextBox) => { let out: Transaction | null = null; const did = f(s, (tr) => { out = tr; }); return did ? out : null; }, T = "| a | b |\n| --- | --- |\n", said = (tr: Transaction | null) => show(tr && tr.insertText("§")).replace("§|", "§").replace(/ +(?=\|)/g, " ");
  it("starts with a heading row and the cursor in its first box", () => { expect(said(putTable(at("Shots|").tr))).toBe("Shots\n| § | | |\n| --- | --- | --- |\n| | | |\n| | | |"); });
  it("Tab goes to the next box and makes a row after the last", () => { expect(said(go(at(`${T}| 1§ | 2 |`), nextBox))).toBe(`${T}| 1 | 2§ |`); expect(said(go(at(`${T}| 1 | 2§ |`), nextBox))).toBe(`${T}| 1 | 2 |\n| § | |`); expect(said(go(at(`${T}| 1 | 2§ |`), (s, d) => nextBox(s, d, -1)))).toBe(`${T}| 1§ | 2 |`); });
  it("Enter goes down, makes a row, and on an empty last row leaves the table", () => {
    expect(said(go(at("| a | b§ |\n| --- | --- |\n| 1 | 2 |"), boxBelow))).toBe(`${T}| 1 | 2§ |`); expect(said(go(at(`${T}| 1 | 2§ |`), boxBelow))).toBe(`${T}| 1 | 2 |\n| | § |`);
    const s = at(`${T}| 1§ | 2 |\n|  |  |`), below = s.apply(go(s, boxBelow)!); expect(said(go(below, boxBelow))).toBe(`${T}| 1 | 2 |\n§`);
  });
});

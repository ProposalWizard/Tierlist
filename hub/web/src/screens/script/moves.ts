/** Putting things into a page and moving them about. Each one only writes on a transaction, so undo takes it back in one step, and the tests can do it without a screen. */
import type { Node, NodeType, Schema } from "@tiptap/pm/model";
import { NodeSelection, Selection, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import { addRowAfter, CellSelection, deleteRow, goToNextCell, isInTable, selectedRect } from "@tiptap/pm/tables";
import type { Ref } from "../../../../shared/page";

const kind = (s: Schema, name: string): NodeType => s.nodes[name]!;
const blank = (n: Node | null | undefined) => n?.type.name === "paragraph" && !n.content.size;
export const placedNode = (s: Schema, r: Omit<Ref, "picture"> & { picture?: boolean }): Node => kind(s, "placed").create({ what: r.what, id: r.id, name: r.name, picture: !!r.picture });

/**
 * Puts blocks into the page: on the empty line the cursor is on, or right under the paragraph or the list line it is in.
 * The cursor then stands on an empty line after them. With `pick` and more words below, the thing itself is picked up instead,
 * so no empty line is left behind (typing still goes under it). Gives the place where the first one is.
 */
export function put(tr: Transaction, nodes: readonly Node[], at = tr.selection.to, pick = false): number {
  const s = tr.doc.type.schema, $at = tr.doc.resolve(Math.min(at, tr.doc.content.size)); let pos = $at.pos;
  if ($at.depth) {
    const top = $at.node(1), item = /List$/.test(top.type.name) && $at.depth > 1 ? $at.node(2) : null; pos = $at.after(1);
    if (blank(top)) { pos = $at.before(1); tr.delete(pos, $at.after(1)); if (!tr.doc.childCount) pos = 0; }
    else if (item) {
      // In the middle of a list: the list opens up, and a numbered one counts on afterwards.
      const i = $at.index(1), gone = item.childCount === 1 && !item.firstChild!.content.size, last = i === top.childCount - 1, from = $at.before(2), to = $at.after(2);
      const rest = (n: number) => [{ type: top.type, attrs: top.type.name === "orderedList" ? { ...top.attrs, start: Number(top.attrs.start ?? 1) + n } : top.attrs }];
      if (gone && top.childCount === 1) { pos = $at.before(1); tr.delete(pos, $at.after(1)); }
      else if (gone) { tr.delete(from, to); if (last) pos = $at.after(1) - (to - from); else if (!i) pos = $at.before(1); else { tr.split(from, 1, rest(i)); pos = from + 1; } }
      else if (!last) { tr.split(to, 1, rest(i + 1)); pos = to + 1; }
    }
  }
  // Taking the only line out of a page leaves an empty one behind: it is used, not pushed down.
  const left = tr.doc.resolve(pos).nodeAfter; if (tr.doc.childCount === 1 && blank(left)) tr.replaceWith(pos, pos + left!.nodeSize, nodes); else tr.insert(pos, nodes);
  const after = pos + nodes.reduce((n, x) => n + x.nodeSize, 0), next = tr.doc.resolve(after).nodeAfter;
  if (pick && next && !blank(next)) return tr.setSelection(NodeSelection.create(tr.doc, after - nodes.at(-1)!.nodeSize)).scrollIntoView(), pos;
  if (!blank(next)) tr.insert(after, kind(s, "paragraph").create());
  return tr.setSelection(TextSelection.create(tr.doc, after + 1)).scrollIntoView(), pos;
}

/** Takes away "/head" that was typed to find something in the list. */
export const cutWords = (tr: Transaction, from: number, to: number) => (to > from ? tr.delete(from, to) : tr);

/** An empty table: a heading row and two rows under it, with the cursor in the first box. */
export function putTable(tr: Transaction, wide = 3, high = 3): Transaction {
  const s = tr.doc.type.schema, row = (y: number) => kind(s, "tableRow").create(null, Array.from({ length: wide }, () => kind(s, y ? "tableCell" : "tableHeader").create())), pos = put(tr, [kind(s, "table").create(null, Array.from({ length: high }, (_, y) => row(y)))]);
  return tr.setSelection(TextSelection.create(tr.doc, pos + 3)).scrollIntoView();
}

/** Every placed thing in the page, with where it stands. */
export function placedIn(doc: Node): { pos: number; ref: Ref }[] { const out: { pos: number; ref: Ref }[] = []; doc.forEach((n, pos) => { if (n.type.name === "placed") out.push({ pos, ref: n.attrs as Ref }); }); return out; }
/** Moves the block at this place one up or down. False when it is at the end already. */
export function move(state: EditorState, pos: number, by: -1 | 1): Transaction | null {
  const $p = state.doc.resolve(pos), i = $p.index(0), me = state.doc.child(i), other = i + by >= 0 && i + by < state.doc.childCount ? state.doc.child(i + by) : null; if (!other || (by > 0 && blank(other) && i + 2 >= state.doc.childCount)) return null;
  const tr = state.tr.delete(pos, pos + me.nodeSize), to = by < 0 ? pos - other.nodeSize : pos + other.nodeSize; tr.insert(to, me); return tr.setSelection(NodeSelection.create(tr.doc, to)).scrollIntoView();
}
/** Takes the block at this place out. */
export function takeOut(state: EditorState, pos: number): Transaction { const n = state.doc.nodeAt(pos)!, tr = state.tr.delete(pos, pos + n.nodeSize); if (!tr.doc.childCount) tr.insert(0, kind(tr.doc.type.schema, "paragraph").create()); return tr.setSelection(Selection.near(tr.doc.resolve(Math.min(pos, tr.doc.content.size)), -1)); }
/** A new line right after the thing that is selected, to write on. With `words`: those, so typing never wipes a card. */
export function writeAfter(state: EditorState, words = ""): Transaction | null {
  const { selection: sel } = state; if (!(sel instanceof NodeSelection) || sel.node.type.name !== "placed") return null;
  const next = state.doc.resolve(sel.to).nodeAfter, tr = state.tr; if (!blank(next)) tr.insert(sel.to, kind(state.schema, "paragraph").create());
  if (words) tr.insertText(words, sel.to + 1); return tr.setSelection(TextSelection.create(tr.doc, sel.to + 1 + words.length)).scrollIntoView();
}

/* ------------------------------------------------ tables */
type Send = ((tr: Transaction) => void) | undefined;
/** The next box (or the one before), at the end of its words, so typing never wipes them. A new row after the last one. */
export function nextBox(state: EditorState, send: Send, by: 1 | -1 = 1): boolean {
  if (!isInTable(state)) return false; if (goToNextCell(by)(state, send && ((tr) => send(tr.setSelection(TextSelection.create(tr.doc, tr.selection.to)).scrollIntoView()))) || by < 0) return true; const r = selectedRect(state);
  return addRowAfter(state, (tr) => { const map = r.tableStart + r.map.map[(r.map.height - 1) * r.map.width]!, row = tr.doc.resolve(map).after(); send?.(tr.setSelection(TextSelection.create(tr.doc, row + 2)).scrollIntoView()); });
}
/** The box below. On the last row it makes a new one, and an empty last row means the table is finished. */
export function boxBelow(state: EditorState, send: Send): boolean {
  if (!isInTable(state) || state.selection instanceof CellSelection) return isInTable(state); const { map, tableStart, table, top, left } = selectedRect(state), at = (y: number) => tableStart + map.map[y * map.width + left]!;
  if (top < map.height - 1) { send?.(state.tr.setSelection(TextSelection.create(state.doc, at(top + 1) + 1 + state.doc.nodeAt(at(top + 1))!.content.size)).scrollIntoView()); return true; }
  if (top > 1 && !table.child(top).textContent.trim()) {
    return deleteRow(state, (tr) => { const end = tr.mapping.map(tableStart - 1 + table.nodeSize), next = tr.doc.resolve(end).nodeAfter; if (!next?.isTextblock) tr.insert(end, kind(state.schema, "paragraph").create()); send?.(tr.setSelection(TextSelection.create(tr.doc, end + 1)).scrollIntoView()); });
  }
  return addRowAfter(state, (tr) => { const row = tr.doc.resolve(at(top)).after(); let p = row + 1; for (let i = 0; i < left; i++) p += tr.doc.nodeAt(p)!.nodeSize; send?.(tr.setSelection(TextSelection.create(tr.doc, p + 1)).scrollIntoView()); });
}

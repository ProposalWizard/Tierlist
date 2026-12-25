/**
 * Between the saved text of a page and the page in the editor. It remembers the exact words each block was read from, so
 * a block nobody touched is saved letter for letter as its author wrote it, and only what changed is written again.
 */
import type { Node, Schema } from "@tiptap/pm/model";
import type { Transaction } from "@tiptap/pm/state";
import { joinBlocks, read, readParts, tidy, write, writeBlock, type Block, type Written } from "../../../../shared/markdown";
import { matches } from "./changes";

const empty = (n: Node) => n.type.name === "paragraph" && !n.content.size;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export class Keeper {
  private kept = new WeakMap<Node, Written>();
  constructor(readonly schema: Schema) {}

  /** Saved text as a page for the editor. */
  open(text: string): Node {
    const parts = readParts(text), doc = this.schema.nodeFromJSON({ type: "doc", content: parts.length ? parts.map((p) => p.block) : [{ type: "paragraph" }] }) as Node;
    this.remember(doc, text); return doc;
  }
  /** These blocks were written like this. Asked again after somebody else's change has been put in the page. */
  remember(doc: Node, text: string) {
    let last: Written | null = null; const parts = readParts(text); if (doc.childCount < parts.length) return;
    parts.forEach((p, i) => { if (!p.text) { if (p.text === null) last = null; return; } const w: Written = { text: p.text, gap: p.gap }; if (last) last.next = w; last = w; this.kept.set(doc.child(i), w); });
  }
  /** The page as the text to save. `quick` leaves out the last check, for a copy that is made while somebody types. */
  text(doc: Node, quick = false): string {
    const list: (Written | null)[] = []; doc.forEach((n) => list.push(empty(n) ? null : this.of(n)));
    const out = joinBlocks(list, (i, not) => writeBlock(doc.child(i).toJSON() as Block, not)); if (quick) return out; const page = doc.toJSON() as Block;
    // The words as they were typed can mean something else next to a new neighbour. Then the whole page is written afresh.
    return same(read(out), tidy(page)) ? out : write(page);
  }
  private of(n: Node): Written | null {
    let w = this.kept.get(n); if (!w) this.kept.set(n, (w = { text: writeBlock(n.toJSON() as Block) })); return w.text ? w : null;
  }
}

interface Piece { key: string; at: number; size: number }
/** The words of a line with their places in it. */
function pieces(line: Node): Piece[] {
  const out: Piece[] = []; line.forEach((n, at) => { const marks = n.marks.map((m) => m.type.name + JSON.stringify(m.attrs)).join(); if (!n.isText) { out.push({ key: `<${n.type.name}>`, at, size: n.nodeSize }); return; } for (const m of n.text!.matchAll(/\s+|\S+/g)) out.push({ key: `${marks} ${m[0]}`, at: at + m.index, size: m[0].length }); });
  return out;
}
/** Turns the page into another version of itself, changing only what is different, so the cursor, the scroll and undo stay where they were. */
export function turnInto(tr: Transaction, next: Node): Transaction {
  const now = tr.doc, a = now.childCount, b = next.childCount; let top = 0, end = 0;
  while (top < a && top < b && now.child(top).eq(next.child(top))) top++;
  while (end < a - top && end < b - top && now.child(a - 1 - end).eq(next.child(b - 1 - end))) end++;
  if (top === a && top === b) return tr;
  const at = (doc: Node, i: number) => { let p = 0; for (let k = 0; k < i; k++) p += doc.child(k).nodeSize; return p; }, from = at(now, top), to = at(now, a - end), start = from;
  // One paragraph became another: only the words that differ move, so somebody standing in it keeps their place.
  if (a - end - top === 1 && b - end - top === 1 && now.child(top).sameMarkup(next.child(top)) && now.child(top).isTextblock) {
    const x = pieces(now.child(top)), y = pieces(next.child(top)), size = (l: Piece[], i: number) => (i < l.length ? l[i]!.at : (l.at(-1) ? l.at(-1)!.at + l.at(-1)!.size : 0)), swaps: [number, number, number, number][] = []; let i = 0, j = 0;
    for (const [p, q] of [...matches(x.map((z) => z.key), y.map((z) => z.key)), [x.length, y.length] as [number, number]]) { if (p > i || q > j) swaps.push([size(x, i), size(x, p), size(y, j), size(y, q)]); i = p + 1; j = q + 1; }
    for (const [f, t, g, u] of swaps.reverse()) tr.replaceWith(start + 1 + f, start + 1 + t, next.child(top).content.cut(g, u));
    return tr.doc.eq(next) ? tr : tr.replaceWith(0, tr.doc.content.size, next.content);
  }
  const put: Node[] = []; for (let i = top; i < b - end; i++) put.push(next.child(i));
  if (put.length) tr.replaceWith(from, to, put); else tr.delete(from, to);
  return tr.doc.eq(next) ? tr : tr.replaceWith(0, tr.doc.content.size, next.content);
}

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
/** How many blocks there are, without the empty lines at the end: those are never saved, and the editor puts one there by itself. */
const filled = (d: Node) => { let n = d.childCount; while (n && empty(d.child(n - 1))) n--; return n; };
const alike = (a: Node, b: Node) => { let n = filled(a); if (n !== filled(b)) return false; while (n--) if (!a.child(n).eq(b.child(n))) return false; return true; };

export class Keeper {
  private kept = new WeakMap<Node, Written>();
  /** The whole page as it was read. As long as it looks like this, its text is exactly what it was, down to a line break at the end. */
  private whole: { doc: Node; text: string } | null = null;
  constructor(readonly schema: Schema) {}

  /** Saved text as a page for the editor. */
  open(text: string): Node {
    const parts = readParts(text), doc = this.schema.nodeFromJSON({ type: "doc", content: parts.length ? parts.map((p) => p.block) : [{ type: "paragraph" }] }) as Node;
    this.remember(doc, text); return doc;
  }
  /** These blocks were written like this. Asked again after somebody else's change has been put in the page. */
  remember(doc: Node, text: string) {
    let last: Written | null = null; const parts = readParts(text); if (doc.childCount < parts.length) return; this.whole = { doc, text };
    parts.forEach((p, i) => { if (!p.text && !p.of) { if (p.text === null) last = null; return; } const w: Written = { text: p.text ?? writeBlock(p.block), gap: p.gap, of: p.of, at: p.at }; if (last) last.next = w; last = w; this.kept.set(doc.child(i), w); });
  }
  /** The page as the text to save. `quick` leaves out the last check, for a copy that is made while somebody types. */
  text(doc: Node, quick = false): string {
    if (this.whole && alike(this.whole.doc, doc)) return this.whole.text;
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
const parts = (n: Node): Piece[] => { const out: Piece[] = []; n.forEach((c, at) => out.push({ key: JSON.stringify(c), at, size: c.nodeSize })); return out; };
/** Changes what is inside `a` into what is inside `b`, from the end to the start, so the places before it stay true. `at`: where the inside of `a` begins. */
function blend(tr: Transaction, a: Node, b: Node, at: number) {
  const words = a.isTextblock, x = words ? pieces(a) : parts(a), y = words ? pieces(b) : parts(b), start = (l: Piece[], i: number, n: Node) => (i < l.length ? l[i]!.at : n.content.size), gaps: [number, number, number, number][] = []; let i = 0, j = 0;
  for (const [p, q] of [...matches(x.map((z) => z.key), y.map((z) => z.key)), [x.length, y.length] as [number, number]]) { if (p > i || q > j) gaps.push([i, p, j, q]); i = p + 1; j = q + 1; }
  for (const [f, t, g, u] of gaps.reverse()) {
    const from = at + start(x, f, a), to = at + (t > f ? x[t - 1]!.at + x[t - 1]!.size : start(x, f, a));
    // The same number of the same kind of blocks: each became the other, so only what is inside them changes.
    if (!words && t - f === u - g && Array.from({ length: t - f }, (_, k) => a.child(f + k)).every((n, k) => n.type === b.child(g + k).type && !n.isAtom)) {
      for (let k = t - f - 1; k >= 0; k--) { const m = a.child(f + k), n = b.child(g + k), pos = at + x[f + k]!.at; blend(tr, m, n, pos + 1); if (!m.sameMarkup(n)) tr.setNodeMarkup(pos, null, n.attrs, n.marks); }
      continue;
    }
    const put = b.content.cut(start(y, g, b), u > g ? y[u - 1]!.at + y[u - 1]!.size : start(y, g, b)); if (put.size) tr.replaceWith(from, to, put); else tr.delete(from, to);
  }
}
/** How often the whole page had to be put in anew after all, for the tests: this must stay 0. */
export const anew = { times: 0 };
/** Turns the page into another version of itself, changing only what is different, so the cursor, the scroll and undo stay where they were. */
export function turnInto(tr: Transaction, next: Node): Transaction {
  // Empty lines at the end are not in the saved text. Somebody may be standing in one, so they stay.
  const now = tr.doc; let spare = 0, has = 0; while (spare < now.childCount - 1 && empty(now.child(now.childCount - 1 - spare))) spare++; while (has < next.childCount && empty(next.child(next.childCount - 1 - has))) has++;
  if (spare > has) next = next.copy(next.content.append(now.content.cut(now.content.size - 2 * (spare - has))));
  if (now.eq(next)) return tr; blend(tr, now, next, 0);
  if (tr.doc.eq(next)) return tr; anew.times++; return tr.replaceWith(0, tr.doc.content.size, next.content);
}

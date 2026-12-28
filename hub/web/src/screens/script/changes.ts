/**
 * What changed between two versions of a page. The answer is one page with both in it: words marked "removed" were in the
 * old one, words marked "added" are in the new one, everything else is in both. Pure, so the tests can take it apart again.
 */
import { joinBlocks, read, readParts, write as writePage, writeBlock, type Block, type Mark, type Part, type Written } from "../../../../shared/markdown";

/** Pairs up what two lists have in common, in order: [place in a, place in b]. */
export function matches(a: readonly string[], b: readonly string[]): [number, number][] {
  const out: [number, number][] = []; let top = 0, x = a.length, y = b.length;
  while (top < x && top < y && a[top] === b[top]) { out.push([top, top]); top++; }
  const end: [number, number][] = []; while (x > top && y > top && a[x - 1] === b[y - 1]) end.push([--x, --y]);
  const n = x - top, m = y - top;
  if (n && m && n * m <= 4_000_000) {
    const w = m + 1, t = new Uint32Array((n + 1) * w);
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i * w + j] = a[top + i] === b[top + j] ? t[(i + 1) * w + j + 1]! + 1 : Math.max(t[(i + 1) * w + j]!, t[i * w + j + 1]!);
    for (let i = 0, j = 0; i < n && j < m;) { if (a[top + i] === b[top + j]) { out.push([top + i, top + j]); i++; j++; } else if (t[(i + 1) * w + j]! >= t[i * w + j + 1]!) i++; else j++; }
  } else if (n && m) {
    // Far too long to compare word by word: only what is there once in both is paired up.
    const once = (l: readonly string[], from: number, to: number) => { const c = new Map<string, number>(); for (let i = from; i < to; i++) c.set(l[i]!, c.has(l[i]!) ? -1 : i); return c; }, p = once(a, top, x), q = once(b, top, y); let last = -1;
    for (const [k, i] of p) { const j = q.get(k); if (i >= 0 && j !== undefined && j > last) { out.push([i, j]); last = j; } }
  }
  return [...out, ...end.reverse()];
}

export type Change = "added" | "removed";
const key = (b: unknown) => JSON.stringify(b);
/** A whole block that is only in one of the two. */
const only = (b: Block, change: Change): Block => ({ ...b, attrs: { ...b.attrs, change } });

/** The words of a line, one by one, each with its formatting. */
interface Bit { s: string | null; marks: Mark[] }
const bitsOf = (content: Block[] | undefined): Bit[] => (content ?? []).flatMap((n): Bit[] => (n.type === "text" ? (n.text!.match(/[\p{L}\p{N}\p{M}'’]+|\s+|[^]/gu) ?? []).map((s) => ({ s, marks: n.marks ?? [] })) : [{ s: null, marks: [] }]));
const write = (bits: { bit: Bit; change?: Change }[]): Block[] => {
  const out: Block[] = []; let was = "";
  for (const { bit, change } of bits) {
    const marks = change ? [...bit.marks, { type: change }] : bit.marks, k = key(marks), last = out.at(-1);
    if (bit.s === null) { out.push(change ? { type: "hardBreak", marks: [{ type: change }] } : { type: "hardBreak" }); was = ""; continue; }
    if (last && was === k) last.text += bit.s; else out.push(marks.length ? { type: "text", marks, text: bit.s } : { type: "text", text: bit.s }); was = k;
  }
  return out;
};
/** Two versions of one line. Single spaces and full stops that happen to match in between big changes are not "the same words". */
function mixWords(x: Block[] | undefined, y: Block[] | undefined): Block[] {
  const a = bitsOf(x), b = bitsOf(y), out: { bit: Bit; change?: Change }[] = []; let i = 0, j = 0;
  const say = (from: number, to: number, l: Bit[], change: Change) => { for (let k = from; k < to; k++) out.push({ bit: l[k]!, change }); }, word = (t: Bit) => t.s === null || /[\p{L}\p{N}]/u.test(t.s);
  const all = matches(a.map(key), b.map(key)), keep = all.filter(([p, q], k) => { if (word(a[p]!)) return true; const before = all[k - 1], after = all[k + 1]; const l = before ? before[0] === p - 1 && before[1] === q - 1 : p === 0 && q === 0, r = after ? after[0] === p + 1 && after[1] === q + 1 : p === a.length - 1 && q === b.length - 1; return l || r; });
  for (const [p, q] of [...keep, [a.length, b.length] as [number, number]]) { say(i, p, a, "removed"); say(j, q, b, "added"); if (p < a.length || q < b.length) out.push({ bit: b[q]! }); i = p + 1; j = q + 1; }
  return write(out);
}

const words = (b: Block): string[] => (b.text ? (b.text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []) : (b.content ?? []).flatMap(words));
/** 0 (nothing in common) to 1 (the same words). */
function alike(a: Block, b: Block): number {
  const x = words(a), y = words(b); if (!x.length || !y.length) return x.length === y.length ? 1 : 0;
  const left = new Map<string, number>(); for (const w of x) left.set(w, (left.get(w) ?? 0) + 1); let n = 0; for (const w of y) { const k = left.get(w) ?? 0; if (k) { n++; left.set(w, k - 1); } }
  return (2 * n) / (x.length + y.length);
}
const family = (b: Block) => (b.type === "paragraph" || b.type === "heading" ? "words" : /List$/.test(b.type) ? "list" : /Item$/.test(b.type) ? "item" : /^table(Cell|Header)$/.test(b.type) ? "cell" : b.type);
/** One block, before and after, as one. Null when they can't lie on top of each other. It looks as it does now: a list that got numbers is shown with numbers. */
function mix(a: Block, b: Block): Block | null {
  const f = family(b); if (family(a) !== f) return null;
  if (f === "words" || f === "cell") return { ...b, content: mixWords(a.content, b.content) };
  if (f === "item") return { ...b, attrs: { ...b.attrs, ...(a.type === "taskItem" && b.type === "taskItem" && a.attrs?.checked !== b.attrs?.checked ? { ticked: b.attrs?.checked ? "on" : "off" } : {}) }, content: mixAll(a.content ?? [], b.content ?? []) };
  if (f === "list" || f === "blockquote") return { ...b, content: mixAll(a.content ?? [], b.content ?? []) };
  if (f === "table") return a.content![0]!.content!.length === b.content![0]!.content!.length ? { ...b, content: mixAll(a.content!, b.content!) } : null;
  return f === "tableRow" ? { ...b, content: b.content!.map((c, i) => mix(a.content![i]!, c)!) } : null;
}
/** Blocks standing in a gap between two unchanged ones: the ones that look alike belong together, the rest came or went. */
function gap(a: Block[], b: Block[]): Block[] {
  const out: Block[] = []; let went: Block[] = [], came: Block[] = [], i = 0; const flush = () => { out.push(...went, ...came); went = []; came = []; }; // what went is shown before what came in its place
  for (const y of b) {
    let best = -1, most = 0.34; for (let k = i; k < a.length; k++) { if (family(a[k]!) !== family(y)) continue; const s = alike(a[k]!, y); if (s > most) { best = k; most = s; } }
    const both = best >= 0 ? mix(a[best]!, y) : null; if (!both) { came.push(only(y, "added")); continue; }
    while (i < best) went.push(only(a[i++]!, "removed")); flush(); out.push(both); i = best + 1;
  }
  while (i < a.length) went.push(only(a[i++]!, "removed")); flush(); return out;
}
function mixAll(a: Block[], b: Block[]): Block[] {
  const out: Block[] = []; let i = 0, j = 0;
  for (const [p, q] of [...matches(a.map(key), b.map(key)), [a.length, b.length] as [number, number]]) { out.push(...gap(a.slice(i, p), b.slice(j, q))); if (q < b.length) out.push(b[q]!); i = p + 1; j = q + 1; }
  return out;
}

const blank = (b: Block) => b.type === "paragraph" && !b.content?.length;
/** Both versions in one page. Empty lines are left out: nobody means anything by them. */
export function compare(before: string, after: string): Block[] { const c = (s: string) => read(s).content!.filter((b) => !blank(b)); return mixAll(c(before), c(after)); }

/** How many words came and went: "12 words added, 3 taken out". */
export function counted(list: Block[]): { added: number; removed: number } {
  const n = { added: 0, removed: 0 }, count = (s: string) => (s.match(/[\p{L}\p{N}][\p{L}\p{N}'’.,-]*/gu) ?? []).length;
  const go = (b: Block, inside?: Change) => {
    const c = (b.attrs?.change as Change | undefined) ?? inside; if (b.type === "placed" && c) n[c]++;
    if (b.text) { const m = c ?? (b.marks?.find((x) => x.type === "added" || x.type === "removed")?.type as Change | undefined); if (m) n[m] += count(b.text); }
    b.content?.forEach((x) => go(x, c));
  };
  list.forEach((b) => go(b)); return n;
}

/* ------------------------------------------------ two people at once */
/**
 * Two people changed the same page. When they changed different paragraphs this gives the page with both changes in it.
 * When they changed the same one it gives null, and a person has to choose.
 */
export function mergeText(base: string, mine: string, theirs: string): string | null {
  if (mine === base || mine === theirs) return theirs; if (theirs === base) return mine;
  const [o, a, b] = [base, mine, theirs].map((s) => readParts(s)) as [Part[], Part[], Part[]], keys = (l: Part[]) => l.map((p) => key(p.block)), k = [keys(o), keys(a), keys(b)] as const;
  const inA = new Map(matches(k[0], k[1])), inB = new Map(matches(k[0], k[2])), out: Part[] = []; let i = 0, x = 0, y = 0;
  for (let n = 0; n <= o.length; n++) {
    const p = n < o.length ? inA.get(n) : a.length, q = n < o.length ? inB.get(n) : b.length; if (p === undefined || q === undefined) continue; // not the same in all three: part of a gap
    const was = k[0].slice(i, n), l = k[1].slice(x, p), r = k[2].slice(y, q), same = (c: string[], d: string[]) => c.length === d.length && c.every((s, j) => s === d[j]);
    if (same(was, r)) out.push(...a.slice(x, p)); else if (same(was, l) || same(l, r)) out.push(...b.slice(y, q));
    // Neighbouring paragraphs, one changed by each of us: still two different ones.
    else if (was.length === l.length && was.length === r.length && was.every((s, j) => s === l[j] || s === r[j] || l[j] === r[j])) was.forEach((s, j) => out.push(s === l[j] ? b[y + j]! : a[x + j]!));
    else return null;
    if (n < o.length) out.push(b[q]!); i = n + 1; x = p + 1; y = q + 1;
  }
  const w: (Written | null)[] = out.map((p) => (blank(p.block) ? null : { text: p.text ?? writeBlock(p.block), gap: p.gap, of: p.of, at: p.at })), text = joinBlocks(w, (j, not) => writeBlock(out[j]!.block, not)), page: Block = { type: "doc", content: out.map((p) => p.block) };
  return key(read(text)) === key(read(writePage(page))) ? text : writePage(page);
}

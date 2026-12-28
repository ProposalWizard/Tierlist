/**
 * Words pasted from somewhere else: Google Docs, Word, Notion, an email, a web page. Headings, lists, tick lists, tables, quotes,
 * links, bold and italic stay. Colours, sizes, pictures and everything else are left behind. It only ever reads the pasted page,
 * out of an inert copy of it, and makes our own blocks from what it finds: nothing in it can run or be kept as it was.
 */
import { isWeb, tidy, type Block, type Mark } from "../../../../shared/markdown";

/** The little of a web page's tree that is needed, so the tests can build one by hand. */
export interface Spot { nodeType: number; nodeName: string; nodeValue: string | null; childNodes: ArrayLike<Spot>; getAttribute?: (name: string) => string | null }

const DROPPED = /^(HEAD|STYLE|SCRIPT|META|LINK|TITLE|BASE|TEMPLATE|NOSCRIPT|IFRAME|OBJECT|EMBED|SVG|MATH|CANVAS|VIDEO|AUDIO|PICTURE|IMG|MAP|SELECT|TEXTAREA|INPUT|BUTTON|DIALOG|O:P|XML)$/;
const LINES = /^(ADDRESS|ARTICLE|ASIDE|BODY|CAPTION|CENTER|DD|DETAILS|DIV|DL|DT|FIELDSET|FIGCAPTION|FIGURE|FOOTER|FORM|HEADER|HGROUP|LEGEND|LI|MAIN|MENU|NAV|P|SECTION|SUMMARY|TBODY|TD|TFOOT|TH|THEAD|TR)$/;
const kids = (n: Spot): Spot[] => Array.from(n.childNodes), attr = (n: Spot, a: string) => n.getAttribute?.(a) ?? "", tag = (n: Spot) => n.nodeName.toUpperCase();
/** One setting out of style="…". */
const styled = (n: Spot, name: string): string => { const m = new RegExp(`(?:^|;)\\s*${name}\\s*:\\s*([^;]+)`, "i").exec(attr(n, "style")); return m ? m[1]!.trim().toLowerCase() : ""; };
const every = (n: Spot, f: (s: Spot) => void) => { f(n); for (const k of kids(n)) every(k, f); };
const textOf = (n: Spot): string => (n.nodeType === 3 ? n.nodeValue ?? "" : tag(n) === "BR" ? "\n" : DROPPED.test(tag(n)) ? "" : kids(n).map(textOf).join(""));
const find = (n: Spot, name: string): Spot[] => { const out: Spot[] = []; const go = (s: Spot) => { for (const k of kids(s)) { if (tag(k) === name) out.push(k); else if (tag(k) !== "TABLE") go(k); } }; go(n); return out; };

/** Google wraps every link in its own address. */
function hrefOf(n: Spot): string | null {
  let h = attr(n, "href").trim(); const g = /^https?:\/\/(?:www\.)?google\.[a-z.]+\/url\?(.*)$/i.exec(h);
  if (g) { const q = new URLSearchParams(g[1]); h = q.get("q") ?? q.get("url") ?? h; } return isWeb(h) ? h : null;
}
type Marks = ReadonlyMap<string, Mark>;
/** The formatting inside this part: what its tag says, then what its style says, which counts more. Google Docs wraps a whole page in a <b> that is not bold. */
function marksIn(n: Spot, m: Marks): Marks {
  const t = tag(n), out = new Map(m), set = (type: string, on: boolean) => { if (on) out.set(type, { type }); else out.delete(type); };
  if (/^(B|STRONG)$/.test(t)) set("bold", true); if (/^(I|EM|CITE|DFN|VAR)$/.test(t)) set("italic", true); if (/^(S|STRIKE|DEL)$/.test(t)) set("strike", true); if (/^(CODE|KBD|SAMP|TT)$/.test(t)) set("code", true);
  const w = styled(n, "font-weight"); if (w) { const k = w === "bold" || w === "bolder" ? 700 : w === "normal" || w === "lighter" ? 400 : Number(w); if (k) set("bold", k >= 600); }
  const i = styled(n, "font-style"); if (i) set("italic", /italic|oblique/.test(i)); if (/line-through/.test(styled(n, "text-decoration") + styled(n, "text-decoration-line"))) set("strike", true);
  if (t === "A") { const href = hrefOf(n); if (href) out.set("link", { type: "link", attrs: { href, title: null, picture: false } }); }
  return out;
}

/* ------------------------------------------------ Word writes its lists as plain paragraphs with a dot in front */
interface WordItem { level: number; mark: string; tick: boolean | null }
const LISTED = /mso-list\s*:\s*l\d+\s+level(\d+)/i;
function wordItem(n: Spot): WordItem | null {
  const m = LISTED.exec(attr(n, "style")); if (!m) return null; let mark = "";
  every(n, (s) => { if (!mark && s.nodeType === 1 && /mso-list\s*:\s*ignore/i.test(attr(s, "style"))) mark = textOf(s).replace(/[\s\u00a0]+/g, ""); });
  return { level: Number(m[1]), mark, tick: /^[☐☒☑]$/u.test(mark) ? mark !== "☐" : null };
}
/** "3." "b)" "iv." count; a dot, a dash or an "o" doesn't. */
const counts = (mark: string) => /^\(?(?:\d+|[a-z]|[ivxlc]+)[.)]$/i.test(mark);

class Reader {
  out: Block[] = []; private line: Block[] = [];
  /** Ends the paragraph that is being read. */
  end() {
    const l = this.line; this.line = []; while (l.length && (l[0]!.type === "hardBreak" || !l[0]!.text!.trim())) l.shift(); while (l.length && (l.at(-1)!.type === "hardBreak" || !l.at(-1)!.text!.trim())) l.pop();
    if (l.length) this.out.push({ type: "paragraph", content: l });
  }
  private say(text: string, m: Marks, pre: boolean) {
    const s = text.replace(/\u00a0/g, " ").replace(/[\u200b\u2060\ufeff]/g, ""); if (!s) return;
    (pre ? s.split(/\r\n|[\r\n]/) : [s.replace(/\s+/g, " ")]).forEach((x, i) => { if (i) this.line.push({ type: "hardBreak" }); if (x) this.line.push(m.size ? { type: "text", marks: [...m.values()], text: x } : { type: "text", text: x }); });
  }
  /** Reads what is inside something. */
  into(n: Spot, m: Marks, pre: boolean) { const all = kids(n); for (let i = 0; i < all.length; i++) { const w = all[i]!.nodeType === 1 && wordItem(all[i]!); if (w) i = this.word(all, i, m); else this.one(all[i]!, m, pre); } }
  /** The blocks in one part, on their own. */
  static of(n: Spot, m: Marks = new Map(), pre = false): Block[] { const r = new Reader(); r.into(n, m, pre); r.end(); return r.out; }

  private one(n: Spot, m: Marks, pre: boolean) {
    if (n.nodeType === 3) { this.say(n.nodeValue ?? "", m, pre); return; } if (n.nodeType !== 1) return;
    const t = tag(n); if (DROPPED.test(t) || styled(n, "display") === "none" || /mso-hide\s*:\s*all|mso-list\s*:\s*ignore/i.test(attr(n, "style"))) return;
    if (t === "BR") { this.line.push({ type: "hardBreak" }); return; }
    const inside = marksIn(n, m), space = styled(n, "white-space"), p = space ? /^(pre|break-spaces)/.test(space) : pre, title = /^H([1-6])$/.exec(t)?.[1] ?? (/\bMsoTitle\b/.test(attr(n, "class")) ? "1" : attr(n, "role") === "heading" ? String(Math.min(6, Number(attr(n, "aria-level")) || 2)) : null);
    if (title) {
      this.end(); const c = Reader.of(n, inside, p), words = c.filter((b) => b.type === "paragraph").flatMap((b, i) => (i ? [{ type: "text", text: " " }, ...b.content!] : b.content!)); // a heading is bold already
      if (words.length) this.out.push({ type: "heading", attrs: { level: Number(title) }, content: words.map((w) => (w.marks ? { ...w, marks: w.marks.filter((x) => x.type !== "bold") } : w)) }); this.out.push(...c.filter((b) => b.type !== "paragraph")); return;
    }
    if (t === "UL" || t === "OL") { this.end(); const l = this.list(n, inside); if (l) this.out.push(l); return; }
    if (t === "BLOCKQUOTE") { this.end(); const c = Reader.of(n, inside, p); if (c.length) this.out.push({ type: "blockquote", content: c }); return; }
    if (t === "PRE") { this.end(); const text = textOf(n).replace(/\r\n?/g, "\n").replace(/^\n|\n$/g, ""); if (text.trim()) this.out.push({ type: "codeBlock", attrs: { language: null }, content: [{ type: "text", text }] }); return; }
    if (t === "HR") { this.end(); this.out.push({ type: "horizontalRule" }); return; }
    if (t === "TABLE") { this.end(); this.out.push(...this.table(n, inside)); return; }
    if (LINES.test(t)) { this.end(); this.into(n, inside, p); this.end(); } else this.into(n, inside, p);
  }

  private list(n: Spot, m: Marks): Block | null {
    const items: { content: Block[]; tick: boolean | null }[] = [];
    const add = (b: Block[]) => { const last = items.at(-1); if (last) last.content.push(...b); else if (b.length) items.push({ content: b, tick: null }); };
    for (const k of kids(n)) {
      if (k.nodeType !== 1) { if (k.nodeType === 3 && k.nodeValue?.trim()) add([{ type: "paragraph", content: [{ type: "text", text: k.nodeValue.trim() }] }]); continue; }
      // Google Docs writes a list inside a list next to its line, not in it.
      if (tag(k) !== "LI") { const r = new Reader(); r.one(k, m, false); r.end(); add(r.out); continue; }
      let tick: boolean | null = null; const own = attr(k, "aria-checked") || attr(k, "data-checked"); if (own || attr(k, "role") === "checkbox") tick = own === "true";
      const look = (s: Spot) => { for (const x of kids(s)) { if (x.nodeType !== 1 || /^(UL|OL)$/.test(tag(x))) continue; if (tag(x) === "INPUT" && attr(x, "type").toLowerCase() === "checkbox") tick ??= x.getAttribute!("checked") !== null || (x as unknown as { checked?: boolean }).checked === true; look(x); } }; look(k);
      items.push({ content: Reader.of(k, marksIn(k, m)), tick });
    }
    const all = items.filter((i) => i.content.length); if (!all.length) return null;
    if (all.every((i) => i.tick !== null)) return { type: "taskList", content: all.map((i) => ({ type: "taskItem", attrs: { checked: i.tick }, content: i.content })) };
    return { type: tag(n) === "OL" ? "orderedList" : "bulletList", ...(tag(n) === "OL" ? { attrs: { start: Number(attr(n, "start")) || 1 } } : {}), content: all.map((i) => ({ type: "listItem", content: i.content })) };
  }
  private word(all: Spot[], i: number, m: Marks): number {
    this.end(); const open: { level: number; list: Block }[] = [];
    for (; i < all.length; i++) {
      const n = all[i]!; if (n.nodeType !== 1) { if (n.nodeType === 3 && n.nodeValue?.trim()) break; continue; } const w = wordItem(n); if (!w) break;
      const content = Reader.of(n, marksIn(n, m)); if (!content.length) continue; while (open.length > 1 && open.at(-1)!.level > w.level) open.pop();
      const type = w.tick !== null ? "taskList" : counts(w.mark) ? "orderedList" : "bulletList", item: Block = w.tick !== null ? { type: "taskItem", attrs: { checked: w.tick }, content } : { type: "listItem", content };
      const at = open.at(-1); if (at && at.level >= w.level && at.list.type === type) { at.list.content!.push(item); continue; }
      if (at && at.level >= w.level) open.pop();
      const list: Block = { type, ...(type === "orderedList" ? { attrs: { start: Number(/\d+/.exec(w.mark)?.[0] ?? 1) } } : {}), content: [item] }, over = open.at(-1); open.push({ level: w.level, list });
      if (over) over.list.content!.at(-1)!.content!.push(list); else this.out.push(list);
    }
    return i - 1;
  }
  private table(n: Spot, m: Marks): Block[] {
    const rows = find(n, "TR").map((r) => kids(r).filter((c) => /^T[DH]$/.test(tag(c)))).filter((r) => r.length), wide = Math.max(0, ...rows.map((r) => r.reduce((s, c) => s + (Number(attr(c, "colspan")) || 1), 0)));
    if (!wide) return []; if (wide === 1) return rows.flatMap((r) => Reader.of(r[0]!, m)); // one column is a box around words, not a table
    const line = (b: Block): Block[] => (b.type === "text" || b.type === "hardBreak" ? [b] : (b.content ?? []).flatMap((c, i) => (i && c.type !== "text" && c.type !== "hardBreak" ? [{ type: "text", text: " " }, ...line(c)] : line(c))));
    const cell = (c: Spot): Block[] => { const words = Reader.of(c, m).flatMap((b, i) => (i ? [{ type: "text", text: " " }, ...line(b)] : line(b))); const span = Math.min(20, Number(attr(c, "colspan")) || 1); return Array.from({ length: span }, (_, i) => ({ type: "tableCell", content: i ? [] : words })); };
    const all = rows.map((r) => r.flatMap(cell)); if (all.every((r) => r.every((c) => !c.content?.length))) return [];
    return [{ type: "table", content: all.map((r) => ({ type: "tableRow", content: r })) }];
  }
}
/** The page that was pasted, as our own blocks. Empty when there were no words in it. */
export const blocksFrom = (root: Spot): Block[] => tidy({ type: "doc", content: Reader.of(root) }).content!.filter((b) => b.type !== "paragraph" || b.content?.length);
/** A few words from the middle of a line keep the space at either end, so they don't stick to the word beside them. */
export function withEnds(list: Block[], words: string): Block[] {
  const c = list[0]?.content; if (list.length !== 1 || list[0]!.type !== "paragraph" || !c?.length) return list;
  const edge = (b: Block | undefined, add: (t: string) => string) => (b?.type === "text" && !b.marks?.length ? { ...b, text: add(b.text!) } : null), out = [...c];
  if (/^[ \t\u00a0]/.test(words)) { const x = edge(out[0], (t) => ` ${t}`); if (x) out[0] = x; else out.unshift({ type: "text", text: " " }); }
  if (/[ \t\u00a0]$/.test(words)) { const x = edge(out.at(-1), (t) => `${t} `); if (x) out[out.length - 1] = x; else out.push({ type: "text", text: " " }); }
  return [{ ...list[0]!, content: out }];
}

/** Words to take along to other places: lists stay lists, the signs for bold and headings are left out. */
export function plainText(list: readonly Block[] | undefined, deep = 0): string {
  const pad = "  ".repeat(deep), line = (b: Block): string => (b.type === "hardBreak" ? `\n${pad}` : b.text ?? (b.content ?? []).map(line).join("")), out: string[] = [];
  for (const b of list ?? []) {
    if (/List$/.test(b.type)) { let n = Number(b.attrs?.start ?? 1); out.push(b.content!.map((it) => { const sign = b.type === "orderedList" ? `${n++}. ` : b.type === "taskList" ? (it.attrs?.checked ? "[x] " : "[ ] ") : "- ", [first, ...rest] = it.content ?? []; return `${pad}${sign}${first ? line(first) : ""}${rest.length ? `\n${plainText(rest, deep + 1)}` : ""}`; }).join("\n")); }
    else if (b.type === "table") out.push(b.content!.map((r) => pad + r.content!.map(line).join("\t")).join("\n")); else if (b.type === "horizontalRule") out.push(`${pad}---`);
    else if (b.type === "placed") out.push(pad + String(b.attrs!.name)); else if (b.type === "blockquote") out.push(plainText(b.content, deep)); else out.push(pad + line(b));
  }
  return out.join(deep ? "\n" : "\n\n");
}

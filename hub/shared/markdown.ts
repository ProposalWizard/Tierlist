/**
 * A page between the text that is saved (Markdown) and the blocks the editor works with.
 * `read` and `write` are opposites: whatever one writes, the other reads back the same, so a page can be opened and saved
 * for years and only the words somebody changed are ever different. Every block is checked by reading it back before it is
 * used, and falls back to a more careful way of writing when it doesn't match. Nothing in the text is ever web code. Pure.
 */
import { Marked, type Token, type Tokens } from "marked";
import { placedName, readAddress, refAddress } from "./page";

export interface Mark { type: string; attrs?: Record<string, unknown> }
/** The editor's own shape, so blocks go in and out of it as they are. */
export interface Block { type: string; attrs?: Record<string, unknown>; content?: Block[]; marks?: Mark[]; text?: string }

/* ------------------------------------------------------------ web addresses written as plain words */
/** The web address `s` starts with, without the full stop or bracket that belongs to the sentence. */
function bare(s: string): string | null {
  let a = /^(?:https?:\/\/|www\.)[^\s<>"`\\[\]{}|^]+/i.exec(s)?.[0] ?? "", was = "";
  while (a !== was) { was = a; a = a.replace(/[.,;:!?'*_~]+$/, ""); if (a.endsWith(")") && a.split(")").length > a.split("(").length) a = a.slice(0, -1); }
  return /^(?:https?:\/\/[^/]*[a-z0-9]|www\.[a-z0-9-]+\.[a-z0-9])/i.test(a) ? a : null;
}
/** Web addresses standing in plain text. They are saved as they are and shown as links. */
export function addressesIn(text: string): { from: number; to: number; href: string }[] {
  const out: { from: number; to: number; href: string }[] = [];
  for (const m of text.matchAll(/(?<![a-z])https?:\/\/|(?<![^\s*_~(])www\./gi)) { if (m.index < (out.at(-1)?.to ?? 0)) continue; const a = bare(text.slice(m.index)); if (a) out.push({ from: m.index, to: m.index + a.length, href: /^www/i.test(a) ? `https://${a}` : a }); }
  return out;
}
/** The only addresses that may ever be opened from a page. */
export const isWeb = (href: string) => /^(?:https?:\/\/|mailto:)[^\s]+$/i.test(href);

/* ------------------------------------------------------------ one way to write everything */
const ORDER = ["link", "bold", "italic", "strike", "code"];
const keyOf = (m: Mark) => (m.type === "link" ? `link ${m.attrs!.picture ? "!" : ""}${String(m.attrs!.href)} ${String(m.attrs!.title ?? "")}` : m.type);
interface Bit { s: string; m: Mark[] }
const sameMarks = (a: Mark[], b: Mark[]) => a.length === b.length && a.every((m, i) => keyOf(m) === keyOf(b[i]!));
function tidyMarks(list: Mark[] | undefined): Mark[] {
  const out: Mark[] = [];
  for (const type of ORDER) {
    const m = list?.find((x) => x.type === type); if (!m) continue;
    if (type !== "link") { out.push({ type }); continue; }
    const href = String(m.attrs?.href ?? "").trim().replace(/[\s<>\\\u0000-\u001f]/g, (c) => encodeURIComponent(c)), title = m.attrs?.title ? String(m.attrs.title).replace(/\s+/g, " ").trim() : "";
    if (href) out.push({ type, attrs: { href, title: title || null, picture: !!m.attrs?.picture } });
  }
  return out;
}
/** Spaces at the ends of a line go. A space between two words is bold only when both words are, so where it was typed never matters. */
function tidyLine(bits: Bit[], cell = false): Bit[] {
  const parts: Bit[] = [], gap = (b: Bit | undefined) => !!b && !b.s.trim();
  for (const b of joined(bits)) {
    const m = (b.m[0]?.type === "link" && b.s.includes("`")) || (cell && b.s.includes("\\|")) ? b.m.filter((x) => x.type !== "code") : b.m; // code can't hold these inside a link or a table
    for (const [s] of b.s.matchAll(/\s+|\S+/g)) { const last = parts.at(-1); if (s.trim()) parts.push({ s, m }); else if (gap(last)) last!.s += s; else if (last) parts.push({ s, m: [] }); }
  }
  if (gap(parts.at(-1))) parts.pop();
  return joined(parts.map((b, i) => (gap(b) ? { s: b.s, m: parts[i - 1]!.m.filter((x) => parts[i + 1]!.m.some((y) => keyOf(y) === keyOf(x))) } : b)));
}
/** Neighbours with the same marks become one. */
function joined(bits: Bit[]): Bit[] { const out: Bit[] = []; for (const b of bits) { const last = out.at(-1); if (last && sameMarks(last.m, b.m)) last.s += b.s; else if (b.s) out.push({ s: b.s, m: b.m }); } return out; }
/** Words cut into tidy lines. */
function linesOf(content: Block[] | undefined, cell = false): Bit[][] {
  const lines: Bit[][] = [[]];
  for (const n of content ?? []) {
    if (n.type === "hardBreak") { lines.push([]); continue; }
    if (n.type !== "text") { if (n.content) for (const l of linesOf(n.content)) lines.at(-1)!.push(...l); continue; }
    const m = tidyMarks(n.marks);
    (n.text ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\ufeff]/g, "").replace(/\t/g, " ").split(/\r\n|[\r\n\u2028\u2029]/).forEach((s, i) => { if (i) lines.push([]); if (s) lines.at(-1)!.push({ s, m }); });
  }
  const out = lines.map((l) => tidyLine(l, cell)); while (out.length > 1 && !out.at(-1)!.length) out.pop();
  return out;
}
const words = (lines: Bit[][]): { content?: Block[] } => {
  const c: Block[] = []; lines.forEach((l, i) => { if (i) c.push({ type: "hardBreak" }); for (const b of l) c.push(b.m.length ? { type: "text", marks: b.m, text: b.s } : { type: "text", text: b.s }); });
  return c.length ? { content: c } : {};
};
/** All of it on one line, for headings. */
const oneLine = (content: Block[] | undefined) => words([tidyLine(linesOf(content).flatMap((l, i) => (i ? [{ s: " ", m: [] }, ...l] : l)))]);
const LISTS = new Set(["bulletList", "orderedList", "taskList"]);
const isBlank = (b: Block) => b.type === "paragraph" && !b.content?.length;

function tidyBlocks(list: Block[] | undefined, inside: boolean): Block[] {
  const out: Block[] = [];
  for (const b of list ?? []) {
    if (b.type === "paragraph") {
      const lines = linesOf(b.content); let group: Bit[][] = [], placed = false;
      const flush = () => { while (group.length && !group[0]!.length && placed) group.shift(); while (group.length > 1 && !group.at(-1)!.length) group.pop(); if (group.some((l) => l.length) || (!placed && group.length)) out.push({ type: "paragraph", ...words(group) }); group = []; };
      for (const l of lines) {
        const m = !inside && l[0]?.m[0], to = m && m.type === "link" && !m.attrs!.title && l.every((x) => x.m[0] && keyOf(x.m[0]) === keyOf(m)) ? readAddress(String(m.attrs!.href)) : null;
        if (!to) { group.push(l); continue; }
        if (group.some((x) => x.length)) flush(); group = []; placed = true;
        out.push({ type: "placed", attrs: { what: to.what, id: to.id, name: placedName(l.map((x) => x.s).join("")), picture: !!(m as Mark).attrs!.picture } });
      }
      flush();
    } else if (b.type === "heading") out.push({ type: "heading", attrs: { level: Math.min(6, Math.max(1, Math.round(Number(b.attrs?.level)) || 1)) }, ...oneLine(b.content) });
    else if (b.type === "horizontalRule") out.push({ type: "horizontalRule" });
    else if (b.type === "codeBlock") {
      const text = (b.content ?? []).map((t) => t.text ?? "").join("").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").replace(/\t/g, inside ? "    " : "\t"), language = String(b.attrs?.language ?? "").replace(/[`~\\&\s]+/g, " ").trim();
      out.push({ type: "codeBlock", attrs: { language: language || null }, ...(text ? { content: [{ type: "text", text }] } : {}) });
    } else if (b.type === "blockquote") { const c = tidyBlocks(b.content, true); out.push({ type: "blockquote", content: c.length ? c : [{ type: "paragraph" }] }); }
    else if (LISTS.has(b.type)) {
      const tick = b.type === "taskList", items = (b.content ?? []).map((it): Block => {
        const c = tidyBlocks(it.content, true); if (c[0]?.type !== "paragraph") c.unshift({ type: "paragraph" });
        return tick ? { type: "taskItem", attrs: { checked: !!it.attrs?.checked }, content: c } : { type: "listItem", content: c };
      });
      const start = Math.min(999_999_999, Math.max(0, Math.round(Number(b.attrs?.start ?? 1)) || 0)); // 0 is a fair place to start
      if (items.length) out.push({ type: b.type, ...(b.type === "orderedList" ? { attrs: { start } } : {}), content: items });
    } else if (b.type === "table") {
      const rows = (b.content ?? []).map((r) => (r.content ?? []).flatMap((c) => [c, ...Array<Block | null>(Math.max(0, Number(c.attrs?.colspan ?? 1) - 1)).fill(null)])), wide = Math.max(0, ...rows.map((r) => r.length));
      if (wide) out.push({ type: "table", content: rows.map((r, y) => ({ type: "tableRow", content: Array.from({ length: wide }, (_, x) => ({ type: y ? "tableCell" : "tableHeader", attrs: { align: aligned(rows[0]![x]?.attrs?.align) }, ...words(linesOf(r[x]?.content, true)) })) })) });
    } else if (b.type === "placed") {
      const to = readAddress(refAddress(b.attrs?.what as never, String(b.attrs?.id))); if (!to) continue;
      const name = placedName(String(b.attrs?.name ?? "")), picture = !!b.attrs?.picture;
      out.push(inside ? { type: "paragraph", content: [{ type: "text", marks: tidyMarks([{ type: "link", attrs: { href: refAddress(to.what, to.id), picture } }]), text: name }] } : { type: "placed", attrs: { what: to.what, id: to.id, name, picture } });
    } else if (b.content?.length || b.text) out.push(...tidyBlocks(b.text !== undefined ? [{ type: "paragraph", content: [b] }] : b.content, inside));
  }
  if (inside) return out.filter((b) => !isBlank(b));
  while (out.length && isBlank(out.at(-1)!)) out.pop();
  return out;
}
const aligned = (a: unknown) => (a === "left" || a === "center" || a === "right" ? a : null);
/** The same page in its one tidy form, which is what `read` gives and what is really saved. */
export function tidy(doc: Block): Block { const c = tidyBlocks(doc.content, false); return { type: "doc", content: c.length ? c : [{ type: "paragraph" }] }; }
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/* ------------------------------------------------------------ reading */
const none = () => undefined;
const marked = new Marked({ gfm: true, breaks: true });
marked.use({ tokenizer: {
  // Web code, footnote-style links, text pushed in by four spaces and underlined headings are all just words here.
  html: none, def: none, reflink: none, code: none, lheading: none,
  tag: (src) => { const m = /^<br *\/?>/i.exec(src); return m ? { type: "br", raw: m[0] } as unknown as Tokens.Tag : undefined; },
  url: (src) => { const a = bare(src); return a ? { type: "text", raw: a, text: a, asIs: true } as unknown as Tokens.Link : undefined; },
} });

const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0", ndash: "–", mdash: "—", hellip: "…", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", copy: "©", reg: "®", trade: "™", deg: "°", euro: "€", pound: "£", times: "×", middot: "·", bull: "•", rarr: "→", larr: "←" };
const ENTITY = /&(?:#(\d{1,7})|#[xX]([\da-fA-F]{1,6})|([A-Za-z]{2,8}));/g;
const decode = (s: string) => s.replace(ENTITY, (all, ten?: string, hex?: string, name?: string) => { if (name) return NAMED[name] ?? all; const n = ten ? Number(ten) : parseInt(hex!, 16); return n > 31 && n < 0x110000 && !(n > 0xd7ff && n < 0xe000) ? String.fromCodePoint(n) : ""; });

function inline(tokens: Token[] | undefined, marks: Mark[] = []): Block[] {
  const out: Block[] = [], say = (text: string, m = marks) => { if (text) out.push({ type: "text", text, marks: m }); }, plus = (type: string) => [...marks, { type }], inLink = marks.some((m) => m.type === "link");
  for (const t of tokens ?? []) switch (t.type) {
    case "br": out.push({ type: "hardBreak" }); break;
    case "strong": out.push(...inline(t.tokens, plus("bold"))); break;
    case "em": out.push(...inline(t.tokens, plus("italic"))); break;
    case "del": out.push(...inline(t.tokens, plus("strike"))); break;
    case "codespan": say(t.text as string, plus("code")); break;
    case "escape": say(t.text as string); break;
    case "link": case "image": {
      const picture = t.type === "image", m: Mark = { type: "link", attrs: { href: t.href as string, title: (t.title as string | null) ?? null, picture } };
      if (inLink) { out.push(...inline(t.tokens, marks)); break; }
      if (t.tokens?.length) out.push(...inline(t.tokens, [...marks, m])); else say(String(t.href), [...marks, m]);
      break;
    }
    case "checkbox": break;
    case "text": if ("tokens" in t && t.tokens?.length) out.push(...inline(t.tokens, marks)); else say("asIs" in t ? t.raw : decode(t.raw)); break;
    default: say(t.raw);
  }
  return out;
}
const PLACE = /^\s*(!?)\[([^\]\n]*)\]\((hub:[a-z]+\/[A-Za-z0-9_-]{4,40})\)\s*$/;
function walkParagraph(t: Tokens.Paragraph | Tokens.Text, inside: boolean): Block[] {
  const lines = t.text.split("\n"); if (inside || !lines.some((l) => PLACE.test(l))) return [{ type: "paragraph", content: inline("tokens" in t && t.tokens ? t.tokens : [t]) }];
  const out: Block[] = []; let group: string[] = [];
  const flush = () => { if (group.length) out.push({ type: "paragraph", content: inline(marked.Lexer.lexInline(group.join("\n"), marked.defaults)) }); group = []; };
  for (const l of lines) { const m = PLACE.exec(l), to = m && readAddress(m[3]); if (!to) { group.push(l); continue; } flush(); out.push({ type: "placed", attrs: { ...to, name: m[2]!, picture: m[1] === "!" } }); }
  flush(); return out;
}
function walkList(t: Tokens.List): Block[] {
  const out: Block[] = [];
  for (const it of t.items) {
    const empty = !t.ordered && !it.task ? /^\[([ \txX])\][ \t]*(?:\n|$)/.exec(it.text) : null, tick = !t.ordered && (it.task || !!empty);
    const content = walk(empty ? marked.lexer(it.text.slice(empty[0].length)) : it.tokens, true), type = tick ? "taskList" : t.ordered ? "orderedList" : "bulletList";
    if (t.ordered && it.task) { const p = content[0]?.type === "paragraph" ? content[0] : null, box: Block = { type: "text", text: /\[[ \txX]\][ \t]+/.exec(it.raw)?.[0] ?? "" }; if (p) p.content = [box, ...(p.content ?? [])]; else content.unshift({ type: "paragraph", content: [box] }); }
    if (out.at(-1)?.type !== type) out.push({ type, attrs: t.ordered ? { start: Number(t.start) } : {}, content: [] });
    out.at(-1)!.content!.push(tick ? { type: "taskItem", attrs: { checked: empty ? /x/i.test(empty[1]!) : !!it.checked }, content } : { type: "listItem", content });
  }
  return out;
}
const cellsOf = (line: string) => line.trim().replace(/^\|/, "").replace(/(?<!\\)\|$/, "").split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));
/** What one piece of the text is, before tidying. */
function walkOne(t: Token, inside: boolean): Block[] {
  switch (t.type) {
    case "space": case "checkbox": return [];
    case "heading": return [{ type: "heading", attrs: { level: t.depth as number }, content: inline(t.tokens) }];
    case "paragraph": case "text": return walkParagraph(t as Tokens.Paragraph, inside);
    case "hr": return [{ type: "horizontalRule" }];
    case "blockquote": return [{ type: "blockquote", content: walk(t.tokens ?? [], true) }];
    case "list": return walkList(t as Tokens.List);
    case "code": return [{ type: "codeBlock", attrs: { language: (t.lang as string | undefined) || null }, content: [{ type: "text", text: (t.text as string).replace(/\n$/, "") }] }]; // it counts the last line break of an empty line twice
    case "table": {
      const b = t as Tokens.Table, row = (cells: { type?: string; align: unknown; content: Block[] }[]): Block => ({ type: "tableRow", content: cells.map((c) => ({ type: "tableCell", attrs: { align: c.align }, content: c.content })) }), side = (i: number) => b.align[i] ?? null;
      const rows = [b.header, ...b.rows].map((r) => row(r.map((c) => ({ align: c.align, content: inline(c.tokens) }))));
      // A row with more boxes than the top row would lose them, so the table grows instead.
      b.raw.split("\n").slice(2).forEach((l, y) => { const all = cellsOf(l); if (all.length > b.header.length && rows[y + 1]) rows[y + 1] = row(all.map((c, i) => ({ align: side(i), content: inline(marked.Lexer.lexInline(c, marked.defaults)) }))); });
      return [{ type: "table", content: rows }];
    }
    default: return [{ type: "paragraph", content: [{ type: "text", text: t.raw }] }];
  }
}
function walk(tokens: Token[], inside: boolean): Block[] { return tokens.flatMap((t) => walkOne(t, inside)); }
const breaks = (s: string) => s.split("\n").length - 1;
const blank = (n: number): Block[] => Array.from({ length: Math.max(0, n) }, () => ({ type: "paragraph" }));

/** Several blocks written as one piece: a list with dots and ticks in it, words with an example right under them. */
export interface Whole { text: string; n: number }
/** One block of a page with the exact words it was read from, so a block nobody touches keeps its author's way of writing it. */
export interface Part { block: Block; text: string | null; gap: string; /** It was written as one piece with its neighbours. */ of?: Whole; /** Which one of that piece it is. */ at?: number }
/** Lists in lists and quotes in quotes, counted in layers. Nobody means more than this, and it would hold up or break every screen that shows the page, so that part is shown as plain lines. */
const DEEP = 80, tooDeep = (b: Block[]) => { let n = 0; for (let row = b; row.length; row = row.flatMap((x) => x.content ?? [])) if (++n > DEEP) return true; return false; };
const plainly = (raw: string): Block[] => [{ type: "paragraph", content: raw.split("\n").flatMap((l, i): Block[] => [...(i ? [{ type: "hardBreak" }] : []), ...(l ? [{ type: "text", text: l }] : [])]) }];
const orDeep = <T>(f: () => T): T | null => { try { return f(); } catch (e) { if (e instanceof RangeError || (e as Error)?.name === "InternalError") return null; throw e; } }; // InternalError: Firefox's own name for "too deep"
export function readParts(text: string): Part[] {
  const src = text.replace(/\r\n?/g, "\n"), out: Part[] = [];
  // Too deep for the whole page to be read at once: then piece by piece, so only the odd piece is shown plain.
  for (const t of orDeep(() => marked.lexer(src)) ?? src.split(/(?<=\n\n)(?!\n)/).flatMap((raw): Token[] => orDeep(() => marked.lexer(raw)) ?? ([{ type: "deep", raw }] as Token[]))) {
    if (t.type === "space") { const last = out.at(-1); if (last) last.gap += t.raw; const n = Math.floor(breaks(t.raw) / 2) - (last ? 1 : 0); for (const block of blank(n)) out.push({ block, text: "", gap: "" }); continue; }
    const made = t.type === "deep" ? null : orDeep(() => walkOne(t, false)), found = tidyBlocks(made && !tooDeep(made) ? made : plainly(t.raw), false), raw = t.raw.replace(/[ \t\n]+$/, ""), rest = t.raw.slice(raw.length); if (!found.length) continue;
    // An unclosed code block would swallow whatever is written after it, so it is written out again.
    const keep = found.length === 1 && !(t.type === "code" && !/\n {0,3}(`{3,}|~{3,})[ \t]*$/.test(raw)) ? raw : null;
    const of = found.length > 1 ? { text: raw, n: found.length } : null; found.forEach((block, i) => out.push({ block, text: keep, gap: i === found.length - 1 ? rest : "", ...(of ? { of, at: i } : {}) }));
  }
  while (out.length && isBlank(out.at(-1)!.block)) out.pop();
  return out;
}
/** Text to blocks. Never fails: anything it doesn't know is kept as plain words. */
export function read(text: string): Block { const c = readParts(text).map((p) => p.block); return { type: "doc", content: c.length ? c : [{ type: "paragraph" }] }; }
/** For checking what was written. Nested too deep to read is as good as wrong. */
const readTop = (text: string) => orDeep(() => tidyBlocks(walk(marked.lexer(text), false), false)) ?? [], readInside = (text: string) => orDeep(() => tidyBlocks(walk(marked.lexer(text), true), true)) ?? [];

/* ------------------------------------------------------------ writing */
/** From the most natural way of writing to the most careful. The first that reads back the same is used. */
interface Way { esc: 0 | 1 | 2; em: "*" | "_"; num: boolean }
const WAYS: Way[] = [{ esc: 0, em: "*", num: false }, { esc: 1, em: "*", num: false }, { esc: 1, em: "_", num: false }, { esc: 1, em: "*", num: true }, { esc: 1, em: "_", num: true }, { esc: 2, em: "*", num: true }, { esc: 2, em: "_", num: true }];
/** How often each way was needed, for the tests: the last number is "none worked", which must stay 0. */
export const waysUsed = [0, 0, 0, 0, 0, 0, 0, 0];

const MARKS_IN = /[!-/:-@[-`{-~]/, space = (c: string) => c === "" || /\s/.test(c), letter = (c: string) => /[\p{L}\p{N}\p{M}]/u.test(c), number = (c: string) => `&#${c.codePointAt(0)!};`;
function escapeWords(s: string, before: string, after: string, inLink: boolean, way: Way): string {
  if (!way.esc) return s;
  const safe = inLink ? [] : addressesIn(before && !space(before) ? before + s : s).map((a) => (before && !space(before) ? { from: a.from - 1, to: a.to - 1 } : a)); let out = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!, p = i ? s[i - 1]! : before, n = i + 1 < s.length ? s[i + 1]! : after, web = safe.find((a) => i >= a.from && i < a.to);
    if (way.esc === 2) { out += web && i === web.from ? number(c) : MARKS_IN.test(c) && c !== "|" ? `\\${c}` : c; continue; }
    if (web) { out += s.slice(i, web.to); i = web.to - 1; continue; }
    const bad = c === "\\" ? n === "" || MARKS_IN.test(n) : c === "`" ? true : c === "*" || c === "~" ? !(space(p) && space(n)) : c === "_" ? !((letter(p) && letter(n)) || (space(p) && space(n)))
      : c === "[" ? inLink : c === "]" ? inLink || n === "(" : c === "!" ? n === "[" : c === "<" ? /[A-Za-z/!?]/.test(n) : c === "&" ? /^&(?:#\d{1,7}|#[xX][\da-fA-F]{1,6}|[A-Za-z]{2,8});/.test(s.slice(i)) : false;
    out += bad ? `\\${c}` : c;
  }
  return out;
}
/** A line that would start a heading, a list, a quote, a line or a table gets its first mark written so it is only a mark. */
function escapeStart(line: string, bullet: boolean): string {
  if (/^(?:#{1,6}(?=\s|$)|>|[-+*](?=\s|$)|~~~|(?:[-*_]\s*){3,}$)/.test(line) || (/^[-:|\s]+$/.test(line) && /[:|]/.test(line) && line.includes("-")) || (bullet && /^(?:\[[ xX]\](?=\s|$)|[-*\s]+$)/.test(line))) return `\\${line}`;
  return line.replace(/^(\d{1,9})([.)])(?=\s|$)/, "$1\\$2");
}
function codeText(s: string): string {
  const long = Math.max(0, ...[...s.matchAll(/`+/g)].map((m) => m[0].length)); let f = "`"; while ([...s.matchAll(/`+/g)].some((m) => m[0].length === f.length) && f.length <= long) f += "`";
  const pad = /^`|`$/.test(s) || (/^ .* $/.test(s) && !!s.trim()) ? " " : ""; return f + pad + s + pad + f;
}
const linkTo = (m: Mark) => `](${String(m.attrs!.href).replace(/[()]/g, "\\$&").replace(/&(?=#?\w+;)/g, "\\&")}${m.attrs!.title ? ` "${String(m.attrs!.title).replace(/["\\]/g, "\\$&")}"` : ""})`;
interface Piece { s: string; at?: number; side?: "open" | "close" }
function writeLine(line: Bit[], way: Way): string {
  // Bold can't start or end with a space, so the spaces at the edges stand on their own and belong to nothing.
  const bits = line.flatMap((b): Bit[] => { const [, a, s, z] = /^(\s*)([^]*?)(\s*)$/.exec(b.s)!; return [{ s: a!, m: [] }, { s: s!, m: b.m }, { s: z!, m: [] }].filter((x) => x.s); });
  const out: Piece[] = [], gap = (i: number) => !bits[i]!.s.trim(), is = (i: number, k: string) => bits[i]!.m.some((m) => keyOf(m) === k);
  const go = (from: number, to: number, open: string[]) => {
    for (let i = from; i < to;) {
      const left = bits[i]!.m.filter((m) => m.type !== "code" && !open.includes(keyOf(m)));
      if (!left.length) { out.push(bits[i]!.m.some((m) => m.type === "code") ? { s: codeText(bits[i]!.s) } : { s: bits[i]!.s, at: i }); i++; continue; }
      let best = left[0]!, end = i;
      for (const m of left) { let z = i; for (let j = i; j < to && (gap(j) || is(j, keyOf(m))); j++) if (!gap(j)) z = j + 1; if (z > end) { best = m; end = z; } }
      const d = best.type === "bold" ? "**" : best.type === "italic" ? way.em : "~~", link = best.type === "link";
      out.push(link ? { s: best.attrs!.picture ? "![" : "[" } : { s: d, side: "open" }); go(i, end, [...open, keyOf(best)]); out.push(link ? { s: linkTo(best) } : { s: d, side: "close" }); i = end;
    }
  };
  go(0, bits.length, []);
  return out.map((p, i) => {
    if (p.at === undefined) return p.s;
    let s = p.s, a = "", z = ""; const was = out[i - 1], next = out[i + 1], beside = (step: 1 | -1, side: Piece["side"]) => { for (let j = i + step; out[j]?.side; j += step) if (out[j]!.side === side) return true; return false; };
    if (way.num && beside(-1, "close")) { const c = [...s][0]!; if (!space(c) && !MARKS_IN.test(c)) { a = number(c); s = s.slice(c.length); } }
    if (way.num && s && beside(1, "open")) { const c = [...s].at(-1)!; if (!space(c) && !MARKS_IN.test(c)) { z = number(c); s = s.slice(0, -c.length); } }
    return a + escapeWords(s, a ? ";" : (was?.s.at(-1) ?? ""), z ? "&" : (next?.s[0] ?? ""), bits[p.at]!.m.some((m) => m.type === "link"), way) + z;
  }).join("");
}
type Where = "top" | "inside" | "bullet";
function writeWords(content: Block[] | undefined, way: Way, where: Where | "cell"): string {
  const lines = linesOf(content);
  if (where === "cell") return lines.map((l) => writeLine(l, way)).join("<br>").replace(/\|/g, "\\|");
  return lines.map((l, i) => { if (!l.length) return lines.length > 1 ? "\\" : ""; const s = writeLine(l, way), plain = !l[0]!.m.length && !s.startsWith("\\"); return plain && (way.esc || (where === "bullet" && !i)) ? escapeStart(s, where === "bullet" && !i) : s; }).join("\n");
}
let least = 0;
/** Tries each way until one reads back as the same thing. */
function firstThatReads(make: (w: Way) => string, ok: (s: string) => boolean, plain: () => string): string {
  for (const [i, w] of WAYS.entries()) { if (i < least) continue; const s = make(w); if (orDeep(() => ok(s))) { waysUsed[i]!++; return s; } }
  waysUsed[7]!++; return plain();
}
const noMarks = (content: Block[] | undefined) => content?.map((n) => (n.marks ? { type: n.type, text: n.text } : n));
const CAREFUL = WAYS[5]!;
const indent = (s: string, by: string) => s.split("\n").map((l) => (l ? by + l : l)).join("\n");

function writeInside(blocks: Block[], first: Where): string {
  let out = "", before: Block | null = null, mark = "";
  blocks.forEach((b, i) => {
    let s = writeOne(b, i ? "inside" : first); if (listMark(s) && listMark(s) === mark) s = writeOne(b, "inside", mark[0]);
    if (before) out += LISTS.has(b.type) && before.type === "paragraph" && before.content && /^(?:[-*+]|1[.)]) \S/.test(s) ? "\n" : "\n\n";
    out += s; before = b; mark = listMark(s);
  });
  return out;
}
/** The mark a list is written with, so two lists next to each other can be told apart. "- [ ]" is another kind than "-": those two never run together. */
export function listMark(text: string): string { if (/^ {0,3}(?:(?:-[ \t]*){3,}|(?:\*[ \t]*){3,})(?:\n|$)/.test(text)) return ""; const m = /^ {0,3}(?:([-*+])([ \t]+\[[ xX]\](?=\s|$))?|\d{1,9}([.)]))(?=\s|$)/.exec(text); return m ? (m[1] ? m[1] + (m[2] ? "[" : "") : m[3]!) : ""; }
function writeList(b: Block, not: string): string {
  const tick = b.type === "taskList", start = Number(b.attrs?.start ?? 1);
  return b.content!.map((it, i) => {
    const mark = b.type === "orderedList" ? `${start + i}${not === "." ? ")" : "."}` : not === "-" ? "*" : "-", pad = " ".repeat(mark.length + 1), box = tick ? (it.attrs?.checked ? "[x]" : "[ ]") : "";
    const [p, ...rest] = it.content!, head = p!.content ? writeOne(p!, tick || b.type === "orderedList" ? "inside" : "bullet") : "", body = rest.length ? writeInside(rest, "inside") : "";
    const line = [mark, box, head && indent(head, pad).trimStart()].filter(Boolean).join(" ");
    const near = body && (rest[0]!.type === "orderedList" || rest[0]!.type === "bulletList" || rest[0]!.type === "taskList" ? /^(?:[-*+]|1[.)]) \S/.test(body) : !head && !box);
    return line + (body ? (near || (!head && !box) ? "\n" : "\n\n") + indent(body, pad) : "");
  }).join("\n");
}
function writeTable(b: Block, way: Way | null): string {
  const rows = b.content!.map((r) => r.content!.map((c) => (way ? writeWords(c.content, way, "cell") : firstThatReads((w) => writeWords(c.content, w, "cell"), (s) => same(words(linesOf(inline(marked.Lexer.lexInline(s.replace(/\\\|/g, "|"), marked.defaults)), true)), words(linesOf(c.content, true))), () => writeWords(noMarks(c.content), CAREFUL, "cell")))));
  const line = (cells: string[]) => `| ${cells.join(" | ")} |`.replace(/ {2,}\|/g, " |"), rule = b.content![0]!.content!.map((c) => ({ left: ":---", center: ":---:", right: "---:" })[String(c.attrs?.align)] ?? "---");
  return [line(rows[0]!), line(rule), ...rows.slice(1).map(line)].join("\n");
}
/** Words that read well on their own can still mean something else inside a list, so lists and quotes are read back whole. */
function writeWhole(b: Block, not: string): string {
  let s = ""; for (const from of [0, 1, 5]) { least = from; try { s = writeOne(b, "inside", not); } finally { least = 0; } if (same(readTop(s), [b])) break; } return s;
}
function writeOne(b: Block, where: Where, not = ""): string {
  if (where === "top" && (LISTS.has(b.type) || b.type === "blockquote")) return writeWhole(b, not);
  switch (b.type) {
    case "paragraph": return b.content ? firstThatReads((w) => writeWords(b.content, w, where), (s) => same(where === "top" ? readTop(s) : readInside(s), [b]), () => writeWords(noMarks(b.content), CAREFUL, where)) : "";
    case "heading": { const h = "#".repeat(Number(b.attrs!.level)), make = (w: Way, c = b.content) => `${h} ${writeWords(c, w, "inside").replace(/(^|\s)(#+)$/, (_, a: string, x: string) => `${a}${x.slice(1)}\\#`)}`; return b.content ? firstThatReads(make, (s) => same(readInside(s), [b]), () => make(CAREFUL, noMarks(b.content))) : h; }
    case "horizontalRule": return where === "top" ? "---" : "___";
    case "codeBlock": { const text = b.content?.[0]?.text ?? "", long = Math.max(2, ...[...text.matchAll(/`+/g)].map((m) => m[0].length)), f = "`".repeat(long + 1); return `${f}${String(b.attrs?.language ?? "")}\n${text ? `${text}\n` : ""}${f}`; }
    case "blockquote": return writeInside(b.content!, "inside").split("\n").map((l) => (l ? `> ${l}` : ">")).join("\n");
    case "bulletList": case "orderedList": case "taskList": return writeList(b, not);
    case "table": { const s = writeTable(b, null); return same(readInside(s), [b]) ? s : writeTable(b, CAREFUL); }
    case "placed": return `${b.attrs!.picture ? "!" : ""}[${String(b.attrs!.name)}](${refAddress(b.attrs!.what as never, String(b.attrs!.id))})`;
    default: return "";
  }
}
/** One block of the editor as text. `not` is the list mark the block above uses, so two lists stay two lists. */
export function writeBlock(block: Block, not = ""): string { return tidyBlocks([block], false).map((b) => writeOne(b, "top", not)).join("\n\n"); }

/** A block's text with what stood after it when it was read. `null` in a list of these is an empty line somebody left. */
export interface Written { text: string; gap?: string; next?: Written; of?: Whole; at?: number }
/** Puts blocks one under the other. Two that nobody touched keep the exact space that was between them. */
export function joinBlocks(list: (Written | null)[], again: (i: number, not: string) => string): string {
  let out = "", last: Written | null = null, empty = 0, mark = "";
  for (let i = 0; i < list.length; i++) {
    const w = list[i]; if (!w?.text) { empty++; continue; }
    // Blocks that were written as one piece, all still there and in order: the piece as its author wrote it.
    const of = w.of, all = of && w.at === 0 && Array.from({ length: of.n }, (_, k) => list[i + k]).every((x, k) => x?.of === of && x.at === k), m = listMark(all ? of.text : w.text), clash = !!m && (m === mark || (empty > 0 && m[0] === mark[0])); // with an empty line between them even two kinds would read as one
    const own = all && !clash ? of.text : w.text, text = clash ? again(i, m[0]!) : own, end = all && !clash ? list[i + of.n - 1]! : w;
    out += !last ? "\n\n".repeat(empty) : last.next === w && last.gap && !clash && Math.max(0, Math.floor(breaks(last.gap) / 2) - 1) === empty ? last.gap : "\n".repeat(2 + 2 * empty);
    out += text; last = end; empty = 0; mark = listMark(end === w ? text : end.text); if (end !== w) i += of!.n - 1;
  }
  return out;
}
/** Blocks to text. */
export function write(doc: Block): string {
  const blocks = tidy(doc).content!; return joinBlocks(blocks.map((b) => (isBlank(b) ? null : { text: writeOne(b, "top") })), (i, not) => writeOne(blocks[i]!, "top", not));
}

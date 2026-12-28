/**
 * What sits on a whiteboard, a whiteboard as plain text so any Claude can read it, where a Claude's words land on it,
 * and how two people's words in one note are kept. Pure.
 */
import type { BoardItem } from "./types";

export const NOTE_COLOURS = ["yellow", "green", "blue", "pink", "orange", "grey"] as const;
export type NoteColour = (typeof NOTE_COLOURS)[number];
/** What a link says about itself. The hub looks it up and keeps it here, apart from what people wrote: it is nobody's change. */
export interface Found { title?: string; /** Who made it. */ by?: string; /** The full link, when a short one was pasted. */ url?: string; /** Its picture, kept in the hub. */ picId?: string }
/** `data` for each kind of thing. x, y, w and h (on the item) are the box it fills, in board units; arrows and pen lines are measured from x, y. */
export interface BoardData {
  /** tall: the height it was pulled to by hand. It never gets shorter than that; it grows with its words by itself. hint: what to write here, shown faintly while it is empty. */
  note: { text: string; colour?: NoteColour; tall?: number; hint?: string };
  /** wrap: the width was set by hand. Without it the words stay on one line until they get long. */
  text: { text: string; size?: "s" | "m" | "l"; wrap?: boolean };
  box: { text?: string; colour?: NoteColour };
  /** ratio: width over height of the picture itself. text: the words under it. */
  image: { fileId: string; name?: string; text?: string; ratio?: number };
  link: { url: string; title?: string; text?: string; found?: Found };
  /** A saved example, one of our own videos, an uploaded file, or a link that plays. */
  video: { swipeId?: string; videoId?: string; fileId?: string; url?: string; title?: string; text?: string; ratio?: number; found?: Found };
  /** fromId and toId: the things it is tied to. It follows them when they move. */
  arrow: { from: [number, number]; to: [number, number]; fromId?: string; toId?: string; text?: string; colour?: NoteColour };
  /** x1, y1, x2, y2, … */
  pen: { points: number[]; colour?: NoteColour; size?: number };
}

/* ---------------------------------------------------------------- places */
export interface Rect { x: number; y: number; w: number; h: number }
/** Do two boxes touch, or come closer than `gap`? */
export const near = (a: Rect, b: Rect, gap = 0) => a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;
/** The box around all of them. */
export function around(all: readonly Rect[]): Rect | null {
  if (!all.length) return null; let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
  for (const a of all) { l = Math.min(l, a.x); t = Math.min(t, a.y); r = Math.max(r, a.x + a.w); b = Math.max(b, a.y + a.h); }
  return { x: l, y: t, w: r - l, h: b - t };
}
/** A box holds what has its middle inside it and is smaller than the box. */
export const holds = (box: Rect, t: Rect) => { const x = t.x + t.w / 2, y = t.y + t.h / 2; return x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h && t.w * t.h < box.w * box.h; };
/** The smallest box each thing sits in. */
export function homes(things: readonly (Rect & Pick<BoardItem, "id" | "kind">)[]): Map<string, string> {
  const boxes = things.filter((t) => t.kind === "box").sort((a, b) => a.w * a.h - b.w * b.h), out = new Map<string, string>();
  for (const t of things) { const b = boxes.find((x) => x.id !== t.id && holds(x, t)); if (b) out.set(t.id, b.id); }
  return out;
}

const LAP = 8;
/** The order a person reads things in: split at the widest empty strip, rows before columns, again and again. */
export function inOrder<R extends Rect>(all: readonly R[]): R[] {
  if (all.length < 2) return [...all];
  const strips = (at: "x" | "y", size: "w" | "h") => {
    const s = [...all].sort((a, b) => a[at] - b[at] || a.x - b.x || a.y - b.y), gaps: { i: number; wide: number }[] = []; let end = s[0]![at] + s[0]![size];
    for (let i = 1; i < s.length; i++) { const wide = s[i]![at] - end + LAP; if (wide > 0) gaps.push({ i, wide }); end = Math.max(end, s[i]![at] + s[i]![size]); }
    return { s, gaps, widest: Math.max(0, ...gaps.map((g) => g.wide)) };
  };
  const rows = strips("y", "h"), cols = strips("x", "w"), cut = rows.widest && rows.widest * 1.5 >= cols.widest ? rows : cols;
  // Nothing to split at: they lie over each other. Then by lines, left to right.
  if (!cut.widest) { const out: R[] = [], left = [...rows.s]; while (left.length) { const line = left[0]!.y + left[0]!.h / 2, row = left.filter((r) => r.y <= line).sort((a, b) => a.x - b.x || a.y - b.y); for (const r of row) left.splice(left.indexOf(r), 1); out.push(...row); } return out; }
  const out: R[] = []; let from = 0; for (const g of [...cut.gaps.filter((x) => x.wide >= cut.widest * 0.6), { i: cut.s.length }]) { out.push(...inOrder(cut.s.slice(from, g.i))); from = g.i; }
  return out;
}

/* ---------------------------------------------------------------- the whiteboard as words */
export interface Numbered { n: number; /** 0 on the board itself, 1 inside a box, 2 inside a box in a box. */ depth: number; item: BoardItem }
/** Everything that says or shows something, numbered in reading order. What is inside a box comes straight after the box. */
export function numbered(items: readonly BoardItem[]): Numbered[] {
  const things = items.filter((i) => !i.goneAt && i.kind !== "arrow" && i.kind !== "pen"), home = homes(things), inside = new Map<string | null, BoardItem[]>(), out: Numbered[] = [];
  for (const t of things) { const h = home.get(t.id) ?? null, l = inside.get(h); if (l) l.push(t); else inside.set(h, [t]); }
  const walk = (box: string | null, depth: number) => { for (const item of inOrder(inside.get(box) ?? [])) { out.push({ n: out.length + 1, depth, item }); walk(item.id, depth + 1); } };
  walk(null, 0); return out;
}
const KIND: Partial<Record<BoardItem["kind"], string>> = { note: "Note", text: "Words", box: "Box", image: "Picture", link: "Link", video: "Video" };
interface Said { text?: string; title?: string; name?: string; url?: string; colour?: string; swipeId?: string; videoId?: string; hint?: string; found?: Found }
/** `names`: what an example or one of our videos is called, by its id. */
export type Names = Readonly<Record<string, string>>;
function line(i: BoardItem, names: Names): string {
  const d = i.data as Said, name = names[d.swipeId ?? d.videoId ?? ""] ?? d.title ?? (d.found?.title && `${d.found.title}${d.found.by ? ` by ${d.found.by}` : ""}`) ?? d.name, kind = i.kind === "video" ? (d.swipeId ? "Example" : d.videoId ? "Our video" : "Video") : (KIND[i.kind] ?? i.kind);
  return `${kind}${d.colour && i.kind !== "arrow" ? ` (${d.colour})` : ""}: ${[name, d.text?.trim(), d.found?.url ?? d.url].filter(Boolean).join(" · ") || (d.hint ? `(empty, for: ${d.hint})` : "(empty)")}`;
}
/** The whiteboard in reading order, with what is inside each box under it, then what the arrows join. */
export function boardText(items: readonly BoardItem[], names: Names = {}): string {
  const live = items.filter((i) => !i.goneAt), all = numbered(live), num = new Map(all.map((a) => [a.item.id, a.n])), things = all.map((a) => a.item);
  const lines = all.map(({ n, depth, item }) => { const pad = "   ".repeat(depth), head = `${pad}${n}. `; return head + line(item, names).split(/\r?\n/).map((s) => s.trimEnd()).filter((s, k) => k === 0 || s.trim()).join(`\n${pad}   `); });
  const reach = (p: BoardItem) => ({ x: p.x - 24, y: p.y - 24, w: p.w + 48, h: p.h + 48 }), at = (x: number, y: number) => things.find((p) => p.kind !== "box" && near(reach(p), { x, y, w: 0, h: 0 })) ?? [...things].reverse().find((p) => near(reach(p), { x, y, w: 0, h: 0 }));
  const joins = live.filter((i) => i.kind === "arrow").flatMap((i) => {
    // An arrow drawn by hand has points. One from a chat may only say what it joins.
    const d = i.data as unknown as Partial<BoardData["arrow"]>, end = (id: string | undefined, p: unknown) => (id ? things.find((t) => t.id === id) : undefined) ?? (Array.isArray(p) ? at(i.x + Number(p[0]), i.y + Number(p[1])) : undefined), a = end(d.fromId, d.from), b = end(d.toId, d.to), says = d.text?.replace(/\s+/g, " ").trim(), say = says ? ` (${says})` : "";
    if (a && b && a !== b) return [{ k: num.get(a.id)! * 1e4 + num.get(b.id)!, s: `${num.get(a.id)} → ${num.get(b.id)}${say}` }];
    return says && (a ?? b) ? [{ k: num.get((a ?? b)!.id)! * 1e4, s: b && a !== b ? `→ ${num.get(b.id)}${say}` : `${num.get(a!.id)} →${say}` }] : says ? [{ k: 1e9, s: `An arrow that says: ${says}` }] : [];
  }).sort((p, q) => p.k - q.k).map((j) => j.s);
  const drawn = live.filter((i) => i.kind === "pen").length;
  return [...lines, ...(joins.length ? ["", "Arrows:", ...joins] : []), ...(drawn ? ["", `Drawn by hand: ${drawn} line${drawn === 1 ? "" : "s"}.`] : [])].join("\n").trim() || "The whiteboard is empty.";
}

/* ---------------------------------------------------------------- words from a chat, put in free places */
export interface WriteLine { text: string; colour?: NoteColour; /** What it belongs under: a number from the whiteboard's text, or the words of a thing or of an earlier line. */ under?: string }
export const NOTE = { w: 220, min: 72, pad: 14, line: 23, letter: 8.3 };
/** A note with many words is made wider, so a script becomes a page and not a tower. */
export const noteWidth = (text: string, least = NOTE.w) => Math.max(least, text.length > 6000 ? 640 : text.length > 1800 ? 480 : text.length > 400 ? 340 : 0);
/** About how tall a note gets with these words. The screen measures it exactly; this is for whoever can't see it. */
export function noteHeight(text: string, w = NOTE.w): number {
  const fit = Math.max(4, Math.floor((w - NOTE.pad * 2) / NOTE.letter)); let rows = 0;
  for (const l of text.split("\n")) { let at = 0, n = 1; for (const word of l.split(/\s+/)) { const len = Math.max(1, word.length); if (at && at + 1 + len > fit) { n++; at = 0; } n += Math.floor((len - 1) / fit); at = (at ? at + 1 : 0) + (len > fit ? len % fit : len); } rows += n; }
  return Math.max(NOTE.min, rows * NOTE.line + NOTE.pad * 2);
}
/** The first free place straight down from here. */
export function dropTo(r: Rect, walls: readonly Rect[], gap: number): number {
  const g = gap - 0.5, over = walls.filter((b) => r.x < b.x + b.w + g && b.x < r.x + r.w + g).sort((a, b) => a.y - b.y); let y = r.y;
  for (const b of over) { if (b.y >= y + r.h + g) break; if (y < b.y + b.h + g) y = b.y + b.h + gap; } return y;
}

export interface Placed { id: string; kind: "note" | "arrow"; x: number; y: number; w: number; h: number; data: BoardData["note"] | BoardData["arrow"] }
const GAP = 16, SIDE = 40, PAD = 16, HEAD = 46, ROW = 1240;
const same = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
/**
 * Finds a place for each line. Lines with nothing above them start a column; a line `under` another goes below it, or inside
 * it when that is a box. Nothing already on the whiteboard is moved or covered; a box grows when it is full and there is room.
 */
export function layOut(items: readonly BoardItem[], lines: readonly WriteLine[], id: () => string): { add: Placed[]; grow: { id: string; h: number }[] } {
  const live = items.filter((i) => !i.goneAt), nums = numbered(live), rects = new Map<string, Rect>(live.map((i) => [i.id, { x: i.x, y: i.y, w: i.w, h: i.h }])), home = homes(live), boxes = new Set(live.filter((i) => i.kind === "box").map((i) => i.id));
  const things = live.filter((i) => i.kind !== "arrow").map((i) => i.id), add: Placed[] = [], grow = new Map<string, number>();
  interface Node { line: WriteLine; id: string; kids: Node[]; on: string | null }
  const nodes: Node[] = [], roots: Node[] = [];
  const says = (i: BoardItem) => { const d = i.data as Said; return [d.text, d.title, d.name].filter((s): s is string => !!s).map(same); };
  lines.forEach((l) => {
    const n: Node = { line: l, id: id(), kids: [], on: null }, want = l.under ? same(l.under) : "";
    if (want) {
      const mine = nodes.findLast((x) => same(x.line.text) === want), num = /^#?(\d{1,4})\.?$/.exec(want)?.[1];
      const there = mine ? null : (nums.find((x) => x.item.id === l.under || says(x.item).includes(want)) ?? (num ? nums.find((x) => x.n === Number(num)) : undefined) ?? nums.find((x) => says(x.item).some((s) => s.startsWith(want))))?.item;
      const early = mine ?? (there ? null : nodes.findLast((x) => same(x.line.text).startsWith(want)));
      if (early) early.kids.push(n); else if (there) { n.on = there.id; roots.push(n); } else throw new Error(`There is nothing called "${l.under!.slice(0, 60)}" on this whiteboard.`);
    } else roots.push(n);
    nodes.push(n);
  });
  const put = (n: Node, r: Rect) => { add.push({ id: n.id, kind: "note", ...r, data: { text: n.line.text, ...(n.line.colour ? { colour: n.line.colour } : {}) } }); rects.set(n.id, r); things.push(n.id); };
  const wideOf = (n: Node): number => n.kids.reduce((w, k) => Math.max(w, wideOf(k)), noteWidth(n.line.text));
  /** A line and everything under it, as one column. */
  const column = (n: Node, w: number) => { const out: { n: Node; r: Rect }[] = []; let y = 0; const walk = (k: Node, deep: number) => { const dx = Math.min(deep, 3) * 20, h = noteHeight(k.line.text, w - dx); out.push({ n: k, r: { x: dx, y, w: w - dx, h } }); y += h + GAP; k.kids.forEach((c) => walk(c, k === n && deep === 0 ? 0 : deep + 1)); }; walk(n, 0); return { out, w, h: y - GAP }; };
  const block: Node[] = [];
  for (const n of roots) {
    if (!n.on) { block.push(n); continue; }
    const top = rects.get(n.on)!, isBox = boxes.has(n.on), box = isBox ? n.on : (home.get(n.on) ?? null), b = box ? rects.get(box)! : null;
    const up = new Set<string>(); for (let k: string | undefined = box ?? undefined; k; k = home.get(k)) up.add(k);
    const walls = things.filter((t) => !up.has(t) && t !== (isBox ? n.on : "")).map((t) => rects.get(t)!), most = wideOf(n), w = isBox ? Math.max(120, Math.min(most, top.w - PAD * 2)) : Math.max(160, Math.min(300, top.w), most > NOTE.w ? most : 0), c = column(n, w);
    let at: { x: number; y: number } | null = null;
    // The first 30 columns are plenty: a box can be made a million wide.
    if (isBox) { const inside = walls.filter((r) => holds(top, r) || near(top, r)); for (let x = top.x + PAD, k = 0; k < 30 && x + w <= top.x + top.w - PAD + 1; x += w + GAP, k++) { const y = dropTo({ x, y: top.y + HEAD, w, h: c.h }, inside, GAP); if (!at || y < at.y - 1) at = { x, y }; } at ??= { x: top.x + PAD, y: dropTo({ x: top.x + PAD, y: top.y + HEAD, w, h: c.h }, walls, GAP) }; }
    else at = { x: top.x, y: dropTo({ x: top.x, y: top.y + top.h + GAP, w, h: c.h }, walls, GAP) };
    const need = b ? at.y + c.h + PAD - b.y : 0;
    if (b && need > b.h) {
      // The box is full. It grows down when there is room, else the words go in a free place with an arrow to them.
      const bigger = { ...b, h: need }, blocked = things.some((t) => t !== box && !up.has(t) && !holds(b, rects.get(t)!) && near(bigger, rects.get(t)!, GAP / 2) && !near(b, rects.get(t)!));
      if (blocked) { const a = { x: 0, y: 0 }; add.push({ id: id(), kind: "arrow", ...a, w: 1, h: 1, data: { from: [0, 0], to: [1, 1], fromId: n.on, toId: n.id } }); n.on = null; block.push(n); continue; }
      rects.set(box!, bigger); grow.set(box!, need);
    }
    for (const { n: k, r } of c.out) { put(k, { ...r, x: at.x + r.x, y: at.y + r.y }); if (box) home.set(k.id, box); }
  }
  if (block.length) {
    const cols = block.map((n) => column(n, wideOf(n))), usual = cols.reduce((w, c) => w + c.w, 0) / cols.length, spots: { x: number; y: number }[] = []; let x = 0, y = 0, tall = 0, wide = 0;
    const plain = block.every((n) => !n.kids.length), across = plain ? Math.max(3, Math.min(5, Math.ceil(Math.sqrt(block.length * 1.6)))) * (usual + GAP) : ROW, side = plain ? GAP : SIDE;
    for (const c of cols) { if (x && x + c.w > across) { x = 0; y += tall + side; tall = 0; } spots.push({ x, y }); x += c.w + side; wide = Math.max(wide, x - side); tall = Math.max(tall, c.h); }
    const all = around([...things.map((t) => rects.get(t)!), ...live.filter((i) => i.kind === "arrow").map((i) => rects.get(i.id)!)]), h = y + tall; let ox = 0, oy = 0;
    if (all) { const below = Math.max(Math.max(all.w, wide), (all.h + SIDE * 1.5 + h) * 1.6), beside = Math.max(all.w + SIDE * 1.5 + wide, Math.max(all.h, h) * 1.6); if (beside < below) { ox = Math.round(all.x + all.w + SIDE * 1.5); oy = Math.round(all.y); } else { ox = Math.round(all.x); oy = Math.round(all.y + all.h + SIDE * 1.5); } }
    cols.forEach((c, k) => { for (const { n, r } of c.out) put(n, { ...r, x: ox + spots[k]!.x + r.x, y: oy + spots[k]!.y + r.y }); });
  }
  for (const a of add) if (a.kind === "arrow") { const d = a.data as BoardData["arrow"], f = rects.get(d.fromId!)!, t = rects.get(d.toId!)!, r = around([{ x: f.x + f.w / 2, y: f.y + f.h / 2, w: 0, h: 0 }, { x: t.x + t.w / 2, y: t.y + t.h / 2, w: 0, h: 0 }])!; Object.assign(a, r); d.from = [f.x + f.w / 2 - r.x, f.y + f.h / 2 - r.y]; d.to = [t.x + t.w / 2 - r.x, t.y + t.h / 2 - r.y]; }
  return { add, grow: [...grow].map(([k, h]) => ({ id: k, h })) };
}

/* ---------------------------------------------------------------- two people in one note */
const change = (was: string, now: string) => { let s = 0, e = 0; while (s < was.length && s < now.length && was[s] === now[s]) s++; while (e < was.length - s && e < now.length - s && was[was.length - 1 - e] === now[now.length - 1 - e]) e++; return { from: s, to: was.length - e, text: now.slice(s, now.length - e) }; };
/** Two people changed the same words at the same time: both changes stay. */
export function mergeWords(was: string, theirs: string, mine: string): string {
  if (theirs === mine || theirs === was) return mine; if (mine === was) return theirs;
  const t = change(was, theirs), m = change(was, mine);
  const both = (a: typeof t, b: typeof t) => was.slice(0, a.from) + a.text + was.slice(a.to, b.from) + b.text + was.slice(b.to);
  if (t.to <= m.from && !(t.from === t.to && m.from === m.to && t.from === m.from)) return both(t, m);
  if (m.to <= t.from && !(t.from === t.to && m.from === m.to && t.from === m.from)) return both(m, t);
  const from = Math.min(t.from, m.from), to = Math.max(t.to, m.to), a = was.slice(from, t.from) + t.text + was.slice(t.to, to), b = was.slice(from, m.from) + m.text + was.slice(m.to, to);
  const mix = a.includes(b) ? a : b.includes(a) ? b : from === 0 && to === was.length ? `${a.trimEnd()}\n${b.trimStart()}` : a + b;
  return was.slice(0, from) + mix + was.slice(to);
}
/** Where a place in the old words is in the new ones, so the cursor stays put when someone else adds words. */
export const placeIn = (was: string, now: string, at: number) => { const c = change(was, now); return at <= c.from ? at : at >= c.to ? at + c.text.length - (c.to - c.from) : c.from + c.text.length; };

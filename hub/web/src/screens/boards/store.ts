/**
 * One whiteboard on this device. It keeps apart: what the hub last said, my changes the hub has not confirmed yet, what I am
 * holding right now, and what I can undo. What you see is all of that laid over each other, so a change shows at once, someone
 * else's change comes in underneath, and nothing moves under your hand. No page and no network in here: see `Wire`.
 */
import { mergeWords, type BoardData, type Found, type Rect } from "../../../../shared/board";
import type { Board, BoardItem } from "../../../../shared/types";
import { curve, type Curve, type End } from "./geo";

export type Thing = BoardItem; export type Kind = Thing["kind"]; export type Data = Record<string, unknown>;
export interface Patch { kind?: Kind; x?: number; y?: number; w?: number; h?: number; z?: number; /** Keys to change. null clears one. */ data?: Data }
export interface PutItem extends Patch { id: string; was?: string }
/** A file on its way up: shown at once from this device. `bad`: it did not arrive. */
export interface Local { src: string; bad?: string; again?: () => void }
export interface News { board?: Board; items: Thing[]; gone: string[]; at: number; links: Record<string, string | null> }
/** The way to the hub. Failures are thrown, with a `code`. */
export interface Wire {
  open: () => Promise<string>;
  put: (boardId: string, items: PutItem[]) => Promise<Thing[]>;
  take: (boardId: string, ids: string[]) => Promise<number>;
  /** Where unsent changes wait when there is no connection. */
  keep: { get: () => string | null; set: (v: string | null) => void };
  says: (text: string) => void;
}
interface Step { id: string; from: Thing | null; to: Thing | null }
const FIELDS = ["x", "y", "w", "h", "z"] as const; type Field = (typeof FIELDS)[number];
/** One change is saved almost at once. While you write it is every second and a half, and while you hold something it waits until you let go: every save counts against what the hub may write in a day. */
const PAUSE = 160, WRITING = 1500, BATCH = 300;

const ABC = "abcdefghjkmnpqrstuvwxyz23456789";
export const makeId = () => { let s = "i"; for (const b of crypto.getRandomValues(new Uint8Array(11))) s += ABC[b % ABC.length]; return s; };
const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);
export const wordsOf = (t: Thing | null | undefined) => (typeof t?.data.text === "string" ? t.data.text : "");
const clean = (d: Data): Data => { let out = d; for (const k in d) if (d[k] === null || d[k] === undefined) { if (out === d) out = { ...d }; delete out[k]; } return out; };
/** What people wrote and chose, without what the hub looked up for itself. */
const own = ({ found: _, ...d }: Data): Data => d;
/** Does it show this file? */
const shows = (t: Thing, file: string) => t.data.fileId === file || (t.data.found as Found | undefined)?.picId === file;

export class Store {
  id: string | null; readonly me: string; wire: Wire; /** The hub's clock at its last answer. */ at = 0;
  readonly shown = new Map<string, Thing>(); links: Record<string, string> = {};
  /** Its name, and whether it was put away. */ board: Board | null = null;
  loaded = false; /** The hub can't be reached: changes wait here. */ off = false; /** The whiteboard itself is gone. */ lost = false;
  /** Who changed what a moment ago, to put a name on it. */ readonly tags = new Map<string, string>(); private others = new Map<string, string>();
  private base = new Map<string, Thing>(); private mine = new Map<string, Patch>(); private sent: Map<string, Patch> | null = null; private going = new Set<string>();
  private pins = new Map<string, { at: Partial<Record<Field, number>>; set: Set<Field> }>(); private typing = new Set<string>();
  /** For words I am changing: the words the hub and I last agreed on. */ private agreed = new Map<string, string>();
  private sizes = new Map<string, { w?: number; h: number }>(); private ties = new Map<string, Set<string>>(); private glides = new Map<string, { dx: number; dy: number; t0: number }>(); private gliding = 0;
  /** Not ready to be saved: a picture whose file is still on its way up. */ private notYet = new Set<string>(); /** Files from this device, by the thing they are on. */ readonly local = new Map<string, Local>(); private opening: Promise<string> | null = null;
  private past: Step[][] = []; private future: Step[][] = []; private step: Map<string, Thing | null> | null = null; private deep = 0;
  private timer: ReturnType<typeof setTimeout> | 0 = 0; private sentAt = 0; private calmTill = 0; private busy = false; private most = BATCH; private tries = 0; private told = { text: "", at: 0 };
  constructor(id: string | null, me: string, wire: Wire) { this.id = id; this.me = me; this.wire = wire; this.unstash(); }

  /* ------------------------------------------------ who listens */
  private ears = new Map<string, Set<() => void>>(); private stamps = new Map<string, number>(); private hush = 0; private waiting = new Set<string>();
  /** Listen to one thing by its id, to "list" (what there is, and what lies over what), to "board" (its name), or to "any". */
  readonly on = (what: string) => (f: () => void) => { let s = this.ears.get(what); if (!s) this.ears.set(what, (s = new Set())); s.add(f); return () => { s.delete(f); }; };
  readonly stamp = (what: string) => () => this.stamps.get(what) ?? 0;
  private ring(what: string) { if (this.hush) { this.waiting.add(what); return; } this.stamps.set(what, (this.stamps.get(what) ?? 0) + 1); this.ears.get(what)?.forEach((f) => f()); }
  /** Many changes, one time drawing. */
  many<R>(fn: () => R): R { this.hush++; try { return fn(); } finally { if (!--this.hush) { const w = [...this.waiting]; this.waiting.clear(); w.forEach((x) => this.ring(x)); } } }
  /** What you did to the whiteboard itself shows at once; the hub's answer follows. */
  private now(set: Partial<Board>) { if (this.board) { this.board = { ...this.board, ...set }; this.ring("board"); } }
  named(title: string) { this.now({ title }); }
  shelved(on: boolean) { this.now({ archivedAt: on ? Date.now() : null }); }
  readonly onAny = this.on("any"); readonly stampAny = this.stamp("any");
  private tell(id: string) { this.ring(id); for (const a of this.ties.get(id) ?? []) if (a !== id) this.ring(a); this.ring("any"); }

  /* ------------------------------------------------ what there is */
  get size() { return this.shown.size; }
  private goes(id: string) { return !this.notYet.has(id) && (!this.pins.has(id) || this.typing.has(id)); }
  /** Something can be saved right now. */
  private get due() { if (this.going.size) return true; for (const id of this.mine.keys()) if (this.goes(id)) return true; return false; }
  /** Is there something the hub does not have yet? A picture still on its way up does not count: it can't be saved before it lands. */
  get dirty() { if (this.going.size) return true; for (const id of this.mine.keys()) if (!this.notYet.has(id)) return true; return false; }
  /** The box a thing fills on the whiteboard, as measured on the screen. */
  rect(id: string): Rect | null {
    const t = this.shown.get(id); if (!t) return null; if (t.kind === "arrow") return this.arrow(t).box;
    const s = this.sizes.get(id), g = this.glides.get(id); return { x: t.x + (g?.dx ?? 0), y: t.y + (g?.dy ?? 0), w: s?.w ?? t.w, h: s?.h ?? t.h };
  }
  ends(t: Thing): { a: End; b: End } {
    const d = t.data as unknown as BoardData["arrow"], pt = (p: unknown, dx: number): Rect => { const q = Array.isArray(p) ? p : [dx, 0]; return { x: t.x + (Number(q[0]) || 0), y: t.y + (Number(q[1]) || 0), w: 0, h: 0 }; }, end = (id: string | undefined, p: unknown, dx: number): End => { const r = id && this.shown.get(id)?.kind !== "arrow" ? this.rect(id) : null; return r ? { r, tied: true } : { r: pt(p, dx), tied: false }; };
    return { a: end(d.fromId, d.from, 0), b: end(d.toId, d.to, 60) };
  }
  arrow(t: Thing): Curve { const { a, b } = this.ends(t); return curve(a, b); }
  tiedTo(id: string): string[] { return [...(this.ties.get(id) ?? [])]; }
  /** The screen measured it. Notes grow with their words, so only the screen knows. */
  measured(id: string, h: number, w?: number) { const s = this.sizes.get(id); if (s && Math.abs(s.h - h) < 0.6 && (w === undefined ? s.w === undefined : Math.abs((s.w ?? 0) - w) < 0.6)) return; this.sizes.set(id, w === undefined ? { h } : { h, w }); this.tell(id); }
  forgetSize(id: string) { this.sizes.delete(id); }
  top() { let z = 0; for (const t of this.shown.values()) if (t.z > z) z = t.z; return z; }
  bottom() { let z = 0; for (const t of this.shown.values()) if (t.z < z) z = t.z; return z; }

  private build(id: string): Thing | null {
    const b = this.base.get(id), m = this.mine.get(id), pin = this.pins.get(id); if (this.going.has(id) || (!b && !m?.kind) || (b?.goneAt && !m && !pin && !this.typing.has(id))) return null;
    const t: Thing = b ? { ...b, goneAt: null } : { id, boardId: this.id ?? "", kind: m!.kind!, x: 0, y: 0, w: 0, h: 0, z: 0, data: {}, by: this.me, changedAt: 0, goneAt: null };
    if (m) { for (const f of FIELDS) if (m[f] !== undefined) t[f] = m[f]; if (m.data) t.data = clean({ ...t.data, ...m.data }); }
    return pin ? Object.assign(t, pin.at) : t;
  }
  private show(id: string) {
    const t = this.build(id), was = this.shown.get(id); if (t) this.shown.set(id, t); else this.shown.delete(id);
    if (t?.kind === "arrow" || was?.kind === "arrow") for (const [w, on] of [[was, false], [t, true]] as const) for (const k of ["fromId", "toId"] as const) { const to = w?.data[k]; if (typeof to !== "string") continue; let s = this.ties.get(to); if (!s) this.ties.set(to, (s = new Set())); if (on) s.add(id); else s.delete(id); }
    if (!t !== !was || t?.z !== was?.z) this.ring("list"); this.tell(id);
  }

  /* ------------------------------------------------ changing things */
  /** Everything until `end` is one step to undo. */
  begin() { if (!this.deep++) this.step = new Map(); }
  end() {
    if (!this.deep || --this.deep) return; const steps: Step[] = []; for (const [id, from] of this.step!) { const to = this.shown.get(id) ?? null; if (!same(from, to)) steps.push({ id, from, to }); } this.step = null;
    if (steps.length) { this.past.push(steps); if (this.past.length > 200) this.past.shift(); this.future = []; } this.ring("any");
  }
  act<R>(fn: () => R): R { this.begin(); try { return this.many(fn); } finally { this.end(); } }
  /** Puts back what this step changed (Escape while dragging), and leaves no step behind. */
  cancel() {
    const s = this.step; if (!s) return; this.many(() => { for (const [id, from] of s) { this.pins.delete(id); if (!from) this.remove(id); else { const now = this.shown.get(id); if (!now) this.bring(from); else if (!same(now, from)) { const d: Data = {}; for (const k of new Set([...Object.keys(now.data), ...Object.keys(from.data)])) if (!same(now.data[k], from.data[k])) d[k] = from.data[k] ?? null; this.set(id, { x: from.x, y: from.y, w: from.w, h: from.h, z: from.z, ...(Object.keys(d).length ? { data: d } : {}) }); } } } });
    this.step = null; this.deep = 0; this.ring("any");
  }
  private mark(id: string) { if (this.step && !this.step.has(id)) this.step.set(id, this.shown.get(id) ?? null); }
  add(t: Patch & { kind: Kind; x: number; y: number; w: number; h: number; id?: string }): string {
    const id = t.id ?? makeId(); this.mark(id); this.mine.set(id, { kind: t.kind, x: t.x, y: t.y, w: t.w, h: t.h, z: t.z ?? this.top() + 1, data: t.data ?? {} }); this.show(id); this.later(); return id;
  }
  /** Shows a thing that can't be saved yet, with its file from this device. */
  early(id: string, l: Local) { this.notYet.add(id); this.setLocal(id, l); }
  setLocal(id: string, l: Local) { this.local.set(id, l); this.tell(id); }
  isEarly(id: string) { return this.notYet.has(id); }
  /** Pictures on their way up: only this page has them. */
  get landing() { return this.notYet.size > 0; }
  /** What it was waiting for is here (the file is up). It is part of how the thing was made, not a change of its own to undo. */
  land(id: string, data: Data) {
    this.notYet.delete(id); const fix = (t: Thing | null) => (t ? { ...t, data: { ...t.data, ...data } } : t); for (const list of [this.past, this.future]) for (const steps of list) for (const s of steps) if (s.id === id) { s.from = fix(s.from); s.to = fix(s.to); }
    const step = this.step; if (step?.get(id)) step.set(id, fix(step.get(id)!)); this.step = null; this.set(id, { data }); this.step = step; this.later(0);
  }
  set(id: string, p: Patch) {
    if (!this.shown.has(id)) return; this.mark(id); const m = this.mine.get(id);
    if (p.data && "text" in p.data && !this.agreed.has(id)) this.agreed.set(id, wordsOf(this.base.get(id)));
    this.mine.set(id, { ...m, ...p, ...(p.data || m?.data ? { data: { ...m?.data, ...p.data } } : {}) });
    const pin = this.pins.get(id); if (pin) for (const f of FIELDS) if (p[f] !== undefined) { pin.at[f] = p[f]; pin.set.add(f); }
    this.glides.delete(id); this.show(id); this.later();
  }
  /** Takes things off, and the arrows tied to them. */
  drop(ids: Iterable<string>) { const all = new Set(ids); for (const id of [...all]) if (this.shown.get(id)?.kind !== "arrow") for (const a of this.ties.get(id) ?? []) all.add(a); this.many(() => { for (const id of all) this.remove(id); }); }
  private remove(id: string) { if (!this.shown.has(id)) return; this.mark(id); this.mine.delete(id); this.agreed.delete(id); this.pins.delete(id); if (this.base.has(id) || this.sent?.has(id)) this.going.add(id); this.show(id); this.later(); }
  private bring(t: Thing) { this.going.delete(t.id); if (typeof t.data.text === "string") this.agreed.set(t.id, wordsOf(this.base.get(t.id))); this.mine.set(t.id, { kind: t.kind, x: t.x, y: t.y, w: t.w, h: t.h, z: t.z, data: t.data }); this.show(t.id); this.later(); }

  /** While I hold something, nobody else's change moves it. When I let go, only what I changed myself is kept. */
  hold(ids: Iterable<string>) { for (const id of ids) { const t = this.shown.get(id); if (t && !this.pins.has(id)) this.pins.set(id, { at: { x: t.x, y: t.y, w: t.w, h: t.h }, set: new Set() }); } }
  letGo() { this.calmTill = 0; this.many(() => { for (const [id, pin] of [...this.pins]) { if (this.typing.has(id)) continue; this.pins.delete(id); this.settleHeld(id, pin); } }); if (this.due) this.later(); }
  private settleHeld(id: string, pin: { at: Partial<Record<Field, number>>; set: Set<Field> }) { const now = this.build(id); if (now) { const p: Patch = {}; for (const f of pin.set) if (now[f] !== pin.at[f]) p[f] = pin.at[f]; if (Object.keys(p).length) { this.mine.set(id, { ...this.mine.get(id), ...p }); this.later(); } } this.show(id); }
  /** Starts and stops writing in a thing. Someone else's words in it are added to mine, never put over them. */
  write(id: string, on: boolean) {
    if (on) { if (this.typing.has(id)) return; this.typing.add(id); this.hold([id]); if (!this.agreed.has(id)) this.agreed.set(id, wordsOf(this.base.get(id) ?? this.shown.get(id))); return; }
    if (!this.typing.delete(id)) return; const pin = this.pins.get(id); this.pins.delete(id); if (pin) this.settleHeld(id, pin); this.tidy(id); if (this.due) this.later(0);
  }

  /* ------------------------------------------------ undo: only my own changes */
  get canUndo() { return this.past.length > 0; } get canRedo() { return this.future.length > 0; }
  undo() { return this.turn(this.past, this.future, true); }
  redo() { return this.turn(this.future, this.past, false); }
  /** Gives the things it touched, and who had changed one since (that one stays as they left it). */
  private turn(take: Step[][], give: Step[][], back: boolean): { ids: string[]; kept: string | null } | null {
    if (this.deep) return null; const steps = take.pop(); if (!steps) return null; const ids: string[] = []; let kept: string | null = null;
    const theirs = (id: string) => { kept = this.others.get(id) ?? this.base.get(id)?.by ?? this.me; };
    this.many(() => {
      for (const s of back ? [...steps].reverse() : steps) {
        const want = back ? s.from : s.to, was = back ? s.to : s.from, now = this.shown.get(s.id) ?? null;
        if (!want) { if (!now) continue; const tied = this.tiedTo(s.id).find((a) => !steps.some((q) => q.id === a)); if (was && (tied || now.x !== was.x || now.y !== was.y || !same(own(now.data), own(was.data)))) theirs(tied ?? s.id); else this.drop([s.id]); continue; }
        if (!now) { if (was) theirs(s.id); else { this.bring(want); ids.push(s.id); } continue; }
        if (!was) continue;
        const p: Patch = {}; for (const pair of [["x", "y"], ["w", "h"], ["z"]] as const) if (pair.some((f) => want[f] !== was[f])) { if (pair.every((f) => f === "h" || Math.abs(now[f] - was[f]) < 0.01)) for (const f of pair) p[f] = want[f]; else theirs(s.id); }
        const d: Data = {}; for (const k of new Set([...Object.keys(want.data), ...Object.keys(was.data)])) if (k !== "found" && !same(want.data[k], was.data[k])) { if (same(now.data[k], was.data[k])) d[k] = want.data[k] ?? null; else theirs(s.id); }
        if (Object.keys(d).length) p.data = d; if (Object.keys(p).length) { this.set(s.id, p); ids.push(s.id); }
      }
    });
    give.push(steps); this.ring("any"); return { ids, kept };
  }

  /* ------------------------------------------------ news from the hub */
  /** `whole`: this is everything there is. Else only what changed. */
  hear(n: News, whole: boolean) {
    this.at = Math.max(this.at, n.at); if (n.board && !same(n.board, this.board)) { this.board = n.board; this.ring("board"); }
    this.many(() => {
      let news = 0; const first = !this.loaded; for (const row of n.items) if (this.hearOne(row, first)) news++;
      for (const id of n.gone) this.went(id, n.at); if (whole) { const on = new Set(n.items.map((i) => i.id)); for (const [id, b] of this.base) if (!b.goneAt && !on.has(id) && b.changedAt <= n.at) this.went(id, n.at); }
      for (const [k, v] of Object.entries(n.links)) if (v && this.links[k] !== v) { this.links[k] = v; for (const t of this.shown.values()) if (shows(t, k)) this.tell(t.id); }
      if (first) { this.loaded = true; if (this.waits) this.rejoin(this.waits); this.waits = null; this.ring("list"); if (this.dirty) this.later(0); } if (news > 14) this.tags.clear(); this.ring("any");
    });
    if (this.off) this.nudge();
  }
  private went(id: string, at: number) { const b = this.base.get(id); if (!b || b.changedAt > at) return; this.going.delete(id); if (b.goneAt) return; this.base.set(id, { ...b, goneAt: at }); this.show(id); }
  private hearOne(row: Thing, quiet: boolean): boolean {
    const b = this.base.get(row.id); if (b && (row.changedAt < b.changedAt || (row.changedAt === b.changedAt && same(b, row)))) return false;
    if (this.going.has(row.id) && (!b || row.changedAt <= b.changedAt)) return false;
    const old = this.shown.get(row.id); this.base.set(row.id, row); if (typeof this.sent?.get(row.id)?.data?.text !== "string") this.blend(row.id);
    this.show(row.id); const now = this.shown.get(row.id); if (quiet || !now) return false;
    if (old && (old.x !== now.x || old.y !== now.y)) this.glide(row.id, old.x - now.x, old.y - now.y);
    if (row.by === this.me) return false; this.others.set(row.id, row.by); this.tags.set(row.id, row.by); setTimeout(() => { if (this.tags.delete(row.id)) this.ring("any"); }, 2400); return true;
  }
  /** Someone else's words came in for words I am changing too: both stay. */
  private blend(id: string) {
    const s = this.agreed.get(id), t = wordsOf(this.base.get(id)); if (s === undefined || t === s) return;
    const mine = this.mine.get(id)?.data?.text; this.agreed.set(id, t); this.rewrite(id, mergeWords(s, t, typeof mine === "string" ? mine : s), t);
  }
  /** My words are now `text`; the hub has `hub`. */
  private rewrite(id: string, text: string, hub: string) {
    const m = this.mine.get(id); if (text !== hub) { this.mine.set(id, { ...m, data: { ...m?.data, text } }); return; } if (!m?.data || !("text" in m.data)) return;
    const { text: _t, ...data } = m.data, { data: _d, ...rest } = m, next: Patch = Object.keys(data).length ? { ...rest, data } : rest; if (Object.keys(next).length) this.mine.set(id, next); else this.mine.delete(id);
  }
  private tidy(id: string) { if (!this.typing.has(id) && this.mine.get(id)?.data?.text === undefined) this.agreed.delete(id); }
  /** Someone else moved it: it slides there instead of jumping. */
  private glide(id: string, dx: number, dy: number) {
    if (typeof requestAnimationFrame !== "function" || Math.hypot(dx, dy) > 4000 || matchMedia("(prefers-reduced-motion: reduce)").matches) return; const was = this.glides.get(id); this.glides.set(id, { dx: dx + (was?.dx ?? 0), dy: dy + (was?.dy ?? 0), t0: performance.now() }); this.tell(id);
    if (!this.gliding) { let last = performance.now(); const go = (t: number) => { const f = Math.exp(-(t - last) / 55); last = t; this.many(() => { for (const [k, g] of this.glides) { if (Math.hypot(g.dx, g.dy) < 0.5 || t - g.t0 > 600) this.glides.delete(k); else this.glides.set(k, { ...g, dx: g.dx * f, dy: g.dy * f }); this.tell(k); } }); this.gliding = this.glides.size ? requestAnimationFrame(go) : 0; }; this.gliding = requestAnimationFrame(go); }
  }

  /* ------------------------------------------------ sending */
  /** The whiteboard's id. A video's whiteboard is only made when there is something to put on it. */
  async ensure(): Promise<string> { if (this.id) return this.id; this.opening ??= this.wire.open().finally(() => { this.opening = null; }); const id = await this.opening; this.id = id; this.ring("any"); return id; }
  private later(ms?: number) {
    if (this.timer && ms === undefined) return; clearTimeout(this.timer); const now = Date.now(), wait = Math.max(ms ?? (this.typing.size ? Math.max(PAUSE, this.sentAt + WRITING - now) : PAUSE), this.calmTill - now);
    this.timer = setTimeout(() => { this.timer = 0; if (this.calmTill > Date.now()) this.later(0); else void this.push(); }, wait);
  }
  /** More of the same is likely to follow (nudging with the arrow keys): save when it has been quiet for a moment. */
  calm(ms = 600) { this.calmTill = Date.now() + ms; }
  /** The connection may be back, or the page is closing: send now, also the pictures that did not arrive. */
  nudge() { for (const l of [...this.local.values()]) if (l.bad) l.again?.(); if (!this.dirty) { if (this.off) { this.off = false; this.ring("any"); } return; } this.tries = 0; clearTimeout(this.timer); this.timer = 0; void this.push(); }
  private async push() {
    if (this.busy || !this.due || this.lost || (this.waits && !this.loaded)) return; this.busy = true; this.sentAt = Date.now(); let wait: number | undefined;
    try {
      const id = await this.ensure();
      const batch = [...this.mine].filter(([k]) => this.goes(k)).slice(0, this.most); if (batch.length) {
        this.sent = new Map(batch);
        const rows = await this.wire.put(id, batch.map(([k, p]) => ({ id: k, ...p, ...(typeof p.data?.text === "string" && this.base.has(k) ? { was: this.agreed.get(k) ?? "" } : {}) })));
        this.sent = null; const by = new Map(rows.map((r) => [r.id, r])); this.many(() => { for (const [k, p] of batch) { const r = by.get(k); if (r) this.confirmed(k, p, r); } }); this.most = Math.min(BATCH, this.most * 2);
      }
      if (this.going.size) { const ids = [...this.going].slice(0, 500), at = await this.wire.take(id, ids); for (const k of ids) { const b = this.base.get(k); if (b) this.base.set(k, { ...b, goneAt: at, changedAt: at }); this.going.delete(k); if (this.mine.has(k)) this.show(k); } }
      this.tries = 0; this.off = false;
    } catch (e) { wait = this.failed(e); } finally { this.sent = null; this.busy = false; this.sentAt = Date.now(); this.stash(this.off); this.ring("any"); if (this.due && !this.lost) this.later(wait); }
  }
  private confirmed(id: string, sent: Patch, row: Thing) {
    const m = this.mine.get(id), b = this.base.get(id), late = b && b.changedAt > row.changedAt; if (!late) this.base.set(id, row);
    if (m === sent) this.mine.delete(id); else if (m) { const left: Patch = {}; for (const f of FIELDS) if (m[f] !== undefined && m[f] !== sent[f]) left[f] = m[f]; const data = Object.fromEntries(Object.entries(m.data ?? {}).filter(([k, v]) => !(sent.data && k in sent.data && sent.data[k] === v))); if (Object.keys(data).length) left.data = data; if (Object.keys(left).length) this.mine.set(id, left); else this.mine.delete(id); }
    if (typeof sent.data?.text === "string" && !this.going.has(id)) { const hub = wordsOf(row), mine = (this.mine.get(id)?.data?.text as string | undefined) ?? sent.data.text; this.agreed.set(id, hub); this.rewrite(id, mergeWords(sent.data.text, hub, mine), hub); if (late) this.blend(id); }
    this.tidy(id); this.show(id);
  }
  private failed(e: unknown): number {
    const { code, message } = e as { code?: string; message?: string };
    if (!code || code === "net" || code === "slow" || code === "login") { this.off = true; return Math.min(20_000, 1200 * 2 ** this.tries++); }
    if (code === "gone") { this.lost = true; return 0; }
    // One thing in the batch is refused, so all of it was. Half as many each time finds which one.
    if (code !== "no" && (this.sent?.size ?? 0) > 1) { this.most = Math.ceil(this.sent!.size / 2); return 0; }
    // The hub won't have it: it goes back to how the hub has it, with the reason.
    const ids = code === "no" ? [...this.mine.keys(), ...this.going] : this.sent ? [...this.sent.keys()] : [...this.going]; this.many(() => { for (const id of ids) { this.mine.delete(id); this.going.delete(id); this.agreed.delete(id); this.pins.delete(id); this.show(id); } });
    if (this.told.text !== message || Date.now() - this.told.at > 5000) { this.told = { text: message ?? "", at: Date.now() }; this.wire.says(message || "That could not be saved."); } return 0;
  }
  /** Keeps unsent changes on the device, so closing the page without a connection loses nothing. */
  stash(on = true) { if (!on || !this.dirty) { if (this.kept) { this.kept = false; this.wire.keep.set(null); } return; } this.kept = true; this.wire.keep.set(JSON.stringify({ me: this.me, mine: [...this.mine].filter(([k]) => !this.notYet.has(k)), going: [...this.going], agreed: [...this.agreed], base: [...this.mine.keys()].map((k) => [k, this.base.get(k)?.changedAt ?? 0]) })); }
  private kept = false;
  /** Changes from an earlier visit, with when the hub's side of each was last changed then. They go out once we know how things are now. */
  private waits: Map<string, number> | null = null;
  private unstash() {
    const s = this.wire.keep.get(); if (!s) return; this.kept = true;
    try { const k = JSON.parse(s) as { me: string; mine: [string, Patch][]; going: string[]; agreed: [string, string][]; base: [string, number][] }; if (k.me !== this.me) { this.kept = false; return; } this.mine = new Map(k.mine); this.going = new Set(k.going); this.agreed = new Map(k.agreed); this.waits = new Map(k.base); for (const id of this.mine.keys()) this.show(id); } catch { this.wire.keep.set(null); }
  }
  /** What someone changed after I left stays as they put it; only my words are added. */
  private rejoin(was: Map<string, number>) {
    for (const [id, at] of was) {
      const b = this.base.get(id), m = this.mine.get(id); if (!b || !m || b.changedAt <= at) continue; const text = m.data?.text;
      if (typeof text === "string" && text !== wordsOf(b) && !b.goneAt) this.mine.set(id, { data: { text } }); else { this.mine.delete(id); this.agreed.delete(id); } this.show(id);
    }
  }
}

/**
 * What your hands do at a whiteboard: pick, move, size, draw, write, zoom, keys, copy and paste. It listens to the page itself
 * and changes the store; Board.tsx and its parts only draw what is here.
 */
import { flushSync } from "react-dom";
import { around, holds, near, noteHeight, noteWidth, numbered, type BoardData, type NoteColour, type Rect } from "../../../../shared/board";
import { embedOf, isShortLink, siteOf } from "../../../../shared/link";
import { along, boxed, boxOf, curve, dist, freeSpot, grow, isIn, middle, snap, thin, type End, type Guide, type Pt } from "./geo";
import { makeId, wordsOf, type Data, type Kind, type Patch, type Store, type Thing } from "./store";
import { LEAST as FAR, View } from "./view";

export type Tool = "pick" | "hand" | "arrow" | "pen" | "box";
export type Corner = "nw" | "ne" | "sw" | "se"; export type Side = "l" | "r" | "t" | "b";
export type Draft = { is: "arrow"; a: End; b: End; over: string | null; hide?: string } | { is: "pen"; points: number[] } | { is: "box"; r: Rect };
/** What the page around it does for it. */
export interface Host { files: (files: File[], at: Pt | null, exact: boolean) => void; link: (url: string) => { kind: "link" | "video"; w: number; data: Data }; says: (text: string, undo?: boolean) => void; name: (person: string) => string; colour: { get: () => NoteColour; set: (c: NoteColour) => void }; /** Opens a page of this profile. */ open: (path: string) => void; /** Escape, with nothing left to stop here. */ escape: () => void; /** A picture's link no longer works: ask for new ones. */ stale: () => void }

const KINDS: readonly Kind[] = ["note", "text", "box", "image", "link", "video", "arrow", "pen"];
export const isLine = (t: Thing | undefined) => t?.kind === "arrow" || t?.kind === "pen";
/** Where a thing's own words are kept. */
export const FIELD: Partial<Record<Kind, "text" | "title">> = { note: "text", text: "text", box: "text", arrow: "text", image: "text", video: "text", link: "title" };
export const SIZE = { note: { w: 220, h: 88 }, box: { w: 340, h: 260 }, link: 280, tall: 200, wide: 320 } as const;
const LEAST: Partial<Record<Kind, [number, number]>> = { note: [120, 56], box: [120, 90], image: [48, 48], video: [150, 90], link: [200, 60], text: [60, 24] };
const TWICE = 420, half = (n: number) => Math.round(n * 2) / 2, MARK = /data-hub-board="([A-Za-z0-9+/=]+)"/;

type Doing =
  | { is: "press"; id: string | null; start: Pt; add: boolean; was: boolean; pan: boolean; /** A button on the thing: "show" or "open". */ act?: string; /** Not on a box's name but somewhere inside it. */ inside?: boolean }
  | { is: "pan"; last: Pt }
  | { is: "pinch"; from: { x: number; y: number; k: number; a: Pt }; gap: number }
  | { is: "move"; from: Map<string, Pt>; r: Rect | null; walls: Rect[]; start: Pt }
  | { is: "size"; id: string; corner: Corner; r: Rect; t: Thing }
  | { is: "frame"; start: Pt; had: ReadonlySet<string> }
  | { is: "arrow"; from: { id: string | null; pt: Pt }; side: Side | null; start: Pt; /** Dragged, not just clicked. */ pulled?: boolean; end?: { id: string; which: "from" | "to" } }
  | { is: "pen" } | { is: "box"; start: Pt };

const pack = (v: unknown) => { let s = ""; for (const b of new TextEncoder().encode(JSON.stringify(v))) s += String.fromCharCode(b); return btoa(s); };
const unpack = (s: string): unknown => { try { return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)))); } catch { return null; } };
const plain = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
interface Copied { space: string; things: { id: string; kind: Kind; x: number; y: number; w: number; h: number; data: Data }[] }
/** Anyone can put anything on a clipboard: only what looks like a thing is taken. */
const sane = (t: Partial<Copied["things"][number]> | null) => !!t && typeof t.id === "string" && !!t.kind && KINDS.includes(t.kind) && [t.x, t.y, t.w, t.h].every(Number.isFinite) && !!t.data && typeof t.data === "object";
/** What was copied last on this page, for phones that don't let a page read the clipboard. */
let memory: Copied | null = null;

export class Desk {
  readonly store: Store; readonly view = new View(); readonly space: string; host: Host; edit = false;
  picked: ReadonlySet<string> = new Set(); tool: Tool = "pick"; writing: string | null = null; /** Tapping adds to what is picked. */ several = false;
  frame: Rect | null = null; guides: Guide[] = []; draft: Draft | null = null; busy: "move" | "size" | "pan" | null = null; /** The arrow tool has its start. */ armed: { id: string | null; pt: Pt } | null = null;
  /** Where the right mouse button asked for a menu, and which time that was: twice at the same place is two times. */
  menu: (Pt & { n: number }) | null = null; /** How much of the bottom a phone's keyboard bar takes. */ cover = 0; private rightDown = false; dropping = false; /** The last thing used was a finger. */ touch = false; space_ = false; /** The video or picture that is open over the whiteboard. */ showing: string | null = null;
  pen: { colour: NoteColour | null; size: number } = { colour: null, size: 4 };
  stage: HTMLElement | null = null; private doing: Doing | null = null; private fingers = new Map<number, Pt>(); private lifted: (() => void) | null = null; private at: Pt | null = null; private tap = { t: 0, id: null as string | null, p: { x: 0, y: 0 } }; private opened = { t: -1e9, p: { x: 0, y: 0 } }; private hold: ReturnType<typeof setTimeout> | 0 = 0; private edge = 0; private keys = { shift: false, mod: false }; private fresh = false; private before: { x: number; y: number; k: number; w: number; h: number; hand: number } | null = null; private bottom: { id: string; y: number } | null = null; private seen = { left: 0, top: 0 };
  constructor(store: Store, space: string, host: Host) { this.store = store; this.space = space; this.host = host; }

  private ears = new Set<() => void>(); private n = 0;
  readonly on = (f: () => void) => { this.ears.add(f); return () => { this.ears.delete(f); }; };
  readonly stamp = () => this.n;
  tell() {
    this.n++; const { picked, writing } = this, d = this.draft?.is === "arrow" ? this.draft : null, now = { picked, writing, over: d?.over ?? null, hide: d?.hide ?? null }, was = this.told; this.told = now; const ids = new Set<string | null>();
    if (picked !== was.picked) { for (const i of picked) if (!was.picked.has(i)) ids.add(i); for (const i of was.picked) if (!picked.has(i)) ids.add(i); } for (const k of ["writing", "over", "hide"] as const) if (now[k] !== was[k]) ids.add(now[k]).add(was[k]);
    for (const i of ids) if (i) this.own.get(i)?.forEach((f) => f()); this.ears.forEach((f) => f());
  }
  /** One thing listens only to what happens to itself, so 500 of them stay quiet while you pull a frame over ten. */
  private own = new Map<string, Set<() => void>>(); private told = { picked: this.picked, writing: null as string | null, over: null as string | null, hide: null as string | null };
  readonly of = (id: string) => (f: () => void) => { let s = this.own.get(id); if (!s) this.own.set(id, (s = new Set())); s.add(f); return () => { s.delete(f); if (!s.size && this.own.get(id) === s) this.own.delete(id); }; };
  /** Picked 1, written in 2, an arrow is pulled to it 4, hidden while its end is pulled 8. */
  state(id: string) { const d = this.draft?.is === "arrow" ? this.draft : null; return (this.picked.has(id) ? 1 : 0) | (this.writing === id ? 2 : 0) | (d?.over === id ? 4 : 0) | (d?.hide === id ? 8 : 0); }

  /* ------------------------------------------------ listening to the page */
  attach(stage: HTMLElement): () => void {
    this.stage = stage; const un: (() => void)[] = [], on = (el: EventTarget, name: string, f: (e: never) => void, o?: AddEventListenerOptions) => { el.addEventListener(name, f as EventListener, o); un.push(() => el.removeEventListener(name, f as EventListener, o)); }, act = { passive: false };
    on(stage, "pointerdown", this.down); on(stage, "pointermove", this.move); on(stage, "pointerup", this.up); on(stage, "pointercancel", this.stopped); on(stage, "pointerleave", (e: PointerEvent) => { if (!this.fingers.size && e.pointerType !== "touch") this.at = null; });
    // The ring round the whiteboard is only for someone who comes in with the Tab key.
    let tab = false; on(document, "keydown", (e: KeyboardEvent) => { tab = e.key === "Tab"; if (!tab) delete stage.dataset.ring; }, { capture: true }); on(document, "pointerdown", () => { tab = false; delete stage.dataset.ring; }, { capture: true }); on(stage, "focus", () => { if (tab) stage.dataset.ring = ""; }); on(stage, "blur", () => { delete stage.dataset.ring; });
    on(stage, "wheel", this.wheel, act); on(stage, "touchmove", (e: TouchEvent) => { if (e.touches.length > 1 || !(e.target as Element).closest("textarea")) e.preventDefault(); }, act); on(stage, "contextmenu", this.context);
    // A phone sends mouse events after a tap; they would take the keyboard away again. And only here does an iPhone let us open it.
    on(stage, "touchend", (e: TouchEvent) => { if ((e.target as Element).closest("[data-live]")) return; if (e.cancelable) e.preventDefault(); const f = this.lifted; this.lifted = null; f?.(); }, act);
    let from = 1; on(stage, "gesturestart", (e: Event) => { e.preventDefault(); from = this.view.k; }, act); on(stage, "gesturechange", (e: Event & { scale: number; clientX: number; clientY: number }) => { e.preventDefault(); if (this.fingers.size < 2) this.view.zoomAt(this.pt(e), from * e.scale); }, act); on(stage, "gestureend", (e: Event) => e.preventDefault(), act);
    on(stage, "dragover", (e: DragEvent) => { if (!this.edit) return; e.preventDefault(); if (e.dataTransfer) e.dataTransfer.dropEffect = "copy"; if (!this.dropping) { this.dropping = true; this.tell(); } }); on(stage, "dragleave", (e: DragEvent) => { if (!stage.contains(e.relatedTarget as Node | null)) { this.dropping = false; this.tell(); } }); on(stage, "drop", this.dropped);
    on(window, "keydown", this.keydown); on(window, "keyup", (e: KeyboardEvent) => { this.keys = { shift: e.shiftKey, mod: e.ctrlKey || e.metaKey }; if (e.key === " " && this.space_) { this.space_ = false; this.tell(); } }); on(window, "blur", () => { if (this.space_) { this.space_ = false; this.tell(); } });
    on(document, "copy", (e: ClipboardEvent) => this.copyEvent(e, false)); on(document, "cut", (e: ClipboardEvent) => this.copyEvent(e, true)); on(document, "paste", this.pasteEvent);
    const size = new ResizeObserver(() => { const r = stage.getBoundingClientRect(); this.view.size(r.width, r.height, !!this.writing); }); size.observe(stage); const r = stage.getBoundingClientRect(); this.view.size(r.width, r.height);
    return () => { un.forEach((f) => f()); size.disconnect(); this.done(); this.stopEdge(); clearTimeout(this.hold); this.fingers.clear(); this.doing = null; this.stage = null; };
  }
  private pt(e: { clientX: number; clientY: number }): Pt { const r = this.stage?.getBoundingClientRect() ?? this.seen; this.seen = r; return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  /** Is someone typing, or is a window or a menu open? Then keys are not for the whiteboard. */
  private elsewhere(t: EventTarget | null) { const el = t instanceof Element ? t : null; return !!el?.closest("input, textarea, select, [contenteditable], dialog, [popover]") || !!document.querySelector("dialog[open], [popover][role=menu]"); }

  /* ------------------------------------------------ fingers and the mouse */
  private down = (e: PointerEvent) => {
    const el = e.target as Element; this.touch = e.pointerType === "touch"; if (el.closest("[data-live]")) return; const p = this.pt(e);
    if (e.pointerType === "mouse" && e.button === 2) { this.at = p; this.rightDown = true; addEventListener("pointerup", () => { this.rightDown = false; }, { once: true }); return; }
    // One tap too many: the words are open already and the note has moved up to make room, so this tap would land beside it.
    if (e.pointerType === "touch" && this.writing && performance.now() - this.opened.t < TWICE && dist(p, this.opened.p) < 26) { e.preventDefault(); return; }
    this.stage!.focus({ preventScroll: true }); this.done(); if (e.button === 1) e.preventDefault(); this.keys = { shift: e.shiftKey, mod: e.ctrlKey || e.metaKey };
    this.fingers.set(e.pointerId, p); try { this.stage!.setPointerCapture(e.pointerId); } catch { /* it has already lifted */ }
    if (this.fingers.size === 2) { this.startPinch(); return; } if (this.fingers.size > 2) return;
    this.at = p; const b = this.view.toBoard(p), near_ = el.closest<HTMLElement | SVGElement>("[data-thing]"), id = near_?.dataset.thing ?? null, act = el.closest<HTMLElement>("[data-press]")?.dataset.press; this.menu = null;
    if (!this.edit || e.button === 1 || this.space_ || this.tool === "hand") { this.doing = { is: "press", id, start: p, add: false, was: false, pan: true, act }; return; }
    if (this.tool === "pen") { this.doing = { is: "pen" }; this.draft = { is: "pen", points: [b.x, b.y] }; this.tell(); return; }
    if (this.tool === "box") { this.doing = { is: "box", start: b }; return; }
    if (this.tool === "arrow") { const from = this.under(b); this.doing = { is: "arrow", from: { id: from, pt: b }, side: null, start: p }; return; }
    const size = el.closest<HTMLElement>("[data-size]"), plus = el.closest<HTMLElement>("[data-plus]"), end = el.closest<HTMLElement>("[data-end]"), one = this.picked.size === 1 ? [...this.picked][0]! : null, t = one ? this.store.shown.get(one) : undefined;
    if (size && t) { this.store.begin(); this.store.hold([t.id]); this.doing = { is: "size", id: t.id, corner: size.dataset.size as Corner, r: this.store.rect(t.id)!, t }; this.busy = "size"; this.tell(); return; }
    if (plus && t) { this.doing = { is: "arrow", from: { id: t.id, pt: middle(this.store.rect(t.id)!) }, side: plus.dataset.plus as Side, start: p }; return; }
    if (end && t?.kind === "arrow") { const which = end.dataset.end as "from" | "to", { a, b: z } = this.store.ends(t), other = which === "from" ? z : a, d = t.data as unknown as BoardData["arrow"]; this.doing = { is: "arrow", from: { id: (which === "from" ? d.toId : d.fromId) ?? null, pt: middle(other.r) }, side: null, start: p, end: { id: t.id, which } }; return; }
    const add = e.shiftKey || e.ctrlKey || e.metaKey || (this.several && this.touch), was = !!id && this.picked.has(id), inside = !!id && this.store.shown.get(id)?.kind === "box" && !el.closest("[data-grip]");
    // A finger inside a box that is not picked moves the whiteboard, or a big box would leave no room to move about.
    if (id && !(inside && ((this.touch && !was) || e.shiftKey))) { if (!this.touch && !was && !add) this.pick([id]); this.doing = { is: "press", id, start: p, add, was, pan: false, act, inside }; if (this.touch) this.hold = setTimeout(() => this.held(id), 480); return; }
    this.doing = { is: "press", id: null, start: p, add, was, pan: this.touch };
  };
  /** A long press on a thing starts picking several. */
  private held(id: string) { if (this.doing?.is !== "press" || this.doing.id !== id) return; this.several = true; this.doing = null; this.pick(new Set([...this.picked, id])); navigator.vibrate?.(8); }
  private move = (e: PointerEvent) => {
    const p = this.pt(e); if (!this.fingers.has(e.pointerId)) { if (e.pointerType !== "touch") { this.at = p; if (this.armed) this.aim(p); } return; }
    this.fingers.set(e.pointerId, p); this.keys = { shift: e.shiftKey, mod: e.ctrlKey || e.metaKey }; const d = this.doing; if (!d) return; if (d.is === "pinch") { this.pinch(d); return; }
    const last = this.at ?? p; this.at = p; if (d.is === "arrow" && this.armed) { this.aim(p); return; }
    if (d.is === "press" || (d.is === "arrow" && !d.pulled)) {
      if (dist(p, d.start) < (e.pointerType === "mouse" ? 3 : 8)) return; clearTimeout(this.hold);
      if (d.is === "arrow") d.pulled = true;
      if (d.is === "press") { if (d.pan) { this.doing = { is: "pan", last }; this.busy = "pan"; this.tell(); } else if (d.id) { if (!this.startMove(d.id, d.start, e.altKey)) { this.doing = null; return; } } else { this.doing = { is: "frame", start: this.view.toBoard(d.start), had: d.add ? this.picked : new Set() }; if (!d.add) this.pick([]); } }
    }
    if (this.doing?.is === "pen" && this.draft?.is === "pen") { const pts = this.draft.points; for (const c of e.getCoalescedEvents?.() ?? [e]) { const b = this.view.toBoard(this.pt(c)); if (dist(b, { x: pts.at(-2)!, y: pts.at(-1)! }) * this.view.k > 1.5) pts.push(b.x, b.y); } this.tell(); return; }
    this.carry(p, last); if (this.doing && this.doing.is !== "pan") this.nearEdge(p);
  };
  /** Goes on with what is under way, for a pointer at p. */
  private carry(p: Pt, last: Pt = p) {
    const d = this.doing, b = this.view.toBoard(p); if (!d) return;
    if (d.is === "pan") this.view.by(p.x - last.x, p.y - last.y);
    else if (d.is === "move") this.moving(d, b);
    else if (d.is === "size") this.sizing(d, b);
    else if (d.is === "frame") { this.frame = boxOf(d.start, b); this.pick(new Set([...d.had, ...this.inFrame(this.frame)])); }
    else if (d.is === "box") { this.draft = { is: "box", r: boxOf(d.start, b) }; this.tell(); }
    else if (d.is === "arrow") { const over = this.under(b, d.from.id), a = this.endAt(d.from.id, d.from.pt), z = this.endAt(over, b); this.draft = { is: "arrow", ...(d.end?.which === "from" ? { a: z, b: a } : { a, b: z }), over, hide: d.end?.id }; this.tell(); }
  }
  private up = (e: PointerEvent) => {
    const p = this.pt(e), d = this.doing; if (!this.fingers.delete(e.pointerId)) return; clearTimeout(this.hold); this.stopEdge();
    if (d?.is === "pinch") { const left = [...this.fingers.values()][0]; this.doing = left ? { is: "pan", last: left } : null; this.at = left ?? null; if (!left) { this.busy = null; this.tell(); } return; }
    this.doing = null; if (!d) return; const b = this.view.toBoard(p);
    if (d.is === "press") { if (e.pointerType === "touch") this.lifted = () => { this.tapped(d, p); this.tell(); }; else this.tapped(d, p); }
    else if (d.is === "pan") this.busy = null;
    else if (d.is === "move") { this.store.letGo(); this.store.end(); this.busy = null; this.guides = []; }
    else if (d.is === "size") this.sized(d);
    else if (d.is === "frame") { this.frame = null; }
    else if (d.is === "pen") this.drawn();
    else if (d.is === "box") { const r = this.draft?.is === "box" ? this.draft.r : null; this.draft = null; this.tool = "pick"; this.addBox(r && r.w * this.view.k > 24 && r.h * this.view.k > 24 ? r : { x: d.start.x - SIZE.box.w / 2, y: d.start.y - SIZE.box.h / 2, ...SIZE.box }); return; }
    else if (d.is === "arrow") this.arrowUp(d, b);
    this.tell();
  };
  /** The phone took the finger away (a call, a gesture of its own): what was under way is put back. */
  private stopped = (e: PointerEvent) => { if (this.fingers.delete(e.pointerId)) this.stopNow(); };
  private stopNow() { clearTimeout(this.hold); this.stopEdge(); const d = this.doing; this.doing = null; this.draft = null; this.frame = null; this.guides = []; this.busy = null; if (d?.is === "move" || d?.is === "size") { this.bottom = null; this.store.cancel(); } this.tell(); }
  private startPinch() { this.stopNow(); const [a, b] = [...this.fingers.values()] as [Pt, Pt]; this.busy = "pan"; this.view.hand(); this.doing = { is: "pinch", from: { x: this.view.x, y: this.view.y, k: this.view.k, a: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } }, gap: Math.max(20, dist(a, b)) }; }
  private pinch(d: Extract<Doing, { is: "pinch" }>) { const [a, b] = [...this.fingers.values()] as [Pt, Pt]; if (a && b) this.view.pinch(d.from, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, Math.max(20, dist(a, b)) / d.gap); }
  private tapped(d: Extract<Doing, { is: "press" }>, p: Pt) {
    const now = performance.now(), twice = now - this.tap.t < TWICE && this.tap.id === d.id && dist(p, this.tap.p) < 26; this.tap = { t: twice ? 0 : now, id: d.id, p }; const t = d.id ? this.store.shown.get(d.id) : undefined;
    if (t && d.act && !d.add) { this.act(t.id, d.act); return; }
    if (!this.edit) { if (twice && t) this.openUp(t); return; } if (d.pan && !this.touch) return;
    if (!d.id || !t || (d.inside && twice)) { if (twice && !d.add) this.addNote(this.view.toBoard(p), true); else if (!d.add) this.pick([]); return; }
    // With a finger the second tap on a thing with words opens it, however long it takes.
    const again = this.touch && d.was && !d.inside && this.picked.size === 1 && (t.kind === "note" || t.kind === "text" || t.kind === "box");
    if ((twice || again) && !d.add) { this.opened = { t: now, p }; this.openUp(t); return; }
    if (d.add) { const s = new Set(this.picked); if (d.was) s.delete(d.id); else s.add(d.id); this.pick(s); if (!s.size) this.several = false; } else this.pick([d.id]);
  }
  /** Twice on a thing: words are written, a picture shows big, a video plays, a link opens. */
  openUp(t: Thing) { if (t.kind === "image" || t.kind === "video") this.show(t.id); else if (t.kind === "link") this.act(t.id, "open"); else this.write(t.id); }
  /** The button on a card: "show" plays it or shows it big, "open" goes to where it lives. */
  act(id: string, what: string) { const t = this.store.shown.get(id); if (!t) return; if (what === "show") { this.show(id); return; } const d = t.data as Partial<BoardData["video"]>; if (d.videoId) this.host.open(`/video/${d.videoId}`); else if (d.swipeId) this.host.open(`/swipe?open=${d.swipeId}`); else { const u = d.found?.url ?? d.url; if (u && /^https?:/i.test(u)) window.open(u, "_blank", "noopener,noreferrer"); } }
  show(id: string | null) { this.showing = id; this.tell(); }
  private wheel = (e: WheelEvent) => {
    e.preventDefault(); if (this.doing && this.doing.is !== "press") return; const unit = e.deltaMode === 1 ? 24 : e.deltaMode === 2 ? this.view.h : 1; let dx = e.deltaX * unit, dy = e.deltaY * unit;
    if (e.ctrlKey || e.metaKey) { this.view.zoomAt(this.pt(e), this.view.k * Math.exp(-Math.max(-28, Math.min(28, dy)) * 0.0095)); return; }
    if (e.shiftKey && !dx) { dx = dy; dy = 0; } this.view.by(-dx, -dy);
  };
  private context = (e: MouseEvent) => {
    if ((e.target as Element).closest("[data-live]")) return; e.preventDefault(); if (!this.edit || this.touch || this.tool !== "pick") return; this.done();
    const id = (e.target as Element).closest<HTMLElement>("[data-thing]")?.dataset.thing; if (id && !this.picked.has(id)) this.pick([id]); if (!id) this.pick([]); this.at = this.pt(e);
    // Some computers ask for the menu while the button is still down; letting go would close it again.
    const show = () => { this.menu = { x: e.clientX, y: e.clientY, n: (this.menu?.n ?? 0) + 1 }; this.tell(); }; if (this.rightDown) addEventListener("pointerup", () => setTimeout(show, 0), { once: true }); else show();
  };
  /** Near the edge the whiteboard slides along, so a thing can be taken further than you can see. */
  private nearEdge(p: Pt) { const m = 34, v = this.view, go = p.x < m || p.y < m || p.x > v.w - m || p.y > v.h - m; if (!go) { this.stopEdge(); return; } if (this.edge) return; const step = () => { const q = this.at; if (!q || !this.doing) { this.edge = 0; return; } const f = (d: number) => Math.max(-14, Math.min(14, d * 0.35)), dx = q.x < m ? f(m - q.x) : q.x > v.w - m ? f(v.w - m - q.x) : 0, dy = q.y < m ? f(m - q.y) : q.y > v.h - m ? f(v.h - m - q.y) : 0; v.by(dx, dy); this.carry(q); this.edge = requestAnimationFrame(step); }; this.edge = requestAnimationFrame(step); }
  private stopEdge() { cancelAnimationFrame(this.edge); this.edge = 0; }

  /* ------------------------------------------------ picking */
  pick(ids: Iterable<string>) { const s = new Set(ids); if (s.size === this.picked.size && [...s].every((i) => this.picked.has(i))) { this.tell(); return; } this.picked = s; if (!s.size) this.several = false; this.tell(); }
  things(): Thing[] { return [...this.picked].map((i) => this.store.shown.get(i)).filter((t): t is Thing => !!t); }
  /** The one thing picked, or nothing. */
  get one(): Thing | null { return this.picked.size === 1 ? (this.store.shown.get([...this.picked][0]!) ?? null) : null; }
  private inFrame(f: Rect): string[] {
    const out: string[] = []; for (const t of this.store.shown.values()) { const r = this.store.rect(t.id)!; if (t.kind === "box") { if (r.x >= f.x && r.y >= f.y && r.x + r.w <= f.x + f.w && r.y + r.h <= f.y + f.h) out.push(t.id); continue; } if (!near(f, r)) continue;
      if (t.kind === "arrow") { const c = this.store.arrow(t); if ([0, 0.2, 0.4, 0.5, 0.6, 0.8, 1].some((k) => isIn(f, along(c, k)))) out.push(t.id); } else if (t.kind === "pen") { const p = (t.data.points as number[] | undefined) ?? []; for (let i = 0; i < p.length; i += 2) if (isIn(f, { x: t.x + p[i]!, y: t.y + p[i + 1]! })) { out.push(t.id); break; } } else out.push(t.id); }
    return out;
  }
  /** The thing at a place: what lies on top, a box only when there is nothing in front of it. */
  private under(p: Pt, not: string | null = null): string | null {
    let best: Thing | null = null; for (const t of this.store.shown.values()) { if (t.id === not || isLine(t)) continue; const r = this.store.rect(t.id)!; if (!isIn(grow(r, t.kind === "box" ? 0 : 8 / this.view.k), p) || (t.kind === "box" && not && holds(r, this.store.rect(not) ?? r))) continue; if (!best || (best.kind === "box") !== (t.kind === "box") ? !best || best.kind === "box" : t.kind === "box" ? r.w * r.h < this.store.rect(best.id)!.w * this.store.rect(best.id)!.h : t.z > best.z) best = t; }
    return best?.id ?? null;
  }
  /** Is there nothing here but whiteboard, or the inside of a box? */
  clear(r: Rect, not: string) { for (const t of this.store.shown.values()) if (t.id !== not && t.kind !== "box" && !isLine(t) && near(this.store.rect(t.id)!, r)) return false; return true; }
  private endAt(id: string | null, p: Pt): End { const r = id ? this.store.rect(id) : null; return r ? { r, tied: true } : { r: { ...p, w: 0, h: 0 }, tied: false }; }
  /** These, and everything lying in the boxes among them. */
  withInside(ids: Iterable<string>): Set<string> { const all = new Set(ids), boxes = [...all].filter((i) => this.store.shown.get(i)?.kind === "box").map((i) => this.store.rect(i)!); if (boxes.length) for (const t of this.store.shown.values()) if (!all.has(t.id)) { const r = this.store.rect(t.id)!; if (boxes.some((b) => holds(b, r))) all.add(t.id); } return all; }

  /* ------------------------------------------------ moving and sizing */
  private startMove(id: string, start: Pt, copy: boolean): boolean {
    if (!this.picked.has(id)) this.pick([id]); this.store.begin(); if (copy) this.twin(0, true); const all = this.withInside(this.picked), from = new Map<string, Pt>(), rects: Rect[] = [];
    for (const i of all) { const t = this.store.shown.get(i); if (!t || (t.kind === "arrow" && t.data.fromId && t.data.toId)) continue; from.set(i, { x: t.x, y: t.y }); if (!isLine(t)) rects.push(this.store.rect(i)!); }
    if (!from.size) { this.store.end(); return false; } this.store.hold(from.keys());
    const sight = this.view.sight(0.15), walls = [...this.store.shown.values()].filter((t) => !all.has(t.id) && !isLine(t)).map((t) => this.store.rect(t.id)!).filter((r) => near(r, sight));
    this.doing = { is: "move", from, r: around(rects), walls: rects.length ? walls : [], start: this.view.toBoard(start) }; this.busy = "move"; this.tell(); return true;
  }
  private moving(d: Extract<Doing, { is: "move" }>, b: Pt) {
    let dx = b.x - d.start.x, dy = b.y - d.start.y; if (this.keys.shift) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; } this.guides = [];
    if (d.r && !this.keys.mod) { const s = snap({ ...d.r, x: d.r.x + dx, y: d.r.y + dy }, d.walls, 6 / this.view.k); dx += s.dx; dy += s.dy; this.guides = s.guides; }
    this.store.many(() => { for (const [id, p] of d.from) this.store.set(id, { x: half(p.x + dx), y: half(p.y + dy) }); }); this.tell();
  }
  private sizing({ id, corner, r, t }: Extract<Doing, { is: "size" }>, b: Pt) {
    const west = corner[1] === "w", north = corner[0] === "n", [lw, lh] = LEAST[t.kind] ?? [16, 16], w = Math.max(lw, west ? r.x + r.w - b.x : b.x - r.x), h = Math.max(lh, north ? r.y + r.h - b.y : b.y - r.y);
    if (t.kind === "pen") { const f = Math.max(w / r.w, h / r.h, 0.1); this.store.set(id, { w: r.w * f, h: r.h * f, x: west ? r.x + r.w - r.w * f : r.x, y: north ? r.y + r.h - r.h * f : r.y, data: { points: (t.data.points as number[]).map((v) => Math.round(v * f * 10) / 10), size: ((t.data.size as number | undefined) ?? 4) } }); return; }
    if (t.kind === "box") { this.store.set(id, { w: half(w), h: half(h), x: half(west ? r.x + r.w - w : r.x), y: half(north ? r.y + r.h - h : r.y) }); return; }
    const wide = t.kind === "image" || t.kind === "video" ? Math.max(lw, w, (h * r.w) / r.h) : w; this.bottom = north ? { id, y: r.y + r.h } : null;
    this.store.set(id, { w: half(wide), ...(west ? { x: half(r.x + r.w - wide) } : {}), ...(t.kind === "note" ? { data: { tall: Math.round(h) } } : t.kind === "text" ? { data: { wrap: true } } : {}) });
  }
  private sized({ id }: Extract<Doing, { is: "size" }>) { const t = this.store.shown.get(id), r = this.store.rect(id); this.bottom = null; if (t && r) { const tall = t.data.tall; this.store.set(id, { h: Math.round(r.h), ...(typeof tall === "number" && r.h > tall + 1 ? { data: { tall: null } } : {}) }); } this.store.letGo(); this.store.end(); this.busy = null; }
  /** Watches how big each thing is on the page: notes grow with their words. */
  readonly sizer = typeof ResizeObserver === "function" ? new ResizeObserver((all) => this.store.many(() => { for (const e of all) { const el = e.target as HTMLElement, b = e.borderBoxSize[0]; if (el.dataset.thing && b && b.blockSize) this.measured(el.dataset.thing, b.blockSize, el.dataset.free ? b.inlineSize : undefined); } })) : null;
  private measured(id: string, h: number, w?: number) { this.store.measured(id, h, w); if (this.bottom?.id === id) this.store.set(id, { y: half(this.bottom.y - h) }); }

  /* ------------------------------------------------ arrows and the pen */
  private arrowUp(d: Extract<Doing, { is: "arrow" }>, b: Pt) {
    this.draft = null; if (this.armed) { const a = this.armed, to = this.under(b, a.id); this.armed = null; if (to || dist(a.pt, b) * this.view.k > 16) this.join(a.id, a.pt, to, b); return; }
    if (!d.pulled) { if (d.end) return; if (d.side) { this.chain(d.from.id!, d.side); return; } this.armed = d.from; if (this.at) this.aim(this.at); return; }
    const over = this.under(b, d.from.id);
    if (d.end) { const { id, which } = d.end, t = this.store.shown.get(id); if (t) this.store.act(() => this.store.set(id, this.arrowData(which === "from" ? over : ((t.data.fromId as string) ?? null), which === "from" ? b : middle(this.store.ends(t).a.r), which === "to" ? over : ((t.data.toId as string) ?? null), which === "to" ? b : middle(this.store.ends(t).b.r)))); return; }
    if (d.side && !over) { this.store.begin(); const id = this.newNote({ x: b.x, y: b.y - SIZE.note.h / 2 }, this.store.shown.get(d.from.id!)); this.store.add({ kind: "arrow", ...this.arrowData(d.from.id, d.from.pt, id, b) }); this.write(id, true); return; }
    this.join(d.from.id, d.from.pt, over, b);
  }
  /** The arrow follows the mouse after its first tap. */
  private aim(p: Pt) { const a = this.armed; if (!a) return; const b = this.view.toBoard(p), over = this.under(b, a.id); this.draft = { is: "arrow", a: this.endAt(a.id, a.pt), b: this.endAt(over, b), over }; this.tell(); }
  private arrowData(fromId: string | null, a: Pt, toId: string | null, b: Pt) { const c = curve(this.endAt(fromId, a), this.endAt(toId, b)), [p, , , q] = c.p, r = boxOf(p, q); return { x: half(r.x), y: half(r.y), w: Math.max(1, half(r.w)), h: Math.max(1, half(r.h)), data: { from: [half(p.x - r.x), half(p.y - r.y)], to: [half(q.x - r.x), half(q.y - r.y)], fromId, toId } as Data }; }
  private join(fromId: string | null, a: Pt, toId: string | null, b: Pt) { const { data, ...at } = this.arrowData(fromId, a, toId, b); for (const k of ["fromId", "toId"]) if (!data[k]) delete data[k]; const id = this.store.act(() => this.store.add({ kind: "arrow", ...at, data })); this.tool = "pick"; this.pick([id]); }
  /** The + beside a thing: one more note on that side, tied to it, ready to write. */
  private chain(id: string, side: Side) {
    const t = this.store.shown.get(id), r = this.store.rect(id); if (!t || !r) return; const far = 72, { w, h } = SIZE.note, want: Pt = side === "r" ? { x: r.x + r.w + far + w / 2, y: r.y + Math.min(r.h, h) / 2 } : side === "l" ? { x: r.x - far - w / 2, y: r.y + Math.min(r.h, h) / 2 } : side === "b" ? { x: r.x + r.w / 2, y: r.y + r.h + far + h / 2 } : { x: r.x + r.w / 2, y: r.y - far - h / 2 };
    const at = freeSpot(want, w, h, this.walls(), 600) ?? { x: want.x - w / 2, y: want.y - h / 2 }; this.store.begin(); const n = this.newNote(at, t); this.store.add({ kind: "arrow", ...this.arrowData(id, middle(r), n, want) }); this.write(n, true); if (!this.touch) this.view.reveal(this.store.rect(n)!);
  }
  private drawn() { const d = this.draft; this.draft = null; if (d?.is !== "pen") return; const { r, points } = boxed(thin(d.points, 0.7 / this.view.k)); this.store.act(() => this.store.add({ kind: "pen", ...r, data: { points: points.slice(0, 6000), size: this.pen.size, ...(this.pen.colour ? { colour: this.pen.colour } : {}) } })); }

  /* ------------------------------------------------ adding */
  private walls(): Rect[] { const s = this.view.sight(0.6); return [...this.store.shown.values()].filter((t) => t.kind !== "box" && t.kind !== "arrow").map((t) => this.store.rect(t.id)!).filter((r) => near(r, s)); }
  /** A free place in the middle of what you see, or close to where you point. */
  place(w: number, h: number, by?: Pt | null): Pt { const v = this.view, c = by ?? v.toBoard({ x: v.w / 2, y: v.h / 2 }); return freeSpot(c, w, h, this.walls(), Math.max(v.w, v.h) / v.k) ?? { x: Math.round(c.x - w / 2), y: Math.round(c.y - h / 2) }; }
  /** Where new things go, one after another. Dropped ones lie where they were dropped, side by side. Pasted ones find a free place close by. */
  places(at: Pt | null, exact: boolean, many: boolean) {
    let x = 0, y = 0, row = 0; return (w: number, h: number): Pt => { if (!at || !exact) return this.place(w, h, at); if (!many) return { x: at.x - w / 2, y: at.y - h / 2 }; if (x && x + w > 1100) { x = 0; y += row + 16; row = 0; } const p = { x: at.x + x, y: at.y + y }; x += w + 16; row = Math.max(row, h); return p; };
  }
  /** Picks what was just added and brings all of it into sight. */
  arrived(ids: string[]) { this.pick(ids); const r = around(ids.map((i) => this.store.rect(i)).filter((x): x is Rect => !!x)), v = this.view; if (!r) return; if (r.w * v.k > v.w - 48 || r.h * v.k > v.h - 48) v.fit(r, { most: v.k }); else v.reveal(r, 44); }
  /** A lot of words at once, most likely pasted: the note gets wider to fit them. Not when somebody chose its width, and never past the box it lies in. */
  grew(id: string, was: string, now: string) {
    const t = this.store.shown.get(id), r = this.store.rect(id); if (!r || t?.kind !== "note" || now.length - was.length < 200 || t.w !== noteWidth(was)) return;
    const boxes = [...this.store.shown.values()].filter((b) => b.kind === "box").map((b) => this.store.rect(b.id)!).filter((b) => holds(b, { ...r, h: 1 })), w = Math.min(noteWidth(now), this.touch ? 340 : 1e4, ...boxes.map((b) => b.x + b.w - 16 - r.x)); if (w <= t.w) return;
    this.store.set(id, { w: Math.round(w) }); const v = this.view, a = v.toScreen({ ...r, w }), out = Math.min(a.x - 14, a.x + a.w - v.w + 14); if (out > 0) v.set(v.x - out, v.y);
  }
  /** Where the mouse is over the whiteboard, else null. */
  get here(): Pt | null { return this.at && !this.touch && this.at.x >= 0 && this.at.y >= 0 && this.at.x <= this.view.w && this.at.y <= this.view.h ? this.view.toBoard(this.at) : null; }
  /** Where the right mouse button was pressed: by now the mouse is on the menu. */
  get asked(): Pt | null { return this.menu && this.view.toBoard(this.pt({ clientX: this.menu.x, clientY: this.menu.y })); }
  private newNote(at: Pt, like?: Thing | null, text = "", h: number = SIZE.note.h): string { const colour = (like?.kind === "note" ? (like.data.colour as NoteColour | undefined) : undefined) ?? this.host.colour.get(); return this.store.add({ kind: "note", x: half(at.x), y: half(at.y), w: noteWidth(text, like?.kind === "note" ? like.w : SIZE.note.w), h, data: { text, colour } }); }
  addNote(at?: Pt, middleOf = false) { if (!this.edit) return; this.done(); this.setTool("pick"); const { w, h } = SIZE.note, p = at ? (middleOf ? { x: at.x - w / 2, y: at.y - 30 } : at) : this.place(w, h); this.store.begin(); this.write(this.newNote(p), true); if (!this.touch) this.view.reveal(this.store.rect(this.writing!)!); }
  addWords(at?: Pt) { if (!this.edit) return; this.done(); this.setTool("pick"); const p = at ?? this.place(260, 40); this.store.begin(); this.write(this.store.add({ kind: "text", x: half(p.x), y: half(p.y), w: 160, h: 36, data: { text: "", size: "m" } }), true); }
  /** A box where it was drawn, or around what is picked. */
  addBox(r: Rect) { this.store.begin(); this.write(this.store.add({ kind: "box", x: half(r.x), y: half(r.y), w: half(r.w), h: half(r.h), data: { text: "" } }), true); }
  startBox() { if (!this.edit) return; const r = around([...this.withInside(this.picked)].filter((i) => !isLine(this.store.shown.get(i))).map((i) => this.store.rect(i)!)); if (r) { this.done(); this.addBox({ x: r.x - 24, y: r.y - 52, w: r.w + 48, h: r.h + 76 }); } else this.setTool("box"); }
  addLinks(links: string[], at: Pt | null, exact = false) { const put = this.places(at, exact, links.length > 1); this.arrived(this.store.act(() => links.map((u) => { const l = this.host.link(u), h = l.kind === "video" ? cardTall(l.w, (l.data.ratio as number | undefined) ?? 9 / 16) : 76, p = put(l.w, h); return this.store.add({ kind: l.kind, x: half(p.x), y: half(p.y), w: l.w, h, data: l.data }); }))); }
  /** Adds one ready thing in a free place, or where the mouse is. */
  addThing(kind: Kind, w: number, h: number, data: Data, at: Pt | null = null): string { const p = at ?? this.place(w, h), id = this.store.act(() => this.store.add({ kind, x: half(p.x), y: half(p.y), w, h, data })); this.arrived([id]); return id; }
  /** Several things at once, in the places given (a ready layout), then all of it in sight. */
  addAll(list: (Patch & { kind: Kind; x: number; y: number; w: number; h: number; id: string })[], write?: string) { this.store.begin(); this.store.many(() => list.forEach((t) => this.store.add(t))); this.view.fit(around(list.filter((t) => t.kind !== "arrow") as Rect[]), { now: true }); if (write) this.write(write, true); else this.store.end(); }

  /* ------------------------------------------------ writing */
  write(id: string, fresh = false) {
    const t = this.store.shown.get(id); if (!t || !this.edit || !FIELD[t.kind]) { if (fresh) this.store.end(); return; } if (this.writing === id) return; this.done(); if (!fresh) this.store.begin(); this.store.write(id, true); this.writing = id; this.fresh = fresh; this.picked = new Set([id]); this.several = false; this.tool = "pick"; this.menu = null;
    // The box to type in has to be there before this tap ends, or a phone does not open its keyboard.
    flushSync(() => this.tell()); if (this.touch) this.closeUp(id);
  }
  /** On a phone the thing you write in goes to the top, big enough to read and clear of the keyboard. */
  private closeUp(id: string) { const r = this.store.rect(id), v = this.view; if (!r) return; const k = Math.max(0.9, Math.min(1.15, v.k)), z = Math.min(k, Math.max(0.6, (v.w - 28) / r.w)); this.before = { x: v.x, y: v.y, k: v.k, w: v.w, h: v.h, hand: v.byHand }; v.set(Math.max(14, (v.w - r.w * z) / 2) - r.x * z, 18 - r.y * z, z); }
  done(cancel = false) {
    const id = this.writing; if (!id) return; this.writing = null; const t = this.store.shown.get(id), f = t && FIELD[t.kind], empty = t && !String(t.data[f!] ?? "").trim(), r = this.store.rect(id);
    if (t && r && (t.kind === "note" || t.kind === "text") && !empty) this.store.set(id, { h: Math.round(r.h), ...(t.kind === "text" && !t.data.wrap ? { w: Math.ceil(r.w) } : {}) });
    this.store.write(id, false); if (t && empty && (t.kind === "text" || (cancel && this.fresh && t.kind === "note"))) this.store.drop([id]); this.store.end();
    const b = this.before; this.before = null; const v = this.view; if (b && b.hand === v.byHand) v.glide(b.x + (v.w - b.w) / 2, b.y + (v.h - b.h) / 2, b.k); this.picked = new Set([...this.picked].filter((i) => this.store.shown.has(i))); this.tell();
  }
  /** Keeps the place where you are writing in sight, above a phone's keyboard too. */
  follow(at: { top: number; bottom: number; left: number; right: number }) {
    const s = this.stage?.getBoundingClientRect(), p = window.visualViewport; if (!s) return; const top = s.top + 12, bottom = Math.min(s.bottom, (p ? p.offsetTop + p.height : Infinity) - this.cover) - 12, left = s.left + 12, right = s.right - 12;
    const dy = at.bottom > bottom ? bottom - at.bottom : at.top < top ? top - at.top : 0, dx = at.right > right ? right - at.right : at.left < left ? left - at.left : 0; if (dx || dy) this.view.set(this.view.x + dx, this.view.y + dy);
  }
  /** Keys while writing. Everything else is the text box's own. */
  writeKey = (e: { key: string; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean; preventDefault: () => void; stopPropagation: () => void; nativeEvent: { isComposing: boolean } }) => {
    e.stopPropagation(); if (e.nativeEvent.isComposing) return; const t = this.writing ? this.store.shown.get(this.writing) : null; if (!t) return;
    if (e.key === "Escape") { e.preventDefault(); this.done(true); this.stage?.focus({ preventScroll: true }); }
    else if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && t.kind === "note") { e.preventDefault(); const r = this.store.rect(t.id)!; this.done(); const p = { x: t.x, y: r.y + r.h + 16 }, w = this.walls(), at = w.some((b) => near({ ...p, w: t.w, h: SIZE.note.h }, b)) ? (freeSpot({ x: p.x + t.w / 2, y: p.y + SIZE.note.h / 2 }, t.w, SIZE.note.h, w, 900) ?? p) : p; this.store.begin(); this.write(this.newNote(at, t), true); if (!this.touch) this.view.reveal(this.store.rect(this.writing!)!); }
    else if (e.key === "Enter" && !e.shiftKey && (t.kind === "box" || t.kind === "arrow" || t.kind === "link")) { e.preventDefault(); this.done(); this.stage?.focus({ preventScroll: true }); }
    else if (e.key === "Tab") { e.preventDefault(); this.done(); this.stage?.focus({ preventScroll: true }); }
  };

  /* ------------------------------------------------ what you can do with what is picked */
  setTool(t: Tool) { this.done(); this.armed = null; this.draft = null; this.tool = t; if (t !== "pick") this.pick([]); else this.tell(); }
  /** Takes off what is picked. A box goes alone: what lies in it stays. */
  drop() { if (!this.picked.size || !this.edit) return; this.done(); if (!this.picked.size) return; this.store.act(() => this.store.drop(this.picked)); this.pick([]); }
  /** Cut takes away just what was copied: a box together with what lies in it, or pasting it would make everything twice. */
  private cutOut(c: Copied) { this.store.act(() => this.store.drop(c.things.map((t) => t.id))); this.pick([...this.picked].filter((i) => this.store.shown.has(i))); }
  colour(c: NoteColour | null) { this.store.act(() => { for (const t of this.things()) if (t.kind === "note" || t.kind === "box" || isLine(t)) this.store.set(t.id, { data: { colour: c } }); }); if (c && this.things().some((t) => t.kind === "note")) this.host.colour.set(c); this.tell(); this.back(); }
  /** After a button: on with writing, or with the keys. */
  back() { (this.stage?.querySelector("textarea") ?? this.stage)?.focus({ preventScroll: true }); }
  textSize(s: "s" | "m" | "l") { this.store.act(() => { for (const t of this.things()) if (t.kind === "text") { this.store.forgetSize(t.id); this.store.set(t.id, { data: { size: s } }); } }); this.tell(); }
  stack(way: 1 | -1) { const l = this.things().sort((a, b) => a.z - b.z); if (!l.length) return; this.store.act(() => { let z = way > 0 ? this.store.top() : this.store.bottom() - l.length - 1; for (const t of l) this.store.set(t.id, { z: ++z }); }); }
  /** The same again, a little further on. */
  twin(by = 24, quiet = false) { const c = this.copied(); if (!c) return; const make = () => this.pasteThings(c, { x: by, y: by }); if (quiet) make(); else this.store.act(make); }
  nudge(dx: number, dy: number) { const all = this.withInside(this.picked); this.store.calm(); this.store.act(() => { for (const id of all) { const t = this.store.shown.get(id); if (t && !(t.kind === "arrow" && t.data.fromId && t.data.toId)) this.store.set(id, { x: t.x + dx, y: t.y + dy }); } }); }
  all() { this.pick([...this.store.shown.keys()]); }
  /** All of it. When that does not even fit at the smallest, because something lies very far away, then the place where most of it is. */
  everything(now = false) {
    const all = [...this.store.shown.keys()].map((i) => this.store.rect(i)!), r = around(all), v = this.view, w = v.w / FAR, h = v.h / FAR, mid = (f: (b: Rect) => number) => all.map(f).sort((a, b) => a - b)[all.length >> 1]!;
    v.fit(r && w && (r.w > w || r.h > h) ? around(all.filter((b) => near(b, { x: mid((q) => q.x + q.w / 2) - w / 2, y: mid((q) => q.y + q.h / 2) - h / 2, w, h }))) : r, { now });
  }
  /** The first time you open it: everything. When it is so long that you could not read a word, like one very long note, then its beginning. */
  opening() {
    this.everything(true); const v = this.view, r = around([...this.store.shown.keys()].map((i) => this.store.rect(i)!)); if (!r || v.k > 0.25) return;
    const wide = (v.w * 0.92) / r.w, high = (v.h * 0.9) / r.h, k = Math.min(1, Math.max(wide, high)); if (k < v.k * 2.5) return;
    if (wide >= high) v.set(v.w / 2 - (r.x + r.w / 2) * k, 20 - r.y * k, k); else v.set(20 - r.x * k, v.h / 2 - (r.y + r.h / 2) * k, k);
  }
  undo(back = true) {
    this.done(); const r = back ? this.store.undo() : this.store.redo(); if (!r) return; if (r.kept) this.host.says(`${r.kept === this.store.me ? "That was changed" : `${this.host.name(r.kept)} changed that`} since, so it stays as it is.`);
    this.pick(r.ids.filter((i) => this.store.shown.has(i))); const a = around(r.ids.map((i) => this.store.rect(i)).filter((x): x is Rect => !!x)); if (a && !near(a, this.view.sight())) this.view.fit(a, { most: this.view.k });
  }

  /* ------------------------------------------------ copy and paste */
  private copied(): Copied | null {
    const all = this.withInside(this.picked); for (const t of this.store.shown.values()) if (t.kind === "arrow" && all.has(String(t.data.fromId)) && all.has(String(t.data.toId))) all.add(t.id);
    const things = [...all].map((i) => this.store.shown.get(i)).filter((t): t is Thing => !!t && !this.store.isEarly(t.id)).sort((a, b) => a.z - b.z).map((t) => { const r = isLine(t) ? t : { ...t, ...this.store.rect(t.id) }; return { id: t.id, kind: t.kind, x: t.x, y: t.y, w: r.w, h: r.h, data: t.data }; }); return things.length ? { space: this.space, things } : null;
  }
  private asWords(c: Copied) { return numbered(c.things.map((t) => ({ ...t, boardId: "", z: 0, by: "", changedAt: 0, goneAt: null }))).map(({ item: i }) => [i.data.title, i.data.text, i.data.url].filter(Boolean).join("\n")).filter(Boolean).join("\n\n"); }
  private copyEvent(e: ClipboardEvent, cut: boolean) {
    if (this.elsewhere(e.target) || !this.picked.size || (cut && !this.edit) || !getSelection()?.isCollapsed) return; const c = this.copied(); if (!c || !e.clipboardData) return; memory = c; const words = this.asWords(c);
    e.preventDefault(); e.clipboardData.setData("text/plain", words); e.clipboardData.setData("text/html", `<div data-hub-board="${pack(c)}">${plain(words).replace(/\n/g, "<br>")}</div>`); if (cut) this.cutOut(c);
  }
  /** Copy from a button. */
  async copy() { const c = this.copied(); if (!c) return; memory = c; const words = this.asWords(c); try { await navigator.clipboard.write([new ClipboardItem({ "text/plain": new Blob([words], { type: "text/plain" }), "text/html": new Blob([`<div data-hub-board="${pack(c)}">${plain(words).replace(/\n/g, "<br>")}</div>`], { type: "text/html" }) })]); } catch { /* the copy on this page still works */ } this.host.says("Copied"); }
  /** Paste from a button. Some phones ask first, and some don't let a page look: then what was copied here is used. */
  async paste(at: Pt | null = null) {
    try { const files: File[] = []; let html = "", text = ""; for (const i of await navigator.clipboard.read()) { const pic = i.types.find((t) => t.startsWith("image/")); if (pic) files.push(new File([await i.getType(pic)], `picture.${pic.split("/")[1]}`, { type: pic })); else { if (i.types.includes("text/html")) html = await (await i.getType("text/html")).text(); if (i.types.includes("text/plain")) text = await (await i.getType("text/plain")).text(); } } if (this.pasteAny(files, html, text, at)) return; } catch { /* not allowed */ }
    if (memory) this.pasteCopied(memory, at); else this.host.says("There is nothing to paste.");
  }
  private pasteEvent = (e: ClipboardEvent) => { if (!this.edit || this.elsewhere(e.target) || !e.clipboardData) return; const d = e.clipboardData; if (this.pasteAny([...d.files], d.getData("text/html"), d.getData("text/plain"), this.here)) e.preventDefault(); };
  private pasteAny(files: File[], html: string, text: string, at: Pt | null, exact = false): boolean {
    this.done(); const c = MARK.exec(html); if (c) { const v = unpack(c[1]!) as Copied | null, things = Array.isArray(v?.things) ? v.things.filter(sane).slice(0, 3000) : []; if (v && things.length) { this.pasteCopied({ space: v.space, things }, at); return true; } }
    if (files.length) { this.host.files(files, at, exact); return true; } return this.pasteText(text, at, exact);
  }
  private pasteText(text: string, at: Pt | null, exact: boolean): boolean {
    const t = text.replace(/\r\n?/g, "\n").trim(); if (!t) return false; const parts = t.split(/\s+/); if (parts.length <= 20 && parts.every((p) => /^https?:\/\/\S+$/i.test(p))) { this.addLinks(parts, at, exact); return true; }
    const words = t.slice(0, 20_000), w = noteWidth(words, SIZE.note.w), h = noteHeight(words, w), p = this.places(at, exact, false)(w, h); this.arrived([this.store.act(() => this.newNote(p, null, words, h))]); return true;
  }
  private pasteCopied(c: Copied, at: Pt | null) {
    // Files, examples and videos belong to one profile and never move to another one.
    const own = c.space === this.space, things = c.things.filter((t) => own || (t.kind !== "image" && !(t.kind === "video" && !t.data.url))).map((t) => { if (this.store.shown.has(t.id)) return t; const { found: _, ...data } = t.data; return { ...t, data }; }); if (things.length < c.things.length) this.host.says(things.length ? "Pictures and videos stay in their own profile. The rest is here." : "Pictures and videos stay in their own profile."); if (!things.length) return;
    const r = around(things)!, to = at ? { x: at.x - r.w / 2, y: at.y - r.h / 2 } : near(r, this.view.sight(-0.1)) && own ? { x: r.x + 28, y: r.y + 28 } : (() => { const m = this.view.toBoard({ x: this.view.w / 2, y: this.view.h / 2 }); return { x: m.x - r.w / 2, y: m.y - r.h / 2 }; })(); this.store.act(() => this.pasteThings({ ...c, things }, { x: to.x - r.x, y: to.y - r.y })); this.arrived([...this.picked]);
  }
  private pasteThings(c: Copied, by: Pt) {
    const ids = new Map(c.things.map((t) => [t.id, makeId()])), made: string[] = [], z = this.store.top();
    this.store.many(() => c.things.forEach((t, i) => { const data: Data = { ...t.data }; for (const k of ["fromId", "toId"]) if (typeof data[k] === "string") { const n = ids.get(data[k]); if (n) data[k] = n; else delete data[k]; } this.store.add({ id: ids.get(t.id)!, kind: t.kind, x: half(t.x + by.x), y: half(t.y + by.y), w: t.w, h: t.h, z: z + i + 1, data }); made.push(ids.get(t.id)!); })); this.pick(made);
  }
  private dropped = (e: DragEvent) => {
    if (!this.edit) return; e.preventDefault(); this.dropping = false; this.done(); const d = e.dataTransfer, at = this.view.toBoard(this.pt(e)); if (d) { const files = [...d.files], link = d.getData("text/uri-list").split("\n").filter((l) => /^https?:/.test(l)); this.pasteAny(files, d.getData("text/html"), link.length ? link.join("\n") : d.getData("text/plain"), at, true); } this.tell();
  };

  /* ------------------------------------------------ keys */
  private keydown = (e: KeyboardEvent) => {
    this.keys = { shift: e.shiftKey, mod: e.ctrlKey || e.metaKey }; if (this.elsewhere(e.target) || e.defaultPrevented) return; const mod = e.ctrlKey || e.metaKey, k = e.key.length === 1 ? e.key.toLowerCase() : e.key, el = e.target as Element, go = (f: () => void) => { e.preventDefault(); f(); };
    if (k === "Escape") { if (this.doing || this.armed || this.draft) go(() => { this.armed = null; this.stopNow(); }); else if (this.tool !== "pick") go(() => this.setTool("pick")); else if (this.picked.size) go(() => this.pick([])); else this.host.escape(); return; }
    if ((k === " " || k === "Enter") && el.closest("button, a, [role=tab]")) return; if (el.closest("[role=tablist]") && k.startsWith("Arrow")) return;
    if (k === " ") { go(() => { if (!this.space_) { this.space_ = true; this.tell(); } }); return; }
    if (mod && (k === "=" || k === "+")) { go(() => this.view.step(1)); return; } if (mod && k === "-") { go(() => this.view.step(-1)); return; } if (mod && k === "0") { go(() => { const v = this.view; v.zoomAt({ x: v.w / 2, y: v.h / 2 }, 1); }); return; } if (!mod && e.shiftKey && e.code === "Digit1") { go(() => this.everything()); return; }
    const pan: Record<string, [number, number]> = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }, way = pan[k];
    if (way && !mod && !e.altKey) { go(() => { if (this.edit && this.picked.size) { const by = e.shiftKey ? 40 : 5; this.nudge(-way[0] * by, -way[1] * by); } else this.view.by(way[0] * 90, way[1] * 90); }); return; }
    if (!this.edit) return;
    if (mod) { if (k === "z") go(() => this.undo(!e.shiftKey)); else if (k === "y") go(() => this.undo(false)); else if (k === "a") go(() => this.all()); else if (k === "d") go(() => this.twin()); else if (k === "]") go(() => this.stack(1)); else if (k === "[") go(() => this.stack(-1)); return; }
    if (e.altKey) return; if (k === "Delete" || k === "Backspace") { if (this.picked.size) go(() => this.drop()); return; }
    if (k === "Tab" && this.picked.size) { const l = numbered([...this.store.shown.values()]).map((x) => x.item.id), i = l.indexOf([...this.picked].at(-1)!), to = l[i + (e.shiftKey ? -1 : 1)]; if (to && el === this.stage) go(() => { this.pick([to]); this.view.reveal(this.store.rect(to)!); }); return; }
    const one = this.one; if (k === "Enter") { if (one) go(() => this.write(one.id)); else if (el === this.stage) { const f = numbered([...this.store.shown.values()])[0]?.item; if (f) go(() => { this.pick([f.id]); this.view.reveal(this.store.rect(f.id)!); }); } return; }
    if (e.key.length !== 1) return; if (one && FIELD[one.kind]) { this.write(one.id); return; } if (this.picked.size) return;
    if (k === "n") go(() => this.addNote(this.here ?? undefined, true)); else if (k === "w") go(() => this.addWords(this.here ?? undefined)); else if (k === "b") go(() => this.startBox()); else if (k === "a") go(() => this.setTool("arrow")); else if (k === "p") go(() => this.setTool("pen")); else if (k === "h") go(() => this.setTool("hand")); else if (k === "v") go(() => this.setTool("pick"));
  };
}
/** How tall a card with a video gets: its picture, and under it a name of two lines (one, when it is wide). */
export const cardTall = (w: number, ratio: number) => Math.round(w / ratio) + (w < 260 ? 82 : 62);
/** A link as a thing: one that can play becomes a video. A phone shares short ones (vm.tiktok.com/…): those play as soon as the hub has followed them. */
export function linkThing(url: string, clean: (u: string) => string): { kind: "link" | "video"; w: number; data: Data } {
  let u = url; try { u = clean(url); } catch { /* kept as it was typed */ } const s = siteOf(u), short = isShortLink(u) && (s === "tiktok" || s === "instagram" || s === "facebook_page"), tall = embedOf(u)?.tall ?? (short ? s !== "facebook_page" || /\/share\/r\//.test(u) : null);
  return tall === null ? { kind: "link", w: SIZE.link, data: { url: u } } : { kind: "video", w: tall ? SIZE.tall : SIZE.wide, data: { url: u, ratio: tall ? 9 / 16 : 16 / 9 } };
}
export { wordsOf };

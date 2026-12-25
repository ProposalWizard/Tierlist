/**
 * Saves what somebody writes and never loses a word of it: a second after they stop, when they leave, when they close the tab.
 * Until the hub has it, a copy stays on this device. When two people change different paragraphs both changes go in; when they
 * change the same one, a person decides. No screens in here, so the tests can type, drop the line and come back.
 */
import type { Via } from "../../../../shared/types";
import { compare, counted, mergeText } from "./changes";

/** A script or page as the hub has it. */
export interface Saved { id: string; rev: number; body: string; changedBy: string; changedVia: Via; changedLabel?: string | null; changedAt: number }
/** What is asked of the hub. `keep`: put the text this replaces in the history whatever happens. */
export interface SaveArgs { body: string; rev: number; keep?: boolean }
export type SaveState =
  | { is: "saved" } | { is: "typing" } | { is: "saving" }
  /** No connection. It tries again by itself. */
  | { is: "offline" }
  /** The hub said no: the reason, in plain words. */
  | { is: "stopped"; why: string }
  /** Somebody else changed the same words. Nothing is saved until a person has chosen. */
  | { is: "clash"; theirs: Saved };
/** Words that never reached the hub, kept on this device, with the text they were typed into. */
export interface Draft { rev: number; base: string; body: string; at: number }

export interface SaverIn {
  /** What the hub had when the page was opened. Null: there was nothing yet. */
  has: Saved | null;
  /** The page as it is on the screen now. `quick` skips the last check, for the copy on this device. */
  text: (quick?: boolean) => string;
  /** Shows other words on the screen, keeping the cursor where it is. */
  show: (body: string) => void;
  /** Throws an error with a `code`: "net" and "slow" are tried again, "clash" means somebody else was first. */
  send: (a: SaveArgs, closing: boolean) => Promise<Saved>;
  /** The page as the hub has it now. */
  look: () => Promise<Saved | null>;
  /** The copy on this device. */
  draft: { get: () => Draft | null; set: (d: Draft | null) => void };
  /** Something worth showing has changed. */
  tell: (s: SaveState) => void;
  now?: () => number;
}
const STOPS = 1000, LONGEST = 6000, COPY = 700;

export class Saver {
  state: SaveState = { is: "saved" };
  /** What the hub has, as far as this device knows. */
  base: { rev: number; body: string };
  id: string | null;
  private wait: ReturnType<typeof setTimeout> | undefined; private copying: ReturnType<typeof setTimeout> | undefined;
  private since = 0; private sending: Promise<void> | null = null; private news: Saved | null = null; private tries = 0; private gone = false;
  constructor(private o: SaverIn) { this.id = o.has?.id ?? null; this.base = { rev: o.has?.rev ?? 0, body: o.has?.body ?? "" }; }

  private set(s: SaveState) { this.state = s; if (!this.gone) this.o.tell(s); }
  private get now() { return this.o.now?.() ?? Date.now(); }
  /** Is there anything on the screen that the hub doesn't have? */
  get dirty() { return this.state.is !== "saved"; }

  /** Somebody typed something. */
  typed() {
    this.copying ??= setTimeout(() => { this.copying = undefined; this.copy(true); }, COPY);
    if (this.state.is === "clash") return;
    if (this.state.is === "saved" || this.state.is === "stopped") this.set({ is: "typing" });
    this.since ||= this.now; clearTimeout(this.wait); this.wait = setTimeout(() => void this.save(), this.state.is === "offline" ? 3000 : Math.max(0, Math.min(STOPS, this.since + LONGEST - this.now)));
  }
  /** Puts what is on the screen on this device, or takes the copy away once the hub has it. */
  private copy(quick = false) { clearTimeout(this.copying); this.copying = undefined; const body = this.o.text(quick); this.o.draft.set(body === this.base.body ? null : { rev: this.base.rev, base: this.base.body, body, at: this.now }); }

  /** Saves now. `closing`: the tab may be gone in a moment, so the copy is made first and the request is one that outlives the page. */
  save(o: { closing?: boolean; keep?: boolean; /** Even when there is nothing to save, so that the page exists. */ make?: boolean } = {}): Promise<void> {
    clearTimeout(this.wait); this.wait = undefined;
    if (o.closing && (this.dirty || this.copying)) this.copy();
    if (this.state.is === "clash") return Promise.resolve();
    if (this.sending) return this.sending.then(() => (this.state.is === "typing" ? this.save(o) : undefined));
    const body = this.o.text(); this.since = 0;
    if (body === this.base.body && !o.keep && !o.make) { this.settled(); return Promise.resolve(); }
    this.set({ is: "saving" });
    return (this.sending = this.go(body, !!o.closing, o.keep).finally(() => { this.sending = null; const n = this.news; this.news = null; if (n) this.arrived(n); }));
  }
  /** The hub's name for this page. A new one is made first if need be, even with nothing written yet: a picture has to belong to a page. */
  async ready(): Promise<string | null> { if (!this.id) await this.sending; if (!this.id) await this.save({ make: true }); return this.id; }
  private async go(body: string, closing: boolean, keep?: boolean) {
    try {
      const d = await this.o.send({ body, rev: this.base.rev, ...(keep ? { keep } : {}) }, closing); this.has(d, body); this.tries = 0;
      if (this.o.text() === body) { this.settled(); return; }
      this.set({ is: "typing" }); this.copy(); clearTimeout(this.wait); this.wait = setTimeout(() => void this.save(), STOPS);
    } catch (e) {
      const code = (e as { code?: string }).code, why = e instanceof Error ? e.message : "It could not be saved."; this.copy();
      if (code === "net" || code === "slow") { this.again(); return; }
      if (code !== "clash") { this.set({ is: "stopped", why }); return; }
      let theirs: Saved | null; try { theirs = await this.o.look(); } catch { this.again(); return; }
      if (!theirs) { this.set({ is: "stopped", why }); return; } this.meet(theirs);
    }
  }
  private has(d: Saved, body = d.body) { this.id = d.id; this.base = { rev: d.rev, body }; }
  private settled() { clearTimeout(this.copying); this.copying = undefined; this.o.draft.set(null); this.tries = 0; this.set({ is: "saved" }); }
  private again() { this.set({ is: "offline" }); this.tries++; clearTimeout(this.wait); this.wait = setTimeout(() => void this.save(), Math.min(30_000, 2000 * 2 ** Math.min(4, this.tries - 1))); }
  /** The connection is back. */
  online() { if (this.state.is === "offline") { this.tries = 0; void this.save(); } }

  /** The hub has a newer text: somebody else's, or our own from a moment ago. */
  arrived(d: Saved) {
    if (d.rev <= this.base.rev) return; if (this.sending) { this.news = d; return; }
    if (this.state.is === "clash") { if (d.rev > this.state.theirs.rev) this.meet(d); return; }
    if (this.o.text() === this.base.body) { this.has(d); this.o.show(d.body); this.settled(); return; }
    this.meet(d);
  }
  /** Both of us changed it. */
  private meet(theirs: Saved) {
    const mine = this.o.text(); if (mine === theirs.body) { this.has(theirs); this.settled(); return; }
    const both = mergeText(this.base.body, mine, theirs.body); clearTimeout(this.wait);
    if (both === null) { this.set({ is: "clash", theirs }); this.copy(); return; }
    this.has(theirs); this.o.show(both); this.copy(); this.set({ is: "typing" }); this.wait = setTimeout(() => void this.save(), 50);
  }
  /** "Keep mine": mine becomes the newest, theirs goes in the history. */
  async keepMine() { if (this.state.is !== "clash") return; this.has(this.state.theirs); this.set({ is: "typing" }); await this.save({ keep: true }); }
  /** "Use theirs": mine goes in the history first, so it can still be brought back. */
  async useTheirs() {
    if (this.state.is !== "clash") return; const theirs = this.state.theirs.body; await this.keepMine();
    if ((this.state as SaveState).is !== "saved") return; this.o.show(theirs); await this.save({ keep: true });
  }

  /** Words from last time that never reached the hub. Puts them back, or asks when somebody has changed the same words since. Says what it did. */
  open(): "back" | "clash" | null {
    const d = this.o.draft.get(); if (!d) return null;
    if (d.body === this.base.body || !d.body.trim()) { this.o.draft.set(null); return null; }
    const put = (body: string) => { this.o.show(body); this.set({ is: "typing" }); this.wait = setTimeout(() => void this.save(), 50); return "back" as const; };
    if (d.rev === this.base.rev || !this.o.has) return put(d.body);
    const both = mergeText(d.base, d.body, this.base.body); if (both !== null) { if (both !== this.base.body) return put(both); this.o.draft.set(null); return null; }
    // The last save did arrive as the tab closed, and the page went on from there: nothing is missing.
    if (!counted(compare(d.body, this.base.body)).removed) { this.o.draft.set(null); return null; }
    this.o.show(d.body); this.set({ is: "clash", theirs: this.o.has }); return "clash";
  }
  /** The page is closing. The last save goes on by itself; nothing is shown any more. */
  leave(): Promise<void> { const p = this.dirty || this.copying ? this.save() : Promise.resolve(); this.gone = true; return p; }
}

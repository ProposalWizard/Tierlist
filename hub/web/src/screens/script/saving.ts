/**
 * Saves what somebody writes and never loses a word of it: a second after they stop, when they leave, when they close the tab.
 * Until the hub has it, a copy stays on this device. When two people change different paragraphs both changes go in; when they
 * change the same one, a person decides. No screens in here, so the tests can type, drop the line and come back.
 */
import { tidyEnd } from "../../../../shared/page";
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
/** Words that never reached the hub, kept on this device, with the text they were typed into. `sent`: marks of the texts that were sent without an answer coming back, so they may have arrived. */
export interface Draft { rev: number; base: string; body: string; at: number; sent?: string[] }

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
  /** Puts a text in the page's history without changing the page, and gives the page. */
  aside: (id: string, body: string) => Promise<Saved>;
  /** The copy on this device. */
  draft: { get: () => Draft | null; set: (d: Draft | null) => void };
  /** Something worth showing has changed. */
  tell: (s: SaveState) => void;
  now?: () => number;
}
const STOPS = 1000, LONGEST = 6000, COPY = 700;
/** The same text, as far as anybody wrote it? */
const same = (a: string, b: string) => a === b || tidyEnd(a) === tidyEnd(b);
/** A short mark to know a text by again, without keeping all of it. */
const mark = (s: string) => { let a = 7, b = 11; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } return `${s.length}.${(a >>> 0).toString(36)}.${(b >>> 0).toString(36)}`; };

export class Saver {
  state: SaveState = { is: "saved" };
  /** What the hub has, as far as this device knows. */
  base: { rev: number; body: string };
  id: string | null;
  private wait: ReturnType<typeof setTimeout> | undefined; private copying: ReturnType<typeof setTimeout> | undefined;
  private since = 0; private sending: Promise<void> | null = null; private news: Saved | null = null; private tries = 0; private gone = false;
  /** Sent, and no answer yet. */ private sent: string[] = []; /** What the next save replaces has to stay in the history. */ private must = false; /** Another editor has taken over. */ private over = false;
  constructor(private o: SaverIn) { this.id = o.has?.id ?? null; this.base = { rev: o.has?.rev ?? 0, body: o.has?.body ?? "" }; }

  private set(s: SaveState) { this.state = s; if (!this.gone) this.o.tell(s); }
  private get now() { return this.o.now?.() ?? Date.now(); }
  /** Is there anything on the screen that the hub doesn't have? */
  get dirty() { return this.state.is !== "saved"; }
  /** Nobody has typed anything the hub doesn't have. Then nothing is ever sent, however differently this editor would write the text down. */
  private get still() { return !this.dirty && !this.copying; }

  /** Somebody typed something. */
  typed() {
    this.copying ??= setTimeout(() => { this.copying = undefined; this.copy(true); }, COPY);
    if (this.state.is === "clash") return;
    if (this.state.is === "saved" || this.state.is === "stopped") this.set({ is: "typing" });
    this.since ||= this.now; clearTimeout(this.wait); this.wait = setTimeout(() => void this.save(), this.state.is === "offline" ? 3000 : Math.max(0, Math.min(STOPS, this.since + LONGEST - this.now)));
  }
  /** Puts what is on the screen on this device, or takes the copy away once the hub has it. */
  private copy(quick = false) { clearTimeout(this.copying); this.copying = undefined; this.o.draft.set(this.unsaved(quick)); }
  private unsaved(quick = false): Draft | null { const body = this.o.text(quick), { sent } = this; return same(body, this.base.body) && !sent.length ? null : { rev: this.base.rev, base: this.base.body, body, at: this.now, ...(sent.length ? { sent } : {}) }; }

  /** Saves now. `closing`: the tab may be gone in a moment, so the copy is made first and the request is one that outlives the page. */
  save(o: { closing?: boolean; keep?: boolean; /** Even when there is nothing to save, so that the page exists. */ make?: boolean } = {}): Promise<void> {
    clearTimeout(this.wait); this.wait = undefined; if (this.over) return Promise.resolve(); if (o.keep) this.must = true;
    if (o.closing && !this.still) this.copy();
    if (this.state.is === "clash") return Promise.resolve();
    if (this.sending) return this.sending.then(() => (this.state.is === "typing" ? this.save(o) : undefined));
    if (this.still && !this.must && !o.make) return Promise.resolve();
    const body = this.o.text(); this.since = 0;
    if (same(body, this.base.body) && !this.must && !o.make && !this.sent.length) { this.settled(); return Promise.resolve(); }
    this.set({ is: "saving" });
    return (this.sending = this.go(body, !!o.closing).finally(() => { this.sending = null; const n = this.news; this.news = null; if (n) this.arrived(n); }));
  }
  /** The hub's name for this page. A new one is made first if need be, even with nothing written yet: a picture has to belong to a page. */
  async ready(): Promise<string | null> { if (!this.id) await this.sending; if (!this.id) await this.save({ make: true }); return this.id; }
  private async go(body: string, closing: boolean) {
    this.sent = [...this.sent, mark(body)].slice(-20);
    try {
      const d = await this.o.send({ body, rev: this.base.rev, ...(this.must ? { keep: true } : {}) }, closing); if (this.over) return; this.has(d, body); this.must = false; this.tries = 0;
      if (same(this.o.text(), body)) { this.settled(); return; }
      this.set({ is: "typing" }); this.copy(); clearTimeout(this.wait); this.wait = setTimeout(() => void this.save(), STOPS);
    } catch (e) {
      if (this.over) return; const code = (e as { code?: string }).code, why = e instanceof Error ? e.message : "It could not be saved."; this.copy();
      if (code === "net" || code === "slow") { this.again(); return; }
      if (code !== "clash") { this.set({ is: "stopped", why }); return; }
      let theirs: Saved | null; try { theirs = await this.o.look(); } catch { if (!this.over) this.again(); return; }
      if (this.over) return; if (!theirs) { this.set({ is: "stopped", why }); return; } this.meet(theirs);
    }
  }
  private has(d: Saved, body = d.body) { this.id = d.id; this.base = { rev: d.rev, body }; this.sent = []; }
  private settled() { clearTimeout(this.copying); this.copying = undefined; this.o.draft.set(null); this.tries = 0; this.set({ is: "saved" }); }
  private again() { this.set({ is: "offline" }); this.tries++; clearTimeout(this.wait); this.wait = setTimeout(() => void this.save(), Math.min(30_000, 2000 * 2 ** Math.min(4, this.tries - 1))); }
  /** The connection is back. */
  online() { if (this.state.is === "offline") { this.tries = 0; void this.save(); } }

  /** The hub has a newer text: somebody else's, or our own from a moment ago. */
  arrived(d: Saved) {
    if (d.rev <= this.base.rev) return; if (this.sending) { this.news = d; return; }
    if (this.state.is === "clash") { if (d.rev > this.state.theirs.rev) this.meet(d); return; }
    if (this.still || same(this.o.text(), this.base.body)) { this.has(d); this.o.show(d.body); this.settled(); return; }
    this.meet(d);
  }
  /** Both of us changed it. */
  private meet(theirs: Saved) {
    const mine = this.o.text(); if (same(mine, theirs.body)) { this.has(theirs); this.settled(); return; }
    // Our own words from a moment ago: they did arrive, only the answer was lost on the way.
    const ours = this.sent.includes(mark(theirs.body)), both = ours ? mine : mergeText(this.base.body, mine, theirs.body); clearTimeout(this.wait);
    if (both === null) { this.set({ is: "clash", theirs }); this.copy(); return; }
    this.has(theirs); if (!ours) this.o.show(both); this.copy(); this.set({ is: "typing" }); this.wait = setTimeout(() => void this.save(), 50);
  }
  /** "Keep mine": mine becomes the newest, theirs goes in the history. */
  async keepMine() { if (this.state.is !== "clash") return; this.has(this.state.theirs); this.set({ is: "typing" }); await this.save({ keep: true }); }
  /** "Use theirs": mine goes in the history, so it can still be brought back, and the page stays as the hub has it. False: that didn't get through, so the question stays. */
  async useTheirs(): Promise<boolean> {
    if (this.state.is !== "clash") return true; const { id } = this.state.theirs; let mine: string, d: Saved;
    try { do { mine = this.o.text(); d = await this.o.aside(id, mine); } while (this.o.text() !== mine); } catch { return false; }
    if (!this.over) { this.has(d); this.o.show(d.body); this.settled(); } return true;
  }

  /** Words from last time that never reached the hub. Puts them back, or asks when somebody has changed the same words since. Says what it did. `from`: straight from an editor that was closed a moment ago. */
  open(from?: Draft | null): "back" | "clash" | null {
    const d = from ?? this.o.draft.get(); if (!d) return null;
    if (same(d.body, this.base.body) || !d.body.trim()) { this.o.draft.set(null); return null; }
    const put = (body: string) => { this.o.show(body); this.set({ is: "typing" }); this.wait = setTimeout(() => void this.save(), 50); return "back" as const; };
    if (d.rev >= this.base.rev || !this.o.has || d.sent?.includes(mark(this.base.body))) return put(d.body);
    const both = mergeText(d.base, d.body, this.base.body); if (both !== null) { if (!same(both, this.base.body)) return put(both); this.o.draft.set(null); return null; }
    // The last save did arrive as the tab closed, and the page went on from there: nothing is missing.
    if (!counted(compare(d.body, this.base.body)).removed) { this.o.draft.set(null); return null; }
    this.o.show(d.body); this.base = { rev: d.rev, body: d.base }; this.sent = d.sent ?? []; this.set({ is: "clash", theirs: this.o.has }); return "clash"; // still their text before the change, not the newest, or the question is forgotten next time
  }
  /** The page is closing. The last save goes on by itself; nothing is shown any more. */
  leave(): Promise<void> { const p = this.still ? Promise.resolve() : this.save(); this.gone = true; return p; }
  /** The same page is open again: the new editor takes over what this one hadn't saved yet, and this one does nothing more. */
  hand(): Draft | null { const d = this.still ? null : this.unsaved(); clearTimeout(this.wait); clearTimeout(this.copying); this.over = true; return d; }
}

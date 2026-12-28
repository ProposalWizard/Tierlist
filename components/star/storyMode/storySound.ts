/**
 * STORY MODE'S SOUND, PLAYING. What sounds where is lib/star/storyMode/sound.ts; how it gets out is ./storyDesk.ts; this
 * listens to the story and does it at the right moment. It is what player.ts calls `sound`:
 *
 *   const sound = storySound();
 *   scene(s) · play("horn") · hush(on) · match(on)      the player's own four
 *   view(v)      every view the player shows: the words (a kettle on "the kettle"), black, answers, matches
 *   soon(id)     this scene comes next: fetch what it needs
 *   cue(name)    any sound of the table, now;  hit()  the ball has hit the garage door, or the fence
 *   walk({ secs, speed, gone })   somebody walks, on whatever the floor is here
 *   pause(on) · ending(id) · leave() (the chapter is over; an ending's music goes on) · stopStorySound()
 *
 * Every sound is optional. Nothing in here throws, nothing waits for a file, and with the game's sound switched off
 * nothing is fetched. The tune, the places and the switch: docs in sound.ts. Test: tests/star/storySound.mts.
 */
import raw from "@/lib/star/storyMode/book.json";
import type { ChoiceOption, StoryBook, StoryScene } from "@/lib/star/storyMode/types";
import { audioContext, resumeAudio } from "@/lib/star/audioOut";
import { holdMusic } from "@/lib/star/gameMusic";
import { isMatchSoundMuted } from "@/lib/star/matchSound";
import { sfxOn } from "@/lib/star/sfx";
import { makeSoundGate } from "@/lib/star/soundGate";
import { changeMix, cueOf, FEET, filesFor, isLie, lastWords, LIE, matchSound, offersLie, PIECES, readAt, SCORE, soundFor, type At, type Cue, type CueName, type Heard, type Mix, type Piece, type PieceName, type Spot } from "@/lib/star/storyMode/sound";
import { STORY_FILES } from "@/lib/star/storyMode/soundFiles";
import { AudioDesk, type Desk } from "./storyDesk";
import type { SoundLike, StoryView } from "./player";

/** Seconds, and something later. (A recording runs on its own.) */
export interface Clock { now(): number; after(seconds: number, f: () => void): () => void }
const REAL: Clock = {
  now: () => performance.now() / 1000,
  after: (s, f) => { const id = setTimeout(f, Math.max(0, s) * 1000); return () => clearTimeout(id); },
};

/** Seconds: a place crosses into the next; the first one comes up; music goes. */
const CROSS = 0.8, FIRST = 1.6, MUSIC_OUT = 1.4;
/** When a piece is over by itself. */
const lengthOf = (p: Piece): number => Math.max(...p.files.map((f) => (STORY_FILES[f.file]?.loop ? Infinity : f.to ?? (f.at ?? 0) + (STORY_FILES[f.file]?.secs ?? 0))));

/** What this needs of the picture. */
export type Seen = Pick<StoryView, "scene" | "line" | "answers" | "black" | "match">;
export interface Walk { secs: number; speed?: number; /** He leaves: it gets quieter. */ gone?: boolean; /** He comes: it gets louder. */ comes?: boolean; pan?: number }

export class StorySound implements SoundLike {
  private here: StoryScene | null = null;
  private heard: Heard | null = null;
  /** The place as it is now, after what the words did to it. */
  private mix: Mix = {};
  private line = "";
  private lineId = "";
  private due: { cancel: () => void; run: () => void; must: boolean }[] = [];
  private byes: (() => void)[] = [];
  private ringing: (() => void) | null = null;
  private playing: PieceName | null = null;
  private carried = false;
  private ends: (() => void) | null = null;
  private lie: { options: ChoiceOption[]; told: boolean | null; lines: number } | null = null;
  private game: { id: string; hits: CueName[]; n: number } | null = null;
  private slow = 0;
  private dead = true;
  private held = false;
  private hidden = false;
  private loud: boolean | null = null;
  private pulse: (() => void) | null = null;
  private over = false;
  private last = new Map<string, number>();
  private readonly gate = makeSoundGate();

  constructor(private readonly desk: Desk, private readonly book: StoryBook, private readonly clock: Clock = REAL, private readonly rand: () => number = Math.random, private readonly allowed: () => boolean = () => true) {}

  // ── the player's own four ──
  scene(s: StoryScene | null) { this.safe(() => {
    if (!s) { this.quiet(CROSS); return; }
    this.late(true);
    this.stopSpots(); this.stopRing();
    this.lie = null; this.slow = 0; this.over = false;
    const first = this.dead, h = soundFor(s.id, s.place, s.mood);
    this.here = s; this.heard = h; this.mix = h.mix; this.line = ""; this.lineId = ""; this.dead = false;
    this.fetch(s.id);
    this.desk.hush(false, CROSS);
    this.place(first ? FIRST : CROSS);
    // music goes on into one more scene if it is meant to, and no further
    if (this.playing && !this.carried) this.music(null, MUSIC_OUT);
    this.carried = false;
    this.spots(h.spots);
    for (const a of h.at) if (!a.on) this.later(a.after ?? 0, () => this.fire(a), !!a.must);
    for (const m of h.music) if (!m.from) this.music(m.piece, 0, m.carry);
  }); }
  play(name: string) { this.safe(() => {
    if (name === "title") { const m = this.heard?.music.find((x) => x.from === "[title]"); if (m) this.music(m.piece, 0, m.carry); return; }
    this.sound(this.heard?.sounds?.[name] ?? name);
  }); }
  hush(on: boolean) { this.safe(() => {
    if (on && this.playing) this.music(null, 0.6);
    this.lie = null; this.slow = on ? 1 : 0;
    this.desk.hush(on, on ? 0.6 : CROSS);
  }); }
  match(on: boolean) { if (!on) this.safe(() => this.kickedOff(null)); }

  // ── what is on the screen ──
  view(v: Seen) { this.safe(() => {
    if (v.match) { this.kickedOff(v.match.match); return; }
    if (this.game) this.kickedOff(null);
    if (!this.here || v.scene?.id !== this.here.id || this.dead) return;
    if (v.black && !v.line) { if (lastWords(this.here).has(this.line)) this.black(); else this.late(false); return; }
    const l = v.line, words = !!l && !v.answers;
    this.desk.duck(words);
    if (l && l.id !== this.lineId) this.said(l.id, l.text, l.how !== "narration");
    // the held note, while one of the answers hides something
    if (v.answers && !this.lie) {
      const ids = v.answers.map((a) => a.id), c = this.here.steps.find((x) => x.t === "choice" && ids.every((id) => x.options.some((o) => o.id === id)));
      if (c?.t === "choice") { this.lie = { options: c.options, told: null, lines: 0 }; if (!this.playing && offersLie(c.options, this.here.chapter)) this.music(LIE, 0.8); }
    } else if (!v.answers && this.lie && this.lie.told === null) {
      const o = l ? this.lie.options.find((x) => (x.say ?? x.text) === l.text) : this.lie.options.find((x) => x.silent);
      this.lie.told = !!o && isLie(o);
      // the truth ends it. A lie stays in the room for one more line
      if (this.playing === LIE && !this.lie.told) this.music(null, 0.3);
    }
  }); }

  private said(id: string, text: string, spoken: boolean) {
    this.late(false);
    this.line = text; this.lineId = id;
    if (spoken) this.stopRing();
    if (this.lie && this.lie.told !== null && ++this.lie.lines > 1) { if (this.playing === LIE && this.lie.told) this.music(null, 2.5); this.lie = null; }
    if (this.slow && ++this.slow > 6) { this.slow = 0; this.desk.hush(false, 5); }
    const h = this.heard!;
    for (const a of h.at) if (a.on) { const t = readAt(text, a.on); if (t >= 0) this.later(t + (a.after ?? 0), () => this.fire(a), !!a.must || !!a.mix); }
    for (const m of h.music) if (m.from && m.from[0] !== "[") { const t = readAt(text, m.from); if (t >= 0) this.later(t, () => this.music(m.piece, 0, m.carry), true); }
  }
  private fire(a: At) {
    if (a.stop) this.stopRing();
    if (a.cue) { this.sound(a.cue); for (const s of a.again ?? []) this.later(s, () => this.sound(a.cue!), false); }
    if (a.mix) { this.mix = changeMix(this.mix, a.mix); if (!this.game) this.place(a.over ?? 1.2); }
  }
  /** What waits for the reader. New words: what the story needs happens now, the rest is gone. */
  private later(s: number, run: () => void, must: boolean) {
    if (s <= 0.02) { run(); return; }
    const x = { must, run, cancel: this.clock.after(s, () => { this.due = this.due.filter((y) => y !== x); this.safe(run); }) };
    this.due.push(x);
  }
  private late(gone: boolean) {
    const was = this.due; this.due = [];
    for (const x of was) { x.cancel(); if (x.must && !gone) x.run(); }
  }

  // ── things ──
  /** Any sound of the table, now. */
  cue(name: string) { this.safe(() => this.sound(name)); }
  private sound(c: CueName | string | [CueName, Partial<Cue>]) {
    const q = cueOf(c as CueName);
    if (!q || this.dead) return;
    this.one(q);
    if (q.rings) { this.stopRing(); let off: () => void = () => {}; const again = () => { off = this.clock.after(q.rings!, () => this.safe(() => { this.one(q); again(); })); }; again(); this.ringing = () => off(); }
  }
  private one(q: Cue, db?: number, pan?: number) {
    if (!this.loud || !this.gate(`${q.file}/${q.take ?? ""}`, this.clock.now() * 1000)) return;
    // never the same version twice running
    let n = q.take;
    if (n === undefined) { n = (this.last.get(q.file) ?? Math.floor(this.rand() * 8)) + 1 + Math.floor(this.rand() * 2); this.last.set(q.file, n); }
    this.desk.cue(q, n, pan ?? q.pan ?? 0, db);
  }
  private stopRing() { this.ringing?.(); this.ringing = null; }
  /** The ball has hit what there is to hit here. */
  hit() { this.safe(() => { const g = this.game; if (g?.hits.length) this.sound(g.hits[Math.min(g.n++, g.hits.length - 1)]); }); }
  /** Somebody walks: his steps, on this floor. */
  walk(w: Walk) { this.safe(() => {
    const feet = this.heard?.feet;
    if (!feet || this.dead) return;
    const q = FEET[feet], every = 0.74 / Math.max(0.8, w.speed ?? 1.45), n = Math.min(14, Math.floor(w.secs / every));
    for (let i = 0; i < n; i++) { const u = i / Math.max(1, n - 1), off = w.gone ? -13 * u : w.comes ? -13 * (1 - u) : 0; this.bye(0.1 + i * every + (this.rand() - 0.5) * 0.04, () => this.one(q, q.db + off - this.rand() * 2, w.pan ?? 0)); }
  }); }

  // ── what goes by ──
  private bye(s: number, f: () => void) { const x = this.clock.after(s, () => { this.byes = this.byes.filter((y) => y !== x); this.safe(f); }); this.byes.push(x); }
  private spots(list: Spot[]) {
    for (const s of list) {
      const next = (t: number) => this.bye(t, () => { const q = cueOf(s.cue)!; this.one({ ...q, low: s.low ?? q.low }, s.db, s.pan ?? q.pan ?? (this.rand() - 0.5) * 1.3); next(s.every[0] + this.rand() * (s.every[1] - s.every[0])); });
      next(s.first ?? s.every[0] * 0.5 + this.rand() * s.every[1] * 0.5);
    }
  }
  private stopSpots() { for (const f of this.byes) f(); this.byes = []; }

  // ── music ──
  private music(p: PieceName | null, over: number, carry?: true) {
    if (p && !this.allowed()) return;
    this.ends?.(); this.ends = null;
    const was = this.playing && (PIECES[this.playing] as Piece).instead;
    this.playing = p; this.carried = !!carry;
    const piece = p ? PIECES[p] as Piece : null, secs = piece ? lengthOf(piece) : Infinity;
    if (Number.isFinite(secs)) this.ends = this.clock.after(secs, () => { this.playing = null; this.ends = null; });
    this.desk.music(piece, over);
    if ((was || piece?.instead) && !this.game && !this.dead) this.place(0.6);
  }

  /** The place as it is now. (One clock is enough: the music's goes instead of the kitchen's.) */
  private place(over: number) {
    const no = this.playing && (PIECES[this.playing] as Piece).instead;
    if (this.allowed()) this.desk.mix(no ? changeMix(this.mix, { [no]: null }) : this.mix, over);
  }

  // ── the football ──
  private kickedOff(m: { id: string; place: StoryScene["place"]; mood: StoryScene["mood"] } | null) {
    if (!m) {
      if (!this.game) return;
      this.game = null; this.stopSpots();
      if (this.playing === "under") this.music(null, MUSIC_OUT);
      if (this.heard && !this.dead) { this.place(CROSS); this.spots(this.heard.spots); }
      return;
    }
    if (this.game?.id === m.id) return;
    this.late(false); this.stopRing(); this.stopSpots(); this.lie = null;
    const h = matchSound(m.id, m.place, m.mood);
    this.game = { id: m.id, hits: h.hits, n: 0 };
    this.desk.duck(false); this.desk.hush(false, CROSS); this.slow = 0;
    if (this.allowed()) this.desk.mix(h.mix, CROSS);
    this.spots(h.spots);
    if (h.music[0]) this.music(h.music[0].piece, 3); else if (this.playing && !this.carried) this.music(null, MUSIC_OUT);
  }

  // ── the end of things ──
  /** The script's [black]: the only silence there is. */
  private black() { this.late(true); this.stopSpots(); this.stopRing(); this.playing = null; this.lie = null; this.dead = true; this.desk.cut(); }
  private quiet(over: number) { this.late(true); this.stopSpots(); this.stopRing(); this.dead = true; this.here = null; this.heard = null; this.game = null; this.lie = null; this.desk.mix({}, over); }
  /** An ending's name goes up: its music, over the name and the credits. */
  ending(id: string) { this.safe(() => {
    this.over = true;
    const m = SCORE.find((x) => x.in === `ending ${id}`);
    this.quiet(2.5); this.desk.duck(false);
    if (m) this.music(m.piece, 0, true);
  }); }
  /** The chapter's screen has gone. */
  leave() { this.safe(() => { this.quiet(CROSS); this.desk.duck(false); if (this.playing && !this.over) this.music(null, MUSIC_OUT); }); }
  stop() { this.safe(() => { this.over = false; this.quiet(0.4); if (this.playing) this.music(null, 0.4); }); }
  /** The game is stopped for a moment. */
  pause(on: boolean) { this.held = on; this.safe(() => this.check()); }
  /** Another tab is in front. */
  away(on: boolean) { this.hidden = on; this.safe(() => this.check()); }
  /** Is it to be heard, now? The switch and the match's mute can change while a place plays, so this looks twice a second. */
  private check() {
    const still = this.held || this.hidden, loud = !still && this.allowed();
    if (loud !== this.loud) {
      const woke = loud && this.loud !== null;
      this.loud = loud;
      this.desk.freeze(still); this.desk.level(loud);
      if (woke && !this.dead) { const f = filesFor(this.book, this.here!.id); this.desk.want(f); this.desk.keep(f); if (!this.game) this.place(CROSS); }
    }
    if (!this.pulse && !this.dead) this.pulse = this.clock.after(0.5, () => { this.pulse = null; this.safe(() => this.check()); });
  }

  // ── files ──
  /** This scene comes next. */
  soon(id: string) { this.safe(() => { if (this.allowed()) this.desk.want(filesFor(this.book, id)); }); }
  private fetch(id: string) {
    this.check();
    if (!this.allowed()) return;
    const f = filesFor(this.book, id);
    this.desk.want(f); this.desk.keep(f);
  }
  /** What is on, for the test pages. */
  get now() { return { scene: this.here?.id ?? null, match: this.game?.id ?? null, mix: this.mix, music: this.playing }; }
  /** (The tests want to know what went wrong. The story does not.) */
  oops: ((e: unknown) => void) | null = null;
  private safe(f: () => void) { try { f(); } catch (e) { this.oops?.(e); } }
}

// ── the one the game uses ──
const MUTE: StorySound = new StorySound({ mix() {}, cue() {}, music() {}, cut() {}, duck() {}, hush() {}, level() {}, freeze() {}, want() {}, keep() {} }, raw as unknown as StoryBook, REAL, Math.random, () => false);
let shared: StorySound | null = null;
const allowed = () => { try { return sfxOn() && !isMatchSoundMuted(); } catch { return true; } };
const away = () => { shared?.away(document.hidden); };

/** Story mode's sound. The same one every time, until stopStorySound(). */
export function storySound(): StorySound {
  if (shared) return shared;
  try {
    const ctx = audioContext();
    if (!ctx) return MUTE;
    resumeAudio();
    shared = new StorySound(new AudioDesk(ctx), raw as unknown as StoryBook, REAL, Math.random, allowed);
    holdMusic("story", true);                                          // the career's music waits outside
    document.addEventListener("visibilitychange", away);
    return shared;
  } catch { return MUTE; }
}
/** Story mode is closed. */
export function stopStorySound(): void {
  if (!shared) return;
  shared.stop(); shared = null;
  try { document.removeEventListener("visibilitychange", away); holdMusic("story", false); } catch { /* fine */ }
}

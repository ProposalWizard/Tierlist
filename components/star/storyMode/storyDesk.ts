/**
 * THE MIXING DESK under story mode's sound (storySound.ts decides what plays; this plays it). Web Audio on the game's one
 * context (lib/star/audioOut.ts), kept small for an iPhone: a place is two to four loops, one gain and one filter each.
 *
 *   places ─ hush ─┐
 *   things ────────┼─ master ─ out          a file that is not there yet, or never comes, is simply not heard
 *   music ── duck ─┘
 */
import { sfxUrl } from "@/lib/star/sfx";
import { LOOP_PAD, STORY_FILES, type Loop } from "@/lib/star/storyMode/soundFiles";
import { takeOf, type Cue, type Layer, type Mix, type Piece } from "@/lib/star/storyMode/sound";

/** What storySound.ts asks for. A test gives its own and writes it down. */
export interface Desk {
  /** The place, from now on: loops that stay go on, the others cross over in this many seconds. */
  mix(m: Mix, over: number): void;
  cue(c: Cue, take: number, pan: number, db?: number): void;
  music(p: Piece | null, over: number): void;
  /** Everything out, at once. */
  cut(): void;
  duck(on: boolean): void;
  hush(on: boolean, over: number): void;
  /** Heard at all: the game's sound switch, a pause, the tab in front. */
  level(on: boolean): void;
  /** The music stops where it is, and goes on from there. */
  freeze(on: boolean): void;
  /** Fetch these, in this order. */
  want(files: string[]): void;
  /** Only these stay unpacked. */
  keep(files: string[]): void;
}

/** Down 8 dB while there are words, down 7 for [slow]. */
const DUCK = 0.4, HUSH = 0.45;
const amp = (db: number) => Math.pow(10, db / 20);
const go = (p: AudioParam, to: number, t: number, over: number) => p.setTargetAtTime(to, t, Math.max(0.004, over / 3));

interface Playing { gain: GainNode; low: BiquadFilterNode; high: BiquadFilterNode | null; src: AudioBufferSourceNode[] }
interface Voice { file: string; src: AudioBufferSourceNode; at: number; from: number; end: number }

export class AudioDesk implements Desk {
  private readonly master: GainNode;
  private readonly places: GainNode;
  private readonly things: GainNode;
  private readonly score: GainNode;
  private want_: Mix = {};
  private readonly on = new Map<Loop, Playing>();
  private piece: { p: Piece; gain: GainNode; voices: Voice[] } | null = null;
  private frozen: { p: Piece; at: { file: string; from: number; wait: number; to: number }[] } | null = null;
  private readonly packed = new Map<string, Promise<ArrayBuffer | null>>();
  private readonly ready = new Map<string, AudioBuffer>();
  private readonly opening = new Map<string, Promise<AudioBuffer | null>>();
  private queue: string[] = [];
  private busy = 0;

  /** `time`: now, on the context's own clock (a recording made faster than life has another: scripts/story-mode/sound). */
  constructor(private readonly ctx: BaseAudioContext, private readonly time: () => number = () => ctx.currentTime, private readonly live = true) {
    const bus = (to: AudioNode, v = 1) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
    this.master = bus(ctx.destination);
    this.places = bus(this.master); this.things = bus(this.master); this.score = bus(this.master);
  }

  // ── files ──
  want(files: string[]) {
    const next = files.filter((f) => !this.packed.has(f));
    this.queue = next.concat(this.queue.filter((f) => next.indexOf(f) < 0));
    this.pump();
  }
  private pump() {
    while (this.busy < 2 && this.queue.length) {
      const f = this.queue.shift()!;
      if (this.packed.has(f)) continue;
      this.busy++;
      void this.fetch(f).then(() => { this.busy--; this.pump(); });
    }
  }
  private fetch(f: string): Promise<ArrayBuffer | null> {
    let p = this.packed.get(f);
    if (!p) {
      p = fetch(sfxUrl(f), { priority: "low" } as RequestInit).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
      this.packed.set(f, p);
      // (a phone that lost its signal may try again later)
      void p.then((d) => { if (!d) this.packed.delete(f); });
    }
    return p;
  }
  /** A file, unpacked. */
  open(f: string): Promise<AudioBuffer | null> {
    const have = this.ready.get(f);
    if (have) return Promise.resolve(have);
    let p = this.opening.get(f);
    if (!p) {
      p = this.fetch(f).then((d) => d && new Promise<AudioBuffer>((ok, no) => {
        const r = this.ctx.decodeAudioData(d.slice(0), ok, no);        // (old Safari only has the callback)
        if (r && typeof r.then === "function") r.then(ok, no);
      })).catch(() => null).then((b) => { this.opening.delete(f); if (b) this.ready.set(f, b); return b || null; });
      this.opening.set(f, p);
    }
    return p;
  }
  keep(files: string[]) {
    const stay = new Set(files);
    this.on.forEach((_, l) => stay.add(`story-${l}`));
    for (const f of Array.from(this.ready.keys())) if (!stay.has(f)) this.ready.delete(f);
    for (const f of files) void this.open(f);
  }

  // ── the place ──
  mix(m: Mix, over: number) {
    const t = this.time();
    this.want_ = m;
    this.on.forEach((p, l) => { if (!m[l]) this.out(l, p, t, over); });
    for (const l of Object.keys(m) as Loop[]) {
      const x = m[l]!, p = this.on.get(l);
      if (p) { this.set(p, x, t, over); continue; }
      const b = this.ready.get(`story-${l}`);
      if (b) this.start(l, b, x, t, over);
      else void this.open(`story-${l}`).then((late) => { const w = this.want_[l]; if (late && w && !this.on.has(l)) this.start(l, late, w, this.time(), Math.max(over, 1.2)); });
    }
  }
  private set(p: Playing, x: Layer, t: number, over: number) {
    go(p.gain.gain, amp(x.db), t, over);
    go(p.low.frequency, x.low ?? 20000, t, over);
    if (p.high) go(p.high.frequency, x.high ?? 10, t, over);
  }
  private start(l: Loop, b: AudioBuffer, x: Layer, t: number, over: number) {
    const c = this.ctx, gain = c.createGain(), low = c.createBiquadFilter(), high = x.high ? c.createBiquadFilter() : null;
    gain.gain.value = 0;
    low.type = "lowpass"; low.frequency.value = x.low ?? 20000; low.Q.value = 0.6;
    if (high) { high.type = "highpass"; high.frequency.value = x.high!; high.Q.value = 0.6; high.connect(low); }
    low.connect(gain); gain.connect(this.places);
    const secs = STORY_FILES[`story-${l}`].secs, first = Math.random() * secs, src: AudioBufferSourceNode[] = [];
    // all round you: the same loop twice, half a round apart, left and right
    for (const side of x.wide && "createStereoPanner" in c ? [-1, 1] : [0]) {
      const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = LOOP_PAD; s.loopEnd = LOOP_PAD + secs;
      let to: AudioNode = high ?? low;
      if (side) { const p = c.createStereoPanner(), half = c.createGain(); p.pan.value = side * 0.6; half.gain.value = 0.71; p.connect(half); half.connect(to); to = p; }
      s.connect(to); s.start(t, LOOP_PAD + (first + (side > 0 ? secs / 2 : 0)) % secs); src.push(s);
    }
    go(gain.gain, amp(x.db), t, over);
    this.on.set(l, { gain, low, high, src });
  }
  private out(l: Loop, p: Playing, t: number, over: number) {
    this.on.delete(l);
    go(p.gain.gain, 0, t, over);
    for (const s of p.src) s.stop(t + over * 2 + 0.05);
    p.src[0].onended = () => { p.gain.disconnect(); };
  }

  // ── things ──
  cue(c: Cue, take: number, pan: number, db = c.db) {
    const b = this.ready.get(c.file);
    if (!b) { void this.open(c.file); return; }                       // (too late is worse than not at all)
    if (this.live && (this.ctx as AudioContext).state !== "running") return;
    const x = this.ctx, t = this.time() + 0.01, s = x.createBufferSource(), g = x.createGain(), part = takeOf(c.file, take);
    s.buffer = b; g.gain.value = amp(db);
    let end: AudioNode = s;
    const through = (n: AudioNode) => { end.connect(n); end = n; };
    for (const [type, f] of [["lowpass", c.low], ["highpass", c.high]] as const) if (f) { const q = x.createBiquadFilter(); q.type = type; q.frequency.value = f; q.Q.value = 0.6; through(q); }
    if (pan && "createStereoPanner" in x) { const p = x.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); through(p); }
    through(g); g.connect(this.things);
    if (part) s.start(t, part.at, part.secs); else s.start(t);
    s.onended = () => g.disconnect();
  }

  // ── music ──
  music(p: Piece | null, over: number) {
    const t = this.time(), was = this.piece;
    this.frozen = null; this.piece = null;
    if (was) { go(was.gain.gain, 0, t, over); for (const v of was.voices) v.src.stop(t + over * 2 + 0.05); }
    if (p) this.begin(p, p.files.map((f) => ({ file: f.file, from: 0, wait: f.at ?? 0, to: f.to ?? Infinity })), over);
  }
  /** `wait`, `to`: seconds from now; `from`: where in the file. */
  private begin(p: Piece, parts: { file: string; from: number; wait: number; to: number }[], over: number) {
    const x = this.ctx, gain = x.createGain(), asked = this.time(), mine = { p, gain, voices: [] as Voice[] };
    let to: AudioNode = gain;
    for (const [type, f] of [["lowpass", p.low], ["highpass", p.high]] as const) if (f) { const q = x.createBiquadFilter(); q.type = type; q.frequency.value = f; q.connect(to); to = q; }
    gain.gain.value = over > 0.05 ? 0 : amp(p.db);
    gain.connect(this.score);
    this.piece = mine;
    // all its files, or none: two halves that start apart are two halves out of time
    void Promise.all(parts.map((f) => this.open(f.file))).then((all) => {
      const t = this.time();
      if (this.piece !== mine || all.some((b) => !b) || t - asked > 4) return;
      if (over > 0.05) go(gain.gain, amp(p.db), t, over);
      parts.forEach((f, i) => {
        const info = STORY_FILES[f.file], loop = !!info?.loop, s = x.createBufferSource(), g = x.createGain(), at = t + f.wait;
        s.buffer = all[i]; s.connect(g); g.connect(to);
        if (loop) { s.loop = true; s.loopStart = LOOP_PAD; s.loopEnd = LOOP_PAD + info.secs; }
        s.start(at, loop ? LOOP_PAD + (f.from % info.secs) : f.from);
        if (Number.isFinite(f.to)) { g.gain.setValueAtTime(1, at); g.gain.setTargetAtTime(0, t + f.to, 0.05); s.stop(t + f.to + 0.5); }
        mine.voices.push({ file: f.file, src: s, at, from: f.from, end: t + f.to });
      });
    });
  }
  freeze(on: boolean) {
    const t = this.time();
    if (on && this.piece && !this.frozen) {
      const { p, voices } = this.piece;
      const at = voices.map((v) => ({ file: v.file, from: v.from + Math.max(0, t - v.at), wait: Math.max(0, v.at - t), to: v.end - t }))
        .filter((v) => v.to > 0 && (STORY_FILES[v.file]?.loop || v.from < (STORY_FILES[v.file]?.secs ?? 0)));
      this.music(null, 0.1);
      this.frozen = { p, at };
    } else if (!on && this.frozen) { const { p, at } = this.frozen; this.frozen = null; if (at.length) this.begin(p, at, 0.4); }
  }

  // ── all of it ──
  cut() {
    const t = this.time();
    this.want_ = {};
    this.on.forEach((p, l) => this.out(l, p, t, 0.02));
    this.music(null, 0.02);
    // whatever is still ringing goes too
    go(this.things.gain, 0, t, 0.02); this.things.gain.setValueAtTime(1, t + 1);
    go(this.places.gain, 1, t + 0.5, 0.1);
  }
  duck(on: boolean) { go(this.score.gain, on ? DUCK : 1, this.time(), on ? 0.5 : 2.6); }
  hush(on: boolean, over: number) { go(this.places.gain, on ? HUSH : 1, this.time(), over); }
  level(on: boolean) { go(this.master.gain, on ? 1 : 0, this.time(), on ? 0.4 : 0.12); }
}

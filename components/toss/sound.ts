/**
 * Every sound in the game. Knocks are picked by what the ball hit and how hard, never the same one
 * twice running, a little higher or lower each time, and placed left or right where you see them.
 * All of ours are made by tools/toss/sounds.py; the net, the groan and the cheer are the site's own.
 */
import { asset } from "./asset";

const OWN = "/mind-the-window/sound/";
/** name → how many versions there are */
const SETS: Record<string, number> = { kick: 3, grass: 3, slab: 3, wood: 3, rim: 3, bin: 3, clay: 3, brick: 2, cloth: 2, tyre: 2, tube: 2, glass: 2, leaf: 2, notch: 2, star: 3 };
const ONES = ["lid", "lidback", "boing", "splash", "box", "bowl", "topple", "whoosh", "three"];
const SITE: Record<string, string> = { net: "/sfx/goal-net.mp3", ooh: "/sfx/crowd-groan.mp3", cheer: "/sfx/crowd-cheer-small.mp3", tap: "/sfx/ui-tap.mp3" };
/** What the ball hit → which set, how loud, how high. */
const ON: Record<string, [string, number, number]> = {
  grass: ["grass", 0.75, 1], soil: ["grass", 0.8, 0.8], slab: ["slab", 0.8, 1], brick: ["brick", 0.95, 1], fence: ["wood", 1, 0.86], shed: ["wood", 1, 0.74], felt: ["wood", 0.7, 0.62], wood: ["wood", 0.8, 1.22], bark: ["wood", 0.8, 0.66],
  plastic: ["bin", 0.95, 1], metal: ["tube", 0.6, 0.8], steel: ["tube", 0.75, 1], rubber: ["tyre", 0.9, 1], clay: ["clay", 0.8, 1], glass: ["glass", 0.8, 1], cloth: ["cloth", 0.85, 1], mat: ["boing", 0.9, 1], net: ["net", 0.55, 1.12], water: ["splash", 0.9, 1], leaf: ["box", 0.85, 1],
};

export interface Bed { file: string; loop: [number, number]; gain: number }
/** A world's own sounds, in sound/<folder>/. `sets`: name → how many versions. `on`: surface → set, loudness, height. `does`: "toy.what" or "what" → name, loudness, height. `loops`: files that run under the rest (their name → loudness). */
export interface Voice { folder: string; sets?: Record<string, number>; ones?: string[]; on?: Record<string, [string, number, number]>; does?: Record<string, [string, number, number?]>; loops?: Record<string, { loop: [number, number]; gain: number }> }

export class Sound {
  private c: AudioContext | null = null; private out: GainNode | null = null; private bufs = new Map<string, { b: AudioBuffer; from: number }>(); private raw = new Map<string, Promise<ArrayBuffer | null>>(); private last = new Map<string, number>(); private birds: { s: AudioBufferSourceNode; g: GainNode } | null = null; private wantBirds = false;
  constructor(public muted: boolean) {}
  /** Fetch the files early; they are only opened once a finger has touched the screen (phones insist). */
  fetch() { const get = (n: string, u: string) => this.raw.set(n, fetch(asset(u)).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null)); for (const [n, k] of Object.entries(SETS)) for (let i = 1; i <= k; i++) get(n + i, `${OWN}${n}${i}.mp3`); for (const n of ONES) get(n, `${OWN}${n}.mp3`); for (const [n, u] of Object.entries(SITE)) get(n, u); }
  /** Call from a touch. */
  wake() {
    if (this.c) { if (this.c.state === "suspended") void this.c.resume(); return; }
    const A = globalThis.AudioContext ?? (globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!A) return;
    const c = (this.c = new A({ latencyHint: "interactive" })); this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : 1; const squash = c.createDynamicsCompressor(); squash.threshold.value = -10; squash.ratio.value = 5; squash.attack.value = 0.002; squash.release.value = 0.12; this.out.connect(squash).connect(c.destination);
    this.raw.forEach((_, n) => this.ready(n));
    if (this.wantBirds) this.evening(true);
  }
  private ready(n: string) { const c = this.c; if (c) void this.raw.get(n)?.then((a) => a && c.decodeAudioData(a.slice(0))).then((b) => { if (b) this.bufs.set(n, { b, from: start(b) }); }).catch(() => undefined); }
  private voice: Voice | null = null;
  /** The sounds of the world you are in now; the last world's are let go. */
  world(v: Voice | null) {
    if (this.voice === v) return; const names = (x: Voice) => [...Object.entries(x.sets ?? {}).flatMap(([n, k]) => Array.from({ length: k }, (_, i) => n + (i + 1))), ...(x.ones ?? []), ...Object.keys(x.loops ?? {})]; this.loops.forEach((l) => l.g.gain.setTargetAtTime(0, this.c!.currentTime, 0.2)); this.loops.forEach((l) => l.s.stop(this.c!.currentTime + 1)); this.loops.clear();
    if (this.voice) for (const n of names(this.voice)) { this.raw.delete(`w:${n}`); this.bufs.delete(`w:${n}`); } this.voice = v; if (v) for (const n of names(v)) { this.raw.set(`w:${n}`, fetch(asset(`${OWN}${v.folder}/${n}.mp3`)).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null)); this.ready(`w:${n}`); }
  }
  /** Something answered the ball: an alarm, a gate, a lamp. */
  does(toy: string, what: string, pan: number) { const d = this.voice?.does, x = d?.[`${toy}.${what}`] ?? d?.[what]; if (x) this.play(x[0], x[1], x[2] ?? 1, pan); }
  private loops = new Map<string, { s: AudioBufferSourceNode; g: GainNode; p: StereoPannerNode | null }>();
  /** How loud one of the world's loops is just now (rain, a bus going by). Call as often as you like. */
  under(n: string, k: number, pan = 0) {
    const c = this.c, L = this.voice?.loops?.[n]; if (!c || !this.out || !L) return; let l = this.loops.get(n); if (!l) { const b = this.bufs.get(`w:${n}`)?.b; if (k < 0.01 || !b) return; const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner ? c.createStereoPanner() : null; s.buffer = b; s.loop = true; s.loopStart = L.loop[0]; s.loopEnd = L.loop[1]; g.gain.value = 0; s.connect(g); if (p) g.connect(p).connect(this.out); else g.connect(this.out); s.start(0, L.loop[0]); this.loops.set(n, (l = { s, g, p })); }
    l.g.gain.setTargetAtTime(k * L.gain, c.currentTime, 0.12); l.p?.pan.setTargetAtTime(Math.max(-0.8, Math.min(0.8, pan)), c.currentTime, 0.1);
  }
  mute(m: boolean) { this.muted = m; if (this.c && this.out) this.out.gain.setTargetAtTime(m ? 0 : 1, this.c.currentTime, 0.02); }
  hush(h: boolean) { if (!this.c) return; void (h ? this.c.suspend() : this.c.resume()); }

  play(name: string, gain = 1, rate = 1, pan = 0, delay = 0) {
    const c = this.c; if (!c || !this.out || this.muted || !(gain >= 0.01) || !(rate > 0 && rate < 20)) return; if (!Number.isFinite(pan)) pan = 0; const own = this.voice?.sets?.[name] ?? (this.voice?.ones?.includes(name) ? 0 : -1); let n = own === 0 ? `w:${name}` : name; const k = own > 0 ? own : own === 0 ? 0 : SETS[name];
    if (k) { let i = 1 + Math.floor(Math.random() * k); if (i === this.last.get(name)) i = (i % k) + 1; this.last.set(name, i); n = (own > 0 ? "w:" : "") + name + i; }
    const x = this.bufs.get(n); if (!x) return; const s = c.createBufferSource(); s.buffer = x.b; s.playbackRate.value = rate; const g = c.createGain(); g.gain.value = gain; s.connect(g);
    if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-0.8, Math.min(0.8, pan)); g.connect(p).connect(this.out); } else g.connect(this.out); s.start(c.currentTime + delay, x.from);
  }
  /** The ball met a surface. `slow`: in slow motion everything drops a little. */
  knock(surf: string, part: string, speed: number, pan: number, slow = 1) {
    let [n, g, r] = this.voice?.on?.[surf] ?? ON[surf] ?? ON.wood; if (part === "rim" && surf === "wood") { n = "rim"; g = 0.9; r = 1; } if (part === "lid") { r = 0.86; g = 1; } if (part === "bowl") { n = "bowl"; g = 0.8; } if (part === "suds") { n = "bowl"; g = 0.9; r = 1.1; }
    this.play(n, g * Math.min(1, Math.max(0.05, (Math.max(0, speed) / 7.5) ** 0.85)), r * (0.96 + Math.random() * 0.08) * (1 - (1 - slow) * 0.16), pan);
  }
  star(i: number) { this.play(`star${i + 1}`, 0.6); }

  /** The sound of being there: the garden's breeze and blackbird, the street's drips. Each world brings its own. */
  bed(b: Bed) { if (this.at?.file === b.file) return; this.hum(false); this.at = b; if (this.wantBirds) this.hum(true); }
  private at: Bed | null = null;
  evening(on: boolean) { this.wantBirds = on; this.hum(on); }
  private hum(on: boolean) {
    const c = this.c, B = this.at; if (!c || !this.out || !B) return;
    if (!on) { const b = this.birds; if (b) { b.g.gain.setTargetAtTime(0, c.currentTime, 0.4); this.birds = null; try { b.s.stop(c.currentTime + 2); } catch { /* it had not started yet */ } } return; } if (this.birds) return;
    const s = c.createBufferSource(), g = c.createGain(); g.gain.value = 0; const me = (this.birds = { s, g }); s.loop = true; s.connect(g).connect(this.out);
    void fetch(asset(`${OWN}${B.file}.mp3`)).then((r) => r.arrayBuffer()).then((a) => c.decodeAudioData(a)).then((b) => { if (this.birds !== me) return; s.buffer = b; s.loopStart = B.loop[0]; s.loopEnd = B.loop[1]; s.start(0, B.loop[0]); g.gain.setTargetAtTime(B.gain, c.currentTime, 0.8); }).catch(() => undefined);
  }
  dispose() { void this.c?.close(); this.c = null; }
}
/** Mp3 files begin with a sliver of silence; a kick must not. */
function start(b: AudioBuffer) { const d = b.getChannelData(0); let m = 0; for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i])); for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > m * 0.04) return Math.max(0, i / b.sampleRate - 0.001); return 0; }

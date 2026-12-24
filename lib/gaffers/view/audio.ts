/**
 * lib/gaffers/view/audio.ts — everything you hear in Gaffers (Leo, 24 Dec 2026).
 * Master ← music (← duck) / effects / crowd / menu. Files are made by
 * tools/gaffers/music.py and sfx.py; the crowd and whistles are the site's own.
 */
import { CARDS, type CardId } from "../cards";
import { HALF_W, unitById, type Ev, type Match, type Side } from "../sim";

const ROOT = (process.env.NEXT_PUBLIC_ASSET_BASE ?? "") + "/gaffers/sound/", SFX = (process.env.NEXT_PUBLIC_ASSET_BASE ?? "") + "/sfx/";
const BAR = 240 / 126, PAD = 0.5;
const CLIPS = { cheer: "crowd-cheer-stadium", ooh: "crowd-cheer-small", groan: "crowd-groan", crowd: "match-crowd", whistle: "whistle-start", full: "whistle-full" } as const;
const TUNES = ["match-1", "match-2", "match-3", "menu", "goal", "conceded", "win", "lose", "kickoff", "press"] as const;
type Tune = (typeof TUNES)[number];
interface Say { vol?: number; rate?: number; pan?: number; at?: number; bus?: "fx" | "ui" }

export class Sound {
  private ctx: AudioContext | null = null;
  private g!: Record<"master" | "music" | "duck" | "fx" | "crowd" | "ui", GainNode>;
  private bufs = new Map<string, AudioBuffer>();
  private map: Record<string, [number, number]> = {};
  private loops: { src: AudioBufferSourceNode[]; gains: GainNode[]; name: "match" | "menu" } | null = null;
  private crowd: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
  private last = new Map<string, number>();
  private live = 0; private want: "match" | "menu" | null = null; private layers = [0, 0, 0]; private started = 0;
  private on = { sound: true, music: true };
  private loading: Promise<void> | null = null;

  /** Call from a tap: browsers keep sound shut until then. Safe to call every time. */
  unlock() {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const A = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!A) return;
      try { this.ctx = new A({ latencyHint: "interactive" }); } catch { return; }
      const c = this.ctx, mk = (to: AudioNode, v = 1) => { const n = c.createGain(); n.gain.value = v; n.connect(to); return n; };
      const lim = c.createDynamicsCompressor(); lim.threshold.value = -5; lim.knee.value = 3; lim.ratio.value = 14; lim.attack.value = 0.002; lim.release.value = 0.14; lim.connect(c.destination);
      const master = mk(lim, 1.45), music = mk(master, 0.62); this.g = { master, music, duck: mk(music), fx: mk(master, 0.9), crowd: mk(master, 0.5), ui: mk(master, 0.8) };
      this.apply(0); void this.load();
      document.addEventListener("visibilitychange", this.sleep);
    }
    if (this.ctx.state !== "running" && !document.hidden) void this.ctx.resume().catch(() => {});
  }
  private sleep = () => { if (!this.ctx) return; if (document.hidden) void this.ctx.suspend().catch(() => {}); else void this.ctx.resume().catch(() => {}); };
  private async get(url: string): Promise<AudioBuffer | null> { try { const r = await fetch(url); if (!r.ok) return null; return await this.ctx!.decodeAudioData(await r.arrayBuffer()); } catch { return null; } }
  /** Effects first, then music: the game never waits for either. */
  private load() {
    return (this.loading ??= (async () => {
      const [m, fx] = await Promise.all([fetch(ROOT + "fx.json").then((r) => (r.ok ? r.json() : {})).catch(() => ({})), this.get(ROOT + "fx.mp3")]); this.map = m; if (fx) this.bufs.set("fx", fx);
      await Promise.all((Object.keys(CLIPS) as (keyof typeof CLIPS)[]).map(async (k) => { const b = await this.get(SFX + CLIPS[k] + ".mp3"); if (b) this.bufs.set(k, b); }));
      await Promise.all(TUNES.map(async (k) => { const b = await this.get(ROOT + "m-" + k + ".mp3"); if (b) this.bufs.set("m-" + k, b); }));
      if (this.want) this.music(this.want);
    })());
  }
  set(o: { sound: boolean; music: boolean }) { this.on = { ...o }; this.apply(0.06); }
  private apply(t: number) { if (!this.ctx) return; const n = this.ctx.currentTime, s = this.on.sound ? 1 : 0; this.g.music.gain.setTargetAtTime(this.on.music ? 0.62 : 0, n, t || 0.001); for (const [k, v] of [["fx", 0.9], ["crowd", 0.5], ["ui", 0.8]] as const) this.g[k].gain.setTargetAtTime(v * s, n, t || 0.001); }

  /** One effect. The same one twice within 45 ms is one sound, not a louder one. */
  play(name: string, o: Say = {}) {
    const c = this.ctx; if (!c || c.state !== "running" || !this.on.sound) return; const cut = this.map[name], whole = cut ? undefined : this.bufs.get(name), b = cut ? this.bufs.get("fx") : whole; if (!b || this.live > 22) return;
    const now = c.currentTime + (o.at ?? 0); if (now - (this.last.get(name) ?? -9) < 0.045) return; this.last.set(name, now);
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = (o.rate ?? 1) * (o.bus === "ui" ? 1 : 0.95 + Math.random() * 0.1); g.gain.value = (o.vol ?? 1) * (o.bus === "ui" ? 1 : 0.88 + Math.random() * 0.16);
    let out: AudioNode = g; if (o.pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-0.6, Math.min(0.6, o.pan)); g.connect(p); out = p; }
    s.connect(g); out.connect(this.g[o.bus ?? "fx"]); this.live++; s.onended = () => { this.live--; g.disconnect(); if (out !== g) out.disconnect(); };
    if (cut) s.start(now, cut[0], cut[1] + 0.03); else s.start(now);
  }
  ui(name: string, vol = 1, rate = 1) { this.unlock(); this.play(name, { bus: "ui", vol, rate }); }
  /** What a player shouts when you send him on. */
  bark(card: CardId, pan = 0, vol = 1) { if (CARDS[card].stats.kind === "player" && this.map["v-" + card]) this.play("v-" + card, { vol, pan, at: 0.03 }); }

  /** A short tune over the top; the loop steps back for it. */
  sting(name: Tune, vol = 1) { const c = this.ctx, b = this.bufs.get("m-" + name); if (!c || !b || c.state !== "running" || !this.on.music) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = vol; s.connect(g); g.connect(this.g.music); s.start(); s.onended = () => g.disconnect(); this.duck(0.12, b.duration - 0.7); }
  duck(to: number, secs: number) { if (!this.ctx) return; const g = this.g.duck.gain, n = this.ctx.currentTime; g.cancelScheduledValues(n); g.setTargetAtTime(to, n, 0.03); g.setTargetAtTime(1, n + Math.max(0.1, secs), 0.35); }

  music(name: "match" | "menu" | null) {
    this.want = name; const c = this.ctx; if (!c) return; if (this.loops?.name === name) return;
    if (this.loops) { const o = this.loops, n = c.currentTime; for (const g of o.gains) { g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0, n, 0.12); } for (const s of o.src) s.stop(n + 0.7); this.loops = null; }
    if (!name) return; const bufs = (name === "match" ? ["m-match-1", "m-match-2", "m-match-3"] : ["m-menu"]).map((k) => this.bufs.get(k)); if (bufs.some((b) => !b)) return;
    const len = name === "match" ? 16 * BAR : 16 * 2.4, at = c.currentTime + 0.08; this.started = at; const L = { src: [] as AudioBufferSourceNode[], gains: [] as GainNode[], name };
    bufs.forEach((b, i) => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = b!; s.loop = true; s.loopStart = PAD; s.loopEnd = PAD + len; g.gain.value = name === "menu" ? 1.5 : this.layers[i]; s.connect(g); g.connect(this.g.duck); s.start(at, PAD); L.src.push(s); L.gains.push(g); }); this.loops = L;
  }
  /** How busy the band is: 0 drums and bass, 1 the tune, 2 everything. Changes on the next bar line. */
  heat(level: 0 | 1 | 2) { const w = [1, level > 0 ? 1 : 0, level > 1 ? 1 : 0]; if (w.every((v, i) => v === this.layers[i])) return; this.layers = w; const c = this.ctx, L = this.loops; if (!c || !L || L.name !== "match") return; const n = c.currentTime, next = this.started + Math.ceil((n - this.started + 0.05) / BAR) * BAR; L.gains.forEach((g, i) => { g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(w[i], w[i] ? next : n, w[i] ? 0.03 : 0.3); }); }

  crowdOn(on: boolean) {
    const c = this.ctx; if (!c) return; if (!on) { if (this.crowd) { this.crowd.gain.gain.setTargetAtTime(0, c.currentTime, 0.3); this.crowd.src.stop(c.currentTime + 1.5); this.crowd = null; } return; } const b = this.bufs.get("crowd"); if (this.crowd || !b) return;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopStart = 0.06; s.loopEnd = b.duration - 0.06; g.gain.value = 0; g.gain.setTargetAtTime(0.35, c.currentTime, 0.6); s.connect(g); g.connect(this.g.crowd); s.start(); this.crowd = { src: s, gain: g };
  }
  /** 0..1: how near somebody is to scoring. */
  excite(v: number) { this.crowdOn(true); if (this.crowd && this.ctx) this.crowd.gain.gain.setTargetAtTime(0.3 + v * 0.75, this.ctx.currentTime, 0.4); }

  /** Match events, as `me` hears them. */
  event(e: Ev, m: Match, me: Side) {
    const f = me === 0 ? 1 : -1, P = (x: number) => ((x * f) / HALF_W) * 0.5, any = (k: string, n: number) => k + (1 + Math.floor(Math.random() * n));
    switch (e.e) {
      case "deploy": this.play("place", { pan: P(e.x), vol: e.side === me ? 1 : 0.7 }); if (unitById(m, e.id)) this.bark(e.card, P(e.x), e.side === me ? 1 : 0.65); break;
      case "land": { const u = unitById(m, e.id); if (u) this.play(u.s.role === "static" ? "machine" : u.s.radius > 0.6 ? "landbig" : "land", { pan: P(u.x), vol: u.s.count > 1 ? 0.6 : 1, rate: u.s.count > 1 ? 1.25 : 1 }); break; }
      case "tactic": { const w = { hoof: "shot", booking: "booking", flare: "flare", crunch: "crunch", roar: "ooh", bottles: "splash" }[e.card as string]; if (w) this.play(w, { pan: P(e.x), at: e.card === "crunch" ? 0.12 : 0 }); if (e.card === "roar") this.play("levelup", { vol: 0.5, pan: P(e.x) }); break; }
      case "tackle": this.play(e.won ? "won" : any("tackle", 3), { pan: P(e.x), rate: e.dmg > 160 ? 0.78 : e.dmg < 60 ? 1.2 : 1, vol: e.won ? 1 : 0.75 }); if (e.won && Math.random() < 0.35) this.play("v-ouch", { pan: P(e.x), vol: 0.7, at: 0.06, rate: 0.85 + Math.random() * 0.35 }); break;
      case "nutmeg": this.play("nutmeg", { pan: P(e.x) }); this.play("ooh", { vol: 0.45 }); break;
      case "throw": this.play("throw", { vol: 0.8 }); break;
      case "hit": this.play("hit", { pan: P(e.x) }); break;
      case "down": this.play("down", { pan: P(e.x) }); break;
      case "pickup": this.play("touch", { vol: 0.8 }); break;
      case "pass": this.play(any("kick", 2), { vol: 0.8 }); break;
      case "shot": this.play("shot", { pan: P(e.x), rate: 1.15 - Math.min(0.35, e.pow / 1100) }); this.excite(1); break;
      case "block": this.play("block", { pan: P(e.x) }); break;
      case "save": this.play(e.held ? "save" : "parry", { pan: P(e.x) }); this.play("v-keeper", { vol: 0.7, at: 0.05 }); this.play(e.side === me ? "ooh" : "groan", { vol: 0.5, at: 0.1 }); break;
      case "throwout": this.play("throw"); break;
      case "wall": if (e.v > 4) this.play("wall", { pan: P(e.x), vol: Math.min(1, e.v / 14) }); break;
      case "heal": this.play("heal", { vol: 0.35 }); break;
      case "stun": this.play("boing", { vol: 0.5 }); break;
      case "goal": this.play("net", { pan: P(e.x) }); this.play("post", { vol: 0.12 }); if (e.side === me) { this.play("cheer", { vol: 1 }); this.sting("goal"); } else { this.play("groan", { vol: 1 }); this.play("cheer", { vol: 0.25, at: 0.3 }); this.sting("conceded"); } break;
      case "phase": if (e.what === "kickoff") this.play("whistle", { vol: 0.8 }); if (e.what === "press" || e.what === "extra" || e.what === "triple") { this.sting("press"); if (e.what === "extra") this.play("whistle", { vol: 0.8 }); } if (e.what === "end") this.play("full", { vol: 0.9 }); break;
    }
  }
  /** Leaving the game: shut everything. */
  close() { document.removeEventListener("visibilitychange", this.sleep); const c = this.ctx; this.ctx = null; this.loops = null; this.crowd = null; this.loading = null; this.bufs.clear(); void c?.close().catch(() => {}); }
}

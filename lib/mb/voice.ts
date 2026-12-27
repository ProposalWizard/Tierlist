/**
 * lib/mb/voice.ts — talking to each other, through the characters (Leo, 25 Dec
 * 2026; made to last, 26 Dec). The voice goes straight from one device to the
 * other; the room's line is only used to set the call up and mend it.
 *
 * Why it used to cut out, and what stops it now:
 *  - the room's line blinked, and the call was hung up with it → the call is
 *    only ended by a different friend, or by leaving;
 *  - a phone changed between wifi and signal → the same call finds a new way
 *    (ICE restart), nothing is thrown away;
 *  - the phone took the microphone back (a call, headphones, Siri) → the mic is
 *    fetched again by itself, as long as you left it on;
 *  - the phone paused the game's sound → it is woken, and until it wakes the
 *    voice plays plain instead of not at all.
 *  - the network would not carry a direct call at all, or kept dropping it
 *    (many homes and most mobile networks) → THE SECOND ROUTE (26 Dec, round 7):
 *    whenever the friend says "I am not getting your sound", the voice also
 *    goes in small packets down the room's own line (`relay.ts`), until the
 *    direct call works again. Nobody waits for a mend in silence.
 * Every second or two each side tells the other "my mic is on" and "I am getting
 * your sound", so a call that looks fine but carries nothing is noticed.
 *
 * One call for each friend, one microphone for all of them (up to three calls).
 * The device with the lower id makes the call. The other asks for it.
 * The second route is only for two players: with three or four the room's line
 * has no room for sound beside the game.
 */
import { Ear, Mouth, type Au } from "./relay";
import type { Air } from "./sim";
export type Mic = "off" | "asking" | "on" | "blocked";
interface Line { /** 0 makes the call */ me: 0 | 1; id: string; /** still in the room */ here(): boolean; voice(d: unknown): void }
type Msg = { t: "hi"; s: number; bad?: boolean } | { t: "offer" | "answer"; n: number; r: number; sdp: string } | { t: "st"; mic: boolean; got: boolean } | Au;
const ICE = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }, { urls: "stun:stun.cloudflare.com:3478" }];
/** What somebody sounds like from `far` tiles away, by where each of the two is. Pure, so it can be tested. */
export function ear(far: number, off: boolean, puff: boolean, me: Air = "open", pal: Air = "open") {
  const k = Math.min(1, Math.max(0, (far - 6) / 16) * 0.8 + (off ? 0.2 : 0)), wet = me === "water" || pal === "water", both = me === "water" && pal === "water", is = (a: Air) => me === a || pal === a;
  const e = { /** clear sound */ dry: puff ? 0.75 * (1 - k * 0.6) : 1 - k * 0.74, echo: puff ? 0.12 + k * 0.2 : k * 0.5, cut: puff ? 850 - k * 350 : 14000 * Math.pow(0.05, k), wobble: puff ? 0.0024 : 0, /** thin, like shouting across a sky */ low: 90, /** how much the wind blows it about */ gust: 0, q: puff ? 5 : 0.7 };
  if (is("cave")) e.echo = Math.min(0.62, e.echo + 0.26); if (is("high")) { e.low = 420; e.gust = 0.22; e.echo += 0.06; } if (is("rain")) { e.gust = Math.max(e.gust, 0.14); e.cut = Math.min(e.cut, 6500); } if (is("storm")) { e.gust = 0.5; e.low = Math.max(e.low, 260); e.cut = Math.min(e.cut, 4800); } if (is("fire")) { e.cut = Math.min(e.cut, 7000); e.wobble = Math.max(e.wobble, 0.0005); }
  if (wet) { e.cut = Math.min(e.cut, both ? 1300 : 620); e.wobble = both ? 0.0014 : 0.0021; e.q = 3.4; e.low = 90; e.gust = 0; e.echo = Math.max(e.echo, 0.2); e.dry *= 0.95; } return e;
}
interface Graph { inp: GainNode; lp: BiquadFilterNode; hp: BiquadFilterNode; dry: GainNode; wet: GainNode; pan: StereoPannerNode; lfo: GainNode; gust: GainNode; an: AnalyserNode; all: AudioNode[]; osc: OscillatorNode[] }
/** The microphone, once, for every call. */
class Mike {
  mic: Mic = "off"; mine = 0; track: MediaStreamTrack | null = null; mics = 0; sent = 0; mouth = new Mouth((m) => { this.sent++; this.say(m); }); /** a new microphone, or none */ onTrack: (t: MediaStreamTrack | null) => Promise<unknown> = async () => {}; onChange: () => void = () => {};
  private an: AnalyserNode | null = null; private src: MediaStreamAudioSourceNode | null = null; private fetching = false; private fetchedAt = 0; private ended = false; private buf = new Float32Array(512);
  constructor(private ctx: () => AudioContext | null, private say: (m: Au) => void) { navigator.mediaDevices?.addEventListener?.("devicechange", this.moved); }
  private moved = () => { setTimeout(() => { if (this.mic === "on" && (!this.track || this.track.readyState === "ended" || this.track.muted)) void this.fetch(); }, 700); };
  /** On or off. Must come from a tap, so the browser may ask. */
  async toggle() {
    if (this.mic === "on") { this.mic = "off"; this.mouth.stop(); this.dropMic(); void this.onTrack(null); this.onChange(); return; }
    if (this.mic === "asking") return; this.mic = "asking"; this.onChange(); this.mic = (await this.fetch(true)) ? "on" : "blocked"; this.onChange();
  }
  private dropMic() { const t = this.track; this.track = null; if (t) { t.onended = t.onmute = null; t.stop(); } this.src?.disconnect(); this.src = null; this.an = null; this.mine = 0; }
  /** Get the microphone, or get it back. */
  async fetch(first = false): Promise<boolean> {
    if (this.fetching) return false; this.fetching = true; this.fetchedAt = Date.now();
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); if (this.ended || (!first && this.mic !== "on")) { s.getTracks().forEach((t) => t.stop()); return false; }
      this.dropMic(); const t = (this.track = s.getAudioTracks()[0]); this.mics++; t.onended = () => { if (this.mic === "on" && t === this.track) void this.fetch(); }; t.onmute = () => { setTimeout(() => { if (t === this.track && t.muted && this.mic === "on" && !document.hidden) void this.fetch(); }, 1500); };
      const c = this.ctx(); if (c) { this.src = c.createMediaStreamSource(s); this.an = c.createAnalyser(); this.an.fftSize = 512; this.src.connect(this.an); void this.mouth.start(c, this.src); } await this.onTrack(t); return true;
    } catch { return false; } finally { this.fetching = false; }
  }
  /** Lost it? Fetch it again, but not over and over. */
  mend() { if (this.mic === "on" && (!this.track || this.track.readyState === "ended") && Date.now() - this.fetchedAt > 4000) void this.fetch(); }
  hear() { let s = 0; if (this.an) { this.an.getFloatTimeDomainData(this.buf); for (let i = 0; i < this.buf.length; i++) s += this.buf[i] * this.buf[i]; } this.mine = Math.min(1, Math.max(0, (Math.sqrt(s / this.buf.length) - 0.012) * 9)); }
  end() { this.ended = true; this.mouth.stop(); this.dropMic(); navigator.mediaDevices?.removeEventListener?.("devicechange", this.moved); }
}
/** Everybody you talk to. The screens and the engine only know this one. */
export class Voice {
  private calls = new Map<string, Call>(); private gone = new Map<string, number>(); private mike: Mike; private timer: ReturnType<typeof setInterval>; onChange: () => void = () => {}; /** for tests: never let the direct call work */ static block = false;
  constructor(private line: { id: string; pals: { id: string }[]; voice(d: unknown, to?: string): void }, private ctx: () => AudioContext | null) {
    this.mike = new Mike(ctx, (m) => { const a = this.all; if (a.length === 1) a[0].say(m); }); this.mike.onTrack = (t) => Promise.all(this.all.map((c) => c.track(t))); this.mike.onChange = () => { for (const c of this.all) c.mic(); this.route(); this.onChange(); }; this.timer = setInterval(this.keep, 1000);
  }
  private get all() { return Array.from(this.calls.values()); }
  /** A call for everybody who is here; one who has been gone for a while is hung up. */
  private keep = () => { const n = Date.now(); for (const p of this.line.pals) { this.gone.delete(p.id); this.of(p.id); } for (const [id, c] of Array.from(this.calls)) { if (this.line.pals.some((p) => p.id === id)) continue; const t = this.gone.get(id) ?? n; this.gone.set(id, t); if (n - t > 15_000 || this.calls.size > 3) { c.end(); this.calls.delete(id); this.gone.delete(id); this.onChange(); } } this.mike.mend(); this.route(); };
  private of(id: string) { let c = this.calls.get(id); if (!c) { const line = this.line; c = new Call({ me: line.id < id ? 0 : 1, id, here: () => line.pals.some((p) => p.id === id), voice: (d) => line.voice(d, id) }, this.mike, this.ctx); this.calls.set(id, c); c.onChange = () => { this.route(); this.onChange(); }; } return c; }
  private route() { const a = this.all; this.mike.mouth.on = this.mike.mic === "on" && a.length === 1 && a[0].needs; }
  hear = (d: unknown, from?: string) => (from ? this.of(from).hear(d) : undefined);
  toggle() { return this.mike.toggle(); }
  get mic() { return this.mike.mic; } /** somebody can be heard */ get live() { return this.all.some((c) => c.live); } get palMic() { return this.all.some((c) => c.palMic); } /** set up once, and being mended now */ get mending() { return this.all.some((c) => c.mending); } /** loudness now, 0 to 1 */ get mine() { return this.mike.mine; } get theirs() { return this.all.reduce((a, c) => Math.max(a, c.theirs), 0); }
  /** How loud this friend is. */ loud(id: string) { return this.calls.get(id)?.theirs ?? 0; }
  /** What happened, for tests. */ get log() { return this.all.reduce((a, c) => ({ ...a, calls: a.calls + c.log.calls, restarts: a.restarts + c.log.restarts, plain: a.plain + c.log.plain, heard: a.heard + c.log.heard }), { calls: 0, restarts: 0, plain: 0, heard: 0, mics: this.mike.mics, sent: this.mike.sent }); }
  /** Every frame, for each friend. `side` -1 left to 1 right. */
  place(id: string, far: number, side: number, off: boolean, puff: boolean, me: Air = "open", pal: Air = "open") { this.calls.get(id)?.place(far, side, off, puff, me, pal); }
  frame() { this.mike.hear(); }
  /** For tests only: break things the way phones do. */
  hurt(what: "net" | "mic" | "sound") { if (what === "mic") { const t = this.mike.track; t?.stop(); t?.dispatchEvent(new Event("ended")); } else if (what === "sound") void this.ctx()?.suspend(); else for (const c of this.all) c.cut(); }
  end() { clearInterval(this.timer); this.mike.end(); for (const c of this.all) c.end(); this.calls.clear(); }
}
/** One friend on the line. */
class Call {
  /** the friend can be heard */ live = false; /** the friend's mic is on */ palMic = false; /** set up once, and being mended now */ mending = false; /** loudness now, 0 to 1 */ theirs = 0; /** they do not get our sound straight */ needs = false; onChange: () => void = () => {}; /** what happened, for tests */ log = { calls: 0, restarts: 0, plain: 0, heard: 0 };
  private ear2 = new Ear(); private palGot = false; private palTold = 0; private direct = 0;
  private pc: RTCPeerConnection | null = null; private n = 0; private round = 0; private session = Math.floor(Math.random() * 1e9); private palSession = 0; private wants = false; private timer: ReturnType<typeof setInterval>; private out: Msg | null = null; private g: Graph | null = null; private stream: MediaStream | null = null; private el: HTMLAudioElement | null = null; private buf = new Float32Array(512); private deaf = 0; private lost = 0; private tries = 0; private ended = false; private got = 0; private nothing = 0; private unheard = 0; private busy = false;
  constructor(private line: Line, private mike: Mike, private ctx: () => AudioContext | null) { this.timer = setInterval(() => void this.watch(), 1000); if (mike.mic === "on") this.wants = true; document.addEventListener("visibilitychange", this.back); window.addEventListener("online", this.back); window.addEventListener("pointerdown", this.touch, true); window.addEventListener("keydown", this.touch, true); }
  private touch = () => { if (this.pc) this.awake(); };
  private back = () => { if (!document.hidden) { this.awake(); void this.watch(); } };
  /** The microphone was turned on or off. */
  mic() { if (this.mike.mic === "on" || this.mike.mic === "blocked") this.wants = true; this.tell(); if (this.wants) void this.watch(); }
  async track(t: MediaStreamTrack | null) { await this.sender()?.replaceTrack(t).catch(() => {}); }
  say(m: Au) { this.line.voice(m); }
  cut() { this.pc?.close(); }
  private sender() { return this.pc?.getTransceivers()[0]?.sender ?? null; }
  /** Is the direct call bringing sound right now? */
  private flowing() { return this.pc?.connectionState === "connected" && this.direct > 0 && this.nothing === 0; }
  private tell() { if (this.line.here()) this.line.voice({ t: "st", mic: this.mike.mic === "on", got: this.flowing() } satisfies Msg); }
  /** Send by the second route until the friend says the first one works. */
  private route() { this.needs = this.line.here() && !(this.palGot && Date.now() - this.palTold < 5000 && this.pc?.connectionState === "connected"); this.live = this.flowing() || this.ear2.fresh(); this.ear2.direct = this.flowing(); }
  /** Sound asleep on this device? Wake it, and never leave the friend unheard meanwhile. */
  private awake() { const c = this.ctx(), el = this.el; if (c && c.state !== "running" && c.state !== "closed") void c.resume().catch(() => {}); if (el) { this.plain(!c || c.state !== "running" || this.deaf > 2); if (el.paused) void el.play().catch(() => {}); } }
  private plain(on: boolean) { if (this.el && this.el.muted === on) { this.el.muted = !on; if (on) this.log.plain++; } }
  /** Every two seconds: is the call up, does it carry sound both ways, and if not, whose turn is it? */
  private async watch() {
    if (this.ended || this.busy) return; this.busy = true; try { await this.look(); } finally { this.busy = false; }
  }
  private async look() {
    const id = this.line.here(), was = this.live; this.route(); if (was !== this.live) { this.mending = was; this.onChange(); } if (this.g) this.awake();
    const pc = this.pc, st = pc?.connectionState; if (pc && st === "connected") {
      this.lost = this.tries = 0; this.out = null; let packets = 0, loud = 0; (await pc.getStats()).forEach((r: { type: string; packetsReceived?: number; audioLevel?: number }) => { if (r.type === "inbound-rtp") { packets += r.packetsReceived ?? 0; loud = Math.max(loud, r.audioLevel ?? 0); } }); if (pc !== this.pc) return;
      this.nothing = this.palMic && packets <= this.got ? this.nothing + 1 : 0; if (packets > this.got) this.direct++; this.got = packets; this.route(); if (loud > 0.02 && this.level(this.g?.an ?? null) < 0.0005) { if (++this.deaf === 2 && this.stream) this.wire(this.stream, 2); } else if (this.level(this.g?.an ?? null) > 0.0005) this.deaf = 0; this.awake(); this.tell();
      if (this.nothing > 6) { this.nothing = 1; this.ask(); } return;
    }
    if (id) this.tell(); if (!id || (!this.wants && this.mike.mic !== "on")) return; this.lost++;
    if (!pc) { if (this.line.me === 1) this.line.voice({ t: "hi", s: this.session }); else await this.call(); return; }
    if (this.out) this.line.voice(this.out); if (st === "failed" || st === "closed" || (st === "disconnected" && this.lost > 1) || this.lost > 5) { this.lost = 0; this.ask(); }
  }
  /** Mend the call. Barry cannot, so he asks. */
  private ask() { if (this.line.me === 1 && this.pc && (this.pc.connectionState === "closed" || ++this.tries > 3)) { this.drop(); this.wants = true; this.line.voice({ t: "hi", s: this.session }); } else if (this.line.me === 1) this.line.voice({ t: "hi", s: this.session, bad: true }); else void this.mend(); }
  private async mend() { const pc = this.pc; if (!pc || pc.connectionState === "closed" || ++this.tries > 3) { this.drop(); this.wants = true; await this.call(); return; } this.log.restarts++; this.round++; try { if (pc.signalingState === "have-local-offer") await pc.setLocalDescription({ type: "rollback" }); await this.offer(pc, true); } catch { this.drop(); this.wants = true; } }
  private make() {
    const pc = (this.pc = new RTCPeerConnection({ iceServers: ICE, ...(Voice.block ? { iceTransportPolicy: "relay" as const } : {}) })); this.lost = 0; this.log.calls++; pc.ontrack = (e) => { if (pc === this.pc) this.wire(e.streams[0] ?? new MediaStream([e.track])); };
    pc.onconnectionstatechange = () => { if (pc !== this.pc) return; const up = pc.connectionState === "connected"; if (up) { this.mending = false; this.got = this.nothing = this.direct = 0; this.route(); this.awake(); this.tell(); } else if (this.direct) { this.mending = !this.ear2.fresh(); this.direct = 0; this.palGot = false; this.route(); this.tell(); if (pc.connectionState === "failed") { this.lost = 0; this.ask(); } } this.onChange(); }; return pc;
  }
  /** The description is sent whole, once the ways to reach this device are known. */
  private async whole(pc: RTCPeerConnection) { if (pc.iceGatheringState !== "complete") await new Promise<void>((ok) => { const t = setTimeout(ok, 1500); pc.addEventListener("icegatheringstatechange", () => { if (pc.iceGatheringState === "complete") { clearTimeout(t); ok(); } }); }); return pc.localDescription!.sdp; }
  private async offer(pc: RTCPeerConnection, again: boolean) { await pc.setLocalDescription(await pc.createOffer({ iceRestart: again })); const sdp = await this.whole(pc); if (pc !== this.pc) return; this.out = { t: "offer", n: this.n, r: this.round, sdp }; this.line.voice(this.out); }
  private async call() { const pc = this.make(); this.n = Date.now(); this.round = 0; this.wants = true; try { const tr = pc.addTransceiver("audio", { direction: "sendrecv" }); if (this.mike.track) await tr.sender.replaceTrack(this.mike.track); await this.offer(pc, false); } catch { this.drop(); this.wants = true; } }
  hear = async (d: unknown) => {
    const m = d as Msg; if (!m || typeof m !== "object" || this.ended) return;
    try {
      if (m.t === "au") { if (this.ended) return; if (!this.g && this.ctx()) this.wire(null); if (this.g) { this.log.heard++; if (!this.palMic) { this.palMic = true; this.onChange(); } const was = this.live; this.ear2.take(m, this.g.lp.context as AudioContext, this.g.inp); this.route(); if (!was && this.live) { this.mending = false; this.awake(); this.onChange(); } } return; }
      if (m.t === "st") { this.palGot = !!m.got; this.palTold = Date.now(); this.route(); if (this.palMic !== !!m.mic) { this.palMic = !!m.mic; this.onChange(); } this.unheard = this.mike.mic === "on" && !m.got && this.pc?.connectionState === "connected" ? this.unheard + 1 : 0; if (this.unheard === 2) void this.mike.fetch(); else if (this.unheard > 9) { this.unheard = 0; this.ask(); } return; }
      if (m.t === "hi" && this.line.me === 0) { this.wants = true; const fresh = m.s !== this.palSession; this.palSession = m.s; if (!this.pc || (fresh && this.pc.connectionState !== "new")) { if (this.pc) this.drop(); this.wants = true; await this.call(); } else if (this.out) this.line.voice(this.out); else if (m.bad || this.pc.connectionState !== "connected") await this.mend(); }
      else if (m.t === "offer" && this.line.me === 1 && typeof m.sdp === "string" && m.sdp.length < 20000) {
        if (m.n === this.n && m.r === this.round && this.pc) { if (this.out) this.line.voice(this.out); return; } const same = m.n === this.n && this.pc && this.pc.connectionState !== "closed"; if (!same) this.drop(); this.n = m.n; this.round = m.r; this.wants = true; const pc = same ? this.pc! : this.make(); this.out = null;
        await pc.setRemoteDescription({ type: "offer", sdp: m.sdp }); const tr = pc.getTransceivers()[0]; tr.direction = "sendrecv"; if (this.mike.track && tr.sender.track !== this.mike.track) await tr.sender.replaceTrack(this.mike.track); await pc.setLocalDescription(await pc.createAnswer()); const sdp = await this.whole(pc); if (pc !== this.pc || this.round !== m.r) return; this.out = { t: "answer", n: m.n, r: m.r, sdp }; this.line.voice(this.out);
      } else if (m.t === "answer" && this.line.me === 0 && m.n === this.n && m.r === this.round && this.pc?.signalingState === "have-local-offer" && typeof m.sdp === "string" && m.sdp.length < 20000) { this.out = null; await this.pc.setRemoteDescription({ type: "answer", sdp: m.sdp }); }
    } catch { this.drop(); this.wants = true; }
  };
  private wire(s: MediaStream | null, deaf = 0) {
    this.unwire(); this.deaf = deaf; this.stream = s; if (s) { const el = (this.el = new Audio()); el.srcObject = s; el.muted = true; el.setAttribute("playsinline", ""); void el.play().catch(() => {}); } const c = this.ctx(); if (!c) { if (this.el) this.el.muted = false; return; } // the silent player keeps some phones' sound flowing
    c.onstatechange = () => { this.awake(); };
    const src = c.createGain(), media = s ? c.createMediaStreamSource(s) : null, an = c.createAnalyser(), hp = c.createBiquadFilter(), lp = c.createBiquadFilter(), vib = c.createDelay(0.05), blow = c.createGain(), dry = c.createGain(), ec = c.createDelay(0.5), fb = c.createGain(), wet = c.createGain(), pan = c.createStereoPanner(), lift = c.createGain(), osc = c.createOscillator(), lfo = c.createGain(), wind = c.createOscillator(), wind2 = c.createOscillator(), gust = c.createGain(); an.fftSize = 512; hp.type = "highpass"; hp.frequency.value = 90; lp.type = "lowpass"; vib.delayTime.value = 0.008; ec.delayTime.value = 0.21; fb.gain.value = 0.42; wet.gain.value = 0; lift.gain.value = 1.5; osc.frequency.value = 5.2; lfo.gain.value = 0; wind.frequency.value = 0.63; wind2.frequency.value = 1.71; gust.gain.value = 0; blow.gain.value = 1;
    media?.connect(src); src.connect(an); src.connect(hp); hp.connect(lp); lp.connect(vib); vib.connect(blow); blow.connect(dry); dry.connect(pan); vib.connect(ec); ec.connect(fb); fb.connect(ec); ec.connect(wet); wet.connect(pan); pan.connect(lift); lift.connect(c.destination); osc.connect(lfo); lfo.connect(vib.delayTime); wind.connect(gust); wind2.connect(gust); gust.connect(blow.gain); for (const o of [osc, wind, wind2]) o.start(); this.g = { inp: src, lp, hp, dry, wet, pan, lfo, gust, an, osc: [osc, wind, wind2], all: [...(media ? [media] : []), src, hp, lp, vib, blow, dry, ec, fb, wet, pan, lift, osc, lfo, wind, wind2, gust] }; this.awake();
  }
  private unwire() { if (this.g) { this.g.osc.forEach((o) => o.stop()); this.g.all.forEach((n) => n.disconnect()); this.g = null; } if (this.el) { this.el.pause(); this.el.srcObject = null; this.el = null; } this.stream = null; this.theirs = 0; this.ear2.reset(); }
  /** A new number tells the friend that the old call is gone for good. */
  private drop() { const p = this.pc; if (p) this.session = Math.floor(Math.random() * 1e9); this.pc = null; this.out = null; this.mending = this.live || this.mending; this.live = false; this.palGot = false; this.direct = 0; this.lost = this.tries = this.nothing = this.unheard = this.deaf = 0; p?.close(); this.unwire(); this.onChange(); }
  private level(a: AnalyserNode | null) { if (!a) return 0; a.getFloatTimeDomainData(this.buf); let s = 0; for (let i = 0; i < this.buf.length; i++) s += this.buf[i] * this.buf[i]; return Math.sqrt(s / this.buf.length); }
  /** Every frame. `side` -1 left to 1 right. */
  place(far: number, side: number, off: boolean, puff: boolean, me: Air = "open", pal: Air = "open") {
    const loud = (v: number) => Math.min(1, Math.max(0, (v - 0.012) * 9)); const g = this.g; if (!g) { this.theirs = 0; return; } this.theirs = loud(this.level(g.an)); const e = ear(far, off, puff, me, pal), t = g.lp.context.currentTime, set = (p: AudioParam, v: number) => p.setTargetAtTime(v, t, 0.12); set(g.lp.frequency, e.cut); set(g.lp.Q, e.q); set(g.hp.frequency, e.low); set(g.dry.gain, e.dry); set(g.wet.gain, e.echo); set(g.pan.pan, Math.max(-0.75, Math.min(0.75, side))); set(g.lfo.gain, e.wobble); set(g.gust.gain, e.gust * 0.5);
  }
  end() { this.ended = true; clearInterval(this.timer); document.removeEventListener("visibilitychange", this.back); window.removeEventListener("online", this.back); window.removeEventListener("pointerdown", this.touch, true); window.removeEventListener("keydown", this.touch, true); this.drop(); }
}

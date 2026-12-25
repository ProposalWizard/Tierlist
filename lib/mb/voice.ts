/**
 * lib/mb/voice.ts — talking to each other, through the characters (Leo, 25 Dec
 * 2026). The voice goes straight from one device to the other; the room's line
 * is only used to set the call up. What you hear depends on where the friend
 * is: clear when close, quieter, muffled and echoing further away, and wobbly
 * when they are in a puff.
 *
 * Mo's device always makes the call. Barry's asks for it ("hi"). Everything is
 * said again until it is answered, so a lost message only costs a moment.
 */
export type Mic = "off" | "asking" | "on" | "blocked";
interface Line { me: 0 | 1; pal: { id: string } | null; voice(d: unknown): void }
type Msg = { t: "hi" } | { t: "offer" | "answer"; n: number; sdp: string } | { t: "bye" };
const ICE = [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun.cloudflare.com:3478" }];
/** What somebody sounds like from `far` tiles away. Pure, so it can be tested. */
export function ear(far: number, off: boolean, puff: boolean) {
  const k = Math.min(1, Math.max(0, (far - 6) / 16) * 0.8 + (off ? 0.2 : 0));
  return { /** clear sound */ dry: puff ? 0.75 * (1 - k * 0.6) : 1 - k * 0.74, echo: puff ? 0.12 + k * 0.2 : k * 0.5, cut: puff ? 850 - k * 350 : 14000 * Math.pow(0.05, k), wobble: puff ? 0.0024 : 0 };
}
export class Voice {
  mic: Mic = "off"; /** the friend can be heard */ live = false; /** loudness now, 0 to 1 */ mine = 0; theirs = 0; onChange: () => void = () => {};
  private pc: RTCPeerConnection | null = null; private n = 0; private track: MediaStreamTrack | null = null; private wants = false; private pal = ""; private timer: ReturnType<typeof setInterval>; private out: Msg | null = null; private g: { lp: BiquadFilterNode; dry: GainNode; wet: GainNode; pan: StereoPannerNode; lfo: GainNode; an: AnalyserNode; all: AudioNode[]; osc: OscillatorNode } | null = null; private self: AnalyserNode | null = null; private selfSrc: MediaStreamAudioSourceNode | null = null; private el: HTMLAudioElement | null = null; private buf = new Float32Array(512); private deaf = 0; private plain = false; private lost = 0; private ended = false;
  constructor(private line: Line, private ctx: () => AudioContext | null) { this.timer = setInterval(() => this.again(), 2000); }
  /** Mic on or off. Must come from a tap, so the browser may ask. */
  async toggle() {
    if (this.mic === "on") { this.track?.stop(); this.track = null; this.selfSrc?.disconnect(); this.self = null; this.mine = 0; this.mic = "off"; void this.sender()?.replaceTrack(null).catch(() => {}); this.onChange(); return; }
    if (this.mic === "asking") return; this.mic = "asking"; this.onChange();
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); if (this.ended) { s.getTracks().forEach((t) => t.stop()); return; }
      this.track = s.getAudioTracks()[0]; this.track.onended = () => { if (this.mic === "on") void this.toggle(); }; this.mic = "on"; const c = this.ctx(); if (c) { this.selfSrc = c.createMediaStreamSource(s); this.self = c.createAnalyser(); this.self.fftSize = 512; this.selfSrc.connect(this.self); }
      const q = this.sender(); if (q) await q.replaceTrack(this.track); this.wants = true; this.again();
    } catch { this.mic = "blocked"; } this.onChange();
  }
  private sender() { return this.pc?.getTransceivers()[0]?.sender ?? null; }
  /** Twice every few seconds: is the call up, and if not, whose turn is it? */
  private again() {
    const id = this.line.pal?.id ?? ""; if (id !== this.pal) { this.pal = id; this.drop(); } if (!id) return; const st = this.pc?.connectionState;
    if (st === "connected") { this.lost = 0; this.out = null; void this.check(); return; }
    if (this.pc && (st === "failed" || st === "closed" || ++this.lost > 6)) { this.drop(); this.wants = true; } if (!this.wants && this.mic !== "on") return;
    if (this.line.me === 1) { this.line.voice(this.out ?? { t: "hi" }); return; } if (!this.pc) void this.call(); else if (this.out) this.line.voice(this.out);
  }
  private make() {
    const pc = (this.pc = new RTCPeerConnection({ iceServers: ICE })); this.lost = 0; pc.ontrack = (e) => { if (pc === this.pc) this.wire(e.streams[0] ?? new MediaStream([e.track])); };
    pc.onconnectionstatechange = () => { if (pc !== this.pc) return; this.live = pc.connectionState === "connected"; this.onChange(); }; return pc;
  }
  /** The description is sent whole, once the ways to reach this device are known. */
  private async whole(pc: RTCPeerConnection) { if (pc.iceGatheringState !== "complete") await new Promise<void>((ok) => { const t = setTimeout(ok, 1500); pc.addEventListener("icegatheringstatechange", () => { if (pc.iceGatheringState === "complete") { clearTimeout(t); ok(); } }); }); return pc.localDescription!.sdp; }
  private async call() { const pc = this.make(), n = (this.n = Date.now()); this.wants = true; try { const tr = pc.addTransceiver("audio", { direction: "sendrecv" }); if (this.track) await tr.sender.replaceTrack(this.track); await pc.setLocalDescription(await pc.createOffer()); const sdp = await this.whole(pc); if (pc !== this.pc) return; this.out = { t: "offer", n, sdp }; this.line.voice(this.out); } catch { this.drop(); } }
  hear = async (d: unknown) => {
    const m = d as Msg; if (!m || typeof m !== "object" || this.ended) return; if (this.pal !== (this.line.pal?.id ?? "")) { this.pal = this.line.pal?.id ?? ""; this.drop(); }
    try {
      if (m.t === "hi" && this.line.me === 0) { this.wants = true; if (!this.pc) await this.call(); else if (this.pc.connectionState === "connected") { this.drop(); await this.call(); } }
      else if (m.t === "offer" && this.line.me === 1 && typeof m.sdp === "string" && m.sdp.length < 20000) {
        if (m.n === this.n && this.pc) { if (this.out) this.line.voice(this.out); return; } this.drop(); this.n = m.n; this.wants = true; const pc = this.make(); await pc.setRemoteDescription({ type: "offer", sdp: m.sdp }); const tr = pc.getTransceivers()[0]; tr.direction = "sendrecv"; if (this.track) await tr.sender.replaceTrack(this.track); await pc.setLocalDescription(await pc.createAnswer()); const sdp = await this.whole(pc); if (pc !== this.pc) return; this.out = { t: "answer", n: m.n, sdp }; this.line.voice(this.out);
      } else if (m.t === "answer" && this.line.me === 0 && m.n === this.n && this.pc?.signalingState === "have-local-offer" && typeof m.sdp === "string" && m.sdp.length < 20000) { this.out = null; await this.pc.setRemoteDescription({ type: "answer", sdp: m.sdp }); }
    } catch { this.drop(); this.wants = true; }
  };
  private wire(s: MediaStream) {
    this.unwire(); const el = (this.el = new Audio()); el.srcObject = s; el.muted = true; el.setAttribute("playsinline", ""); void el.play().catch(() => {}); const c = this.ctx(); if (!c) { el.muted = false; this.plain = true; return; } // the silent player keeps some phones' sound flowing
    const src = c.createMediaStreamSource(s), an = c.createAnalyser(), hp = c.createBiquadFilter(), lp = c.createBiquadFilter(), vib = c.createDelay(0.05), dry = c.createGain(), ec = c.createDelay(0.5), fb = c.createGain(), wet = c.createGain(), pan = c.createStereoPanner(), lift = c.createGain(), osc = c.createOscillator(), lfo = c.createGain(); an.fftSize = 512; hp.type = "highpass"; hp.frequency.value = 90; lp.type = "lowpass"; vib.delayTime.value = 0.008; ec.delayTime.value = 0.21; fb.gain.value = 0.42; wet.gain.value = 0; lift.gain.value = 1.5; osc.frequency.value = 5.2; lfo.gain.value = 0;
    src.connect(an); src.connect(hp); hp.connect(lp); lp.connect(vib); vib.connect(dry); dry.connect(pan); vib.connect(ec); ec.connect(fb); fb.connect(ec); ec.connect(wet); wet.connect(pan); pan.connect(lift); lift.connect(c.destination); osc.connect(lfo); lfo.connect(vib.delayTime); osc.start(); this.g = { lp, dry, wet, pan, lfo, an, osc, all: [src, hp, lp, vib, dry, ec, fb, wet, pan, lift, osc, lfo] };
  }
  private unwire() { if (this.g) { this.g.osc.stop(); this.g.all.forEach((n) => n.disconnect()); this.g = null; } if (this.el) { this.el.pause(); this.el.srcObject = null; this.el = null; } this.deaf = 0; this.plain = false; this.theirs = 0; }
  private drop() { const p = this.pc; this.pc = null; this.out = null; this.live = false; this.lost = 0; p?.close(); this.unwire(); this.onChange(); }
  /** Some phones send a friend's voice nowhere once it is shaped. If so, play it plain: heard without the effects beats silent. */
  private async check() { if (!this.pc || !this.g || this.plain) return; let lv = 0; (await this.pc.getStats()).forEach((r: { type: string; audioLevel?: number }) => { if (r.type === "inbound-rtp") lv = Math.max(lv, r.audioLevel ?? 0); }); if (lv > 0.02 && this.level(this.g?.an ?? null) < 0.0005) { if (++this.deaf > 2 && this.el) { this.plain = true; this.el.muted = false; void this.el.play().catch(() => {}); } } else this.deaf = 0; }
  private level(a: AnalyserNode | null) { if (!a) return 0; a.getFloatTimeDomainData(this.buf); let s = 0; for (let i = 0; i < this.buf.length; i++) s += this.buf[i] * this.buf[i]; return Math.sqrt(s / this.buf.length); }
  /** Every frame. `side` -1 left to 1 right. */
  place(far: number, side: number, off: boolean, puff: boolean) {
    const loud = (v: number) => Math.min(1, Math.max(0, (v - 0.012) * 9)); this.mine = loud(this.level(this.self)); const g = this.g; if (!g) { this.theirs = 0; return; } this.theirs = loud(this.level(g.an)); const e = ear(far, off, puff), t = g.lp.context.currentTime; g.lp.frequency.setTargetAtTime(e.cut, t, 0.12); g.lp.Q.setTargetAtTime(puff ? 5 : 0.7, t, 0.12); g.dry.gain.setTargetAtTime(e.dry, t, 0.12); g.wet.gain.setTargetAtTime(e.echo, t, 0.12); g.pan.pan.setTargetAtTime(Math.max(-0.75, Math.min(0.75, side)), t, 0.12); g.lfo.gain.setTargetAtTime(e.wobble, t, 0.12);
  }
  end() { this.ended = true; clearInterval(this.timer); this.track?.stop(); this.track = null; this.selfSrc?.disconnect(); this.drop(); }
}

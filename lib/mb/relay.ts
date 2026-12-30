/**
 * lib/mb/relay.ts — the second route for the voice (round 7, 26 Dec 2026). A
 * direct call between two phones is best, but plenty of networks refuse it.
 * Then the microphone is squeezed small (16,000 samples a second, 4 bits each)
 * and sent in eighths of a second down the room's own line, which works
 * wherever the game itself works. About 9 small messages a second, and none
 * while nobody speaks.
 */
export interface Au { t: "au"; /** counts up */ q: number; /** where the squeezing had got to */ p: number; i: number; d: string }
export const RATE = 16000, CHUNK = 1920;
const STEP = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767], MOVE = [-1, -1, -1, -1, 2, 4, 6, 8];
const next = (st: { p: number; i: number }, code: number) => { const s = STEP[st.i]; let d = s >> 3; if (code & 1) d += s >> 2; if (code & 2) d += s >> 1; if (code & 4) d += s; st.p = Math.max(-32768, Math.min(32767, st.p + (code & 8 ? -d : d))); st.i = Math.max(0, Math.min(88, st.i + MOVE[code & 7])); };
export function squeeze(x: Float32Array, st: { p: number; i: number }) { const out = new Uint8Array(x.length >> 1); for (let n = 0; n < out.length * 2; n++) { const v = Math.max(-1, Math.min(1, x[n])) * 32767; let e = v - st.p, code = 0, s = STEP[st.i]; if (e < 0) { code = 8; e = -e; } if (e >= s) { code |= 4; e -= s; } s >>= 1; if (e >= s) { code |= 2; e -= s; } s >>= 1; if (e >= s) code |= 1; next(st, code); out[n >> 1] |= n & 1 ? code << 4 : code; } return out; }
export function open(b: Uint8Array, st: { p: number; i: number }) { const out = new Float32Array(b.length * 2); for (let n = 0; n < out.length; n++) { next(st, n & 1 ? b[n >> 1] >> 4 : b[n >> 1] & 15); out[n] = st.p / 32768; } return out; }
const WORK = `class M extends AudioWorkletProcessor { process(i) { const c = i[0] && i[0][0]; if (c) this.port.postMessage(c.slice(0)); return true; } } registerProcessor("mb-mouth", M);`;

/** Listens to the microphone; sends only while `on`. */
export class Mouth {
  on = false; private q = 0; private st = { p: 0, i: 0 }; private buf = new Float32Array(CHUNK); private n = 0; private at = 0; private prev = 0; private quiet = 0; private node: AudioNode | null = null; private src: AudioNode | null = null; private gen = 0;
  constructor(private send: (m: Au) => void) {}
  async start(c: AudioContext, src: AudioNode) {
    this.stop(); const g = ++this.gen, k = c.sampleRate / RATE, take = (x: Float32Array) => this.take(x, k); let node: AudioNode;
    try { const url = URL.createObjectURL(new Blob([WORK], { type: "text/javascript" })); try { await c.audioWorklet.addModule(url); } finally { URL.revokeObjectURL(url); } if (g !== this.gen) return; const w = new AudioWorkletNode(c, "mb-mouth"); w.port.onmessage = (e) => take(e.data as Float32Array); node = w; }
    catch { if (g !== this.gen) return; const p = c.createScriptProcessor(2048, 1, 1); p.onaudioprocess = (e) => take(e.inputBuffer.getChannelData(0)); node = p; } // older phones
    const hush = c.createGain(); hush.gain.value = 0; src.connect(node); node.connect(hush); hush.connect(c.destination); this.node = node; this.src = src;
  }
  stop() { this.gen++; if (this.node) { try { this.src?.disconnect(this.node); } catch { /* already gone */ } this.node.disconnect(); this.node = this.src = null; } this.n = 0; }
  private take(x: Float32Array, k: number) {
    if (!this.on) { this.n = 0; this.at = 0; return; }
    let a = this.at; for (; a < x.length; a += k) { const lo = Math.floor(a), m = Math.max(1, Math.floor(k)); let s = 0; for (let j = 0; j < m; j++) s += lo - j >= 0 ? x[lo - j] : this.prev; this.buf[this.n++] = s / m; if (this.n === CHUNK) { this.n = 0; this.ship(); } } this.at = a - x.length; this.prev = x[x.length - 1];
  }
  private ship() { let e = 0; for (let i = 0; i < CHUNK; i++) e += this.buf[i] * this.buf[i]; this.quiet = Math.sqrt(e / CHUNK) < 0.0025 ? this.quiet + 1 : 0; this.q++; if (this.quiet > 4 && this.quiet % 12) return; const { p, i } = this.st, b = squeeze(this.buf, this.st); let s = ""; for (let j = 0; j < b.length; j++) s += String.fromCharCode(b[j]); this.send({ t: "au", q: this.q, p, i, d: btoa(s) }); }
}
/** Plays what arrives, a fifth of a second behind so a late packet is not a gap. */
export class Ear {
  /** the direct call works: do not play the same words twice */ direct = false; private when = 0; private last = 0; private seen = 0; private lag = 0.2;
  fresh() { return Date.now() - this.last < 2600; }
  reset() { this.when = 0; }
  take(m: Au, c: AudioContext, to: AudioNode) {
    if (typeof m.d !== "string" || m.d.length > 4000 || !(m.i >= 0 && m.i <= 88) || !Number.isFinite(m.p)) return; if (m.q <= this.seen && this.seen - m.q < 50) return; this.seen = m.q; this.last = Date.now(); if (this.direct || c.state !== "running") return;
    const raw = atob(m.d), b = new Uint8Array(raw.length); for (let i = 0; i < b.length; i++) b[i] = raw.charCodeAt(i); const x = open(b, { p: m.p, i: m.i }), buf = c.createBuffer(1, x.length, RATE); buf.getChannelData(0).set(x);
    const now = c.currentTime; if (this.when < now + 0.01) { if (this.when && now - this.when < 1) this.lag = Math.min(0.5, this.lag + 0.06); this.when = now + this.lag; } else if (this.when > now + 0.9) { this.when = now + this.lag; } // ran dry: wait a little longer next time; too far behind: catch up
    const s = c.createBufferSource(); s.buffer = buf; s.connect(to); s.onended = () => s.disconnect(); s.start(this.when); this.when += buf.duration;
  }
}

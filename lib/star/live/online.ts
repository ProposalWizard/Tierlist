/**
 * LIVE MATCH: FINDING EACH OTHER. A room is a five-letter code and nothing is
 * stored. The two say hello over the site's live line (lib/gaffers/net/wire.ts),
 * then try for a direct call from one device to the other, which is quicker;
 * if their networks won't allow one, the match goes over the line instead.
 * What is sent once they play: net.ts.
 */
import { wireFor } from "@/lib/gaffers/net/wire";
import type { Wire } from "@/lib/gaffers/net/room";
import type { Down, Up } from "./net";
import { newMatch, step } from "./sim";
import { duelFor, STYLES, type StyleId, type Who } from "./teams";

const LETTERS = "BCDFGHJKLMNPQRSTVWXZ", GAME = "procareer", ICE = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }, { urls: "stun:stun.cloudflare.com:3478" }];
export const newCode = () => Array.from({ length: 5 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join("");
export const cleanCode = (t: string) => t.toUpperCase().split("").filter((c) => LETTERS.includes(c)).join("").slice(0, 5);
export const cleanName = (t: unknown) => (typeof t === "string" ? t.replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 14) : "") || "Player";
/** One up whenever the dribbling changes: nobody dribbles in the test run below. */
const FEET = 1;
let print = 0;
/** Changes when the rules do: an old page and a new one must not play each other. */
export function rules(): number {
  if (print) return print; const S = newMatch(duelFor({ seed: 7, a: { name: "A", style: "striker" }, b: { name: "B", style: "winger" }, minutes: 4 })); for (let i = 0; i < 600; i++) step(S); let h = 2166136261 ^ FEET; const add = (v: number) => { h = Math.imul(h ^ Math.round(v * 100), 16777619); }; for (const m of S.men) { add(m.x); add(m.y); } add(S.ball.x); add(S.ball.y); return (print = h >>> 0 || 1);
}

export interface Me extends Who { kit: string }
const style = (s: unknown): StyleId => (typeof s === "string" && Object.prototype.hasOwnProperty.call(STYLES, s) ? (s as StyleId) : "striker"), kit = (s: unknown) => (typeof s === "string" ? s.slice(0, 24) : "royal");
type Msg = { k: "hi"; f: string; to: string | null; host: boolean; v: number; name: string; style: string; kit: string; ready: boolean; g: number } | { k: "go"; f: string; to: string; g: number; seed: number } | { k: "full" | "bye"; f: string; to: string } | { k: "sig"; f: string; to: string; n: number; t: "offer" | "answer"; sdp: string } | { k: "d"; f: string; to: string; g: number; m: Up | Down };
export type LinkState = "joining" | "waiting" | "together" | "old" | "full" | "left";
/** One game between the two of you. */
export interface Game { g: number; seed: number; a: Who; b: Who; host: boolean; pal: Me }

export class Link {
  state: LinkState = "joining"; pal: (Me & { id: string }) | null = null; ready = true; palReady = false; game: Game | null = null; /** Won, lost, this sitting. */ tally: [number, number] = [0, 0]; readonly id = Math.random().toString(36).slice(2, 10);
  onChange: () => void = () => {}; onGo: (g: Game) => void = () => {}; onData: (m: Up | Down) => void = () => {};
  private wire: Wire; private on = false; private heard = 0; private timer: ReturnType<typeof setInterval>; private pc: RTCPeerConnection | null = null; private dc: RTCDataChannel | null = null; private dcIn = -1e9; private n = 0; private asked = 0; private tries = 0; private closed = false; private seed = 0; private g = 0;
  constructor(readonly code: string, readonly host: boolean, public me: Me, wire?: Wire) {
    this.wire = wire ?? wireFor(code, GAME); this.wire.onMessage = (m) => { if (!this.closed) this.hear(m as Msg); }; this.wire.onState = (s) => { this.on = s === "on"; if (this.on && this.state === "joining") this.set("waiting"); if (this.on) this.hello(); }; this.timer = setInterval(() => this.beat(), 1000);
  }
  /** Straight from one device to the other just now. */
  get direct() { return this.dc?.readyState === "open" && performance.now() - this.dcIn < 2500; }
  /** Seconds since your friend was last heard. */
  get quiet() { return this.pal ? (performance.now() - this.heard) / 1000 : 0; }
  private set(s: LinkState) { if (this.state !== s) { this.state = s; this.onChange(); } }
  private post(m: Msg) { if (this.on && !this.closed) this.wire.send(m); }
  private hello() { this.post({ k: "hi", f: this.id, to: this.pal?.id ?? null, host: this.host, v: rules(), name: this.me.name, style: this.me.style, kit: this.me.kit, ready: this.ready, g: this.g }); }
  private beat() {
    if (this.closed) return; this.hello(); const now = performance.now(); if (!this.pal) return;
    if (!this.game && this.quiet > 12) { this.gone(); return; }
    if (this.host && !this.direct && this.tries < 4 && now - this.asked > 9000 && typeof RTCPeerConnection !== "undefined") void this.call();
  }
  /** Your friend has gone. The one who opened the room can wait for another. */
  private gone() { this.hang(); this.pal = null; this.palReady = false; this.set(this.game ? "left" : this.host ? "waiting" : "left"); this.onChange(); }
  private hear(m: Msg) {
    if (!m || typeof m !== "object" || m.f === this.id || typeof m.f !== "string") return; const mine = !!this.pal && m.f === this.pal.id;
    if (m.k === "hi") {
      if (m.host === this.host || m.to && m.to !== this.id && !mine) return; if (this.pal && !mine) { if (this.host) this.post({ k: "full", f: this.id, to: m.f }); return; }
      if (m.v !== rules()) { this.set("old"); return; } this.heard = performance.now(); const first = !this.pal; this.pal = { id: m.f, name: cleanName(m.name), style: style(m.style), kit: kit(m.kit) }; const was = this.palReady; this.palReady = !!m.ready; if (first) { this.set("together"); this.hello(); this.asked = -1e9; }
      if (was !== this.palReady || first) this.onChange(); if (this.host && m.to === this.id) { if (this.ready && this.palReady && !this.game) this.go(); else if (this.game && m.g < this.g) this.post({ k: "go", f: this.id, to: m.f, g: this.g, seed: this.seed }); } return;
    }
    if (m.to !== this.id) return; if (m.k === "full") { if (!this.pal) this.set("full"); return; } if (!mine) return; this.heard = performance.now();
    if (m.k === "bye") this.gone(); else if (m.k === "go") { if (!this.host && m.g > this.g && Number.isFinite(m.seed)) { this.g = m.g; this.begin(m.seed); } }
    else if (m.k === "d") { if (m.g === this.g) this.onData(m.m); } else if (m.k === "sig") void this.sig(m).catch(() => {});
  }
  private go() { this.g++; this.seed = 1 + Math.floor(Math.random() * 1e6); this.post({ k: "go", f: this.id, to: this.pal!.id, g: this.g, seed: this.seed }); this.begin(this.seed); }
  private begin(seed: number) { const p = this.pal!, h = { name: this.me.name, style: this.me.style }, o = { name: p.name, style: p.style }; this.ready = false; this.palReady = false; this.game = { g: this.g, seed, a: this.host ? h : o, b: this.host ? o : h, host: this.host, pal: p }; this.hello(); this.onChange(); this.onGo(this.game); }
  /** That one is over. */
  over(won: boolean) { if (!this.game) return; this.tally[won ? 0 : 1]++; this.game = null; if (!this.pal) this.state = "left"; this.onChange(); }
  /** Play him again: it starts when you have both said so. */
  again() { this.ready = true; this.hello(); this.onChange(); }
  /** Match messages: the direct way when there is one, and the line until it is known to work. */
  send(m: Up | Down) {
    const p = this.pal; if (!p) return; if (this.dc?.readyState === "open") { try { this.dc.send(JSON.stringify({ g: this.g, m })); } catch { /* full */ } } if (!this.direct) this.post({ k: "d", f: this.id, to: p.id, g: this.g, m });
  }
  leave() { if (this.closed) return; if (this.pal) this.post({ k: "bye", f: this.id, to: this.pal.id }); this.closed = true; clearInterval(this.timer); this.hang(); this.wire.close(); }

  // ── the direct call ──
  private hang() { this.dc?.close(); this.pc?.close(); this.dc = null; this.pc = null; this.tries = 0; this.dcIn = -1e9; }
  private use(d: RTCDataChannel) { this.dc = d; const now = () => { this.dcIn = this.heard = performance.now(); }; d.onopen = () => { now(); this.onChange(); }; d.onmessage = (e) => { if (this.closed || typeof e.data !== "string" || e.data.length > 60000) return; now(); try { const q = JSON.parse(e.data) as { g: number; m: Up | Down }; if (q.g === this.g && q.m) this.onData(q.m); } catch { /* broken */ } }; }
  private peer() { this.dc?.close(); this.pc?.close(); this.dc = null; return (this.pc = new RTCPeerConnection({ iceServers: ICE })); }
  /** The whole description, once it knows its ways out (or after a second and a half). */
  private whole(pc: RTCPeerConnection) { return new Promise<string>((ok) => { const f = () => ok(pc.localDescription?.sdp ?? ""); if (pc.iceGatheringState === "complete") { f(); return; } const t = setTimeout(f, 1500); pc.onicegatheringstatechange = () => { if (pc.iceGatheringState === "complete") { clearTimeout(t); f(); } }; }); }
  private async call() { this.asked = performance.now(); this.tries++; const n = ++this.n, pc = this.peer(); this.use(pc.createDataChannel("m", { ordered: false, maxRetransmits: 0 })); await pc.setLocalDescription(await pc.createOffer()); const sdp = await this.whole(pc); if (this.pc === pc && this.pal) this.post({ k: "sig", f: this.id, to: this.pal.id, n, t: "offer", sdp }); }
  private async sig(m: Extract<Msg, { k: "sig" }>) {
    if (m.t === "offer" && !this.host) { const pc = this.peer(); pc.ondatachannel = (e) => this.use(e.channel); await pc.setRemoteDescription({ type: "offer", sdp: m.sdp }); await pc.setLocalDescription(await pc.createAnswer()); const sdp = await this.whole(pc); if (this.pc === pc && this.pal) this.post({ k: "sig", f: this.id, to: this.pal.id, n: m.n, t: "answer", sdp }); }
    else if (m.t === "answer" && this.host && m.n === this.n && this.pc && !this.pc.currentRemoteDescription) await this.pc.setRemoteDescription({ type: "answer", sdp: m.sdp });
  }
}

/** THE LOBBY: who is waiting for somebody to play. */
export interface Open { code: string; name: string; at: number }
export class Lobby {
  list: Open[] = []; private mine: { code: string; name: string } | null = null; private timer: ReturnType<typeof setInterval>; private wire: Wire; private on = false; onChange: () => void = () => {}; /** You both waited at the same moment: go to his room. */ onMeet: (code: string) => void = () => {};
  constructor(wire?: Wire) { this.wire = wire ?? wireFor("LOBBY", GAME); this.wire.onState = (s) => { this.on = s === "on"; this.beat(); }; this.wire.onMessage = (m) => this.hear(m as { k: string; code: string; name: string; v: number }); this.timer = setInterval(() => this.beat(), 1500); }
  private hear(m: { k: string; code: string; name: string; v: number }) {
    if (!m || typeof m.code !== "string" || cleanCode(m.code) !== m.code || m.code.length !== 5) return; if (m.k === "ask") return; const rest = this.list.filter((o) => o.code !== m.code); this.list = m.k === "open" && m.v === rules() ? [...rest, { code: m.code, name: cleanName(m.name), at: performance.now() }].slice(-8) : rest; this.onChange();
    if (m.k === "open" && m.v === rules() && this.mine && m.code < this.mine.code) this.onMeet(m.code);
  }
  private beat() { const now = performance.now(), n = this.list.length; this.list = this.list.filter((o) => now - o.at < 5000); if (n !== this.list.length) this.onChange(); if (this.on && this.mine) this.wire.send({ k: "open", ...this.mine, v: rules() }); }
  /** Say you are waiting (or no longer). */
  wait(o: { code: string; name: string } | null) { if (!o && this.mine && this.on) this.wire.send({ k: "shut", code: this.mine.code, name: "", v: 0 }); this.mine = o; this.beat(); }
  close() { this.wait(null); clearInterval(this.timer); this.wire.close(); }
}

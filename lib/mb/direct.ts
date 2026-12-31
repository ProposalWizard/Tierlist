/**
 * lib/mb/direct.ts — a line straight from phone to phone for the game itself (27 Dec 2026).
 *
 * The room's channel goes by way of a server and carries about 100 messages a
 * second for everybody together, which four players would fill. So each pair of
 * phones also opens a line of its own, and where that works the moving about
 * goes over it: twice as often and with less delay. Where it does not (some
 * mobile networks), duo.ts goes on over the channel and nobody notices more
 * than that the others move a little less finely.
 *
 * Like the post: a lost or late message is not sent again, the next one says
 * it all anyway. The lower id makes the call.
 */
import type { Direct as Way } from "./duo";
const ICE = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }, { urls: "stun:stun.cloudflare.com:3478" }];
type Msg = { t: "o" | "a"; n: number; sdp: string } | { t: "?" };
interface Room { id: string; pals: { id: string; same: boolean; mutual: boolean }[]; link(d: unknown, to: string): void; hear(m: never): void }
interface End { pc: RTCPeerConnection; ch: RTCDataChannel | null; n: number; at: number; /** when something last came in */ heard: number }
export class Direct implements Way {
  private ends = new Map<string, End>(); private next = new Map<string, { at: number; tries: number }>(); private timer: ReturnType<typeof setInterval>; private ended = false; /** for tests: never let it work */ static block = false; /** messages that went this way, for tests */ sent = 0;
  constructor(private room: Room) { this.timer = setInterval(this.keep, 700); }
  /** Open, and something came in over it just now. */
  up(id: string) { const e = this.ends.get(id); return !!e && e.ch?.readyState === "open" && performance.now() - e.heard < 1500; }
  send(id: string, m: object) { const e = this.ends.get(id); if (!e?.ch || e.ch.readyState !== "open" || e.ch.bufferedAmount > 60_000) return; try { e.ch.send(JSON.stringify(m)); this.sent++; } catch { /* the next one says it again */ } }
  private keep = () => {
    if (Direct.block || typeof RTCPeerConnection === "undefined") return; const n = performance.now(); for (const id of Array.from(this.ends.keys())) if (!this.room.pals.some((p) => p.id === id)) this.shut(id);
    for (const p of this.room.pals) { if (!p.same || !p.mutual) continue; const e = this.ends.get(p.id); if (e?.ch?.readyState === "open") { try { e.ch.send("1"); } catch { /* it is closing */ } }
      if (e && (e.ch?.readyState === "open" ? n - e.heard < 6000 : n - e.at < 9000) && e.pc.connectionState !== "failed" && e.pc.connectionState !== "closed") continue;
      const w = this.next.get(p.id) ?? { at: 0, tries: 0 }; if (n < w.at) continue; this.shut(p.id); if (this.room.id < p.id) { this.next.set(p.id, { at: n + Math.min(60_000, 4000 * 2 ** w.tries), tries: w.tries + 1 }); void this.call(p.id); } }
  };
  private make(id: string, n: number) { const pc = new RTCPeerConnection({ iceServers: ICE }), e: End = { pc, ch: null, n, at: performance.now(), heard: 0 }; this.ends.set(id, e); return e; }
  private take(id: string, e: End, ch: RTCDataChannel) { e.ch = ch; ch.onopen = () => { e.heard = performance.now(); this.next.delete(id); }; ch.onmessage = (m) => { if (this.ended || this.ends.get(id) !== e || typeof m.data !== "string" || m.data.length > 60_000) return; e.heard = performance.now(); if (m.data === "1") return; try { const d = JSON.parse(m.data); if (d && d.f === id) this.room.hear(d as never); } catch { /* rubbish */ } }; }
  private async whole(pc: RTCPeerConnection) { if (pc.iceGatheringState !== "complete") await new Promise<void>((ok) => { const t = setTimeout(ok, 1500); pc.addEventListener("icegatheringstatechange", () => { if (pc.iceGatheringState === "complete") { clearTimeout(t); ok(); } }); }); return pc.localDescription!.sdp; }
  private async call(id: string) { const e = this.make(id, Date.now()); try { this.take(id, e, e.pc.createDataChannel("mb", { ordered: false, maxRetransmits: 0 })); await e.pc.setLocalDescription(await e.pc.createOffer()); const sdp = await this.whole(e.pc); if (this.ends.get(id) === e) this.room.link({ t: "o", n: e.n, sdp } satisfies Msg, id); } catch { this.shut(id); } }
  /** The other phone's word about the line. */
  hear = async (d: unknown, id: string) => {
    const m = d as Msg; if (this.ended || Direct.block || !m || typeof m !== "object" || typeof RTCPeerConnection === "undefined" || (m.t !== "o" && m.t !== "a") || typeof m.sdp !== "string" || m.sdp.length > 20_000) return;
    try {
      if (m.t === "o") { if (this.room.id < id) return; const was = this.ends.get(id); if (was && was.n >= m.n) return; this.shut(id); const e = this.make(id, m.n); e.pc.ondatachannel = (v) => this.take(id, e, v.channel); await e.pc.setRemoteDescription({ type: "offer", sdp: m.sdp }); await e.pc.setLocalDescription(await e.pc.createAnswer()); const sdp = await this.whole(e.pc); if (this.ends.get(id) === e) this.room.link({ t: "a", n: m.n, sdp } satisfies Msg, id); }
      else { const e = this.ends.get(id); if (e && e.n === m.n && e.pc.signalingState === "have-local-offer") await e.pc.setRemoteDescription({ type: "answer", sdp: m.sdp }); }
    } catch { this.shut(id); }
  };
  private shut(id: string) { const e = this.ends.get(id); if (!e) return; this.ends.delete(id); e.ch?.close(); e.pc.close(); }
  end() { this.ended = true; clearInterval(this.timer); /* the goodbye that was just sent needs a moment to get out */ setTimeout(() => { for (const id of Array.from(this.ends.keys())) this.shut(id); }, 200); }
}

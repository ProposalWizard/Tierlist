/**
 * lib/gaffers/net/wire.ts — the live line between two phones: a Supabase
 * Realtime broadcast channel named after the room code. Nothing is stored and
 * there is no table. Always sends over the open socket, never the slow web
 * fallback; if the line drops it is opened again until the room is closed.
 */
import { createClient } from "@/lib/supabase/client";
import type { Wire, WireState } from "./room";

export function liveWire(code: string, game = "gaffers"): Wire {
  const sb = createClient(); let ch: ReturnType<typeof sb.channel> | null = null, shut = false, tries = 0, timer: ReturnType<typeof setTimeout> | undefined, gen = 0;
  const w: Wire = { onMessage: () => {}, onState: () => {}, send(m) { if (ch && (ch.state as string) === "joined") void ch.send({ type: "broadcast", event: "m", payload: m as Record<string, unknown> }); }, wake() { if (!ch || (ch.state as string) !== "joined") open(); }, close() { shut = true; clearTimeout(timer); removeEventListener("online", w.wake); const c = ch; ch = null; if (c) setTimeout(() => { if (sb.getChannels().includes(c)) void sb.removeChannel(c); }, 300); } };
  const later = () => { if (shut) return; clearTimeout(timer); timer = setTimeout(open, Math.min(6000, 800 * ++tries)); };
  const open = () => {
    if (shut) return; clearTimeout(timer);
    // the socket is hanging up after its last room: for a tenth of a second it ignores anyone who asks, and never says so
    if (sb.realtime.isDisconnecting()) { timer = setTimeout(open, 50); return; }
    // the same room, closed a moment ago, may still be there: asking for it again would give back the dead one, which never answers. And it must be
    // gone before the new one opens: as it goes it takes every room of that name with it and hangs up, so the new one would drop too
    const g = ++gen, name = `${game}-${code}`, old = sb.getChannels().filter((o) => o.topic === `realtime:${name}`); ch = null;
    if (old.length) { void Promise.all(old.map((o) => o.unsubscribe(1500))).then(() => { if (g === gen && !shut) timer = setTimeout(open, 20); }); return; }
    const c = sb.channel(name, { config: { broadcast: { self: false, ack: false } } }); ch = c;
    c.on("broadcast", { event: "m" }, (e: { payload?: unknown }) => { if (g === gen) w.onMessage(e.payload); });
    c.subscribe((s: string) => { if (g !== gen || shut) return; const st: WireState = s === "SUBSCRIBED" ? "on" : "lost"; if (st === "on") tries = 0; else later(); w.onState(st); });
  };
  addEventListener("online", w.wake); setTimeout(open, 0); return w;
}
/** Two tabs of one browser, no internet: for tests on a development build (?wire=local, with ?lag=120 to make it slow). */
export function tabWire(code: string, lag = 0, game = "gaffers"): Wire {
  const bc = new BroadcastChannel(game + "-" + code); let shut = false; const w: Wire = { onMessage: () => {}, onState: () => {}, send(m) { const t = JSON.stringify(m); setTimeout(() => { if (!shut) bc.postMessage(t); }, lag * (0.8 + Math.random() * 0.4)); }, wake() {}, close() { setTimeout(() => { shut = true; bc.close(); }, lag * 2 + 50); } };
  bc.onmessage = (e) => { if (!shut) w.onMessage(JSON.parse(e.data as string)); }; setTimeout(() => w.onState("on"), 30); return w;
}
/** `game` keeps each game's rooms apart (Mo and Barry uses "mb"). */
export function wireFor(code: string, game = "gaffers"): Wire { const q = new URLSearchParams(location.search); return process.env.NODE_ENV !== "production" && q.get("wire") === "local" ? tabWire(code, +(q.get("lag") ?? 0), game) : liveWire(code, game); }

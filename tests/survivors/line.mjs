/**
 * A stand-in for the site's live line, on this machine only. It speaks just enough of the real service's language (join, heartbeat, broadcast)
 * for the site's own code, lib/gaffers/net/wire.ts, to work unchanged. Point the site at it and two browsers can meet with no internet:
 *   node tests/survivors/line.mjs 3392 [lag in ms]
 * Opening http://127.0.0.1:3392/cut pulls the plug on everybody at once, to see them find each other again.
 *   NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:3392 NEXT_PUBLIC_SUPABASE_ANON_KEY=dummy node node_modules/next/dist/bin/next dev -p 3312
 */
import http from "node:http";
import { WebSocketServer } from "ws";

const port = Number(process.argv[2] ?? 3392), lag = Number(process.argv[3] ?? 40), rooms = new Map();
const web = http.createServer((q, r) => { if (q.url === "/cut") wss.clients.forEach((ws) => ws.terminate()); r.writeHead(401, { "content-type": "application/json", "access-control-allow-origin": "*", "access-control-allow-headers": "*" }); r.end("{}"); });
const count = { in: 0, out: 0, bytes: 0 };
const leave = (ws, topic) => { const room = rooms.get(topic); room?.delete(ws); if (room && !room.size) rooms.delete(topic); };
const wss = new WebSocketServer({ server: web }); wss.on("connection", (ws) => {
  ws.topics = new Set();
  ws.on("close", () => ws.topics.forEach((t) => leave(ws, t)));
  ws.on("message", (data, binary) => {
    if (!binary) {
      const [join, ref, topic, event] = JSON.parse(String(data)), ok = (response = {}) => ws.send(JSON.stringify([join, ref, topic, "phx_reply", { status: "ok", response }]));
      if (event === "phx_join") { if (!rooms.has(topic)) rooms.set(topic, new Set()); rooms.get(topic).add(ws); ws.topics.add(topic); ok({ postgres_changes: [] }); }
      else if (event === "phx_leave") { leave(ws, topic); ws.topics.delete(topic); ok(); }
      else ok();
      return;
    }
    // a broadcast: [3, join, ref, topic, event, extra, how] lengths, then each in turn, then the message
    const [, j, r, t, e, x, how] = data; let at = 7 + j + r; const topic = data.subarray(at, (at += t)), event = data.subarray(at, (at += e)), body = data.subarray(at + x);
    count.in++; count.bytes += data.length;
    const out = Buffer.concat([Buffer.from([4, t, e, 0, how]), topic, event, body]);
    for (const o of rooms.get(String(topic)) ?? []) if (o !== ws) setTimeout(() => { if (o.readyState === 1) { o.send(out); count.out++; } }, lag * (0.8 + Math.random() * 0.4));
  });
});
web.listen(port, "127.0.0.1", () => console.log(`line on ${port}, ${lag} ms`));
process.on("SIGTERM", () => { console.log(JSON.stringify(count)); process.exit(0); });

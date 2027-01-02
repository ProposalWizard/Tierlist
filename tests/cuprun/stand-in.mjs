/**
 * A stand-in for the site's live line, on this computer only: it speaks just enough of it to join a room and pass messages on,
 * so the site's own code (lib/gaffers/net/wire.ts) can be tested between two separate browsers without touching the real one.
 *   node tests/cuprun/stand-in.mjs 3314 &
 *   NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:3314 NEXT_PUBLIC_SUPABASE_ANON_KEY=dummy node node_modules/next/dist/bin/next dev -p 3313 &
 *   node tests/cuprun/online.mjs --at=http://localhost:3313/cup-run --line=site
 */
import http from "node:http";
import { createRequire } from "node:module";
const { WebSocketServer } = createRequire(import.meta.url)("ws"), port = Number(process.argv[2] ?? 3314), rooms = new Map(); let passed = 0;
const server = http.createServer((q, r) => { r.writeHead(q.url === "/count" ? 200 : 404, { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "content-type": "application/json" }); r.end(q.url === "/count" ? String(passed) : "{}"); });
new WebSocketServer({ server }).on("connection", (s) => {
  const say = (to, a) => to.readyState === 1 && to.send(JSON.stringify(a)), pass = (topic, event, payload) => { passed++; for (const o of rooms.get(topic) ?? []) if (o !== s) say(o, [null, null, topic, "broadcast", { type: "broadcast", event, payload }]); };
  s.on("message", (d, binary) => {
    if (binary) { const n = [...d.subarray(1, 6)]; let at = 7; const [, , topic, event] = n.map((k) => { const t = d.subarray(at, at + k).toString(); at += k; return t; }); return pass(topic, event, JSON.parse(d.subarray(at).toString())); }
    const [join, ref, topic, event, p] = JSON.parse(d.toString()); if (event === "phx_join") { if (!rooms.has(topic)) rooms.set(topic, new Set()); rooms.get(topic).add(s); } if (event === "phx_leave") rooms.get(topic)?.delete(s); if (event === "broadcast") return pass(topic, p.event, p.payload);
    say(s, [join, ref, topic, "phx_reply", { status: "ok", response: event === "phx_join" ? { postgres_changes: [] } : {} }]);
  });
  s.on("close", () => rooms.forEach((r) => r.delete(s)));
});
server.listen(port, "127.0.0.1", () => console.log(`stand-in on ${port}`));

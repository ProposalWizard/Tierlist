/** The game on a page of its own, with no site round it (tools/footballchess/page.mjs builds this). Two tabs of one browser can play each other with ?wire=local: that is for tests. */
import { createRoot } from "react-dom/client";
import type { MakeWire } from "@/lib/party/party";
import FootballChess from "./FootballChess";
const tabs: MakeWire = (code, game) => { const bc = new BroadcastChannel(`${game}-${code}`); let shut = false; const w: ReturnType<MakeWire> = { onMessage: () => {}, onState: () => {}, send(m) { if (!shut) bc.postMessage(JSON.stringify(m)); }, wake() {}, close() { setTimeout(() => { shut = true; bc.close(); }, 50); } }; bc.onmessage = (e) => { if (!shut) w.onMessage(JSON.parse(e.data as string)); }; setTimeout(() => w.onState("on"), 30); return w; };
createRoot(document.getElementById("root")!).render(<FootballChess makeWire={new URLSearchParams(location.search).get("wire") === "local" ? tabs : undefined} />);

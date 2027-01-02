/** The game on a page of its own, with no site round it (tools/survivors/page.mjs builds this). Two tabs of one browser can play each other with ?wire=tab: that is how it is tested. */
import { createRoot } from "react-dom/client";
import type { MakeWire, Wire } from "@/lib/party/party";
import { Thumb } from "@/lib/survivors/thumb";
import Survivors from "./Survivors";
const q = new URLSearchParams(location.search); if (q.has("test")) (window as unknown as { SvThumb: typeof Thumb }).SvThumb = Thumb;
const tabs: MakeWire = (code, game) => { const bc = new BroadcastChannel(`${game}-${code}`), lag = Number(q.get("lag") ?? 0), w = window as unknown as { svSent?: number; svBytes?: number }; let shut = false; const o: Wire = { onMessage: () => {}, onState: () => {}, send: (m) => { const t = JSON.stringify(m); w.svSent = (w.svSent ?? 0) + 1; w.svBytes = (w.svBytes ?? 0) + t.length; setTimeout(() => { if (!shut) bc.postMessage(t); }, lag); }, wake: () => {}, close: () => { setTimeout(() => { shut = true; bc.close(); }, lag + 50); } }; bc.onmessage = (e) => { if (!shut) o.onMessage(JSON.parse(e.data as string)); }; setTimeout(() => o.onState("on"), 20); return o; };
createRoot(document.getElementById("root")!).render(<Survivors makeWire={q.get("wire") === "tab" ? tabs : undefined} />);

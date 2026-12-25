/** The live line: the hub says which areas changed, and the open screens ask for those again. */
import { hear, refresh, refreshBook, setLive } from "./hub";

const PING = 25_000;
export function startLive(space: string, removed: (why: string) => void): () => void {
  let ws: WebSocket | null = null, stopped = false, tries = 0, timer = 0, beat = 0, heard = 0, first = true, areas = new Set<string>(), flush = 0;
  const later = () => { if (stopped) return; clearTimeout(timer); timer = window.setTimeout(open, Math.min(30_000, 800 * 2 ** tries++) * (0.7 + Math.random() * 0.6)); };
  const drop = () => { setLive(false); clearInterval(beat); const w = ws; ws = null; if (w) { w.onclose = w.onmessage = w.onopen = w.onerror = null; try { w.close(); } catch { /* closed */ } } };
  function open() {
    if (stopped || ws) return; clearTimeout(timer);
    const w = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/api/s/${space}/live${first ? `?age=${Math.round(performance.now())}` : ""}`); ws = w; heard = Date.now();
    w.onopen = () => { tries = 0; setLive(true); if (!first) refresh(space); first = false; beat = window.setInterval(() => { if (Date.now() - heard > PING * 2.4) { drop(); later(); return; } try { w.send("ping"); } catch { /* closing */ } }, PING); };
    w.onmessage = (m) => {
      heard = Date.now(); if (m.data === "pong") return;
      try { for (const a of (JSON.parse(String(m.data)) as { changed?: string[] }).changed ?? []) areas.add(a); } catch { return; }
      if (!flush) flush = window.setTimeout(() => { flush = 0; const now = [...areas]; areas = new Set(); refresh(space, now); /* What someone may do lives in the address book, so an open page changes its buttons at once. */ if (now.includes("people")) refreshBook(); }, 60);
      hear(areas);
    };
    w.onclose = (e) => { drop(); if (e.code === 4001) { removed(e.reason); return; } /* Not let in again: perhaps you were taken out while the line was down. */ if (tries === 1) refreshBook(); later(); };
    w.onerror = () => { /* onclose follows */ };
  }
  const back = () => { if (document.visibilityState === "visible" && (!ws || Date.now() - heard > PING * 1.6)) { drop(); tries = 0; open(); } };
  document.addEventListener("visibilitychange", back); window.addEventListener("online", back); open();
  return () => { stopped = true; clearTimeout(timer); clearTimeout(flush); drop(); document.removeEventListener("visibilitychange", back); window.removeEventListener("online", back); };
}

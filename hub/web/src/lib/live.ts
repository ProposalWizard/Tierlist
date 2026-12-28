/**
 * The live line: the hub says which areas changed, and the open screens ask for those again. Every asking reads the database, and on Cloudflare's
 * free plan the whole hub stops for the day once five million rows were read, posts too. So a page asks no more often than it has to:
 * - Nobody is looking at it: it gathers what changed, and asks once when somebody looks again. A page on a second screen counts as looked at.
 * - One change after another: the first is asked for at once, the next ones together a few seconds later.
 * - New numbers come in all day, one account after another: once an hour is soon enough for a page that is only left open.
 */
import { hear, own, refresh, refreshBook, setLive } from "./hub";

const PING = 25_000, /** What was answered in the last seconds before the line opened is still good: the hub knows what changed since, and says so. */ NEAR = 8_000;
/** How long news waits after the last asking. Things on a whiteboard move under somebody's hand, and what this person did themselves they want to see: neither ever waits. */
const WAIT: Record<string, number> = { things: 0, numbers: 60 * 60_000 }, USUAL = 3_000, OWN = 5_000;

/** `today`: the day it is in the profile. A page that is left open turns to the new day by itself. */
export function startLive(space: string, removed: (why: string) => void, today: () => string = () => ""): () => void {
  let ws: WebSocket | null = null, stopped = false, tries = 0, timer = 0, beat = 0, heard = 0, day = today();
  /* What has to be asked for again: these areas, and everything that was answered before a moment. */
  const news = new Set<string>(), asked = new Map<string, number>(); let before = 0, turn = 0, at = 0;
  const kind = (a: string) => (a in WAIT ? a : "usual"), due = (a: string) => (Date.now() - own.at < OWN ? 0 : (asked.get(kind(a)) ?? 0) + (WAIT[a] ?? USUAL));
  function plan() {
    if (!news.size && !before) return; const now = Date.now(), want = Math.max(now + 60, before ? 0 : Math.min(...[...news].map(due)));
    if (!turn || want < at) { clearTimeout(turn); at = want; turn = window.setTimeout(() => ask(), want - now); }
  }
  function ask(all = false) {
    clearTimeout(turn); turn = 0; if (document.visibilityState !== "visible") return;
    const now = Date.now(), go = [...news].filter((a) => all || due(a) <= now + 50), old = before; for (const a of go) { news.delete(a); asked.set(kind(a), now); } before = 0;
    if (go.length || old || all) refresh(space, go, old, all || now - own.at < OWN); /* What someone may do lives in the address book, so an open page changes its buttons at once. */ if (go.includes("people")) refreshBook(); plan();
  }

  const later = () => { if (stopped) return; clearTimeout(timer); timer = window.setTimeout(open, Math.min(30_000, 800 * 2 ** tries++) * (0.7 + Math.random() * 0.6)); };
  const drop = () => { setLive(null); clearInterval(beat); const w = ws; ws = null; if (w) { w.onclose = w.onmessage = w.onopen = w.onerror = null; try { w.close(); } catch { /* closed */ } } };
  function open() {
    if (stopped || ws) return; clearTimeout(timer);
    const w = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/api/s/${space}/live?age=${NEAR * 2}`); ws = w; heard = Date.now();
    w.onopen = () => {
      tries = 0; day = today(); setLive(space); before = Date.now() - NEAR; plan();
      beat = window.setInterval(() => {
        if (today() !== day) { day = today(); before = Date.now(); plan(); }
        if (Date.now() - heard > PING * 2.4) { drop(); later(); return; } try { w.send("ping"); } catch { /* closing */ }
      }, PING);
    };
    w.onmessage = (m) => {
      heard = Date.now(); if (m.data === "pong") return;
      try { const { changed = [] } = JSON.parse(String(m.data)) as { changed?: string[] }; for (const a of changed) news.add(a); hear(changed); } catch { return; } plan();
    };
    w.onclose = (e) => { drop(); if (e.code === 4001) { removed(e.reason); return; } /* Not let in again: perhaps you were taken out while the line was down. */ if (tries === 1) refreshBook(); later(); };
    w.onerror = () => { /* onclose follows */ };
  }
  const back = () => { if (document.visibilityState !== "visible") return; if (!ws || Date.now() - heard > PING * 1.6) { drop(); tries = 0; open(); } ask(true); };
  document.addEventListener("visibilitychange", back); window.addEventListener("online", back); open();
  return () => { stopped = true; clearTimeout(timer); clearTimeout(turn); drop(); document.removeEventListener("visibilitychange", back); window.removeEventListener("online", back); };
}

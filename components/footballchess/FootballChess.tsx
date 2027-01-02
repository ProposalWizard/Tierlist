"use client";
/** Football Chess: a marble board with a goal at each end, in a small ground full of pawns. This page holds the picture and hears your finger, mouse and keys; the game itself is table.ts. */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { asset } from "@/lib/gameAsset";
import { cleanCode, CODE_LEN, type MakeWire } from "@/lib/party/party";
import type { Desk } from "@/lib/footballchess/rated";
import { Table } from "./table";
import { Game } from "./Hud";
import { Front, Pages } from "./Pages";
import { useTable } from "./Bits";
import "./footballchess.css";

let font = false;
function useFont() { useEffect(() => { if (font || typeof FontFace === "undefined") return; font = true; new FontFace("FcRokkitt", `url(${asset("/footballchess/fonts/rokkitt.woff2")})`, { weight: "500 800", display: "swap" }).load().then((f) => document.fonts.add(f)).catch(() => undefined); }, []); }
const STONES = ["green", "red"];

/** `makeWire` is the live line for playing somebody online; without it the game is all here but that. `desk` is the site's rating; without it online games are friendly. */
export default function FootballChess({ makeWire, desk }: { makeWire?: MakeWire; desk?: Desk }) {
  const root = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null), [t, setT] = useState<Table | null>(null), line = useRef(makeWire); line.current = makeWire; const book = useRef(desk); book.current = desk; useFont();
  useEffect(() => {
    // the canvas is made here, so the page may be mounted twice and still find a fresh one
    const el = document.createElement("canvas"); el.setAttribute("aria-label", "The board"); box.current!.appendChild(el); const q = new URLSearchParams(location.search), code = cleanCode(q.get("join") ?? ""), g = new Table(line.current, book.current); setT(g); if (q.has("test")) (window as unknown as { chess?: Table }).chess = g; for (const s of STONES) root.current?.style.setProperty(`--${s}`, `url("${new URL(asset(`/footballchess/ui-${s}.webp`), location.href).href}")`);
    void g.start(el, code.length === CODE_LEN ? code : ""); // the code leaves the address once this page is here to stay: mounted twice, the second one still needs it
    const tidy = setTimeout(() => { if (code) { q.delete("join"); const s = q.toString(); history.replaceState(null, "", location.pathname + (s ? `?${s}` : "")); } }, 0);
    const at = (e: PointerEvent): [number, number] => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, down = (e: PointerEvent) => { if (e.button > 0) return; e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch { /* not a real finger */ } g.press(...at(e)); }, moved = (e: PointerEvent) => { g.slide(...at(e), e.pointerType === "mouse"); el.style.cursor = g.pointing ? "pointer" : "default"; }, up = (e: PointerEvent) => g.lift(...at(e)), lost = () => g.letGo(), stop = (e: Event) => e.preventDefault(), hide = () => { g.sound.hush(document.hidden); if (!document.hidden) g.wake(); };
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT" || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase(), play = g.page === "table"; let used = true;
      if (k === "escape") { if (g.page === "front") used = false; else if (!play) g.back(); else if (g.mode === "learn") g.skip(); else if (g.past !== null) g.lookAt(null); else if (g.chosen >= 0) { g.chosen = -1; g.refresh(); } else g.open("menu"); } else if (!play) used = false; else if (k === "arrowleft") g.lookBy(-1); else if (k === "arrowright") g.lookBy(1); else if (k === "arrowup" || k === "home") g.lookAt(0); else if (k === "arrowdown" || k === "end") g.lookAt(null); else if (k === "z") g.undo(); else if (k === "h") void g.help(); else used = false; if (used) e.preventDefault();
    };
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", moved); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", lost); el.addEventListener("contextmenu", stop); document.addEventListener("visibilitychange", hide); addEventListener("keydown", key);
    return () => { clearTimeout(tidy); document.removeEventListener("visibilitychange", hide); removeEventListener("keydown", key); g.dispose(); el.remove(); setT(null); };
  }, []);
  return <div ref={root} className="fc" data-star-game><div ref={box} className="fc-board" />{t && <Screen t={t} root={root} />}</div>;
}
function Screen({ t, root }: { t: Table; root: React.RefObject<HTMLDivElement> }) {
  useTable(t); const kind = t.page === "front" ? "front" : t.mode === "learn" ? "learn" : t.mode === "puzzle" ? "puzzle" : "game", under = t.page === "front" || (t.page !== "table" && t.underFront), ready = t.ready || t.broken;
  // the free part of the screen is whatever .fc-hole takes up: the board is fitted to that
  useLayoutEffect(() => { const r = root.current, h = r?.querySelector(".fc-hole"); if (!r || !h) return; const go = () => { const a = r.getBoundingClientRect(), b = h.getBoundingClientRect(); if (b.width && b.height) t.fit(a.width, a.height, { left: b.left - a.left, right: a.right - b.right, top: b.top - a.top, bottom: a.bottom - b.bottom }); }; go(); const ro = new ResizeObserver(go); ro.observe(r); ro.observe(h); return () => ro.disconnect(); }, [t, root, kind, under, ready]);
  return <>{under ? <Front t={t} /> : <Game t={t} />}{t.page !== "front" && t.page !== "table" && <Pages t={t} />}{t.hand && t.page === "table" && <svg className="fc-hand" style={{ left: t.hand.x, top: t.hand.y }} width="62" height="74" viewBox="0 0 54 64" aria-hidden><path d="M20 5c4 0 6 3 6 6v17l3-1c3-1 6 0 7 2 3-1 6 0 7 3 4-1 7 2 7 6v9c0 9-6 15-15 15h-5c-6 0-10-3-13-8L6 40c-2-4 3-8 7-5l2 3V11c0-3 2-6 5-6Z" fill="#fff6e0" stroke="#0f2a1e" strokeWidth="3" strokeLinejoin="round" /><path d="M27 29v8M36 31v7M43 34v5" stroke="#0f2a1e" strokeWidth="2.500" strokeLinecap="round" /></svg>}{t.calling && <div className="fc-call"><b>{t.calling} wants a game</b><button className="fc-go" onClick={() => t.answerCall()}>Play now</button></div>}</>;
}

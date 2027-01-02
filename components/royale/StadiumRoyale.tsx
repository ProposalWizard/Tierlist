"use client";
/**
 * KNOWITBALL FOOTBALL RAIDERS (the folders and the address still say Stadium Royale). Puts the game on the page and passes fingers and keys on. What is shown over the map is all in Interface.tsx and royale.css. Nothing here (or below it) may import from next/*: the game also runs as a plain folder (tools/royale/page.mjs).
 */
import { useEffect, useRef, useState } from "react";
import type { MakeWire } from "@/lib/party/party";
import type { Gate } from "@/lib/royale/grounds";
import { asset } from "./asset";
import { Game } from "./game";
import { Over, Stop } from "./Interface";
import "./royale.css";

let fonts = false;
function useFonts() { useEffect(() => { if (fonts || typeof FontFace === "undefined") return; fonts = true; for (const [n, f, w] of [["SrSofia", "sofia-700", "700"], ["SrSofia", "sofia-900", "900"], ["SrArchivo", "archivo-900", "900"]] as const) new FontFace(n, `url(${asset(`/unsaveable/fonts/${f}.woff2`)})`, { weight: w, ...(n === "SrArchivo" ? { stretch: "62% 125%" } : {}) }).load().then((q) => document.fonts.add(q)).catch(() => undefined); }, []); }
export interface Props { /** the site's line between phones; missing = the game is on its own */ makeWire?: MakeWire; /** real players' grounds; missing = made-up clubs only */ gate?: Gate }
export default function StadiumRoyale({ makeWire, gate }: Props) {
  const root = useRef<HTMLDivElement>(null), [game, setGame] = useState<Game | null>(null), [no3d, setNo] = useState(false), line = useRef(makeWire), door = useRef(gate); useFonts();
  useEffect(() => {
    const box = root.current!, el = document.createElement("canvas"); el.className = "sr-map"; el.setAttribute("aria-label", "The ground"); box.insertBefore(el, box.firstChild); let g: Game; try { g = new Game(box, el, line.current, door.current); } catch (e) { console.error(e); setNo(true); el.remove(); return; } setGame(g); if (new URLSearchParams(location.search).has("test")) (window as unknown as { royale?: Game }).royale = g;
    const ro = new ResizeObserver(() => g.fit()); ro.observe(box); const mine = (e: Event) => (e.target as HTMLElement).tagName === "CANVAS"; const on: [EventTarget, string, (e: never) => void, AddEventListenerOptions?][] = [
      [box, "pointerdown", (e: PointerEvent) => { if (mine(e)) { e.preventDefault(); g.down(e); } }], [box, "pointermove", (e: PointerEvent) => g.over(e)], [box, "pointerup", (e: PointerEvent) => g.up(e)], [box, "pointercancel", (e: PointerEvent) => g.up(e, true)], [box, "wheel", (e: WheelEvent) => mine(e) && g.wheel(e), { passive: false }], [box, "contextmenu", (e: Event) => mine(e) && e.preventDefault()],
      [document, "visibilitychange", () => g.hidden(document.hidden)], [window, "pagehide", () => g.save()], [window, "keydown", (e: KeyboardEvent) => g.key(e)]]; for (const [t, n, f, o] of on) t.addEventListener(n, f as EventListener, o);
    return () => { ro.disconnect(); for (const [t, n, f, o] of on) t.removeEventListener(n, f as EventListener, o); g.dispose(); el.remove(); };
  }, []);
  return <div ref={root} className="sr" data-star-game>{no3d ? <Stop text="This browser cannot draw the game" /> : game && <Over g={game} />}</div>;
}

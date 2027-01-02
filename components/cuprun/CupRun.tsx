"use client";
/** The cup card game (its name is in lib/cuprun/name.ts): a small club, and a cup won with cards, under the floodlights. */
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { asset } from "@/lib/gameAsset";
import type { MakeWire } from "@/lib/party/party";
import { Item } from "./bits";
import { Front, Sheets } from "./front";
import { Game, type View } from "./game";
import { Match, type Mode } from "./match";
import { Online } from "./lobby";
import { Stage, type View as Shot } from "./night/stage";
import { End, Pack, Pay, Road, Shop, Talk } from "./shop";
import "./cuprun.css";

let fonts = false;
function useFonts() { useEffect(() => { if (fonts || typeof FontFace === "undefined") return; fonts = true; for (const [n, f, w] of [["CrSlab", "alfa-slab", "400"], ["CrText", "barlow-600", "600"], ["CrText", "barlow-700", "700"]] as const) new FontFace(n, `url(${asset(`/cuprun/fonts/${f}.woff2`)})`, { weight: w, display: "swap" }).load().then((x) => document.fonts.add(x)).catch(() => undefined); }, []); }
const modeOf = (w: number, h: number): Mode => (w > h && h < 560 ? "short" : w >= 860 && w > h * 0.95 ? "wide" : "phone");

/** `makeWire` is the live line for playing friends. Without it the button still shows, and says where it works. */
export default function CupRun({ makeWire }: { makeWire?: MakeWire }) {
  const [game, setGame] = useState<Game | null>(null), root = useRef<HTMLDivElement>(null), host = useRef<HTMLDivElement>(null), [mode, setMode] = useState<Mode>("phone"); useFonts();
  useLayoutEffect(() => { const el = root.current!, f = () => setMode(modeOf(el.clientWidth, el.clientHeight)); f(); const o = new ResizeObserver(f); o.observe(el); return () => o.disconnect(); }, []);
  useEffect(() => { let keep: Storage | null = null; try { keep = window.localStorage; } catch { keep = null; } const g = new Game(keep), stage = (g.stage = new Stage(host.current!)); stage.readyFns.push(() => g.v.run && g.preview()); setGame(g); if (new URLSearchParams(location.search).has("test")) (window as unknown as { cup?: Game }).cup = g; const hid = () => g.sound.hush(document.hidden); document.addEventListener("visibilitychange", hid); return () => { document.removeEventListener("visibilitychange", hid); g.sound.dispose(); stage.dispose(); g.stage = null; }; }, []);
  return <div ref={root} className="cr" data-star-game data-mode={mode}><div className="cr-night" ref={host} />{game && <Screens g={game} root={root} mode={mode} makeWire={makeWire} />}</div>;
}
const shotOf = (v: View): Shot => { const r = v.run; if (v.page !== "run" && !(v.page === "online" && r?.party)) return "front"; if (!r) return "front"; return v.busy || r.phase === "match" ? "match" : r.phase === "won" ? (r.party ? "front" : "won") : r.phase === "shop" ? (r.open ? "pack" : "shop") : r.phase === "champion" ? "cup" : r.phase === "lost" ? "lost" : "cup"; };
function Screens({ g, root, mode, makeWire }: { g: Game; root: React.RefObject<HTMLDivElement>; mode: Mode; makeWire?: MakeWire }) {
  const v = useSyncExternalStore(g.subscribe, g.get, g.get), r = v.run, p = { g, v, mode }, shot = shotOf(v), code = useRef(typeof location === "undefined" ? null : new URLSearchParams(location.search).get("join"));
  useEffect(() => { const s = g.stage; if (!s) return; s.view(shot); s.loom(v.page === "front" || !r ? 1 : (r.round - 1) / 7); if (shot !== "match") { const el = root.current!; const w = el.clientWidth, h = el.clientHeight, top = shot === "won" || r?.phase === "champion" ? (mode === "phone" ? [0, 60, w, Math.max(150, h - 560)] : mode === "wide" ? [0, 0, w * 0.5, h * 1.02] : [0, 0, w * 0.5, h]) : [0, 0, w, h]; s.frame({ x: top[0], y: top[1], w: top[2], h: top[3] }); } if ((shot === "won" || shot === "cup") && r) { const go = () => s.party(r.phase === "road" || (mode === "phone" && r.phase === "champion") ? [] : Array.from(new Set([...r.best.ids].reverse().map((c) => c.num).concat([9, 10, 7, 8])))); if (s.ready) go(); else s.readyFns.push(go); } if (shot === "cup" && r?.phase === "champion") s.confetti(0, 2, 3); }, [g, shot, root, mode, r?.phase]);
  useEffect(() => { if (code.current) g.set({ page: "online" }); }, [g]);
  useEffect(() => { if (!v.shake || matchMedia("(prefers-reduced-motion: reduce)").matches) return; root.current?.querySelector<HTMLElement>("main")?.animate([0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const k = (1 - i / 7) ** 2 * (3 + v.fire * 7); return { transform: `translate(${(Math.sin(i * 2.9) * k).toFixed(1)}px,${(Math.cos(i * 3.7) * k * 0.7).toFixed(1)}px)` }; }), { duration: 420 }); }, [v.shake, root]); // eslint-disable-line react-hooks/exhaustive-deps
  let page: React.ReactNode; if (v.page === "online") page = <Online {...p} makeWire={makeWire} code={code.current} root={root} />; else if (v.page === "front" || !r) page = <Front {...p} online={() => { g.tap(); code.current = null; g.set({ page: "online" }); }} />; else if (r.phase === "match" || v.busy) page = <Match {...p} r={r} />; else if (r.phase === "won") page = <Pay {...p} r={r} />; else if (r.phase === "shop") page = r.open?.from === "pack" ? <Pack key={`${r.nextId}${r.cash}`} {...p} r={r} /> : r.open?.from === "talk" ? <Talk key={r.nextId + r.deck.length} g={g} r={r} /> : <Shop {...p} r={r} />; else if (r.phase === "road") page = <Road {...p} r={r} />; else page = <End {...p} r={r} />;
  return <>{page}<Sheets {...p} /><Hint g={g} v={v} root={root} mode={mode} />{v.toast && <p className="cr-toast" role="status" key={v.toast.n}>{v.toast.text}</p>}</>;
}
/** The big foam finger: points at the real thing, one idea at a time. */
function Hint({ g, v, root, mode }: { g: Game; v: View; root: React.RefObject<HTMLDivElement>; mode: Mode }) {
  const h = g.hint(), [at, set] = useState<{ x: number; y: number; w: number; down: boolean; say: number | null } | null>(null), key = h?.at ?? "";
  useLayoutEffect(() => { if (!key) return set(null); const find = () => { const el = root.current?.querySelector(`[data-h="${key}"]`), b = el?.getBoundingClientRect(), o = root.current!.getBoundingClientRect(), gap = root.current!.querySelector(".cr-gap")?.getBoundingClientRect(); if (!b) return set(null); const down = b.bottom - o.top > o.height - 130; const next = { x: Math.round(b.left - o.left + b.width / 2), y: Math.round( down ? b.top - o.top + 10 : key.startsWith("card") && mode === "phone" ? b.top - o.top + b.height * 0.44 : b.bottom - o.top - Math.min(26, b.height * 0.3)), w: o.width, down, say: gap && (mode === "phone" || key.startsWith("card")) && key !== "rule" ? gap.bottom - o.top - 62 : key === "next" && mode === "phone" ? (root.current!.querySelector(".cr-about")?.getBoundingClientRect().top ?? b.top) - o.top - 62 : null }; set((p) => (p && p.x === next.x && p.y === next.y && p.w === next.w && p.down === next.down ? p : next)); }; find(); const t = setInterval(find, 220); return () => clearInterval(t); }, [key, root, v.sel.length, v.run?.phase, mode]);
  if (!h || !at) return null; const left = Math.max(8, Math.min(at.w - 258, at.x - 125)); return <div className="cr-hint" data-down={at.down || undefined} style={{ left: 0, top: at.y }}><span style={{ left: at.x }}><Item id="point" /></span><b style={at.say !== null ? { left: at.w / 2 - 125 + (mode === "phone" ? 0 : at.w * 0.08), top: at.say - at.y, bottom: "auto" } : { left }}>{h.text}</b></div>;
}

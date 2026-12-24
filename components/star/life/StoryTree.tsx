"use client";
/**
 * THE STORY TREE (job Q, Harry 28 Nov 2026: "a tree visual of all elements that's animated / walks
 * through"). Draws a story's map (lib/star/life/storyMap.ts): every element a node with its own look
 * and a small picture (the person's face for a 3D talk, a phone, a board, a ball, a film strip, a flag
 * for an ending with what it changes as chips), every answer a line. As the story plays the path
 * lights up node by node and the tree follows the scene; at a choice the branches split out in
 * colour with their words on them. Tap a node to play from there. Scrolls and zooms on a phone.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { CareerState } from "@/lib/star/types";
import { NODE_H, NODE_W, type MapEdge, type MapNode, type StoryMap } from "@/lib/star/life/storyMap";
import { StoryFace } from "./StoryCards";

const LOOK: Record<MapNode["kind"], { icon: string; tint: string; word: string }> = {
  beat: { icon: "📍", tint: "#f5c542", word: "Beat" },
  talk3d: { icon: "🧍", tint: "#4aa8ff", word: "3D talk" },
  phone: { icon: "📱", tint: "#35d0ba", word: "Phone" },
  screen: { icon: "📋", tint: "#a3e635", word: "Game screen" },
  game: { icon: "⚽", tint: "#22c55e", word: "Mini-game" },
  cutscene: { icon: "🎬", tint: "#c084fc", word: "Cut scene" },
  card: { icon: "✉️", tint: "#93c5fd", word: "Card" },
  invite: { icon: "💌", tint: "#f9a8d4", word: "Invitation" },
  offer: { icon: "✨", tint: "#fbbf24", word: "Offer" },
  result: { icon: "↳", tint: "#cbd5e1", word: "Result" },
  ending: { icon: "🏁", tint: "#f5c542", word: "Ending" },
  objective: { icon: "🎯", tint: "#fb923c", word: "Objective" },
};
export const kindLook = (k: MapNode["kind"]) => LOOK[k];
const SPLIT = ["#4aa8ff", "#35d0ba", "#f5b942", "#ff6b6b", "#c084fc", "#a3e635"];

function edgePath(a: MapNode, b: MapNode, back?: boolean): string {
  const x1 = a.x, y1 = a.y + NODE_H / 2, x2 = b.x, y2 = b.y - NODE_H / 2;
  if (back) {
    const side = Math.max(a.x, b.x) + NODE_W / 2 + 26;
    return `M${a.x + NODE_W / 2},${a.y} C${side},${a.y} ${side},${b.y} ${b.x + NODE_W / 2},${b.y}`;
  }
  const dy = Math.max(30, (y2 - y1) * 0.5);
  return `M${x1},${y1} C${x1},${y1 + dy} ${x2},${y2 - dy} ${x2},${y2}`;
}

export interface TreeProps {
  map: StoryMap;
  career: CareerState | null;
  /** Who each cast slot is in this career (for faces). */
  cast: Record<string, string>;
  current: string | null;
  /** This run's path, in order. */
  path: string[];
  /** Nodes played on this device before. */
  seen: Set<string>;
  /** Lines (from>to) played on this device before. */
  seenEdges: Set<string>;
  onTap: (id: string) => void;
  /** Follow the story (scroll the current node into the middle). */
  follow: boolean;
  /** Broken here (red). */
  brokenAt?: string | null;
}

export default function StoryTree({ map, career, cast, current, path, seen, seenEdges, onTap, follow, brokenAt }: TreeProps) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.78);
  const pinch = useRef<{ d: number; s: number } | null>(null);
  const onPath = useMemo(() => new Set(path), [path]);
  const litEdges = useMemo(() => {
    const s = new Set<string>();
    for (let i = 1; i < path.length; i++) s.add(`${path[i - 1]}>${path[i]}`);
    return s;
  }, [path]);
  const lastEdge = path.length > 1 ? `${path[path.length - 2]}>${path[path.length - 1]}` : "";
  const splits = current ? map.out.get(current) ?? [] : [];
  const splitting = splits.length > 1;

  // Follow: the current node to the middle of the box, smoothly.
  useEffect(() => {
    if (!follow || !current || !box.current) return;
    const n = map.byId.get(current);
    if (!n) return;
    const el = box.current;
    el.scrollTo({ left: Math.max(0, n.x * scale - el.clientWidth / 2), top: Math.max(0, n.y * scale - el.clientHeight * 0.42), behavior: "smooth" });
  }, [current, follow, map, scale]);

  // Pinch to zoom (two fingers), ctrl + wheel on a computer.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const dist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const ts = (e: TouchEvent) => { if (e.touches.length === 2) pinch.current = { d: dist(e.touches), s: scale }; };
    const tm = (e: TouchEvent) => {
      if (e.touches.length !== 2 || !pinch.current) return;
      e.preventDefault();
      setScale(Math.max(0.35, Math.min(1.6, pinch.current.s * (dist(e.touches) / pinch.current.d))));
    };
    const te = () => { pinch.current = null; };
    const wh = (e: WheelEvent) => { if (!e.ctrlKey) return; e.preventDefault(); setScale((s) => Math.max(0.35, Math.min(1.6, s * (e.deltaY < 0 ? 1.1 : 0.9)))); };
    el.addEventListener("touchstart", ts, { passive: true });
    el.addEventListener("touchmove", tm, { passive: false });
    el.addEventListener("touchend", te);
    el.addEventListener("wheel", wh, { passive: false });
    return () => { el.removeEventListener("touchstart", ts); el.removeEventListener("touchmove", tm); el.removeEventListener("touchend", te); el.removeEventListener("wheel", wh); };
  }, [scale]);

  const fit = () => { const el = box.current; if (el) setScale(Math.max(0.35, Math.min(1.2, (el.clientWidth - 8) / map.width))); };

  const edgeLook = (e: MapEdge): { cls: string; color?: string } => {
    const id = `${e.from}>${e.to}`;
    const si = splitting ? splits.indexOf(e) : -1;
    if (si >= 0) return { cls: "split", color: SPLIT[si % SPLIT.length] };
    if (litEdges.has(id)) return { cls: id === lastEdge ? "lit new" : "lit" };
    if (seenEdges.has(id)) return { cls: "seen" };
    return { cls: "" };
  };

  return (
    <div className="st-wrap" data-story-tree>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="st-zoom">
        <button type="button" onClick={() => setScale((s) => Math.min(1.6, s * 1.2))} aria-label="Zoom in">＋</button>
        <button type="button" onClick={() => setScale((s) => Math.max(0.35, s / 1.2))} aria-label="Zoom out">－</button>
        <button type="button" onClick={fit} aria-label="Fit">⤢</button>
      </div>
      <div ref={box} className="st-box">
        <div style={{ width: map.width * scale, height: map.height * scale, position: "relative" }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: map.width, height: map.height, transform: `scale(${scale})`, transformOrigin: "0 0" }}>
            <svg width={map.width} height={map.height} className="st-svg" aria-hidden>
              {map.edges.map((e) => {
                const a = map.byId.get(e.from)!, b = map.byId.get(e.to)!;
                const lk = edgeLook(e);
                return <path key={e.id} d={edgePath(a, b, e.back)} className={`st-e ${e.kind} ${lk.cls}`} style={lk.color ? ({ stroke: lk.color } as CSSProperties) : undefined} />;
              })}
            </svg>
            {/* the answers' words on their lines: the branches at a choice big and coloured, the rest small */}
            {map.edges.map((e) => {
              if (!e.label) return null;
              const a = map.byId.get(e.from)!, b = map.byId.get(e.to)!;
              const lk = edgeLook(e);
              const big = lk.cls === "split";
              if (!big && scale < 0.62 && e.kind !== "time") return null;
              const x = e.back ? Math.max(a.x, b.x) + NODE_W / 2 + 20 : (a.x + b.x) / 2;
              const y = e.back ? (a.y + b.y) / 2 : (a.y + NODE_H / 2 + b.y - NODE_H / 2) / 2;
              return (
                <button key={`l-${e.id}`} type="button" className={`st-lab ${e.kind} ${lk.cls}`} style={{ left: x, top: y, ...(lk.color ? { borderColor: lk.color, color: lk.color } : {}) }}
                  onClick={() => onTap(e.to)} title={e.label}>{e.label}</button>
              );
            })}
            {map.nodes.map((n) => {
              const lk = LOOK[n.kind];
              const state = n.id === brokenAt ? "broken" : n.id === current ? "now" : onPath.has(n.id) ? "path" : seen.has(n.id) ? "seen" : "";
              const face = n.kind === "talk3d" && career && n.who ? cast[n.who] : null;
              return (
                <button key={n.id} type="button" className={`st-n k-${n.kind}`} data-state={state} data-node={n.id}
                  style={{ left: n.x - NODE_W / 2, top: n.y - NODE_H / 2, "--tint": lk.tint } as CSSProperties} onClick={() => onTap(n.id)}>
                  <span className="pic">{face && career ? <StoryFace career={career} id={face} size={30} /> : <i>{lk.icon}</i>}</span>
                  <span className="tx">
                    <small>{lk.word}{n.kind === "game" && n.chips[0] ? ` · ${n.chips[0].replace(/^\S+ /, "")}` : n.kind === "screen" && n.chips[0] ? ` · ${n.chips[0].replace(/^\S+ /, "")}` : ""}</small>
                    <b>{n.title}</b>
                    {(n.kind === "result" || n.kind === "ending") && n.chips.length > 0 && <em>{n.chips.slice(0, n.kind === "ending" ? 3 : 2).map((c) => <u key={c}>{c}</u>)}</em>}
                  </span>
                  {state === "seen" && <span className="tick">✓</span>}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

const CSS = `
.st-wrap { position: relative; height: 100%; background: radial-gradient(120% 80% at 50% 0%, #0f1b30, #060a12 70%); }
.st-box { position: absolute; inset: 0; overflow: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; }
.st-zoom { position: absolute; right: 8px; top: 8px; z-index: 5; display: flex; flex-direction: column; gap: 4px; }
.st-zoom button { width: 30px; height: 30px; border-radius: 9px; background: rgba(15,23,42,.88); color: #fff; font-weight: 900; font-size: 14px; border: 1px solid rgba(255,255,255,.18); }
.st-svg { position: absolute; left: 0; top: 0; overflow: visible; }
.st-e { fill: none; stroke: rgba(148,163,184,.28); stroke-width: 2; }
.st-e.time { stroke-dasharray: 5 5; }
.st-e.seen { stroke: rgba(245,197,66,.42); }
.st-e.lit { stroke: #f5c542; stroke-width: 3.5; filter: drop-shadow(0 0 5px rgba(245,197,66,.7)); stroke-dasharray: 10 6; animation: st-flow 1.1s linear infinite; }
.st-e.lit.new { stroke-dasharray: 900; stroke-dashoffset: 900; animation: st-draw .9s ease-out forwards; }
.st-e.split { stroke-width: 3.2; stroke-dasharray: 8 7; animation: st-flow .8s linear infinite; filter: drop-shadow(0 0 4px currentColor); }
@keyframes st-flow { to { stroke-dashoffset: -32; } }
@keyframes st-draw { to { stroke-dashoffset: 0; } }
.st-lab { position: absolute; transform: translate(-50%, -50%); max-width: 118px; padding: 2px 7px; border-radius: 999px; font-size: 9.5px; font-weight: 800; line-height: 1.25;
  color: rgba(226,232,240,.8); background: rgba(8,13,24,.92); border: 1px solid rgba(148,163,184,.28); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; z-index: 2; }
.st-lab.time { color: #fbbf24; border-style: dashed; }
.st-lab.lit { color: #f5c542; border-color: #f5c542; }
.st-lab.split { font-size: 11px; max-width: 150px; z-index: 4; background: rgba(8,13,24,.97); box-shadow: 0 0 14px rgba(0,0,0,.7); animation: st-pop .35s ease-out both; }
@keyframes st-pop { from { transform: translate(-50%, -50%) scale(.6); opacity: 0; } }
.st-n { position: absolute; width: ${NODE_W}px; height: ${NODE_H}px; border-radius: 12px; display: flex; gap: 7px; align-items: center; padding: 6px 7px; text-align: left; z-index: 3;
  background: linear-gradient(180deg, rgba(23,32,52,.97), rgba(12,18,32,.97)); border: 1.5px solid rgba(148,163,184,.25); color: #e2e8f0; transition: transform .25s, box-shadow .25s, opacity .25s; opacity: .72; }
.st-n::before { content: ""; position: absolute; left: 0; top: 8px; bottom: 8px; width: 3px; border-radius: 2px; background: var(--tint); }
.st-n .pic { flex: none; width: 32px; height: 32px; border-radius: 999px; display: grid; place-items: center; background: color-mix(in srgb, var(--tint) 18%, transparent); overflow: hidden; }
.st-n .pic i { font-style: normal; font-size: 17px; }
.st-n .tx { min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.st-n small { font-size: 8.5px; font-weight: 900; letter-spacing: .1em; text-transform: uppercase; color: var(--tint); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.st-n b { font-size: 11px; font-weight: 800; line-height: 1.2; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.st-n em { font-style: normal; display: flex; gap: 3px; flex-wrap: nowrap; overflow: hidden; margin-top: 1px; }
.st-n em u { text-decoration: none; font-size: 8.5px; font-weight: 800; padding: 0 4px; border-radius: 4px; background: rgba(245,197,66,.16); color: #fde68a; white-space: nowrap; }
.st-n.k-beat { border-color: rgba(245,197,66,.5); background: linear-gradient(180deg, #2a2412, #15120a); }
.st-n.k-ending { border-color: #f5c542; background: linear-gradient(180deg, #3a2d0c, #1a1406); }
.st-n.k-cutscene { border-style: dashed; border-color: rgba(192,132,252,.6); }
.st-n.k-result { height: ${NODE_H - 8}px; margin-top: 4px; }
.st-n .tick { position: absolute; right: 5px; top: 3px; font-size: 10px; color: #4ade80; font-weight: 900; }
.st-n[data-state="seen"] { opacity: .92; border-color: rgba(74,222,128,.45); }
.st-n[data-state="path"] { opacity: 1; border-color: #f5c542; box-shadow: 0 0 0 1px rgba(245,197,66,.35); }
.st-n[data-state="now"] { opacity: 1; border-color: #fff; transform: scale(1.08); z-index: 6; box-shadow: 0 0 0 3px var(--tint), 0 0 28px var(--tint); animation: st-pulse 1.6s ease-in-out infinite; }
.st-n[data-state="broken"] { opacity: 1; border-color: #ef4444; box-shadow: 0 0 0 3px #ef4444, 0 0 24px #ef4444; }
@keyframes st-pulse { 50% { box-shadow: 0 0 0 5px var(--tint), 0 0 40px var(--tint); } }
@media (prefers-reduced-motion: reduce) { .st-e.lit, .st-e.split, .st-n[data-state="now"] { animation: none; } .st-e.lit.new { stroke-dashoffset: 0; } }
`;

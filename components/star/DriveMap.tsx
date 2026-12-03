"use client";

/**
 * THE MAP (free driving, 3 Dec 2026; docs/plans/FREE_DRIVE_AND_MAP.md). Harry, 3 Dec: "There's no map in the
 * top right like a GTA or a Zelda."
 *
 *   MiniMap — top right while you drive: it turns with the car (the way you face is up), your car is the
 *             arrow, the roads round you, a letter for each place (one off the edge sits on the rim, the way
 *             GTA does it), the route line to your destination. Tap it to open the full map.
 *   FullMap — the whole map, north up, over the picture: tap a place, then "Go here"; the route line shows.
 *
 * Both draw lib/star/drive3d/scene.ts DriveMapData: the roads as lines (real streets, © OpenStreetMap
 * contributors: the credit is on the full map), the places from lib/star/drive3d/mapPlaces.ts.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import type { DriveMapData, DrivePose } from "@/lib/star/drive3d/scene";
import type { MapPlace, MapPlaceId } from "@/lib/star/drive3d/mapPlaces";

const PAD_M = 28;

interface Baked { cv: HTMLCanvasElement; s: number; x1: number; z1: number; w: number; h: number }

/** The roads, drawn once (north up, +x of the world to the left: the game's left is +x). */
function bake(data: DriveMapData, s: number): Baked {
  const [x0, z0, x1, z1] = [data.bounds[0] - PAD_M, data.bounds[1] - PAD_M, data.bounds[2] + PAD_M, data.bounds[3] + PAD_M];
  const cv = document.createElement("canvas");
  cv.width = Math.ceil((x1 - x0) * s); cv.height = Math.ceil((z1 - z0) * s);
  const g = cv.getContext("2d")!;
  g.lineCap = "round"; g.lineJoin = "round";
  const line = (pts: number[]) => { g.beginPath(); for (let i = 0; i + 1 < pts.length; i += 2) { const X = (x1 - pts[i]) * s, Y = (z1 - pts[i + 1]) * s; if (i) g.lineTo(X, Y); else g.moveTo(X, Y); } g.stroke(); };
  for (const pass of [0, 1]) for (const l of data.lines) {
    if (l.main !== (pass === 1)) continue;
    // a street you cannot get to from your own road is drawn faint
    g.strokeStyle = l.main ? "#f1f5f9" : l.reach === false ? "#46513f" : l.kind === "track" || l.kind === "service" ? "#7c8799" : "#aab4c3";
    g.lineWidth = Math.max(l.main ? 3 : 1.6, l.w * s * (l.main ? 1 : 0.85));
    line(l.pts);
  }
  // the roundabout's island
  g.fillStyle = "#3f5d3a"; g.beginPath(); g.arc((x1 - data.island.x) * s, (z1 - data.island.z) * s, data.island.r * s, 0, Math.PI * 2); g.fill();
  return { cv, s, x1, z1, w: cv.width, h: cv.height };
}

const LAND = "#22301f";

export function MiniMap({ data, pose, onFrame, onOpen, size = 124 }: { data: DriveMapData; pose: () => DrivePose | null; /** the drive's own frames (components/star/Drive3D.tsx): the map redraws on them */ onFrame: (f: () => void) => () => void; onOpen: () => void; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const baked = useMemo(() => bake(data, 1.4), [data]);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = size * dpr; cv.height = size * dpr;
    const g = cv.getContext("2d")!;
    let last = 0;
    /** Metres from the middle to the rim. */
    const RANGE = 85;
    const draw = () => {
      const now = performance.now();
      if (now - last < 45) return; // about 20 a second: a map does not need more
      last = now;
      const p = pose(); if (!p) return;
      const R = size / 2, k = (R - 3) / RANGE;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, size, size);
      g.save();
      g.beginPath(); g.arc(R, R, R - 2, 0, Math.PI * 2); g.clip();
      g.fillStyle = LAND; g.fillRect(0, 0, size, size);
      // the world, turned so the way you face is up, your car in the middle
      g.translate(R, R); g.rotate(p.yaw); g.scale(k / baked.s, k / baked.s);
      g.translate(-(baked.x1 - p.x) * baked.s, -(baked.z1 - p.z) * baked.s);
      g.drawImage(baked.cv, 0, 0);
      if (p.route) {
        g.strokeStyle = "#fde047"; g.lineWidth = 3.4 * baked.s / k; g.lineCap = "round"; g.lineJoin = "round";
        g.beginPath();
        for (let i = 0; i + 1 < p.route.length; i += 2) { const X = (baked.x1 - p.route[i]) * baked.s, Y = (baked.z1 - p.route[i + 1]) * baked.s; if (i) g.lineTo(X, Y); else g.moveTo(X, Y); }
        g.stroke();
      }
      g.restore();
      // the places: a letter each; one beyond the rim sits on it
      const c = Math.cos(p.yaw), s = Math.sin(p.yaw);
      for (const pl of data.places) {
        const u = -(pl.x - p.x) * k, v = -(pl.z - p.z) * k;
        let X = u * c - v * s, Y = u * s + v * c;
        const d = Math.hypot(X, Y), lim = R - 11;
        const far = d > lim; if (far) { X *= lim / d; Y *= lim / d; }
        const isDest = p.dest === pl.id;
        const r = isDest ? 9 : far ? 6.5 : 8;
        g.beginPath(); g.arc(R + X, R + Y, r, 0, Math.PI * 2);
        g.fillStyle = pl.colour; g.globalAlpha = far && !isDest ? 0.8 : 1; g.fill(); g.globalAlpha = 1;
        g.lineWidth = isDest ? 2.6 : 1.4; g.strokeStyle = isDest ? "#fde047" : pl.wanted ? "#ffffff" : "rgba(8,10,16,.85)"; g.stroke();
        g.fillStyle = "#0b0d12"; g.font = `900 ${far && !isDest ? 8.5 : 10}px system-ui, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
        g.fillText(pl.mark, R + X, R + Y + 0.5);
      }
      // north
      { const X = -Math.sin(-p.yaw) * (R - 9), Y = -Math.cos(-p.yaw) * (R - 9); g.fillStyle = "rgba(8,10,16,.8)"; g.beginPath(); g.arc(R + X, R + Y, 7, 0, Math.PI * 2); g.fill(); g.fillStyle = "#f8fafc"; g.font = "900 9px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("N", R + X, R + Y + 0.5); }
      // your car: an arrow, always pointing up
      g.save(); g.translate(R, R);
      g.beginPath(); g.moveTo(0, -9); g.lineTo(6.5, 7); g.lineTo(0, 3.5); g.lineTo(-6.5, 7); g.closePath();
      g.fillStyle = "#ffffff"; g.strokeStyle = "#0b0d12"; g.lineWidth = 1.6; g.fill(); g.stroke();
      g.restore();
      // the rim
      g.beginPath(); g.arc(R, R, R - 2, 0, Math.PI * 2); g.lineWidth = 2.5; g.strokeStyle = "rgba(248,250,252,.85)"; g.stroke();
    };
    draw();
    return onFrame(draw);
  }, [baked, data, pose, size, onFrame]);
  return (
    <button data-drive-minimap aria-label="Open the map" onPointerDown={(e) => e.stopPropagation()} onClick={onOpen}
      style={{ width: size, height: size, padding: 0, border: "none", borderRadius: "50%", background: "transparent", boxShadow: "0 4px 18px rgba(0,0,0,.45)", cursor: "pointer", display: "block" }}>
      <canvas ref={ref} style={{ width: size, height: size, display: "block", borderRadius: "50%" }} />
    </button>
  );
}

export function FullMap({ data, pose, onGo, onClose }: { data: DriveMapData; pose: () => DrivePose | null; onGo: (id: MapPlaceId | null) => void; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);
  const [dim, setDim] = useState<{ w: number; h: number } | null>(null);
  const [sel, setSel] = useState<MapPlaceId | null>(null);
  const [now, setNow] = useState<DrivePose | null>(() => pose());
  const baked = useMemo(() => bake(data, 2), [data]);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const f = () => setDim({ w: el.clientWidth, h: el.clientHeight });
    f(); const ro = new ResizeObserver(f); ro.observe(el);
    const t = window.setInterval(() => setNow(pose()), 250);
    return () => { ro.disconnect(); window.clearInterval(t); };
  }, [pose]);
  // the map fitted into the box, north up
  const fit = dim ? Math.min(dim.w / baked.w, dim.h / baked.h) : 0;
  const ox = dim ? (dim.w - baked.w * fit) / 2 : 0, oy = dim ? (dim.h - baked.h * fit) / 2 : 0;
  const at = (x: number, z: number): [number, number] => [ox + (baked.x1 - x) * baked.s * fit, oy + (baked.z1 - z) * baked.s * fit];
  const routeN = now?.routeN ?? -1;
  useEffect(() => {
    const cv = ref.current; if (!cv || !dim) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = dim.w * dpr; cv.height = dim.h * dpr;
    const g = cv.getContext("2d")!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = LAND; g.fillRect(0, 0, dim.w, dim.h);
    g.drawImage(baked.cv, ox, oy, baked.w * fit, baked.h * fit);
    const p = pose();
    if (p?.route) {
      g.strokeStyle = "#fde047"; g.lineWidth = 4; g.lineCap = "round"; g.lineJoin = "round";
      g.beginPath();
      for (let i = 0; i + 1 < p.route.length; i += 2) { const [X, Y] = at(p.route[i], p.route[i + 1]); if (i) g.lineTo(X, Y); else g.moveTo(X, Y); }
      g.stroke();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baked, dim, routeN]);
  const picked = data.places.find((p) => p.id === sel) ?? null;
  const destId = now?.dest ?? null;
  const car = now && dim ? at(now.x, now.z) : null;
  return (
    <div data-drive-fullmap onPointerDown={(e) => e.stopPropagation()} style={{ position: "absolute", inset: 0, zIndex: 5, background: "#0d120c", display: "flex", flexDirection: "column", color: "#f8fafc", fontFamily: "system-ui, sans-serif" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 14px 8px" }}>
        <div style={{ fontSize: 17, fontWeight: 900 }}>Map</div>
        <button data-drive-map-close onClick={onClose} aria-label="Close the map" style={{ width: 38, height: 38, borderRadius: 19, border: "none", background: "rgba(255,255,255,.14)", color: "#fff", fontSize: 18, fontWeight: 900, cursor: "pointer" }}>✕</button>
      </div>
      <div ref={box} style={{ position: "relative", flex: 1, minHeight: 0, margin: "0 10px", borderRadius: 16, overflow: "hidden", background: LAND }}>
        <canvas ref={ref} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
        {dim && data.places.map((p) => {
          const [X, Y] = at(p.x, p.z);
          const on = sel === p.id, isDest = destId === p.id;
          return (
            <button key={p.id} data-map-place={p.id} onClick={() => setSel(p.id)} aria-label={p.name}
              style={{ position: "absolute", left: X - 22, top: Y - 22, width: 44, height: 44, padding: 0, border: "none", background: "transparent", cursor: "pointer" }}>
              <span style={{ position: "absolute", left: 9, top: 9, width: 26, height: 26, borderRadius: 13, background: p.colour, color: "#0b0d12", fontWeight: 900, fontSize: 13, display: "grid", placeItems: "center", border: isDest ? "3px solid #fde047" : on ? "3px solid #fff" : "2px solid rgba(8,10,16,.85)", boxSizing: "border-box", boxShadow: p.wanted ? "0 0 0 4px rgba(255,255,255,.35)" : "none" }}>{p.mark}</span>
            </button>
          );
        })}
        {car && now && (
          <div data-map-car style={{ position: "absolute", left: car[0] - 9, top: car[1] - 9, width: 18, height: 18, transform: `rotate(${-now.yaw}rad)`, pointerEvents: "none" }}>
            <svg width="18" height="18" viewBox="-9 -9 18 18"><path d="M0 -8 L6 7 L0 3.5 L-6 7 Z" fill="#fff" stroke="#0b0d12" strokeWidth="1.5" /></svg>
          </div>
        )}
        <div style={{ position: "absolute", top: 8, left: 8, width: 26, height: 26, borderRadius: 13, background: "rgba(8,10,16,.75)", display: "grid", placeItems: "center", fontSize: 11, fontWeight: 900, pointerEvents: "none" }}>N↑</div>
        <div data-map-credit style={{ position: "absolute", right: 8, bottom: 6, fontSize: 10, fontWeight: 700, color: "rgba(248,250,252,.8)", pointerEvents: "none" }}>Streets {data.credit}</div>
      </div>
      {/* every place as a row too: easier than a small dot under a thumb */}
      <div style={{ display: "flex", gap: 6, overflowX: "auto", padding: "8px 10px 0", flexShrink: 0 }}>
        {data.places.map((p) => (
          <button key={p.id} data-map-row={p.id} onClick={() => setSel(p.id)} style={{ flexShrink: 0, height: 36, padding: "0 11px", borderRadius: 18, border: sel === p.id ? "2px solid #fff" : "1px solid rgba(255,255,255,.22)", background: destId === p.id ? "#fde047" : "rgba(8,10,16,.78)", color: destId === p.id ? "#111" : "#f8fafc", fontWeight: 800, fontSize: 12.5, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 16, height: 16, borderRadius: 8, background: p.colour, color: "#0b0d12", fontSize: 10, fontWeight: 900, display: "grid", placeItems: "center" }}>{p.mark}</span>{p.name}{p.wanted ? " ★" : ""}
          </button>
        ))}
      </div>
      <div style={{ padding: "8px 12px 14px", minHeight: 92, flexShrink: 0 }}>
        {picked ? (
          <div data-map-card style={{ padding: "10px 12px", borderRadius: 14, background: "rgba(8,10,16,.92)", borderTop: `3px solid ${picked.colour}` }}>
            <div style={{ fontSize: 15.5, fontWeight: 900 }}>{picked.name}{picked.wanted ? " · a story is waiting here" : picked.unlocked ? " · opened by a story" : ""}</div>
            <div style={{ fontSize: 12.5, lineHeight: 1.35, color: "#cbd5e1", marginTop: 3 }}>{picked.line}</div>
            <div style={{ display: "flex", gap: 8, marginTop: 9 }}>
              {destId === picked.id
                ? <button data-map-clear onClick={() => onGo(null)} style={mapBtn(false)}>Clear destination</button>
                : <button data-map-go onClick={() => { onGo(picked.id); onClose(); }} style={mapBtn(true)}>Go here</button>}
            </div>
          </div>
        ) : (
          <div style={{ fontSize: 12.5, fontWeight: 700, color: "#cbd5e1", padding: "10px 4px" }}>Tap a place to set it as your destination. The yellow line is the way there.</div>
        )}
      </div>
    </div>
  );
}

const mapBtn = (primary: boolean): React.CSSProperties => ({ flex: 1, height: 42, borderRadius: 11, border: primary ? "none" : "1px solid rgba(255,255,255,.28)", background: primary ? "#facc15" : "transparent", color: primary ? "#111" : "#f8fafc", fontWeight: 900, fontSize: 14, cursor: "pointer" });

export type { MapPlace };

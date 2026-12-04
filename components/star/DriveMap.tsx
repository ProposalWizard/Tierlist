"use client";

/**
 * THE MAP (free driving, 3 Dec 2026; docs/plans/FREE_DRIVE_AND_MAP.md). Harry, 3 Dec: "There's no map in the
 * top right like a GTA or a Zelda." Then, the same day: "I don't like how flat the map is, let's give it some
 * textures and when going full screen it should have that Ocarina 3D vibe."
 *
 *   MiniMap — top right while you drive: it turns with the car (the way you face is up). Painted ground, roads
 *             with a kerb and a centre line, every building a small block with a shadow, a picture for each
 *             place (one off the edge sits on the rim), the route line. Tap it to open the full map.
 *   FullMap — a 3D MODEL of the neighbourhood on a board (lib/star/drive3d/map3d.ts): drag to turn it, pinch
 *             or the buttons to zoom, tap a place (it lifts), then "Go here". It is drawn by the drive's own
 *             renderer on the drive's own canvas, so this screen is see-through over it.
 *             On Low 3D quality (or if the model cannot be made): the same painted map, flat, north up.
 *
 * PLACES A STORY ADDS (3 Dec 2026): a place that is new rises out of the board when the map opens (the camera
 * glides to it, a small burst, a card "New: Your kart track"); a temporary place (a mission) has a pulsing ring
 * and a small clock, and its card says when you must be there by; one whose mission is over sinks back in.
 *
 * Neither has a loop of its own: both redraw on the drive's frames (components/star/Drive3D.tsx).
 * The roads are real streets, © OpenStreetMap contributors: the credit is on the full map. No street names.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import type { DriveMapData, DrivePose } from "@/lib/star/drive3d/scene";
import type { MapPlace, MapPlaceId } from "@/lib/star/drive3d/mapPlaces";
import { paintMap, drawBadge, drawUnknownBadge, eraseFogCell, fogLayer } from "@/lib/star/drive3d/mapPaint";
import { cellMid, FOG_CELL, toldByStory, type Fog } from "@/lib/star/towns/fog";
import type { TownListItem } from "@/lib/star/towns/towns";

/** Is a place known on this town's map (towns): passed, always known, or a story told you where it is. */
export const placeKnown = (fog: Fog, p: MapPlace) => fog.known(p.id) || toldByStory(p);
import { drawFootMarks, drawYou } from "@/lib/star/drive3d/footMarks";
import type { MapDiorama } from "@/lib/star/drive3d/map3d";

type OnFrame = (f: () => void) => () => void;

/** The ground beyond the painted map. */
const LAND = "#3d7436";

/** TOWNS (3 Dec 2026): the fog of this town, and the squares and places just found (the reveal plays on them). */
export interface FogFeed { fog: Fog; reveals: { i: number; t0: number }[]; finds: { id: MapPlaceId; t0: number }[] }

/** How long a square's reveal takes on the mini-map (ms). */
const REVEAL_MS = 700;

export function MiniMap({ data, pose, onFrame, onOpen, size = 124, fog }: { data: DriveMapData; pose: () => DrivePose | null; /** the drive's own frames (components/star/Drive3D.tsx): the map redraws on them */ onFrame: OnFrame; onOpen: () => void; size?: number; fog?: FogFeed | null }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const baked = useMemo(() => paintMap(data, { s: 1.5 }), [data]);
  // the fog's own layer: cut further as you pass (the reveal)
  const layer = useMemo(() => (fog ? fogLayer(data, baked, fog.fog) : null), [data, baked, fog]);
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
      const R = size / 2, k = (R - 4) / RANGE;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, size, size);
      g.save();
      g.beginPath(); g.arc(R, R, R - 3, 0, Math.PI * 2); g.clip();
      g.fillStyle = LAND; g.fillRect(0, 0, size, size);
      // the world, turned so the way you face is up, your car in the middle
      g.translate(R, R); g.rotate(p.yaw); g.scale(k / baked.s, k / baked.s);
      g.translate(-(baked.x1 - p.x) * baked.s, -(baked.z1 - p.z) * baked.s);
      g.drawImage(baked.cv, 0, 0);
      if (layer && fog) {
        // the reveal: each square just seen opens out of the fog as a soft circle, with a bright ring going out
        const lg = layer.getContext("2d")!;
        const rings: [number, number, number][] = [];
        fog.reveals.splice(0, fog.reveals.length, ...fog.reveals.filter((r) => {
          const q = Math.min(1, (now - r.t0) / REVEAL_MS), e = 1 - Math.pow(1 - q, 3);
          eraseFogCell(lg, baked, r.i, e);
          if (q < 1) { const [mx, mz] = cellMid(r.i); rings.push([(baked.x1 - mx) * baked.s, (baked.z1 - mz) * baked.s, q]); }
          return q < 1;
        }));
        g.drawImage(layer, 0, 0);
        // one ring per patch, not per square (they come in a band)
        const shown: [number, number][] = [];
        for (const [x, y, q] of rings) {
          if (shown.some(([a, b]) => Math.hypot(a - x, b - y) < FOG_CELL * 2.2 * baked.s)) continue;
          shown.push([x, y]);
          g.beginPath(); g.arc(x, y, FOG_CELL * baked.s * (0.4 + q * 1.3), 0, Math.PI * 2);
          g.lineWidth = (2.2 * baked.s) / k; g.strokeStyle = `rgba(255,248,200,${(1 - q) * 0.8})`; g.stroke();
        }
      }
      if (p.route) {
        g.lineCap = "round"; g.lineJoin = "round";
        const path = () => { g.beginPath(); for (let i = 0; i + 1 < p.route!.length; i += 2) { const X = (baked.x1 - p.route![i]) * baked.s, Y = (baked.z1 - p.route![i + 1]) * baked.s; if (i) g.lineTo(X, Y); else g.moveTo(X, Y); } g.stroke(); };
        g.strokeStyle = "rgba(60,40,0,.75)"; g.lineWidth = 5.4 * baked.s / k; path();
        g.strokeStyle = "#ffe14a"; g.lineWidth = 3.4 * baked.s / k; path();
      }
      g.restore();
      // the edge goes dark, like looking down a glass
      { const v = g.createRadialGradient(R, R, R * 0.55, R, R, R - 2); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(4,10,6,.5)"); g.fillStyle = v; g.beginPath(); g.arc(R, R, R - 3, 0, Math.PI * 2); g.fill(); }
      // the places: a picture each; one beyond the rim sits on it
      const c = Math.cos(p.yaw), s = Math.sin(p.yaw);
      for (const pl of data.places) {
        if (pl.gone) continue;
        const u = -(pl.x - p.x) * k, v = -(pl.z - p.z) * k;
        let X = u * c - v * s, Y = u * s + v * c;
        const d = Math.hypot(X, Y), lim = R - 13;
        const far = d > lim; if (far) { X *= lim / d; Y *= lim / d; }
        const isDest = p.dest === pl.id;
        if (d < 13 && !isDest) continue; // you are parked on it: the arrow is enough
        // a temporary place (a mission): an amber ring pulsing out from it
        if (pl.temp) { const f = (now / 1300) % 1; g.beginPath(); g.arc(R + X, R + Y, 10 + f * 9, 0, Math.PI * 2); g.lineWidth = 2.4; g.strokeStyle = `rgba(251,146,60,${(1 - f) * 0.95})`; g.stroke(); }
        // towns: a place you have not been past is a grey "?"; one just found flashes as its picture comes in
        if (fog && !isDest && !placeKnown(fog.fog, pl)) { drawUnknownBadge(g, R + X, R + Y, far ? 7 : 8.5); continue; }
        const found = fog?.finds.find((f) => f.id === pl.id);
        if (found) { const q = Math.min(1, (now - found.t0) / 900); if (q < 1) { g.beginPath(); g.arc(R + X, R + Y, 9 + q * 14, 0, Math.PI * 2); g.lineWidth = 3; g.strokeStyle = `rgba(255,248,200,${1 - q})`; g.stroke(); } }
        drawBadge(g, pl, R + X, R + Y, isDest ? 10 : far ? 7.5 : 9, { dest: isDest, far });
      }
      // north: a red notch on the rim (it never hides a place)
      { g.save(); g.translate(R, R); g.rotate(p.yaw + Math.PI); g.beginPath(); g.moveTo(0, R - 0.5); g.lineTo(4.6, R - 7.5); g.lineTo(-4.6, R - 7.5); g.closePath(); g.fillStyle = "#ef4444"; g.strokeStyle = "#fff"; g.lineWidth = 1.3; g.fill(); g.stroke(); g.restore(); }
      // your car: an arrow, always pointing up, with a shadow
      // (out of the car: a walker or a bike, and your parked car, the bike and a street moment where they stand)
      drawFootMarks(g, p, R, k);
      drawYou(g, p.mode, R);
      // the rim: a dark band with a pale lip, lit from the top left
      g.beginPath(); g.arc(R, R, R - 2.2, 0, Math.PI * 2); g.lineWidth = 4.4; g.strokeStyle = "#141a20"; g.stroke();
      { const rim = g.createLinearGradient(0, 0, size, size); rim.addColorStop(0, "#f8f1d2"); rim.addColorStop(0.5, "#b89c58"); rim.addColorStop(1, "#5e4a22"); g.beginPath(); g.arc(R, R, R - 2.2, 0, Math.PI * 2); g.lineWidth = 2; g.strokeStyle = rim; g.stroke(); }
    };
    draw();
    return onFrame(draw);
  }, [baked, data, pose, size, onFrame, fog, layer]);
  return (
    <button data-drive-minimap aria-label="Open the map" onPointerDown={(e) => e.stopPropagation()} onClick={onOpen}
      style={{ width: size, height: size, padding: 0, border: "none", borderRadius: "50%", background: "transparent", boxShadow: "0 5px 18px rgba(0,0,0,.5)", cursor: "pointer", display: "block" }}>
      <canvas ref={ref} style={{ width: size, height: size, display: "block", borderRadius: "50%" }} />
    </button>
  );
}

/** A place's picture as a small round badge (the chips, the flat map's markers). */
function PlaceIcon({ p, size, dest, picked }: { p: MapPlace; size: number; dest?: boolean; picked?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1), box = size + 8;
    cv.width = cv.height = box * dpr;
    const g = cv.getContext("2d")!; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, box, box);
    if (p.unknown) drawUnknownBadge(g, box / 2, box / 2, size / 2); else drawBadge(g, p, box / 2, box / 2, size / 2, { dest, picked });
  }, [p, size, dest, picked]);
  return <canvas ref={ref} style={{ width: size + 8, height: size + 8, margin: -4, display: "block", flexShrink: 0, pointerEvents: "none" }} />;
}

export function FullMap({ data, pose, onGo, onClose, onFrame, overlay, onShown, select, towns, onTown, townName }: {
  /** Open with this place picked (its card up). */
  select?: MapPlaceId;
  /** TOWNS (3 Dec 2026): every town you have lived in, the one you are in first. With `onTown`, the "Towns" button. */
  towns?: (TownListItem & { here?: boolean; waiting?: number; built?: number })[];
  /** A town was picked from the list (the trip there is the caller's). */
  onTown?: (id: string) => void;
  /** The name of the town this map is of (shown under "Map"). */
  townName?: string;
  data: DriveMapData; pose: () => DrivePose | null; onGo: (id: MapPlaceId | null) => void; onClose: () => void;
  /** The new places have been shown rising and the ended ones sinking (their keys): they need not be shown again. */
  onShown?: (r: { fresh: MapPlaceId[]; gone: MapPlaceId[] }) => void;
  /** the drive's own frames */ onFrame?: OnFrame;
  /** hand the drive a picture to draw instead of its own (lib/star/drive3d/scene.ts `overlay`): the 3D map */
  overlay?: (draw: ((renderer: any, dt: number) => void) | null) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);
  const needle = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLDivElement>(null);
  const dio = useRef<MapDiorama | null>(null);
  const [dim, setDim] = useState<{ w: number; h: number } | null>(null);
  const [sel, setSel] = useState<MapPlaceId | null>(select ?? null);
  const [townsOpen, setTownsOpen] = useState(false);
  const [now, setNow] = useState<DrivePose | null>(() => pose());
  /** "3d": the model is up · "flat": the painted map · "wait": the model is being made */
  /** The place being shown rising ("new") or sinking ("gone"), for the name card. */
  const [moment, setMoment] = useState<{ id: MapPlaceId; name: string; kind: "new" | "gone" } | null>(null);
  /** Places that have sunk: off the chips and the flat map. */
  const [sunk, setSunk] = useState(false);
  const shownRef = useRef(onShown); shownRef.current = onShown;
  const toShow = useMemo(() => ({ fresh: data.places.filter((p) => p.fresh && !p.gone).map((p) => p.id), gone: data.places.filter((p) => p.gone).map((p) => p.id) }), [data]);
  const [mode, setMode] = useState<"wait" | "3d" | "flat">(() => (overlay && onFrame && data.tier !== "low" ? "wait" : "flat"));

  useEffect(() => {
    const el = box.current; if (!el) return;
    const f = () => setDim({ w: el.clientWidth, h: el.clientHeight });
    f(); const ro = new ResizeObserver(f); ro.observe(el);
    const t = window.setInterval(() => setNow(pose()), 250);
    return () => { ro.disconnect(); window.clearInterval(t); };
  }, [pose]);

  // ── the 3D model: made once, drawn by the drive's loop in place of the drive's picture ──
  useEffect(() => {
    if (mode === "flat" || !overlay || !onFrame) return;
    let gone = false, off: (() => void) | null = null, made: MapDiorama | null = null;
    import("@/lib/star/drive3d/map3d").then((m) => m.createMapDiorama(data, pose)).then((d) => {
      if (gone) { d.dispose(); return; }
      made = d; dio.current = d;
      (window as any).__map3d = d;
      const place = () => {
        const r = root.current?.getBoundingClientRect(), b = box.current?.getBoundingClientRect();
        if (r && b) d.setBox(b.left - r.left + b.width / 2, b.top - r.top + b.height / 2, b.width, b.height);
      };
      place();
      // the new places rise, the ended ones sink, one after another (lib/star/drive3d/map3d.ts play)
      let said = "";
      if (toShow.fresh.length || toShow.gone.length) d.play([...toShow.gone.map((id) => ({ id, kind: "sink" as const })), ...toShow.fresh.map((id) => ({ id, kind: "rise" as const }))], () => { setSunk(true); shownRef.current?.(toShow); });
      overlay((renderer, dt) => { try { d.draw(renderer, dt); } catch (e) { console.error("map3d", e); overlay(null); setMode("flat"); } });
      // the words that follow the model (north, the picked place's name): moved on the drive's frames, no state
      off = onFrame(() => {
        place();
        if (needle.current) needle.current.style.transform = `rotate(${d.hud.north}rad)`;
        const c = d.hud.card, key = c ? `${c.id}|${c.kind}` : "";
        if (key !== said) { said = key; setMoment(c ? { id: c.id, name: c.name, kind: c.kind } : null); }
        const l = label.current, at = d.hud.label, r = root.current?.getBoundingClientRect(), b = box.current?.getBoundingClientRect();
        if (l) { if (at && r && b) { l.style.display = "block"; l.style.left = `${Math.max(60, Math.min(b.width - 60, at.x - (b.left - r.left)))}px`; l.style.top = `${Math.max(26, at.y - (b.top - r.top))}px`; } else l.style.display = "none"; }
      });
      setMode("3d");
    }).catch((e) => { if (!gone) { console.error("map3d", e); setMode("flat"); } });
    return () => { gone = true; off?.(); overlay(null); made?.dispose(); dio.current = null; if ((window as any).__map3d === made) delete (window as any).__map3d; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, overlay, onFrame, mode === "flat"]);
  useEffect(() => { dio.current?.select(sel); }, [sel, mode]);
  // the flat map (a weak phone) has no model to rise: it says so in words, once
  useEffect(() => {
    if (mode !== "flat" || !(toShow.fresh.length || toShow.gone.length)) return;
    const t = window.setTimeout(() => { setSunk(true); shownRef.current?.(toShow); }, 2600);
    return () => window.clearTimeout(t);
  }, [mode, toShow]);
  const listed = data.places.filter((p) => !p.gone);
  const flatNews = mode === "flat" && !sunk ? [...data.places.filter((p) => p.gone).map((p) => `Gone: ${p.name}`), ...data.places.filter((p) => p.fresh && !p.gone).map((p) => `New: ${p.name}`)] : [];

  // ── the flat map: the same paint, north up, fitted into the box ──
  const flat = mode === "flat";
  const baked = useMemo(() => (flat ? paintMap(data, { s: 2.4, fog: data.fog }) : null), [data, flat]);
  const fit = dim && baked ? Math.min(dim.w / baked.w, dim.h / baked.h) : 0;
  const ox = dim && baked ? (dim.w - baked.w * fit) / 2 : 0, oy = dim && baked ? (dim.h - baked.h * fit) / 2 : 0;
  const at = (x: number, z: number): [number, number] => (baked ? [ox + (baked.x1 - x) * baked.s * fit, oy + (baked.z1 - z) * baked.s * fit] : [0, 0]);
  const routeN = now?.routeN ?? -1;
  useEffect(() => {
    const cv = ref.current; if (!cv || !dim || !baked) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = dim.w * dpr; cv.height = dim.h * dpr;
    const g = cv.getContext("2d")!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = "#0d120c"; g.fillRect(0, 0, dim.w, dim.h);
    g.imageSmoothingQuality = "high";
    g.drawImage(baked.cv, ox, oy, baked.w * fit, baked.h * fit);
    const p = pose();
    if (p?.route) {
      g.lineCap = "round"; g.lineJoin = "round";
      const path = () => { g.beginPath(); for (let i = 0; i + 1 < p.route!.length; i += 2) { const [X, Y] = at(p.route![i], p.route![i + 1]); if (i) g.lineTo(X, Y); else g.moveTo(X, Y); } g.stroke(); };
      g.strokeStyle = "rgba(60,40,0,.8)"; g.lineWidth = 6.5; path();
      g.strokeStyle = "#ffe14a"; g.lineWidth = 4; path();
    }
    // the edges go dark
    const v = g.createRadialGradient(dim.w / 2, dim.h / 2, Math.min(dim.w, dim.h) * 0.45, dim.w / 2, dim.h / 2, Math.hypot(dim.w, dim.h) * 0.56);
    v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.5)"); g.fillStyle = v; g.fillRect(0, 0, dim.w, dim.h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baked, dim, routeN]);

  // ── fingers on the model: one drags it round, two zoom, a tap picks ──
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const tap = useRef<{ x: number; y: number; t: number; moved: number } | null>(null);
  const pinch = useRef(0);
  const local = (e: { clientX: number; clientY: number }) => { const r = root.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const down = (e: React.PointerEvent) => {
    if (mode !== "3d") return;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    tap.current = fingers.current.size === 1 ? { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 } : null;
    pinch.current = 0;
  };
  const move = (e: React.PointerEvent) => {
    const f = fingers.current.get(e.pointerId), d = dio.current; if (!f || !d) return;
    const dx = e.clientX - f.x, dy = e.clientY - f.y;
    f.x = e.clientX; f.y = e.clientY;
    if (fingers.current.size === 1) { d.drag(dx, dy); if (tap.current) tap.current.moved += Math.abs(dx) + Math.abs(dy); }
    else if (fingers.current.size === 2) {
      const [a, b] = Array.from(fingers.current.values());
      const gap = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch.current > 0 && gap > 0) d.zoom(gap / pinch.current);
      pinch.current = gap;
    }
  };
  const up = (e: React.PointerEvent) => {
    const d = dio.current, tp = tap.current;
    fingers.current.delete(e.pointerId); pinch.current = 0; tap.current = null;
    if (d && tp && tp.moved < 9 && performance.now() - tp.t < 450) { const q = local(e); setSel(d.pick(q.x, q.y)); }
  };

  const picked = listed.find((p) => p.id === sel) ?? null;
  const destId = now?.dest ?? null;
  const car = now && dim && flat ? at(now.x, now.z) : null;
  const far = picked ? data.distTo?.(picked.id) ?? null : null;
  const three = mode !== "flat";
  const round: React.CSSProperties = { width: 40, height: 40, borderRadius: 20, border: "1px solid rgba(255,255,255,.22)", background: "rgba(8,10,16,.72)", color: "#fff", fontSize: 20, fontWeight: 900, cursor: "pointer", display: "grid", placeItems: "center", padding: 0 };
  return (
    <div ref={root} data-drive-fullmap={mode} onPointerDown={(e) => e.stopPropagation()} style={{ position: "absolute", inset: 0, zIndex: 5, background: three ? (mode === "wait" ? "#0b1110" : "transparent") : "#0d120c", display: "flex", flexDirection: "column", color: "#f8fafc", fontFamily: "system-ui, sans-serif" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 14px 8px", background: three ? "linear-gradient(rgba(6,9,12,.75), rgba(6,9,12,0))" : "none" }}>
        <div>
          <div style={{ fontSize: 17, fontWeight: 900, letterSpacing: 0.3 }}>{townName ? `Map · ${townName}` : "Map"}</div>
          {three && <div style={{ fontSize: 11, fontWeight: 700, color: "rgba(226,232,240,.75)", marginTop: 1 }}>Drag to turn · pinch to zoom · tap a place</div>}
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {towns && onTown && towns.length > 0 && (
            <button data-map-towns onClick={() => setTownsOpen((o) => !o)} style={{ height: 38, padding: "0 13px", borderRadius: 19, border: townsOpen ? "2px solid #fde047" : "1px solid rgba(255,255,255,.22)", background: "rgba(8,10,16,.72)", color: "#fff", fontWeight: 900, fontSize: 13, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
              <svg width="16" height="16" viewBox="-8 -8 16 16"><path d="M-7 6 V-1 L-3 -4 L1 -1 V6 Z M1 6 V-5 L4 -7 L7 -5 V6 Z" fill="#fde047" /></svg>Towns{towns.length > 1 ? ` · ${towns.length}` : ""}
            </button>
          )}
          <button data-drive-map-close onClick={onClose} aria-label="Close the map" style={{ ...round, width: 38, height: 38, fontSize: 18 }}>✕</button>
        </div>
      </div>
      {/* TOWNS: the one you are in first, then the old ones with the club and the years */}
      {townsOpen && towns && onTown && (
        <div data-map-towns-list onPointerDown={(e) => e.stopPropagation()} style={{ position: "absolute", top: 60, left: 10, right: 10, zIndex: 8, maxWidth: 440, margin: "0 auto", borderRadius: 16, background: "rgba(8,10,16,.96)", border: "1px solid rgba(255,255,255,.14)", boxShadow: "0 16px 40px rgba(0,0,0,.6)", padding: "10px 10px 8px" }}>
          <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: 1.4, textTransform: "uppercase", color: "#94a3b8", padding: "2px 6px 8px" }}>Your towns</div>
          {towns.map((t) => (
            <button key={t.id} data-map-town={t.id} disabled={!!t.here} onClick={() => { setTownsOpen(false); onTown(t.id); }}
              style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, textAlign: "left", padding: "10px 10px", marginBottom: 6, borderRadius: 12, border: t.here ? "2px solid #fde047" : "1px solid rgba(255,255,255,.12)", background: t.here ? "rgba(253,224,71,.08)" : "rgba(255,255,255,.04)", color: "#f8fafc", cursor: t.here ? "default" : "pointer" }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 15.5, fontWeight: 900 }}>{t.name}{t.current ? <span style={{ fontSize: 11, fontWeight: 900, color: "#0b0d12", background: "#fde047", borderRadius: 6, padding: "1px 6px", marginLeft: 7, verticalAlign: 2 }}>HOME</span> : null}</div>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: "#cbd5e1", marginTop: 2 }}>{t.club} · {t.years}{t.built ? ` · ${t.built} place${t.built === 1 ? "" : "s"} you built` : ""}</div>
                {t.waiting ? <div style={{ fontSize: 12, fontWeight: 900, color: "#fdba74", marginTop: 2 }}>★ A story is waiting here</div> : null}
              </div>
              <div style={{ fontSize: 12.5, fontWeight: 900, color: t.here ? "#fde047" : "#f8fafc", whiteSpace: "nowrap" }}>{t.here ? "You are here" : t.current ? "Go home ›" : "Visit ›"}</div>
            </button>
          ))}
        </div>
      )}
      <div ref={box} data-map-box onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onWheel={(e) => dio.current?.zoom(e.deltaY < 0 ? 1.12 : 1 / 1.12)}
        style={{ position: "relative", flex: 1, minHeight: 0, margin: flat ? "0 10px" : 0, borderRadius: flat ? 16 : 0, overflow: "hidden", background: flat ? "#0d120c" : "transparent", touchAction: "none" }}>
        {flat && <canvas ref={ref} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />}
        {flat && dim && listed.map((p) => {
          const [X, Y] = at(p.x, p.z);
          return (
            <button key={p.id} data-map-place={p.id} onClick={() => setSel(p.id)} aria-label={p.name}
              style={{ position: "absolute", left: X - 22, top: Y - 22, width: 44, height: 44, padding: 0, border: "none", background: "transparent", cursor: "pointer", display: "grid", placeItems: "center", zIndex: sel === p.id ? 2 : 1, borderRadius: 22, boxShadow: p.temp ? "0 0 0 3px rgba(251,146,60,.85)" : "none" }}>
              <PlaceIcon p={p} size={sel === p.id ? 32 : 28} dest={destId === p.id} picked={sel === p.id} />
            </button>
          );
        })}
        {car && now && (
          <div data-map-car style={{ position: "absolute", left: car[0] - 11, top: car[1] - 11, width: 22, height: 22, transform: `rotate(${-now.yaw}rad)`, pointerEvents: "none", zIndex: 3, filter: "drop-shadow(0 2px 2px rgba(0,0,0,.5))" }}>
            <svg width="22" height="22" viewBox="-11 -11 22 22"><path d="M0 -9.5 L7 8 L0 4 L-7 8 Z" fill="#fff" stroke="#0b0d12" strokeWidth="1.6" strokeLinejoin="round" /></svg>
          </div>
        )}
        {/* north: on the model it turns with the view */}
        <div style={{ position: "absolute", top: 6, left: 12, width: 38, height: 38, borderRadius: 19, background: "rgba(8,10,16,.72)", border: "1px solid rgba(255,255,255,.22)", pointerEvents: "none" }}>
          <div ref={needle} data-map-north style={{ position: "absolute", inset: 0 }}>
            <svg width="38" height="38" viewBox="-19 -19 38 38"><path d="M0 -14 L5 0 L-5 0 Z" fill="#f87171" /><path d="M0 14 L5 0 L-5 0 Z" fill="#e2e8f0" /><text x="0" y="-4.5" textAnchor="middle" fontSize="6.5" fontWeight="900" fill="#fff">N</text></svg>
          </div>
        </div>
        {mode === "3d" && (
          <div style={{ position: "absolute", right: 12, top: 6, display: "flex", flexDirection: "column", gap: 8 }}>
            <button data-map-zoom-in aria-label="Zoom in" onPointerDown={(e) => e.stopPropagation()} onClick={() => dio.current?.zoom(1.3)} style={round}>+</button>
            <button data-map-zoom-out aria-label="Zoom out" onPointerDown={(e) => e.stopPropagation()} onClick={() => dio.current?.zoom(1 / 1.3)} style={round}>−</button>
          </div>
        )}
        {/* the picked place's name, over its model */}
        {mode === "3d" && picked && (
          <div ref={label} data-map-label style={{ position: "absolute", display: "none", transform: "translate(-50%, -100%)", padding: "4px 9px", borderRadius: 9, background: "rgba(8,10,16,.9)", border: `1.5px solid ${picked.built ? picked.colour : "#94a3b8"}`, fontSize: 12.5, fontWeight: 900, whiteSpace: "nowrap", pointerEvents: "none" }}>
            {picked.unknown ? "?" : picked.name}{!picked.built && !picked.unknown && <span style={{ color: "#facc15", fontWeight: 800 }}> · not built yet</span>}
          </div>
        )}
        {/* a place that is new, or one whose mission is over: its name while the model rises or sinks */}
        {(moment || flatNews.length > 0) && (
          <div data-map-moment={moment?.kind ?? "flat"} style={{ position: "absolute", left: 0, right: 0, top: 58, display: "grid", placeItems: "center", pointerEvents: "none" }}>
            <div style={{ padding: "9px 16px 10px", borderRadius: 14, background: "rgba(8,10,16,.92)", borderTop: `3px solid ${moment?.kind === "gone" ? "#94a3b8" : "#fde047"}`, boxShadow: "0 10px 30px rgba(0,0,0,.5)", textAlign: "center", maxWidth: "84%" }}>
              {moment ? (
                <>
                  <div style={{ fontSize: 10.5, fontWeight: 900, letterSpacing: 1.6, textTransform: "uppercase", color: moment.kind === "gone" ? "#cbd5e1" : "#fde047" }}>{moment.kind === "gone" ? "Gone from the map" : data.places.find((p) => p.id === moment.id)?.temp ? "On the map for now" : "Opened for good"}</div>
                  <div style={{ fontSize: 19, fontWeight: 900, marginTop: 2 }}>{moment.kind === "gone" ? moment.name : `New: ${moment.name}`}</div>
                  {moment.kind === "new" && data.places.find((p) => p.id === moment.id)?.temp && <div style={{ fontSize: 12, fontWeight: 800, color: "#fdba74", marginTop: 2 }}>{data.places.find((p) => p.id === moment.id)!.temp!.by}</div>}
                </>
              ) : flatNews.map((l) => <div key={l} style={{ fontSize: 15, fontWeight: 900 }}>{l}</div>)}
            </div>
          </div>
        )}
        <div data-map-credit style={{ position: "absolute", right: 10, bottom: 6, fontSize: 10, fontWeight: 700, color: "rgba(248,250,252,.85)", textShadow: "0 1px 3px rgba(0,0,0,.8)", pointerEvents: "none" }}>Streets {data.credit}</div>
      </div>
      <div style={{ background: three ? "rgba(6,9,12,.8)" : "none", flexShrink: 0 }}>
        {/* every place as a row too: easier than a small model under a thumb */}
        <div style={{ display: "flex", gap: 6, overflowX: "auto", padding: "8px 10px 0" }}>
          {listed.map((p) => (
            <button key={p.id} data-map-row={p.id} onClick={() => setSel(p.id)} style={{ flexShrink: 0, height: 36, padding: "0 11px 0 7px", borderRadius: 18, border: sel === p.id ? "2px solid #fff" : "1px solid rgba(255,255,255,.22)", background: destId === p.id ? "#fde047" : "rgba(8,10,16,.78)", color: destId === p.id ? "#111" : p.built ? "#f8fafc" : "#aeb7c4", fontWeight: 800, fontSize: 12.5, cursor: "pointer", display: "flex", alignItems: "center", gap: 7 }}>
              <PlaceIcon p={p} size={22} />{p.unknown ? "Not found yet" : p.name}{p.temp ? <span style={{ color: destId === p.id ? "#7c2d12" : "#fdba74", fontWeight: 900 }}>· {p.temp.left}</span> : null}
            </button>
          ))}
        </div>
        <div style={{ padding: "8px 12px 14px", minHeight: 92 }}>
          {picked?.unknown ? (
            <div data-map-card data-map-unknown style={{ padding: "10px 12px", borderRadius: 14, background: "rgba(8,10,16,.92)", borderTop: "3px solid #94a3b8" }}>
              <div style={{ fontSize: 15.5, fontWeight: 900 }}>Somewhere you have not been</div>
              <div style={{ fontSize: 12.5, lineHeight: 1.35, color: "#cbd5e1", marginTop: 3 }}>Drive, walk or ride past it to find out what is here.</div>
            </div>
          ) : picked ? (
            <div data-map-card style={{ padding: "10px 12px", borderRadius: 14, background: "rgba(8,10,16,.92)", borderTop: `3px solid ${picked.built ? picked.colour : "#94a3b8"}` }}>
              <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 8 }}>
                <div style={{ fontSize: 15.5, fontWeight: 900 }}>{picked.name}{picked.wanted ? " ★" : ""}</div>
                {far != null && <div data-map-far style={{ fontSize: 12.5, fontWeight: 800, color: "#fde047", whiteSpace: "nowrap" }}>{far < 8 ? "You are here" : `${Math.max(10, Math.round(far / 10) * 10)} m by road`}</div>}
              </div>
              {picked.temp && (
                <div data-map-deadline style={{ display: "flex", alignItems: "center", gap: 7, marginTop: 5, padding: "5px 9px", borderRadius: 9, background: "rgba(251,146,60,.16)", border: "1px solid rgba(251,146,60,.55)", color: "#fed7aa", fontSize: 12.5, fontWeight: 900 }}>
                  <svg width="15" height="15" viewBox="-8 -8 16 16" style={{ flexShrink: 0 }}><circle r="6.4" fill="none" stroke="#fb923c" strokeWidth="1.8" /><path d="M0 -3.8 V0 L2.8 1.6" fill="none" stroke="#fb923c" strokeWidth="1.8" strokeLinecap="round" /></svg>
                  <span>{picked.temp.by}</span><span style={{ marginLeft: "auto", color: "#fb923c", whiteSpace: "nowrap" }}>{picked.temp.left}</span>
                </div>
              )}
              {(picked.wanted || picked.unlocked || !picked.built) && (
                <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: 0.8, textTransform: "uppercase", marginTop: 3, color: picked.wanted ? "#fde047" : !picked.built ? "#facc15" : "#34d399" }}>
                  {[picked.wanted ? "A story is waiting here" : picked.unlocked ? "Opened by a story" : "", picked.temp ? "Here for now" : "", !picked.built && !/^not built yet/i.test(picked.line) ? "Not built yet" : ""].filter(Boolean).join(" · ") || "Not built yet"}
                </div>
              )}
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
    </div>
  );
}

const mapBtn = (primary: boolean): React.CSSProperties => ({ flex: 1, height: 42, borderRadius: 11, border: primary ? "none" : "1px solid rgba(255,255,255,.28)", background: primary ? "#facc15" : "transparent", color: primary ? "#111" : "#f8fafc", fontWeight: 900, fontSize: 14, cursor: "pointer" });

export type { MapPlace };

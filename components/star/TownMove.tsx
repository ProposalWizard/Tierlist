"use client";

/**
 * MOVING DAY AND THE TRIP TO AN OLD TOWN (towns, 3 Dec 2026; docs/plans/FREE_DRIVE_AND_MAP.md "Towns").
 *
 * Harry, 3 Dec: a transfer is "a real move": a new town, "greyed till you drive past".
 *
 *   MovingDay — the first drive after you sign for a new club. The 3D map board of the OLD town turns and tips
 *               away; the NEW town's board rises out of the dark (the map's own opening, slowed down); a card
 *               "New town: <name>" in the new club's colours with its crest. Then you drive, from your new house.
 *               Drawn by the drive's own renderer on the drive's own canvas, from the drive's own frames, like
 *               the full map (lib/star/drive3d/map3d.ts): one 3D context, one loop.
 *   TownTrip  — a quick card, not a drive: "Off to <name>" while the old town's streets load, and back.
 *
 * Stills: window.__townMove.seek(t) holds the sequence at t seconds.
 */
import { useEffect, useRef, useState } from "react";
import type { DriveMapData, DrivePose } from "@/lib/star/drive3d/scene";
import type { MapDiorama } from "@/lib/star/drive3d/map3d";

export interface TownCard { name: string; club: string; shirt: string; trim: string }

type OnFrame = (f: () => void) => () => void;

/** The beats (s): the old board, it tips away, the new one rises, the card. */
const HOLD = 1.1, AWAY = 1.3, RISE = 1.6, AUTO = 8.5;

/** The club's crest on a small canvas (the training ground's own crest: lib/star/world3d/compoundPlace.ts drawCrest). */
function Crest({ c, size }: { c: TownCard; size: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let gone = false;
    import("@/lib/star/world3d/compoundPlace").then((m) => {
      const cv = ref.current; if (!cv || gone) return;
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      cv.width = cv.height = size * dpr;
      const g = cv.getContext("2d")!; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, size, size);
      m.drawCrest(g, size / 2, size / 2 - size * 0.02, size / 140, c.shirt, c.trim, c.club);
    }).catch(() => {});
    return () => { gone = true; };
  }, [c, size]);
  return <canvas ref={ref} style={{ width: size, height: size, display: "block", flexShrink: 0 }} />;
}

export function MovingDay({ from, to, oldData, newData, pose, overlay, onFrame, onDone }: {
  from: TownCard; to: TownCard;
  /** The old town's board (lib/star/towns/townMap.ts), or null when it could not be made: then only the new one rises. */
  oldData: DriveMapData | null;
  newData: DriveMapData;
  pose: () => DrivePose | null;
  overlay: (draw: ((renderer: any, dt: number) => void) | null) => void;
  onFrame: OnFrame;
  onDone: () => void;
}) {
  const [t, setT] = useState(0);
  const [ready, setReady] = useState(false);
  const doneRef = useRef(onDone); doneRef.current = onDone;
  useEffect(() => {
    let gone = false, made: MapDiorama[] = [], off: (() => void) | null = null;
    const clock = { t: 0, held: null as number | null };
    (window as any).__townMove = { seek: (s: number) => { clock.held = s; clock.t = s; }, free: () => { clock.held = null; } };
    import("@/lib/star/drive3d/map3d").then(async (m) => {
      const a = oldData ? await m.createMapDiorama(oldData, () => null).catch(() => null) : null;
      const b = await m.createMapDiorama(newData, pose);
      if (gone) { a?.dispose(); b.dispose(); return; }
      made = [a, b].filter(Boolean) as MapDiorama[];
      const box = () => { const w = window.innerWidth, h = window.innerHeight; for (const d of made) d.setBox(w / 2, h * 0.42, w, h * 0.62); };
      box();
      overlay((renderer, dt) => {
        if (clock.held === null) clock.t += Math.min(0.1, dt);
        const s = clock.t;
        const oldOn = a && s < HOLD + AWAY;
        if (oldOn) { a!.hold = { open: 1, yaw: 0.15, zoom: 1, away: Math.max(0, Math.min(1, (s - HOLD) / AWAY)) }; a!.draw(renderer, dt); return; }
        const r = Math.max(0, Math.min(1, (s - (a ? HOLD + AWAY : 0)) / RISE));
        b.hold = { open: r, yaw: -0.2 + r * 0.2, zoom: 1 };
        b.draw(renderer, dt);
      });
      off = onFrame(() => { box(); setT(Math.round(clock.t * 10) / 10); if (clock.held === null && clock.t >= AUTO) { doneRef.current(); } });
      setReady(true);
    }).catch((e) => { console.error("moving day", e); if (!gone) doneRef.current(); });
    return () => { gone = true; off?.(); overlay(null); for (const d of made) d.dispose(); delete (window as any).__townMove; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const riseAt = oldData ? HOLD + AWAY : 0;
  const leaving = oldData && t < HOLD + AWAY * 0.7;
  const card = t >= riseAt + RISE * 0.7;
  // a short dip to dark between the two boards
  const dim = oldData ? Math.max(0, 1 - Math.abs(t - riseAt) / 0.35) : 0;
  return (
    <div data-town-move={ready ? (leaving ? "leaving" : card ? "card" : "rising") : "wait"} onPointerDown={(e) => e.stopPropagation()}
      style={{ position: "absolute", inset: 0, zIndex: 9, background: ready ? "transparent" : "#0b1110", color: "#f8fafc", fontFamily: "system-ui, sans-serif" }}>
      <div style={{ position: "absolute", inset: 0, background: "#05070a", opacity: Math.max(0, Math.min(0.85, dim)), pointerEvents: "none" }} />
      {leaving && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 22, display: "grid", placeItems: "center", pointerEvents: "none" }}>
          <div style={{ padding: "8px 16px", borderRadius: 14, background: "rgba(8,10,16,.85)", textAlign: "center", opacity: t < HOLD ? 1 : Math.max(0, 1 - (t - HOLD) / (AWAY * 0.7)) }}>
            <div style={{ fontSize: 10.5, fontWeight: 900, letterSpacing: 1.6, textTransform: "uppercase", color: "#94a3b8" }}>Moving day</div>
            <div style={{ fontSize: 17, fontWeight: 900, marginTop: 2 }}>Leaving {from.name}</div>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#cbd5e1", marginTop: 1 }}>{from.club}</div>
          </div>
        </div>
      )}
      {card && (
        <div data-town-card style={{ position: "absolute", left: 14, right: 14, bottom: 26, maxWidth: 440, margin: "0 auto", borderRadius: 18, overflow: "hidden", background: "rgba(8,10,16,.95)", boxShadow: "0 18px 44px rgba(0,0,0,.6)", opacity: Math.min(1, (t - (riseAt + RISE * 0.7)) / 0.35), transform: `translateY(${Math.max(0, 1 - (t - (riseAt + RISE * 0.7)) / 0.35) * 16}px)` }}>
          <div style={{ height: 6, background: `linear-gradient(90deg, ${to.shirt} 0 70%, ${to.trim} 70% 100%)` }} />
          <div style={{ display: "flex", gap: 12, alignItems: "center", padding: "12px 14px 4px" }}>
            <Crest c={to} size={58} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 10.5, fontWeight: 900, letterSpacing: 1.6, textTransform: "uppercase", color: to.shirt === "#ffffff" ? "#fde047" : lift(to.shirt) }}>You signed for {to.club}</div>
              <div style={{ fontSize: 23, fontWeight: 900, lineHeight: 1.1, marginTop: 2 }}>New town: {to.name}</div>
            </div>
          </div>
          <div style={{ fontSize: 13, lineHeight: 1.4, color: "#cbd5e1", padding: "4px 14px 0" }}>Your house and the training ground are on the map. The rest is grey until you have been past it.</div>
          <div style={{ fontSize: 12, lineHeight: 1.4, color: "#94a3b8", padding: "4px 14px 0" }}>{from.name} is still there: Map → Towns.</div>
          <div style={{ padding: "10px 14px 14px" }}>
            <button data-town-go onClick={() => doneRef.current()} style={{ width: "100%", height: 44, borderRadius: 12, border: "none", background: "#facc15", color: "#111", fontWeight: 900, fontSize: 15, cursor: "pointer" }}>Drive round {to.name}</button>
          </div>
        </div>
      )}
      {!card && ready && <button data-town-skip onClick={() => doneRef.current()} style={{ position: "absolute", right: 12, top: 12, height: 34, padding: "0 12px", borderRadius: 17, border: "1px solid rgba(255,255,255,.2)", background: "rgba(8,10,16,.7)", color: "#f8fafc", fontWeight: 800, fontSize: 13, cursor: "pointer" }}>Skip ›</button>}
    </div>
  );
}

/** A club colour bright enough to read on the dark card. */
function lift(hex: string): string {
  const n = parseInt(hex.replace("#", "").slice(0, 6), 16);
  const r = n >> 16, g = (n >> 8) & 255, b = n & 255, l = 0.299 * r + 0.587 * g + 0.114 * b;
  if (l > 110) return hex;
  const k = (150 - l) / 255;
  const f = (v: number) => Math.round(v + (255 - v) * Math.min(0.7, k));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

/** The trip to an old town (or back home): a short card, not a drive. Calls `onDone` after about 1.6 s. */
export function TownTrip({ to, back, onDone }: { to: TownCard; back?: boolean; onDone: () => void }) {
  const [k, setK] = useState(0);
  const doneRef = useRef(onDone); doneRef.current = onDone;
  // the car slides by a CSS transition (no animation loop of our own); the card leaves after 1.6 s
  const hold = typeof window !== "undefined" ? ((window as any).__tripHold as number | undefined) : undefined;
  useEffect(() => {
    if (hold !== undefined) { setK(hold); return; }
    const go = setTimeout(() => setK(1), 30);
    const done = setTimeout(() => doneRef.current(), 1650);
    return () => { clearTimeout(go); clearTimeout(done); };
  }, [hold]);
  return (
    <div data-town-trip={to.name} style={{ position: "fixed", inset: 0, zIndex: 60, display: "grid", placeItems: "center", background: `radial-gradient(ellipse at 50% 40%, ${to.shirt}55, #07090d 70%)`, color: "#f8fafc", fontFamily: "system-ui, sans-serif", padding: 24 }}>
      <div style={{ width: "100%", maxWidth: 360, textAlign: "center" }}>
        <div style={{ display: "grid", placeItems: "center", marginBottom: 10 }}><Crest c={to} size={74} /></div>
        <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: 1.8, textTransform: "uppercase", color: "#94a3b8" }}>{back ? "Back home" : "A trip back"}</div>
        <div style={{ fontSize: 25, fontWeight: 900, marginTop: 4 }}>{back ? `Home to ${to.name}` : `Off to ${to.name}`}</div>
        <div style={{ fontSize: 13, fontWeight: 700, color: "#cbd5e1", marginTop: 3 }}>{to.club}</div>
        {/* the road: a dashed line and your car moving along it */}
        <div style={{ position: "relative", height: 34, margin: "22px 8px 0" }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 16, height: 3, backgroundImage: "repeating-linear-gradient(90deg, rgba(255,255,255,.55) 0 12px, transparent 12px 22px)" }} />
          <svg width="30" height="22" viewBox="-15 -11 30 22" style={{ position: "absolute", top: 6, left: `calc(${(k * 100).toFixed(1)}% - 15px)`, transition: hold === undefined ? "left 1.6s ease-in-out" : "none" }}>
            <rect x="-13" y="-5" width="26" height="10" rx="3" fill="#f8fafc" /><rect x="-6" y="-9" width="12" height="6" rx="2" fill="#cbd5e1" />
            <circle cx="-7" cy="6" r="3" fill="#111" /><circle cx="7" cy="6" r="3" fill="#111" />
          </svg>
        </div>
      </div>
    </div>
  );
}

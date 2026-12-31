"use client";

/**
 * Hitting a header or volley on the pitch, as the cross comes in
 * (lib/star/airControl.ts: the game's control for each kind, and the test
 * page's others). Drawn OVER the real match (CanvasMatch mounts it from the
 * moment the cross is struck); it reads the cross where
 * the match draws it (getFrame) and hands the hit back to the match's own
 * handleContact (onStrike). No football here: no physics, no canvas, only the
 * thumb's input and the marks that read it (SVG).
 */
import { useEffect, useRef, useState } from "react";
import { CX, GOAL_W } from "@/lib/star/pitch";
import {
  AIR_CONTROL_INFO, EYES_AGAIN_S, EYES_LATE_S, tooSoon, airStrike, airSweetS, airWhiffS, beatStrike, eyesStrike, ghostStrike, preaimStrike, preaimTimingSd, swipeStrike,
  BEAT_TAKEOFF_S, type AirControlMode, type AirKind, type AirStrikeOut,
} from "@/lib/star/airControl";
import { mulberry32 } from "@/lib/star/season";
import { mssEye, mssKickBall } from "@/lib/star/style3d/mss/flags";
import { LOOK, lookMax } from "@/lib/star/style3d/kickView";

/** While the ball is still small, a tap this near it (px) is on it: never less than 88 px across. */
const EYES_MIN_PX = 44;
/** A tap that landed where the ball was this long ago (ms) is a tap on it: a fast ball has moved on under the finger. */
const EYES_TRAIL_MS = 150;
/** A finger that went down off the ball and came up again without moving (px, ms) meant the ball: he still goes for it. */
const EYES_TAP_PX = 14, EYES_TAP_MS = 350;
/** Your very first ball only: one line, gone once you have had a go (kept on this device). */
const HINT_KEY = "star-air-hint";

type P = { x: number; y: number };
export interface AirLabFrame {
  /** Seconds since the cross was struck; it reaches you at D. */
  t: number; D: number;
  kind: AirKind; aerial: number; seed: number;
  /** It comes along the grass: a shot, not a volley. */
  ground?: boolean;
  /** The ball on the glass (client px, its height drawn), its shadow, and the spot you meet it. */
  ball: P; ballGround: P; meet: P; meetPitch: P;
  postL: P; postR: P; pxPerM: number;
  box: { x: number; y: number; w: number; h: number };
}

const gauss = (r: () => number) => { let u = 0, v = 0; while (u === 0) u = r(); while (v === 0) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

export default function AirControlLab({ mode, getFrame, onHold, onStrike, vision = 55 }: {
  mode: AirControlMode; getFrame: () => AirLabFrame | null; onHold?: (held: boolean) => void; onStrike: (out: AirStrikeOut) => void; /** How far you can turn your head ("eyes"). */ vision?: number;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [, setTick] = useState(0);
  const fRef = useRef<AirLabFrame | null>(null);
  const perfRef = useRef(0);
  const doneRef = useRef(false);
  // Your own eyes: a finger off the ball turns your head (kickView.ts), and where the ball was hit.
  const gaze = useRef<{ id: number; x: number; y: number; at: number; moved: boolean; yaw: number; pitch: number } | null>(null);
  const [hit, setHit] = useState<{ cx: number; cy: number } | null>(null);
  const trail = useRef<{ x: number; y: number; r: number; at: number }[]>([]);
  /** A tap made well before the ball is here: kept, and used unless a later one takes its place. */
  const kept = useRef<AirStrikeOut | null>(null);
  const [hint] = useState(() => { try { return mode === "eyes" && !localStorage.getItem(HINT_KEY); } catch { return false; } });
  useEffect(() => { mssKickBall.look = { yaw: 0, pitch: 0, hold: false }; }, []);
  // Input state.
  const down = useRef<{ x: number; y: number; t: number; pts: { x: number; y: number; t: number }[] } | null>(null);
  const spot = useRef<{ u: number; v: number } | null>(null);
  const strike = (out: AirStrikeOut) => { if (doneRef.current) return; doneRef.current = true; try { if (mode === "eyes") localStorage.setItem(HINT_KEY, "1"); } catch { /* fine */ } onStrike(out); };
  /** The ball on the glass: from your own eyes, or on the flat pitch. */
  const ballNow = () => { const f = fRef.current; return mssEye.on ? { x: mssEye.x, y: mssEye.y, r: mssEye.r } : f ? { ...f.ball, r: 0.22 * f.pxPerM } : null; };
  /** Every tap is a strike: on the ball, where it was a moment ago, or (`off`) near enough to have been meant for it. */
  const tapBall = (x: number, y: number, at: number, off: boolean): boolean => {
    const f = fRef.current, b = ballNow();
    if (!f || !b) return false;
    const on = (q: { x: number; y: number; r: number }) => { const r = Math.max(EYES_MIN_PX, q.r), cx = (x - q.x) / r, cy = (y - q.y) / r; return { cx, cy, d: Math.hypot(cx, cy) }; };
    let q = on(b);
    if (q.d > 1) for (const p of trail.current) if (at - p.at < EYES_TRAIL_MS) { const o = on(p); if (o.d < q.d) q = o; }
    if (q.d > 1.3 && !off) return false;
    const c = q.d > 1 ? { cx: q.cx / q.d, cy: q.cy / q.d } : { cx: q.cx, cy: q.cy }, dt = tAt(at) - f.D, out = eyesStrike(f.kind, f.meetPitch, c.cx, c.cy, dt, f.aerial);
    setHit(c);
    mssKickBall.look.go ??= tAt(at); // he goes for it there and then
    if (dt < -EYES_AGAIN_S) kept.current = out; else strike(out);
    return true;
  };
  // The clock on the cross for an input at performance time `p`.
  const tAt = (p: number) => (fRef.current ? fRef.current.t + (p - perfRef.current) / 1000 : 0);

  useEffect(() => {
    let raf = 0;
    const step = () => {
      raf = requestAnimationFrame(step);
      const f = getFrame();
      fRef.current = f; perfRef.current = performance.now();
      if (mode === "eyes") {
        const b = ballNow(), now = perfRef.current, z = gaze.current;
        if (b) { trail.current.push({ ...b, at: now }); if (trail.current.length > 24) trail.current.shift(); }
        // Your head comes back round to the ball by itself before you have to hit it.
        const k = f ? Math.max(0, Math.min(1, (0.8 - f.t / f.D) / 0.25)) : 1;
        mssKickBall.look.yaw = z ? z.yaw * k : 0; mssKickBall.look.pitch = z ? z.pitch * k : 0;
        if (f && kept.current && f.t > f.D - 0.02) strike(kept.current);
      }
      if (!f || doneRef.current) { setTick((n) => (n + 1) % 1e6); return; }
      // B: your man meets it himself, his own timing error from Aerial.
      if (mode === "preaim") {
        const err = gauss(mulberry32((f.seed ^ 0x6a09e667) >>> 0)) * preaimTimingSd(f.aerial);
        if (f.t >= f.D + err) {
          const s = spot.current ?? { u: 0, v: 0.4 };
          strike(preaimStrike(f.kind, f.meetPitch, s.u, s.v, err, f.aerial));
        }
      } else if (f.t > f.D + (mode === "eyes" ? EYES_LATE_S : airWhiffS(f.aerial, f.kind) + 0.05) && !down.current) {
        // Nothing in time: it has gone past you.
        strike({ ...airStrike({ kind: f.kind, ball: f.meetPitch, aimX: CX, power: 0.7, dt: 9, aerial: f.aerial }), untouched: true });
      }
      setTick((n) => (n + 1) % 1e6);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [getFrame, mode]);

  const f = fRef.current;
  const R = rootRef.current?.getBoundingClientRect();
  const loc = (p: P): P => ({ x: p.x - (R?.left ?? 0), y: p.y - (R?.top ?? 0) });
  const toAimX = (x: number) => (f ? CX - GOAL_W / 2 + ((x - f.postL.x) / Math.max(1, f.postR.x - f.postL.x)) * GOAL_W : CX);
  const aimClient = (aimX: number): P => (f ? { x: f.postL.x + ((aimX - (CX - GOAL_W / 2)) / GOAL_W) * (f.postR.x - f.postL.x), y: (f.postL.y + f.postR.y) / 2 } : { x: 0, y: 0 });

  const onDown = (e: React.PointerEvent) => {
    e.stopPropagation(); e.preventDefault();
    if (doneRef.current || !fRef.current) return;
    try { (e.target as Element).setPointerCapture?.(e.pointerId); } catch { /* fine */ }
    const p = performance.now();
    if (mode === "eyes") {
      if (!tapBall(e.clientX, e.clientY, p, false) && !gaze.current) gaze.current = { id: e.pointerId, x: e.clientX, y: e.clientY, at: p, moved: false, yaw: 0, pitch: 0 };
      return;
    }
    down.current = { x: e.clientX, y: e.clientY, t: p, pts: [{ x: e.clientX, y: e.clientY, t: p }] };
    if (mode === "beat") onHold?.(true);
    if (mode === "preaim") {
      const ff = fRef.current;
      const goalW = Math.max(1, ff.postR.x - ff.postL.x), barPx = 2.44 * ff.pxPerM;
      const u = ((e.clientX - ff.postL.x) / goalW) * 2 - 1;
      const v = ((ff.postL.y + ff.postR.y) / 2 - e.clientY) / Math.max(10, barPx);
      if (tAt(p) < ff.D - 0.05) spot.current = { u: Math.max(-1.1, Math.min(1.1, u)), v: Math.max(0, Math.min(1, v)) };
      down.current = null;
    }
  };
  const onMove = (e: React.PointerEvent) => {
    e.stopPropagation();
    const z = gaze.current;
    if (z && z.id === e.pointerId) {
      const w = Math.min(520, R?.width || 390), lim = (v: number) => Math.max(-1, Math.min(1, v));
      if (Math.hypot(e.clientX - z.x, e.clientY - z.y) > EYES_TAP_PX) z.moved = true;
      if (!z.moved) return;
      z.yaw = lim((e.clientX - z.x) / (0.42 * w)) * lookMax(mssKickBall.vision ?? vision); z.pitch = lim((z.y - e.clientY) / (0.42 * w)) * LOOK.up;
      return;
    }
    const d = down.current; if (!d) return;
    d.pts.push({ x: e.clientX, y: e.clientY, t: performance.now() });
    if (d.pts.length > 60) d.pts.shift();
  };
  const onUp = (e: React.PointerEvent) => {
    e.stopPropagation();
    const z = gaze.current;
    if (z?.id === e.pointerId) {
      gaze.current = null; mssKickBall.look.yaw = mssKickBall.look.pitch = 0;
      if (!z.moved && !doneRef.current && performance.now() - z.at < EYES_TAP_MS) tapBall(z.x, z.y, z.at, true);
      return;
    }
    const d = down.current; down.current = null;
    const ff = fRef.current;
    if (!d || !ff || doneRef.current) return;
    const p = performance.now();
    d.pts.push({ x: e.clientX, y: e.clientY, t: p });
    const dt = tAt(p) - ff.D;
    // Let go long before it gets here: it does not count, try again.
    if ((mode === "ghost" || mode === "beat") && tooSoon(dt, ff.aerial, ff.kind)) { onHold?.(false); return; }
    if (mode === "ghost") {
      strike(ghostStrike(ff.kind, ff.meetPitch, { dx: e.clientX - d.x, dy: e.clientY - d.y }, dt, ff.aerial));
    } else if (mode === "swipe") {
      const a = d.pts[0], b = d.pts[d.pts.length - 1];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      if (len < 25) return; // a tap is not a swipe
      // When it passed the ball: the trail point nearest the contact ring's middle.
      let best = d.pts[0], bd = Infinity;
      for (const q of d.pts) { const dd = Math.hypot(q.x - ff.meet.x, q.y - ff.meet.y); if (dd < bd) { bd = dd; best = q; } }
      const ringR = 36;
      const side = best.x < ff.meet.x ? -1 : 1;
      const ang = Math.atan2(b.x - a.x, -(b.y - a.y));
      const speed = len / Math.max(0.03, (b.t - a.t) / 1000);
      strike(swipeStrike(ff.kind, ff.meetPitch, ang, speed, (side * bd) / ringR, tAt(best.t) - ff.D, ff.aerial));
    } else if (mode === "beat") {
      const w = R?.width ?? 390, left = R?.left ?? 0;
      const u = ((e.clientX - left) / w) * 2 - 1;
      strike(beatStrike(ff.kind, ff.meetPitch, tAt(d.t) - ff.D, (p - d.t) / 1000, u * 1.15, dt, ff.aerial));
    }
  };

  const info = AIR_CONTROL_INFO[mode];
  const W = airSweetS(f?.aerial ?? 60, f?.kind);
  const dtNow = f ? f.t - f.D : -9;
  const inSweet = Math.abs(dtNow) <= W;
  const ballR = f ? Math.max(5, 0.22 * f.pxPerM) : 6;
  const m = f ? loc(f.meet) : null;
  const b = f ? loc(f.ball) : null;
  const gl = f ? loc(f.postL) : null, gr = f ? loc(f.postR) : null;
  const barPx = f ? 2.44 * f.pxPerM : 0;
  const d = down.current;
  const hold = d && mode === "beat" ? (performance.now() - d.t) / 1000 : 0;

  // Ghost: the drag's aim, drawn as a line from the spot to the goal.
  let aimLine: { from: P; to: P; pow: number } | null = null;
  if (f && d && mode === "ghost" && m) {
    const pts = d.pts[d.pts.length - 1];
    const out = ghostStrike(f.kind, f.meetPitch, { dx: pts.x - d.x, dy: pts.y - d.y }, 0, f.aerial);
    aimLine = { from: m, to: loc(aimClient(out.aimX)), pow: out.aim.power };
  }
  const beatX = (t: number, w: number) => f ? 24 + ((t + 0.5) / (f.D + 0.8)) * (w - 48) : 0;
  const Wd = R?.width ?? 390, Hd = R?.height ?? 600;

  return (
    <div ref={rootRef} data-air-lab={mode} data-t={f ? f.t.toFixed(3) : ""} data-d={f ? f.D.toFixed(3) : ""}
      data-meet={m ? `${Math.round(f!.meet.x)},${Math.round(f!.meet.y)}` : ""} data-goal={gl && gr ? `${Math.round(f!.postL.x)},${Math.round(f!.postL.y)},${Math.round(f!.postR.x)}` : ""}
      className="absolute inset-0 z-30 select-none" style={{ touchAction: "none" }}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => { down.current = null; gaze.current = null; mssKickBall.look.yaw = mssKickBall.look.pitch = 0; onHold?.(false); }}>
      {/* The game: nothing over the picture, but one line the very first time. */}
      {f && mode === "eyes" && hint && !hit && (
        <div data-air-hint className="pointer-events-none absolute inset-x-0 bottom-6 text-center text-[17px] font-black" style={{ color: "#fff", WebkitTextFillColor: "#fff", textShadow: "0 1px 3px rgba(0,0,0,.9), 0 0 12px rgba(0,0,0,.6)" }}>{info.how}</div>
      )}
      {/* The test page's other controls. Under the play, never over the goal (it hid the goal you tap in B). */}
      {f && mode !== "eyes" && (
        <div className={`pointer-events-none absolute left-4 right-4 ${mode === "beat" ? "bottom-[92px]" : "bottom-4"} rounded-xl px-3 py-2 text-center text-white`}
          style={{ background: "rgba(5,16,12,.86)", boxShadow: "inset 0 0 0 1.5px rgba(253,224,71,.9)" }}>
          <div className="text-[15px] font-black uppercase leading-tight tracking-wide text-amber-300">{f.kind === "header" ? "Header" : f.ground ? "Shot" : "Volley"}</div>
          <div className="text-[14px] font-bold leading-tight">{info.how}</div>
        </div>
      )}
      {f && m && b && gl && gr && (
        <svg className="pointer-events-none absolute inset-0" width={Wd} height={Hd}>
          {/* A: the ghost ring closes onto the ball's meeting spot. */}
          {mode === "ghost" && !doneRef.current && (
            <>
              <circle cx={m.x} cy={m.y} r={ballR + 2} fill="none" stroke="rgba(255,255,255,.9)" strokeWidth={1.5} />
              <circle cx={m.x} cy={m.y} r={ballR + 2 + Math.min(1.3, Math.max(0, -dtNow)) * 60} fill="none"
                stroke={inSweet ? "#4ade80" : "#fde047"} strokeWidth={4} opacity={dtNow > W ? 0.3 : 0.95} />
              {aimLine && <line x1={aimLine.from.x} y1={aimLine.from.y} x2={aimLine.to.x} y2={aimLine.to.y} stroke="#fde047" strokeWidth={2.5} strokeDasharray="6 4" />}
            </>
          )}
          {/* The game: no ring. From your own eyes the ball has a thin edge, dark outside it, so it is clear of what is behind it; where you tapped shows for a moment. */}
          {mode === "eyes" && (() => {
            const q = ballNow(); if (!q || !(q.r > 0)) return null;
            const x = q.x - (R?.left ?? 0), y = q.y - (R?.top ?? 0), r = Math.max(mssEye.on ? 0 : EYES_MIN_PX * 0.3, q.r);
            return (
              <>
                {mssEye.on && f.t > 0 && dtNow < 0 && <><circle cx={x} cy={y} r={q.r + 1.6} fill="none" stroke="rgba(3,10,30,.5)" strokeWidth={1.8} /><circle cx={x} cy={y} r={q.r + 0.4} fill="none" stroke="rgba(255,255,255,.6)" strokeWidth={0.8} /></>}
                {hit && <circle data-air-tap cx={x + hit.cx * r} cy={y + hit.cy * r} r={Math.max(6, r * 0.2)} fill="rgba(255,255,255,.8)" stroke="rgba(0,0,0,.55)" strokeWidth={2} />}
              </>
            );
          })()}
          {/* B: the goal is the button. */}
          {mode === "preaim" && (
            <>
              <rect x={gl.x} y={gl.y - barPx} width={Math.max(1, gr.x - gl.x)} height={barPx} fill="rgba(253,224,71,.14)" stroke="#fde047" strokeWidth={1.5} strokeDasharray="4 3" />
              {spot.current && (() => {
                const x = gl.x + ((spot.current.u + 1) / 2) * (gr.x - gl.x), y = gl.y - spot.current.v * barPx;
                return <g><circle cx={x} cy={y} r={7} fill="none" stroke="#4ade80" strokeWidth={2.5} /><circle cx={x} cy={y} r={2} fill="#4ade80" /></g>;
              })()}
              <circle cx={m.x} cy={m.y} r={ballR + 3} fill="none" stroke="rgba(255,255,255,.7)" strokeWidth={1.5} strokeDasharray="3 3" />
            </>
          )}
          {/* C: the contact ring the ball comes through. */}
          {mode === "swipe" && (
            <>
              <circle cx={m.x} cy={m.y} r={36} fill={inSweet ? "rgba(74,222,128,.22)" : "rgba(255,255,255,.08)"} stroke={inSweet ? "#4ade80" : "rgba(255,255,255,.85)"} strokeWidth={2} />
              {d && d.pts.length > 1 && (
                <polyline points={d.pts.map((q) => `${q.x - (R?.left ?? 0)},${q.y - (R?.top ?? 0)}`).join(" ")} fill="none" stroke="#fde047" strokeWidth={4} strokeLinecap="round" opacity={0.9} />
              )}
            </>
          )}
          {/* D: the rhythm bar, and where your thumb aims across the goal. */}
          {mode === "beat" && (
            <>
              <rect x={24} y={Hd - 50} width={Wd - 48} height={16} rx={8} fill="rgba(5,16,12,.86)" />
              <rect x={beatX(f.D - 0.75, Wd)} y={Hd - 50} width={beatX(f.D - BEAT_TAKEOFF_S, Wd) - beatX(f.D - 0.75, Wd)} height={16} fill="rgba(70,130,200,.85)" />
              <rect x={beatX(f.D - W, Wd)} y={Hd - 58} width={beatX(f.D + W, Wd) - beatX(f.D - W, Wd)} height={32} rx={4} fill="rgba(74,222,128,.95)" />
              <circle cx={beatX(Math.min(f.t, f.D + 0.8), Wd)} cy={Hd - 42} r={10} fill={d ? "#fde047" : "#fff"} stroke="#111" strokeWidth={2} />
              <text x={(beatX(f.D - 0.75, Wd) + beatX(f.D - BEAT_TAKEOFF_S, Wd)) / 2} y={Hd - 64} fill="#fff" stroke="rgba(0,0,0,.6)" strokeWidth={3} paintOrder="stroke" fontSize={15} fontWeight={900} textAnchor="middle">UP</text>
              <text x={beatX(f.D, Wd)} y={Hd - 64} fill="#86efac" stroke="rgba(0,0,0,.6)" strokeWidth={3} paintOrder="stroke" fontSize={15} fontWeight={900} textAnchor="middle">HIT</text>
              {d && <rect x={24} y={Hd - 18} width={(Wd - 48) * Math.min(1, hold / 0.55)} height={6} rx={3} fill="#fb923c" />}
              {d && (() => { const last = d.pts[d.pts.length - 1]; const u = ((last.x - (R?.left ?? 0)) / Wd) * 2 - 1; const x = gl.x + ((Math.max(-1.15, Math.min(1.15, u * 1.15)) + 1) / 2) * (gr.x - gl.x); return <line x1={x} y1={gl.y - barPx} x2={x} y2={gl.y + 4} stroke="#fde047" strokeWidth={3} />; })()}
            </>
          )}
        </svg>
      )}
    </div>
  );
}

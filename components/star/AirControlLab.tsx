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
  AIR_CONTROL_INFO, tooSoon, airStrike, airSweetS, airWhiffS, beatStrike, eyesStrike, ghostStrike, preaimStrike, preaimTimingSd, swipeStrike,
  BEAT_TAKEOFF_S, type AirControlMode, type AirKind, type AirStrikeOut,
} from "@/lib/star/airControl";
import { mulberry32 } from "@/lib/star/season";
import { mssEye, mssKickBall } from "@/lib/star/style3d/mss/flags";
import { LOOK, lookMax } from "@/lib/star/style3d/kickView";

/** While the ball is still small, a tap this near it (px) is on it. */
const EYES_MIN_PX = 40;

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
  const gaze = useRef<{ id: number; x: number; y: number } | null>(null);
  const [hit, setHit] = useState<{ cx: number; cy: number } | null>(null);
  useEffect(() => { mssKickBall.look = { yaw: 0, pitch: 0, hold: false }; }, []);
  // Input state.
  const down = useRef<{ x: number; y: number; t: number; pts: { x: number; y: number; t: number }[] } | null>(null);
  const spot = useRef<{ u: number; v: number } | null>(null);
  const strike = (out: AirStrikeOut) => { if (doneRef.current) return; doneRef.current = true; onStrike(out); };
  // The clock on the cross for an input at performance time `p`.
  const tAt = (p: number) => (fRef.current ? fRef.current.t + (p - perfRef.current) / 1000 : 0);

  useEffect(() => {
    let raf = 0;
    const step = () => {
      raf = requestAnimationFrame(step);
      const f = getFrame();
      fRef.current = f; perfRef.current = performance.now();
      if (!f || doneRef.current) { setTick((n) => (n + 1) % 1e6); return; }
      // B: your man meets it himself, his own timing error from Aerial.
      if (mode === "preaim") {
        const err = gauss(mulberry32((f.seed ^ 0x6a09e667) >>> 0)) * preaimTimingSd(f.aerial);
        if (f.t >= f.D + err) {
          const s = spot.current ?? { u: 0, v: 0.4 };
          strike(preaimStrike(f.kind, f.meetPitch, s.u, s.v, err, f.aerial));
        }
      } else if (f.t > f.D + airWhiffS(f.aerial, f.kind) + 0.05 && !down.current) {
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
      const ff = fRef.current, r = Math.max(EYES_MIN_PX, mssEye.r), cx = (e.clientX - mssEye.x) / r, cy = (e.clientY - mssEye.y) / r, d = Math.hypot(cx, cy);
      if (!mssEye.on || d > 1.3) { if (!gaze.current) gaze.current = { id: e.pointerId, x: e.clientX, y: e.clientY }; return; }
      const dt = tAt(p) - ff.D;
      if (tooSoon(dt, ff.aerial, ff.kind)) return; // still far off you: it does not count
      const q = d > 1 ? { cx: cx / d, cy: cy / d } : { cx, cy };
      setHit(q);
      strike(eyesStrike(ff.kind, ff.meetPitch, q.cx, q.cy, dt, ff.aerial));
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
      mssKickBall.look.yaw = lim((e.clientX - z.x) / (0.42 * w)) * lookMax(mssKickBall.vision ?? vision); mssKickBall.look.pitch = lim((z.y - e.clientY) / (0.42 * w)) * LOOK.up;
      return;
    }
    const d = down.current; if (!d) return;
    d.pts.push({ x: e.clientX, y: e.clientY, t: performance.now() });
    if (d.pts.length > 60) d.pts.shift();
  };
  const onUp = (e: React.PointerEvent) => {
    e.stopPropagation();
    if (gaze.current?.id === e.pointerId) { gaze.current = null; mssKickBall.look.yaw = mssKickBall.look.pitch = 0; return; }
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
      {/* Under the play, never over the goal (it hid the goal you tap in B). */}
      {f && (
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
          {/* Your own eyes: the ring closes on the ball itself, wherever it is. */}
          {mode === "eyes" && mssEye.on && mssEye.r > 0 && (() => {
            const W0 = R?.width || 390, H0 = R?.height || 700; // (out of the picture for a moment: the ring waits at the edge it is behind)
            const x = Math.max(26, Math.min(W0 - 26, mssEye.x - (R?.left ?? 0))), y = Math.max(26, Math.min(H0 - 26, mssEye.y - (R?.top ?? 0))), r = mssEye.r, left = Math.min(1.3, Math.max(0, -dtNow));
            return (
              <>
                {/* a thin light edge, dark outside it: the ball is always clear of what is behind it */}
                {!hit && f.t > 0 && dtNow < 0 && x === mssEye.x - (R?.left ?? 0) && <><circle cx={x} cy={y} r={r + 2.4} fill="none" stroke="rgba(3,10,30,.55)" strokeWidth={2} /><circle cx={x} cy={y} r={r + 0.7} fill="none" stroke="rgba(255,255,255,.95)" strokeWidth={1.4} /></>}
                {!hit && f.t > 0 && <circle data-eyes-ring cx={x} cy={y} r={r * 1.12 + 3 + left * 95} fill="none" stroke={inSweet ? "#4ade80" : "#fde047"} strokeWidth={inSweet ? 7 : 4.5} opacity={dtNow > W ? 0.3 : Math.min(0.95, 0.35 + f.t * 2)} />}
                {hit && <circle cx={x + hit.cx * r} cy={y + hit.cy * r} r={9} fill="#fde047" stroke="rgba(0,0,0,.7)" strokeWidth={3} />}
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

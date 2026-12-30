"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { KICK_STILL, kickStillFile, placeKickStill, wantsKickStill, type KickPlace } from "@/lib/star/still3d/kick";
import { ballDesign, ballPicture } from "@/lib/star/ballDesign";
import { gradeContact } from "@/lib/star/shotModel";
import { airContactRead, airCentreR, airLateContact, airStrikeTimerS, VOLLEY_SWEET } from "@/lib/star/airborneChance";
import { headerJump } from "@/lib/star/aerial";
import { mssKickBall } from "@/lib/star/style3d/mss/flags";
import { lookMax, LOOK } from "@/lib/star/style3d/kickView";
import { airTapCleanR, airTapContactCx, AIR_TAP_POST_CX } from "@/lib/star/airTap";

/**
 * How the ball is moving while you pick where to hit it (Mikey, 27 Sep 2026).
 * - still: a ball at your feet or a dead ball (penalty, free kick, corner).
 * - float: a cross hanging in the air for a header, drifting across in a curve.
 * - bounce: bouncing across at half height, for a volley.
 * - bobble: skipping over the grass in small hops.
 * Only WHERE you hit it matters, not when: the tap is read against the ball
 * wherever it is at that moment. Higher technique makes it move slower.
 */
export type BallMotion = "still" | "float" | "bounce" | "bobble";

/** Where the ball is, as fractions of the play area, `t` seconds in. */
export function ballMotionAt(motion: BallMotion, t: number, period: number): { x: number; y: number } {
  if (motion === "still") return { x: 0, y: 0 };
  // Side to side, easing at each end, then back — a slow sweep.
  const phase = (t / period) % 2;
  const sweep = phase < 1 ? phase : 2 - phase;
  // ±12% of the width, so the ball never slides under the power bar on the right.
  const x = -0.12 + 0.24 * (0.5 - 0.5 * Math.cos(Math.PI * sweep));
  if (motion === "float") {
    // An arc high in the air: highest in the middle of the sweep.
    return { x, y: -0.42 - 0.08 * Math.sin(Math.PI * sweep) };
  }
  if (motion === "bounce") {
    // Two and a half bounces per sweep, up to about half height.
    const b = Math.abs(Math.sin(Math.PI * 2.5 * sweep));
    return { x, y: -0.26 * b };
  }
  // bobble: small, quick hops on the grass.
  const b = Math.abs(Math.sin(Math.PI * 6 * sweep));
  return { x: x * 0.6, y: -0.05 * b };
}

interface Props {
  power: number;
  /** Look only: a night sky and dark turf behind the ball (a feature played under lights, the kit man's
   *  drill). The ball, the tap and the strike are unchanged. Absent: the day sky. */
  night?: boolean;
  /** `lift` (0 grass … 1 top of the arc) only for a ball in the air
   *  (float/bounce): how high it was when you hit it (lib/star/airborneChance.ts). */
  onContact: (contact: { cx: number; cy: number; lift?: number; late?: boolean }) => void;
  /** The three "how to read the ball" badges and the explanatory line under
   *  them — the tutorial copy, only actually needed the first time anyone
   *  sees this screen. TrialPenalty (the profile-setup trial) passes true;
   *  a real match leaves it off, having already taught this once. */
  tutorial?: boolean;
  /**
   * The penalty run-up's countdown (lib/star/penaltyRunup.ts): seconds to tap
   * before the kick happens without you. A ring round the ball and a bar
   * under the heading drain over exactly this long. Absent — every screen
   * but a run-up penalty — there is no time limit, exactly as before.
   */
  timeLimitS?: number;
  /** Called once if the countdown runs out before a tap (the kick is scuffed).
   *  A ball in the air never calls it: it is met late instead (onContact). */
  onTimeout?: () => void;
  /** How the ball moves on this screen; still when not given. */
  motion?: BallMotion;
  /** Your technique, 0-100. Higher = the ball moves slower. */
  technique?: number;
  /** Your Aerial & Acrobatics, 0-100: read instead of technique for how a
   *  header or volley comes off (airborneChance.ts). Absent = technique, as before. */
  aerial?: number;
  /** A header: how high the cross reaches you (m, airDrawings.ts airZOf). With
   *  `aerial`, the screen says your jump ("Jump 0.62 m") and a ball above
   *  your reach comes off at a stretch. Absent: as before. */
  ballZ?: number;
  /** A feature's teaching pause (CanvasMatch `holdAt`): the clock waits
   *  until this goes false. Absent in the real match. */
  hold?: boolean;
  /** Shots: New (lib/star/shotModel.ts) — say how the strike came off the
   *  boot (CLEAN, SLICED, TOPPED, SCUFFED, KNUCKLEBALL) where it was hit.
   *  Absent: exactly the old screen. */
  grades?: boolean;
  /** A hard strike through the dead centre knuckles (only with `grades`). */
  knuckles?: boolean;
  /** A header or volley with no arrow (lib/star/airTap.ts, 25 Oct 2026): the
   *  side of the ball you hit aims it (its left side sends it right). The
   *  clean middle is drawn as a band across the ball, wider with Aerial,
   *  with a tick where each post is. Absent: exactly the old screen. */
  aimFromTap?: boolean;
  /** Contact field on (lib/star/shotFeel.ts, Oct 13): a faint guide on the
   *  ball — the up/down lines fade out toward the sides, where a strike is a
   *  low curler. Absent: exactly the old screen. */
  field?: boolean;
  /** The 3D pitch shows behind the ball (Mini Soccer Star look, test pages only): no sky or turf picture. Absent: exactly the old screen. */
  see3d?: boolean;
  /** Your Vision, 0-100: how far you can turn your head on the 3D pitch (kickView.ts lookMax). It shows more; it changes nothing about the kick. */
  vision?: number;
}

/** How long "TOO SLOW" shows before the scuffed kick is taken. */
const TOO_SLOW_MS = 350;
/** A header or volley: how long its verdict (NODDED DOWN …) shows before the
 *  ball goes (was the ground strike's 420 ms; Harry, 0.108h: "quicker"). */
const AIR_VERDICT_MS = 300;

/** How far out from the ball's centre a touch still strikes it, in ball
 *  radii: the ball plus a margin reaching the countdown ring (1.14). */
export const STRIKE_ZONE_R = 1.18;
/** …on the 3D pitch, where the ball is drawn smaller (36% of a phone's width, 28 Dec 2026): the zone stays as wide as the ball was then. The spot is read off the drawn ball. */
export const STRIKE_ZONE_3D_R = 1.3;

// Phase 2 — pick where on the ball to strike.
export default function ContactBall({ see3d = false, vision = 55, night = false, power, onContact, tutorial, timeLimitS, onTimeout, motion = "still", technique = 50, aerial, ballZ, hold = false, grades = false, knuckles = false, field = false, aimFromTap = false }: Props) {
  const ballRef = useRef<HTMLDivElement>(null);
  // A still ball on the see-through screen is the match's own 3D ball, seen up close (kickView.ts); this one is not drawn, it is where you tap and follows it.
  const ball3d = see3d && motion === "still";
  useEffect(() => {
    if (!ball3d) return;
    mssKickBall.ball3d = true; mssKickBall.tap = null; mssKickBall.look = { yaw: 0, pitch: 0, hold: false };
    mssKickBall.put = (x, y, across) => {
      const el = ballRef.current, area = areaRef.current;
      if (!el || !area || !(across > 0)) return;
      const q = area.getBoundingClientRect(), k = q.width / Math.max(1, area.clientWidth) || 1, w = across / k; // (this layer is lifted: its own px)
      el.style.left = `${((x - q.left) / k - w / 2).toFixed(1)}px`; el.style.top = `${((y - q.top) / k - w / 2).toFixed(1)}px`; el.style.width = `${w.toFixed(1)}px`;
    };
    return () => { mssKickBall.ball3d = false; mssKickBall.put = null; mssKickBall.tap = null; };
  }, [ball3d]);
  // No 3D here: the 3D kick screen as a picture, its ball where you tap (lib/star/still3d/kick.ts). Laid out and tapped as the 3D one.
  const [pic] = useState(() => !see3d && wantsKickStill());
  const dial = ball3d || (pic && motion === "still");
  const [at, setAt] = useState<KickPlace | null>(null);
  useLayoutEffect(() => {
    const el = screenRef.current;
    if (!pic || !el) return;
    const put = () => setAt(placeKickStill(el.clientWidth, el.clientHeight));
    put();
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(put) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [pic]);
  const moverRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const liftRef = useRef(0);
  /** Where the moving ball is across the screen (-0.12 … 0.12), for a late touch. */
  const sweepXRef = useRef(0);
  // B10: the volley's height meter (its marker follows the ball's height).
  const meterRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  // One sweep across takes 2.2s at technique 40, 3.4s at 100.
  const period = 2.2 + Math.max(0, Math.min(100, technique) - 40) / 60 * 1.2;
  useEffect(() => {
    if (motion === "still") return;
    let raf = 0;
    const t0 = performance.now();
    const step = () => {
      raf = requestAnimationFrame(step);
      if (locked.current) return; // freeze where it was hit
      const area = areaRef.current, mover = moverRef.current;
      if (!area || !mover) return;
      const { x, y } = ballMotionAt(motion, (performance.now() - t0) / 1000, period);
      mover.style.transform = `translate(${x * area.clientWidth}px, ${y * area.clientHeight}px)`;
      sweepXRef.current = x;
      // How high it is now, 0..1 of this motion's top (float sits ~0.42-0.5 up).
      const top = motion === "float" ? 0.5 : motion === "bounce" ? 0.26 : 0.05;
      liftRef.current = Math.max(0, Math.min(1, -y / top));
      if (meterRef.current) meterRef.current.style.bottom = `calc(${(liftRef.current * 100).toFixed(1)}% - 3px)`;
      const sh = shadowRef.current;
      if (sh) {
        // The shadow stays on the grass, under the ball, smaller and fainter the higher it is.
        const k = 1 - 0.45 * Math.min(1, -y / 0.5);
        sh.style.transform = `translateX(calc(-50% + ${x * area.clientWidth}px)) scale(${k})`;
        sh.style.opacity = String(0.35 + 0.65 * k);
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [motion, period]);
  const [spark, setSpark] = useState<{ left: number; top: number } | null>(null);
  const [graded, setGraded] = useState<{ label: string; good: boolean } | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const locked = useRef(false);
  const onTimeoutRef = useRef(onTimeout);
  onTimeoutRef.current = onTimeout;

  // A ball in the air (Head it? / Volley it?) is always timed (Harry, 0.108h,
  // 24 Oct 2026: "maybe have it be timed"): the run-up's own countdown, its
  // length from your Aerial (airborneChance.ts airStrikeTimerS). Run out and
  // you meet it late: a weak glance (header) or a scuffed volley, struck
  // through the normal onContact, never a stall.
  const airKind: "header" | "volley" | null = motion === "float" ? "header" : motion === "bounce" ? "volley" : null;
  const limitS = timeLimitS && timeLimitS > 0 ? timeLimitS : airKind ? airStrikeTimerS(airKind, aerial) : undefined;
  const timed = !!limitS && limitS > 0;

  // The clock starts on the second frame after this screen appears — i.e.
  // once it has actually been drawn — not the instant it mounts. A slow
  // frame here (a recording caught a 0.27 s one) would otherwise come out of
  // your second, with the ring already part-drained the first time you see it.
  const [started, setStarted] = useState(false);
  useEffect(() => {
    if (!timed || hold) return;
    let r2 = 0;
    const r1 = requestAnimationFrame(() => { r2 = requestAnimationFrame(() => setStarted(true)); });
    return () => { cancelAnimationFrame(r1); cancelAnimationFrame(r2); };
  }, [timed, hold]);

  // The deadline. A tap locks the screen (below) and a locked screen never
  // times out.
  const onContactRef = useRef(onContact);
  onContactRef.current = onContact;
  useEffect(() => {
    if (!started || !limitS || !(limitS > 0)) return;
    let fire = 0;
    const id = window.setTimeout(() => {
      if (locked.current) return;
      letGoRef.current(); // time is up with a finger on the ball: struck there
      if (locked.current) return;
      locked.current = true;
      setTimedOut(true);
      fire = window.setTimeout(() => {
        // A ball in the air: met late, off-centre, where it is now.
        if (airKind && !(timeLimitS && timeLimitS > 0)) onContactRef.current({ ...airLateContact(airKind, liftRef.current, sweepXRef.current), late: true });
        else onTimeoutRef.current?.();
      }, TOO_SLOW_MS);
    }, limitS * 1000);
    return () => { window.clearTimeout(id); window.clearTimeout(fire); };
  }, [started, limitS, airKind, timeLimitS]);

  // The ring and bar sit full until the clock starts, and stop where they
  // are the moment you tap (or run out).
  const countdownState = started && !spark && !timedOut ? "running" : "paused";

  /**
   * A touch anywhere on this screen, measured against where the ball is drawn
   * right now.
   *
   * Harry, 5 Oct 2026 (iPhone): "the ball has like opacity around it and I
   * can hit the bottom like 25% of the ball". The tap used to be heard only by
   * the ball's own element, so anything iOS put in front of it (the match
   * canvas underneath is tipped back in 3D, and Safari can let a 3D layer
   * catch touches over a flat overlay; the moving ball's transformed wrapper)
   * swallowed it. Now the whole overlay listens and the ball's own on-screen
   * box decides, so no layer can sit between your thumb and the ball.
   *
   * The zone is the ball plus a margin out to the countdown ring (114% of the
   * ball): a touch in the margin strikes the edge of the ball it is nearest.
   * Inside the ball, cx/cy are exactly what they always were.
   */
  const handleTap = (e: { clientX: number; clientY: number }) => {
    if (locked.current || !ballRef.current) return;
    const rect = ballRef.current.getBoundingClientRect();
    const r = rect.width / 2;
    if (!(r > 0)) return;
    const dx = e.clientX - (rect.left + r);
    const dy = e.clientY - (rect.top + r);
    let cx = dx / r; // +right
    let cy = dy / r; // +down (bottom of ball)
    const d = Math.hypot(cx, cy);
    if (d > (dial ? STRIKE_ZONE_3D_R : STRIKE_ZONE_R)) return; // well off the ball — ignore
    if (d > 1) { cx /= d; cy /= d; } // the margin: the edge of the ball

    locked.current = true;
    setSpark({ left: 50 + cx * 50, top: 50 + cy * 50 });
    const air = motion === "float" || motion === "bounce";
    const lift = liftRef.current;
    if (air) {
      // B10: a header or volley says how it came off (the same read the strike uses).
      const kind = motion === "float" ? "header" : "volley";
      // No arrow (airTap.ts): the side only aims it, until the edge of the clean band.
      const readCx = aimFromTap ? airTapContactCx(kind, cx, aerial) : cx;
      const rd = airContactRead({ kind, lift, cx: readCx, cy, tech: technique, aerial },
        motion === "float" && ballZ !== undefined ? ballZ * (0.85 + 0.15 * lift) : undefined);
      setGraded({ label: rd.label, good: rd.good });
    } else if (grades) {
      const g = gradeContact({ cx, cy }, power, knuckles, field);
      if (g.label) setGraded({ label: g.label, good: g.grade === "clean" || g.grade === "knuckle" || g.label === "CURLER" });
    }
    // A graded strike holds a beat longer so the verdict can be read.
    const waitMs = air ? AIR_VERDICT_MS : grades ? 420 : 200;
    if (ball3d) mssKickBall.tap = { cx, cy, at: performance.now(), leaveS: waitMs / 1000 };
    setTimeout(() => onContact(air ? { cx, cy, lift } : { cx, cy }), waitMs);
  };

  /**
   * On the 3D pitch a tap is press and let go. A quick one strikes where it lands.
   * Held, the finger slides to the exact spot, and letting go strikes there. Same ball, same zone, same reading as a tap.
   */
  const finger = useRef<{ id: number; x: number; y: number } | null>(null);
  /**
   * TURN YOUR HEAD (Harry, 28 Dec 2026): a drag that starts off the ball looks round, further with Vision, and comes back
   * when you let go. It never strikes, and a finger on the ball never turns it. ← and → do the same. The clock runs on.
   */
  const gaze = useRef<{ id: number; x: number; y: number } | null>(null);
  const [looked, setLooked] = useState(false);
  const turnTo = (x: number, y: number) => {
    if (locked.current) return;
    mssKickBall.look.yaw = x * lookMax(mssKickBall.vision ?? vision); mssKickBall.look.pitch = y * LOOK.up;
    if (Math.abs(x) > 0.3) setLooked(true);
  };
  const turnRef = useRef(turnTo);
  turnRef.current = turnTo;
  useEffect(() => {
    if (!ball3d) return;
    const held = { l: false, r: false };
    const key = (on: boolean) => (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      if (on && /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement | null)?.tagName ?? "")) return;
      if (on) e.preventDefault();
      held[e.key === "ArrowLeft" ? "l" : "r"] = on;
      if (!gaze.current) turnRef.current((held.r ? 1 : 0) - (held.l ? 1 : 0), 0);
    };
    const d = key(true), u = key(false), off = () => { held.l = held.r = false; if (!gaze.current) turnRef.current(0, 0); };
    window.addEventListener("keydown", d); window.addEventListener("keyup", u); window.addEventListener("blur", off);
    return () => { window.removeEventListener("keydown", d); window.removeEventListener("keyup", u); window.removeEventListener("blur", off); };
  }, [ball3d]);
  /** A finger is up (or was taken away): the head comes back, or the ball is struck. */
  const up = (e: React.PointerEvent, taken: boolean) => {
    if (gaze.current?.id === e.pointerId) { gaze.current = null; turnTo(0, 0); return; }
    if (finger.current?.id !== e.pointerId) return;
    if (!taken) { letGo(); return; }
    finger.current = null; mssKickBall.look.hold = false; setSpot(null);
  };
  const [spot, setSpot] = useState<{ x: number; y: number } | null>(null);
  const spotAt = (x: number, y: number) => {
    const q = ballRef.current?.getBoundingClientRect();
    if (!q || !(q.width > 0)) return null;
    const cx = ((x - q.left) / q.width) * 2 - 1, cy = ((y - q.top) / q.height) * 2 - 1, d = Math.hypot(cx, cy);
    return { cx: d > 1 ? cx / d : cx, cy: d > 1 ? cy / d : cy, d };
  };
  const down = (e: React.PointerEvent) => {
    if (!dial) { handleTap(e); return; }
    if (locked.current || finger.current) return;
    const s = spotAt(e.clientX, e.clientY);
    if (!s) return;
    if (s.d > STRIKE_ZONE_3D_R) { // off the ball: you turn your head
      if (!ball3d) return;
      if (gaze.current) return;
      gaze.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* an old browser */ }
      return;
    }
    mssKickBall.look.hold = true;
    finger.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* an old browser */ }
    setSpot({ x: 50 + s.cx * 50, y: 50 + s.cy * 50 });
  };
  const move = (e: React.PointerEvent) => {
    const z = gaze.current;
    if (z && z.id === e.pointerId) {
      const w = Math.min(520, e.currentTarget.getBoundingClientRect().width || 390), lim = (v: number) => Math.max(-1, Math.min(1, v));
      turnTo(lim((e.clientX - z.x) / (0.42 * w)), lim((z.y - e.clientY) / (0.42 * w)));
      return;
    }
    const g = finger.current;
    if (!g || g.id !== e.pointerId) return;
    g.x = e.clientX; g.y = e.clientY;
    const s = spotAt(g.x, g.y);
    if (s) setSpot({ x: 50 + s.cx * 50, y: 50 + s.cy * 50 });
  };
  /** Let go: struck there. Slid right off the ball: taken back, nothing is struck. */
  const letGo = () => {
    const g = finger.current;
    if (!g) return;
    finger.current = null;
    mssKickBall.look.hold = false;
    setSpot(null);
    handleTap({ clientX: g.x, clientY: g.y });
  };
  const letGoRef = useRef(letGo);
  letGoRef.current = letGo;

  const jump = motion === "float" && ballZ !== undefined && aerial !== undefined ? headerJump(ballZ, aerial) : null;
  const powerPct = Math.round(power * 100);
  const powerColor = powerPct < 40 ? "#22c55e" : powerPct < 75 ? "#eab308" : "#ef4444";

  const badge = (icon: string, label: string) => (
    <div className="flex items-center gap-1.5 bg-black/45 border border-white/10 rounded-lg pl-1 pr-2.5 py-1">
      <span className="flex items-center justify-center w-5 h-5 rounded-md bg-sky-600 text-white text-[10px] shrink-0">
        {icon}
      </span>
      <span className="text-white text-[10px] font-bold whitespace-nowrap">{label}</span>
    </div>
  );

  return (
    <div
      ref={screenRef}
      data-contact-screen
      data-kick-still={pic ? (night ? "night" : "day") : undefined}
      data-dial={dial ? "" : undefined}
      className="absolute inset-0 z-30 flex flex-col overflow-hidden"
      onPointerDown={down}
      onPointerMove={dial ? move : undefined}
      onPointerUp={dial ? (e) => up(e, false) : undefined}
      onPointerCancel={dial ? (e) => up(e, true) : undefined}
      style={{
        background: see3d ? "transparent" : pic ? (night ? "linear-gradient(to bottom, #0b1424 0 38%, #1d4a22 46%, #2c6a30 100%)" : "linear-gradient(to bottom, #8fb6e6 0 30%, #4e8f3a 46%, #5aa443 100%)") : night
          ? "radial-gradient(ellipse 70% 45% at 78% 4%, rgba(255,214,140,.32), rgba(255,214,140,0) 70%), linear-gradient(to bottom, #050a16 0%, #14203a 100%)"
          : "linear-gradient(to bottom, #4a71b8 0%, #a8c4e8 100%)",
        touchAction: "none",
        // Its own flat layer, lifted in front: the match canvas under it is
        // tipped back in 3D, and iOS Safari can otherwise draw or hit-test
        // the near half of that tipped picture through this overlay.
        transform: "translateZ(400px)",
      }}
    >
      {/* On the 3D pitch (Harry, 28 Dec 2026): just the ball, the goal behind it. Words under it, power beside it. */}
      {dial && <style>{`
        [data-contact-screen][data-dial]{max-width:none!important}
        .kick-ball{position:absolute;left:50%;top:50%;width:0}
        .kick-words{position:absolute;left:0;right:0;bottom:78px;white-space:nowrap}
        .kick-words [data-lit]{display:inline-block;margin:0 3px;font-size:16px!important;line-height:1!important}
        .kick-words [data-lit],.kick-power span{color:#fff!important;-webkit-text-fill-color:#fff!important;background:none!important;text-shadow:0 0 3px rgba(0,0,0,.9),0 2px 5px rgba(0,0,0,.85)!important}
        .kick-grade{left:50%;translate:-50% 0;bottom:74px}
        .kick-look{position:absolute;top:52%;padding:0 10px;font-size:34px;font-weight:300;line-height:1;color:#fff;opacity:.62;text-shadow:0 1px 4px rgba(0,0,0,.8);transition:opacity .3s}
        .kick-power{position:absolute;right:14px;bottom:66px;height:110px}
        .kick-power [data-bar]{height:auto;flex:1}
        @media (max-width:899px) and (max-height:740px){.kick-words{bottom:62px;right:48px}.kick-power{height:92px}}
        @media (min-width:900px),(max-height:520px){.kick-power{right:auto;left:calc(50% + 28vh)}}
        @media (max-height:520px){.kick-words{left:auto;right:calc(50% + 24vh);bottom:64px}.kick-power{bottom:56px;height:96px}}
        @media (min-width:900px) and (min-height:521px){.kick-words{bottom:86px}.kick-words [data-lit]{font-size:21px!important}.kick-power{bottom:120px;height:200px}.kick-power [data-bar]{width:16px}.kick-power [data-num]{font-size:16px}.kick-power [data-cap]{font-size:11px}}
      `}</style>}
      {timed && (
        <style>{`
          @keyframes kibCountRing { from { stroke-dashoffset: 0; stroke: #fde047; } 60% { stroke: #fb923c; } to { stroke-dashoffset: 100; stroke: #ef4444; } }
          @keyframes kibCountBar { from { transform: scaleX(1); background: #fde047; } 60% { background: #fb923c; } to { transform: scaleX(0); background: #ef4444; } }
        `}</style>
      )}
      {/* Grass strip (not when the 3D pitch shows behind the ball) */}
      {pic && at && <div aria-hidden className="pointer-events-none absolute" style={{ left: at.left, top: at.top, width: at.width, height: at.height }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={kickStillFile(night, "ground")} alt="" draggable={false} className="absolute inset-0 h-full w-full max-w-none" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {dial && <img src={kickStillFile(night, "ball")} alt="" draggable={false} className="absolute max-w-none" style={{ left: KICK_STILL.patch.x * at.k, top: KICK_STILL.patch.y * at.k, width: KICK_STILL.patch.w * at.k, height: KICK_STILL.patch.h * at.k }} />}
      </div>}
      {!see3d && !pic && <div
        className="absolute bottom-0 left-0 right-0"
        style={{ height: "24%", background: night ? "linear-gradient(to bottom, #145a2e, #0a2b17)" : "linear-gradient(to bottom, #16a34a, #15803d)" }}
      />}

      {/* No way back. You have chosen your angle and your power; all that is
          left is where on the ball you hit it. A footballer does not get to
          reconsider his run-up halfway through it. */}

      {/* You can look round: a mark at each side until you have done it once. */}
      {ball3d && (["l", "r"] as const).map((q) => <span key={q} aria-hidden data-kick-look={q} className="kick-look pointer-events-none" style={{ [q === "l" ? "left" : "right"]: 0, opacity: looked || spark ? 0 : undefined }}>{q === "l" ? "‹" : "›"}</span>)}

      {/* Header */}
      <div data-kick-words={dial ? "" : undefined} className={dial ? "kick-words z-40 text-center pointer-events-none" : "relative z-40 pt-3 px-3 text-center pointer-events-none"}
        style={dial ? { opacity: spark && graded ? 0 : 1 } : undefined}>
        <div
          data-lit
          className="text-white/90 font-black text-[13px] tracking-wide uppercase leading-none"
          style={{ textShadow: "0 2px 4px rgba(0,0,0,0.8)" }}
        >
          Where do you
        </div>
        <div
          data-lit
          data-kick-title
          className="font-black uppercase leading-[0.95] mt-0.5"
          style={{
            fontSize: "clamp(28px, 9vw, 40px)",
            fontStyle: "italic",
            letterSpacing: "-0.01em",
            backgroundImage: "linear-gradient(180deg, #ffffff 0%, #cfd8e6 55%, #8f9bb0 100%)",
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            color: "transparent",
            textShadow: "0 3px 6px rgba(0,0,0,0.6)",
          }}
        >
          {motion === "float" ? "Head it?" : motion === "bounce" ? "Volley it?" : "Strike it?"}
        </div>
        {/* B10: what matters for a ball in the air, in one line. */}
        {(motion === "float" || motion === "bounce") && (
          <div data-air-hint className="mt-1.5 text-[11px] font-bold text-white/90" style={{ textShadow: "0 1px 3px rgba(0,0,0,0.8)" }}>
            {aimFromTap
              ? (motion === "float" ? "Hit its left side to send it right · top nods it down" : "Hit its left side to send it right · as it drops through the green")
              : motion === "float" ? "Top nods it down · the sides glance it · under loops it up" : "Hit the middle as it drops through the green"}
          </div>
        )}
        {/* The jump (Aerial sets how high you go): the cross's height against your reach. */}
        {jump && (
          <div data-header-jump className="mt-1 text-[12px] font-black tracking-wide" style={{ color: jump.overM > 0.02 ? "#fca5a5" : "#bbf7d0", textShadow: "0 1px 3px rgba(0,0,0,0.85)" }}>
            {jump.jumpM < 0.03 ? "No jump needed" : `Jump ${jump.jumpM.toFixed(2)} m`}
            {jump.overM > 0.02 ? ` · ${jump.overM.toFixed(2)} m over your reach` : ` · max ${jump.maxJumpM.toFixed(2)} m`}
          </div>
        )}

        {/* Three ways to read the ball, as chips rather than a run-on line —
            the run-on line asked you to parse three instructions in one
            breath before you had even picked a spot. Tutorial copy — the
            trial only. */}
        {tutorial && (
          <div className="mt-2.5 flex items-center justify-center gap-1.5 flex-wrap">
            {badge("↕", "Bottom = high & far")}
            {badge("↔", "Sides = curl")}
            {badge("↓", "Top = low drive")}
          </div>
        )}

        {/* The run-up's countdown, as a bar that drains — see `timeLimitS`. */}
        {timed && (
          <div className="mx-auto mt-2 h-2 w-3/5 overflow-hidden rounded-full bg-black/40 border border-white/15">
            <div
              className="h-full w-full rounded-full"
              style={timedOut
                ? { transformOrigin: "left center", transform: "scaleX(0)" }
                : {
                  transformOrigin: "left center",
                  animation: `kibCountBar ${limitS}s linear forwards`,
                  animationPlayState: countdownState,
                }}
            />
          </div>
        )}
      </div>

      {/* Ran out: the kick happens without you, and it is a scuff. */}
      {timedOut && (
        <div className="absolute inset-x-0 top-[34%] z-50 flex justify-center pointer-events-none">
          <div className="kib-pop rounded-xl bg-black/70 px-4 py-2 text-3xl font-black italic tracking-wider text-red-300 drop-shadow-[0_3px_10px_rgba(0,0,0,0.9)]">
            {airKind ? "TOO LATE!" : "TOO SLOW!"}
          </div>
        </div>
      )}

      {/* A second tip, in the real gap this layout already leaves between
          the badges above and the ball below — not overlapping the ball's
          own tap target, which starts lower down inside the next block.
          Tutorial copy — the trial only. */}
      {tutorial && (
        <div className="relative z-40 px-6 pt-3 text-center pointer-events-none">
          <p className="text-[11px] font-bold text-white/75" style={{ textShadow: "0 2px 4px rgba(0,0,0,0.7)" }}>
            Now decide the angle — tap the part of the ball you want to send it away from, aiming for a corner the keeper isn&rsquo;t set for.
          </p>
        </div>
      )}

      {/* How it came off, on the 3D pitch: where the words were, never over the goal. */}
      {dial && spark && graded && (
        <div
          data-contact-grade={graded.label}
          className={`kick-grade kib-pop absolute z-40 whitespace-nowrap rounded-lg px-3 py-1 text-lg font-black italic tracking-wider pointer-events-none select-none ${
            graded.good ? "bg-emerald-500/90 text-white" : "bg-red-600/90 text-white"}`}
          style={{ textShadow: "0 2px 4px rgba(0,0,0,0.6)" }}
        >
          {graded.label}
        </div>
      )}

      {/* Power — a vertical bar on the side rather than competing with the
          header's own copy for room, and out of the way of the ball's own
          tap target. */}
      <div className={dial ? "kick-power z-40 flex flex-col items-center gap-1.5 pointer-events-none" : "absolute right-2.5 top-1/2 z-40 -translate-y-1/2 flex flex-col items-center gap-1.5 pointer-events-none"}>
        <span data-cap className="text-white text-[9px] font-black uppercase tracking-[0.15em]" style={{ textShadow: "0 1px 3px rgba(0,0,0,0.8)" }}>
          Power
        </span>
        <div data-bar className="relative h-28 w-3 rounded-full bg-black/50 border border-white/10 overflow-hidden">
          <div
            className="absolute bottom-0 left-0 right-0 rounded-full transition-[height] duration-100"
            style={{
              height: `${powerPct}%`,
              background: "linear-gradient(to top, #22c55e, #eab308, #ef4444)",
              boxShadow: `0 0 8px ${powerColor}99`,
            }}
          />
        </div>
        <span data-num className="text-white font-black text-xs tabular-nums" style={{ textShadow: "0 1px 3px rgba(0,0,0,0.8)" }}>
          {powerPct}%
        </span>
      </div>

      {/* B10: a volley's height meter — the ball's height now, and the green
          band where it is met sweetly as it drops (VOLLEY_SWEET). */}
      {motion === "bounce" && (
        <div data-volley-meter className="absolute left-2.5 top-1/2 z-40 -translate-y-1/2 flex flex-col items-center gap-1.5 pointer-events-none">
          <span className="text-white text-[9px] font-black uppercase tracking-[0.15em]" style={{ textShadow: "0 1px 3px rgba(0,0,0,0.8)" }}>
            Height
          </span>
          <div className="relative h-28 w-3 rounded-full bg-black/50 border border-white/10">
            <div className="absolute left-0 right-0 rounded-sm bg-emerald-400/70"
              style={{ bottom: `${VOLLEY_SWEET[0] * 100}%`, height: `${(VOLLEY_SWEET[1] - VOLLEY_SWEET[0]) * 100}%` }} />
            <div ref={meterRef} className="absolute -left-1 -right-1 h-1.5 rounded-full bg-white shadow" style={{ bottom: "-3px" }} />
          </div>
        </div>
      )}

      {/* The ball — sitting ON the grass. It used to float in the middle of the
          sky with the turf a long way below it, which reads as a ball in the
          air, and this screen is you standing over a ball at your feet. */}
      <div ref={areaRef} className={dial ? "absolute inset-0 z-30" : "relative z-30 flex-1 flex items-end justify-center pb-[10%]"}>
        {/* A ball in the air (header/volley): its shadow on the grass below it. */}
        {(motion === "float" || motion === "bounce") && <div
          ref={shadowRef}
          className="absolute left-1/2 pointer-events-none"
          style={{
            bottom: "calc(10% - 3%)",
            width: "32%",
            height: "6%",
            borderRadius: "50%",
            transform: "translateX(-50%)",
            background: "radial-gradient(ellipse, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0) 72%)",
          }}
        />}
        <div ref={moverRef} className={dial ? "" : "flex w-full items-end justify-center"} style={{ willChange: motion === "still" ? undefined : "transform" }}>
        <div
          ref={ballRef}
          className={dial ? "kick-ball cursor-pointer" : "relative cursor-pointer"}
          style={{ ...(dial ? (pic && at ? { left: at.left + (KICK_STILL.ball.x - KICK_STILL.ball.r) * at.k, top: at.top + (KICK_STILL.ball.y - KICK_STILL.ball.r) * at.k, width: 2 * KICK_STILL.ball.r * at.k } : {}) : { width: motion === "still" ? "56%" : "40%" }), aspectRatio: "1 / 1", touchAction: "none" }}
        >
          {/* A grounding shadow — without it the ball reads as pasted onto the
              grass rather than resting on it. */}
          {(motion === "still" || motion === "bobble") && !dial && <div
            className="absolute left-1/2 -translate-x-1/2 pointer-events-none"
            style={{
              bottom: "-9%",
              width: "78%",
              height: "16%",
              borderRadius: "50%",
              background: "radial-gradient(ellipse, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 72%)",
            }}
          />}
          {/* The real thing — a photograph, not a diagram. CSS/SVG cannot fake
              leather grain or an actual reflection, so this is the club's own
              ball, pre-cropped to a circle with a transparent surround (see
              public/star/ball.webp) and dropped straight in. */}
          {/* The ball's own shadow, as a plain round shadow behind it. It was
              a CSS drop-shadow filter on the picture, which iOS Safari can
              draw as a see-through box round a moving or layered picture. */}
          <div
            className="absolute inset-0 rounded-full pointer-events-none"
            style={{ boxShadow: dial ? "none" : "0 10px 14px rgba(0,0,0,0.55)" }}
          />
          <img
            src={ballPicture()}
            alt=""
            draggable={false}
            className="relative w-full h-full object-cover rounded-full select-none pointer-events-none"
            style={dial && !(pic && ballDesign()) ? { opacity: 0 } : undefined}
          />

          {/* B10: a ball in the air — the middle of it, where a header or a
              volley is struck clean (airCentreR either side: bigger with a
              better Aerial, 22 Oct 2026). */}
          {(motion === "float" || motion === "bounce") && aimFromTap && (() => {
            // No arrow (airTap.ts): the clean band across the middle (wider
            // with Aerial) and a tick where each post is aimed.
            const W = airTapCleanR(motion === "float" ? "header" : "volley", aerial), H = airCentreR(aerial) + 0.08;
            return (
              <svg data-air-band data-air-band-w={W.toFixed(3)} className="absolute inset-0 pointer-events-none" viewBox="-1 -1 2 2" aria-hidden="true">
                <rect x={-W} y={-H} width={2 * W} height={2 * H} rx={H} fill="none" stroke="rgba(0,0,0,0.55)" strokeWidth="0.06" />
                <rect x={-W} y={-H} width={2 * W} height={2 * H} rx={H} fill="none" stroke="#fde047" strokeOpacity="0.95" strokeWidth="0.035" strokeDasharray="0.07 0.05" />
                {[-AIR_TAP_POST_CX, AIR_TAP_POST_CX].map((x) => (
                  <line key={x} x1={x} x2={x} y1={-H - 0.1} y2={H + 0.1} stroke="#fde047" strokeOpacity="0.9" strokeWidth="0.03" />
                ))}
              </svg>
            );
          })()}
          {(motion === "float" || motion === "bounce") && !aimFromTap && (
            <svg data-air-centre data-air-centre-r={airCentreR(aerial).toFixed(3)} className="absolute inset-0 pointer-events-none" viewBox="-1 -1 2 2" aria-hidden="true">
              {/* Gold with a dark edge so it reads on the white ball (Harry, 22 Oct 2026: the circle grows with Aerial). */}
              <circle cx="0" cy="0" r={airCentreR(aerial) + 0.08} fill="none" stroke="rgba(0,0,0,0.55)" strokeWidth="0.06" />
              <circle cx="0" cy="0" r={airCentreR(aerial) + 0.08} fill="none" stroke="#fde047" strokeOpacity="0.95" strokeWidth="0.035" strokeDasharray="0.07 0.05" />
            </svg>
          )}

          {/* Contact field guide (Oct 13): height lines that fade out toward
              the sides, and a curl mark at each edge. One faint layer. */}
          {field && (
            <svg data-contact-field className="absolute inset-0 pointer-events-none" style={dial ? { opacity: spot ? 1 : 0, transition: "opacity 0.12s" } : undefined} viewBox="-1 -1 2 2" aria-hidden="true">
              <defs>
                <linearGradient id="kibFieldFade" x1="0" x2="1" y1="0" y2="0">
                  <stop offset="0" stopColor="#fff" stopOpacity="0" />
                  <stop offset="0.3" stopColor="#fff" stopOpacity="0.55" />
                  <stop offset="0.7" stopColor="#fff" stopOpacity="0.55" />
                  <stop offset="1" stopColor="#fff" stopOpacity="0" />
                </linearGradient>
              </defs>
              {[-0.5, 0, 0.5].map((y) => (
                <line key={y} x1={-Math.sqrt(1 - y * y)} x2={Math.sqrt(1 - y * y)} y1={y} y2={y}
                  stroke="url(#kibFieldFade)" strokeWidth="0.025" strokeDasharray="0.06 0.05" />
              ))}
              <path d="M -0.86 -0.28 Q -0.98 0 -0.86 0.28" fill="none" stroke="#fde047" strokeOpacity="0.7" strokeWidth="0.04" strokeLinecap="round" />
              <path d="M 0.86 -0.28 Q 0.98 0 0.86 0.28" fill="none" stroke="#fde047" strokeOpacity="0.7" strokeWidth="0.04" strokeLinecap="round" />
            </svg>
          )}

          {/* The countdown again, as a ring round the ball itself — where
              your eyes (and thumb) already are. Drains clockwise from the top. */}
          {timed && (
            <svg
              className="absolute pointer-events-none"
              style={{ left: "-7%", top: "-7%", width: "114%", height: "114%" }}
              viewBox="0 0 100 100"
              aria-hidden="true"
            >
              <circle cx="50" cy="50" r="47" fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth={airKind ? 8 : 4} />
              <circle
                cx="50" cy="50" r="47" fill="none" strokeWidth={airKind ? 8 : 4.5} strokeLinecap="round"
                pathLength={100} strokeDasharray="100"
                style={timedOut
                  // Out of time: the ring shows fully empty, never a frozen
                  // sliver left over (Mikey: "it needs to go all the way round").
                  ? { transform: "rotate(-90deg)", transformOrigin: "50% 50%", strokeDashoffset: 100 }
                  : {
                    transform: "rotate(-90deg)", transformOrigin: "50% 50%",
                    animation: `kibCountRing ${limitS}s linear forwards`,
                    animationPlayState: countdownState,
                  }}
              />
            </svg>
          )}

          {spot && !spark && (
            <div data-kick-spot className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-black/70 bg-yellow-300 pointer-events-none" style={{ left: `${spot.x}%`, top: `${spot.y}%` }} />
          )}
          {spark && (
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 text-2xl pointer-events-none select-none"
              style={{ left: `${spark.left}%`, top: `${spark.top}%` }}
            >
              ⚡
            </div>
          )}
          {!dial && spark && graded && (
            <div
              data-contact-grade={graded.label}
              className={`kib-pop absolute left-1/2 -translate-x-1/2 -top-[22%] whitespace-nowrap rounded-lg px-3 py-1 text-lg font-black italic tracking-wider pointer-events-none select-none ${
                graded.good ? "bg-emerald-500/90 text-white" : "bg-red-600/90 text-white"}`}
              style={{ textShadow: "0 2px 4px rgba(0,0,0,0.6)" }}
            >
              {graded.label}
            </div>
          )}
        </div>
        </div>
      </div>
    </div>
  );
}

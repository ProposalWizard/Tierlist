"use client";

/**
 * THE CAREER MATCH IN 3D — Settings → Look → "Match view 3D: On | Off"
 * (lib/star/matchView3d.ts). Harry, 9 Oct 2026: "I can't see the new top down
 * in game?"
 *
 * Wraps the career's own <CanvasMatch> (app/star-dev/page.tsx) and nothing
 * else: no prop on the match changes, so it is the same real match, mounted
 * the same approved way. It provides EngineFrameContext, exactly as the Style
 * Testing page's "Real game" does (components/star/RealGame3D.tsx): the 2D
 * match keeps running underneath, invisible, and takes every touch; the 3D
 * view (lib/star/style3d/engineView.ts) draws each frame it hands over. It
 * reads; it never decides.
 *
 * In the match's stats bar, by the speaker (Harry, 9 Oct 2026: "we need a
 * 3d/2d toggle in game and a setting cog whilst match commentary is on"):
 *   - 3D | 2D: flips the picture at once, mid-chance, nothing restarts. It
 *     writes the same setting as Settings → Look → "Match view 3D". The 3D
 *     view is built the first time it is wanted and then only hidden.
 *   - ⚙: this phone's Settings over the match (sound, the Look rows). The
 *     match is held while it is open (EngineFrameObserver.hold) and carries
 *     on where it stopped when it closes.
 *
 * If this phone can't draw 3D, the 2D match shows as normal.
 *
 * NEVER A BLANK PITCH (Harry's iPhone, 9 Oct 2026: "3D just stopped working
 * mid game" — the 3D picture went, and the 2D one was still hidden under it).
 * If the phone takes the 3D away (WebGL context lost, iOS does it when memory
 * runs short) or the 3D picture keeps failing to draw, the 2D match shows at
 * once and the stats bar's 3D button turns amber "3D ↻": a tap builds the 3D again. If
 * the phone hands the 3D back by itself, it is rebuilt by itself (twice at most
 * a match, so a phone that keeps losing it stays on 2D until tapped).
 *
 * THE WHOLE WINDOW (`wide`, 25 Dec 2026; Harry: "every scene needs to be able to work full screen on PC and mobile"):
 * on a computer, a tablet and a phone on its side the 3D picture fills the window and the match's words lie over it.
 * The 2D match stays the size it was, unseen in the middle: it still takes every touch, at the grass under the finger
 * (engineView to2dClient), and a pull is still measured against its width, so a kick is exactly as hard. An upright
 * phone keeps its layout. Without 3D (2D chosen, or lost) the page is the column it always was.
 */
import { useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { EngineFrameContext, type EngineFrame, type EngineFrameObserver } from "@/lib/star/engineFrame";
import type { MatchPlace } from "@/lib/star/style3d/real/bigMatch";
import { realLooksReady } from "@/lib/star/realLooks";
import type { EngineView } from "@/lib/star/style3d/engineView";
import { resolveStyle } from "@/lib/star/style3d/styles";
import type { TimeOfDay } from "@/lib/star/style3d/real/assets";
import { PcMatchTap } from "@/lib/star/pcMatch";
import { useMatchView3d, setMatchView3d, match3dButtons } from "@/lib/star/matchView3d";
import { useSfxOn, setSfxOn, sfx } from "@/lib/star/sfx";
import { kick2dAllowed, thisLine } from "@/lib/star/kick2d";
import { settingsLook } from "@/lib/star/settings/look";
import { lazyScreen } from "@/lib/star/lazyScreen";
import { SettingsGroups } from "./DeviceSettings";
import Quality3dRow from "./Quality3dRow";
import { quality3dTier } from "@/lib/star/three3d/quality";
import { kick2d, mssFlags, mssKickBall, mssTestPage } from "@/lib/star/style3d/mss/flags";
import type { CamGround } from "@/lib/star/style3d/gameCam";
import { afterLoss, healReset, newHealState, HEAL_DELAY_MS } from "@/lib/star/three3d/autoHeal";
import { SetCard, SetToggle } from "./settingsKit";
import LoadingCurtain from "./loading/LoadingCurtain";

/** The TV camera's angle, degrees from straight down (the Style Testing page's default). */
const CAREER_3D_TILT = 45;
const GLOW = "#10b981";
/** The 3D picture failing this many frames in a row hands the match back to 2D. */
export const MAX_FRAME_ERRORS = 3;
/** A shot's flight plays at this share of real speed, so its bend and the keeper's dive can be read. */
const SHOT_RATE = 0.85;
/** From this window width the picture fills the window (`wide`): a phone on its side, a tablet, a computer. */
const WIDE_FROM_PX = 540;
/**
 * The match over a picture as wide as the window. Only places and widths: every part is CanvasMatch's own (its
 * data-match-* names). The score and the stats go to the top corners, so the goal, which is top middle, stays clear;
 * words keep a phone's width, in the middle; buttons keep their corner. The pitch box stays where it was, unseen,
 * at the size it was measured (the space above it too: a new size would be a new 2D frame). On a phone on its side the
 * coach's lines (LINES) sit on the very bottom, under the ball and your boots.
 */
const LINES = ":is([data-first-chance-coach],[data-first-header-coach],[data-first-use-coach],[data-live-hint],[data-match-lines])";
const STAGE_CSS = `
[data-match-stage]{position:fixed;inset:0;overflow:hidden;background:#07130d;--bar:112px}
[data-match-stage] [data-real3d]{position:fixed!important;inset:0!important}
[data-match-stage] [data-match-root]{padding-top:10px}
[data-match-stage] [data-match-pitch]{border-color:transparent;border-radius:0;box-shadow:none;overflow:visible}
[data-match-stage] :is([data-match-score],[data-match-plate],[data-farewell-ovation]){position:relative;z-index:10}
[data-match-stage] [data-match-overlays]{display:block;position:fixed;left:0;right:0;top:var(--bar);bottom:0;pointer-events:none}
:where([data-match-stage] [data-match-overlays] > *){pointer-events:auto}
[data-match-stage] [data-match-overlays] > *{max-width:440px;margin-inline:auto}
[data-match-stage] [data-match-overlays] > :is([data-weather-layer],[data-celebration],[data-td-dribble]){max-width:none}
[data-match-stage] [data-td-dribble] p{max-width:460px;margin-inline:auto}
[data-match-stage] [data-contact-screen]{max-width:min(384px,calc((100vh - var(--bar)) * 1.02))}
[data-match-stage] [data-match-feed]{max-width:480px;overflow:hidden;border-radius:14px 14px 0 0;box-shadow:0 0 0 1px rgba(255,255,255,.16),0 0 0 100vmax rgba(3,8,14,.6)}
[data-match-stage] [data-cam-lock]{top:calc(var(--bar) + 6px)!important}
[data-match-stage] ${LINES}{text-wrap:balance}
@media (min-width:800px),(orientation:landscape){
[data-match-stage]{--bar:58px}
[data-match-stage] :is([data-match-score],[data-match-plate]){position:absolute;top:10px;margin:0;width:min(384px,40vw)}
[data-match-stage] [data-match-score]{left:12px}
[data-match-stage] [data-match-plate]{right:12px}
[data-match-stage] [data-match-pitch]{margin-top:92px}
}
@media (max-height:500px){
[data-match-stage] [data-match-overlays] > ${LINES}{max-width:540px;bottom:6px;top:auto;padding-block:6px}
[data-match-stage] [data-td-ready]{flex-direction:row;justify-content:center;gap:10px}
}`;
/** The window is wide enough for the picture to fill it. */
function useWideWindow(want: boolean): boolean {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    if (!want) { setWide(false); return; }
    const q = window.matchMedia(`(min-width: ${WIDE_FROM_PX}px)`);
    const read = () => setWide(q.matches);
    read();
    q.addEventListener("change", read);
    return () => q.removeEventListener("change", read);
  }, [want]);
  return wide;
}
/** Rebuilds a match does by itself after the phone gives the 3D back. */
const AUTO_RETRIES = 2;

export default function Match3DLayer({ children, tod = "golden", hold = false, ground, place, people, rivals, wide = false, always = false }: { children: ReactNode; /** 3D whatever this phone's setting says, and the setting is left alone (the One kick page, card A1). 2D still shows if the phone cannot draw 3D. */ always?: boolean; /** Squad ids of who is likely to be seen, your team first (createEngineView `people`). */ people?: readonly string[]; /** The other team's eleven, asked when the 3D is built: only the heads these men wear are fetched. */ rivals?: () => readonly string[]; /** How big the ground is, how wet the day (lib/star/matchGround.ts). */ place?: MatchPlace; tod?: TimeOfDay; /** Hold the match from outside (a pointer tour on it), as its Settings does. */ hold?: boolean; /** What is round the pitch, for the camera: nothing given is the stadium; a park is OPEN_GROUND, a fenced court its own box (style3d/gameCam.ts CamGround). Read when the 3D is built. */ ground?: CamGround; /** The match is the whole screen (a real match): the 3D picture fills a window wider than a phone. Not for a match that is one part of a page. */ wide?: boolean }) {
  const on = useMatchView3d() === "on" || always;
  const wideWindow = useWideWindow(wide);
  const ev = useRef<EngineView | null>(null);
  // the fixture's light (lib/star/style3d/matchTod.ts), read when the 3D is built
  const todRef = useRef(tod);
  todRef.current = tod;
  const groundRef = useRef(ground);
  groundRef.current = ground;
  const placeRef = useRef(place);
  placeRef.current = place;
  const whoRef = useRef(people);
  whoRef.current = people;
  const rivalsRef = useRef(rivals);
  rivalsRef.current = rivals;
  const box = useRef<{ wrap: HTMLDivElement; canvas: HTMLCanvasElement } | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "off" | "lost">("idle");
  const statusRef = useRef(status);
  statusRef.current = status;
  const errRun = useRef(0);
  const autoLeft = useRef(AUTO_RETRIES);
  /** Silent rebuilds after a lost or failed 3D (three3d/autoHeal.ts); while one waits, no "3D ↻". */
  const heal = useRef(newHealState());
  const [healing, setHealing] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const killRef = useRef<(() => void) | null>(null);
  /** The quality the 3D view was built at: a change in the in-match Settings rebuilds it on "Back to the match". */
  const builtTier = useRef<string | null>(null);
  /** Bumped when the match hands over its pitch box (it can mount after this layer). */
  const [boxN, setBoxN] = useState(0);

  /** Build the 3D view into the pitch box (once). */
  const build = useCallback(() => {
    const b = box.current;
    if (!b || killRef.current) return;
    const holder = document.createElement("div");
    holder.setAttribute("data-real3d", "");
    Object.assign(holder.style, { position: "absolute", inset: "0", pointerEvents: "none" });
    b.canvas.insertAdjacentElement("afterend", holder);
    let dead = false;
    let lost = false;
    errRun.current = 0;
    setStatus("loading");
    builtTier.current = quality3dTier();
    const onContextLost = () => {
      if (dead) return;
      lost = true;
      if (!onRef.current) k2.current.over = true;
      console.warn("Career match 3D: the phone took the 3D away (context lost) — showing 2D");
      ev.current?.setVisible(false);
      setStatus("lost");
    };
    const onContextRestored = () => {
      if (dead || !onRef.current || autoLeft.current <= 0) return; // (in the 2D match it stays with the painted kick screen)
      autoLeft.current--;
      rebuildRef.current?.();
    };
    void Promise.all([import("@/lib/star/style3d/engineView"), realLooksReady()]).then(([{ createEngineView }]) =>
      createEngineView(holder, { def: resolveStyle("real", "play"), tod: todRef.current, tilt: CAREER_3D_TILT, canvas2d: b.canvas, ground: groundRef.current, place: placeRef.current, people: whoRef.current && [...whoRef.current, ...(rivalsRef.current?.() ?? [])], onContextLost, onContextRestored }))
      .then((v) => {
        if (dead) { v.dispose(); return; }
        ev.current = v;
        if (lost) { v.setVisible(false); return; }
        setStatus("ready");
      })
      .catch((e) => { if (dead) return; /* closed mid-load (three3d/perf.ts isAbandonedScene) */ console.error("Career match 3D failed to load", e); setStatus("off"); });
    killRef.current = () => { dead = true; try { ev.current?.dispose(); } catch (e) { console.error("Career match 3D: dispose failed", e); } ev.current = null; holder.remove(); };
  }, []);

  /** Throw the 3D view away and build it again (the amber "3D ↻" tap, or the phone giving it back). */
  const rebuildRef = useRef<(() => void) | null>(null);
  const rebuild = useCallback(() => {
    killRef.current?.(); killRef.current = null;
    build();
  }, [build]);
  rebuildRef.current = rebuild;

  const attach = useCallback((wrap: HTMLDivElement, canvas: HTMLCanvasElement) => {
    box.current = { wrap, canvas };
    setBoxN((n) => n + 1);
    return () => { killRef.current?.(); killRef.current = null; box.current = null; };
  }, []);

  // 3D wanted: build it the first time, show it after; 2D wanted: hide it (kept, so flipping back is instant).
  // Flipping to 3D with a view that lost the one renderer to another 3D place builds it again (Harry, 27 Nov 2026).
  useEffect(() => {
    if (on && killRef.current && ev.current && statusRef.current === "ready" && !ev.current.holdsRenderer()) { rebuild(); return; }
    if (on && !killRef.current) build();
    mssKickBall.cut = !on;
    ev.current?.setVisible(on && status !== "lost");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, status, build, boxN]);
  // ── THE 2D MATCH'S KICK SCREEN (lib/star/kick2d.ts): the 3D shows only while you pick the spot on the ball ──
  const [kick2dReady, setKick2dReady] = useState(false);
  const onRef = useRef(on);
  onRef.current = on;
  const k2 = useRef<{ up: boolean; drawn: EngineView | null; preparing: EngineView | null; step: number; /** The step whose men and shaders are made. */ built: number; next: number; /** When the match last said it is quiet (the commentary). */ quiet: number; asked: number; over: boolean }>({ up: false, drawn: null, preparing: null, step: 0, built: -1, next: 0, quiet: 0, asked: -1e9, over: false });
  /** It failed: the painted kick screen for the rest of this match. */
  const kick2dFailed = useCallback((why: string, e?: unknown) => {
    console.warn("Kick screen in the 2D match: the painted one from here,", why, e ?? "");
    k2.current.over = true; k2.current.up = false;
    try { ev.current?.setVisible(false); } catch { /* it is gone */ }
    setKick2dReady(false);
  }, []);
  /** Put away: 3D quality went to Low, or the match is over. Its memory goes back; the painted kick screen takes over at once. */
  const kick2dAway = useCallback(() => { killRef.current?.(); killRef.current = null; k2.current.up = false; k2.current.drawn = null; k2.current.preparing = null; k2.current.step = 0; setKick2dReady(false); setStatus("idle"); }, []);
  /**
   * Drawn unseen while the commentary is up, a small piece at a time with a rest after each, so the page never waits long:
   * the kick screen turned each way, then to the goal with the keeper in it, then the match's own men, one a time (a man is made once, for
   * the whole match). So everything has gone to the phone's graphics by then and nothing is left for when it opens. Good to
   * use after the first men; the rest follow in this commentary or the next.
   */
  const kick2dPrep = (v: EngineView, clubs: EngineFrame["clubs"], them: readonly string[] = []) => {
    const holder = box.current?.canvas.parentElement?.querySelector<HTMLElement>("[data-real3d]"), k = k2.current;
    if (!holder) return;
    k.quiet = performance.now();
    if (k.preparing !== v) { const W = (globalThis as unknown as { WeakRef?: new (o: object) => { deref(): object | undefined } }).WeakRef; if (W) kick2d.views.push(new W(v)); k.preparing = v; k.step = 0; k.built = -1; k.next = 0; }
    if (performance.now() < k.next) return;
    const us = whoRef.current ?? [], n = k.step, i = n - 3, who = i < 0 ? null : i % 2 ? them[i >> 1] : us[i >> 1], last = 3 + 2 * Math.max(us.length, them.length), good = Math.min(last, 11);
    if (i >= 0 && !who && n < last) { k.step++; if (k.step === good) { k.drawn = v; setKick2dReady(true); } return; }
    const r = holder.getBoundingClientRect(), t0 = performance.now(), p = { x: 34, y: 24 }, turn = [-1.1, 1.1, 0][n] ?? 0 /* (straight on last: the men come into that view) */, to = { x: p.x + 20 * Math.sin(turn), y: p.y - 20 * Math.cos(turn) };
    const man = (sid: string, x: number, y: number, ours: boolean, who?: string): EngineFrame["figures"][number] => { const c = ours ? clubs?.home : clubs?.away; return { sid, ...(who ? { who } : {}), x, y, shirt: c?.shirt ?? "#cc2222", shorts: c?.trim ?? "#ffffff", team: ours ? "us" : "them", kick: false, kickFoot: 1, drawn: true }; };
    const f: EngineFrame = {
      t: t0 / 1000, phase: "aim", kind: "one_on_one", cam: { viewport: { x1: 23, x2: 45, y1: -1, y2: 22 * (r.height / Math.max(1, r.width)) - 1 }, facing: "up", tilt: null, W: r.width, H: r.height },
      ball: { ...p, z: 0, vx: 0, vy: 0, vz: 0, live: false, inNet: false }, landing: null, ring: null, goalSide: null, goalInView: true, clubs, aim: { from: p, to, power: 0.6 },
      keeper: { x: 34, y: 1, dive: 0, saveLunge: 0, saveDir: 0, saveKind: null, idleT: 0, shirt: "#facc15", shorts: "#facc15", drawn: n > 0 },
      figures: who ? [man(`${i % 2 ? "def" : "mate"}${(i >> 1) % 10}`, p.x, p.y - 9, i % 2 === 0, who)] : n > 1 ? [man("you", p.x - 0.5, p.y + 0.6, true)] : [],
    };
    // two turns for each: the men and the shaders are made with nothing drawn, then, once those are built, it is drawn
    const unseen = <R,>(what: string, f: () => R): R => {
      const was = mssKickBall.ball3d, t1 = performance.now();
      holder.style.opacity = "0"; v.setVisible(true); mssKickBall.ball3d = true;
      try { return f(); } finally { mssKickBall.ball3d = was; v.setVisible(false); holder.style.opacity = ""; const ms = performance.now() - t1; kick2d.log.push({ what: `${what} ${n + 1}`, at: "commentary", ms }); k.next = performance.now() + Math.max(16, Math.min(60, ms)); }
    };
    const at = { ...f, phase: "contact" as const, t: f.t + 1 };
    if (k.built !== n) {
      k.built = n; k.next = Infinity;
      void v.prepare(() => performance.now() - k.quiet < 400, ...(n < 3 ? [f, at] : [at])).catch(() => 0).then((ms) => {
        if (k.preparing !== v) return;
        if (ms < 0) k.built = -1; // (a chance began: again in the next commentary)
        else kick2d.log.push({ what: `make ${n + 1}`, at: "commentary", ms });
        k.next = 0;
      });
      return;
    }
    unseen("draw", () => v.frame(at));
    k.step = n + 1;
    if (k.step === good || k.step === last) { k.drawn = v; setKick2dReady(true); }
    if (k.step >= last) k.next = Infinity;
  };
  const quiet = (clubs: EngineFrame["clubs"], them?: readonly string[]) => {
    const k = k2.current, v = ev.current;
    if (onRef.current || k.over) return;
    if (!killRef.current) {
      const now = performance.now();
      if (now - k.asked < 1000) return;
      k.asked = now;
      if (kick2dAllowed(quality3dTier(), thisLine())) build();
      return;
    }
    if (v && statusRef.current === "ready" && v.holdsRenderer() && v.settled()) { try { kick2dPrep(v, clubs, them); } catch (e) { kick2dFailed("its first picture failed", e); } }
  };
  const quietRef = useRef(quiet);
  quietRef.current = quiet;
  const kickOnly = (v: EngineView, f: EngineFrame) => {
    const k = k2.current;
    if (f.phase === "postmatch") { kick2dAway(); k.over = true; return; } // the match is over
    if (k.over || (k.drawn !== v && !kick2d.on)) return;
    if (!v.holdsRenderer()) { kick2dFailed("another 3D place took the renderer"); return; }
    if (k.drawn !== v) { if (f.phase !== "contact" && v.settled()) kick2dPrep(v, f.clubs); return; } // (the test page has no commentary)
    const show = f.phase === "contact" && mssKickBall.ball3d, t0 = performance.now(), first = show && !k.up;
    if (show !== k.up) { k.up = show; v.setVisible(show); }
    if (show || f.phase === "aim") v.frame(f); // (hidden, an aim is only noted: nothing is drawn)
    if (show) kick2d.log.push({ what: first ? "first" : "kick", at: f.phase, ms: performance.now() - t0 });
  };
  const kickOnlyRef = useRef(kickOnly);
  kickOnlyRef.current = kickOnly;
  const checkAt = useRef(0);
  /** A shot is in the air (SHOT_RATE). */
  const shotNow = useRef(false);
  // Lost (the phone took the 3D away, or it kept failing to draw) or failed to build: it builds
  // itself again on a fresh renderer, twice a minute at most, with the 2D match showing meanwhile;
  // only then the amber "3D ↻" (Harry, 27 Nov 2026: "we should never have a feature where we have
  // to press tap to reload … it shouldn't be a consistent thing").
  useEffect(() => {
    if (!on || (status !== "lost" && status !== "off")) { setHealing(false); return; }
    if (afterLoss(heal.current, Date.now()) !== "rebuild") { setHealing(false); return; }
    setHealing(true);
    const t = window.setTimeout(() => {
      void import("@/lib/star/three3d/perf").then((m) => { m.dropSharedRenderer(); autoLeft.current = AUTO_RETRIES; rebuildRef.current?.(); });
    }, HEAL_DELAY_MS);
    return () => clearTimeout(t);
  }, [on, status]);

  // M3: the whole-pitch map beside the match on a computer reads the same frames.
  const pcTap = useContext(PcMatchTap);
  const pc = useRef(pcTap);
  pc.current = pcTap;
  const onFrame = useCallback((f: EngineFrame) => {
    pc.current?.onFrame(f);
    const v = ev.current;
    // a shot in the air (quick, and going at the goal): only that plays at SHOT_RATE, never a pass
    const b = f.ball;
    shotNow.current = f.phase === "flight" && !!b && (shotNow.current || (b.live && Math.hypot(b.vx, b.vy) > 14 && Math.min(b.y, 105 - b.y) < 38 && Math.abs(b.vy) > Math.abs(b.vx)));
    if (!onRef.current && kick2d.on && !killRef.current && !k2.current.over) build(); // (test page)
    if (!v || statusRef.current === "lost") return;
    if (!onRef.current) {
      if (statusRef.current === "ready") { try { kickOnlyRef.current(v, f); } catch (e) { kick2dFailed("a frame failed", e); } }
      return;
    }
    // once a second: still holding the renderer? (a 3D place left loading behind can take it) — build again, never a blank pitch
    const now = performance.now();
    if (now - checkAt.current > 1000) {
      checkAt.current = now;
      if (statusRef.current === "ready" && !v.holdsRenderer()) {
        console.warn("Career match 3D: another 3D place took the renderer — building the 3D again");
        rebuildRef.current?.();
        return;
      }
    }
    try {
      v.frame(f);
      errRun.current = 0;
    } catch (e) {
      // a frame the 3D could not draw: skip it; several in a row → back to 2D
      if (++errRun.current === 1) console.error("Career match 3D: a frame failed to draw", e);
      if (errRun.current >= MAX_FRAME_ERRORS) {
        console.error("Career match 3D: kept failing — showing 2D");
        v.setVisible(false);
        statusRef.current = "lost";
        setStatus("lost");
      }
      return;
    }
    // Test bots find the ball through window.__starMatch.ball() (a dev-only
    // hook): with 3D drawn, the ball to press is the 3D one.
    const w = window as unknown as { __starMatch?: { ball?: () => unknown; __ball2d?: () => unknown }; __engineView3dBall?: unknown };
    const sm = w.__starMatch;
    if (sm?.ball && !sm.__ball2d) {
      const ball2d = sm.ball;
      sm.__ball2d = ball2d;
      sm.ball = () => w.__engineView3dBall ?? ball2d();
    }
  }, []);

  // never a sticky "off": a failed build shows "3D ↻" (tap to try again), as a lost one does
  const buttons = match3dButtons(on, healing ? "loading" : status);
  const chrome = (
    <>
      {buttons.retry && (
        <button
          data-match-3d-retry
          onClick={() => { autoLeft.current = AUTO_RETRIES; healReset(heal.current); void import("@/lib/star/three3d/perf").then((m) => { if (statusRef.current === "off") m.dropSharedRenderer(); rebuild(); }); }}
          aria-label="3D paused: tap to try 3D again"
          className="px-2 flex items-center border-l border-white/10 text-[10px] font-black tracking-wide text-amber-300 hover:text-amber-200 transition"
        >
          3D ↻
        </button>
      )}
      {buttons.toggle && (
        <button
          data-match-view-toggle
          onClick={() => setMatchView3d(on ? "off" : "on")}
          aria-label={on ? "Switch to the 2D view" : "Switch to the 3D view"}
          className="px-2 flex items-center border-l border-white/10 text-[10px] font-black tracking-wide text-white/85 hover:text-amber-300 transition"
        >
          {on ? "3D" : "2D"}
        </button>
      )}
      <button
        data-match-settings
        onClick={() => setSettingsOpen(true)}
        aria-label="Settings"
        className="px-2 flex items-center border-l border-white/10 text-white/80 hover:text-amber-300 transition"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
        </svg>
      </button>
    </>
  );

  // The loading screen (the matchday programme, components/star/loading) covers only the first
  // build at kick-off, with 3D on from the start: never a rebuild or a 2D/3D flip mid-match,
  // where the 2D match carries on underneath and is the screen. While it is up the
  // match is held, so its clock and its first tip start when it lifts.
  const kickOff3d = useRef(on);
  const firstDone = useRef(false);
  if (status === "ready" || status === "off" || status === "lost") firstDone.current = true;
  const curtainOn = kickOff3d.current && on && !firstDone.current && (status === "idle" || status === "loading");

  // Until the 3D picture is ready the 2D match shows, so the screen is never blank.
  // How the 3D match feels (style3d/mss/flags.ts): the kick screen from the ball and a shot's flight a little slower.
  // Looks only: the match steps the same ball through the same steps, on a slower clock. Whether you celebrate a goal
  // is the match's own choice (Settings); only the test page asks for it in a single chance.
  const mf = mssFlags();
  const strike3d = !on ? kick2dReady && status === "ready" && mf.kickScreen : status === "ready" && mf.kickScreen;
  const flightSlow = on && status === "ready" && mf.flightSlow;
  const celebrate = on && status === "ready" && mssTestPage() && mf.celebCam;
  const hitStop = on && status === "ready" && mf.thump;
  const pressSlow = on && status === "ready" && mf.pressSlow ? 0.28 : undefined;
  const obs = useMemo<EngineFrameObserver>(() => ({
    hide2D: on && status === "ready", attach, onFrame, onQuiet: (c, them) => quietRef.current(c, them), hold: settingsOpen || hold || curtainOn, chrome,
    warming: on && (status === "idle" || status === "loading"),
    strike3d, celebrate, pressSlow, hitStop,
    project: (x, y, z) => ev.current?.project(x, y, z) ?? null,
    get flightRate() { return flightSlow && shotNow.current ? SHOT_RATE : undefined; },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [on, status, attach, onFrame, settingsOpen, hold, rebuild, curtainOn, strike3d, flightSlow, celebrate, pressSlow, hitStop]);

  const stage = wideWindow && on && status === "ready";
  useEffect(() => { pcTap?.setCorner(stage); }, [pcTap, stage]);
  const rootEl = useRef<HTMLDivElement>(null);
  // the camera is set for the glass below the score line (STAGE_CSS --bar); in the corners the score leaves the top middle, where the goal is, free
  useEffect(() => {
    if (!stage) return;
    const read = () => {
      const over = rootEl.current?.querySelector("[data-match-overlays]"), score = rootEl.current?.querySelector("[data-match-plate]");
      const bar = over?.getBoundingClientRect().top ?? 0, corners = !!score && getComputedStyle(score).position === "absolute";
      ev.current?.setTopBar(corners ? Math.min(bar, 0.08 * window.innerHeight) : bar);
    };
    read();
    window.addEventListener("resize", read);
    return () => { window.removeEventListener("resize", read); ev.current?.setTopBar(0); };
  }, [stage]);
  return (
    <div ref={rootEl} className={stage ? undefined : "relative"} data-career-3d={on ? status : "2d"} data-match-stage={stage ? "" : undefined}>
      {stage && <style>{STAGE_CSS}</style>}
      <EngineFrameContext.Provider value={obs}>{children}</EngineFrameContext.Provider>
      <LoadingCurtain section="match" loading={curtainOn} />
      {settingsOpen && <MatchSettings onClose={() => {
        setSettingsOpen(false);
        // 3D quality changed while the match was held: build the 3D again at the new quality now
        // (the same as the "3D ↻" tap; the 2D match underneath never stops, so nothing is lost)
        if (killRef.current && builtTier.current && builtTier.current !== quality3dTier()) { if (on) rebuild(); else kick2dAway(); } // (the 2D match: built again in the next commentary, or the painted kick screen on Low)
      }} />}
    </div>
  );
}

const SettingsHome = lazyScreen(() => import("./settings/SettingsHome"));
/** This phone's Settings over the held match: sound, then the Look groups. */
function MatchSettings({ onClose }: { onClose: () => void }) {
  const sfxNow = useSfxOn();
  // the new Settings, once a look is picked (card C4, lib/star/settings/look.ts)
  const [look] = useState(settingsLook);
  if (look) return <SettingsHome look={look} place="match" career={null} account={{ kind: "asking" }} onBack={onClose} />;
  return (
    <div data-match-settings-sheet className="fixed inset-0 z-[80] flex flex-col bg-gray-950/95 backdrop-blur-sm">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div className="text-[17px] font-black text-white">Settings</div>
        <button onClick={onClose} className="kib-press rounded-lg bg-emerald-500 px-3.5 py-1.5 text-[14px] font-black text-gray-950">
          Back to the match
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-3 pb-10 pt-3">
        <div className="mx-auto max-w-md space-y-2">
          <div className="text-[12px] font-bold text-white/85">The match is paused.</div>
          <SetCard tone={GLOW} className="px-3 py-1">
            <SetToggle label="Sound effects" on={sfxNow} onClick={() => { const v = !sfxNow; setSfxOn(v); if (v) sfx("ui-confirm"); }} />
            <div className="py-2.5"><Quality3dRow when="Changes when you go back to the match." /></div>
          </SetCard>
          <SettingsGroups glow={GLOW} inMatch />
        </div>
      </div>
    </div>
  );
}

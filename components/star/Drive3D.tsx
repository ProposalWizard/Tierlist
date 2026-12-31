"use client";

/**
 * THE DRIVE (driving phase 1, 28 Nov 2026; docs/plans/DRIVING_PLAN.md). Test page only
 * (/star-drive3d-dev): garden gate → your car → your street, the roundabout, the country lane →
 * the compound (the arrival) — or, on the way back, a fork: Home / Casino / Shop.
 *
 * On a phone: the car drives itself. HOLD anywhere = faster. TAP the left or right half = change
 * lane (overtake). Settings "Steer": Lanes (that) | Stick (a thumb stick, bottom left) | Tilt
 * (tilt the phone). Skip is there from the first frame. The camera button cycles chase → bumper
 * → in the car. A call rings on the dash: answer Yes or No.
 *
 * FREE DRIVING (3 Dec 2026, `options.free`; docs/plans/FREE_DRIVE_AND_MAP.md): you steer, on every street. One
 * thumb: HOLD anywhere to drive, SLIDE left or right to steer, PULL DOWN to brake and then reverse. Keys: W A S D
 * or the arrows, C camera, M map. The mini-map is top right (components/star/DriveMap.tsx): tap it for the
 * full map and pick where to go. Stop in a place's ring on the road and "Get out" opens that place.
 */
import { casinoHere } from "@/lib/star/casinoDevice";
import { useEffect, useMemo, useRef, useState } from "react";
import type { DriveController, DriveSceneOptions, DriveUi } from "@/lib/star/drive3d/scene";
import type { CallMemory } from "@/lib/star/drive3d/calls";
import type { DriveEffect } from "@/lib/star/drive3d/events";
import type { ForkChoice } from "@/lib/star/drive3d/drive";
import LoadingCurtain from "@/components/star/loading/LoadingCurtain";
import { afterLoss, healReset, newHealState, HEAL_DELAY_MS } from "@/lib/star/three3d/autoHeal";
import { No3dCard } from "./Reload3d";
import { unlockDriveSound } from "@/lib/star/drive3d/sound";
import { moveThumb, thumbInput, type Thumb } from "@/lib/star/drive3d/thumb";
import { MiniMap, FullMap } from "./DriveMap";
import DriveFootHud from "./DriveFootHud";
import dynamic from "next/dynamic";
import type { JobEnd } from "@/lib/star/drive3d/job";
import type { DriveMapData } from "@/lib/star/drive3d/scene";
import type { MapPlaceId } from "@/lib/star/drive3d/mapPlaces";
import { makeFog, toldByStory, REVEAL_M, type FogRec } from "@/lib/star/towns/fog";
import type { FogFeed } from "./DriveMap";
import { placeKnown } from "./DriveMap";
import { MovingDay, type TownCard } from "./TownMove";
import type { AreaTypeId } from "@/lib/star/neighbourhood/areaTypes";

const DriveJobHud = dynamic(() => import("./DriveJobHud"), { ssr: false });

export interface Drive3DProps {
  options: DriveSceneOptions;
  /** Free driving with a side mission on it (lib/star/drive3d/job.ts: the boots), and how it ended. */
  job?: "boots";
  onJobEnd?: (end: JobEnd) => void;
  clean?: boolean;
  /** `handover`: the drive in ended on the compound road: open the compound with its arrival (World3D options.arrive). */
  /** `effects`: what the drive's event changes in the career (dilemmas.ts applyEffects, one each). */
  /** `arrive` (free driving): the place you got out at. */
  onDone?: (r: { skipped: boolean; fork: ForkChoice | null; memories: CallMemory[]; handover: boolean; effects: DriveEffect[]; arrive?: MapPlaceId }) => void;
  onMemory?: (m: CallMemory) => void;
  /** Free driving: the full map has shown the new places rising and the ended ones sinking (their keys). */
  onPlacesShown?: (r: { fresh: MapPlaceId[]; gone: MapPlaceId[] }) => void;
  /** Open the full map as soon as the drive is ready (the story test page's "on the map" preview). */
  openMap?: boolean;
  /** The full map opens with this place picked (the story test page's "on the map" preview). */
  mapSelect?: MapPlaceId;
  /**
   * TOWNS (3 Dec 2026; lib/star/towns): what you have seen of this town. Absent: no fog (everything shown). Null: a
   * town you have not been round yet. The map greys what you have not passed and reveals it as you go.
   */
  fog?: FogRec | null;
  /** What you have seen changed: keep it (called every few seconds while it changes, and when the drive closes). */
  onFog?: (rec: FogRec) => void;
  /** Your towns for the full map's "Towns" list (the one you live in first), the name of this one, and a pick. */
  towns?: NonNullable<Parameters<typeof FullMap>[0]["towns"]>;
  townName?: string;
  onTown?: (id: string) => void;
  /** Moving day plays over the start of this drive (components/star/TownMove.tsx). */
  moving?: { from: TownCard; to: TownCard; old: { area: AreaTypeId; seed: number; kit: { shirt: string; trim: string }; unlocked?: string[]; fog?: FogRec | null }; onDone: () => void };
  /** Visiting an old town: a "Back to …" button. */
  visiting?: { back: string; onBack: () => void };
  /** The way out when the 3D cannot open (a Back button under "Tap to reload 3D"). */
  onBack?: () => void;
  backLabel?: string;
}

const TAP_MS = 230;

export default function Drive3D({ job, onJobEnd, options: asked, clean, onDone, onMemory, onPlacesShown, openMap, mapSelect, fog: fogIn, onFog, towns, townName, onTown, moving, visiting, onBack, backLabel }: Drive3DProps) {
  const host = useRef<HTMLDivElement>(null);
  const ctrl = useRef<DriveController | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [ui, setUi] = useState<DriveUi | null>(null);
  const [done, setDone] = useState<string | null>(null);
  // On a side mission nobody else rings and nothing else happens on the road: your agent's call opened on top of the kit man's.
  const options = job ? { ...asked, call: "none", event: "none" } : asked;
  const optsRef = useRef(options);
  optsRef.current = options;
  const cbRef = useRef({ onDone, onMemory, onPlacesShown, openMap, onFog, moving });
  cbRef.current = { onDone, onMemory, onPlacesShown, openMap, onFog, moving };
  const key = `${options.car}|${options.leg}|${options.quality ?? ""}|${options.mode}|${options.call ?? ""}|${options.seed ?? ""}|${options.event ?? ""}|${options.free ? `free-${options.free.start}-${(options.free.places ?? []).map((p) => `${p.key ?? (typeof p.def === "string" ? p.def : p.def.id)}${p.gone ? "x" : ""}`).join(",")}` : ""}`;
  const free = !!options.free;
  const [mapData, setMapData] = useState<DriveMapData | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const poseOf = useRef(() => ctrl.current?.pose() ?? null).current;
  // the mini-map redraws on the drive's own frames (lib/star/drive3d/scene.ts onFrame): no second loop
  const frameSubs = useRef(new Set<() => void>()).current;
  const onDriveFrame = useRef((f: () => void) => { frameSubs.add(f); return () => { frameSubs.delete(f); }; }).current;
  // the full map's 3D model is drawn by the drive, in place of the drive's picture (one 3D context, one loop)
  const mapOverlay = useRef((d: ((renderer: any, dt: number) => void) | null) => { ctrl.current?.overlay(d); }).current;

  // the phone took the 3D away: rebuilt quietly (at Low) up to autoHeal's limit, then the message (3D places audit)
  const heal = useRef(newHealState());
  const [build, setBuild] = useState(0);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let gone = false, wait = 0;
    setState("loading"); setUi(null); setDone(null); setMapData(null); setMapOpen(false);
    const lost = () => {
      if (gone) return;
      ctrl.current?.dispose(); ctrl.current = null;
      if (afterLoss(heal.current, Date.now()) === "give-up") { setState("failed"); return; }
      setState("loading");
      wait = window.setTimeout(async () => {
        const m = await import("@/lib/star/three3d/perf");
        if (gone) return;
        m.dropSharedRenderer();
        el.replaceChildren();
        setBuild((n) => n + 1);
      }, HEAL_DELAY_MS);
    };
    const go = window.setTimeout(() => import("@/lib/star/drive3d/scene")
      .then(({ startDrive }) => startDrive(el, {
        onUi: (u) => { if (!gone) setUi(u); },
        onDone: (r) => { if (gone) return; if (!r.handover && !r.arrive) setDone(r.fork ? `→ ${r.fork[0].toUpperCase()}${r.fork.slice(1)}` : r.skipped ? "Skipped: at training" : "At training"); cbRef.current.onDone?.(r); },
        onMemory: (m) => cbRef.current.onMemory?.(m),
        onContextLost: lost,
        onFrame: () => { frameSubs.forEach((f) => f()); },
      }, { ...optsRef.current, quality: build > 0 ? "low" : optsRef.current.quality, isDead: () => gone }))
      .then((c) => {
        if (gone) { c.dispose(); return; }
        ctrl.current = c; setState("ready");
        const md = c.map(); setMapData(md);
        // a place is new on the map, or a mission is over: the full map opens by itself to show it (once)
        if (md && !cbRef.current.moving && (cbRef.current.openMap || md.places.some((p) => p.fresh || p.gone))) window.setTimeout(() => { if (!gone) { c.drive(0, 0); setMapOpen(true); } }, 700);
        // the drive in hands over to the compound: fetch its code while you drive, so its loading screen is short
        if (optsRef.current.leg === "in" && !optsRef.current.free) window.setTimeout(() => { void import("@/lib/star/world3d/testScene"); void import("@/lib/star/world3d/compoundPlace"); }, 4000);
      })
      .catch((e) => { if (gone) return; console.error("drive3d", e); lost(); }), 0);
    return () => { gone = true; window.clearTimeout(go); window.clearTimeout(wait); ctrl.current?.dispose(); ctrl.current = null; };
  }, [key, build]);

  // ── TOWNS: the fog of this town (lib/star/towns/fog.ts). Made when the map is; what is round you is seen at once,
  //    then everything within REVEAL_M as you drive, walk or ride; the mini-map plays the reveal. Kept every few
  //    seconds while it changes, and when the drive closes. ──
  const fogOn = fogIn !== undefined;
  const fogStart = useRef(fogIn); fogStart.current = fogStart.current ?? fogIn;
  const [feed, setFeed] = useState<FogFeed | null>(null);
  useEffect(() => {
    setFeed(null);
    if (!fogOn || !mapData) return;
    const fog = makeFog(fogStart.current);
    // what a story told you about is known; where you are now is seen
    for (const p of mapData.places) if (toldByStory(p)) fog.find(p.id);
    const p0 = poseOf();
    if (p0) fog.reveal(p0.x, p0.z);
    const f: FogFeed = { fog, reveals: [], finds: [] };
    setFeed(f);
    let lx = p0?.x ?? 1e9, lz = p0?.z ?? 1e9, saved = performance.now();
    const keep = () => { if (fog.dirty()) cbRef.current.onFog?.(fog.rec()); };
    const off = onDriveFrame(() => {
      const p = poseOf(); if (!p) return;
      const now = performance.now();
      if (Math.hypot(p.x - lx, p.z - lz) > 4) {
        lx = p.x; lz = p.z;
        for (const i of fog.reveal(p.x, p.z)) f.reveals.push({ i, t0: now });
        for (const pl of mapData.places) if (!pl.gone && !placeKnown(fog, pl) && Math.hypot(pl.x - p.x, pl.z - p.z) <= REVEAL_M && fog.find(pl.id)) f.finds.push({ id: pl.id, t0: now });
        if (f.finds.length > 8) f.finds.splice(0, f.finds.length - 8);
      }
      if (now - saved > 4000) { saved = now; keep(); }
    });
    (window as any).__fog = fog;
    return () => { off(); keep(); if ((window as any).__fog === fog) delete (window as any).__fog; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapData, fogOn]);
  /** The full map's data: with the fog, and the places you have not found marked as "?". */
  const mapView = useMemo<DriveMapData | null>(() => {
    if (!mapData || !feed) return mapData;
    return { ...mapData, fog: feed.fog, places: mapData.places.map((p) => (placeKnown(feed.fog, p) ? p : { ...p, unknown: true })) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapData, feed, mapOpen]);

  // ── MOVING DAY: the old town's board (made while the drive loads), then the sequence over the drive ──
  const [moveOn, setMoveOn] = useState(!!moving);
  const [oldBoard, setOldBoard] = useState<DriveMapData | null | "wait">(moving ? "wait" : null);
  useEffect(() => {
    if (!moving) return;
    let gone = false;
    import("@/lib/star/towns/townMap").then((m) => m.townMapData({ area: moving.old.area, seed: moving.old.seed }, { kit: moving.old.kit, unlocked: moving.old.unlocked, tier: options.quality }))
      .then((d) => {
        if (gone) return;
        // the old town as you knew it: its own fog, its unfound places as "?"
        const f = moving.old.fog !== undefined && fogOn ? makeFog(moving.old.fog) : null;
        setOldBoard(f ? { ...d, fog: f, places: d.places.map((p) => (placeKnown(f, p) ? p : { ...p, unknown: true })) } : d);
      }).catch((e) => { console.warn("moving day: old town", e); if (!gone) setOldBoard(null); });
    return () => { gone = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const endMove = () => { setMoveOn(false); cbRef.current.moving?.onDone(); };

  // a computer: space = hold, ←/→ = lanes (or steer), C = camera, S = skip
  const keys = useRef({ up: false, down: false, left: false, right: false });
  // out of the car (lib/star/drive3d/footScene.ts): walking takes the stick, the bike takes the car's thumb
  const [jobCard, setJobCard] = useState(!!job);
  const footUi = ui?.free?.foot ?? null;
  const footRef = useRef(footUi);
  footRef.current = footUi;
  useEffect(() => {
    if (!free) return;
    const K: Record<string, "up" | "down" | "left" | "right"> = { KeyW: "up", ArrowUp: "up", KeyS: "down", ArrowDown: "down", KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right" };
    const send = () => {
      const k = keys.current;
      if (footRef.current?.mode === "foot") { ctrl.current?.drive(0, 0); ctrl.current?.foot?.stick(((k.right ? 1 : 0) - (k.left ? 1 : 0)) * (k.up || k.down ? 1 : 0.9), (k.down ? 1 : 0) - (k.up ? 1 : 0)); return; }
      ctrl.current?.drive((k.up ? 1 : 0) - (k.down ? 1 : 0), (k.left ? 1 : 0) - (k.right ? 1 : 0));
    };
    const kd = (e: KeyboardEvent) => {
      unlockDriveSound();
      const d = K[e.code];
      if (d) { e.preventDefault(); keys.current[d] = true; send(); setDrove(true); }
      if (e.code === "KeyC" && !e.repeat) { if (footRef.current && footRef.current.mode !== "car") ctrl.current?.foot?.cycleCam(); else ctrl.current?.cam(); }
      if (e.code === "KeyM" && !e.repeat) setMapOpen((o) => !o);
      // E: out of the car / back in. B: the bike. Space: the moment's tap.
      if (e.code === "KeyE" && !e.repeat) { const f = ctrl.current?.foot; if (f) { if (f.mode() === "car") f.getOut(); else if (f.mode() === "foot") f.getIn(); } }
      if (e.code === "KeyB" && !e.repeat) ctrl.current?.foot?.bike();
      if (e.code === "Space") { e.preventDefault(); ctrl.current?.foot?.act(); }
      if (e.code === "Enter") ctrl.current?.getOut();
    };
    const ku = (e: KeyboardEvent) => { const d = K[e.code]; if (d) { keys.current[d] = false; send(); } };
    window.addEventListener("keydown", kd); window.addEventListener("keyup", ku);
    return () => { window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku); };
  }, [free]);
  useEffect(() => {
    if (free) return;
    const kd = (e: KeyboardEvent) => {
      unlockDriveSound();
      const c = ctrl.current; if (!c) return;
      if (e.code === "Space") { e.preventDefault(); c.hold(true); }
      if (e.code === "ArrowLeft") { if (options.mode === "lanes") c.tap(-1); else c.side(1); }
      if (e.code === "ArrowRight") { if (options.mode === "lanes") c.tap(1); else c.side(-1); }
      if (e.code === "KeyC") c.cam();
    };
    const ku = (e: KeyboardEvent) => { const c = ctrl.current; if (!c) return; if (e.code === "Space") c.hold(false); if (e.code === "ArrowLeft" || e.code === "ArrowRight") c.side(0); };
    window.addEventListener("keydown", kd); window.addEventListener("keyup", ku);
    return () => { window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku); };
  }, [options.mode, free]);

  // tilt: the phone's left-right tilt slides you across (20° = full)
  useEffect(() => {
    if (options.mode !== "tilt" || free) return;
    const f = (e: DeviceOrientationEvent) => { const g = e.gamma ?? 0; ctrl.current?.side(Math.max(-1, Math.min(1, -g / 20))); };
    window.addEventListener("deviceorientation", f);
    return () => window.removeEventListener("deviceorientation", f);
  }, [options.mode]);

  // the thumb: down = hold (faster); a quick tap on a half = a lane change
  const down = useRef<{ t: number; x: number; y: number } | null>(null);
  // free driving's thumb: where it went down, and where it is now (the ring and the knob drawn under it)
  const [thumb, setThumb] = useState<Thumb | null>(null);
  // once you have driven, the how-to is gone
  const [drove, setDrove] = useState(false);
  // the three short lines go at your first touch, or once the car has moved for three seconds
  const movedAt = useRef<number | null>(null), mph = ui?.mph ?? 0, uiT = ui?.t ?? 0;
  useEffect(() => { if (drove || mph < 3) { return; } if (movedAt.current === null) movedAt.current = uiT; else if (uiT - movedAt.current > 3) setDrove(true); }, [drove, mph, uiT]);
  const [mouse, setMouse] = useState(false);
  useEffect(() => { try { setMouse(window.matchMedia("(hover: hover) and (pointer: fine)").matches); } catch { /* old browser */ } }, []);
  const freeMove = (t: Thumb) => { const i = thumbInput(t); ctrl.current?.drive(i.go, i.turn); };
  // on foot: a drag is the walking stick (the way you push is the way he walks, as the camera sees it; past
  // 70% of the ring is a jog); a quick tap is "walk there"
  const walking = footUi?.mode === "foot";
  const footMove = (x0: number, y0: number, x: number, y: number) => {
    const dx = x - x0, dy = y - y0, d = Math.hypot(dx, dy);
    if (d < 10) { ctrl.current?.foot?.stick(0, 0); return; }
    const k = Math.min(1, (d - 6) / 46) / d;
    ctrl.current?.foot?.stick(dx * k, dy * k);
  };
  const onDown = (e: React.PointerEvent) => {
    if (!ctrl.current) return;
    if (free) {
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
      const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const t = { x0: e.clientX - r.left, y0: e.clientY - r.top, x: e.clientX - r.left, y: e.clientY - r.top };
      const m = footUi?.moment;
      if (m && m.stage === "play" && (m.play === "keepups" || m.play === "shot")) { ctrl.current.foot?.act(); return; }
      if (walking) { down.current = { t: performance.now(), x: e.clientX, y: e.clientY }; if (!footUi?.frozen) setThumb(t); return; }
      setThumb(t); freeMove(t); setDrove(true);
      return;
    }
    down.current = { t: performance.now(), x: e.clientX, y: e.clientY };
    ctrl.current.hold(true);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!free || !thumb) return;
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const t = walking ? { ...thumb, x, y } : moveThumb(thumb, x, y);
    setThumb(t);
    if (walking) footMove(t.x0, t.y0, t.x, t.y); else freeMove(t);
  };
  const onUp = (e: React.PointerEvent) => {
    if (free) {
      setThumb(null); ctrl.current?.drive(0, 0); ctrl.current?.foot?.stick(0, 0);
      const d = down.current; down.current = null;
      if (walking && d && performance.now() - d.t < TAP_MS && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 12) {
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
        ctrl.current?.foot?.tap(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1));
      }
      return;
    }
    const c = ctrl.current, d = down.current; down.current = null;
    if (!c || !d) return;
    c.hold(false);
    if (options.mode === "lanes" && performance.now() - d.t < TAP_MS && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 18) {
      const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
      c.tap(e.clientX < r.left + r.width / 2 ? -1 : 1);
    }
  };

  // the thumb stick (Steer: Stick)
  const stick = useRef<{ x0: number } | null>(null);
  const [knob, setKnob] = useState(0);
  const stickDown = (e: React.PointerEvent) => { e.stopPropagation(); (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); stick.current = { x0: e.clientX }; };
  const stickMove = (e: React.PointerEvent) => { if (!stick.current) return; const v = Math.max(-1, Math.min(1, (e.clientX - stick.current.x0) / 44)); setKnob(v); ctrl.current?.side(-v); };
  const stickUp = () => { stick.current = null; setKnob(0); ctrl.current?.side(0); };

  const driving = ui && (ui.phase === "drive" || ui.phase === "intro");
  const call = ui?.call;
  return (
    // any tap on the drive (the pad, a card, Skip) lets the sound start (browsers and iPhones need one first)
    <div onPointerDownCapture={unlockDriveSound} style={{ position: "absolute", inset: 0, background: "#0b0d12", overflow: "hidden", fontFamily: "system-ui, sans-serif", userSelect: "none", WebkitUserSelect: "none" }} data-drive3d={state}>
      <div ref={host} style={{ position: "absolute", inset: 0 }} />
      {/* the thumb area: the whole screen under the buttons */}
      {state === "ready" && <div data-drive-pad onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} style={{ position: "absolute", inset: 0, touchAction: "none" }} />}
      {free && thumb && (
        <div style={{ position: "absolute", left: thumb.x0 - 58, top: thumb.y0 - 58, width: 116, height: 116, borderRadius: 58, border: "2px solid rgba(255,255,255,.4)", background: "rgba(8,10,16,.12)", pointerEvents: "none" }}>
          {walking
            ? (() => { const dx = thumb.x - thumb.x0, dy = thumb.y - thumb.y0, d = Math.hypot(dx, dy) || 1, k = Math.min(52, d) / d; return <div style={{ position: "absolute", left: 58 - 22 + dx * k, top: 58 - 22 + dy * k, width: 44, height: 44, borderRadius: 22, background: d > 39 ? "#fb923c" : "#facc15", opacity: 0.9 }} />; })()
            : <div style={{ position: "absolute", left: 58 - 22 + Math.max(-52, Math.min(52, thumb.x - thumb.x0)), top: 58 - 22 + Math.max(-20, Math.min(60, thumb.y - thumb.y0)), width: 44, height: 44, borderRadius: 22, background: thumb.brake ? "#f87171" : "#facc15", opacity: 0.75 }} />}
        </div>
      )}
      <LoadingCurtain section="drive" loading={state === "loading"} box />
      {state === "failed" && <No3dCard onBack={onBack} backLabel={backLabel} onReload={() => { healReset(heal.current); host.current?.replaceChildren(); setBuild((n) => n + 1); }} />}

      {/* black for the door moment, the fork and a skip */}
      {ui && ui.fade > 0 && <div style={{ position: "absolute", inset: 0, background: "#000", opacity: ui.fade, pointerEvents: "none" }} />}
      {ui?.caption && (
        <div data-drive-caption style={{ position: "absolute", left: 20, right: 20, bottom: "38%", textAlign: "center", color: "#fff", fontSize: 21, fontWeight: 900, lineHeight: 1.3, textShadow: "0 2px 10px rgba(0,0,0,.6)", pointerEvents: "none" }}>
          {ui.caption}
          <div style={{ fontSize: 12, fontWeight: 800, color: "#facc15", marginTop: 10, letterSpacing: 1.5, textTransform: "uppercase" }}>Training ground</div>
        </div>
      )}

      {state === "ready" && ui && !clean && free && ui.free && !(moving && moveOn) && (
        <>
          {/* top right: the mini-map (tap = the full map), the camera and Skip under it */}
          <div style={{ position: "absolute", top: 10, right: 10, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6, visibility: mapOpen ? "hidden" : "visible" }}>
            {mapData && <MiniMap size={104} data={mapData} pose={poseOf} onFrame={onDriveFrame} fog={feed} onOpen={() => { ctrl.current?.drive(0, 0); setThumb(null); setMapOpen(true); }} />}
            {footUi && footUi.mode !== "car"
              ? <button data-drive-cam onPointerDown={(e) => e.stopPropagation()} onClick={() => ctrl.current?.foot?.cycleCam()} style={small}>🎥 {footUi.cam === "shoulder" ? "Over the shoulder" : footUi.cam === "first" ? "Your eyes" : "Wide"}</button>
              : <button data-drive-cam onPointerDown={(e) => e.stopPropagation()} onClick={() => ctrl.current?.cam()} aria-label="Change the camera" style={small}>🎥 {ui.free.cam === "chase" ? "Behind" : ui.free.cam === "cabin" ? "In the car" : "Wide"}</button>}
            {ui.phase !== "done" && !job && <button data-drive-skip onPointerDown={(e) => e.stopPropagation()} onClick={() => ctrl.current?.skip()} style={small}>Skip ›</button>}
          </div>
          {/* top left: your speed, where you are going and how far it is by road */}
          <div style={{ position: "absolute", top: 12, left: 12, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 6, pointerEvents: "none", maxWidth: "52%", visibility: mapOpen ? "hidden" : "visible" }}>
            <span data-drive-mph style={pill("rgba(8,10,16,.72)", "#f8fafc")}>{footUi?.mode === "foot" ? "🚶 On foot" : footUi?.mode === "bike" ? "🚲 On the bike" : `${ui.mph} mph`}</span>
            {ui.free.dest && <span data-drive-dest style={pill("#fde047", "#111")}>{ui.free.noWay ? `No road to ${ui.free.destName}` : ui.free.distM ? `${ui.free.destName} · ${ui.free.distM} m` : `${ui.free.destName} · you are here`}</span>}
            {ui.free.dest && ui.free.destLeft && <span data-drive-deadline style={pill("#7c2d12", "#fed7aa")}>⏱ {ui.free.destLeft}</span>}
            {visiting && <button data-drive-town-back onPointerDown={(e) => e.stopPropagation()} onClick={visiting.onBack} style={{ ...pill("rgba(8,10,16,.82)", "#fde047"), pointerEvents: "auto", border: "1px solid rgba(253,224,71,.6)", cursor: "pointer" }}>‹ Back to {visiting.back}</button>}
          </div>
          {/* the first time only, until you touch it: three short lines in the middle of the road, never along the bottom */}
          {!drove && !jobCard && (ui.t < 12 || !!job) && !ui.free.at && !call && !mapOpen && (!footUi || footUi.mode === "car") && (
            <div data-drive-howto style={{ position: "absolute", left: 0, right: 0, bottom: "17%", display: "flex", justifyContent: "center", pointerEvents: "none" }}>
              <div style={{ padding: "9px 15px", borderRadius: 14, background: "rgba(8,10,16,.6)", color: "#fff", fontSize: 14, fontWeight: 800, lineHeight: 1.5, textAlign: "center" }}>
                {mouse ? <>W to go<br />A and D to steer<br />S to stop</> : <>Hold to go<br />Slide to steer<br />Pull down to stop</>}
              </div>
            </div>
          )}
          {/* stopped in a place's ring: get out there (or the honest "not built yet") */}
          {ui.free.at && !job && !mapOpen && !(footUi?.moment && footUi.moment.stage !== "waiting" && footUi.moment.stage !== "called") && !(call && (call.state === "ringing" || call.state === "answered")) && ui.fade < 0.05 && (
            <div data-drive-bay={ui.free.at} data-bubble-clear onPointerDown={(e) => e.stopPropagation()} style={{ position: "absolute", left: 12, right: 12, bottom: 18, maxWidth: 420, margin: "0 auto", padding: "12px 14px", borderRadius: 16, background: "rgba(8,10,16,.92)", color: "#f8fafc", borderTop: "3px solid #facc15", boxShadow: "0 10px 30px rgba(0,0,0,.45)" }}>
              <div style={{ fontSize: 16, fontWeight: 900 }}>{ui.free.atName}</div>
              {ui.free.atBy && <div data-drive-bay-deadline style={{ fontSize: 12, fontWeight: 900, color: "#fdba74", marginTop: 3 }}>⏱ {ui.free.atBy}</div>}
              <div style={{ fontSize: 13, lineHeight: 1.35, marginTop: 4, color: "#cbd5e1" }}>{ui.free.atLine}</div>
              {ui.free.atBuilt
                ? <button data-drive-getout onClick={() => ctrl.current?.getOut()} style={{ ...btn(true), width: "100%", marginTop: 10 }}>{footUi && footUi.mode !== "car" ? "Go in" : "Get out here"}</button>
                : <div data-drive-notbuilt style={{ fontSize: 12, fontWeight: 900, color: "#facc15", marginTop: 8, letterSpacing: 1, textTransform: "uppercase" }}>Not built yet</div>}
            </div>
          )}
          {footUi && !jobCard && !mapOpen && ui.fade < 0.05 && !(call && (call.state === "ringing" || call.state === "answered")) && <DriveFootHud foot={footUi} c={ctrl.current?.foot ?? null} bayOpen={!!ui.free.at && !job} thumbDown={!!thumb} />}
          {job && !mapOpen && ctrl.current && <DriveJobHud c={ctrl.current} ui={ui} onEnd={onJobEnd} onCard={setJobCard} />}
          {mapOpen && mapView && <FullMap data={mapView} pose={poseOf} onGo={(id) => ctrl.current?.dest(id)} onClose={() => setMapOpen(false)} onFrame={onDriveFrame} overlay={mapOverlay} onShown={(r) => cbRef.current.onPlacesShown?.(r)} select={mapSelect}
            towns={towns} townName={townName} onTown={onTown ? (id) => { setMapOpen(false); onTown(id); } : undefined} />}
        </>
      )}
      {/* moving day: over the drive's first frames, drawn by the drive's own renderer */}
      {state === "ready" && moving && moveOn && mapData && (!fogOn || feed) && oldBoard !== "wait" && (
        <MovingDay from={moving.from} to={moving.to} oldData={oldBoard} newData={mapView ?? mapData} pose={poseOf} overlay={mapOverlay} onFrame={onDriveFrame} onDone={endMove} />
      )}
      {state === "ready" && moving && moveOn && oldBoard === "wait" && <div style={{ position: "absolute", inset: 0, zIndex: 9, background: "#0b1110" }} />}
      {state === "ready" && ui && !clean && (
        <>
          {/* top: Skip (from the first frame) and the camera */}
          <div style={{ position: "absolute", top: 12, right: 12, display: free ? "none" : "flex", gap: 8 }}>
            {driving && !free && <button data-drive-cam onClick={() => ctrl.current?.cam()} style={pill("rgba(8,10,16,.72)", "#f8fafc")}>🎥 {ui.cam === "chase" ? "Behind" : ui.cam === "bumper" ? "Bumper" : "In the car"}</button>}
            {ui.phase !== "done" && !ui.fork && !free && <button data-drive-skip onClick={() => ctrl.current?.skip()} style={pill("rgba(8,10,16,.72)", "#f8fafc")}>Skip ›</button>}
          </div>
          {driving && !free && (
            <div style={{ position: "absolute", top: 12, left: 12, display: "flex", gap: 6, pointerEvents: "none" }}>
              <span data-drive-mph style={pill("rgba(8,10,16,.72)", "#f8fafc")}>{ui.mph} mph</span>
              {ui.blocked && <span style={pill("#dc2626", "#fff")}>📯 Not now</span>}
            </div>
          )}
          {driving && !free && options.mode === "lanes" && ui.t < 6 && !call && (
            <div style={{ position: "absolute", left: 0, right: 0, bottom: 26, textAlign: "center", color: "rgba(255,255,255,.88)", fontSize: 12.5, fontWeight: 800, textShadow: "0 1px 6px rgba(0,0,0,.7)", pointerEvents: "none" }}>
              Hold to go faster · tap a side to change lane
            </div>
          )}
          {driving && !free && options.mode === "stick" && (
            <div onPointerDown={stickDown} onPointerMove={stickMove} onPointerUp={stickUp} onPointerCancel={stickUp}
              style={{ position: "absolute", left: 22, bottom: 30, width: 120, height: 56, borderRadius: 28, background: "rgba(8,10,16,.5)", border: "2px solid rgba(255,255,255,.35)", touchAction: "none" }}>
              <div style={{ position: "absolute", top: 6, left: 38 + knob * 34, width: 40, height: 40, borderRadius: 20, background: "#facc15" }} />
            </div>
          )}

          {/* the call on the dash */}
          {call && (call.state === "ringing" || call.state === "answered") && !mapOpen && (
            <div data-drive-call data-bubble-clear style={{ position: "absolute", left: 12, right: 12, bottom: 18, maxWidth: 420, margin: "0 auto", padding: "12px 14px", borderRadius: 16, background: "rgba(8,10,16,.92)", color: "#f8fafc", borderTop: "3px solid #22c55e", boxShadow: "0 10px 30px rgba(0,0,0,.45)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 38, height: 38, borderRadius: 19, background: "#16a34a", display: "grid", placeItems: "center", fontWeight: 900, fontSize: 18 }}>{call.caller[0]}</div>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 900 }}>{call.caller}</div>
                  <div style={{ fontSize: 11.5, fontWeight: 800, color: "#86efac" }}>{call.state === "ringing" ? "On the dash · calling" : "On the phone"}</div>
                </div>
              </div>
              {call.state === "ringing" && (
                <>
                  {call.lines.map((l, i) => <div key={i} style={{ fontSize: 14, lineHeight: 1.35, marginTop: i ? 3 : 9 }}>{l}</div>)}
                  <div style={{ display: "flex", gap: 8, marginTop: 11 }}>
                    <button data-drive-answer="no" onPointerDown={(e) => e.stopPropagation()} onClick={() => ctrl.current?.answer("no")} style={btn(false)}>{call.no}</button>
                    <button data-drive-answer="yes" onPointerDown={(e) => e.stopPropagation()} onClick={() => ctrl.current?.answer("yes")} style={btn(true)}>{call.yes}</button>
                  </div>
                </>
              )}
              {call.state === "answered" && (
                <>
                  <div style={{ fontSize: 14, marginTop: 9 }}>“{call.reply}”</div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: "#facc15", marginTop: 6 }}>{call.effect}</div>
                </>
              )}
            </div>
          )}

          {/* the event's card (lib/star/drive3d/events.ts): a choice, the camera's Slow down, or a notice */}
          {ui.event && !(call && (call.state === "ringing" || call.state === "answered")) && (
            <div data-drive-event={ui.event.id} data-bubble-clear style={{ position: "absolute", left: 12, right: 12, bottom: 18, maxWidth: 420, margin: "0 auto", padding: "12px 14px", borderRadius: 16, background: "rgba(8,10,16,.92)", color: "#f8fafc", borderTop: "3px solid #f59e0b", boxShadow: "0 10px 30px rgba(0,0,0,.45)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 38, height: 38, borderRadius: 19, background: "#b45309", display: "grid", placeItems: "center", fontSize: 20 }}>{ui.event.icon}</div>
                <div style={{ fontSize: 16, fontWeight: 900 }}>{ui.event.title}</div>
              </div>
              {ui.event.state === "open" && (
                <>
                  {ui.event.lines.map((l, i) => <div key={i} style={{ fontSize: 14, lineHeight: 1.35, marginTop: i ? 3 : 9 }}>{l}</div>)}
                  {ui.event.helping ? (
                    <div style={{ fontSize: 14, fontWeight: 900, color: "#facc15", marginTop: 10 }}>Pulling over to help…</div>
                  ) : ui.event.racing ? (
                    <div style={{ fontSize: 14, fontWeight: 900, color: "#facc15", marginTop: 10 }}>Foot down! Racing to the car park…</div>
                  ) : ui.event.kind === "brake" ? (
                    <div style={{ display: "flex", gap: 8, marginTop: 11 }}>
                      <button data-drive-event-answer="yes" disabled={ui.event.slowing} onPointerDown={(e) => e.stopPropagation()} onClick={() => ctrl.current?.event("yes")} style={{ ...btn(!ui.event.slowing), opacity: ui.event.slowing ? 0.7 : 1 }}>{ui.event.slowing ? "Slowing to 37…" : ui.event.yes}</button>
                    </div>
                  ) : ui.event.kind === "choice" ? (
                    <div style={{ display: "flex", gap: 8, marginTop: 11 }}>
                      <button data-drive-event-answer="no" onPointerDown={(e) => e.stopPropagation()} onClick={() => ctrl.current?.event("no")} style={btn(false)}>{ui.event.no}</button>
                      <button data-drive-event-answer="yes" onPointerDown={(e) => e.stopPropagation()} onClick={() => ctrl.current?.event("yes")} style={btn(true)}>{ui.event.yes}</button>
                    </div>
                  ) : null}
                </>
              )}
              {ui.event.state === "done" && (
                <>
                  {ui.event.kind === "notice" && ui.event.lines.map((l, i) => <div key={i} style={{ fontSize: 14, lineHeight: 1.35, marginTop: i ? 3 : 9 }}>{l}</div>)}
                  <div style={{ fontSize: 14, marginTop: 9 }}>{ui.event.line}</div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: "#facc15", marginTop: 6 }}>{ui.event.effect}</div>
                </>
              )}
            </div>
          )}
          {ui.event?.flash && <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: 0.75, pointerEvents: "none" }} />}

          {/* the fork (the way back) */}
          {ui.fork && !ui.forkChoice && (
            <div data-drive-fork data-bubble-clear style={{ position: "absolute", left: 12, right: 12, bottom: 22, maxWidth: 420, margin: "0 auto", display: "flex", gap: 8 }}>
              {(["home", "casino", "shop"] as ForkChoice[]).map((f) => (
                <button key={f} data-fork={f} onPointerDown={(e) => e.stopPropagation()} onClick={() => ctrl.current?.fork(f)} style={{ ...btn(f === "home"), flex: 1, height: 52, fontSize: 16 }}>
                  {f === "home" ? "← Home" : f === "casino" ? <>↑ Casino{!casinoHere() && <small style={{ display: "block", fontSize: 11 }}>computer only</small>}</> : "Shop →"}
                </button>
              ))}
            </div>
          )}
        </>
      )}
      {done && !clean && <div data-drive-done style={{ position: "absolute", left: 0, right: 0, top: "45%", textAlign: "center", color: "#fff", fontWeight: 900, fontSize: 22 }}>{done}</div>}
    </div>
  );
}

const pill = (bg: string, fg: string): React.CSSProperties => ({ padding: "7px 11px", borderRadius: 999, background: bg, color: fg, fontSize: 12.5, fontWeight: 900, border: "none", cursor: "pointer" });
const small: React.CSSProperties = { ...pill("rgba(8,10,16,.5)", "#f8fafc"), padding: "7px 10px", minHeight: 30, fontSize: 11 };
const btn = (primary: boolean): React.CSSProperties => ({ flex: primary ? 2 : 1, height: 42, borderRadius: 11, border: primary ? "none" : "1px solid rgba(255,255,255,.28)", background: primary ? "#facc15" : "transparent", color: primary ? "#111" : "#f8fafc", fontWeight: 900, fontSize: 14, cursor: "pointer" });

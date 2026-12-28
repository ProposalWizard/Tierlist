/**
 * THE 3D MATCH CAMERA'S ZOOM (Harry, 12 Oct 2026): pinch on a phone, a Settings slider and
 * the mouse wheel on a PC. Sizes never change: zoom only moves the camera.
 *
 * THE DISTANCE (Harry, 28 Dec 2026: "2 and 1 is a good mix", then twice "way too zoomed"): it starts at ZOOM_HOME, only
 * just out from the game's own camera (then "think score hero and mini soccer stars"; half, then an eighth, were "too far out and too high"), while you look and aim, and it stays that far off through the strike, the flight and the result (ZOOM_PLAY of
 * it; it came in a little until Harry's "look at mini star soccer", 28 Dec 2026). Only your side's goal comes closer. A pinch, the wheel or the slider moves the whole of that, in or out.
 *
 * `zoom` runs from -1 (closest) through 0 (the game camera, gameCam.ts) to 1 (the whole
 * scenario the 2D draws for that chance, seen from the camera's own side). It KEEPS between chances (and is remembered
 * on this device), so the Settings slider and a pinch are one setting.
 *
 * `heightDeg` (Settings → "Camera height", every player since 28 Dec 2026): degrees added to the
 * camera's angle down, the distance kept, so the camera sits higher or lower. 0 is the game's own.
 * Kept free of three.js so Settings can import it.
 */
import { useSyncExternalStore } from "react";

export const ZOOM_MIN = -1, ZOOM_MAX = 1;
/** Where it starts for everyone; what is left of it once the ball is played, and on the net after your side's goal; and how long it takes to ease from one to the other (s). */
export const ZOOM_HOME = 0.03, ZOOM_PLAY = 1, ZOOM_GOAL = 0.45, ZOOM_EASE_S = 0.45;
export const HEIGHT_TEST_MIN = -14, HEIGHT_TEST_MAX = 20;
const KZ = "star-3d-cam-zoom", KH = "star-3d-cam-height-test";
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, Number.isFinite(v) ? v : 0));
const read = (k: string, none = 0): number => { try { const v = typeof localStorage === "undefined" ? null : localStorage.getItem(k); return v === null || !Number.isFinite(Number(v)) ? none : Number(v); } catch { return none; } };
/**
 * The camera was built again on 25 Dec 2026 (gameCam.ts): a zoom, a lock or a test height saved for the old
 * far-off one means nothing to it (a pinch in on the map would put this one in your player's back). Dropped once.
 * Version 3 (28 Dec 2026): it starts further back. A zoom somebody chose is kept; a saved 0 was only the old start.
 */
const CAM_VERSION = "5", KV = "star-3d-cam-v", KLOCK = "star-cam3d-lock";
let fresh = false;
export function freshCamera(): void {
  if (fresh) return;
  fresh = true;
  try {
    if (typeof localStorage === "undefined") return;
    const was = localStorage.getItem(KV);
    if (was === CAM_VERSION) return;
    if (was === "2") { if (Math.abs(read(KZ)) < 0.02) localStorage.removeItem(KZ); }
    else for (const k of [KZ, KH, KLOCK]) localStorage.removeItem(k);
    localStorage.setItem(KV, CAM_VERSION);
  } catch { /* private window: nothing saved, nothing to drop */ }
}
const state = { zoom: NaN, height: NaN };
const listeners = new Set<() => void>();
const ping = () => listeners.forEach((f) => f());

export function camZoom(): number { freshCamera(); if (Number.isNaN(state.zoom)) state.zoom = clamp(read(KZ, ZOOM_HOME), ZOOM_MIN, ZOOM_MAX); return state.zoom; }
export function setCamZoom(v: number): void {
  state.zoom = clamp(v, ZOOM_MIN, ZOOM_MAX);
  try { localStorage.setItem(KZ, state.zoom.toFixed(3)); } catch { /* in-memory still changes */ }
  ping();
}
export function camHeightTest(): number { freshCamera(); if (Number.isNaN(state.height)) state.height = clamp(read(KH), HEIGHT_TEST_MIN, HEIGHT_TEST_MAX); return state.height; }
export function setCamHeightTest(v: number): void {
  state.height = clamp(v, HEIGHT_TEST_MIN, HEIGHT_TEST_MAX);
  try { localStorage.setItem(KH, String(state.height)); } catch { /* fine */ }
  ping();
}
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export const useCamZoom = () => useSyncExternalStore(subscribe, camZoom, () => ZOOM_HOME);
export const useCamHeightTest = () => useSyncExternalStore(subscribe, camHeightTest, () => 0);

/** Between two cameras at share `t` (0..1): spot, distance, angle, lens and turn (by the shorter way round). */
export function lerpCamera<T extends ZoomCam>(a: T, b: ZoomCam, t: number): T {
  const L = (p: number, q: number) => p + (q - p) * t;
  const aa = Math.atan2(a.ax, a.az), ab = Math.atan2(b.ax, b.az);
  let d = ab - aa; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
  const an = aa + d * t;
  return { ...a, tx: L(a.tx, b.tx), tz: L(a.tz, b.tz), D: L(a.D, b.D), fov: L(a.fov, b.fov), elevDeg: L(a.elevDeg, b.elevDeg), minDepth: L(a.minDepth, b.minDepth), ax: Math.sin(an), az: Math.cos(an) };
}

/**
 * The camera for zoom `z`: between `def` (0) and `wide` (1, the whole scenario), or, below 0,
 * `def` pulled in towards its own look point down to `inK` of its distance at -1.
 * Every number is the camera's (spot, distance, angle, lens); nothing is scaled.
 */
export interface ZoomCam { tx: number; tz: number; ax: number; az: number; D: number; fov: number; elevDeg: number; minDepth: number }
export function zoomCamera<T extends ZoomCam>(def: T, wide: ZoomCam, z: number, inK = 0.55): T {
  if (z >= 0) {
    const t = Math.min(1, z);
    const L = (a: number, b: number) => a + (b - a) * t;
    return { ...def, tx: L(def.tx, wide.tx), tz: L(def.tz, wide.tz), D: L(def.D, wide.D), fov: L(def.fov, wide.fov), elevDeg: L(def.elevDeg, wide.elevDeg), minDepth: L(def.minDepth, wide.minDepth) };
  }
  const k = 1 + (inK - 1) * Math.min(1, -z);
  return { ...def, D: def.D * k, minDepth: def.minDepth * k };
}

/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * KNOWITBALL'S OWN TROPHIES — the one set of shapes (Harry, 28 Nov 2026: "Remember to use our trophies and not
 * real life ones"). Made in code, no real trophy's shape: cup, jug (the big-handled European one), ball (the
 * Golden Ball), globe (the World Cup), boot, plaque, star. Which trophy is which shape and metal:
 * ./trophies.ts (trophyShape, trophyMetal).
 *
 * The numbers here are the design: the 3D trophy cabinet builds them (trophyGeo, used by roomBuild.ts), the
 * main menu's held trophy builds them (cutscene/props3d.ts, PropSpec.design) and the menu's plinth draws them
 * flat from the same profiles (components/star/menu/OurTrophy.tsx). Metres, standing on y = 0, the cabinet's size.
 * No three.js import: the caller passes THREE (this file is safe in a first download).
 */
import type { TrophyShape } from "./trophies";

/** A lathe profile: [radius, height] pairs, bottom to top. */
export type Profile = [number, number][];

/** The foot every round trophy stands on. */
export const TROPHY_BASE: Profile = [[0, 0], [0.065, 0], [0.065, 0.03], [0.05, 0.035], [0.05, 0.05], [0, 0.05]];
export const CUP_BODY: Profile = [[0, 0.05], [0.022, 0.05], [0.014, 0.11], [0.026, 0.13], [0.065, 0.19], [0.075, 0.24], [0.07, 0.245], [0, 0.245]];
export const JUG_BODY: Profile = [[0, 0.05], [0.025, 0.05], [0.018, 0.1], [0.03, 0.13], [0.07, 0.19], [0.085, 0.25], [0.08, 0.3], [0.072, 0.305], [0, 0.305]];
export const BALL_STEM: Profile = [[0, 0.05], [0.03, 0.05], [0.02, 0.09], [0.035, 0.1], [0, 0.1]];
export const GLOBE_STEM: Profile = [[0, 0.05], [0.03, 0.05], [0.016, 0.1], [0.04, 0.17], [0, 0.17]];
/** The cup's and the jug's handles: a half ring each side (centre x, centre y, ring radius). */
export const CUP_HANDLE = { x: 0.07, y: 0.19, r: 0.04 } as const;
export const JUG_HANDLE = { x: 0.085, y: 0.235, r: 0.06 } as const;
/** The ball and the globe (centre height, radius). */
export const BALL_HEAD = { y: 0.17, r: 0.075 } as const;
export const GLOBE_HEAD = { y: 0.225, r: 0.06, ring: 0.075 } as const;
/** The star (centre height, outer and inner radius). */
export const STAR_HEAD = { y: 0.24, outer: 0.085, inner: 0.035 } as const;

/** How tall each one stands (metres, cabinet size). */
export const TROPHY_HEIGHT: Record<TrophyShape, number> = { cup: 0.245, jug: 0.305, ball: 0.245, globe: 0.285, boot: 0.18, plaque: 0.23, star: 0.315 };

/**
 * Where two hands hold it (cabinet size, one side; the other is the mirror): the handles' outer edge for the cup
 * and the jug, the foot for the rest.
 */
export function trophyGrip(shape: TrophyShape): { x: number; y: number } {
  if (shape === "cup") return { x: CUP_HANDLE.x + CUP_HANDLE.r * 0.85, y: CUP_HANDLE.y };
  if (shape === "jug") return { x: JUG_HANDLE.x + JUG_HANDLE.r * 0.85, y: JUG_HANDLE.y };
  if (shape === "boot" || shape === "plaque") return { x: 0.08, y: 0.03 };
  return { x: 0.06, y: 0.03 };
}

/** A trophy's shape, made in code (no real trophy's shape): its pieces, standing on y = 0. */
export function trophyGeo(THREE: any, shape: TrophyShape): any[] {
  const g: any[] = [];
  const lathe = (pts: Profile, seg = 18) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  const base = () => lathe(TROPHY_BASE, 16);
  const at = (geo: any, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s: [number, number, number] = [1, 1, 1]) => {
    geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(...s)));
    g.push(geo);
  };
  if (shape === "cup" || shape === "jug") {
    const big = shape === "jug";
    const h = big ? JUG_HANDLE : CUP_HANDLE;
    at(base(), 0, 0, 0);
    at(lathe(big ? JUG_BODY : CUP_BODY), 0, 0, 0);
    // each half ring bulges outward (28 Nov 2026: it was turned the other way, into the bowl, where it hid)
    for (const s of [-1, 1]) at(new THREE.TorusGeometry(h.r, 0.008, 6, 12, Math.PI), s * h.x, h.y, 0, 0, 0, -s * Math.PI / 2);
  } else if (shape === "ball") {
    at(base(), 0, 0, 0);
    at(lathe(BALL_STEM), 0, 0, 0);
    at(new THREE.SphereGeometry(BALL_HEAD.r, 20, 14), 0, BALL_HEAD.y, 0);
  } else if (shape === "globe") {
    at(base(), 0, 0, 0);
    at(lathe(GLOBE_STEM), 0, 0, 0);
    at(new THREE.SphereGeometry(GLOBE_HEAD.r, 18, 12), 0, GLOBE_HEAD.y, 0);
    at(new THREE.TorusGeometry(GLOBE_HEAD.ring, 0.006, 6, 24), 0, GLOBE_HEAD.y, 0, 0.5, 0, 0);
    at(new THREE.TorusGeometry(GLOBE_HEAD.ring, 0.006, 6, 24), 0, GLOBE_HEAD.y, 0, -0.5, 0.9, 0);
  } else if (shape === "boot") {
    at(new THREE.BoxGeometry(0.17, 0.05, 0.1), 0, 0.025, 0);
    at(new THREE.BoxGeometry(0.15, 0.06, 0.06), -0.01, 0.08, 0);
    at(new THREE.BoxGeometry(0.06, 0.08, 0.06), -0.05, 0.14, 0);
    at(new THREE.SphereGeometry(0.035, 12, 8), 0.06, 0.08, 0, 0, 0, 0, [1.3, 0.85, 0.9]);
  } else if (shape === "plaque") {
    at(new THREE.BoxGeometry(0.17, 0.03, 0.08), 0, 0.015, 0);
    at(new THREE.BoxGeometry(0.15, 0.2, 0.02), 0, 0.13, 0, -0.12, 0, 0);
    at(new THREE.CylinderGeometry(0.035, 0.035, 0.008, 18), 0, 0.15, 0.015, Math.PI / 2 - 0.12, 0, 0);
  } else {
    // a star on a column
    at(base(), 0, 0, 0);
    at(new THREE.CylinderGeometry(0.014, 0.02, 0.1, 10), 0, 0.1, 0);
    const st = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? STAR_HEAD.inner : STAR_HEAD.outer;
      if (i === 0) st.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else st.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    at(new THREE.ExtrudeGeometry(st, { depth: 0.02, bevelEnabled: false }), 0, STAR_HEAD.y - 0.01, -0.01);
  }
  return g;
}

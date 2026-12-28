/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * LOOK H's BALL: the one real football (three3d/realBall.ts: 12 black panels, 20 white, or the ball you won), matt, in
 * every texture pack, with
 *   - its own round shade, so it reads as a ball in flat light, and a thin ink edge
 *   - a soft contact shadow (and in the drills a faint light ring) on the grass under it
 *   - a short motion streak behind a hard-struck ball
 * Harry, 25 Dec 2026: "the ball is also way to big ... also the ball is extremely glossy". Size: size3d.ts.
 */
import { ballDesign } from "../../ballDesign";
import { BALL_SKIN, realBallTexture } from "../../three3d/realBall";

function softDisc(T: any, inner: string, outer: string) {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d")!; const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, inner); gr.addColorStop(0.55, inner.replace(/[\d.]+\)$/, "0.45)")); gr.addColorStop(1, outer);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  return t;
}

function ringTex(T: any) {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(32, 32, 14, 32, 32, 31);
  gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.55, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  return t;
}

export interface HBall {
  /** Call after play3d has placed the ball (its group), each frame. */
  update(dt: number, vel: { x: number; y: number; z: number }): void;
  setNight(on: boolean): void;
  dispose(): void;
}

/** Dress play3d's ball group in look H (its own patches hidden, a textured sphere instead). */
/**
 * The additive light ring on the grass round the ball. Players in a 3D match: Style A switches it
 * off (engineView): with the ball at his feet it read as a pale glow round the legs and shorts of
 * the man on the ball (lead's review, 12 Oct 2026). Every ball dressed while it is off, and every
 * frame after, follows it; `o.lightRing` overrides it for one ball.
 */
let lightRingOn = true;
export function setHBallLightRing(on: boolean) { lightRingOn = on; }
/** How much the ball lights itself: it never sinks into a shadow, and never glows. */
const BALL_GLOW = 0.05;
/** The ink edge: its share of the ball's radius on the grass, and with the lens close to it (the kick view). */
const INK = 1.09, INK_CLOSE = 1.025;
/** Darker towards its underside and round its edge, whatever the light does (in the ball's own shader, no extra draw). */
const ROUND = `
  float bUp = dot(normalize(normal), normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
  float bRim = 1.0 - max(0.0, dot(normalize(normal), normalize(vViewPosition)));
  outgoingLight *= mix(0.6, 1.0, smoothstep(-0.75, 0.45, bUp)) * (1.0 - 0.3 * bRim * bRim * bRim);`;

/** `air: false`: no puffs and no streak behind it (the 3D match draws one swerve ribbon instead, style3d/mss/ribbon.ts). */
export function dressHBall(T: any, ball: any, root: any, o: { lightRing?: boolean; air?: boolean } = {}): HBall {
  const air = o.air !== false;
  const design = ballDesign(), gold = design === "golden";
  const tex = realBallTexture(T, design);
  const mat = new T.MeshStandardMaterial({ map: tex, color: new T.Color().setScalar(gold ? 0.8 : BALL_SKIN.paint), roughness: gold ? 0.4 : BALL_SKIN.rough, metalness: gold ? 0.35 : 0, envMapIntensity: gold ? 0.8 : 0.45, emissive: new T.Color("#ffffff"), emissiveMap: tex, emissiveIntensity: BALL_GLOW });
  mat.onBeforeCompile = (sh: any) => { sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", ROUND + "\n#include <opaque_fragment>"); };
  mat.customProgramCacheKey = () => "h-ball-matt";
  const sphere = new T.Mesh(new T.SphereGeometry(0.11, 32, 20), mat);
  sphere.castShadow = true;
  const ink = new T.Mesh(new T.SphereGeometry(0.11 * INK, 20, 12), new T.MeshBasicMaterial({ color: 0x0b0f14, side: T.BackSide }));
  sphere.add(ink);
  const eye = new T.Vector3(), at = new T.Vector3();
  /** How big the ball stands in the lens: its radius over its distance (about 0.01 on the grass, over 0.3 in the kick view). */
  const nearness = (cam: any) => Math.min(0.95, (0.11 * ball.scale.x) / Math.max(0.01, eye.setFromMatrixPosition(cam.matrixWorld).distanceTo(at.setFromMatrixPosition(sphere.matrixWorld))));
  // half as thick once the ball fills the lens, or it is a black tyre round it. The edge is a share of the ball AS SEEN:
  // up close a plain 4% bigger shell stands 12% wider than the ball
  ink.onBeforeRender = (_r: any, _s: any, cam: any) => {
    const near = nearness(cam), edge = INK + (INK_CLOSE - INK) * Math.min(1, Math.max(0, (near - 0.04) / 0.1));
    const t = (edge * near) / Math.sqrt(1 - near * near);
    ink.scale.setScalar(t / Math.sqrt(1 + t * t) / near / INK); ink.updateMatrixWorld();
  };
  const hidden: any[] = [];
  for (const ch of ball.children) { if (ch.visible) { ch.visible = false; hidden.push(ch); } }
  ball.add(sphere);
  // shadow + light ring on the grass, and the streak
  const shTex = softDisc(T, "rgba(0,0,0,0.8)", "rgba(0,0,0,0)");
  const shadow = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, opacity: 0.55 }));
  shadow.rotation.x = -Math.PI / 2; shadow.renderOrder = 2;
  const rTex = ringTex(T);
  const ring = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: rTex, transparent: true, depthWrite: false, opacity: 0.22, blending: T.AdditiveBlending }));
  ring.rotation.x = -Math.PI / 2; ring.renderOrder = 2; ring.visible = o.lightRing ?? lightRingOn;
  const stTex = (() => {
    const c = document.createElement("canvas"); c.width = 64; c.height = 8;
    const g = c.getContext("2d")!; const gr = g.createLinearGradient(0, 0, 64, 0);
    gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(1, "rgba(255,255,255,0.75)");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 8);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  })();
  const streak = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: stTex, transparent: true, depthWrite: false, opacity: 0.6 }));
  streak.renderOrder = 3;
  // Air (Harry, 13 Oct 2026: "the ball rising up in the air as an animation with maybe slight air particles"):
  // a ball off the grass leaves a few small puffs that swell and fade in about 0.4 s. A fixed pool, no new draws
  // when it is on the ground.
  const puffTex = softDisc(T, "rgba(255,255,255,0.9)", "rgba(255,255,255,0)");
  const puffs: { m: any; age: number }[] = [];
  for (let i = 0; i < (air ? 12 : 0); i++) {
    const m = new T.Sprite(new T.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false, opacity: 0 }));
    m.visible = false; m.renderOrder = 3; puffs.push({ m, age: 9 });
  }
  let puffNext = 0, puffClock = 0;
  root.add(shadow, ring, streak, ...puffs.map((q) => q.m));
  const tmp = new T.Vector3();
  /** The shadow under the ball where it is really drawn: darker and SMALLER as it climbs, so the gap reads as height. */
  const settle = (near = 0) => {
    const p = tmp.setFromMatrixPosition(sphere.matrixWorld), s = ball.scale.x, k = Math.max(0.55, 1 - p.y / 12);
    // (a ball held up to the lens has no shadow: it lay as a grey oval across the ball's front)
    const on = p.y > 0.11 * s * 0.9 && near < 0.16;
    shadow.position.set(p.x, 0.012, p.z); shadow.scale.setScalar(on ? 0.42 * s * (0.55 + 0.45 * k) : 1e-4); shadow.material.opacity = 0.6 * k;
    ring.position.set(p.x, 0.014, p.z); ring.scale.setScalar(on ? 0.62 * s : 1e-4); ring.material.opacity = 0.2 * k;
  };
  // (the kick view moves the ball after update(): the last word is when it is drawn, before the shadow is)
  sphere.onBeforeRender = (_r: any, _s: any, cam: any) => { settle(nearness(cam)); shadow.updateMatrixWorld(); ring.updateMatrixWorld(); };
  return {
    update(dt, vel) {
      ball.updateMatrixWorld(true); settle();
      const p = tmp, s = ball.scale.x;
      shadow.visible = ball.visible;
      const PUFF_LIFE = 0.42;
      puffClock += dt;
      if (air && p.y > 0.45 && puffClock > 0.05 && Math.hypot(vel.x, vel.y, vel.z) > 3) {
        puffClock = 0;
        const q = puffs[puffNext]; puffNext = (puffNext + 1) % puffs.length;
        q.age = 0; q.m.position.set(p.x, p.y, p.z); q.m.visible = true;
      }
      for (const q of puffs) {
        if (q.age >= PUFF_LIFE) { q.m.visible = false; continue; }
        q.age += dt;
        const a = Math.min(1, q.age / PUFF_LIFE);
        q.m.scale.setScalar(0.22 * s * (0.8 + a * 1.2));
        q.m.material.opacity = 0.32 * (1 - a);
      }
      ring.visible = ball.visible && (o.lightRing ?? lightRingOn);
      const sp = Math.hypot(vel.x, vel.y, vel.z);
      streak.visible = air && sp > 12;
      if (streak.visible) {
        const len = Math.min(3.5, (sp - 10) * 0.12) * s;
        // a flat card along the flight, facing up-ish (the camera is above)
        streak.position.set(p.x - (vel.x / sp) * len * 0.5, p.y, p.z - (vel.z / sp) * len * 0.5);
        streak.rotation.set(-Math.PI / 2, 0, -Math.atan2(vel.z, vel.x));
        streak.scale.set(len, 0.2 * s, 1);
        streak.material.opacity = Math.min(0.55, (sp - 12) * 0.05);
      }
    },
    setNight(on) { mat.emissiveIntensity = on ? BALL_GLOW + 0.03 : BALL_GLOW; },
    dispose() {
      root.remove(shadow, ring, streak, ...puffs.map((q) => q.m));
      ball.remove(sphere);
      for (const h of hidden) h.visible = true;
      for (const m of [shadow, ring, streak, sphere, ink, ...puffs.map((q) => q.m)]) { m.geometry.dispose(); m.material.dispose(); }
      tex.dispose(); shTex.dispose(); rTex.dispose(); stTex.dispose();
    },
  };
}

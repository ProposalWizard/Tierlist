/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE GARDEN "LIKE THE REC": WHO IS IN IT (recLook.ts says why). The game's own people (people3d.ts), the game's own
 * clips, no new download: one is on the bench (in the rain under a club umbrella, in the sun behind the sports paper), one is getting the washing in.
 * Their arms are set each frame by the signing scene's own arm solver (signing3dRig.ts), on top of the clip, so nobody
 * stands with his arms hanging. Off screen they cost nothing.
 */
import { fingersDeg, poseFingers, makePerson3d, dressPerson3d, relaxHands, type Person3D } from "../people3d";
import { dressCloth, HOME_WB } from "../style3d/toon/clothes";
import { handWorldQuat, setBoneWorldQuat, solveArm } from "../signing3dRig";
import type { PaintBag } from "./recTown";
import { SPOTS } from "./recThings";
import { layers, thinSkin } from "./recThin";

export interface RecPeopleKit { /** The garden's level: from 2 there is a groom at the stable. */ level?: number; /** Low quality: only the man on the bench. */ low?: boolean; /** Raining: the man on the bench has his umbrella up, else he is reading the paper. */ rain?: boolean; /** The camera: he is only drawn in the water when there is water between him and it. */ eye?: any; SK: any; charG: any; animG: any; outline: number; kit: { shirt: string; trim: string }; /** You, as scene.ts built you. */ you?: Person3D | null }
export interface RecPeople { roots: any[]; /** Somebody the garden put here itself (the team-mates on the bench): lighter from a distance too. */ lighten(root: any, hoodie: boolean, outline?: any): void; update(t: number, dt: number, seen: (x: number, y: number, z: number, r: number) => boolean): void }

/**
 * You, with the ball under your arm: it sits on the hip (it rides with the Hips bone, so it is there as you walk), the
 * right arm goes round the outside of it and the hand comes in under it. Run each frame, after the clips.
 */
export function recCarry(T: any, p: Person3D, ball: any): () => void {
  const at = new T.Vector3(), wrist = new T.Vector3(), pole = new T.Vector3(), along = new T.Vector3(), palm = new T.Vector3(), free = new T.Vector3(), b = p.bones, h = p.hand.R;
  const axes = { along: h.along, palm: h.palm, side: new T.Vector3().crossVectors(h.along, h.palm).normalize() };
  p.root.add(ball);
  // the ball hand spread and bent round it; the free hand loose, each finger a little more shut than the one before
  if (p.fingers) { poseFingers(T, p, "R", fingersDeg({ thumb: [6, 12, 14], index: [14, 24, 22], middle: [18, 26, 24], ring: [22, 28, 24], little: [26, 30, 26], thumbSwing: 34 })); poseFingers(T, p, "L", fingersDeg({ thumb: [8, 12, 10], index: [18, 24, 16], middle: [24, 30, 20], ring: [30, 36, 24], little: [36, 40, 26], thumbSwing: 4 })); }
  return () => {
    p.root.updateMatrixWorld(true); const q = p.root.quaternion;
    b.Hips.getWorldPosition(at); p.root.worldToLocal(at); const at0 = at.y; at.x -= 0.292; at.y += 0.115; at.z += 0.02; ball.position.copy(at);
    p.root.localToWorld(at); wrist.set(-0.142, -0.036, -0.045).applyQuaternion(q).add(at); pole.set(-1, 0.1, -0.75).applyQuaternion(q).normalize();
    solveArm(T, b.RightArm, b.RightForeArm, b.RightHand, wrist, pole, 1);
    along.set(0.779, -0.615, -0.115).applyQuaternion(q).normalize(); palm.set(0.62, 0.72, 0.35).applyQuaternion(q).normalize();
    setBoneWorldQuat(T, b.RightHand, handWorldQuat(T, axes, along, palm));
    // with a ball under one arm the other swings low, by the hip: the run's own swing brought the hand up to his chin
    b.LeftHand.getWorldPosition(free); p.root.worldToLocal(free); const top = at0 + 0.02, k = Math.max(0, Math.min(1, (free.y - top) / 0.12));
    if (k > 0) { free.y = top + (free.y - top) * 0.28; free.x = Math.max(free.x, 0.27); free.z = Math.min(free.z, 0.24); p.root.localToWorld(free); pole.set(0.55, -0.1, -1).applyQuaternion(q).normalize(); solveArm(T, b.LeftArm, b.LeftForeArm, b.LeftHand, free, pole, k * k * (3 - 2 * k)); }
  };
}

/** The lowest point of his seat, so he is sat ON the slats (scene.ts does the same for the team-mates). */
function seatUnder(T: any, m: Person3D, hips: any): number {
  const v = new T.Vector3(); let under = Infinity;
  (m.body as any).skeleton?.update?.();
  const cloth = m.body.parent?.getObjectByName("Cloth") as any;
  for (const sk of cloth ? [m.body as any, cloth] : [m.body as any]) { const n = sk.geometry.attributes.position.count; for (let k = 0; k < n; k += 3) { sk.getVertexPosition(k, v); v.applyMatrix4(sk.matrixWorld); if (Math.hypot(v.x - hips.x, v.z - hips.z) < 0.16) under = Math.min(under, v.y); } }
  return under;
}

/** A golf umbrella: eight panels in the club's two colours, its hand at `at`, leaning a little. */
function umbrella(T: any, P: PaintBag, at: any, lean: any, kit: { shirt: string; trim: string }) {
  const up = new T.Vector3(0, 1, 0).add(lean).normalize(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), up), e = new T.Euler().setFromQuaternion(q, "YXZ");
  P.in({ at: [at.x, at.y, at.z], rot: [e.x, e.y, e.z] }, () => {
    const R = 0.74, H = 0.95, n = 8, ring = (k: number, y: number): [number, number, number][] => Array.from({ length: n }, (_v, i) => { const a = (i / n) * Math.PI * 2; return [Math.cos(a) * R * k, H + y, Math.sin(a) * R * k]; });
    const top: [number, number, number] = [0, H + 0.27, 0], a = ring(0.55, 0.19), b = ring(1, 0);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, c = i % 2 ? kit.trim : kit.shirt; P.quad(a[j], a[i], top, top, c); P.quad(b[j], b[i], a[i], a[j], c, { shade: [0.86, 1] }); P.rod([0, H - 0.02, 0], [a[i][0], H + 0.17, a[i][2]], 0.004, "#8f9492", 3); P.rod([a[i][0], H + 0.175, a[i][2]], [b[i][0], H - 0.005, b[i][2]], 0.004, "#8f9492", 3); }
    P.rod([0, -0.02, 0], [0, H + 0.33, 0], 0.0085, "#9da2a2", 6); P.rod([0, -0.16, 0], [0, 0.07, 0], 0.017, "#2a241f", 7);
  });
}

/** The pink sports paper, open in his hands: two leaves to a shallow V, a headline, a picture, columns. */
function paper(P: PaintBag, B: { x: number; z: number; yaw: number }, kit: { shirt: string; trim: string }) {
  P.in({ at: [B.x, 0, B.z], rot: [0, B.yaw, 0] }, () => P.in({ at: [-0.36, 1.03, 0.43], rot: [-0.24, 0, 0] }, () => {
    const pink = "#e8b698", ink = "#3a2c2a", W = 0.31, H = 0.215, line = "#8a6a5c";
    for (const s of [-1, 1]) P.in({ at: [0, 0, 0], rot: [0, s * 0.3, 0] }, () => {
      const q = (x0: number, x1: number, y0: number, y1: number, col: string, z: number) => { const a = s > 0 ? x0 : -x1, b = s > 0 ? x1 : -x0; P.quad([a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z], col); };
      q(0, W, -H, H, pink, 0);
      if (s > 0) { q(0.02, 0.29, 0.12, 0.185, kit.shirt, 0.002); q(0.02, 0.29, 0.075, 0.105, ink, 0.002); q(0.02, 0.18, -0.09, 0.06, "#4f8a3a", 0.002); q(0.03, 0.17, 0.0, 0.05, "#8fb4d0", 0.003); q(0.075, 0.105, -0.06, 0.035, kit.shirt, 0.004); for (let i = 0; i < 6; i++) q(0.195, 0.29, 0.045 - i * 0.03, 0.05 - i * 0.03, line, 0.002); }
      else { q(0.02, 0.29, 0.14, 0.18, ink, 0.002); q(0.15, 0.29, -0.19, -0.02, "#d8a23a", 0.002); for (let i = 0; i < 9; i++) q(0.02, 0.135, 0.11 - i * 0.034, 0.115 - i * 0.034, line, 0.002); }
    });
  }));
}

export function recPeople(T: any, c: RecPeopleKit, P: PaintBag): RecPeople {
  // the lighter man from a distance, all of him when you walk up (recThin.ts)
  const looks: { root: any; mesh: any; full: any; far: any; /** From FARTHER metres from YOU on: the camera is four behind you. */ tiny: any }[] = [], FARTHER = 6;
  const lighten = (root: any, hoodie: boolean, outline?: any) => {
    root.updateMatrixWorld(true); root.traverse((x: any) => { if (!x.isSkinnedMesh || x === outline) return; const q = c.low ? null : layers(x.geometry, hoodie), far = thinSkin(T, x, c.low ? 0.012 : 0.007, q?.keep, q?.hidden, c.low ? 0.005 : 0.004, c.low ? { hair: 0.011, chest: 0.004, hand: 0.009 } : { hair: 0.008, chest: 0.003, hand: 0.006 }), tiny = far && thinSkin(T, x, 0.022, q?.keep, q?.hidden, 0.006, { hair: 0.014, chest: 0.007, hand: 0.012 }); if (far) { looks.push({ root, mesh: x, full: x.geometry, far, tiny: tiny ?? far }); x.geometry = far; } });
  };
  const make = (who: string, skin: string, hair: string, kind: any, colours: any) => {
    const m: Person3D = makePerson3d(T, c.SK, c.charG, c.animG, { outline: c.outline, castShadow: false, who });
    dressPerson3d(T, m, { skin, hair, kit: c.kit, number: null }); dressCloth(T, m, kind, who, { colours, whiteBalance: HOME_WB }); relaxHands(T, m);
    lighten(m.root, kind === "hoodie", m.outline);
    return m;
  };
  const local = (x: number, y: number, z: number, at: { x: number; z: number; yaw: number }) => new T.Vector3(at.x + x * Math.cos(at.yaw) + z * Math.sin(at.yaw), y, at.z - x * Math.sin(at.yaw) + z * Math.cos(at.yaw));
  const cull = (m: Person3D) => { for (const sk of [m.body, m.outline] as any[]) { sk.frustumCulled = false; } };

  // ── on the bench, under the umbrella ──
  const B = { ...SPOTS.bench }, sitAt = local(-0.36, 0, 0, B);
  const sat = make("garden-bench-4", "#c68642", "#6a6660", "hoodie", { top: "#2f5fa8", trousers: "#33383f", shoes: "#d9d6cc" }); cull(sat);
  sat.root.rotation.y = B.yaw; sat.root.position.set(sitAt.x, 0, sitAt.z);
  const sit = sat.actions.sitidle ?? sat.actions.idle; sit.setEffectiveWeight(1); sit.timeScale = 0; sit.time = 0.45; sat.mixer.update(0); sat.root.updateMatrixWorld(true);
  { const hp = new T.Vector3(), want = local(-0.36, 0, -0.05, B); sat.bones.Hips.getWorldPosition(hp); sat.root.position.x += want.x - hp.x; sat.root.position.z += want.z - hp.z; sat.root.position.y += 0.56 - hp.y; sat.root.updateMatrixWorld(true); sat.bones.Hips.getWorldPosition(hp); const u = seatUnder(T, sat, hp); if (isFinite(u)) sat.root.position.y += 0.472 - u; sat.root.updateMatrixWorld(true); }
  // his right hand has the handle, in front of his chest; the canopy sits over him, a little back
  const grip = local(-0.36 - 0.12, 1.03, 0.27, B), lean = local(0.05, 0, -0.16, { x: 0, z: 0, yaw: B.yaw });
  const page = [local(-0.36 - 0.35, 1.0, 0.27, B), local(-0.36 + 0.35, 1.0, 0.27, B)];
  // (the canopy's second colour is gold, never white: under cloud half the umbrella went grey)
  // his shadow, for next to nothing: two plain blocks well inside him, part of the things around him (a second drawing of
  // the whole man for the sun's shadow cost 4,000 triangles a frame, for somebody who does not move)
  if (!c.low && !c.rain) P.in({ at: [B.x, 0, B.z], rot: [0, B.yaw, 0] }, () => {
    const b = (w: number, h: number, d: number, x: number, y: number, z: number) => P.add(new T.BoxGeometry(w, h, d), "#2f5fa8", { at: [-0.36 + x, y, z] });
    b(0.2, 0.34, 0.08, 0, 0.89, -0.04); b(0.09, 0.12, 0.08, 0, 1.3, -0.01);
  });
  if (c.rain) umbrella(T, P, grip, lean, { shirt: c.kit.shirt, trim: "#f2bf32" }); else paper(P, B, c.kit);

  // ── getting the washing in ──
  const W = SPOTS.washer, wash = make("garden-bench-3", "#8d5524", "#2b1b10", "hoodie", { top: "#c98a2c", trousers: "#5a6a86", shoes: "#cfccc2" }); cull(wash);
  wash.root.rotation.y = W.yaw; wash.root.position.set(W.x, 0, W.z);
  if (!c.low && !c.rain) for (const q of [-1, 1]) { const at = local(q * 0.09, 0.26, -0.04, W); P.add(new T.BoxGeometry(0.04, 0.3, 0.04), "#5a6a86", { at: [at.x, at.y, at.z] }); } // (his legs' shadow, the same way; only the shins: across the knee a fold showed it)
  const idle = wash.actions.idle, pick = wash.actions.pickup; idle.setEffectiveWeight(1); idle.time = 0.8; if (pick) { pick.setEffectiveWeight(0); pick.timeScale = 0; }
  const ROUND = 9.5, tmp = new T.Vector3(), pole = new T.Vector3();
  const arm = (m: Person3D, side: "Left" | "Right", target: any, out: number, at: { x: number; z: number; yaw: number }, w: number) => {
    const b = m.bones; if (!b[`${side}Arm`] || w <= 0.001) return; pole.copy(local(side === "Left" ? out : -out, -0.6, -0.25, { x: 0, z: 0, yaw: at.yaw })).normalize();
    solveArm(T, b[`${side}Arm`], b[`${side}ForeArm`], b[`${side}Hand`], target, pole, w);
  };
  const ease = (k: number) => { const q = Math.max(0, Math.min(1, k)); return q * q * (3 - 2 * q); };
  const poseSat = (t: number) => { sit.time = 0.45 + 0.05 * Math.sin(t * 0.9); sat.mixer.update(0); sat.root.updateMatrixWorld(true); if (c.rain) arm(sat, "Right", tmp.copy(grip), 0.7, B, 1); else { arm(sat, "Right", page[0], 0.7, B, 1); arm(sat, "Left", page[1], 0.7, B, 1); } };
  const poseWash = (t: number, dt: number) => {
    // two pegs off with both hands up at the line, the thing comes down to his chest, he drops it in the basket, up again
    const u = t % ROUND, down = ease((u - 4.6) / 0.8), away = ease((u - 5.6) / 0.6) * (1 - ease((u - 8.2) / 0.7)), up = 1 - ease((u - 5.4) / 0.5) + ease((u - 8.5) / 0.8);
    if (pick) { const len = pick.getClip().duration; pick.time = Math.min(len * 0.98, Math.max(0, ((u - 5.6) / 3) * len)); pick.setEffectiveWeight(away); idle.setEffectiveWeight(1 - away); }
    wash.mixer.update(dt); wash.root.updateMatrixWorld(true);
    const fid = Math.sin(t * 7) * 0.012, y = SPOTS.line.y - 0.075 - down * 0.62, f = 0.4 - down * 0.06, spread = 0.2 + 0.05 * Math.sin(t * 0.7) - down * 0.08, w = Math.max(0, Math.min(1, up)) * (1 - away);
    arm(wash, "Right", local(-spread, y + fid, f, W), 0.75, W, w); arm(wash, "Left", local(spread - 0.03, y - fid - 0.03, f - 0.02, W), 0.75, W, w);
  };
  poseSat(0); poseWash(0.6, 0);
  // ── level 2 up: the groom at the first stall, a hand on the horse's neck ──
  const G = { x: -33.35, z: -6.62, yaw: -2.3 }, groom = (c.level ?? 1) >= 2 ? make("garden-groom", "#e0b48c", "#7a4a26", "hoodie", { top: "#2f7a56", trousers: "#c9a878", shoes: "#3a2a20" }) : null;
  const gIdle = groom?.actions.idle, stroke = new T.Vector3();
  if (groom) { cull(groom); groom.root.position.set(G.x, 0, G.z); groom.root.rotation.y = G.yaw; gIdle!.setEffectiveWeight(1); gIdle!.time = 1.4; }
  const poseGroom = (t: number, dt: number) => { groom!.mixer.update(dt); groom!.root.updateMatrixWorld(true); const q = 0.5 + 0.5 * Math.sin(t * 1.1); arm(groom!, "Right", stroke.set(-33.98, 1.5 - 0.16 * q, -7.02 - 0.05 * q), 0.7, G, 1); };
  if (groom) poseGroom(0, 0);
  let on = [true, true];
  return {
    roots: groom ? [sat.root, wash.root, groom.root] : [sat.root, wash.root], lighten,
    update(t, dt, seen) {
      on = [seen(sat.root.position.x, 0.9, sat.root.position.z, 1.2), seen(W.x, 1.1, W.z, 1.3)];
      sat.root.visible = on[0]; if (c.low) on[1] = false; wash.root.visible = on[1];
      if (groom && (groom.root.visible = seen(G.x, 1, G.z, 1.3))) poseGroom(t, dt);
      const e = c.you?.root.matrixWorld.elements;
      for (const l of looks) { const d = e ? Math.hypot(e[12] - l.root.position.x, e[14] - l.root.position.z) : 9; l.mesh.geometry = d < 4 ? l.full : d < FARTHER ? l.far : l.tiny; }
      if (on[0]) poseSat(t); if (on[1]) poseWash(t + 0.6, dt);
    },
  };
}

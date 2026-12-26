/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * PERFORMANCE — whole-body holds laid over a clip (PoseHold in types.ts),
 * through the people layer's API (reach, hand, lean, lookAt, bone). Each is
 * worked out from t and a weight; nothing remembers the last frame.
 *
 * Points are in the actor's own frame: x = his left, y up from his feet,
 * z = his front.
 */
import type { CutsceneActor, PoseHold, ReachLag, Vec3 } from "./types";
import { aimBone, rotateBoneWorld, solveArm } from "../signing3dRig";
import { FLUID_ON, clapGap, humanBeat, liftCurve, liveDrift, wander } from "./fluid";
import { refArms, type RefArmClip } from "./refMotion";
import { PRESS_DESK_TOP, PRESS_SEAT_LIFT } from "./presets/locations";
import { gripTo, armReach, liftPlace, chestPlace, type HeldProp } from "./hold";
import { smooth } from "./math";
import { standAbout } from "../three3d/stoodAbout";

/**
 * `lag`: the overlap weights for this hold's arms (the forearm and hand a beat
 * behind the upper arm while it blends on or off; director.ts works them out).
 * `seed`: this actor's own wobble (two men never drift in step).
 */
export interface PoseCtx {
  T: any; t: number; local: number; yaw: number; root: Vec3; lag?: ReachLag; seed?: number;
  /** The floor under him in the script (his mark), before his feet are planted: a seated man's root drops a few cm, a desk does not. */
  floorY?: number;
  /** The prop this pose holds (its handles and box, its own frame), when it has one. */
  prop?: HeldProp;
}
/** A world point in the actor's own frame (x his left, y up from his feet, z his front). */
export function toActor(c: PoseCtx, p: { x: number; y: number; z: number }): Vec3 {
  const cs = Math.cos(c.yaw), s = Math.sin(c.yaw);
  const dx = p.x - c.root[0], dz = p.z - c.root[2];
  return [dx * cs - dz * s, p.y - c.root[1], dx * s + dz * cs];
}

/**
 * A two-handled cup held by its handles (B5b): up in front of the chest (k = 0),
 * or lifted over the head (k = 1; between: on its way up, forward of the face).
 * The hands' grip points go on the handles, so the cup sits in the palms; the
 * lift is as high as his arms reach and only as far forward as the base needs
 * to clear his head. Without a prop's measures: false (the old fixed holds).
 */
function holdCup(a: CutsceneActor, c: PoseCtx, w: number, k: number): boolean {
  const P = c.prop;
  if (!P?.handles.L || !P.handles.R) return false;
  const T = c.T;
  const hL = P.handles.L, hR = P.handles.R;
  const half = Math.abs(hL[0] - hR[0]) / 2;
  const hy = (hL[1] + hR[1]) / 2;
  const drop = hy - P.min[1], top = P.max[1] - hy;
  const shL = toActor(c, a.point("shoulder.L")), shR = toActor(c, a.point("shoulder.R"));
  const sh: Vec3 = [(shL[0] - shR[0]) / 2, (shL[1] + shR[1]) / 2, (shL[2] + shR[2]) / 2];
  const chest = chestPlace(sh[1], drop, top);
  let y = chest.y, z = chest.z;
  if (k > 0) {
    const crown = toActor(c, a.point("crown")), eyes = toActor(c, a.point("eyes")), head = toActor(c, a.point("head"));
    const lp = liftPlace({
      shoulder: sh, reach: Math.min(armReach(T, a, "L"), armReach(T, a, "R")),
      // the chin about as far under the eyes as the crown is over them, less a little
      crownY: crown[1], chinY: eyes[1] - (crown[1] - eyes[1]) * 0.9, faceZ: eyes[2] + 0.05, headZ: head[2], half, drop,
      front: P.front.map((b) => ({ y0: b.y0 - hy, y1: b.y1 - hy, z: b.z })),
    });
    // up and forward: the base swings out in front of the face on the way up
    y = chest.y + (lp.y - chest.y) * k;
    z = chest.z + (lp.z - chest.z) * k + 0.12 * Math.sin(Math.PI * k);
  }
  const left = actorDir(T, c, 1, 0, 0);
  const mid = actorPoint(T, c, 0, y, z);
  // palms in towards the cup, fingers forward round the handle (more up as the arms rise), thumbs up
  const up = 0.2 + 0.35 * k;
  gripTo(T, a, "L", "grip", mid.clone().addScaledVector(left, half), actorDir(T, c, 0, up, 1), actorDir(T, c, -1, 0, 0), actorDir(T, c, 0.9, -0.5 + 0.4 * k, -0.25), w);
  gripTo(T, a, "R", "grip", mid.clone().addScaledVector(left, -half), actorDir(T, c, 0, up, 1), actorDir(T, c, 1, 0, 0), actorDir(T, c, -0.9, -0.5 + 0.4 * k, -0.25), w);
  return true;
}

export function actorPoint(T: any, c: PoseCtx, x: number, y: number, z: number) {
  const cs = Math.cos(c.yaw), s = Math.sin(c.yaw);
  return new T.Vector3(c.root[0] + x * cs + z * s, c.root[1] + y, c.root[2] - x * s + z * cs);
}
export function actorDir(T: any, c: PoseCtx, x: number, y: number, z: number) {
  const cs = Math.cos(c.yaw), s = Math.sin(c.yaw);
  return new T.Vector3(x * cs + z * s, y, -x * s + z * cs).normalize();
}

/**
 * Both hands to points (actor frame), fingers along / palms towards (actor frame).
 * Each hand drifts a little round its mark (breathing, sway: fluid.ts liveDrift),
 * so a held pose is never frozen. `drift`: 1 each hand its own; 0..1 a prop held
 * in both hands (both share one drift, so the hands never pull it apart).
 */
function twoHands(a: CutsceneActor, c: PoseCtx, w: number, L: Vec3, R: Vec3, alongL: Vec3 | null, palmL: Vec3 | null, alongR: Vec3 | null, palmR: Vec3 | null, pole?: Vec3, drift = 1) {
  const T = c.T;
  const d = (v: Vec3 | null) => (v ? actorDir(T, c, v[0], v[1], v[2]) : null);
  const sd = c.seed ?? 0;
  const on = FLUID_ON.on ? 1 : 0;
  const dl = liveDrift(c.t, sd + 0.3, on * (drift >= 1 ? 1 : Math.max(0.5, drift)));
  const dR = drift >= 1 ? liveDrift(c.t, sd + 0.47, on) : dl;
  a.reach("L", actorPoint(T, c, L[0] + dl[0], L[1] + dl[1], L[2] + dl[2]), d(alongL), d(palmL), w, pole ? actorDir(T, c, pole[0], pole[1], pole[2]) : actorDir(T, c, 0.8, -0.5, -0.3), c.lag);
  a.reach("R", actorPoint(T, c, R[0] + dR[0], R[1] + dR[1], R[2] + dR[2]), d(alongR), d(palmR), w, pole ? actorDir(T, c, -pole[0], pole[1], pole[2]) : actorDir(T, c, -0.8, -0.5, -0.3), c.lag);
}

/** Where a side's shoulder joint is and how long that arm is (shoulder → elbow → wrist), now. */
function armOf(a: CutsceneActor, T: any, side: "L" | "R") {
  const S = side === "L" ? "Left" : "Right";
  const wpt = (n: string) => { const b = a.bone(n); const v = new T.Vector3(); if (b) b.getWorldPosition(v); return v; };
  const sh = wpt(`${S}Arm`), el = wpt(`${S}ForeArm`), wr = wpt(`${S}Hand`);
  return { sh, len: Math.max(0.3, sh.distanceTo(el) + el.distanceTo(wr)) };
}


export interface RefHoldOpts {
  /** Seconds into the reference at local 0. */
  from?: number;
  speed?: number;
  loop?: boolean;
  /** A prop in both hands: keep the hands this far apart (m), centred where the real man's were. */
  span?: number;
  /** With `span`: place the prop from this hand alone (the other was hidden in the video). */
  lead?: "L" | "R";
  /** How much of his trunk lean to copy. */
  lean?: number;
  grip?: Parameters<CutsceneActor["hand"]>[1];
  /** Turn the palms: in (towards each other), to the front, or leave the hand on the forearm. */
  palms?: "in" | "front" | "down" | null;
  /** The hands never lower than this (m above his feet): a desk top his hands rest on, not sink into. */
  floor?: number;
}

/**
 * ARMS COPIED FROM A REAL PERSON (refMotion.ts): each wrist where his was
 * (from his shoulder, scaled to this man's arm), the elbow bending the way
 * his did, at his timing.
 */
export function refHold(a: CutsceneActor, c: PoseCtx, w: number, clip: RefArmClip, o: RefHoldOpts = {}) {
  const T = c.T;
  const s = refArms(clip, (o.from ?? 0) + c.local * (o.speed ?? 1), o.loop);
  if (!s) return;
  // his trunk's lean first, so the arms are solved from where his shoulders then are
  if (o.lean) a.lean(s.lean[0] * o.lean * w, -s.lean[1] * o.lean * w);
  // his paths are in his CHEST's frame (a man leaning over a table has the table "in front"), so
  // ours go in our man's chest frame too: across the shoulders, up the spine, and out the front
  const wpt = (n: string) => { const b = a.bone(n); const v = new T.Vector3(); if (b) b.getWorldPosition(v); return v; };
  const shL = wpt("LeftArm"), shR = wpt("RightArm");
  const across = shL.clone().sub(shR).normalize();
  const upv = wpt("neck").sub(wpt("Spine02"));
  upv.sub(across.clone().multiplyScalar(upv.dot(across))).normalize();
  if (upv.lengthSq() < 0.5) upv.set(0, 1, 0);
  const fwd = new T.Vector3().crossVectors(across, upv).normalize();
  const inChest = (v: number[]) => across.clone().multiplyScalar(v[0]).addScaledVector(upv, v[1]).addScaledVector(fwd, v[2]);
  const put = (side: "L" | "R") => {
    const { sh, len } = armOf(a, T, side);
    const v = s[side], e = s[side === "L" ? "Le" : "Re"];
    const wr = sh.clone().addScaledVector(inChest(v), len);
    const el = sh.clone().addScaledVector(inChest(e), len);
    return { sh, wr, el };
  };
  const L = put("L"), R = put("R");
  if (o.span) {
    // a prop in both hands: his centre (or, with `lead`, from the one hand the tracker saw clearly:
    // in ref-trophy-lift the cup hid his right wrist), our handle spacing, his tilt of the prop
    // but never more than ~20° off level and never with the hands crossed (the real man tips the
    // cup to look at it; on our prop that read as a cup on its side)
    const left = actorDir(T, c, 1, 0, 0);
    // (lead: his height and reach from that hand, centred on our man's chest: a real cup's handles
    // are narrower than ours, so his hand's own side-to-side place would put our cup off to one side)
    const lw = o.lead === "L" ? L.wr : o.lead === "R" ? R.wr : null;
    const chestMid = L.sh.clone().add(R.sh).multiplyScalar(0.5);
    const mid = lw ? lw.clone().addScaledVector(left, chestMid.clone().sub(lw).dot(left)) : L.wr.clone().add(R.wr).multiplyScalar(0.5);
    const raw = L.wr.clone().sub(R.wr);
    const h = Math.max(0.05, raw.dot(left));
    const tilt = o.lead ? 0 : Math.max(-0.35, Math.min(0.35, Math.atan2(raw.y, h)));
    const across = left.clone().multiplyScalar(Math.cos(tilt)).add(new T.Vector3(0, Math.sin(tilt), 0));
    across.normalize().multiplyScalar(o.span / 2);
    L.wr.copy(mid).add(across); R.wr.copy(mid).sub(across);
  }
  if (o.floor !== undefined) {
    // (the real man sat lower to his table than ours does to the press desk: his hands, put on our
    // man as they were, went under the desk top)
    const fl = (c.floorY ?? c.root[1]) + o.floor;
    for (const p of [L, R]) if (p.wr.y < fl) { const dy = fl - p.wr.y; p.wr.y = fl; p.el.y += dy * 0.5; }
  }
  for (const [side, p] of [["L", L], ["R", R]] as const) {
    const mid = p.sh.clone().add(p.wr).multiplyScalar(0.5);
    const pole = p.el.clone().sub(mid);
    if (pole.lengthSq() < 1e-6) pole.copy(actorDir(T, c, side === "L" ? 0.8 : -0.8, -0.5, -0.3));
    let along: any = null, palm: any = null;
    if (o.palms) {
      along = p.wr.clone().sub(p.el).normalize();
      const sg = side === "L" ? 1 : -1;
      palm = o.palms === "in" ? actorDir(T, c, -sg, 0, 0) : o.palms === "down" ? actorDir(T, c, 0, -1, 0) : actorDir(T, c, 0, 0, 1);
      // palms down on a desk: the fingers lie flat along it, the way the forearm points
      if (o.palms === "down") { along.y = 0; if (along.lengthSq() < 1e-6) along.copy(actorDir(T, c, 0, 0, 1)); along.normalize(); }
    }
    a.reach(side, p.wr, along, palm, w, pole.normalize(), c.lag);
    if (o.grip) a.hand(side, o.grip, w);
  }
}

/** Knees on the floor, back upright (knee-slide: leaning back). */
function kneel(a: CutsceneActor, c: PoseCtx, w: number, back: number) {
  const T = c.T;
  const f = actorDir(T, c, 0, 0, 1);
  const left = actorDir(T, c, 1, 0, 0);
  const wp = (b: any) => { const v = new T.Vector3(); b.getWorldPosition(v); return v; };
  for (const [S, sx] of [["Left", 1], ["Right", -1]] as const) {
    const ul = a.bone(`${S}UpLeg`), lo = a.bone(`${S}Leg`), ft = a.bone(`${S}Foot`);
    if (!ul || !lo || !ft) continue;
    const hip = wp(ul), knee = wp(lo), foot = wp(ft);
    const thigh = hip.distanceTo(knee), shin = knee.distanceTo(foot);
    const kt = hip.clone().add(new T.Vector3(0, -thigh * 0.96, 0)).add(f.clone().multiplyScalar(0.16)).add(left.clone().multiplyScalar(0.08 * sx));
    aimBone(T, ul, knee, kt, w);
    const k2 = wp(lo);
    // the shin flat along the floor behind the knee (it pointed 4 cm down: the knees rode on the toes, off the grass)
    aimBone(T, lo, wp(ft), k2.clone().add(f.clone().multiplyScalar(-shin * 0.97)).add(new T.Vector3(0, 0.004, 0)), w);
    void foot;
  }
  const lk = a.bone("LeftLeg"), rk = a.bone("RightLeg");
  if (lk && rk) {
    const ky = Math.min(wp(lk).y, wp(rk).y);
    // the knee's front on the floor (director.ts GROUND: the joint 5.5 cm up); the director's ground contact then holds it there
    a.root.position.y -= (ky - (c.root[1] + 0.055)) * w;
    a.root.updateMatrixWorld(true);
  }
  if (back) a.lean(-back * w);
}

/**
 * LIVING ARMS (B5c): a small additive sway on top of whatever clip plays, so a
 * man standing and listening never has dead arms. Overlap built in: the upper
 * arm sways first, the forearm follows 0.15 s later, the hand 0.3 s later
 * (the same wander read at earlier times), and the collarbone rises a touch
 * with each breath. A few degrees only; any hold or reach laid on afterwards
 * replaces it on that arm. Pure: from t alone.
 */
export function liveArms(a: CutsceneActor, c: PoseCtx, amount = 1) {
  if (!FLUID_ON.on || amount <= 0) return;
  const T = c.T, sd = c.seed ?? 0, t = c.t;
  const d2r = Math.PI / 180;
  const fwd = actorDir(T, c, 0, 0, 1), left = actorDir(T, c, 1, 0, 0);
  const breath = Math.sin(t * Math.PI * 2 * 0.24 + sd);
  for (const [S, sg] of [["Left", 1], ["Right", -1]] as const) {
    const s0 = sd + (sg > 0 ? 0.11 : 0.53);
    const sh = a.bone(`${S}Shoulder`), up = a.bone(`${S}Arm`), lo = a.bone(`${S}ForeArm`), ha = a.bone(`${S}Hand`);
    if (sh) rotateBoneWorld(T, sh, new T.Quaternion().setFromAxisAngle(fwd, sg * breath * 0.8 * d2r * amount), false);
    // swing forward/back about his left-right line, and a little out from the side
    if (up) {
      rotateBoneWorld(T, up, new T.Quaternion().setFromAxisAngle(left, wander(t, s0) * 3.2 * d2r * amount), false);
      rotateBoneWorld(T, up, new T.Quaternion().setFromAxisAngle(fwd, sg * (0.5 + 0.5 * wander(t, s0 + 1)) * 1.4 * d2r * amount), false);
    }
    if (lo) rotateBoneWorld(T, lo, new T.Quaternion().setFromAxisAngle(left, wander(t - 0.15, s0) * 4.0 * d2r * amount), false);
    if (ha) rotateBoneWorld(T, ha, new T.Quaternion().setFromAxisAngle(left, wander(t - 0.3, s0) * 5.0 * d2r * amount), false);
    (sh ?? up ?? lo ?? ha)?.updateMatrixWorld(true); // the arm brought up to date once, after its five turns
  }
}

/** The knee-slide arms as they were on 20 Oct 2026 (`?fluid=old`, for before/after only). Frozen. */
function oldKneeSlide(a: CutsceneActor, c: PoseCtx, w: number, sh: number, t: number) {
  const roar = Math.min(1, Math.max(0, Math.min((t - 1.2) / 0.35, (2.5 - t) / 0.4)));
  kneel(a, c, w, 0.22 - 0.1 * roar);
  const up = Math.min(1, t / 0.5) * (1 - roar) + (t > 2.5 ? Math.min(1, (t - 2.5) / 0.5) * 0.4 : 0);
  const ox = 0.62 - 0.38 * roar, oy = sh + 0.05 + 0.3 * up - 0.12 * roar, oz = 0.12 + 0.16 * roar;
  twoHands(a, c, w, [ox, oy, oz], [-ox, oy, oz], [1 - 1.3 * roar, 0.3 + 0.5 * roar, 0.1], [0, 0.2, 1], [-1 + 1.3 * roar, 0.3 + 0.5 * roar, 0.1], [0, 0.2, 1], [0, -1, -0.6]);
  a.hand("L", roar > 0.5 ? "fist" : "spread", w); a.hand("R", roar > 0.5 ? "fist" : "spread", w);
}

/** How far a step in a talk goes (m), and how long it takes (s): talkRig.ts moves his root by the same sums. */
export const TALK_STEP = { far: 0.3, dur: 0.85 } as const;

/**
 * WHAT PEOPLE DO WHILE THEY TALK (Harry, 25 Dec 2026: "faces never react", talks are "screenshots while people are
 * talking"). Small moves, waist to head, sized off a standing man (shoulders 1.39 m, chin 1.53, hands hanging at 0.9);
 * each starts, does its thing and ends by itself inside its track. True when it was one of these.
 */
function talkPose(a: CutsceneActor, pose: PoseHold, w: number, c: PoseCtx): boolean {
  const T = c.T, t = c.local, sd = c.seed ?? 0;
  const up = (p: Parameters<CutsceneActor["point"]>[0]) => a.point(p).y - c.root[1];
  const turn = (bone: string, x: number, y: number, z: number, rad: number) => { const b = a.bone(bone); if (b && rad) rotateBoneWorld(T, b, new T.Quaternion().setFromAxisAngle(actorDir(T, c, x, y, z), rad)); };
  // + nods down, + turns to his left, + tips to his right
  const nod = (r: number) => turn("neck", 1, 0, 0, r), shake = (r: number) => turn("neck", 0, 1, 0, r), tip = (r: number) => turn("neck", 0, 0, 1, r);
  const shoulders = (r: number) => { turn("LeftShoulder", 0, 0, 1, r); turn("RightShoulder", 0, 0, 1, -r); };
  /** Shoulders back (+) or rolled forward (−). */
  const round = (r: number) => { turn("LeftShoulder", 0, 1, 0, r); turn("RightShoulder", 0, 1, 0, -r); };
  /** 0 → 1 → 0 over `d` seconds from `at`. */
  const bump = (at: number, d: number) => { const u = (t - at) / d; return u > 0 && u < 1 ? Math.sin(Math.PI * u) : 0; };
  /** One hand: x out to its own side, fingers along, palm towards (its own side positive too). */
  const one = (h: "L" | "R", x: number, y: number, z: number, along: Vec3, palm: Vec3, pole: Vec3, k = w) => {
    const s = h === "L" ? 1 : -1, d = liveDrift(c.t, sd + (h === "L" ? 0.3 : 0.47), FLUID_ON.on ? 0.7 : 0);
    a.reach(h, actorPoint(T, c, s * x + d[0], y + d[1], z + d[2]), actorDir(T, c, s * along[0], along[1], along[2]), actorDir(T, c, s * palm[0], palm[1], palm[2]), k, actorDir(T, c, s * pole[0], pole[1], pole[2]), c.lag);
  };
  /** The stresses of what he is saying: a hand comes down on them, never like a clock. */
  const beat = (per: number, shift = 0) => { const h = humanBeat(t + shift, per, sd + shift); return Math.pow(0.5 + 0.5 * Math.sin(h.phase * Math.PI * 2), 2) * h.size; };
  switch (pose) {
    case "shrug": {
      shoulders(0.2 * w); tip(0.09 * w); nod(-0.04 * w);
      for (const h of ["L", "R"] as const) { one(h, 0.4, up("hips") + 0.24, 0.24, [0.75, 0.1, 0.65], [0.1, 1, 0.1], [0.35, -1, -0.5]); a.hand(h, "open", w); }
      return true;
    }
    case "open-hands": {
      const y = up("hips") + 0.26;
      for (const [h, sh] of [["L", 0], ["R", 0.35]] as const) { const b = beat(1.15, sh); one(h, 0.2 + 0.05 * b, y + 0.05 - 0.07 * b, 0.34 + 0.05 * b, [0.12, 0.3, 1], [-0.75, 0.65, 0], [0.7, -0.8, -0.2]); a.hand(h, "open", w); }
      nod(0.05 * beat(1.15) * w);
      return true;
    }
    case "palm-out":
      one("R", 0.15, up("chest") + 0.17, 0.4 + 0.03 * beat(1.4), [0, 1, 0.12], [0, -0.05, 1], [0.6, -1, -0.1]); a.hand("R", "flat", w);
      return true;
    case "neck-rub": {
      const r = 0.016 * Math.sin(t * Math.PI * 2 * 1.3);
      nod(0.16 * w); tip(0.12 * w);
      // (the hand lies on the side of his neck, where it is seen, not behind it…
      // …with the elbow down in front of his ribs: held out level it hid his face and tore a jacket under the arm)
      one("R", 0.15, up("shoulder.R") + 0.045 + r, 0.05, [-0.3, 0.85, -0.42], [-0.95, -0.1, -0.28], [0.35, -1, 0.55]); a.hand("R", "flat", w);
      return true;
    }
    case "chin-rub": {
      nod(0.07 * w); tip(-0.05 * w);
      const r = 0.006 * Math.sin(t * Math.PI * 2 * 0.9);
      // (the other hand holds the elbow: it hung in the air in front of him, palm up)
      one("L", -0.07, up("chest") - 0.01, 0.235, [-0.9, 0.22, -0.4], [0.15, 0.1, -1], [0.7, -1, -0.05]); a.hand("L", "grip", w * 0.6);
      one("R", 0.045, up("shoulder.R") + 0.055 + r, 0.18, [-0.15, 1, -0.12], [-0.25, 0.1, -1], [0.35, -1, 0.35]); a.hand("R", "fist", w);
      return true;
    }
    case "jab": {
      const b = beat(1.5);
      a.lean(0.05 * w);
      one("R", 0.13, up("chest") + 0.1 - 0.03 * b, 0.36 + 0.07 * b, [-0.1, 0.12, 1], [-1, -0.15, 0.1], [0.7, -1, -0.2]); a.hand("R", "point", w);
      nod(0.06 * b * w);
      return true;
    }
    case "one-finger":
      one("R", 0.2, up("shoulder.R") - 0.02 + 0.025 * beat(1.3), 0.33, [-0.05, 1, 0.18], [-0.35, 0, 1], [0.6, -1, -0.1]); a.hand("R", "point", w);
      return true;
    case "fold-arms": {
      // sat down he keeps his hands on his thighs, as the seated clips have them (on the ground: kneeRest). Over a chest bent
      // forward folded arms are still inside it on the broader men.
      // (and in a coat: it is too thick for his hands to find room)
      if (a.coat) return true;
      const hip = a.bone("LeftUpLeg"), kn = a.bone("LeftLeg");
      if (c.root[1] < ON_THE_GROUND || (hip && kn && new T.Vector3().setFromMatrixPosition(kn.matrixWorld).y > new T.Vector3().setFromMatrixPosition(hip.matrixWorld).y - 0.24)) return true;
      // the right forearm over the left one, high on the chest, a hand round each upper arm: laid on HIS chest, as he
      // sits or stands now (set for one man standing straight, the fingers went into everybody who bent or was broader)
      const y = up("chest"), F = actorDir(T, c, 0, 0, 1), at = (x: number, h: number, dflt: number) => a.trunkFront?.(actorPoint(T, c, x, h, 0), F) ?? dflt;
      const lay = (h: "L" | "R", x: number, hy: number, off: number, dflt: number, rise: number) => {
        const s = h === "L" ? 1 : -1, z0 = at(s * x, hy, dflt), z1 = at(s * (x - 0.09), hy + 0.09 * rise, z0 - 0.03);
        // (how his chest slopes there: bent forward it faces down, and so does the palm)
        const slope = Math.max(-0.5, Math.min(0.9, (at(s * x, hy + 0.05, dflt) - at(s * x, hy - 0.05, dflt)) / 0.1));
        one(h, x, hy - off * Math.max(0, slope) * 0.5, z0 + off, [-0.09, 0.09 * rise, Math.max(-0.05, Math.min(0.01, z1 - z0)) + 0.09 * rise * slope], [0.2, 0.05 + slope, -1], [0.75, -1, -0.05]);
      };
      lay("R", -0.10, y + 0.092, 0.123, 0.15, 0.42); a.hand("R", "flat", w * 0.8);
      // the left hand rests ON the right forearm, just past the elbow: over it, never through it
      const el = a.bone("RightForeArm"), wr = a.bone("RightHand");
      if (el && wr) {
        a.root.updateMatrixWorld(true);
        const e = toActor(c, new T.Vector3().setFromMatrixPosition(el.matrixWorld)), h = toActor(c, new T.Vector3().setFromMatrixPosition(wr.matrixWorld)), m = (i: number, k: number) => e[i] + (h[i] - e[i]) * k;
        one("L", m(0, 0.11), m(1, 0.11) - 0.10, m(2, 0.11) + 0.13, [-1, 0.12, -0.13], [0.1, 0.15, -1], [0.42, -1.39, 0.1]);
      }
      a.hand("L", "relax", w * 0.8);
      return true;
    }
    case "hand-on-heart":
      nod(0.05 * w);
      one("R", 0.0, up("chest") + 0.09, 0.155, [-1, 0.3, 0.02], [0, 0, -1], [0.8, -0.75, 0.15]); a.hand("R", "flat", w);
      return true;
    case "laugh": {
      const fade = Math.max(0, 1 - t / 2.4), q = Math.abs(Math.sin(t * Math.PI * 2.5)) * fade;
      a.lean((-0.06 + 0.03 * q) * w); nod((-0.12 + 0.09 * q) * w); shoulders(0.1 * q * w);
      return true;
    }
    case "sigh": {
      const inn = bump(0, 1.1), out = bump(0.7, 1.7);
      shoulders((0.11 * inn - 0.07 * out) * w); a.lean((-0.05 * inn + 0.07 * out) * w); nod((-0.05 * inn + 0.2 * out) * w);
      return true;
    }
    // how he stands with a feeling: chest and shoulders only (his look aims the head afterwards, a tip of it stays)
    case "bear-open": a.lean(-0.085 * w); round(0.2 * w); shoulders(-0.05 * w); return true;
    case "bear-low": a.lean(0.13 * w); round(-0.2 * w); shoulders(-0.12 * w); return true;
    case "bear-hard": a.lean(0.1 * w); round(-0.06 * w); shoulders(0.07 * w); return true;
    case "bear-shy": a.lean(-0.09 * w); round(-0.1 * w); shoulders(0.17 * w); return true;
    case "tip-left": case "tip-right": { const r = pose === "tip-left" ? -w : w; tip(r * 0.6); turn("Head", 0, 0, 1, r * 0.4); return true; }
    case "uneven-left": case "uneven-right": { const r = pose === "uneven-left" ? w : -w; turn("Spine1", 0, 0, 1, r * 0.3); turn("neck", 0, 0, 1, -r * 0.3); turn("LeftShoulder", 0, 0, 1, r * 0.7); turn("RightShoulder", 0, 0, 1, r * 0.7); return true; }
    case "head-shake": nod(0.05 * w); shake(0.24 * Math.sin(t * Math.PI * 2 * 1.35) * Math.max(0, 1 - t / 2.1) * w); return true;
    // while he speaks: the head is never still, and comes down on the word that matters
    case "talk-head": nod((0.05 * wander(t * 1.6, sd + 3) + 0.06 * beat(1.05)) * w); shake(0.09 * wander(t * 0.9, sd + 9) * w); tip(0.06 * wander(t * 0.7, sd + 15) * w); return true;
    case "weight-left": case "weight-right": {
      // his hips go over one leg and the other knee softens; his feet stay where they stand, his head too
      const s = pose === "weight-left" ? 1 : -1;
      a.root.updateMatrixWorld(true);
      const feet = (["L", "R"] as const).map((f) => { const b = a.bone(f === "L" ? "LeftFoot" : "RightFoot"), v = new T.Vector3(); b?.getWorldPosition(v); return [f, v] as const; });
      a.root.position.add(actorDir(T, c, 1, 0, 0).multiplyScalar(0.045 * s * w)); a.root.position.y -= 0.008 * w;
      a.root.updateMatrixWorld(true);
      a.lean(0, 0.06 * s * w); turn("Hips", 0, 0, 1, 0.045 * s * w); a.lean(0, -0.045 * s * w);
      for (const [f, v] of feet) a.reachFoot(f, v, 1);
      return true;
    }
    case "step-back": case "step-in": {
      // his root slides `far` over `dur` (talkRig.ts, eased by smooth); his feet do not: one goes, then the other
      const { far, dur } = TALK_STEP, s = pose === "step-in" ? 1 : -1, u = Math.max(0, Math.min(1, t / dur)), gone = far * smooth(u);
      a.root.updateMatrixWorld(true);
      const first = ((sd * 10) | 0) % 2 ? "L" : "R";
      for (const f of ["L", "R"] as const) {
        const b = a.bone(f === "L" ? "LeftFoot" : "RightFoot"), v = new T.Vector3(); b?.getWorldPosition(v);
        const v0 = f === first ? 0.02 : 0.45, k = smooth(Math.max(0, Math.min(1, (u - v0) / 0.5)));
        v.add(actorDir(T, c, 0, 0, 1).multiplyScalar(s * (far * k - gone))); v.y += 0.055 * Math.sin(Math.PI * k);
        a.reachFoot(f, v, 1);
      }
      a.lean(0.04 * s * Math.sin(Math.PI * u));
      return true;
    }
  }
  return false;
}

/** Stood up (not in a chair, not on the ground), on the people's own bodies. */
function onHisFeet(T: PoseCtx["T"], a: CutsceneActor): boolean {
  const B = (a as unknown as { person?: { bones: Record<string, import("three").Bone> } }).person?.bones;
  return !!B?.LeftUpLeg && new T.Vector3().setFromMatrixPosition(B.LeftUpLeg.matrixWorld).y - new T.Vector3().setFromMatrixPosition(B.LeftLeg.matrixWorld).y > 0.24;
}

export function applyPose(a: CutsceneActor, pose: PoseHold, w: number, c: PoseCtx) {
  if (w <= 0 && !(c.lag && c.lag.lower > 0)) return;
  if (talkPose(a, pose, w, c)) return;
  const T = c.T;
  const sh = a.point("shoulder.L").y - c.root[1];
  const head = a.point("head").y - c.root[1];
  const chest = a.point("chest").y - c.root[1];
  const hips = a.point("hips").y - c.root[1];
  const t = c.local;
  switch (pose) {
    case "stand": case "sit": break;
    case "kneel": kneel(a, c, w, 0); break;
    case "kneel-pray": kneel(a, c, w, 0); twoHands(a, c, w, [0.02, chest + 0.05, 0.22], [-0.02, chest + 0.05, 0.22], [0, 1, 0.2], [-1, 0, 0], [0, 1, 0.2], [1, 0, 0]); a.hand("L", "flat", w); a.hand("R", "flat", w); break;
    case "knee-slide": {
      if (!FLUID_ON.on) { oldKneeSlide(a, c, w, sh, t); break; }
      // B5c: the arms are a real man's on his knees (ref-goal-celebration): wide, fists in for the
      // roar, then up. His sequence is 6 s, the slide's hold ~4 s, so it plays a touch quicker.
      // The hands close into fists over half a second (were switched in one frame).
      kneel(a, c, w, 0.14);
      refHold(a, c, w, "roar", { speed: 1.35, lean: 0.6 });
      const fist = Math.max(0, Math.min(1, (t * 1.35 - 2.1) / 0.5));
      a.hand("L", "spread", w); a.hand("R", "spread", w);
      if (fist > 0) { a.hand("L", "fist", w * fist); a.hand("R", "fist", w * fist); }
      break;
    }
    case "ref-roar": refHold(a, c, w, "roar", { lean: 0.6 }); a.hand("L", "fist", w); a.hand("R", "fist", w); break;
    case "ref-talk-hands": refHold(a, c, w, "talk-hands", { loop: true, lean: 0.5, grip: "open", palms: "down", floor: PRESS_DESK_TOP - PRESS_SEAT_LIFT + 0.09 }); break;
    case "ref-trophy-lift": refHold(a, c, w, "trophy-lift", { span: 0.42, lead: "L", lean: 0.5, grip: "grip", palms: "in" }); break;
    case "ref-wave-clap": refHold(a, c, w, "wave-clap", { lean: 0.4, grip: "open" }); break;
    case "ref-shirt-up": refHold(a, c, w, "shirt-up", { span: 0.42, lean: 0.3, grip: "pinch", palms: "front" }); break;
    case "arms-wide":
      twoHands(a, c, w, [0.62, sh + 0.08, 0.14], [-0.62, sh + 0.08, 0.14], [1, 0.2, 0.15], [0, 0.1, 1], [-1, 0.2, 0.15], [0, 0.1, 1], [0, -1, -0.6]);
      a.hand("L", "spread", w); a.hand("R", "spread", w);
      break;
    case "arms-up":
      twoHands(a, c, w, [0.24, head + 0.42, 0.08], [-0.24, head + 0.42, 0.08], [0.2, 1, 0.05], [0, 0.1, 1], [-0.2, 1, 0.05], [0, 0.1, 1], [0, 0, -1]);
      a.hand("L", "fist", w); a.hand("R", "fist", w);
      a.lean(-0.12 * w);
      break;
    case "fist-pump": {
      // a person's pumps: not a metronome (fluid.ts humanBeat), each a touch different in size
      const hb = FLUID_ON.on ? humanBeat(t, 1.5, c.seed ?? 0) : { phase: t * 1.6, size: 1 };
      const k = (0.5 + 0.5 * Math.sin(hb.phase * Math.PI * 2 - Math.PI / 2)) * hb.size;
      a.reach("R", actorPoint(T, c, -0.22, sh + 0.05 + 0.32 * k, 0.22 - 0.05 * k), actorDir(T, c, 0, 1, 0.2), actorDir(T, c, 0, 0, 1), w, actorDir(T, c, -0.6, -0.8, 0), c.lag);
      a.hand("R", "fist", w);
      break;
    }
    case "point-sky":
      a.reach("R", actorPoint(T, c, -0.18, head + 0.5, 0.18), actorDir(T, c, 0, 1, 0.1), actorDir(T, c, 0, 0, 1), w, actorDir(T, c, -0.7, -0.3, -0.5));
      a.hand("R", "point", w);
      a.lookAt(actorPoint(T, c, -0.1, head + 6, 2), 0.8 * w);
      break;
    case "hands-on-head":
      twoHands(a, c, w, [0.12, head + 0.1, -0.02], [-0.12, head + 0.1, -0.02], [-0.6, 0.2, 0.2], [0, -1, 0], [0.6, 0.2, 0.2], [0, -1, 0], [0, 0.3, 1]);
      a.hand("L", "flat", w); a.hand("R", "flat", w);
      break;
    case "hands-behind":
    case "hands-on-hips":
      // (worked out from his own body and clothes: three3d/stoodAbout.ts. A coat's hips stick out further than a shirt's)
      if (onHisFeet(T, a)) { standAbout(T, a as unknown as Parameters<typeof standAbout>[1], pose === "hands-behind" ? "behind" : "hips", t, c.seed ?? 0, w); break; }
      if (pose === "hands-behind") break;
      twoHands(a, c, w, [0.22, hips + 0.08, -0.02], [-0.22, hips + 0.08, -0.02], [0, -1, 0.2], [-1, 0, 0], [0, -1, 0.2], [1, 0, 0], [0, 0, -1]);
      break;
    case "arms-folded":
      twoHands(a, c, w, [-0.13, chest - 0.05, 0.2], [0.13, chest - 0.08, 0.2], [-1, 0, 0], [0, -0.3, -1], [1, 0, 0], [0, -0.3, -1], [0, -1, 0]);
      break;
    case "applaud": {
      // a real clap: closes fast into the hit, opens softer; tempo and size drift (fluid.ts)
      const hb = humanBeat(t, 1.3, c.seed ?? 0);
      const g = FLUID_ON.on ? 0.025 + 0.07 * clapGap(hb.phase) * hb.size : 0.025 + 0.07 * Math.abs(Math.sin(t * Math.PI * 2.6));
      const bob = FLUID_ON.on ? 0.012 * Math.sin(hb.phase * Math.PI * 2) : 0;
      twoHands(a, c, w, [g, chest + 0.04 + bob, 0.32], [-g, chest + 0.06 + bob, 0.32], [-0.2, 0.7, 0.7], [-1, 0, 0], [0.2, 0.7, 0.7], [1, 0, 0], [0, -1, -0.2], 0.6);
      a.hand("L", "clap", w); a.hand("R", "clap", w);
      break;
    }
    case "salute-crowd": {
      const hb = FLUID_ON.on ? humanBeat(t, 0.9, c.seed ?? 0) : { phase: t * 0.9, size: 1 };
      const k = Math.sin(hb.phase * Math.PI * 2) * hb.size;
      const dr = liveDrift(t, (c.seed ?? 0) + 5, FLUID_ON.on ? 1 : 0);
      a.reach("R", actorPoint(T, c, -0.45 + 0.08 * k + dr[0], head + 0.25 + dr[1], 0.25 + dr[2]), actorDir(T, c, -0.1 * k, 1, 0.1), actorDir(T, c, 0, 0, 1), w, actorDir(T, c, -1, -0.4, 0), c.lag);
      a.hand("R", "wave", w);
      break;
    }
    case "hold-shirt-up": {
      // 20 Nov 2026: held UP (the collar just under his chin, the number to the cameras); it hung at his waist
      const y = sh - 0.07 + (FLUID_ON.on ? 0.012 * wander(t * 0.7, (c.seed ?? 0) + 4) : 0);
      void chest;
      twoHands(a, c, w, [0.2, y, 0.36], [-0.2, y, 0.36], [-0.2, 0.6, 0.6], [0, -0.2, 1], [0.2, 0.6, 0.6], [0, -0.2, 1], [0, -1, -0.3], 0);
      a.hand("L", "pinch", w); a.hand("R", "pinch", w);
      break;
    }
    case "trophy-overhead": {
      // was a straight-line ramp (Math.min(1, t / 0.7)) that started and stopped dead: now a dip, a rise, a settle
      const lift = FLUID_ON.on ? liftCurve(t, 0.18, 0.75) : Math.min(1, t / 0.7);
      // B5b: a two-handled cup is held by its handles and lifted clear of his head (holdCup)
      if (c.prop?.handles.L) { a.lean(-0.08 * w * lift); if (holdCup(a, c, w, smooth(Math.max(0, Math.min(1, lift))))) break; a.lean(0.08 * w * lift); }
      const y = chest + 0.05 + (head + 0.5 - chest) * lift;
      twoHands(a, c, w, [0.21, y, 0.2 - 0.14 * lift], [-0.21, y, 0.2 - 0.14 * lift], [-0.4, 1, 0.1], [-1, 0, 0], [0.4, 1, 0.1], [1, 0, 0], [0, -0.4, -1], 0.8);
      a.hand("L", "grip", w); a.hand("R", "grip", w);
      a.lean(-0.1 * w * lift);
      break;
    }
    case "trophy-chest":
      if (holdCup(a, c, w, 0)) break;
      twoHands(a, c, w, [0.2, chest - 0.02, 0.26], [-0.2, chest - 0.02, 0.26], [-0.3, 0.3, 1], [-1, 0, 0], [0.3, 0.3, 1], [1, 0, 0], undefined, 0);
      a.hand("L", "grip", w); a.hand("R", "grip", w);
      break;
    case "badge-kiss":
      a.reach("R", actorPoint(T, c, 0.1, chest + 0.06, 0.13), actorDir(T, c, 0.6, 0.5, 0), actorDir(T, c, 0, 0, -1), w, actorDir(T, c, -0.7, -0.6, 0.2));
      a.hand("R", "flat", w);
      a.lean(0.12 * w);
      break;
    case "head-down": {
      const n = a.bone("neck");
      if (n) rotateBoneWorld(T, n, new T.Quaternion().setFromAxisAngle(actorDir(T, c, 1, 0, 0), 0.45 * w));
      a.lean(0.1 * w);
      break;
    }
    case "lean-in": a.lean(0.3 * w); break;
    case "lean-back": a.lean(-0.18 * w); break;
    case "nod": {
      const n = a.bone("neck");
      const k = Math.max(0, Math.sin(t * Math.PI * 2 * 1.4)) * Math.max(0, 1 - t / 1.6);
      if (n) rotateBoneWorld(T, n, new T.Quaternion().setFromAxisAngle(actorDir(T, c, 1, 0, 0), 0.28 * k * w));
      break;
    }
    case "hand-on-shoulder": break; // a reach track does the hand (it needs the other man)
    case "lean-desk":
      a.lean(0.28 * w);
      twoHands(a, c, w, [0.26, 0.8, 0.42], [-0.26, 0.8, 0.42], [-0.2, -0.2, 1], [0, -1, 0], [0.2, -0.2, 1], [0, -1, 0]);
      a.hand("L", "flat", w); a.hand("R", "flat", w);
      break;
  }
  void solveArm;
}

// ── sitting ──

const TOE = 0.018; // a toe's underside under its joint (director.ts GROUND.toe)
const clampTo = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
/**
 * SEATED LEGS (Harry, 20 Nov 2026: "in the press conference, his legs are scrunched up when he sits down").
 * Whatever the chair's height, each foot goes flat on the floor and the leg is laid out as a seated man's:
 * a chair at least his shin's height, the shin straight down and the thigh sloping down to the knee; a lower
 * one, the thigh level and the foot forward. The clip's hip stays where it sat; only the legs move.
 */
export function seatedLegs(T: any, a: CutsceneActor, yaw: number, floorY: number, w: number) {
  if (w <= 0) return;
  a.root.updateMatrixWorld(true);
  const P = (n: string) => { const b = a.bone(n); return b ? new T.Vector3().setFromMatrixPosition(b.matrixWorld) : null; };
  const fwd = new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  for (const [S, sg] of [["Left", 1], ["Right", -1]] as const) {
    const hip = P(`${S}UpLeg`), knee = P(`${S}Leg`), ank = P(`${S}Foot`), toe = P(`${S}ToeBase`);
    if (!hip || !knee || !ank || !toe) continue;
    const thigh = hip.distanceTo(knee), shin = knee.distanceTo(ank);
    // the ankle's height over the floor when the foot is flat (its toe joint just off the floor)
    const ankleH = Math.max(0.06, ank.y - toe.y) + TOE;
    const D = hip.y - (floorY + ankleH);
    let ahead: number;
    if (D >= shin) ahead = Math.sqrt(Math.max(0, thigh * thigh - (D - shin) * (D - shin)));
    else ahead = thigh + Math.sqrt(Math.max(0, shin * shin - D * D)) * 0.6;
    const side = new T.Vector3(fwd.z, 0, -fwd.x).multiplyScalar(sg);
    // across: as the clip had it, a little outside the hip (knees apart as a seated man's are)
    const across = Math.max(0.02, ank.clone().sub(hip).dot(side)) * 0.5 + 0.03;
    const want = hip.clone().add(fwd.clone().multiplyScalar(ahead)).add(side.clone().multiplyScalar(across));
    want.y = floorY + ankleH;
    a.reachFoot(S === "Left" ? "L" : "R", want, w, fwd.clone().add(new T.Vector3(0, 0.6, 0)).normalize());
    // the foot flat: turned about his left-right line until the toe joint is down on the floor
    a.root.updateMatrixWorld(true);
    const fb = a.bone(`${S}Foot`), A2 = P(`${S}Foot`), T2 = P(`${S}ToeBase`);
    if (fb && A2 && T2) {
      const len = A2.distanceTo(T2);
      const drop = Math.asin(clampTo((T2.y - (floorY + TOE)) / Math.max(len, 0.05), -1, 1));
      const axis = new T.Vector3(fwd.z, 0, -fwd.x);
      const wq = new T.Quaternion(); fb.getWorldQuaternion(wq);
      const pq = new T.Quaternion(); fb.parent!.getWorldQuaternion(pq);
      // + about (fwd.z, 0, -fwd.x) tips the toe down
      const r = new T.Quaternion().setFromAxisAngle(axis, drop * w);
      fb.quaternion.copy(pq.invert().multiply(r.multiply(wq)));
      fb.updateMatrixWorld(true);
    }
  }
}

/** A mark this far under the floor is a man sat on the ground (the seated clip's chair is under it). */
export const ON_THE_GROUND = -0.2;
/** Holds that leave his hands where they are. */
export const HANDS_FREE: ReadonlySet<PoseHold> = new Set<PoseHold>(["stand", "fold-arms", "nod", "head-shake", "head-down", "lean-in", "lean-back", "laugh", "sigh", "talk-head", "bear-open", "bear-low", "bear-hard", "bear-shy", "tip-left", "tip-right", "uneven-left", "uneven-right", "weight-left", "weight-right"]);
/**
 * SAT ON THE GROUND, his knees up: each forearm lies over its own knee, the hands hang in front of his shins. After the
 * legs are laid out (seatedLegs). His folded arms do this too: folded over a bent chest the fingers came out through his
 * shirt (25 Dec 2026).
 */
export function kneeRest(a: CutsceneActor, c: PoseCtx, w: number) {
  if (w <= 0) return;
  a.root.updateMatrixWorld(true);
  for (const h of ["L", "R"] as const) {
    const b = a.bone(h === "L" ? "LeftLeg" : "RightLeg"), s = h === "L" ? 1 : -1;
    if (!b) continue;
    const k = toActor(c, new c.T.Vector3().setFromMatrixPosition(b.matrixWorld)), d = liveDrift(c.t, (c.seed ?? 0) + (h === "L" ? 0.3 : 0.47), FLUID_ON.on ? 0.5 : 0);
    a.reach(h, actorPoint(c.T, c, k[0] * 0.55 + d[0], k[1] + 0.11, k[2] + 0.08 + d[2]), actorDir(c.T, c, -0.35 * s, -0.55, 0.75), actorDir(c.T, c, 0, -0.8, -0.6), w, actorDir(c.T, c, 0.9 * s, -0.35, -0.3));
    a.hand(h, "relax", w);
  }
}

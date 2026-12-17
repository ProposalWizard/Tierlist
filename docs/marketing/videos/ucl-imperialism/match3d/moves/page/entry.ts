/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * MOVES PAGE — draws one moment track (moves/generate.mts) in look H, the game's own 3D football world
 * (lib/star/play3d/scene.ts people and clips + lib/star/style3d/real/play3dH.ts stadium), frame by frame.
 *
 * The game's scene picks a clip per man from what its World says he is doing. A moment needs more than that
 * (a named clip at a named time: a bicycle kick, a red card, a hug), so this page is the glue: the World is never
 * simulated; before every draw each man's pose is set straight from the track (clip, clip time, an optional
 * blend from the clip before, his root in 3D and his turn). No game file is changed.
 *
 *   window.__track = <track json>   then   await window.__moves.boot()   then   await window.__moves.frame(i)
 *   ?measure=1: no track; window.__moves.measure() returns every clip's joints over time (moves/clipdb.mjs)
 */
import { createPlay3DScene } from "@/lib/star/play3d/scene";
import { play3dH } from "@/lib/star/style3d/real/play3dH";
import { World } from "@/lib/star/play3d/world";
import { makePlayer } from "@/lib/star/play3d/player";
import { addClips } from "@/lib/star/three3d/footballAnims";
import { dressPerson3d } from "@/lib/star/people3d";
import { likenessLook } from "@/lib/star/people/likeness";
import { withMeshopt } from "@/lib/star/three3d/meshopt";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const CX = 34;
const W = window as any;
const stage = () => document.getElementById("stage")!;
const yawOf = (facing: number) => Math.PI / 2 - facing;
/** pitch metres (x across, y out from the goal at y = 0, z up) → three (X = x − CX, Y up, Z = y) */
const P3 = (p: number[]) => [p[0] - CX, p[2], p[1]];

const JOINTS = ["Hips", "Spine02", "Head", "LeftUpLeg", "RightUpLeg", "LeftLeg", "RightLeg", "LeftFoot", "RightFoot", "LeftToeBase", "RightToeBase",
  "LeftArm", "RightArm", "LeftForeArm", "RightForeArm", "LeftHand", "RightHand"];

async function build(track: any) {
  const skills = { overall: 80, pace: 80, power: 80, technique: 80 };
  const men: any[] = track.men;
  const f0 = track.frames[0];
  const at0 = new Map<string, any>(f0.men.map((m: any) => [m.id, m]));
  const players = men.map((m) => {
    const s = at0.get(m.id) ?? { x: 34, y: 50 };
    return makePlayer({ id: m.pid ?? m.id, x: s.x, y: s.y, skills, team: m.team === "ref" ? 2 : m.team === "def" ? 1 : 0, keeper: !!m.keeper, name: m.name });
  });
  const world = new World({ seed: 1, players, rules: { id: "moves", finished: () => false } as any });
  (world as any).advance = () => { /* the track says everything */ };
  const people: Record<string, any> = {};
  // the likeness hook: a man with data/likeness.json words gets the game's own look for them (lib/star/people/likeness.ts:
  // head, modelled hair, beard, skin), worked out in the scene; without them, the plain look lib.mjs gave him
  men.forEach((m, i) => { people[players[i].id] = { skin: m.look.skin, hair: m.look.hair, hairStyle: "short", kit: m.kit, likeness: m.look.likeness ?? undefined }; });
  const h = await play3dH(world, { tod: track.tod ?? "night", colours: { home: track.crowd ?? track.kits?.att?.shirt ?? "#ffffff", home2: track.kits?.att?.shorts ?? "#111111", away: track.crowdAway ?? track.kits?.def?.shirt ?? "#1d4ed8" } as any, focus: { x: 0, z: 30 } });
  const loader: any = new GLTFLoader();
  await withMeshopt(loader);
  const extra: any = track.extraClips ? await new Promise((res, rej) => loader.load(track.extraClips, res, undefined, rej)).catch((e) => { console.error("extra clips", e); return null; }) : null;

  for (const fr of track.frames) fr.byId = Object.fromEntries(fr.men.map((m: any) => [m.id, m]));
  let cur: any = f0;
  let built: any = null;
  const byPid = new Map<string, any>();
  /** Put every man exactly where the track says, playing exactly what it says. */
  const pose = () => {
    if (!built) return;
    const fr = cur;
    for (const b of built.bodies) {
      const m = byPid.get(b.who.id);
      if (!m) continue;
      const s = fr.byId[m.id];
      const p = b.p;
      if (!s) { p.root.visible = false; continue; }
      p.root.visible = true;
      for (const k in p.actions) { const a = p.actions[k]; a.stopFading(); a.stopWarping(); a.setEffectiveWeight(0); }
      const put = (clip: string, t: number, w: number) => {
        const a = p.actions[clip] ?? p.actions.idle;
        if (!a) return;
        a.enabled = true; a.paused = false; a.setEffectiveTimeScale(1); a.setEffectiveWeight(w);
        const d = a.getClip().duration;
        a.time = Math.max(0, Math.min(d - 1e-4, t));
      };
      const bw = s.blend ? Math.max(0, Math.min(1, s.blend.w)) : 0;
      put(s.clip, s.clipT, 1 - bw);
      if (s.blend && bw > 0) put(s.blend.clip, s.blend.clipT, bw);
      p.mixer.update(0);
      const r = P3([s.rx ?? s.x, s.ry ?? s.y, s.rz ?? 0]);
      p.root.position.set(r[0], r[1], r[2]);
      p.root.rotation.set(0, yawOf(s.facing), 0);
      const sx = Math.abs(p.root.scale.x) || 1;
      p.root.scale.x = s.mirror ? -sx : sx;
      // the referee's card, in his raised hand while the track says so
      if (s.card || p.__card) {
        if (!p.__card) {
          const T = built.THREE;
          const hand = p.root.getObjectByName("RightHand") ?? p.root.getObjectByName("mixamorigRightHand");
          const mesh = new T.Mesh(new T.BoxGeometry(0.075, 0.105, 0.004), new T.MeshBasicMaterial({ color: 0xe11d2a }));
          const ws = new T.Vector3(); hand?.getWorldScale(ws);
          mesh.scale.setScalar(1 / Math.max(1e-3, ws.y || 1));
          mesh.position.set(0, 0.11 / Math.max(1e-3, ws.y || 1), 0.02 / Math.max(1e-3, ws.y || 1));
          (hand ?? p.root).add(mesh);
          p.__card = mesh;
        }
        p.__card.visible = !!s.card;
        if (s.card === "yellow") p.__card.material.color.set(0xf5d90a); else p.__card.material.color.set(0xe11d2a);
      }
    }
  };
  const lookOf = (m: any) => {
    if (m.look.likeness) {
      const l = likenessLook(m.look.likeness, m.pid ?? m.id, { meshes: true, shapes: true });
      return { skin: l.skin, hair: l.hair, kit: m.kit, number: null, hairCut: l.hairCut, browDark: l.browDark, hairMesh: l.hairMesh };
    }
    return { skin: m.look.skin, hair: m.look.hair, kit: m.kit, number: null, hairCut: m.look.hairCut, grey: m.look.grey };
  };
  const ownLook = (m: any) => !!(m.look.hairCut || m.look.grey || m.look.likeness);
  const ctrl = await createPlay3DScene(stage(), world, { kit: track.kits?.att, oppKit: track.kits?.def, keeperKit: track.kits?.gk, people } as any, {
    camera: "chase", bare: true, sharp: true, quality: track.tier ?? "high",
    rig: () => {
      // cam3: three coords (the director's shots); cam: pitch coords; else a plain broadcast view of the ball
      const b = cur.ball ?? { x: 34, y: 30, z: 0 };
      const c = cur.cam3 ?? cur.cam ?? { pos: [b.x * 0.5 + 17 - 52, b.y + 10, 24], at: [b.x, b.y - 4, 0], fov: 34 };
      const pos = cur.cam3 ? c.pos : P3(c.pos), look = cur.cam3 ? c.at : P3(c.at);
      return { pos: pos as any, look: look as any, heading: Math.atan2(look[2] - pos[2], look[0] - pos[0]), fov: c.fov, own: true };
    },
    draw: (r: any, s: any, c: any) => { pose(); h.opts.draw(r, s, c); },
    onBuilt: (ctx: any) => {
      built = ctx;
      h.opts.onBuilt(ctx);
      ctx.bodies.forEach((b: any, i: number) => {
        const m = men[players.indexOf(b.who)];
        if (!m) return;
        byPid.set(b.who.id, m);
        if (extra) addClips(ctx.THREE, b.p, extra);
        if (ownLook(m)) dressPerson3d(ctx.THREE, b.p, lookOf(m) as any);
        void i;
      });
    },
    onFrame: (dt: number) => h.frame(dt),
  } as any);
  for (let i = 0; i < 900 && !h.ready(); i++) await new Promise((r) => setTimeout(r, 100));
  W.__play3d?.stepper?.freeze?.();
  // look H dresses everyone again when it lands (dressPeople): our own cut goes back on after it
  for (const b of built.bodies) { const m = byPid.get(b.who.id); if (m && ownLook(m)) dressPerson3d(built.THREE, b.p, lookOf(m) as any); }
  const missing = new Set<string>();
  for (const fr of track.frames) for (const s of fr.men) if (!built.bodies[0].p.actions[s.clip]) missing.add(s.clip);
  return {
    built, ctrl, missing: [...missing],
    /** Draw frame i of the track. */
    async frame(i: number) {
      const fr = track.frames[i];
      cur = fr;
      const b = fr.ball;
      Object.assign(world.ball, { x: b.x, y: b.y, z: b.z, vx: b.vx ?? 0, vy: b.vy ?? 0, vz: b.vz ?? 0, inNet: !!b.inNet });
      for (const pl of players) { const m = byPid.get(pl.id); const s = m && fr.byId[m.id]; if (s) { pl.x = s.x; pl.y = s.y; pl.facing = s.facing; pl.vx = 0; pl.vy = 0; } }
      W.__play3d.stepper.step(1 / (track.fps ?? 15), true);
    },
  };
}

/** Every clip on one body: joints (pitch frame, root at 0, facing +y) sampled at 30 Hz. */
async function measure(extraUrl?: string) {
  const track = {
    fps: 30, extraClips: extraUrl, kits: {}, tod: "night", tier: "low",
    men: [{ id: "m", pid: "m", team: "att", name: "m", kit: { shirt: "#ffffff", trim: "#111111" }, look: { skin: "#c68642", hair: "#111111" } }],
    frames: [{ t: 0, men: [{ id: "m", x: 34, y: 50, facing: Math.PI / 2, clip: "idle", clipT: 0 }], ball: { x: 0, y: 0, z: 0 } }],
  };
  const s = await build(track);
  const T = s.built.THREE;
  const b = s.built.bodies[0];
  const p = b.p;
  p.root.position.set(0, 0, 0); p.root.rotation.set(0, 0, 0);
  const out: any = { bones: Object.keys(p.bones), clips: {} };
  const v = new T.Vector3();
  for (const name of Object.keys(p.actions)) {
    const a = p.actions[name];
    const d = a.getClip().duration;
    const n = Math.max(2, Math.round(d * 30) + 1);
    const rows: number[][][] = [];
    for (let i = 0; i < n; i++) {
      for (const k in p.actions) p.actions[k].setEffectiveWeight(0);
      a.enabled = true; a.setEffectiveWeight(1); a.time = Math.min(d - 1e-4, i / 30);
      p.mixer.update(0);
      p.root.updateMatrixWorld(true);
      rows.push(JOINTS.map((j) => { const bn = p.bones[j]; if (!bn) return [0, 0, 0]; bn.getWorldPosition(v); return [+(v.x).toFixed(3), +(v.z).toFixed(3), +(v.y).toFixed(3)]; }));
    }
    out.clips[name] = { d: +d.toFixed(3), joints: rows };
  }
  out.joints = JOINTS;
  return out;
}

W.__moves = {
  async boot() { const s = await build(W.__track); W.__movesScene = s; W.__movesReady = true; return { missing: s.missing }; },
  frame: (i: number) => W.__movesScene.frame(i),
  measure,
};

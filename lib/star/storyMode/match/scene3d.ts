/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE CAGE AND THE GARAGES, IN THE MATCH. They are the talking scenes' own places (cutscene/storyOutCage.ts and
 * storyOutStreet.ts), built by the same code and moved so that their goal is the match's goal: one place, not two.
 *
 * What the match does to them: turns them to face its camera; leaves out what stands between that camera and you (the
 * cage's near fence, the yard's back wall) and what it can never see; paints the garages' chalk goal at the real
 * goal's size, because the match's goal is 7.32 by 2.44 and never changes.
 */
import { CAGE, STREET } from "../../cutscene/presets/storyLocationsOut";
import { MOODS } from "../../cutscene/presets/moods";
import { buildCage } from "../../cutscene/storyOutCage";
import { cv, paintMat, rand, tex, Bag, type P3 } from "../../cutscene/storyOutKit";
import { Stage } from "../../cutscene/storyOutStage";
import { buildStreet } from "../../cutscene/storyOutStreet";
import type { GroundBuild, PlaceLive, PlaceSpec, StoryArena } from "./ground";
import { plainKit } from "./ground3d";

interface Place {
  build(S: Stage): void;
  /** The middle of its goal, on the ground, and whether it faces the other way (−z). */
  goal: [number, number]; about: boolean;
  /** Not here: a piece whose middle is at (x, y, z) of the place's own metres. */
  drop(x: number, y: number, z: number, mesh: string): boolean;
  /** Lights kept, in the order it makes them; each one's strength here. */
  lights: number[];
}
const G = STREET.garages, GX = (G.x0 + G.x1) / 2;
const PLACES: Record<"cage" | "garages", Place> = {
  cage: {
    build: buildCage, goal: [CAGE.goal, CAGE.z0], about: false, lights: [1, 1, 1],
    drop: (_x, y, z, mesh) => mesh !== "ground" && (z > CAGE.z1 - 0.3 || (z < -60 && y < 0.1)),
  },
  garages: {
    build: buildStreet, goal: [GX, G.z], about: true, lights: [0.5, 1.5, 0],
    // the yard's walls round you, the chalk of the boys' own goal, the street beyond the houses' backs
    drop: (x, _y, z, mesh) => mesh !== "ground" && (z < -16.5 || (x > 2.36 && x < 2.6 && z < -10) || (mesh === "wire" && z < G.z + 0.05) || z > 13 || x < -34),
  },
};

/** The same triangles without the ones that are not here. */
function trim(m: any, drop: Place["drop"]): void {
  const g = m.geometry, p = g?.attributes?.position; if (!p || m.isInstancedMesh || !/Lambert|Standard|Basic|Toon|Phong/.test(m.material?.type ?? "")) return;
  const n = g.index ? g.index.count : p.count, at = (i: number) => (g.index ? g.index.getX(i) : i), keep: number[] = [];
  for (let i = 0; i < n; i += 3) {
    const a = at(i), b = at(i + 1), c = at(i + 2);
    if (!drop((p.getX(a) + p.getX(b) + p.getX(c)) / 3, (p.getY(a) + p.getY(b) + p.getY(c)) / 3, (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3, m.name)) keep.push(a, b, c);
  }
  if (keep.length < n) g.setIndex(keep);
}

/** The goal two boys chalked on the garages, at the size of a real one; gone over every year since. */
function chalkGoal(): HTMLCanvasElement {
  const W = 1024, H = 360, [c, g] = cv(W, H), r = rand(71), M = W / 8.4, X = (m: number) => W / 2 + m * M, Y = (m: number) => H - m * M;
  const chalk = (pts: [number, number][], wide: number, k: number) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = pts[i], [p, q] = pts[i + 1], n = Math.ceil((Math.hypot(p - a, q - b) * M) / 1.6);
      for (let j = 0; j < n; j++) { const t = j / n, x = X(a + (p - a) * t), y = Y(b + (q - b) * t); for (let z = 0; z < 4; z++) { g.fillStyle = `rgba(238,240,232,${k * (0.3 + r() * 0.7)})`; g.fillRect(x + (r() - 0.5) * wide, y + (r() - 0.5) * wide, 1 + r() * 2, 1 + r() * 2); } }
    }
  };
  const h = 3.68, top = 2.45;
  for (const [dx, dy, wd, k] of [[0, 0, 13, 0.95], [0.04, 0.04, 9, 0.6], [-0.05, 0.02, 7, 0.45]] as number[][]) chalk([[-h + dx, 0], [-h - 0.03 + dx, 1.3], [-h + 0.02 + dx, top + dy], [-1, top - 0.04 + dy], [h + dx, top + 0.03 + dy], [h + 0.04 + dx, 1.2], [h - 0.01 + dx, 0]], wd, k);
  // a net, given up on half way
  for (let i = 0; i < 9; i++) chalk([[-h + 0.14 + i * 0.26, top - 0.1], [-h + 0.02 + i * 0.16, 0.9 + i * 0.15]], 3, 0.3);
  for (let i = 0; i < 5; i++) chalk([[-h + 0.06, top - 0.34 - i * 0.3], [-h + 1.6 - i * 0.26, top - 0.34 - i * 0.22]], 3, 0.3);
  // ten years of balls
  for (let i = 0; i < 60; i++) { const x = X(-3.6 + r() * 7.2), y = Y(0.15 + Math.pow(r(), 1.4) * 2.2), q = 0.11 * M * (0.85 + r() * 0.3); g.fillStyle = `rgba(28,24,22,${0.1 + r() * 0.16})`; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); }
  g.globalCompositeOperation = "destination-out"; for (let i = 0; i < 1100; i++) { g.fillStyle = `rgba(0,0,0,${0.1 + r() * 0.4})`; g.fillRect(r() * W, r() * H, 1 + r() * 6, 1 + r() * 2); }
  return c;
}

export async function buildScene(g: PlaceSpec, live: PlaceLive, o: GroundBuild): Promise<StoryArena> {
  const { T, tier } = o, id = g.id as "cage" | "garages", P = PLACES[id], kit = plainKit(T), night = MOODS["street-night"];
  const S = new Stage(T, kit, tier, id === "cage" ? "cage" : "terrace", { shirt: "#f5a818", trim: "#111111", club: "#f5a818", lamps: night.lamps, seed: 7, night: true, options: { frost: g.frost ? 1 : 0, light: 1, marv: 1, van: 0, roof: g.roof ? 1 : 0 } });
  (S as any).mirror = null; // the match draws one picture, not two: the puddles have the painted sky
  let n = 0; const keepLight = S.keepLight.bind(S);
  S.keepLight = ((l: any) => {
    const k = P.lights[n++] ?? 0; if (!k || (tier === "low" && n > 1)) return l; // not in the picture: it costs nothing
    let v = l.intensity; Object.defineProperty(l, "intensity", { get: () => v * k, set: (x: number) => { v = x; } });
    return keepLight(l);
  }) as typeof S.keepLight;
  // the painted floor and its lamps go by the world's metres, so they are told where the place went
  const [gx, gz] = P.goal, s = P.about ? -1 : 1, X = (x: number) => (x - gx) * s, Z = (z: number) => (z - gz) * s;
  const ground = S.ground.bind(S);
  S.ground = ((q: any, ...r: [number, number, number, number]) => {
    const u = q.u.uRect.value, lamp = q.lamp.bind(q); u.set(X(u.x), Z(u.y), u.z * s, u.w * s);
    q.lamp = (i: number, at: P3, ...rest: any[]) => lamp(i, [X(at[0]), at[1], Z(at[2])], ...rest);
    ground(q, ...r);
  }) as typeof S.ground;
  P.build(S);
  if (id === "garages") {
    const b = new Bag(T); b.in({ at: [GX, 0, G.z], rot: [0, Math.PI, 0] }, () => b.panel(8.4, 2.95, 0, 1.475, 0.02, "#ffffff", { cell: [0, 0, 1, 1] }));
    const t = S.keep(tex(T, chalkGoal(), { aniso: 8 })), m = S.keep(paintMat(kit, S.lit, { map: t, transparent: true, side: T.DoubleSide, card: true })); m.depthWrite = false;
    const me = S.add(b.mesh(m, { cast: false, pass: true, name: "chalk", order: 2 })); S.keep(me.geometry);
  }
  const set = S.done(), group = set.group;
  group.traverse((m: any) => { if (m.isMesh) { if (m.name !== "chalk") trim(m, P.drop); m.castShadow = false; } });
  group.position.set(X(0), 0, Z(0)); group.rotation.y = P.about ? Math.PI : 0; group.updateMatrixWorld(true);
  if (typeof window !== "undefined") (window as unknown as { __storyGroundGroup?: unknown }).__storyGroundGroup = group; // the bench counts it
  const controls = group.userData.controls;
  let t = 0, last = 9;
  return {
    group,
    cheer() { /* nobody is watching */ }, setNight() { /* it is always night here */ }, setColours() { /* */ },
    update(dt, ball) {
      t += dt; set.update(t, dt);
      // the boards and the wire shake when it hits them
      if (id === "cage" && ball && last > 0.35 && ball.y <= 0.35) controls?.call("rattle", { at: [ball.x + gx, Math.max(0.1, ball.z), gz], k: 1 });
      if (ball) last = ball.y;
    },
    camera(camera) {
      if (live.shot !== "wide" || !live.wide) return;
      const w = live.wide; camera.position.set(...w.at); camera.up.set(0, 1, 0); camera.lookAt(...w.to);
      camera.fov = camera.aspect < 0.8 ? w.fov[0] : w.fov[1]; camera.near = 0.25; camera.far = 700; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    },
    dispose() { set.dispose(); group.removeFromParent(); },
  };
}

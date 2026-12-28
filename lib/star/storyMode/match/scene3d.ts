/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE CAGE AND THE GARAGES, IN THE MATCH. They are the talking scenes' own places (cutscene/storyOutCage.ts and
 * storyOutStreet.ts), built by the same code and moved so that their goal is the match's goal: one place, not two.
 *
 * What the match does to them: turns them to face its camera; leaves out what stands between that camera and you (the
 * cage's near fence, the yard's back wall) and what it can never see. The garages' chalk goal is
 * already the match's size there (7.32 by 2.44, which never changes).
 */
import { CAGE, STREET } from "../../cutscene/presets/storyLocationsOut";
import { MOODS } from "../../cutscene/presets/moods";
import { buildCage } from "../../cutscene/storyOutCage";
import type { P3 } from "../../cutscene/storyOutKit";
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
const G = STREET.garages, GX = G.goal;
const PLACES: Record<"cage" | "garages", Place> = {
  cage: {
    build: buildCage, goal: [CAGE.goal, CAGE.z0], about: false, lights: [1, 1, 1],
    drop: (_x, y, z, mesh) => mesh !== "ground" && (z > CAGE.z1 - 0.3 || (z < -60 && y < 0.1)),
  },
  garages: {
    build: buildStreet, goal: [GX, G.z], about: true, lights: [0.5, 1.5, 0],
    // the yard's walls round you, the street beyond the houses' backs
    drop: (x, _y, z, mesh) => mesh !== "ground" && (z < -16.5 || (x > 2.36 && x < 2.6 && z < -10) || z > 13 || x < -34),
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
  const set = S.done(), group = set.group;
  group.traverse((m: any) => { if (m.isMesh) { trim(m, P.drop); m.castShadow = false; } });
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

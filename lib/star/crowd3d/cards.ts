/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE FAR CROWD: CARDS BAKED FROM THE REAL PEOPLE (Tier B; docs/plans/CROWD.md).
 *
 * Once, when a scene opens, a few crowd people (./people.ts, the same builder as the near ones) are photographed
 * into one picture: each look, in each of its poses (stood or sat, still, hands apart, hands together), from
 * several sides. Every far spot then draws a card cut from that picture, turned to face the camera, showing the
 * side of the person the camera sees. Hundreds of cards are ONE instanced mesh: one draw, two triangles each.
 * The cards clap and bob by switching between the baked frames on the chip (no work per frame on the phone's
 * processor beyond one number). A thin dark edge is drawn round each figure (Style A's ink line).
 *
 * The picture is made on the scene's own renderer (no second WebGL context) and kept on the chip; its memory is
 * atlasBytes (./cast.ts), counted in the scene's cost.
 */
import type * as THREE from "three";
import type { Person3D } from "../people3d";
import { atlasLayout, angleIndex, cardAngles, type CardSide, type CrowdMember, type CrowdPose, type CrowdSpot } from "./cast";
import { poseAt, clapMoments, raiseArms } from "./people";

type Three = typeof import("three");

/** The frames baked per pose: still, hands apart, hands together (cards: 0 still; 1 and 2 the clap). */
export const CARD_FRAMES = 3;
/** The card's size in metres (a man with his arms up fits; the picture's cell is the same 1 : 2). */
export const CARD_W = 1.1, CARD_H = 2.2;

export interface CardLook {
  /** The person to photograph (posed and turned by the baker; taken out of the bake scene after). */
  p: Person3D;
}

export interface CardBake {
  texture: THREE.Texture;
  w: number; h: number; cols: number; rows: number; cw: number; ch: number;
  angles: { a0: number; step: number; n: number };
  /** Looks baked, by pose (the first cell of look v in pose k: base[k][v]). */
  base: Record<CrowdPose, number[]>;
  /** Where a seated look's hips are, from his feet's spot (metres, his own frame): the chair goes under them. */
  seat: { y: number; z: number } | null;
  /** The first of the two arms-up frames (0: none were taken). */
  up: number;
  bytes: number;
  ms: number;
  dispose(): void;
}

/**
 * Photograph `looks` (one array per pose) into one picture. `cell`: a cell's width in pixels.
 * `side`: "full" from every side (eight angles); "front" or "back": that half only (five, side to side).
 */
export function bakeCards(T: Three, renderer: THREE.WebGLRenderer, looks: Partial<Record<CrowdPose, CardLook[]>>, o: { cell: number; side: CardSide; up?: boolean }): CardBake {
  const t0 = performance.now();
  // a crowd that will erupt (CrowdOptions.beats) has two more frames: both arms up, and half way down
  const FR = CARD_FRAMES + (o.up ? 2 : 0);
  const angles = cardAngles(o.side);
  const poses = (Object.keys(looks) as CrowdPose[]).filter((k) => looks[k]?.length);
  const total = poses.reduce((s, k) => s + looks[k]!.length, 0) * FR * angles.n;
  const L = atlasLayout(total, o.cell);
  const rt = new T.WebGLRenderTarget(L.w, L.h, { samples: 4, colorSpace: T.SRGBColorSpace, depthBuffer: true });
  // mip levels (a far card samples a smaller picture: no shimmer); made after each cell, a small job on the chip
  rt.texture.generateMipmaps = true;
  rt.texture.minFilter = T.LinearMipmapLinearFilter;
  rt.texture.magFilter = T.LinearFilter;

  // a plain studio light, like the scenes' own (a high key from the front left, a soft sky): the cards are drawn
  // unlit and take the scene's brightness from a number (makeCards' `light`)
  const scene = new T.Scene();
  scene.add(new T.HemisphereLight(0xdfe6ff, 0x2a2420, 1.25));
  const key = new T.DirectionalLight(0xffffff, 2.2);
  key.position.set(-1.5, 3, 4);
  scene.add(key, key.target);
  const cam = new T.OrthographicCamera(-CARD_W / 2, CARD_W / 2, CARD_H, 0, 0.1, 20);
  cam.position.set(0, 0, 6);
  cam.lookAt(0, 0, 0);
  cam.position.y = 0; cam.updateMatrixWorld(true);

  const prevTarget = renderer.getRenderTarget();
  const prevAuto = renderer.autoClear;
  const prevColor = new T.Color(); renderer.getClearColor(prevColor);
  const prevAlpha = renderer.getClearAlpha();
  const prevShadow = renderer.shadowMap.enabled;
  renderer.shadowMap.enabled = false;
  renderer.setRenderTarget(rt);
  renderer.setClearColor(0x000000, 0);
  renderer.clear(true, true, true);
  renderer.autoClear = false;

  const base: Record<CrowdPose, number[]> = { stand: [], sit: [] };
  let seat: CardBake["seat"] = null;
  let cell = 0;
  const v = new T.Vector3();
  for (const pose of poses) {
    for (const look of looks[pose]!) {
      base[pose].push(cell);
      const p = look.p;
      scene.add(p.root);
      p.root.position.set(0, 0, 0);
      const clap = pose === "sit" ? "sitclap" : "applause";
      const still = pose === "sit" ? "sitidle" : "idle";
      const [apart, shut] = clapMoments(T, p, clap);
      const frames: [string, number, number?][] = [[still, 0.35], [clap, apart], [clap, shut]];
      if (o.up) frames.push([still, 0.35, 1], [still, 0.35, 0.25]);
      for (const [clip, t, arms] of frames) {
        poseAt(p, clip, t);
        if (arms !== undefined) raiseArms(T, p, arms, 1);
        if (pose === "sit" && !seat && clip === still) {
          // the chair's seat: just under the thighs, between the hips and the knees
          const hips = p.bones.Hips; const knee = p.bones.LeftLeg;
          if (hips && knee) {
            hips.getWorldPosition(v); const hy = v.y, hz = v.z;
            knee.getWorldPosition(v);
            seat = { y: Math.max(0.3, Math.min(hy, v.y) - 0.1), z: hz };
          }
        }
        for (let a = 0; a < angles.n; a++) {
          // the camera at angle A from his front: turn him by -A (the camera stays on +z)
          p.root.rotation.y = -((angles.a0 + a * angles.step) * Math.PI) / 180;
          p.root.updateMatrixWorld(true);
          const cx = cell % L.cols, cy = Math.floor(cell / L.cols);
          rt.viewport.set(cx * L.cw, cy * L.ch, L.cw, L.ch);
          rt.scissor.set(cx * L.cw, cy * L.ch, L.cw, L.ch);
          rt.scissorTest = true;
          renderer.setRenderTarget(rt);
          renderer.render(scene, cam);
          cell++;
        }
      }
      p.root.rotation.y = 0;
      scene.remove(p.root);
    }
  }
  rt.scissorTest = false;
  rt.viewport.set(0, 0, L.w, L.h);
  // One clean-up pass into the picture the cards use: a lone bright pixel (a seam or a sheen the bake caught in
  // a single pixel) takes its neighbours' colour; magnified, those pixels read as white specks on a coat.
  const out = new T.WebGLRenderTarget(L.w, L.h, { colorSpace: T.SRGBColorSpace, depthBuffer: false });
  out.texture.generateMipmaps = true;
  out.texture.minFilter = T.LinearMipmapLinearFilter;
  out.texture.magFilter = T.LinearFilter;
  const pass = new T.ShaderMaterial({
    uniforms: { uSrc: { value: rt.texture }, uTexel: { value: new T.Vector2(1 / L.w, 1 / L.h) } },
    vertexShader: "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: DESPECKLE, blending: T.NoBlending, depthTest: false, depthWrite: false,
  });
  const tri = new T.BufferGeometry();
  tri.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const quadMesh = new T.Mesh(tri, pass);
  quadMesh.frustumCulled = false;
  const flat = new T.Scene();
  flat.add(quadMesh);
  renderer.setRenderTarget(out);
  renderer.clear(true, false, false);
  renderer.render(flat, cam);
  tri.dispose(); pass.dispose(); rt.dispose();
  renderer.setRenderTarget(prevTarget);
  renderer.autoClear = prevAuto;
  renderer.setClearColor(prevColor, prevAlpha);
  renderer.shadowMap.enabled = prevShadow;
  return {
    texture: out.texture, w: L.w, h: L.h, cols: L.cols, rows: L.rows, cw: L.cw, ch: L.ch, angles, base, seat, up: o.up ? CARD_FRAMES : 0,
    bytes: Math.round(L.w * L.h * 4 * 4 / 3), ms: Math.round(performance.now() - t0),
    dispose: () => out.dispose(),
  };
}

const DESPECKLE = /* glsl */ `
uniform sampler2D uSrc;
uniform vec2 uTexel;
void main() {
  vec2 uv = gl_FragCoord.xy * uTexel;
  vec4 c = texture2D(uSrc, uv);
  vec4 s = texture2D(uSrc, uv + vec2(uTexel.x, 0.0)) + texture2D(uSrc, uv - vec2(uTexel.x, 0.0))
         + texture2D(uSrc, uv + vec2(0.0, uTexel.y)) + texture2D(uSrc, uv - vec2(0.0, uTexel.y));
  vec3 own = c.rgb / max(c.a, 1e-3), around = s.rgb / max(s.a, 1e-3);
  float lo = dot(own, vec3(0.3, 0.59, 0.11)), la = dot(around, vec3(0.3, 0.59, 0.11));
  float speck = step(0.5, c.a) * step(2.0, s.a) * step(la * 1.6 + 0.03, lo);
  gl_FragColor = vec4(mix(c.rgb, around * c.a, speck), c.a);
}`;

const VERT = /* glsl */ `
attribute vec4 iSpot;   // x, y, z, facing
attribute vec4 iLook;   // first cell of the look, phase, flip (+1 / -1), shade
attribute float iRate;
attribute float iHide;
uniform float uTime;
uniform vec4 uAng;      // a0 (deg), step (deg), n, 0
uniform vec4 uMood;     // frame A, frame B, claps a second, bob (m)
uniform vec4 uGrid;     // cols, atlas w, atlas h, cell w
uniform float uCellH;
uniform vec2 uSize;
uniform float uNear;
uniform vec4 uBeats;    // up to three moments the crowd erupts (s, -1 none), how high it leaps (m)
uniform float uUp;      // the first arms-up frame, 0 none
varying vec2 vUv;
varying vec4 vBox;
varying float vShade;
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
void main() {
  vec3 base = iSpot.xyz;
  vec2 toCam = cameraPosition.xz - base.xz;
  float rel = atan(toCam.x, toCam.y) - iSpot.w;
  float deg = degrees(rel) * iLook.z;
  deg = mod(deg + 180.0, 360.0) - 180.0;
  float n = uAng.z;
  float mid = uAng.x + uAng.y * (n - 1.0) * 0.5;
  float dm = mod(deg - mid + 180.0, 360.0) - 180.0;
  float ai = n > 7.5 ? mod(floor((deg - uAng.x) / uAng.y + 0.5) + n, n) : clamp(floor((dm + mid - uAng.x) / uAng.y + 0.5), 0.0, n - 1.0);
  float k = fract(uTime * uMood.z * iRate + iLook.y);
  float frame = k < 0.5 ? uMood.x : uMood.y;
  // an eruption (cast.ts erupt says the same)
  float lift = 0.0, on = 0.0;
  for (int i = 0; i < 3; i++) {
    float b = i == 0 ? uBeats.x : i == 1 ? uBeats.y : uBeats.z;
    float a = uTime - b - iLook.y * 0.3;
    if (b >= 0.0 && a > 0.0 && a < 2.6) { lift = max(lift, max(0.0, sin(a * 11.0)) * exp(-a * 0.8)); on = 1.0; }
  }
  if (uUp > 0.5 && on > 0.5 && fract(iLook.y * 7.0) > 0.22) frame = uUp + (lift > 0.35 ? 0.0 : 1.0);
  float cell = iLook.x + frame * n + ai;
  float cx = mod(cell, uGrid.x), cy = floor(cell / uGrid.x);
  vec2 len = vec2(length(toCam), 0.0);
  vec2 dir = toCam / max(len.x, 1e-4);
  vec3 right = vec3(dir.y, 0.0, -dir.x);
  float bob = uMood.w * max(0.0, sin(6.2831853 * (uTime * uMood.z * iRate + iLook.y))) + lift * uBeats.w;
  vec3 p = base + right * (position.x * uSize.x) + vec3(0.0, position.y * uSize.y + bob, 0.0);
  float u = iLook.z < 0.0 ? 1.0 - uv.x : uv.x;
  vUv = vec2((cx + u) * uGrid.w / uGrid.y, (cy + uv.y) * uCellH / uGrid.z);
  vBox = vec4(cx * uGrid.w / uGrid.y, cy * uCellH / uGrid.z, (cx + 1.0) * uGrid.w / uGrid.y, (cy + 1.0) * uCellH / uGrid.z);
  vShade = iLook.w;
  vec4 mvPosition = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  // too near the lens to be a card (a blurry giant), or left out of this shot: not drawn
  if (length(cameraPosition - base) < uNear || iHide > 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  #include <logdepthbuf_vertex>
  #include <fog_vertex>
}`;

const FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uLight;
uniform vec2 uTexel;
uniform float uInk;
varying vec2 vUv;
varying vec4 vBox;
varying float vShade;
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
float aAt(vec2 o) { vec2 q = clamp(vUv + o, vBox.xy + uTexel * 0.5, vBox.zw - uTexel * 0.5); return texture2D(uMap, q).a; }
void main() {
  #include <logdepthbuf_fragment>
  vec4 c = texture2D(uMap, vUv);
  if (c.a < 0.5) discard;
  // the ink line: a figure's own edge (a neighbour outside the figure) drawn dark
  float edge = min(min(aAt(vec2(uTexel.x, 0.0)), aAt(vec2(-uTexel.x, 0.0))), min(aAt(vec2(0.0, uTexel.y)), aAt(vec2(0.0, -uTexel.y))));
  vec3 col = c.rgb / max(c.a, 1e-3) * uLight * vShade;
  col = mix(col, col * 0.25, (1.0 - smoothstep(0.35, 0.6, edge)) * uInk);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

export interface Cards {
  mesh: THREE.Mesh;
  /** The crowd's mood on the cards: which frames they swap between, how fast, how much they bob. */
  setMood(mood: "idle" | "clap" | "cheer"): void;
  /** The moments (s, on tick's clock, three at most) the whole crowd leaps with its arms up, `high` metres. */
  setBeats(beats: readonly number[], high?: number): void;
  /** Each frame: the clock (seconds). */
  tick(t: number): void;
  setLight(k: number): void;
  /** Leave these cards (their indices) out of the picture; the rest drawn. */
  setHidden(which: ReadonlySet<number>): void;
  count: number;
  dispose(): void;
}

/**
 * One instanced mesh of cards, one per far spot. `members[i]` is the person at `spots[i]`; `poseOf` and the
 * bake say which cells he shows. `light`: the scene's brightness on them (1 = as photographed).
 */
export function makeCards(T: Three, bake: CardBake, spots: readonly CrowdSpot[], members: readonly CrowdMember[], o: { light?: number; tint?: string; ink?: number; nearCut?: number; cellOf: (i: number) => number }): Cards {
  const n = spots.length;
  const quad = new T.PlaneGeometry(1, 1);
  quad.translate(0, 0.5, 0);
  const g = new T.InstancedBufferGeometry();
  g.index = quad.index;
  g.setAttribute("position", quad.getAttribute("position"));
  g.setAttribute("uv", quad.getAttribute("uv"));
  const spot = new Float32Array(n * 4), look = new Float32Array(n * 4), rate = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const s = spots[i], m = members[i];
    // a seated card stands where his body is (his hips sit back over the chair), not at his feet: the chair's
    // back must hide his lower back, not his head
    const back = s.pose === "sit" && bake.seat ? bake.seat.z : 0;
    spot.set([s.x + Math.sin(s.yaw) * back, s.y, s.z + Math.cos(s.yaw) * back, s.yaw], i * 4);
    look.set([o.cellOf(i), m.phase, m.flip ? -1 : 1, m.shade], i * 4);
    rate[i] = m.rate;
  }
  g.setAttribute("iSpot", new T.InstancedBufferAttribute(spot, 4));
  g.setAttribute("iLook", new T.InstancedBufferAttribute(look, 4));
  g.setAttribute("iRate", new T.InstancedBufferAttribute(rate, 1));
  const hideA = new T.InstancedBufferAttribute(new Float32Array(n), 1);
  g.setAttribute("iHide", hideA);
  g.instanceCount = n;
  // a box round every spot, for the camera's culling (the cards stand up to CARD_H above their spots)
  g.boundingSphere = new T.Sphere();
  g.boundingBox = new T.Box3();
  for (let i = 0; i < n; i++) { g.boundingBox.expandByPoint(new T.Vector3(spot[i * 4], spot[i * 4 + 1], spot[i * 4 + 2])); g.boundingBox.expandByPoint(new T.Vector3(spot[i * 4], spot[i * 4 + 1] + CARD_H, spot[i * 4 + 2])); }
  g.boundingBox.expandByScalar(CARD_W);
  g.boundingBox.getBoundingSphere(g.boundingSphere);
  const light = new T.Color(o.tint ?? "#ffffff").multiplyScalar(o.light ?? 1);
  const mat = new T.ShaderMaterial({
    uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, {
      uMap: { value: null }, uTime: { value: 0 }, uLight: { value: new T.Vector3(light.r, light.g, light.b) },
      uAng: { value: new T.Vector4(bake.angles.a0, bake.angles.step, bake.angles.n, 0) },
      uMood: { value: new T.Vector4(0, 0, 0.6, 0.015) },
      uGrid: { value: new T.Vector4(bake.cols, bake.w, bake.h, bake.cw) },
      uCellH: { value: bake.ch },
      uSize: { value: new T.Vector2(CARD_W, CARD_H) },
      uTexel: { value: new T.Vector2(1 / bake.w, 1 / bake.h) },
      uInk: { value: o.ink ?? 0.8 },
      uNear: { value: o.nearCut ?? 0 },
      uBeats: { value: new T.Vector4(-1, -1, -1, 0) }, uUp: { value: bake.up },
    }]),
    vertexShader: VERT, fragmentShader: FRAG, fog: true,
  });
  mat.uniforms.uMap.value = bake.texture;
  const mesh = new T.Mesh(g, mat);
  mesh.name = "CrowdCards";
  const MOODS: Record<"idle" | "clap" | "cheer", [number, number, number, number]> = { idle: [0, 0, 0.25, 0.012], clap: [1, 2, 2.2, 0.01], cheer: [1, 2, 2.8, 0.05] };
  return {
    mesh, count: n,
    setMood(m) { (mat.uniforms.uMood.value as THREE.Vector4).set(...MOODS[m]); },
    setBeats(b, high = 0.24) { (mat.uniforms.uBeats.value as THREE.Vector4).set(b[0] ?? -1, b[1] ?? -1, b[2] ?? -1, high); },
    tick(t) { mat.uniforms.uTime.value = t; },
    setLight(k) { (mat.uniforms.uLight.value as THREE.Vector3).set(light.r * k, light.g * k, light.b * k); },
    setHidden(which) {
      const a = hideA.array as Float32Array;
      for (let i = 0; i < n; i++) a[i] = which.has(i) ? 1 : 0;
      hideA.needsUpdate = true;
    },
    dispose() { g.dispose(); quad.dispose(); mat.dispose(); },
  };
}

export { angleIndex };

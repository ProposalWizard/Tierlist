/**
 * lib/gaffers/view/figures.ts — loads the sculpted Gaffers squad (public/gaffers/
 * figures.bin, built by tools/gaffers/) and makes living copies of them.
 * One skinned mesh and one draw each. The shirt takes the team's colours in the
 * shader, so both sides share every byte. Moves are our own motion-capture clips
 * (public/star/anims3d), fitted to the short legs.
 */
import type * as THREE from "three";
import { withMeshopt } from "@/lib/star/three3d/meshopt";

type T3 = typeof THREE;
export interface FigureMeta { n: number; ni: number; tris: number; height: number; hips: number; stripe?: number[]; joints: { n: string; p: number; t: number[]; r: number[] }[]; pos: number[]; nor: number[]; col: number[]; mat: number[]; jo: number[]; we: number[]; idx: number[] }
export interface Kit { shirt: string; trim: string }
export interface Library { geo: Map<string, THREE.BufferGeometry>; meta: Record<string, FigureMeta>; clips: Map<string, THREE.AnimationClip>; fitted: Map<string, THREE.AnimationClip> }
export interface Figure {
  root: THREE.Group; mesh: THREE.SkinnedMesh; bones: Record<string, THREE.Bone>; mixer: THREE.AnimationMixer; mat: THREE.MeshStandardMaterial;
  u: { uKit: { value: THREE.Color }; uTrim: { value: THREE.Color }; uFlash: { value: number }; uFlashCol: { value: THREE.Color }; uRim: { value: THREE.Color }; uGhost: { value: number }; uStripe: { value: THREE.Vector3 } };
  height: number; name: string;
}

const CLIPS_MOCAP = ["idle_relaxed", "jog", "run", "sprint", "dribble_run", "kick_r", "shot_low", "shot_r", "pass_inside", "first_touch", "header_stand", "throw_out", "catch_chest", "frustrated", "dejected", "celebrate_jump", "celebrate_airplane", "celebrate_roar", "celebrate_pump", "celebrate_backflip", "dive_left", "dive_right", "sliding_tackle", "poke_tackle", "knee_slide", "applause", "wave", "talk", "point", "get_up_side", "shuffle_l", "shuffle_r", "volley"];
const CLIPS_FOOTBALL = ["ready_shuffle", "stretch", "juggle", "slump_walk"];

export async function loadLibrary(T: T3, base = "/gaffers/", anims = "/star/anims3d/"): Promise<Library> {
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import("three/examples/jsm/loaders/GLTFLoader.js"), import("three/examples/jsm/libs/meshopt_decoder.module.js")]);
  const loader = await withMeshopt(new GLTFLoader());
  const [meta, bin, mo, fo] = await Promise.all([
    fetch(`${base}figures.json`).then((r) => r.json() as Promise<Record<string, FigureMeta>>),
    fetch(`${base}figures.bin`).then((r) => r.arrayBuffer()),
    loader.loadAsync(`${anims}mocap.glb`), loader.loadAsync(`${anims}football.glb`), MeshoptDecoder.ready,
  ]);
  const src = new Uint8Array(bin), geo = new Map<string, THREE.BufferGeometry>();
  for (const [name, m] of Object.entries(meta)) {
    const get = (o: number[], stride: number) => { const out = new Uint8Array(m.n * stride); MeshoptDecoder.decodeGltfBuffer(out, m.n, stride, src.subarray(o[0], o[0] + o[1]), "ATTRIBUTES", "NONE"); return out.buffer; };
    const g = new T.BufferGeometry(), S = 3.2 / 32767, raw = new Int16Array(get(m.pos, 8)), P = new Float32Array(m.n * 3);
    for (let i = 0; i < m.n; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = raw[i * 4 + k] * S;
    g.setAttribute("position", new T.BufferAttribute(P, 3));
    g.setAttribute("normal", new T.BufferAttribute(new Int8Array(get(m.nor, 4)), 4, true));
    g.setAttribute("aCol", new T.BufferAttribute(new Uint8Array(get(m.col, 4)), 4, true));
    g.setAttribute("aMat", new T.BufferAttribute(new Uint8Array(get(m.mat, 4)), 4, true));
    g.setAttribute("skinIndex", new T.BufferAttribute(new Uint8Array(get(m.jo, 4)), 4));
    g.setAttribute("skinWeight", new T.BufferAttribute(new Uint8Array(get(m.we, 4)), 4, true));
    const ix = new Uint8Array(m.ni * 2); MeshoptDecoder.decodeGltfBuffer(ix, m.ni, 2, src.subarray(m.idx[0], m.idx[0] + m.idx[1]), "TRIANGLES", "NONE");
    g.setIndex(new T.BufferAttribute(new Uint16Array(ix.buffer), 1)); g.computeBoundingSphere(); geo.set(name, g);
  }
  const clips = new Map<string, THREE.AnimationClip>();
  for (const c of mo.animations) if (CLIPS_MOCAP.includes(c.name)) clips.set(c.name, c);
  for (const c of fo.animations) if (CLIPS_FOOTBALL.includes(c.name)) clips.set(c.name, c);
  return { geo, meta, clips, fitted: new Map() };
}

/** A clip cut to a figure's own legs: turns as recorded, hips moved in proportion and kept on the spot. */
export function clipFor(T: T3, lib: Library, figure: string, clip: string): THREE.AnimationClip | undefined {
  const key = `${figure}/${clip}`, had = lib.fitted.get(key); if (had) return had;
  const c = lib.clips.get(clip); if (!c) return undefined;
  const k = lib.meta[figure].hips / 102.659, tracks: THREE.KeyframeTrack[] = [];
  for (const t of c.tracks) {
    const [bone, prop] = t.name.split(".");
    if (prop === "quaternion") { if (bone !== "Armature") tracks.push(t); continue; }
    if (prop !== "position" || bone !== "Hips") continue;
    const v = Float32Array.from(t.values), n = v.length / 3, x0 = v[0], z0 = v[2], x1 = v[(n - 1) * 3], z1 = v[(n - 1) * 3 + 2];
    for (let i = 0; i < n; i++) { const f = n > 1 ? i / (n - 1) : 0; v[i * 3] = (v[i * 3] - x0 - (x1 - x0) * f) * k; v[i * 3 + 1] *= k; v[i * 3 + 2] = (v[i * 3 + 2] - z0 - (z1 - z0) * f) * k; }
    tracks.push(new T.VectorKeyframeTrack(t.name, Array.from(t.times), Array.from(v)));
  }
  const out = new T.AnimationClip(key, c.duration, tracks); lib.fitted.set(key, out); return out;
}

export function figureMaterial(T: T3, kit: Kit): { mat: THREE.MeshStandardMaterial; u: Figure["u"] } {
  const u: Figure["u"] = { uKit: { value: new T.Color(kit.shirt) }, uTrim: { value: new T.Color(kit.trim) }, uFlash: { value: 0 }, uFlashCol: { value: new T.Color("#ffffff") }, uRim: { value: new T.Color("#9fc4ff") }, uGhost: { value: 0 }, uStripe: { value: new T.Vector3(-9, 0, 0) } };
  const mat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, metalness: 0 });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aCol; attribute vec4 aMat; varying vec4 vCol; varying vec2 vMat; varying vec3 vRest;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvCol = aCol; vMat = aMat.xy; vRest = position;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uKit; uniform vec3 uTrim; uniform float uFlash; uniform vec3 uFlashCol; uniform vec3 uRim; uniform float uGhost; uniform vec3 uStripe; varying vec4 vCol; varying vec2 vMat; varying vec3 vRest;")
      .replace("vec4 diffuseColor = vec4( diffuse, opacity );", `
        vec3 paint = pow(vCol.rgb, vec3(2.2)); float kind = floor(vMat.x * 3.0 + 0.5);
        if (kind > 0.5 && kind < 1.5) { float w = fwidth(vRest.y); float st = (1.0 - smoothstep(uStripe.y - w, uStripe.y + w, abs(vRest.y - uStripe.x))) * step(abs(vRest.x), uStripe.z); paint *= mix(uKit, uTrim, st); } else if (kind > 1.5 && kind < 2.5) paint *= uTrim;
        float ao = vCol.a; float skin = step(2.5, kind);
        // Folds go warm and deep, never grey.
        paint *= mix(mix(vec3(0.42, 0.34, 0.50), vec3(0.72, 0.36, 0.30), skin), vec3(1.0), smoothstep(0.1, 0.95, ao));
        vec4 diffuseColor = vec4( paint, opacity );`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(0.92, 0.22, vMat.y);")
      .replace("#include <opaque_fragment>", `
        float fres = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 2.6);
        vec3 upV = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
        outgoingLight += uRim * fres * (0.25 + 0.75 * clamp(dot(normal, upV) * 0.6 + 0.4, 0.0, 1.0)) * (0.35 + 0.65 * ao);
        outgoingLight += diffuseColor.rgb * skin * vec3(0.10, 0.025, 0.01);
        outgoingLight = mix(outgoingLight, uFlashCol * 1.35, uFlash);
        outgoingLight = mix(outgoingLight, uRim * (0.35 + fres * 1.6) + outgoingLight * 0.25, uGhost);
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => "gaffers-figure-1";
  return { mat, u };
}

export function makeFigure(T: T3, lib: Library, name: string, kit: Kit): Figure {
  const m = lib.meta[name], bones: Record<string, THREE.Bone> = {}, list: THREE.Bone[] = [];
  for (const j of m.joints) { const b = new T.Bone(); b.name = j.n; b.position.fromArray(j.t); b.quaternion.set(j.r[0], j.r[1], j.r[2], j.r[3]); bones[j.n] = b; list.push(b); if (j.p >= 0) list[j.p].add(b); }
  const { mat, u } = figureMaterial(T, kit); if (m.stripe) u.uStripe.value.fromArray(m.stripe);
  const mesh = new T.SkinnedMesh(lib.geo.get(name), mat), root = new T.Group();
  mesh.add(list[0]); mesh.updateMatrixWorld(true); mesh.bind(new T.Skeleton(list)); mesh.frustumCulled = false; mesh.castShadow = true;
  root.add(mesh);
  return { root, mesh, bones, mixer: new T.AnimationMixer(mesh), mat, u, height: m.height, name };
}

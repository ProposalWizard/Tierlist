/** One material for the whole club: sixteen surfaces in one stack, and the real things from the shed (tools/club/objects.py) in another; each point says which it wears. */
import * as THREE from "three";
import { asset } from "@/lib/gameAsset";

export interface Shared {
  uSkin: { value: THREE.DataArrayTexture | null }; uBump: { value: THREE.DataArrayTexture | null }; uLeaf: { value: THREE.Texture | null }; uThing: { value: THREE.DataArrayTexture | null }; uThingB: { value: THREE.DataArrayTexture | null };
  uKit1: { value: THREE.Color }; uKit2: { value: THREE.Color }; uNight: { value: number }; uTime: { value: number }; uSun: { value: THREE.Vector3 };
  /** the kind of land (lands.ts): four grasses, switches, dots; how far leaves are dyed; snow lying on things */
  uLand: { value: THREE.Vector3[] }; uDye: { value: number }; uSnow: { value: number };
  /** a colour for pitched roofs, and how much of it: each group of buildings has its own, so you can tell them apart from far off */ uRoof: { value: THREE.Vector4 };
  /** how much floodlight falls on it at night */ uLit: { value: number };
}
export const shared = (): Shared => ({ uSkin: { value: null }, uBump: { value: null }, uLeaf: { value: null }, uThing: { value: null }, uThingB: { value: null }, uKit1: { value: new THREE.Color("#c8322b") }, uKit2: { value: new THREE.Color("#fff4dc") }, uNight: { value: 0 }, uTime: { value: 0 }, uSun: { value: new THREE.Vector3(-0.5, 0.52, 0.6).normalize() }, uLand: { value: Array.from({ length: 6 }, () => new THREE.Vector3()) }, uDye: { value: 0 }, uSnow: { value: 0 }, uRoof: { value: new THREE.Vector4(1, 1, 1, 0) }, uLit: { value: 0.14 } });

const image = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = asset(src); });
async function stack(src: string, srgb: boolean, size: number, cols = 1): Promise<THREE.DataArrayTexture> {
  const im = await image(src), side = im.width / cols, n = Math.round(im.height / side) * cols, S = Math.min(size, side), c = document.createElement("canvas"); c.width = S; c.height = S; const x = c.getContext("2d", { willReadFrequently: true })!, out = new Uint8Array(S * S * 4 * n);
  for (let i = 0; i < n; i++) { x.save(); x.translate(0, S); x.scale(1, -1); x.drawImage(im, (i % cols) * side, Math.floor(i / cols) * side, side, side, 0, 0, S, S); x.restore(); out.set(x.getImageData(0, 0, S, S).data, i * S * S * 4); }
  const t = new THREE.DataArrayTexture(out, S, S, n); t.format = THREE.RGBAFormat; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
export async function loadSkins(u: Shared, size = 512) {
  const [a, b, l, h, hb] = await Promise.all([stack("/club/skin.webp", true, size), stack("/club/bump.webp", false, size / 2), image("/club/leaf.webp"), stack("/club/things.webp", true, size * 0.75, 8), stack("/club/things-bump.webp", false, size * 0.375, 8)]); u.uThing.value = h; u.uThingB.value = hb;
  u.uSkin.value = a; u.uBump.value = b; const t = new THREE.Texture(l); t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; u.uLeaf.value = t;
}
export const GLSL_HEAD = /* glsl */ `
precision highp sampler2DArray;
uniform sampler2DArray uSkin, uBump, uThing, uThingB; uniform vec3 uKit1, uKit2, uSun; uniform float uNight, uTime, uDye, uSnow; uniform vec4 uRoof; uniform float uLit;
vec3 bend(vec3 pos, vec3 n, vec2 uv, vec2 b, float k){ // a slope picture laid on any surface
  vec3 q0 = dFdx(pos), q1 = dFdy(pos); vec2 s0 = dFdx(uv), s1 = dFdy(uv); vec3 q1p = cross(q1, n), q0p = cross(n, q0);
  vec3 T = q1p * s0.x + q0p * s1.x, B = q1p * s0.y + q0p * s1.y; float d = max(dot(T,T), dot(B,B)); float s = d == 0. ? 0. : inversesqrt(d);
  return normalize(n + (T * b.x + B * b.y) * s * k); }
`;
/** what: solid things, or trees (leaf cards that let light through) */
export function skinMaterial(u: Shared, leaves = false, dim = false): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0 }); if (leaves) m.side = THREE.DoubleSide;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aCol, aExt; varying vec4 vCol; varying vec3 vExt; flat varying float vLay; varying vec2 vU; uniform float uTime;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nvCol = aCol; vLay = aExt.x; vExt = vec3(aExt.y / 255., aExt.z, aExt.w / 255.); vU = uv;${leaves ? `
#ifdef USE_INSTANCING
if (aExt.x > 200.) { float ph = instanceMatrix[3].x * .7 + instanceMatrix[3].z * .5; transformed.xz += vec2(sin(uTime * 1.3 + ph + position.y), cos(uTime * 1.1 + ph + position.x * 2.)) * .035 * position.y * .5; }
#endif` : ""}`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\n${GLSL_HEAD}\nvarying vec4 vCol; varying vec3 vExt; flat varying float vLay; varying vec2 vU; uniform sampler2D uLeaf; vec4 bmp; float leafy, metal;`)
      .replace("#include <map_fragment>", `
        leafy = step(200., vLay); bool real = vLay > 31.5 && vLay < 199.5; metal = 0.; vec3 own = pow(vCol.rgb, vec3(2.2)); vec4 t = texture(uSkin, vec3(vU, min(vLay, 15.))); bmp = texture(uBump, vec3(vU, min(vLay, 15.)));
        if (vExt.y > 1.5) own = uKit2; else if (vExt.y > .5) own = uKit1; else if (vLay > 2.5 && vLay < 5.5) own = mix(own, uRoof.rgb, uRoof.a);
        if (leafy > .5) { vec4 lf = texture2D(uLeaf, vU); if (lf.a < .42) discard;
#ifdef USE_COLOR
own = mix(own, vec3(dot(own, vec3(.3, .6, .1)) * 3.4), uDye);
#endif
diffuseColor.rgb = own * (.45 + .75 * lf.r); bmp = vec4(.5, .5, .75, 1.); }
        else if (real) { vec2 q = vU / 8.; t = texture(uThing, vec3(q, vLay - 32.)); bmp = texture(uThingB, vec3(q, vLay - 32.)); diffuseColor.rgb = own * t.rgb; metal = vExt.z; }
        else if (vLay > 14.5) { if (t.r < .3) discard; diffuseColor.rgb = own; bmp = vec4(.5, .5, .5, 1.); }
        else { diffuseColor.rgb = own * mix(vec3(1.), t.rgb / .4, .8); metal = smoothstep(.82, .94, vExt.z) * (1. - step(.01, vCol.a)); }${dim ? " diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.3, .6, .1))), diffuseColor.rgb, .62) * .76;" : ""}`)
      .replace("#include <color_fragment>", leaves ? "#ifdef USE_COLOR\ndiffuseColor.rgb *= leafy > .5 ? vColor : mix(vColor, vec3(.85), uDye);\n#endif" : "#include <color_fragment>")
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = (vLay > 31.5 && vLay < 199.5) ? clamp(bmp.z, .16, 1.) : clamp(mix(bmp.z * 1.05, .2, vExt.z * (1. - leafy)), .08, 1.);")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = metal * .72;")
      .replace("#include <normal_fragment_maps>", leaves ? "if (!gl_FrontFacing) normal = -normal;" : "normal = bend(-vViewPosition, normal, vLay > 31.5 ? vU / 8. : vU, bmp.xy * 2. - 1., 1.); if (uSnow > 0. && (vLay < 6.5 || (vLay > 9.5 && vLay < 12.5)) && vExt.y < .5) { float up = inverseTransformDirection(normal, viewMatrix).y, lie = smoothstep(.38, .72, up + (texture(uSkin, vec3(vU * .23, 11.)).r - .4) * .9); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .89, .95), lie * uSnow * .82); }")
      .replace("#include <emissivemap_fragment>", dim ? "" : "totalEmissiveRadiance += diffuseColor.rgb * vec3(.95, 1., 1.1) * uLit * uNight * vExt.x; totalEmissiveRadiance += vCol.a * mix(vec3(1., .62, .26) * .10, vec3(1., .47, .13) * .95, uNight) * (vLay > 14.5 ? own * .8 : vExt.z > .9 && (vExt.y > .5 || max(own.r, own.b) > .55) ? own * 1.5 : vec3(1.));")
      .replace("#include <aomap_fragment>", `float sky = vExt.x; reflectedLight.indirectDiffuse *= sky * mix(vec3(1.), vec3(1.12, .98, .84), 1. - sky); reflectedLight.indirectSpecular *= sky * sky; reflectedLight.directDiffuse *= mix(1., smoothstep(.0, .55, sky), .35);
        if (leafy > .5) reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1., .95, .35) * directionalLights[0].color * .10 * sky;`);
  };
  m.customProgramCacheKey = () => (leaves ? "club-leaf" : dim ? "club-dim" : "club-solid"); return m;
}
/** Trees throw the shadow of their leaves, not of the cards. */
export function leafDepth(u: Shared) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aExt; varying vec2 vU; varying float vL;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvU = uv; vL = aExt.x;"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uLeaf; varying vec2 vU; varying float vL;").replace("#include <map_fragment>", "if (vL > 200. && texture2D(uLeaf, vU).a < .5) discard;"); };
  return m;
}

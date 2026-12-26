/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE GARDEN: PLAIN PIECES IN ONE DRAW. The shop front was twenty-four draws because every paint colour was a material of
 * its own. This puts all the pieces of a group that have no picture on them into one mesh: colour, shine, metal and glow
 * go on to the points, so it looks the same. Call it once, when the group is finished (its pieces must never move).
 */
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const PICTURES = ["map", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap", "alphaMap", "aoMap", "bumpMap"];
export function joinPlain(T: any, group: any): any[] {
  group.updateMatrixWorld(true);
  const back = group.matrixWorld.clone().invert(), sets = new Map<string, { me: any[]; geo: any[]; side: number; cast: boolean }>(), made: any[] = [];
  group.traverse((o: any) => {
    const m = o.material; if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || !o.visible || Array.isArray(m) || !m?.isMeshStandardMaterial || m.isMeshPhysicalMaterial) return;
    if (m.transparent || m.alphaTest || m.vertexColors || m.flatShading || o.children.length || o.renderOrder || PICTURES.some((k) => m[k]) || Object.prototype.hasOwnProperty.call(m, "onBeforeCompile")) return;
    const key = `${m.side}|${o.castShadow}`, s: { me: any[]; geo: any[]; side: number; cast: boolean } = sets.get(key) ?? { me: [], geo: [], side: m.side, cast: o.castShadow }; sets.set(key, s);
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k); g.clearGroups();
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(back, o.matrixWorld));
    const n = g.attributes.position.count, fill = (v: number[]) => { const a = new Float32Array(n * v.length); for (let i = 0; i < a.length; i++) a[i] = v[i % v.length]; return new T.BufferAttribute(a, v.length); }, e = m.emissive, k = m.emissiveIntensity;
    g.setAttribute("color", fill([m.color.r, m.color.g, m.color.b])); g.setAttribute("aRm", fill([m.roughness, m.metalness])); g.setAttribute("aGlow", fill([e.r * k, e.g * k, e.b * k]));
    s.me.push(o); s.geo.push(g);
  });
  sets.forEach((s) => {
    if (s.me.length < 2) { s.geo.forEach((g) => g.dispose()); return; }
    const mat = new T.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, side: s.side });
    mat.onBeforeCompile = (sh: any) => {
      sh.vertexShader = `attribute vec2 aRm; attribute vec3 aGlow; varying vec2 vRm; varying vec3 vGlow;\n${sh.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\n  vRm = aRm; vGlow = aGlow;");
      sh.fragmentShader = `varying vec2 vRm; varying vec3 vGlow;\n${sh.fragmentShader}`.replace("#include <roughnessmap_fragment>", "float roughnessFactor = vRm.x;").replace("#include <metalnessmap_fragment>", "float metalnessFactor = vRm.y;").replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += vGlow;");
    };
    mat.customProgramCacheKey = () => "rec-plain";
    const g = mergeGeometries(s.geo), me = new T.Mesh(g, mat); me.name = "rec-plain"; me.castShadow = s.cast; me.receiveShadow = true; group.add(me); made.push(g, mat);
    s.geo.forEach((q) => q.dispose()); for (const o of s.me) o.removeFromParent();
  });
  return made;
}

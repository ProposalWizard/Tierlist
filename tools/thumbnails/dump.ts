/** Two games already have their own characters. This poses them with the game's own code and hands every surface to Blender. */
import * as THREE from "three";
import { loadLibrary, makeFigure, clipFor } from "@/lib/gaffers/view/figures";
import { buildArena } from "@/lib/gaffers/view/arena";
import { hero, type Body } from "@/lib/mb/cast"; import { carved } from "@/lib/mb/sculpt";
type Part = { name: string; rough: number; emit: number[]; alpha: number; tri: string };
const b64 = (a: Float32Array) => { const u = new Uint8Array(a.buffer); let s = ""; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...Array.from(u.subarray(i, i + 32768))); return btoa(s); };
/** Every triangle where it stands: 3 places + 3 colours a corner. */
function read(root: THREE.Object3D, name: string, keep: (o: THREE.Mesh) => boolean = () => true): Part[] {
  root.updateMatrixWorld(true); const out: Part[] = [];
  root.traverseVisible((q) => {
    const o = q as THREE.Mesh; if (!o.isMesh || !keep(o)) return; const g = o.geometry, m = (Array.isArray(o.material) ? o.material[0] : o.material) as THREE.MeshStandardMaterial, P = g.attributes.position, ix = g.index, n = ix ? ix.count : P.count, C = g.attributes.color, aC = g.attributes.aCol, aM = g.attributes.aMat, u = o.userData.u, inst = o as THREE.InstancedMesh, k = inst.isInstancedMesh ? inst.count : 1, F = new Float32Array(n * 6 * k), v = new THREE.Vector3(), c = new THREE.Color(), M = new THREE.Matrix4(), ic = new THREE.Color(); let w = 0;
    for (let e = 0; e < k; e++) {
      M.copy(o.matrixWorld); ic.set(1, 1, 1); if (inst.isInstancedMesh) { const L = new THREE.Matrix4(); inst.getMatrixAt(e, L); M.multiply(L); if (inst.instanceColor) inst.getColorAt(e, ic); }
      for (let i = 0; i < n; i++) {
        const j = ix ? ix.getX(i) : i; if ((o as THREE.SkinnedMesh).isSkinnedMesh) o.getVertexPosition(j, v); else v.fromBufferAttribute(P, j); v.applyMatrix4(M);
        if (aC) { c.setRGB(aC.getX(j) ** 2.2, aC.getY(j) ** 2.2, aC.getZ(j) ** 2.2); const kind = Math.floor(aM.getX(j) * 3 + 0.5), y = P.getY(j), x = P.getX(j); if (kind === 1) c.multiply(Math.abs(y - u.uStripe.value.x) < u.uStripe.value.y && Math.abs(x) < u.uStripe.value.z ? u.uTrim.value : u.uKit.value); else if (kind === 2) c.multiply(u.uTrim.value); }
        else { c.copy(m.color ?? ic); if (C && m.vertexColors) c.multiply(new THREE.Color(C.getX(j), C.getY(j), C.getZ(j))); c.multiply(ic); }
        F.set([v.x, v.y, v.z, c.r, c.g, c.b], w); w += 6;
      }
    }
    const e = m.emissive ? m.emissive.clone().multiplyScalar(m.emissiveIntensity ?? 1) : new THREE.Color(0); if ((m as unknown as THREE.MeshBasicMaterial).isMeshBasicMaterial) e.set(-1, 0, 0); out.push({ name, rough: m.roughness ?? 0.6, emit: [e.r, e.g, e.b], alpha: m.transparent ? m.opacity : 1, tri: b64(F) });
  });
  return out;
}
async function gaffers() {
  const lib = await loadLibrary(THREE), out: Part[] = [];
  const POSE: [string, string, string, number, string, string][] = [["hero", "screamer", "shot_r", 0.40, "#2f7dff", "#ffffff"], ["hero2", "screamer", "volley", 0.55, "#2f7dff", "#ffffff"], ["big", "bigunit", "sprint", 0.2, "#ff6d1f", "#fff3d8"], ["magician", "magician", "run", 0.16, "#2f7dff", "#ffffff"], ["hatchet", "hatchet", "sprint", 0.42, "#ff6d1f", "#fff3d8"], ["poacher", "poacher", "celebrate_pump", 0.5, "#2f7dff", "#ffffff"], ["whippet", "whippet", "sprint", 0.3, "#2f7dff", "#ffffff"], ["invader", "invader", "run", 0.14, "#ff6d1f", "#fff3d8"], ["keeper", "keeper", "ready_shuffle", 0.3, "#ff6d1f", "#fff3d8"]];
  for (const [name, fig, clip, t, shirt, trim] of POSE) { const f = makeFigure(THREE, lib, fig, { shirt, trim }), c = clipFor(THREE, lib, fig, clip); f.mesh.userData.u = f.u; if (c) { f.mixer.clipAction(c).play(); f.mixer.setTime(t); } out.push(...read(f.root, name)); }
  const a = buildArena(THREE, 2); out.push(...read((a as unknown as { group?: THREE.Object3D; root?: THREE.Object3D }).group ?? (a as unknown as { root: THREE.Object3D }).root, "arena")); return out;
}
/** Mo and Barry as the game wears them now, each in a leap. Only the two of them: their garden is a painted picture, so mossbramble.py builds one. */
async function moss() {
  let h = [hero(0), hero(1)]; while (!carved()) await new Promise((r) => setTimeout(r, 50)); h = [hero(0), hero(1)];
  const pose = (b: Body, armL: number[], armR: number[], foreL: number, foreR: number, legL: number, legR: number, lean: number) => {
    b.armL.rotation.set(armL[0], armL[2] ?? 0, armL[1], "ZXY"); b.armR.rotation.set(armR[0], armR[2] ?? 0, armR[1], "ZXY"); b.foreL.rotation.z = foreL; b.foreR.rotation.z = foreR; b.legL.rotation.z = legL; b.legR.rotation.z = legR; b.legL.position.y += Math.max(0, legL) * 0.1; b.lean.rotation.z = lean;
    b.face.smile.scale.y = 0.001; b.face.open.scale.y = 1; for (const o of [b.kite, b.sling, b.legs, b.coat, b.chilli, b.wing, b.seed, b.puff]) o.visible = false; };
  pose(h[0], [-0.5, 2.75], [0.5, -0.9], 0.15, 0.9, 1.15, -0.75, -0.1); pose(h[1], [-0.7, 2.3], [0.75, 2.5], 0.2, 0.2, 0.75, -0.95, -0.12);
  return [...read(h[0].root, "moss"), ...read(h[1].root, "bramble")];
}
(window as unknown as { dump: unknown }).dump = { gaffers, moss };

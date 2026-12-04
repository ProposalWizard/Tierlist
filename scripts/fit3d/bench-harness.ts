/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE ACCESSORY BENCH's light page (scripts/fit3d/bench-sheet.mjs packs it with esbuild; no dev server).
 * window.__bench({ item, heads, poses, size, cloth }) → for each head, a picture per pose of that item on him
 * (the people, poses and items: ./benchPeople.ts, the same the check uses). Only for stills; the game never loads it.
 */
import * as THREE from "three";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { withMeshopt } from "@/lib/star/three3d/meshopt";
import { loadPeople3d, poseRest } from "@/lib/star/people3d";
import { dressCloth } from "@/lib/star/style3d/toon/clothes";
import { makeWoman3d } from "@/lib/star/people/women3d";
import { womanLook } from "@/lib/star/people/women";
import { BENCH_HAIR, BENCH_HEADS, benchItems, makeBenchPerson, poseBench, setBenchHair, type BenchPose } from "./benchPeople";

async function main() {
  const loader = new GLTFLoader();
  await withMeshopt(loader);
  let hold: any = null;
  try { hold = (await import("@/lib/star/world3d/handProps")).holdProp; } catch { hold = null; }
  const anims = await loadPeople3d(loader, "anims", "new");
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  document.getElementById("host")!.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#c9ced6");
  scene.add(new THREE.HemisphereLight("#ffffff", "#5a5f69", 1.4));
  const sun = new THREE.DirectionalLight("#fff4e6", 2.2); sun.position.set(1.5, 3, 2.5); scene.add(sun);
  const cam = new THREE.PerspectiveCamera(26, 1, 0.02, 20);

  (window as any).__bench = async (o: { item: string; heads?: string[]; poses?: BenchPose[]; size?: number; cloth?: boolean; view?: string; hair?: string; camUp?: number }) => {
    setBenchHair(o.hair);
    const size = o.size ?? 300;
    renderer.setSize(size, size, false);
    const item = benchItems(hold).find((i) => i.id === o.item)!;
    const out: { head: string; label: string; shots: string[]; ok: boolean }[] = [];
    for (const h of BENCH_HEADS.filter((x) => !o.heads || o.heads.includes(x.id))) {
      // a woman as the game makes her (her face paint, her hair, her clothes); a man in the bench kit
      let p: any;
      if (h.woman === "k1" || h.woman === "k2") {
        // a kid as the game makes him (people/kids.ts ladLook), with the bench hair
        const { ladLook } = await import("../../lib/star/people/kids");
        const look = ladLook(`bench-${h.id}`, h.woman === "k1" ? "boy" : "teen", { outfit: "casual" });
        p = (await makeWoman3d(THREE, SkeletonUtils, loader, anims, { ...look, kidHair: (BENCH_HAIR[h.id] ?? look.kidHair) as any }, { outline: 0 })).person;
      } else if (h.woman) {
        const pick = ({ w1: ["partner", 29], w2: ["nan", 72], w3: ["kidfan", 11] } as const)[h.woman];
        const look = womanLook(`bench-${h.id}`, pick[0], { age: pick[1], outfit: "casual" });
        p = (await makeWoman3d(THREE, SkeletonUtils, loader, anims, { ...look, woman: h.woman, womanHair: (BENCH_HAIR[h.id] ?? look.womanHair) as any }, { outline: 0 })).person;
      } else {
        p = await makeBenchPerson(THREE, SkeletonUtils, loader, anims, h);
        if (o.cloth !== false) dressCloth(THREE, p, "kit", h.id);
      }
      scene.add(p.root);
      poseRest(p);
      let worn = item.perPose ? null : item.put(THREE, p);
      const shots: string[] = [];
      for (const pose of o.poses ?? (["stand", "stride", "turned"] as BenchPose[])) {
        poseBench(THREE, p, pose);
        if (item.perPose) { worn?.remove(); worn = item.put(THREE, p); }
        // the camera: three-quarter front on the head, the outside of the left wrist, the right hand from the front
        const at = new THREE.Vector3(), from = new THREE.Vector3();
        if (item.look === "head") {
          p.bones.Head.getWorldPosition(at); at.y += 0.03;
          const side = o.view === "front" ? 0 : o.view === "side" ? 1.4 : o.view === "back" ? 2.6 : o.view?.startsWith("a") ? Number(o.view.slice(1)) : 0.6; // ("a1.0": any angle, radians)
          from.set(at.x + Math.sin(side) * 1.35, at.y + (o.camUp ?? 0.1), at.z + Math.cos(side) * 1.35);
        } else if (item.look === "neck") {
          p.bones.neck.getWorldPosition(at); at.y -= 0.04;
          from.set(at.x + 0.45, at.y + 0.3, at.z + 0.75);
        } else if (item.look === "wrist") {
          p.bones.LeftHand.getWorldPosition(at);
          const fore = new THREE.Vector3(); p.bones.LeftForeArm.getWorldPosition(fore);
          at.lerp(fore, 0.25);
          from.set(at.x + 0.42, at.y + 0.12, at.z + 0.3);
        } else {
          p.bones.RightHand.getWorldPosition(at);
          const tip = new THREE.Vector3(); p.bones.RightHandMiddle1?.getWorldPosition(tip);
          at.lerp(tip, 0.5);
          from.set(at.x - 0.3, at.y + 0.1, at.z + 0.4);
        }
        cam.position.copy(from); cam.lookAt(at); cam.updateMatrixWorld();
        try { renderer.render(scene, cam); } catch (e) {
          const bad: string[] = [];
          p.root.traverse((m: any) => {
            for (const mat of [m.material].flat().filter(Boolean)) {
              for (const [k, u] of Object.entries((mat as any).uniforms ?? {})) { const v = (u as any)?.value; if (/map|tex/i.test(k) && v != null && typeof v !== "object") bad.push(`${m.name}/${mat.name || mat.type}.${k}=${typeof v}`); }
              for (const k of ["map", "normalMap", "alphaMap", "emissiveMap", "gradientMap", "matcap"]) { const v = (mat as any)[k]; if (v != null && typeof v !== "object") bad.push(`${m.name}/${mat.name || mat.type}.${k}=${typeof v}`); }
            }
          });
          throw new Error(`render failed (${String(e)}): ${bad.slice(0, 6).join(", ") || "no bad uniform found"}`);
        }
        shots.push(renderer.domElement.toDataURL("image/png"));
      }
      worn?.remove();
      scene.remove(p.root);
      p.mixer.stopAllAction();
      out.push({ head: h.id, label: h.label, shots, ok: !!worn || !!item.perPose });
    }
    return out;
  };
  (window as any).__benchReady = true;
}
main().catch((e) => { console.error("bench page failed", e); (window as any).__benchError = String(e?.message ?? e); });

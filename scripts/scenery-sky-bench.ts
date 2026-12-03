/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE SKY BENCH for scripts/scenery-shots.mjs (?sky=<lighting>): one house lighting's sky on its own, over
 * a lawn, with the far backdrop, a clump of trees and a 1.8 m post (a man's height) to judge sizes by. The
 * camera looks a little to one side of the sun, so the sun, its glow and the clouds it lights are in view.
 */
import * as THREE from "three";
import { startArea3d } from "@/lib/star/houseLook/startArea3d";
import { loadHouseMaterials, groundGeometry } from "@/lib/star/houseLook/materials";
import { houseScenery, clumpSpots, rowSpots } from "@/lib/star/houseLook/scenery";
import { publishFrameStep } from "@/lib/star/frameStep";
import type { Lighting } from "@/lib/star/houseLook/baseline";

export async function startSkyBench(host: HTMLElement, lighting: Lighting): Promise<void> {
  const T: any = THREE;
  const area = await startArea3d(T, host, { area: `sky-${lighting}`, lighting, govern: false, wide: true, own: { fog: { color: (await import("@/lib/star/houseLook/baseline")).HOUSE_LIGHTING[lighting].fog!.color, near: 60, far: 220 }, reason: "the sky bench: an open field, so the haze starts at 60 m" } });
  const { scene, renderer, sun, prof } = area;
  const mats = await loadHouseMaterials(T, { area: "sky-bench", tier: area.tier, anisotropy: prof.anisotropy, photos: [] });
  const g = new T.Mesh(groundGeometry(T, 420, 420, { tones: 0.07, cell: 10 }), mats.lawn({ tones: true }));
  g.rotation.x = -Math.PI / 2; g.receiveShadow = true; scene.add(g);
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 140 });
  const scn = houseScenery(T, scene, { area: `sky-${lighting}`, tier: area.tier, look: area.look, sun, mats, shadowMap: sun.castShadow, seed: 3 });
  scn.sky();
  scn.backdrop({ kind: "country", inner: 95, width: 120 });
  const d = sun.position.clone().normalize(), az = Math.atan2(d.x, d.z);
  // the camera looks 11 degrees to the left of the sun; the trees and the post stand to the right of the view
  const yaw = az + 0.2, fx = Math.sin(yaw), fz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
  scn.trees([...clumpSpots(5, fx * 30 - rx * 10, fz * 30 - rz * 10, 4, 6), ...rowSpots(9, fx * 48 + rx * 30, fz * 48 + rz * 30, fx * 56 - rx * 34, fz * 56 - rz * 34, 9)], { seed: 2 });
  scn.tufts({ n: 260, box: [-30, 30, -30, 30], seed: 2 });
  const post = new T.Mesh(new T.BoxGeometry(0.45, 1.8, 0.25), new T.MeshStandardMaterial({ color: "#d8322c", roughness: 0.7 }));
  post.position.set(fx * 9 - rx * 1.2, 0.9, fz * 9 - rz * 1.2); post.castShadow = true; scene.add(post);
  if (!sun.castShadow) { const b = scn.blob(0.9, 0.9); const s = scn.shadowShift(); b.position.set(post.position.x + s.x * 0.3, b.position.y, post.position.z + s.z * 0.3); scene.add(b); }
  const camera = new T.PerspectiveCamera(68, 1, 0.1, 500);
  const size = () => { const w = host.clientWidth || 1, h = host.clientHeight || 1; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  size();
  camera.position.set(0, 1.7, 0);
  camera.lookAt(fx * 10, 1.7 + 10 * Math.tan(Math.max(0.2, Math.asin(d.y) * 0.62)), fz * 10);
  await area.compile(scene, camera);
  publishFrameStep({ duration: 2, seek: () => { area.render(scene, camera); } });
  area.render(scene, camera);
}

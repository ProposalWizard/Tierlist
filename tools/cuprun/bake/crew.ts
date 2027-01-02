import * as B from "./rig";
import { HATS, THINGS } from "./props";
import type * as THREE from "three";
const { T } = B;
/** The people beside the pitch, full length, one picture each in a strip (1.5 m by 2.4 m a cell). ground.ts stands them behind the goal line. */
const COAT = (coat: string, shirt: string, tie: string) => ({ coat, trousers: "#1a1c30", shirt, tie }), P = B.PR.PLAYER_PRESETS, S = B.PR.STAFF_PRESETS;
interface One { who: B.PR.PeoplePreset; clip: string; t: number; yaw: number; kit?: { shirt: string; trim: string; shorts?: string; socks?: string }; suit?: ReturnType<typeof COAT>; hat?: string; thing?: string; at?: [number, number, number]; big?: number; hand?: string; tall?: number }
export const CREW: One[] = [
  { who: S[49], clip: "point", t: 0.55, yaw: -0.5, suit: COAT("#7a4a28", "#f4efe6", "#d01f2e"), hat: "flat" },
  { who: S[7], clip: "talk", t: 0.8, yaw: 0.3, suit: COAT("#1f2338", "#8fe04a", "#1f2338"), thing: "subs", hand: "RightHand", big: 2.4 },
  { who: S[41], clip: "seated_idle", t: 0.5, yaw: 0.5, kit: { shirt: "#ff7a1e", trim: "#1b1822", shorts: "#22243a", socks: "#22243a" }, hat: "bucket", thing: "binos", hand: "RightHand", big: 1.5 },
  { who: S[5], clip: "idle_relaxed", t: 0.5, yaw: 2.7, kit: { shirt: "#e6f02a", trim: "#9aa0b8", shorts: "#1a1c30", socks: "#1a1c30" }, hat: "peaked" },
  { who: P[42], clip: "high_claim", t: 0.62, yaw: 0.4, kit: { shirt: "#35e0c8", trim: "#0e2a3a", shorts: "#14162c" } },
  { who: P[9], clip: "jog_easy", t: 0.35, yaw: 1.1, kit: { shirt: "#35e0c8", trim: "#0e2a3a", shorts: "#14162c" } },
  { who: S[3], clip: "idle_relaxed", t: 1.2, yaw: -0.4, kit: { shirt: "#1f4fc8", trim: "#f4efe6", shorts: "#14162c", socks: "#14162c" }, thing: "bag", hand: "RightHand", big: 2 },
  { who: P[24], clip: "catch_chest", t: 0.75, yaw: 0.25, kit: { shirt: "#f4efe6", trim: "#d01f2e", shorts: "#c8202e" }, thing: "ball", hand: "RightHand", tall: 0.82 },
];
export async function strip(cw = 200, ch = 320) {
  const out = document.createElement("canvas"); out.width = cw * CREW.length; out.height = ch; const g = out.getContext("2d")!; B.size(cw, ch); B.hemi.intensity = 0.8; B.hemi.groundColor.set("#2f6a3a"); B.key.intensity = 2.6; B.key.position.set(2.5, 4, 2); B.side.color.set("#a8cfff"); B.side.intensity = 2.6; B.side.position.set(-3, 3, -1); B.setToonRim(B.T, { color: "#dcebff", strength: 1.3, from: [-0.6, 0.7, -1] });
  for (const [i, c] of Array.from(CREW.entries())) {
    const m = await B.man(c.who, `crew-${i}`, { kit: c.kit, suit: c.suit, ...(c.hat ? { hairMesh: null } : {}) }); B.scene.add(m.p.root); const a = m.p.actions[c.clip] ?? m.p.actions.idle, d = a.getClip().duration; B.P3.poseClips(m.p, [[m.p.actions[c.clip] ? c.clip : "idle", d * Math.min(0.98, c.t), 1]]); B.P3.setHipsXZ(m.p, 0, 0); m.p.root.updateMatrixWorld(true); const head = (m.p.bones as Record<string, THREE.Object3D>).Head, hb = B.bone(m, "Head");
    if (c.hat) { const o = HATS[c.hat](); o.scale.setScalar(1.18); o.position.set(hb.x, hb.y + 0.15, hb.z + 0.02); B.scene.add(o); o.updateMatrixWorld(true); head.attach(o); }
    m.p.root.rotation.y = c.yaw; m.p.root.scale.setScalar(c.tall ?? 1); m.p.root.updateMatrixWorld(true); const things: THREE.Object3D[] = []; if (c.thing) { const o = c.thing === "ball" ? B.ballMesh(0.13) : THINGS[c.thing](), h = B.bone(m, c.hand!); o.scale.multiplyScalar(c.big ?? 1); o.position.set(h.x * (c.thing === "ball" ? 0.4 : 1), h.y - (c.thing === "bag" ? 0.2 : 0), h.z + 0.1); B.scene.add(o); things.push(o); }
    if (c.clip.startsWith("seated")) { const o = new T.Mesh(new T.CylinderGeometry(0.18, 0.2, 0.42, 20), new T.MeshStandardMaterial({ color: "#2a2d4a" })); o.position.y = 0.21; B.scene.add(o); things.push(o); }
    B.cam.up.set(0, 1, 0); B.cam.fov = 15; B.cam.position.set(0, 1.5, 1.2 / Math.tan((7.5 * Math.PI) / 180)); B.cam.lookAt(0, 1.17, 0); B.cam.updateProjectionMatrix(); B.renderer.render(B.scene, B.cam); g.drawImage(B.renderer.domElement, i * cw, 0); m.gone(); for (const o of things) B.scene.remove(o);
  }
  return out.toDataURL("image/webp", 0.86);
}
(async () => { await B.ready(); (window as never as { strip: unknown }).strip = strip; (window as never as { __sheetDone: boolean }).__sheetDone = true; })().catch((e) => { console.error(e); document.body.append(String(e.stack)); });

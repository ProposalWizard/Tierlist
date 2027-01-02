import * as B from "./rig";
import { EYES, HATS, ITEMS, TASH, THINGS } from "./props";
import type * as THREE from "three";
const { T } = B;
type Kit = { shirt: string; trim: string; shorts?: string };
interface Who { /** staff preset number, or a player's */ s?: number; p?: number; w?: string; kit?: Kit; num?: number; coat?: [string, string, string?]; hat?: string; eyes?: string; tash?: [string, string]; thing?: string | "ball"; big?: number; hold?: "head"; mood?: string; hair?: string; grey?: number; yaw?: number; shut?: boolean; two?: Who; bare?: boolean; ghost?: boolean; fur?: string; mesh?: string | null; cut?: object; rim?: string; head?: string }
const BAD: Kit = { shirt: "#17131c", trim: "#e0203a" };
export const WHO: Record<string, Who> = {
  gaffer: { s: 49, hat: "flat", coat: ["#7a4a28", "#f0e0c4", "#3a2a1c"], fur: "#efd9b8", mood: "angry", grey: 0.7, thing: "whistle", big: 0.85 },
  metronome: { s: 3, coat: ["#1f2a52", "#f4efe6", "#d01f2e"], mood: "smug", thing: "metronome", shut: true, tash: ["thin", "#1b1410"] },
  street: { p: 42, kit: { shirt: "#ffb81e", trim: "#d01f2e" }, mood: "happy", thing: "ball" },
  winger: { s: 58, kit: { shirt: "#1f9a5b", trim: "#f4efe6" }, tash: ["shoe", "#b98236"], mood: "proud", thing: "flag", big: 1.05 },
  thunder: { p: 13, kit: { shirt: "#1b1822", trim: "#ffd02e" }, mood: "angry", thing: "bolt", big: 1.05 },
  target: { p: 67, kit: { shirt: "#1f5cbe", trim: "#f4efe6" }, mood: "proud", thing: "ball", hold: "head" },
  poacher: { s: 41, hat: "trilby", coat: ["#3f5a34", "#e8dcc0", "#8a5a20"], mood: "smug", hair: "#a8552a", thing: "boots" },
  twins: { p: 48, kit: { shirt: "#d01f2e", trim: "#f4efe6" }, mood: "happy", two: { p: 48, kit: { shirt: "#1f5cbe", trim: "#f4efe6" }, mood: "happy" } },
  professor: { s: 45, eyes: "round", coat: ["#8a5a30", "#f4efe6", "#1f9a5b"], tash: ["walrus", "#e8e2d8"], grey: 1, mood: "worried", thing: "triangle" },
  driver: { s: 5, hat: "peaked", coat: ["#1f4fa8", "#f4efe6", "#d01f2e"], mood: "happy", thing: "wheel" },
  stylist: { w: "partner", eyes: "gold", fur: "#f4efe6", mood: "smug", thing: "rose" },
  veteran: { s: 44, coat: ["#1f5cbe", "#f4efe6", "#1f5cbe"], mood: "proud", thing: "medal", big: 1.15 },
  keeper: { p: 23, kit: { shirt: "#18b36a", trim: "#0e2a1c" }, mood: "shocked", thing: "ball", hat: "band" },
  ten: { p: 16, kit: { shirt: "#f4efe6", trim: "#d01f2e" }, num: 10, shut: true, mood: "smug", hat: "crown" },
  strikers: { p: 8, num: 9, kit: { shirt: "#f4efe6", trim: "#17131c" }, mood: "happy", two: { p: 32, num: 11, kit: { shirt: "#f4efe6", trim: "#17131c" }, mood: "proud" } },
  obsessed: { s: 31, coat: ["#3b2a5e", "#f4efe6", "#ffd02e"], mood: "worried", thing: "shoe", big: 1.1 },
  counter: { p: 9, kit: { shirt: "#17131c", trim: "#ffd02e" }, eyes: "shades", mood: "smug", thing: "bolt", big: 0.8 },
  lone: { p: 37, mesh: null, kit: { shirt: "#6b6678", trim: "#2b2733" }, mood: "angry", hat: "bobble", fur: "#4a4656" },
  bench: { w: "physio", mood: "sad", thing: "stop", big: 0.8 },
  purist: { s: 0, eyes: "monocle", coat: ["#17131c", "#fdfaf2", "#17131c"], mood: "proud", thing: "rose", tash: ["thin", "#dcd6ca"], grey: 1 },
  showman: { s: 54, hat: "top", coat: ["#c8202e", "#fdfaf2", "#ffd02e"], mood: "happy", tash: ["handle", "#17110e"] },
  starter: { p: 21, kit: { shirt: "#ffb81e", trim: "#17131c" }, mood: "happy", thing: "stop" },
  late: { s: 8, coat: ["#2b4a6e", "#f4efe6", "#d01f2e"], mood: "worried", thing: "clock", big: 1.1 },
  drill: { s: 50 - 1 + 1 - 8, hat: "beret", coat: ["#4d5a34", "#c8b98a", "#3a4426"], tash: ["walrus", "#8a4a20"], mood: "angry", bare: true },
  overlap: { p: 64, kit: { shirt: "#ff8a1e", trim: "#1b1822" }, mood: "happy", hat: "band" },
  schoolboy: { p: 24, hat: "school", eyes: "round", coat: ["#15306e", "#fdfaf2", "#ffb81e"], mood: "happy" },
  gambler: { s: 50, hat: "visor", coat: ["#f4efe6", "#17131c", "#d01f2e"], mood: "smug", thing: "dice", mesh: null },
  groundsman: { s: 20, hat: "bucket", coat: ["#4d6a34", "#c8b98a", "#4d6a34"], mood: "proud", thing: "rake" },
  academy: { w: "fan", eyes: "round", mood: "happy", thing: "board" },
  butcher: { s: 53, kit: { shirt: "#d01f2e", trim: "#f4efe6" }, tash: ["shoe", "#4a3020"], mood: "angry", thing: "ball" },
  supersub: { p: 36, kit: { shirt: "#8fd6ff", trim: "#17305e" }, mood: "proud", thing: "subs" },
  physio: { w: "physio", mood: "worried", thing: "bag" },
  kitman: { s: 23, hat: "bobble", coat: ["#1b1822", "#ffb81e", "#1b1822"], mood: "happy", thing: "shirt" },
  engine: { p: 15, kit: { shirt: "#17131c", trim: "#ffd02e" }, mood: "angry", thing: "cog" },
  agent: { s: 32, eyes: "shades", coat: ["#8a8f9c", "#f4efe6", "#d01f2e"], mood: "smug", thing: "phone" },
  owner: { s: 15, fur: "#8a5a30", coat: ["#4a1f5e", "#fdfaf2", "#ffd02e"], mood: "smug", thing: "coins", grey: 1 },
  tout: { s: 38, hat: "tout", coat: ["#3a3342", "#1f5cbe", "#3a3342"], mood: "smug", thing: "tickets" },
  chairman: { s: 43, eyes: "round", tash: ["walrus", "#2b2018"], coat: ["#15204a", "#fdfaf2", "#ffb81e"], mood: "proud", thing: "medal" },
  scout: { s: 27, hat: "bucket", coat: ["#b79f6b", "#f4efe6", "#8a7440"], mood: "neutral", thing: "binos", mesh: null },
  fourfour: { p: 38, kit: { shirt: "#ffd02e", trim: "#1f5cbe" }, mood: "happy", thing: "four" },
  ghost: { p: 17, skin: "#cfe2ff", hair: "#f2f8ff", kit: { shirt: "#dfefff", trim: "#9fc4ff" }, mood: "sad", ghost: true } as Who,
  both: { p: 49, kit: { shirt: "#1f5cbe", trim: "#ffd02e" }, mood: "proud", thing: "boots", big: 1.25 },
  loner: { p: 10, hat: "phones", mesh: "locsLong", kit: { shirt: "#2b2733", trim: "#6b6678" }, mood: "sad" },
  tightship: { s: 47 - 3, head: "m2", hat: "captain", coat: ["#15306e", "#fdfaf2", "#ffb81e"], mood: "proud", grey: 1, skin: "#e9b48c" } as Who,
  door: { s: 34, coat: ["#5e1424", "#17131c", "#17131c"], mood: "smug", thing: "turn", eyes: "shades" },
  // the sides with a trick of their own
  midfield: { p: 14, kit: BAD, mood: "angry", thing: "board" }, stoppers: { p: 2, kit: BAD, mood: "angry", thing: "boots", big: 1.2 }, headers: { p: 31, kit: BAD, mood: "proud", thing: "ball", hold: "head" }, blockers: { p: 19, kit: BAD, mood: "angry", thing: "four" }, press: { p: 62, kit: BAD, mood: "shocked", thing: "bolt" }, kickers: { p: 41, mesh: null, kit: BAD, mood: "angry", thing: "boots", big: 1.2 }, trap: { p: 34, kit: BAD, mood: "smug", thing: "flag" }, time: { s: 25, kit: BAD, mood: "smug", thing: "clock" }, eleven: { p: 39, kit: BAD, num: 11, mood: "proud", two: { p: 20, num: 10, kit: BAD, mood: "angry" } }, kids: { s: 44, coat: ["#2b2436", "#c8c2d4", "#b3122a"], mood: "angry", thing: "medal" }, mud: { p: 32, kit: { shirt: "#5a3d22", trim: "#2b1c10" }, mood: "angry", thing: "ball" }, students: { p: 10, eyes: "round", mesh: null, kit: BAD, mood: "smug", thing: "board" }, tax: { s: 7, eyes: "shades", coat: ["#17131c", "#f4efe6", "#b3122a"], mood: "neutral", thing: "coins" }, wall: { p: 4, kit: { shirt: "#ff6a1e", trim: "#17131c" }, mood: "angry", thing: "four", big: 1.2 }, holders: { s: 41, coat: ["#17131c", "#f4efe6", "#ffd02e"], mood: "proud", hat: "crown", mesh: null }, snatch: { p: 12, kit: BAD, eyes: "shades", mood: "smug", thing: "stop" }, minds: { s: 34, hat: "top", coat: ["#2a1548", "#17131c", "#b3122a"], eyes: "shades", mood: "smug", thing: "triangle" },
  side0: { p: 27, kit: { shirt: "#f4efe6", trim: "#1b1a1c" }, mood: "angry" }, side1: { p: 30, kit: { shirt: "#1f5c9e", trim: "#f4efe6" }, mood: "smug" }, side2: { p: 55, kit: { shirt: "#8a1f3a", trim: "#8fc1d8" }, mood: "neutral" }, side3: { p: 3, kit: { shirt: "#1b1a1c", trim: "#efb021" }, mood: "proud" }, side4: { p: 46, kit: { shirt: "#2a7d4f", trim: "#f4efe6" }, mood: "angry" }, side5: { p: 26, kit: { shirt: "#8fc1d8", trim: "#20314f" }, mood: "smug" }, side6: { p: 18, kit: { shirt: "#e0641f", trim: "#1b1a1c" }, mood: "neutral" }, side7: { p: 61, kit: { shirt: "#20314f", trim: "#f4efe6" }, mood: "proud" },
  copycat: { w: "reporter", eyes: "round", mood: "smug", thing: "cards" },
};
async function one(id: string, w: Who): Promise<B.Made> {
  if (w.w) return B.woman(w.w as never, `cup-${id}`);
  const preset = w.p !== undefined ? B.PR.PLAYER_PRESETS[w.p] : B.PR.STAFF_PRESETS[w.s ?? 0], hatted = !!w.hat && !["band", "crown", "visor", "phones"].includes(w.hat);
  return B.man(preset, `cup-${id}`, { kit: w.kit, num: w.num, suit: w.coat ? { coat: w.coat[0], trousers: w.coat[0], shirt: w.coat[1], tie: w.coat[2] ?? w.coat[0] } : undefined, hair: w.hair, grey: w.grey, head: w.head, skin: (w as { skin?: string }).skin, ...(hatted || w.mesh === null ? { hairMesh: null } : w.mesh ? { hairMesh: w.mesh } : {}) });
}
const ray = new T.Raycaster();
/** Where the skin is, straight back from in front at this height and side. */
function skin(m: B.Made, x: number, y: number, z: number): number { ray.set(new T.Vector3(x, y, z + 1), new T.Vector3(0, 0, -1)); const h = ray.intersectObject(m.p.body, false); return h.length ? h[0].point.z : z + 0.1; }
export async function draw(id: string, w = 280, h = 350, q = 0.86) {
  const who = WHO[id], all = [who, ...(who.two ? [who.two] : [])], made: B.Made[] = [], extra: THREE.Object3D[] = []; B.size(w, h);
  B.hemi.intensity = 0.75; B.hemi.groundColor.set("#7a6aa0"); B.key.intensity = 2.9; B.key.position.set(2, 3, 2.6); B.side.color.set("#8fc0ff"); B.side.intensity = 2.2; B.side.position.set(-3, 1.4, -0.5); B.setToonRim(B.T, { color: "#ffffff", strength: 1.1, from: [-0.6, 0.5, -1] });
  let eye = new T.Vector3();
  for (const [i, c] of Array.from(all.entries())) {
    const m = await one(id + (i || ""), c); made.push(m); B.scene.add(m.p.root); const clip = m.p.actions["boss-idle"] && (c.coat || c.w) ? "boss-idle" : "idle"; B.P3.poseClips(m.p, [[clip, 1.2, 1]]); m.p.root.updateMatrixWorld(true);
    const hb = B.bone(m, "Head"); m.p.root.position.x -= hb.x; m.p.root.position.z -= hb.z; m.p.root.updateMatrixWorld(true); m.face?.set({ face: B.FIE.blendEmotions({ [c.mood ?? "neutral"]: 1 }), gaze: [0, 0], blink: c.shut ? 1 : 0 } as never); B.renderer.render(B.scene, B.cam);
    const bones = m.p.bones as Record<string, THREE.Object3D>, head = bones.Head, base = B.bone(m, "Head"); let topY = base.y + 0.3; for (let y = base.y + 0.34; y > base.y; y -= 0.004) { ray.set(new T.Vector3(0, y, 1), new T.Vector3(0, 0, -1)); if (ray.intersectObject(m.p.root, true).length) { topY = y; break; } }
    const kit = !c.w && String((m.p as never as { toonHead?: string }).toonHead ?? "").startsWith("h"), lo = kit ? -0.05 : -0.02, hi = kit ? 0.02 : 0.11; let ny = base.y + 0.06, nz = -9; if (c.eyes || c.tash) for (let y = base.y + lo; y < base.y + hi; y += 0.005) { const k = skin(m, 0, y, 0); if (k > nz) { nz = k; ny = y; } } const ey = c.eyes || c.tash ? ny + (kit ? 0.047 : 0.036) : base.y + 0.095, put = (o: THREE.Object3D, x: number, y: number, zz: number) => { o.position.set(x, y, zz); B.scene.add(o); o.updateMatrixWorld(true); head.attach(o); };
    if (c.hat) { const o = HATS[c.hat](), low = c.hat === "band" ? 0.62 : c.hat === "crown" ? 0.9 : c.hat === "visor" ? 0.66 : c.hat === "phones" ? 0.5 : 0.68; const y = base.y + (topY - base.y) * low; let r = 0.1; for (let x = 0.16; x > 0.05; x -= 0.003) { ray.set(new T.Vector3(x, y, 1), new T.Vector3(0, 0, -1)); if (ray.intersectObject(m.p.root, true).length) { r = x; break; } } const back = (() => { ray.set(new T.Vector3(0, y, -1), new T.Vector3(0, 0, 1)); const k = ray.intersectObject(m.p.root, true); return k.length ? k[0].point.z : -0.12; })(), front = skin(m, 0, y, 0), k = (r + 0.008) / 0.1; o.scale.set(k, k, Math.max(k, ((front - back) / 2 + 0.008) / 0.1)); put(o, 0, y, (front + back) / 2); o.rotateX(-0.04); }
    if (c.eyes) { const o = EYES[c.eyes](); o.scale.setScalar(1.18); put(o, 0, ey, skin(m, 0.03, ey, 0) + 0.006); }
    if (c.tash) { const o = TASH[c.tash[0]](c.tash[1]); o.scale.setScalar(1.12); const ty = ny - 0.02; put(o, 0, ty, skin(m, 0, ty, 0) + 0.002); }
    if (c.fur) { const neck = B.bone(m, "neck"); for (let k = 0; k < 22; k++) { const a = (k / 22) * Math.PI * 2, o = new T.Mesh(new T.IcosahedronGeometry(0.05 + (k % 3) * 0.006, 1), new T.MeshStandardMaterial({ color: c.fur, roughness: 1, flatShading: true, emissive: c.fur, emissiveIntensity: 0.12 })); put(o, Math.sin(a) * 0.145, neck.y - 0.035 - Math.max(0, Math.cos(a)) * 0.055, neck.z + 0.01 + Math.cos(a) * 0.12); } }
    if (c.hold === "head") { const b = B.ballMesh(0.115); put(b, 0.01, topY + 0.1, 0.02); }
    if (c.ghost) m.p.root.traverse((o) => { const k = o as THREE.Mesh; if (!k.isMesh) return; for (const u of Array.isArray(k.material) ? k.material : [k.material]) { u.transparent = true; } });
    m.p.root.rotation.y = c.yaw ?? (i ? -0.22 : who.two ? 0.3 : 0.34); if (who.two) m.p.root.position.set(i ? 0.19 : -0.155, i ? -0.05 : 0.02, i ? -0.12 : 0); m.p.root.updateMatrixWorld(true); eye = eye.add(new T.Vector3(0, base.y + 0.03, 0).multiplyScalar(1 / all.length));
  }
  // the top of him, hat and hair and all, read off a first picture
  const look = (mid: number, span: number) => { B.cam.fov = 20; B.cam.up.set(0, 1, 0); B.cam.position.set(0, mid + 0.03, span / 2 / Math.tan((10 * Math.PI) / 180)); B.cam.lookAt(who.two ? 0 : 0.025, mid, 0); B.cam.updateProjectionMatrix(); };
  look(eye.y, 1); B.renderer.render(B.scene, B.cam); const gl = B.renderer.getContext(), px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); let row = h - 1; for (; row > 0; row--) { let n = 0; for (let x = 0; x < w; x++) if (px[(row * w + x) * 4 + 3] > 120) n++; if (n > 2) break; }
  const high = eye.y - 0.5 + row / h, span = Math.max(0.56, high + 0.03 - (eye.y - 0.33)) * (who.two ? 1.3 : 1), mid = high + 0.03 * (who.two ? 1.2 : 1) - span / 2; look(mid, span);
  if (who.thing && !who.hold) { const o = who.thing === "ball" ? B.ballMesh(0.1) : THINGS[who.thing](); o.scale.multiplyScalar((who.big ?? 1) * 1.02); o.position.set(0.5 * span * 0.8 - 0.07, mid - span * 0.3, 0.3); if (who.thing !== "ball") { o.rotation.y -= 0.3; o.rotation.z -= 0.1; } B.scene.add(o); extra.push(o); }
  const url = B.shot(q); for (const m of made) m.gone(); for (const o of extra) B.scene.remove(o); return url;
}
/** A thing from the shop, on its own. */
export async function item(id: string, w = 280, h = 280, q = 0.88) { const o = id === "ball" ? B.ballMesh(0.13) : ITEMS[id](), g = new T.Group(); g.add(o); B.size(w, h); g.rotation.set(0.12, id === "release" ? 0.25 : -0.42, 0); B.scene.add(g); B.hemi.intensity = 1.1; B.key.intensity = 3; B.key.position.set(1.5, 3, 3); B.side.color.set("#8fc0ff"); B.side.intensity = 2.4; B.side.position.set(-3, 1.4, -0.5); g.updateMatrixWorld(true); const bb = new T.Box3().setFromObject(g), c = bb.getCenter(new T.Vector3()), s = bb.getSize(new T.Vector3()); B.cam.fov = 22; B.cam.up.set(0, 1, 0); B.cam.position.set(c.x, c.y + 0.05, c.z + (Math.max(s.x, s.y) * 0.56) / Math.tan((11 * Math.PI) / 180)); B.cam.lookAt(c); B.cam.updateProjectionMatrix(); const u = B.shot(q); B.scene.remove(g); return u; }
const q = new URLSearchParams(location.search), BG = ["#1747a6", "#b3181e", "#0f7a4a", "#d98a10", "#4a2a8a", "#148a9a"];
(async () => {
  await document.fonts.load("40px CrSlab").catch(() => 0); await B.ready(); (window as never as { ids: string[] }).ids = Object.keys(WHO);
  if (q.get("set") === "try") { const ids = q.get("items") ? Object.keys(ITEMS) : q.get("ids")?.split(",") ?? Object.keys(WHO); for (const [i, id] of Array.from(ids.entries())) { const f = document.createElement("span"); f.style.cssText = "display:inline-block;position:relative;font:13px sans-serif;color:#fff;margin:2px"; const im = new Image(); try { im.src = ITEMS[id] && q.get("items") ? await item(id) : await draw(id); } catch (e) { console.error(id, String(e)); } im.style.cssText = `display:block;background:radial-gradient(circle at 50% 35%,#fff5,transparent 65%),${BG[i % 6]};width:${q.get("w") ?? 150}px`; f.append(im, Object.assign(document.createElement("b"), { textContent: id, style: "position:absolute;left:4px;top:2px" })); document.body.append(f); } }
  setTimeout(() => ((window as never as { __sheetDone: boolean }).__sheetDone = true), 300);
})().catch((e) => { console.error(e); document.body.append(String(e.stack)); });
(window as never as { draw: unknown; item: unknown; items: string[] }).draw = draw; Object.assign(window, { item, items: Object.keys(ITEMS) });

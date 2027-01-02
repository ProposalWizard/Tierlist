import * as B from "./rig";
/** The eleven: always the same man behind the same number. [preset, build] */
export const ELEVEN: Record<number, number> = { 1: 22, 2: 8, 3: 23, 4: 64, 5: 2, 6: 25, 7: 15, 8: 53, 9: 16, 10: 54, 11: 1 };
type V3 = [number, number, number];
/** One picture per action: the clip and its moment, how far he is turned, where the camera stands and looks (from his hips), the lens, and where the ball is. */
export const KINDS: Record<string, { clip: string; t: number; yaw: number; from: V3; at: V3; fov: number; roll: number; foot?: "L" | "R"; off: V3; rim: string; mood: string }> = {
  pass: { clip: "pass_inside", t: 0.57, yaw: 0.42, from: [0.2, 0.62, 2.25], at: [-0.17, 1.13, 0], fov: 41, roll: 0.07, foot: "R", off: [0.14, -0.02, 0.24], rim: "#6fc4ff", mood: "neutral" },
  dribble: { clip: "sprint", t: 0.45, yaw: 0.42, from: [-0.12, 0.6, 2.45], at: [-0.17, 1.04, 0], fov: 43, roll: -0.09, off: [-0.36, -0.55, 0.62], rim: "#ffe27a", mood: "smug" },
  cross: { clip: "chip", t: 0.7, yaw: 0.95, from: [0.2, 0.6, 2.45], at: [-0.13, 1.03, 0], fov: 43, roll: 0.05, off: [0.34, -0.5, 0.75], rim: "#7dffb8", mood: "neutral" },
  shot: { clip: "volley", t: 0.6, yaw: -0.5, from: [-0.1, 0.72, 2.3], at: [-0.26, 1.13, 0], fov: 43, roll: -0.1, foot: "R", off: [-0.06, 0.05, 0.2], rim: "#ffa45a", mood: "angry" },
};
export const KITS: Record<string, { shirt: string; trim: string; shorts?: string; socks?: string }> = { first: { shirt: "#f4f1ea", trim: "#d01f2e" }, wings: { shirt: "#ff5b93", trim: "#16131f" }, old: { shirt: "#1d1b22", trim: "#f0b429" }, money: { shirt: "#6b35d6", trim: "#ffd23e" } };
export async function draw(k: string, num: number, kit: string, w = 320, h = 448, q = 0.86) {
  const c = KINDS[k], m = await B.man(B.PR.PLAYER_PRESETS[ELEVEN[num]], `cup-${num}`, { kit: num === 1 ? { shirt: "#1f9a5b", trim: "#0e2a1c", shorts: "#0e2a1c" } : KITS[kit], num }), ball = B.ballMesh(0.125); B.scene.add(m.p.root, ball); B.size(w, h);
  B.P3.poseClips(m.p, [[c.clip, c.t, 1]]); m.p.root.rotation.y = c.yaw; m.p.root.updateMatrixWorld(true); const hip = B.bone(m, "Hips"); m.p.root.position.set(-hip.x, 0, -hip.z); m.p.root.updateMatrixWorld(true);
  m.face?.set({ face: B.FIE.blendEmotions({ [c.mood]: 1 }), blink: 0 } as never);
  const at = c.foot ? B.bone(m, c.foot === "R" ? "RightFoot" : "LeftFoot") : B.bone(m, "Hips"); ball.position.set(at.x + c.off[0], Math.max(0.11, at.y + c.off[1]), at.z + c.off[2]);
  B.cam.fov = c.fov; B.cam.position.set(...c.from); B.cam.up.set(Math.sin(c.roll), Math.cos(c.roll), 0); B.cam.lookAt(...c.at); B.cam.updateProjectionMatrix(); B.hemi.intensity = 0.62; B.hemi.groundColor.set(c.rim); B.key.intensity = 3.1; B.key.position.set(2.2, 3.4, 2.2); B.side.color.set(c.rim); B.side.intensity = 2.4; B.side.position.set(-3, 1.2, -0.6); B.setToonRim(B.T, { color: c.rim, strength: 1.5, from: [-0.6, 0.45, -1] });
  const url = B.shot(q); m.gone(); B.scene.remove(ball); return url;
}
const q = new URLSearchParams(location.search);
(async () => {
  const clips = await B.ready(); (window as never as { clips: unknown }).clips = clips; const BG: Record<string, string> = { pass: "#1747a6", dribble: "#d98a10", cross: "#0f7a4a", shot: "#b3181e" };
  if (q.get("set") === "try") { const nums = (q.get("nums") ?? "9").split(",").map(Number); for (const n of nums) for (const k of Object.keys(KINDS)) { const im = new Image(); im.src = await draw(k, n, q.get("kit") ?? "first"); im.style.cssText = `background:radial-gradient(circle at 60% 35%,#fff6,transparent 60%),${BG[k]};width:${q.get("w") ?? 240}px;margin:3px;border-radius:8px`; document.body.append(im); } }
  setTimeout(() => ((window as never as { __sheetDone: boolean }).__sheetDone = true), 300);
})().catch((e) => { console.error(e); document.body.append(String(e.stack)); });
(window as never as { draw: unknown }).draw = draw;

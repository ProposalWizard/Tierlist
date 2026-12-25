/**
 * Every move the 3D men of Read the Game use, in one small file.
 *   python3 tools/read-the-game/skills.py /tmp/skills.glb     our own skill moves
 *   node tools/read-the-game/moves.mjs /tmp/skills.glb        writes public/read-the-game/moves.bin and moves.json
 * The motion-capture moves come from public/star/anims3d/mocap.glb (licence there), the hand-made ones from football.glb.
 */
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."), req = createRequire(path.join(ROOT, "package.json")), FPS = 24;
const { MeshoptDecoder } = await import(req.resolve("three/examples/jsm/libs/meshopt_decoder.module.js")); await MeshoptDecoder.ready;
const TAKE = { "public/star/anims3d/mocap.glb": ["idle", "jog", "run", "sprint", "kick_r", "kick_l", "shot_low", "header_stand", "shuffle_l", "shuffle_r", "dive_left", "dive_right", "dive_left_high", "dive_right_high", "celebrate_fist", "applause", "frustrated"], "public/star/anims3d/football.glb": ["ready_shuffle", "poke_tackle", "juggle", "volley"] };
if (process.argv[2]) TAKE[process.argv[2]] = null;
const BONES = ["Hips", "Spine02", "Spine01", "Spine", "neck", "Head", ...["Left", "Right"].flatMap((s) => ["Shoulder", "Arm", "ForeArm", "Hand", "UpLeg", "Leg", "Foot", "ToeBase"].map((n) => s + n))];
const NUM = { SCALAR: 1, VEC3: 3, VEC4: 4 }, clips = {}, Q = [], H = []; let at = 0;
for (const [file, want] of Object.entries(TAKE)) {
  const d = fs.readFileSync(path.resolve(ROOT, file)), n = d.readUInt32LE(12), j = JSON.parse(d.subarray(20, 20 + n)), bin = d.subarray(28 + n), views = j.bufferViews.map((v) => { const m = v.extensions?.EXT_meshopt_compression; if (!m) return bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength); const o = new Uint8Array(m.count * m.byteStride); MeshoptDecoder.decodeGltfBuffer(o, m.count, m.byteStride, bin.subarray(m.byteOffset ?? 0, (m.byteOffset ?? 0) + m.byteLength), m.mode, m.filter); return o; });
  const read = (i) => { const a = j.accessors[i], v = views[a.bufferView], k = NUM[a.type], size = { 5126: 4, 5123: 2, 5122: 2, 5120: 1, 5121: 1 }[a.componentType], stride = j.bufferViews[a.bufferView].byteStride ?? j.bufferViews[a.bufferView].extensions?.EXT_meshopt_compression?.byteStride ?? k * size, D = new DataView(v.buffer, v.byteOffset, v.byteLength), out = []; for (let e = 0; e < a.count; e++) for (let c = 0; c < k; c++) { const p = (a.byteOffset ?? 0) + e * stride + c * size, x = a.componentType === 5126 ? D.getFloat32(p, true) : a.componentType === 5122 ? D.getInt16(p, true) : a.componentType === 5120 ? D.getInt8(p) : a.componentType === 5123 ? D.getUint16(p, true) : D.getUint8(p); out.push(a.normalized ? (a.componentType === 5122 ? Math.max(-1, x / 32767) : a.componentType === 5120 ? Math.max(-1, x / 127) : x) : x); } return { v: out, k, n: a.count }; };
  const info = j.scenes[0].extras?.clips ?? {};
  for (const a of j.animations) {
    if (want && !want.includes(a.name)) continue;
    const ch = {}; let secs = 0; for (const c of a.channels) { const s = a.samplers[c.sampler], t = read(s.input).v, v = read(s.output); ch[`${j.nodes[c.target.node].name}.${c.target.path}`] = { t, v }; secs = Math.max(secs, t[t.length - 1]); }
    const look = (c, t) => { let i = 0; while (i < c.t.length - 2 && c.t[i + 1] <= t) i++; const u = Math.min(1, Math.max(0, (t - c.t[i]) / Math.max(1e-6, c.t[i + 1] - c.t[i]))), k = c.v.k, A = c.v.v.slice(i * k, i * k + k), B = c.v.v.slice((i + 1) * k, (i + 1) * k + k); if (!B.length) return A; const dot = k === 4 ? A.reduce((s, x, e) => s + x * B[e], 0) : 1, r = A.map((x, e) => x * (1 - u) + (dot < 0 ? -1 : 1) * B[e] * u); if (k === 4) { const l = Math.hypot(...r); return r.map((x) => x / l); } return r; };
    const N = Math.round(secs * FPS) + 1; for (let f = 0; f < N; f++) { const t = Math.min(secs, (f / (N - 1)) * secs); for (const b of BONES) { const c = ch[`${b}.rotation`], node = j.nodes.find((x) => x.name === b); for (const x of c ? look(c, t) : node.rotation ?? [0, 0, 0, 1]) Q.push(Math.round(x * 32767)); } H.push(...look(ch["Hips.translation"], t)); }
    const { contact, ball, end, touches, loop, balls, freeze, way, touch } = info[a.name] ?? {}; clips[a.name] = { n: N, at, secs, loop: loop || undefined, contact, ball, end, touches: want ? touches : undefined, balls, freeze, way, touch }; at += N;
  }
}
const q = Int16Array.from(Q), h = Float32Array.from(H), out = path.join(ROOT, "public/read-the-game"); fs.writeFileSync(path.join(out, "moves.bin"), Buffer.concat([Buffer.from(q.buffer), Buffer.from(h.buffer)]));
fs.writeFileSync(path.join(out, "moves.json"), JSON.stringify({ fps: FPS, bones: BONES, frames: at, clips })); console.log(Object.keys(clips).length, "moves,", at, "pictures,", Math.round(fs.statSync(path.join(out, "moves.bin")).size / 1024), "KB");

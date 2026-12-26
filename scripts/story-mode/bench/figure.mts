/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * WHAT SOMEBODY WEARS, without a browser or a graphics card: the story's cast on their real bodies, in their real
 * clothes, posed by a real clip and drawn as flat pictures (one row a person: front, side, back). For cutting coats
 * and caps (lib/star/storyMode/storyWear.ts); how they look in a scene is film.mjs and the test page's ?page=cast.
 *
 *   npx tsx scripts/story-mode/bench/figure.mts --who=dad,len --clip=idle:0.4,walk:0.3 [--views=25,90,180] [--head|--chest] [--place=kitchen] [--ch=1] [--id=scene] [--out=<dir>]
 *   --pose=fold-arms[:0.7]   a hold on top of the clip, as the director puts it there, and how deep his hands go into him (cm)
 *   --ground                 he sits on the ground (the clip's chair is under it)
 */
import * as fs from "node:fs";
import * as path from "node:path";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { MiniCanvas, MiniPath } from "../setbench/peek/minicanvas";

(globalThis as any).document = { createElement: () => new MiniCanvas(), createElementNS: () => new MiniCanvas() };
(globalThis as any).Path2D = MiniPath;

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = /^--([^=]+)(?:=(.*))?$/.exec(a); return m ? [m[1], m[2] ?? "1"] : [a, "1"]; })) as Record<string, string>;
const { Img, THREE, nodeLoader, pose, person: matchMan, loadAll } = await import("../../walk3d/lib.mts");
const { createStubPeople } = await import("../../../lib/star/cutscene/peopleStub");
const { CLIP_ALIASES } = await import("../../../lib/star/cutscene/presets/clips");
const { applyPose, seatedLegs, kneeRest } = await import("../../../lib/star/cutscene/perform3d");
const { castMember, CAST_IDS } = await import("../../../lib/star/storyMode/cast");

const who = args.who === "all" || !args.who ? CAST_IDS : args.who.split(","), clips = (args.clip ?? "idle:0.4").split(",").map((c) => c.split(":")), views = (args.views ?? "25,90,180").split(",").map(Number);
const out = args.out ?? ".", H = Number(args.h ?? (args.head ? 330 : args.chest ? 420 : 520)), W = args.head ? 300 : args.chest ? 380 : Math.round(H * 0.56), dpr = 2;
fs.mkdirSync(out, { recursive: true });
const people = createStubPeople({ T: THREE as any, SkeletonUtils: SkeletonUtils as any, loader: nodeLoader, body: "new" });

type Layer = { mesh: any; colour: (i: number) => [number, number, number] };
const srgb = (c: any): [number, number, number] => { const k = c.clone().convertLinearToSRGB(); return [k.r * 255, k.g * 255, k.b * 255]; };
/** What is drawn of him, and in which colours. */
function layers(actor: any): Layer[] {
  const list: Layer[] = [], p = actor.person ?? actor.p, u = p.u ?? {};
  p.root.traverse((o: any) => {
    if (!o.isMesh || !o.visible || /ink|outline/i.test(o.name) || o === p.outline || o.material?.side === THREE.BackSide) return;
    for (let q = o.parent; q; q = q.parent) if (!q.visible) return;
    const g = o.geometry, C = g.getAttribute("color"), G = g.getAttribute("aGarment");
    if (G && o.name === "Cloth") {
      const sh = { uniforms: {} as any, vertexShader: "", fragmentShader: "" };
      o.material.onBeforeCompile(sh);
      const cols = sh.uniforms.uCol.value.map(srgb);
      list.push({ mesh: o, colour: (i) => cols[Math.round(G.getX(i))] ?? [200, 0, 200] });
    } else if (C && o.material?.vertexColors) list.push({ mesh: o, colour: (i) => srgb(new THREE.Color(C.getX(i), C.getY(i), C.getZ(i))) });
    else if (o === p.body) { const s = u.uSkinTone?.value, c = s ? srgb(new THREE.Color(s.x, s.y, s.z)) : ([215, 170, 140] as [number, number, number]); list.push({ mesh: o, colour: () => c }); }
    else { const c = /hair/i.test(o.name) && u.uHairK?.value ? (u.uHairK.value.isColor ? u.uHairK.value : new THREE.Color(u.uHairK.value.x, u.uHairK.value.y, u.uHairK.value.z)) : o.material?.color, k = c ? srgb(c) : ([120, 90, 70] as [number, number, number]); if (/hair/i.test(o.name) && args.list) console.log(o.name, k); list.push({ mesh: o, colour: () => k }); }
  });
  return list;
}

/** How far his hands are inside his trunk, thighs or head: the deepest point (cm), by part, on his own skin and clothes. */
function inside(actor: any, L: Layer[]): string {
  const part = (n: string) => (/Hand/.test(n) ? (n.startsWith("Left") ? "hand L" : "hand R") : /ForeArm/.test(n) ? (n.startsWith("Left") ? "fore L" : "fore R") : /Arm$/.test(n) ? "" : /UpLeg/.test(n) ? "thigh" : /Spine|Hips/.test(n) ? "trunk" : /Head|neck/i.test(n) ? "head" : "");
  const pts: { p: any; n: any; k: string }[] = [], v = new THREE.Vector3(), q = new THREE.Vector3();
  for (const { mesh } of L) {
    if (!mesh.isSkinnedMesh || !/Body|Cloth/.test(mesh.name)) continue;
    const g = mesh.geometry, P = g.getAttribute("position"), N = g.getAttribute("normal"), si = g.getAttribute("skinIndex"), sw = g.getAttribute("skinWeight"), step = 1;
    for (let i = 0; i < P.count; i += step) {
      let b = 0; for (let e = 1; e < 4; e++) if (sw.getComponent(i, e) > sw.getComponent(i, b)) b = e;
      const bone = mesh.skeleton.bones[si.getComponent(i, b)], k = part(bone.name); if (!k) continue;
      mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld);
      const m = new THREE.Matrix4().multiplyMatrices(bone.matrixWorld, mesh.skeleton.boneInverses[si.getComponent(i, b)]).multiply(mesh.bindMatrix);
      q.set(N.getX(i), N.getY(i), N.getZ(i)).transformDirection(m);
      pts.push({ p: v.clone(), n: q.clone(), k });
    }
  }
  const worst: Record<string, number> = {}, G = new Map<string, typeof pts>(), key = (x: number, y: number, z: number) => `${x}|${y}|${z}`, f = (x: number) => Math.floor(x / 0.05);
  for (const t of pts) { const c = key(f(t.p.x), f(t.p.y), f(t.p.z)); (G.get(c) ?? G.set(c, []).get(c)!).push(t); }
  for (const a of pts) {
    if (!a.k.startsWith("hand")) continue;
    const near: Record<string, [number, number]> = {}, X = f(a.p.x), Y = f(a.p.y), Z = f(a.p.z);
    for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const t of G.get(key(X + x, Y + y, Z + z)) ?? []) { if (t.k === a.k || t.k.at(-1) === a.k.at(-1)) continue; const d = t.p.distanceTo(a.p); if (d < (near[t.k]?.[0] ?? 0.09)) near[t.k] = [d, q.copy(a.p).sub(t.p).dot(t.n)]; }
    for (const k in near) if (near[k][1] < 0) { const n = `${a.k} in ${k}`; worst[n] = Math.max(worst[n] ?? 0, -near[k][1] * 100); }
  }
  return Object.entries(worst).filter(([, d]) => d > 0.5).map(([k, d]) => `${k} ${d.toFixed(1)}`).join(", ") || "clear";
}

/** One view: turned by `yaw` degrees, flat shading in two tones, an ink line where the depth jumps. */
function draw(L: Layer[], yaw: number, cy: number, tall: number): InstanceType<typeof Img> {
  const w = W * dpr, h = H * dpr, img = new Img(w, h, 236), zb = new Float32Array(w * h).fill(-1e9), a = (-yaw * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), k = h / tall, v = new THREE.Vector3();
  const light = new THREE.Vector3(-0.45, 0.6, 0.66).normalize();
  for (const { mesh, colour } of L) {
    const g = mesh.geometry, P = g.getAttribute("position"), ix = g.index, n = P.count, S = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld); S[i * 3] = v.x * ca + v.z * sa; S[i * 3 + 1] = v.y; S[i * 3 + 2] = -v.x * sa + v.z * ca; }
    const T = ix ? ix.count : n;
    for (let t = 0; t < T; t += 3) {
      const q = [0, 1, 2].map((e) => (ix ? ix.getX(t + e) : t + e)), X = q.map((i) => w / 2 + S[i * 3] * k), Y = q.map((i) => h / 2 - (S[i * 3 + 1] - cy) * k), Z = q.map((i) => S[i * 3 + 2]);
      const e1 = [S[q[1] * 3] - S[q[0] * 3], S[q[1] * 3 + 1] - S[q[0] * 3 + 1], Z[1] - Z[0]], e2 = [S[q[2] * 3] - S[q[0] * 3], S[q[2] * 3 + 1] - S[q[0] * 3 + 1], Z[2] - Z[0]];
      const N = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(N[0], N[1], N[2]) || 1, inside = N[2] < 0;
      const d = ((inside ? -1 : 1) * (N[0] * light.x + N[1] * light.y + N[2] * light.z)) / l, s = (d > 0.35 ? 1 : d > -0.05 ? 0.82 : 0.66) * (inside ? 0.7 : 1), c = colour(q[0]);
      const den = (Y[1] - Y[2]) * (X[0] - X[2]) + (X[2] - X[1]) * (Y[0] - Y[2]);
      if (Math.abs(den) < 1e-9) continue;
      for (let y = Math.max(0, Math.floor(Math.min(...Y))); y <= Math.min(h - 1, Math.ceil(Math.max(...Y))); y++) for (let x = Math.max(0, Math.floor(Math.min(...X))); x <= Math.min(w - 1, Math.ceil(Math.max(...X))); x++) {
        const l1 = ((Y[1] - Y[2]) * (x + 0.5 - X[2]) + (X[2] - X[1]) * (y + 0.5 - Y[2])) / den, l2 = ((Y[2] - Y[0]) * (x + 0.5 - X[2]) + (X[0] - X[2]) * (y + 0.5 - Y[2])) / den, l3 = 1 - l1 - l2;
        if (l1 < 0 || l2 < 0 || l3 < 0) continue;
        const z = l1 * Z[0] + l2 * Z[1] + l3 * Z[2], o = y * w + x;
        if (z > zb[o]) { zb[o] = z; img.px(x, y, [c[0] * s, c[1] * s, c[2] * s]); }
      }
    }
  }
  const ink = new Uint8Array(img.d);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const o = y * w + x; if (Math.max(zb[o - 1], zb[o + 1], zb[o - w], zb[o + w]) - zb[o] > 0.03) ink.set([24, 25, 30], o * 3); }
  img.d = ink;
  // halved, so the edges are smooth
  const small = new Img(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let e = 0; e < 3; e++) small.d[(y * W + x) * 3 + e] = (img.d[(y * 2 * w + x * 2) * 3 + e] + img.d[(y * 2 * w + x * 2 + 1) * 3 + e] + img.d[((y * 2 + 1) * w + x * 2) * 3 + e] + img.d[((y * 2 + 1) * w + x * 2 + 1) * 3 + e]) / 4;
  return small;
}

if (args.search) {
  const men = await Promise.all(who.map(async (id) => { const m = castMember(id, { id: "", chapter: 1, place: "kitchen" } as never), actor: any = await people.create({ id, role: m.role, look: m.look, outline: true, castShadow: false } as any), L = layers(actor); return { id, actor, p: actor.person ?? actor.p, L }; }));
  let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647), base = (args.from ?? "0,0.035,0.05,0.45,-0.03,0.1,-0.12,0.3,-1,0.75").split(",").map(Number), span = [0.08, 0.06, 0.05, 0.25, 0.06, 0.06, 0.3, 0.3, 0.5, 0.5];
  let best = 1e9, at = base;
  for (let n = 0; n < Number(args.search); n++) {
    const P = n ? at.map((v, i) => v + (rnd() - 0.5) * 2 * span[i] * (n < Number(args.search) / 2 ? 1 : 0.35)) : base; (globalThis as any).__fold = P;
    const box = [[-0.09, 0.03], [-0.03, 0.08], [0.03, 0.115], [0.1, 0.6], [-0.08, 0.03], [0.05, 0.125], [-0.4, 0.2], [0, 0.6], [-1.6, -0.4], [0.4, 1.4]]; let sum = P.reduce((k, v, i) => k + 20000 * Math.max(0, box[i][0] - v, v - box[i][1]) ** 2, 0); const said: string[] = [];
    for (const { id, actor, p, L } of men) for (const [clip, t] of clips) {
      const him = { p, meshes: L.map((l) => l.mesh).filter((o: any) => o.isSkinnedMesh), parts: [], k: 1 } as any;
      pose(him, clip, Number(t)); actor.beginFrame?.(); applyPose(actor, "fold-arms", 1, { T: THREE, t: 1.3, local: 1.3, yaw: 0, root: [0, 0, 0], seed: 0.4 });
      p.root.updateMatrixWorld(true); for (const o of him.meshes) o.skeleton.update();
      const w = inside(actor, L), d = [...w.matchAll(/ (\d+\.\d)/g)].map((x) => Number(x[1])); sum += d.reduce((a, b) => a + b * b, 0); said.push(`${id} ${w}`);
      if (sum >= best) break;
    }
    if (sum < best) { best = sum; at = P; console.log(n, sum.toFixed(1), P.map((v) => v.toFixed(3)).join(","), "|", said.join(" | ")); }
  }
  process.exit(0);
}

/** How wide his arms are, as a share of his height: the skin across the arm (90th of 100 points' distance, both ways), stood at rest. */
function arms(L: Layer[]): string {
  const say: string[] = []; let k = 1;
  for (const { mesh } of L) {
    if (mesh.name !== "Body" && mesh.name !== "Cloth") continue;
    const si = mesh.geometry.getAttribute("skinIndex"), sw = mesh.geometry.getAttribute("skinWeight"), B = mesh.skeleton.bones, v = new THREE.Vector3();
    mesh.updateWorldMatrix(true, true); mesh.skeleton.update();
    const at = (n: string) => new THREE.Vector3().setFromMatrixPosition(B.find((b: any) => b.name === n)!.matrixWorld);
    let top = -9, low = 9; const n = si.count, P: [string, THREE.Vector3][] = [];
    for (let i = 0; i < n; i++) { mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld); top = Math.max(top, v.y); low = Math.min(low, v.y); let b = 0; for (let q = 1; q < 4; q++) if (sw.getComponent(i, q) > sw.getComponent(i, b)) b = q; P.push([B[si.getComponent(i, b)].name, v.clone()]); }
    if (mesh.name === "Body") { k = 1.8 / (top - low); say.push(`tall ${(top - low).toFixed(2)} m; at 1.80 m:`); }
    for (const side of ["Left", "Right"]) for (const [name, a, b, mid] of [["upper arm", "Arm", "ForeArm", 0.4], ["forearm", "ForeArm", "Hand", 0.3]] as [string, string, string, number][]) {
      const A = at(side + a), ax = at(side + b).sub(A), len = ax.length(); ax.normalize();
      const u = new THREE.Vector3(0.3, 0.2, 1).cross(ax).normalize(), w = ax.clone().cross(u), pts = P.filter(([q, p]) => q === side + a && Math.abs(p.clone().sub(A).dot(ax) / len - mid) < 0.12).map(([, p]) => p.clone().sub(A));
      if (pts.length < 6) continue;
      let min = 9, max = 0; for (let g = 0; g < 12; g++) { const d = u.clone().multiplyScalar(Math.cos(g * Math.PI / 12)).addScaledVector(w, Math.sin(g * Math.PI / 12)), t = pts.map((q) => q.dot(d)), W = Math.max(...t) - Math.min(...t); min = Math.min(min, W); max = Math.max(max, W); }
      say.push(`${mesh.name} ${side} ${name} ${(100 * k * min).toFixed(1)} x ${(100 * k * max).toFixed(1)} cm`);
    }
  }
  return say.join(" · ");
}

const scene = { id: args.id ?? "", chapter: Number(args.ch ?? 1), place: args.place ?? "kitchen" };
for (const id of who) {
  const over = { ...(args.wear ? JSON.parse(args.wear) : null), ...(args.on ? { on: JSON.parse(args.on) } : null) }, m = castMember(/:/.test(id) ? "you" : id, scene, over as never), t0 = performance.now();
  if (args.bare) delete (m.look as any).extras;
  // --who=h1:c2 : a match player as the match makes him (head : build), in his kit
  const actor: any = /^\w\d:\w\d$/.test(id) ? { person: (await matchMan(await loadAll(), id.split(":")[0] as never, id.split(":")[1] as never)).p } : await people.create({ id, role: m.role, look: m.look, outline: true, castShadow: false } as any), p = actor.person ?? actor.p, L = layers(actor), extra = L.find((l) => l.mesh.name === "StoryWear");
  console.log(`${id}: made in ${Math.round(performance.now() - t0)} ms · ${L.map((l) => l.mesh.name || "?").join(" ")}${extra ? ` · extras ${Math.round(extra.mesh.geometry.getAttribute("position").count / 3)} triangles` : ""}`);
  if (args.arms) console.log(`  ${id} ${arms(L)}`);
  if (args.tris) console.log(`  ${id} triangles: ${L.map((l) => `${l.mesh.name} ${(l.mesh.geometry.index?.count ?? l.mesh.geometry.getAttribute("position").count) / 3}`).join(", ")}`);
  const sheet = new Img(W * views.length * clips.length, H);
  for (const [ci, [clip, t]] of clips.entries()) {
    const him = { p, meshes: L.map((l) => l.mesh).filter((o: any) => o.isSkinnedMesh), parts: [], k: 1 } as any;
    const did = [clip, ...((CLIP_ALIASES as any)[clip] ?? []).map((c: any) => c.clip)].some((c) => { try { pose(him, c, Number(t ?? 0.3)); return true; } catch { return false; } });
    if (!did) { console.log(`  no clip ${clip}`); continue; }
    // --about=folded:1.2  what he does with his arms while he waits (three3d/stoodAbout.ts)
    if (args.about) { const { standAbout } = await import("../../../lib/star/three3d/stoodAbout"), [how, at] = args.about.split(":"); standAbout(THREE as any, actor, how as any, Number(at ?? 1), 0.3); p.root.updateMatrixWorld(true); for (const o of him.meshes) o.skeleton.update(); console.log(`  ${id} ${clip}:${t} ${args.about} ${inside(actor, L)}`); }
    if (args.pose || args.ground) {
      const [name, amt] = (args.pose ?? "stand").split(":"), root: [number, number, number] = [0, args.ground ? -0.36 : 0, 0], c = { T: THREE, t: 1.3, local: 1.3, yaw: 0, root, seed: 0.4 };
      if (args.ground) { p.root.position.y = -0.36; p.root.updateMatrixWorld(true); }
      if (args.pose) applyPose(actor, name as never, Number(amt ?? 1), c);
      if (/seat|sit/.test(clip)) { seatedLegs(THREE, actor, 0, 0, 1); if (args.ground) kneeRest(actor, c, 1); }
      if (args.clear) actor.clearArms?.(1, []);
      p.root.updateMatrixWorld(true); for (const o of him.meshes) o.skeleton.update();
      console.log(`  ${id} ${clip}:${t} ${args.pose ?? ""} ${inside(actor, L)}`);
    }
    const head = p.bones.Head.getWorldPosition(new THREE.Vector3());
    views.forEach((yaw, vi) => { const pic = args.head ? draw(L, yaw, head.y + 0.08, 0.5) : args.chest ? draw(L, yaw, head.y - 0.22, 0.8) : draw(L, yaw, 0.98, 2.2); pic.text(`${id} ${clip}`, 6, H - 14, [60, 60, 66], 1); sheet.blit(pic, W * (ci * views.length + vi), 0); });
  }
  sheet.save(path.join(out, `${id.replace(":", "-")}${args.head ? "-head" : args.chest ? "-chest" : ""}.png`));
}
people.dispose();

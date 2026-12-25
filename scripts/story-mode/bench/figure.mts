/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * WHAT SOMEBODY WEARS, without a browser or a graphics card: the story's cast on their real bodies, in their real
 * clothes, posed by a real clip and drawn as flat pictures (one row a person: front, side, back). For cutting coats
 * and caps (lib/star/storyMode/storyWear.ts); how they look in a scene is film.mjs and the test page's ?page=cast.
 *
 *   npx tsx scripts/story-mode/bench/figure.mts --who=dad,len --clip=idle:0.4,walk:0.3 [--views=25,90,180] [--head|--chest] [--place=kitchen] [--ch=1] [--id=scene] [--out=<dir>]
 */
import * as fs from "node:fs";
import * as path from "node:path";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { MiniCanvas, MiniPath } from "../setbench/peek/minicanvas";

(globalThis as any).document = { createElement: () => new MiniCanvas(), createElementNS: () => new MiniCanvas() };
(globalThis as any).Path2D = MiniPath;

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = /^--([^=]+)(?:=(.*))?$/.exec(a); return m ? [m[1], m[2] ?? "1"] : [a, "1"]; })) as Record<string, string>;
const { Img, THREE, nodeLoader, pose } = await import("../../walk3d/lib.mts");
const { createStubPeople } = await import("../../../lib/star/cutscene/peopleStub");
const { CLIP_ALIASES } = await import("../../../lib/star/cutscene/presets/clips");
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

const scene = { id: args.id ?? "", chapter: Number(args.ch ?? 1), place: args.place ?? "kitchen" };
for (const id of who) {
  const over = { ...(args.wear ? JSON.parse(args.wear) : null), ...(args.on ? { on: JSON.parse(args.on) } : null) }, m = castMember(id, scene, over as never), t0 = performance.now();
  if (args.bare) delete (m.look as any).extras;
  const actor: any = await people.create({ id, role: m.role, look: m.look, outline: true, castShadow: false } as any), p = actor.person ?? actor.p, L = layers(actor), extra = L.find((l) => l.mesh.name === "StoryWear");
  console.log(`${id}: made in ${Math.round(performance.now() - t0)} ms · ${L.map((l) => l.mesh.name || "?").join(" ")}${extra ? ` · extras ${Math.round(extra.mesh.geometry.getAttribute("position").count / 3)} triangles` : ""}`);
  const sheet = new Img(W * views.length * clips.length, H);
  for (const [ci, [clip, t]] of clips.entries()) {
    const him = { p, meshes: L.map((l) => l.mesh).filter((o: any) => o.isSkinnedMesh), parts: [], k: 1 } as any;
    const did = [clip, ...((CLIP_ALIASES as any)[clip] ?? []).map((c: any) => c.clip)].some((c) => { try { pose(him, c, Number(t ?? 0.3)); return true; } catch { return false; } });
    if (!did) { console.log(`  no clip ${clip}`); continue; }
    // --about=folded:1.2  what he does with his arms while he waits (three3d/stoodAbout.ts)
    if (args.about) { const { standAbout } = await import("../../../lib/star/three3d/stoodAbout"), [how, at] = args.about.split(":"); standAbout(THREE as any, actor, how as any, Number(at ?? 1), 0.3); }
    const head = p.bones.Head.getWorldPosition(new THREE.Vector3());
    views.forEach((yaw, vi) => { const pic = args.head ? draw(L, yaw, head.y + 0.08, 0.5) : args.chest ? draw(L, yaw, head.y - 0.22, 0.8) : draw(L, yaw, 0.98, 2.2); pic.text(`${id} ${clip}`, 6, H - 14, [60, 60, 66], 1); sheet.blit(pic, W * (ci * views.length + vi), 0); });
  }
  sheet.save(path.join(out, `${id}${args.head ? "-head" : args.chest ? "-chest" : ""}.png`));
}
people.dispose();

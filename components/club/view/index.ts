/** The picture of your club. See lib/club/view-api.ts for what the game may ask of it. */
import * as THREE from "three";
import { FOOT, LAND, SQUARE, type CameraPose, type ClubState, type ClubView, type CreateClubView, type Kind, type Quality, type Thing } from "@/lib/club/view-api";
import { ClubSet, lookOf, stepOf, type Model } from "./set";
import { leafDepth, loadSkins, shared, skinMaterial } from "./skin";
import { Land, rng, wx } from "./land";
import { People } from "./people";
import { RaidShow } from "./raid";
import { Bits, scaffold, shutters, site } from "./extras";

const YAW = Math.PI / 4, TILT = 0.76, FOV = 22, CLOSE = 13;
const TREE: Record<string, string> = { tree: "oak.1", bush: "bush.1" };
const many = new Set<Kind>(["tree", "bush", "wall", "road"]);
const cx = (t: Thing) => wx(t.x + t.w / 2), cz = (t: Thing) => wx(t.y + t.h / 2);
const keyFor = (set: ClubSet, k: Kind, level: number) => TREE[k] ?? set.key(k, lookOf(k, level));

/** Warm sky one side, cool the other, grass below: what shiny and shaded things see. */
function skyRoom(): THREE.Scene {
  const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "varying vec3 p; void main(){ vec3 d = normalize(p); float s = max(0., dot(d, normalize(vec3(-.25, .45, .85)))); vec3 up = mix(vec3(1.05, .86, .66), vec3(.42, .60, .92), smoothstep(-.02, .55, d.y)); vec3 c = mix(vec3(.24, .22, .11), up, smoothstep(-.12, .05, d.y)); c += vec3(1., .72, .38) * (pow(s, 6.) * 1.1 + pow(s, 80.) * 7.); gl_FragColor = vec4(c, 1.); }" }))); return s;
}

export const createClubView: CreateClubView = (canvas, opt = {}) => {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" }); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.info.autoReset = false;
  const u = shared(), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1, 10, 900), set = new ClubSet(); let quality: Quality = opt.quality && opt.quality !== "auto" ? opt.quality : "high", auto = !opt.quality || opt.quality === "auto";
  const pm = new THREE.PMREMGenerator(gl), room = skyRoom(); scene.environment = pm.fromScene(room, 0.02).texture; pm.dispose();
  const sun = new THREE.DirectionalLight("#ffd9a0", 4.6), fill = new THREE.HemisphereLight("#a9c6f2", "#7c7a3c", 0.55); sun.castShadow = true; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.shadow.radius = 2.2; scene.add(sun, sun.target, fill); scene.fog = new THREE.Fog("#d9c39a", 260, 520); scene.background = new THREE.Color("#d9c39a");
  const mat = skinMaterial(u), leaf = skinMaterial(u, true), leafD = leafDepth(u), land = new Land(u); scene.add(land.group);
  const still = new THREE.Group(), crowdG = new THREE.Group(), glow = new THREE.Group(); scene.add(still, crowdG, glow); let people: People | null = null; const bits = new Bits(); scene.add(bits.group); let sigLand = "", sigFolk = "";
  const dim = skinMaterial({ ...u, uNight: { value: 0 } }, false, true), shut = new Map<string, THREE.Mesh>(), shook = new Map<string, number>(); let raid: RaidShow | null = null, raiding = false;
  const works = new Map<string, { mesh: THREE.Mesh; key: string }>(), pop = new Map<string, number>(), shots = new Map<string, Promise<string>>();
  // the squares under a building being placed: drawn over everything, so the model never hides them
  const tiles = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.86, 1.86).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5, depthWrite: false, depthTest: false, toneMapped: false }), 200); tiles.frustumCulled = false; tiles.visible = false; tiles.renderOrder = 6; tiles.setColorAt(0, new THREE.Color()); scene.add(tiles); let ghostMesh: THREE.Mesh | null = null, ghostAt: Parameters<ClubView["ghost"]>[0] = null;
  let state: ClubState | null = null, W = 1, H = 1, dead = false, paused = false, slow = 0, time = 0, dusk = 0, duskTo = 0, fps = 60, chosen: string | null = null; const built = new Map<string, { mesh: THREE.Mesh; key: string; t: Thing; m: Model }>();
  const pose: CameraPose = { x: LAND / 2, y: LAND / 2, zoom: 0 }; let glide: { a: CameraPose; b: CameraPose; t: number; d: number } | null = null, vel: [number, number] | null = null;

  const inst = (key: string, at: { x: number; z: number; ry?: number; k?: number; ky?: number }[], leaves = false, cast = true, tint?: () => THREE.Color) => {
    const m = set.models.get(key); if (!m || !at.length) return null; const q = new THREE.InstancedMesh(m.geo, leaves ? leaf : mat, at.length), o = new THREE.Object3D(); at.forEach((a, i) => { o.position.set(a.x, 0, a.z); o.rotation.y = a.ry ?? 0; const k = a.k ?? 1; o.scale.set(k, k * (a.ky ?? 1), k); o.updateMatrix(); q.setMatrixAt(i, o.matrix); if (tint) q.setColorAt(i, tint()); });
    q.castShadow = cast; q.receiveShadow = true; if (leaves) q.customDepthMaterial = leafD; q.frustumCulled = false; still.add(q); return q;
  };
  const tall = (t: Thing) => 1 + 0.12 * stepOf(t.kind, t.level), size = (b: { t: Thing; mesh: THREE.Mesh }, w = 0) => { const n = stepOf(b.t.kind, b.t.level), k = 1 + 0.02 * n; b.mesh.scale.set(k * (1 - w * 0.6), (1 + 0.08 * n) * (1 + w), k * (1 - w * 0.6)); };
  /** beaten in an attack: sheeted up, lights off */
  function closed(id: string, on: boolean) {
    const b = built.get(id), was = shut.get(id); if (on === !!was) return; if (b?.t.kind === "stadium") crowdG.visible = !on; gl.shadowMap.needsUpdate = true; if (was) { scene.remove(was); was.geometry.dispose(); shut.delete(id); if (b) b.mesh.material = mat; return; } if (!b) return;
    const q = new THREE.Mesh(shutters(b.t.w * SQUARE, b.t.h * SQUARE, b.t.kind === "stadium" ? 2.6 : b.m.top), mat); q.castShadow = q.receiveShadow = true; q.position.copy(b.mesh.position).setY(0); scene.add(q); shut.set(id, q); b.mesh.material = dim;
  }
  /** Trees, fences, the town: everything drawn many at once. */
  function scatter(s: ClubState) {
    still.children.slice().forEach((c) => { still.remove(c); (c as THREE.InstancedMesh).dispose?.(); }); const extra: { key: string; x: number; z: number; ry: number }[] = [], R = rng(77), o = s.open, oak: { x: number; z: number; ry: number; k: number; ky?: number }[] = [], birch: typeof oak = [], bush: typeof oak = [], rock: typeof oak = [], tuft: typeof oak = [];
    for (const t of s.things) if (t.kind === "tree") (((t.x * 7 + t.y * 3) % 3) ? oak : birch).push({ x: cx(t), z: cz(t), ry: t.x * 1.7 + t.y, k: 0.8 + ((t.x * 13 + t.y * 5) % 7) * 0.035 }); else if (t.kind === "bush") bush.push({ x: cx(t), z: cz(t), ry: t.x, k: 0.8 });
    // the wild land you have not opened, thick at the far edge, thinner toward you so the ground shows
    const spots: [number, number][] = [], free = (x: number, z: number, d: number) => spots.every(([a, b]) => (a - x) ** 2 + (b - z) ** 2 > d * d);
    for (let i = 0; i < 900 && spots.length < 140; i++) { const x = (R() - 0.5) * (LAND * 2 + 12), z = (R() - 0.5) * (LAND * 2 + 12), gx = x / 2 + LAND / 2, gy = z / 2 + LAND / 2; const inside = gx > o.x0 - 0.9 && gx < o.x1 + 0.9 && gy > o.y0 - 0.9 && gy < o.y1 + 0.9; if (inside || Math.max(Math.abs(x), Math.abs(z)) > LAND + 4.5) continue; const front = gx > o.x1 || gy > o.y1; if (!free(x, z, front ? 4.6 : 3.3) || (front && R() < 0.35)) continue; spots.push([x, z]); const p = R(); (p < 0.5 ? oak : p < 0.76 ? birch : p < 0.93 ? bush : rock).push({ x, z, ry: R() * 6.3, k: 0.85 + R() * 0.4 }); }
    for (let i = 0; i < 44; i++) { const a = R() * 200 - 100, far = LAND + 22 + R() * R() * 60; if (R() < 0.5) oak.push({ x: a, z: -far - 4, ry: R() * 6, k: 1 + R() * 0.6 }); else oak.push({ x: -far - 4, z: a, ry: R() * 6, k: 1 + R() * 0.6 }); }
    for (let i = 0; i < 22; i++) { const a = R() * 150 - 75, f = LAND + 15 + R() * 24; if (R() < 0.5) birch.push({ x: a, z: f, ry: R() * 6, k: 0.9 + R() * 0.5 }); else oak.push({ x: f, z: a, ry: R() * 6, k: 0.9 + R() * 0.4 }); }
    for (let i = 0; i < 600; i++) { const x = (R() - 0.5) * (LAND * 2 + 10), z = (R() - 0.5) * (LAND * 2 + 10), gx = x / 2 + LAND / 2, gy = z / 2 + LAND / 2; if (gx > o.x0 - 0.2 && gx < o.x1 + 0.2 && gy > o.y0 - 0.2 && gy < o.y1 + 0.2) continue; tuft.push({ x, z, ry: R() * 6, k: 0.8 + R() * 0.9 }); }
    const c = new THREE.Color(), tint = () => c.setHSL(0.13 + R() * 0.1, 0.35 + R() * 0.3, 0.72 + R() * 0.16);
    inst("oak.1", oak, true, true, tint); inst("birch.1", birch, true, true, tint); inst("bush.1", bush, true, true, tint); inst("rocks.1", rock); inst("tuft.1", tuft, false, false); for (const [l, k] of [[oak, "oak.1"], [birch, "birch.1"], [bush, "bush.1"], [rock, "rocks.1"]] as const) for (const a of l) extra.push({ key: k, x: a.x, z: a.z, ry: a.ry });
    const f: typeof oak = [], whole = o.x1 - o.x0 >= LAND, gapX = new Set(s.things.filter((t) => t.kind === "road" && (t.y === o.y1 - 1 || t.y === o.y0)).map((t) => t.x + "," + t.y)), gapY = new Set(s.things.filter((t) => t.kind === "road" && (t.x === o.x1 - 1 || t.x === o.x0)).map((t) => t.x + "," + t.y));
    for (let x = o.x0; x < o.x1; x++) { if (!gapX.has(x + "," + o.y0)) f.push({ x: wx(x + 0.5), z: wx(o.y0), ry: 0, k: 1 }); if (!gapX.has(x + "," + (o.y1 - 1))) f.push({ x: wx(x + 0.5), z: wx(o.y1), ry: 0, k: 1 }); } for (let y = o.y0; y < o.y1; y++) { if (!gapY.has(o.x0 + "," + y)) f.push({ x: wx(o.x0), z: wx(y + 0.5), ry: Math.PI / 2, k: 1 }); if (!gapY.has(o.x1 - 1 + "," + y)) f.push({ x: wx(o.x1), z: wx(y + 0.5), ry: Math.PI / 2, k: 1 }); }
    inst(whole ? "fence.2" : "fence.1", f); const E = LAND + 18, row = [-1, 0].map((i) => ({ x: i * 25.5 + 2, z: -E, ry: 0 })), row2 = [-1, 0].map((i) => ({ x: -E, z: i * 25.5 + 2, ry: Math.PI / 2 })); inst("terrace.1", [...row, ...row2]); [...row, ...row2].forEach((r) => extra.push({ key: "terrace.1", ...r }));
    const walls = s.things.filter((t) => t.kind === "wall"), on = new Map(walls.map((t) => [t.x + "," + t.y, t])); for (const l of [1, 2, 3]) { const w = walls.filter((t) => lookOf("wall", t.level) === l); inst(`wall.${l}`, w.map((t) => ({ x: cx(t), z: cz(t), ky: tall(t) }))); inst(`wallx.${l}`, w.filter((t) => on.has(t.x + 1 + "," + t.y)).map((t) => ({ x: cx(t), z: cz(t), ky: tall(t) }))); inst(`wallz.${l}`, w.filter((t) => on.has(t.x + "," + (t.y + 1))).map((t) => ({ x: cx(t), z: cz(t), ky: tall(t) }))); }
    // what a level brings before the building itself changes: a flag and a lamp, then a second flag and bunting along the front
    type Spot = { x: number; z: number; k?: number; ky?: number }; const poles: Spot[] = [], posts: Spot[] = [], strings: Spot[] = []; for (const t of s.things) { const n = many.has(t.kind) ? 0 : stepOf(t.kind, t.level); if (!n) continue; const a = t.w - 0.3, b = t.h - 0.3, x = cx(t), z = cz(t); poles.push({ x: x - a, z: z - b, k: 1.1 }); posts.push({ x: x + a, z: z + b }); if (n > 1) { poles.push({ x: x + a, z: z - b, k: 1.1 }); posts.push({ x: x - a, z: z + b }); for (let i = 0; i < t.w; i++) strings.push({ x: x + (i - (t.w - 1) / 2) * 2 * (a / t.w), z: z + b, k: a / t.w, ky: t.w / a }); } }
    inst("flag.1", poles); inst("lamp.1", posts); inst("bunting.1", strings);
    return extra;
  }
  /** Everyone in the ground: those with a seat are only head and shoulders. */
  function crowd() {
    crowdG.children.slice().forEach((c) => { crowdG.remove(c); (c as THREE.InstancedMesh).dispose(); }); const R = rng(3), c = new THREE.Color(), o = new THREE.Object3D();
    for (const [key, seat] of [["fan.1", 0], ["sitter.1", 1]] as const) {
      const g = set.models.get(key), at: number[][] = []; built.forEach(({ t, m }) => m.fans.forEach((f) => f[4] === seat && (seat || f[1] >= 0.2) && at.push([cx(t) + f[0], f[1], cz(t) + f[2], f[3]]))); if (!g || !at.length) continue; const q = new THREE.InstancedMesh(g.geo, fanMat, at.length);
      at.forEach((a, i) => { o.position.set(a[0], a[1], a[2]); o.rotation.y = (a[3] * Math.PI) / 180 + (R() - 0.5) * 0.5; o.scale.setScalar(1 + R() * 0.12); o.updateMatrix(); q.setMatrixAt(i, o.matrix); const p = R(); q.setColorAt(i, p < 0.46 ? u.uKit1.value : p < 0.68 ? u.uKit2.value : c.setHSL(R(), 0.25, 0.25 + R() * 0.35)); }); q.frustumCulled = false; q.receiveShadow = true; crowdG.add(q);
    }
  }
  const fanMat = new THREE.MeshStandardMaterial({ roughness: 0.9 }); fanMat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aCol, aExt; varying vec3 vC; varying float vS;").replace("#include <begin_vertex>", "#include <begin_vertex>\nfloat id = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9, 78.2))) * 43758.5); vS = aExt.y / 255.; vC = aCol.b > .9 && aCol.r < .1 ? mix(vec3(.86, .55, .36), vec3(.16, .07, .03), id * id) : aCol.b > .9 ? mix(vec3(.02), vec3(.22, .12, .05), fract(id * 7.)) : aCol.g > .9 ? vec3(.05, .06, .09) : vec3(-1.);"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vC; varying float vS;").replace("#include <color_fragment>", "diffuseColor.rgb = vC.r < 0. ? vColor : vC;").replace("#include <aomap_fragment>", "reflectedLight.indirectDiffuse *= vS; reflectedLight.indirectSpecular *= vS;"); };
  const glowMat = new THREE.ShaderMaterial({ uniforms: { uNight: u.uNight }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: "varying vec2 q; void main(){ q = uv * 2. - 1.; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }", fragmentShader: "varying vec2 q; uniform float uNight; void main(){ float d = max(0., 1. - length(q)); gl_FragColor = vec4(vec3(1., .60, .26) * d * d * .62 * uNight, 1.); }" });
  function lamps() { glow.children.slice().forEach((c) => { glow.remove(c); (c as THREE.InstancedMesh).dispose(); }); const at: number[][] = []; built.forEach(({ t, m }) => m.lamps.forEach((l) => at.push([cx(t) + l[0] * (l[1] > 5 ? 0.6 : 1), cz(t) + l[2] * (l[1] > 5 ? 0.6 : 1), l[3] * (l[1] > 5 ? 1.5 : 1)]))); if (!at.length) return; const q = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), glowMat, at.length), o = new THREE.Object3D(); at.forEach((a, i) => { o.position.set(a[0], 0.2, a[1]); o.scale.setScalar(a[2]); o.updateMatrix(); q.setMatrixAt(i, o.matrix); }); q.frustumCulled = false; glow.add(q); }

  async function apply(s: ClubState) {
    const keys = new Set(["oak.1", "birch.1", "bush.1", "person.1", "fan.1", "sitter.1", "tuft.1", "rocks.1", "terrace.1", "flag.1", "lamp.1", "bunting.1", "fence.1", "fence.2"]); for (const t of s.things) if (t.kind === "wall") for (const a of ["wall", "wallx", "wallz"]) keys.add(`${a}.${lookOf("wall", t.level)}`); else if (t.kind !== "road") keys.add(keyFor(set, t.kind, t.level));
    await set.need(keys); if (dead || state !== s) return; u.uKit1.value.set(s.kit[0]); u.uKit2.value.set(s.kit[1]);
    const seen = new Set<string>(); for (const t of s.things) { if (many.has(t.kind) || t.level === 0) continue; seen.add(t.id); const key = keyFor(set, t.kind, t.level), was = built.get(t.id), m = set.models.get(key); if (!m) continue; if (was && was.key === key) { was.t = t; size(was); was.mesh.position.set(cx(t), 0, cz(t)); continue; } if (was) scene.remove(was.mesh); const mesh = new THREE.Mesh(m.geo, mat); mesh.castShadow = mesh.receiveShadow = true; mesh.position.set(cx(t), 0, cz(t)); mesh.userData.id = t.id; scene.add(mesh); built.set(t.id, { mesh, key, t, m }); size({ t, mesh }); }
    built.forEach((b, id) => { if (!seen.has(id)) { scene.remove(b.mesh); built.delete(id); } });
    const busy = new Set<string>(); for (const t of s.things) if (t.busy !== undefined || (t.level === 0 && !many.has(t.kind))) {
      busy.add(t.id); const bare = t.level === 0, top = Math.min(8, bare ? 1.8 : (built.get(t.id)?.m.top ?? 3)), key = `${t.w},${t.h},${top.toFixed(1)},${bare}`; let w = works.get(t.id); if (w && w.key !== key) { scene.remove(w.mesh); w.mesh.geometry.dispose(); works.delete(t.id); w = undefined; }
      if (!w) { const mesh = new THREE.Mesh(scaffold(t.w * SQUARE, t.h * SQUARE, top), mat); mesh.castShadow = mesh.receiveShadow = true; if (bare) { const b = new THREE.Mesh(site(t.w * SQUARE, t.h * SQUARE), mat); b.castShadow = b.receiveShadow = true; mesh.add(b); } scene.add(mesh); works.set(t.id, (w = { mesh, key })); } w.mesh.position.set(cx(t), 0, cz(t));
    }
    works.forEach((w, id) => { if (!busy.has(id)) { scene.remove(w.mesh); w.mesh.geometry.dispose(); works.delete(id); } });
    shut.forEach((_, id) => { if (!seen.has(id)) closed(id, false); });
    // the trees, the paths and the people are only laid out again when something they depend on has changed
    const sg = JSON.stringify([s.open, s.kit, s.things.map((t) => [t.kind, t.x, t.y, t.kind === "road" || many.has(t.kind) ? (t.kind === "wall" ? t.level : Math.min(1, t.level)) : lookOf(t.kind, t.level) + stepOf(t.kind, t.level) / 10])]), sf = sg + JSON.stringify([s.crowd, s.players, s.builders, s.things.filter((t) => t.busy !== undefined || t.clearing).map((t) => t.id)]); if (sf === sigFolk) return;
    if (sg !== sigLand) land.paint(s, set, (t) => (many.has(t.kind) || t.level === 0 ? null : keyFor(set, t.kind, t.level)), scatter(s)); sigFolk = sf; people ??= (() => { const p = new People(set.models.get("person.1")!.geo, set.models.get("fan.1")!.geo, u); scene.add(p.group); return p; })(); people.settle(s, Array.from(built.values()).flatMap(({ t, m }) => m.fans.filter((f) => !f[4] && f[1] < 0.2).map((f) => [cx(t) + f[0], f[1], cz(t) + f[2], f[3]]))); if (sg !== sigLand) { crowd(); lamps(); } sigLand = sg; api.ghost(ghostAt); gl.shadowMap.needsUpdate = true; look();
  }

  // ── the eye
  const target = new THREE.Vector3(), ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitP = new THREE.Vector3();
  const wide = () => { const o = state?.open ?? { x0: 0, x1: LAND, y0: 0, y1: LAND }; return Math.max(46, (o.x1 - o.x0) * SQUARE * (0.86 - 0.006 * (o.x1 - o.x0))); };
  const across = () => wide() * Math.pow(CLOSE / wide(), pose.zoom);
  function look() {
    const o = state?.open ?? { x0: 0, x1: LAND, y0: 0, y1: LAND }; pose.zoom = Math.min(1, Math.max(0, pose.zoom)); pose.x = Math.min(o.x1, Math.max(o.x0, pose.x)); pose.y = Math.min(o.y1, Math.max(o.y0, pose.y));
    const span = W < H ? across() : (across() * W) / H, dist = span / 2 / (Math.tan((FOV * Math.PI) / 360) * cam.aspect); target.set(wx(pose.x), 0, wx(pose.y)); const tilt = TILT - pose.zoom * 0.16;
    cam.position.set(target.x + Math.sin(YAW) * Math.cos(tilt) * dist, Math.sin(tilt) * dist, target.z + Math.cos(YAW) * Math.cos(tilt) * dist); cam.lookAt(target); cam.near = Math.max(2, dist * 0.35); cam.far = dist * 3 + 200; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); people?.far(across() > 34); (scene.fog as THREE.Fog).near = dist * 1.06; (scene.fog as THREE.Fog).far = dist * 2.0 + 40; refit();
  }
  let fitted = 0; /** the shadow picture covers what you can see, and is only drawn again when that changes a lot */
  function refit() { const r = Math.min(74, across() * 1.15 + 14), key = Math.round(Math.log2(r) * 3) * 1e4 + Math.round(target.x / (r * 0.3)) * 100 + Math.round(target.z / (r * 0.3)); if (key === fitted) return; fitted = key; const c = sun.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 10; c.far = 320; c.updateProjectionMatrix(); sun.target.position.copy(target); sun.position.copy(target).addScaledVector(u.uSun.value, 160); sun.target.updateMatrixWorld(); gl.shadowMap.needsUpdate = true; }
  const ground = (px: number, py: number) => { ray.setFromCamera(v2.set((px / W) * 2 - 1, 1 - (py / H) * 2), cam); return ray.ray.intersectPlane(flat, hitP) ? hitP : null; };
  const near = (px: number, py: number) => { ray.setFromCamera(v2.set((px / W) * 2 - 1, 1 - (py / H) * 2), cam); return ray.ray.at(cam.position.distanceTo(target) * 0.72, new THREE.Vector3()); };
  /** One building on its own, on nothing, for a menu: 4 by 3. */
  function portrait(key: string): string {
    const m = set.models.get(key); if (!m) return ""; const PW = 384, PH = 288, s2 = new THREE.Scene(), box = m.geo.boundingBox!, c = box.getCenter(new THREE.Vector3()), k2 = new THREE.DirectionalLight("#ffd6a0", 5.2), eye = new THREE.PerspectiveCamera(FOV, PW / PH, 1, 400), night = u.uNight.value;
    u.uNight.value = 0; k2.position.copy(u.uSun.value); s2.environment = scene.environment; s2.environmentIntensity = 0.8; s2.add(new THREE.Mesh(m.geo, /^(oak|birch|bush)/.test(key) ? leaf : mat), k2, new THREE.HemisphereLight("#a9c6f2", "#7c7a3c", 0.6)); eye.position.set(c.x + 80 * Math.sin(YAW) * Math.cos(0.6), c.y + 80 * Math.sin(0.6), c.z + 80 * Math.cos(YAW) * Math.cos(0.6)); eye.lookAt(c); eye.updateMatrixWorld();
    let mx = 0; const q = new THREE.Vector3(); for (let i = 0; i < 8; i++) { q.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(eye); mx = Math.max(mx, Math.abs(q.x), Math.abs(q.y)); } eye.zoom = 0.95 / mx; eye.updateProjectionMatrix();
    const pr = gl.getPixelRatio(), out = document.createElement("canvas"); out.width = PW; out.height = PH; gl.setPixelRatio(1); gl.setSize(PW, PH, false); gl.setClearColor(0, 0); gl.render(s2, eye); out.getContext("2d")!.drawImage(canvas, 0, 0); u.uNight.value = night; gl.setPixelRatio(pr); return out.toDataURL("image/webp", 0.9);
  }
  /** menu pictures wait for each other, so the club itself is drawn again only once after a batch */
  let queue: (() => void)[] = [];
  const flush = () => { if (dead) return; const t = performance.now(); do queue.shift()!(); while (queue.length && performance.now() - t < 40); gl.setSize(W, H, false); gl.render(scene, cam); if (queue.length) setTimeout(flush, 0); };
  const later = (key: string) => new Promise<string>((ok) => { queue.push(() => ok(portrait(key))); if (queue.length === 1) setTimeout(flush, 0); });
  const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function light() { const n = u.uNight.value = Math.min(1, Math.max(0, dusk)); sun.color.setRGB(1, 0.72 - 0.26 * n, 0.40 - 0.12 * n); sun.intensity = 6.6 * (1 - n) + 0.35 * n; fill.intensity = 0.55 + 1.5 * n; fill.color.set("#a9c6f2").lerp(new THREE.Color("#4a62b8"), n); scene.environmentIntensity = 0.72 * (1 - n) + 0.34 * n; gl.toneMappingExposure = 1.04 + 0.35 * n; (scene.fog as THREE.Fog).color.set("#dcc49a").lerp(new THREE.Color("#2b3358"), n); (scene.background as THREE.Color).copy((scene.fog as THREE.Fog).color); }
  function step(dt: number) {
    if (dead || paused || !dt) return; time += dt; fps += (1 / dt - fps) * 0.05; if (auto && fps < 40 && quality !== "low") { if ((slow += dt) > 2.5) { tier(quality === "high" ? "mid" : "low"); slow = 0; fps = 60; } } else slow = 0; u.uTime.value = time; if (dusk !== duskTo) { dusk += Math.sign(duskTo - dusk) * Math.min(Math.abs(duskTo - dusk), dt * 0.35); light(); }
    if (glide) { glide.t += dt * 1000; const k = ease(Math.min(1, glide.t / glide.d)); for (const q of ["x", "y", "zoom"] as const) pose[q] = glide.a[q] + (glide.b[q] - glide.a[q]) * k; if (glide.t >= glide.d) glide = null; look(); } else if (vel) { api.camera.pan(vel[0] * dt, vel[1] * dt); const k = Math.exp(-dt * 5); vel = [vel[0] * k, vel[1] * k]; if (Math.hypot(...vel) < 8) vel = null; }
    built.forEach((b, id) => { const y = id === chosen ? 0.6 + Math.sin(time * 4) * 0.1 : 0; b.mesh.position.y += (y - b.mesh.position.y) * Math.min(1, dt * 14); const p = pop.get(id); if (p !== undefined) { const q = p + dt; if (q > 0.7) { pop.delete(id); size(b); } else { pop.set(id, q); const w = Math.exp(-q * 6) * Math.sin(q * 20) * 0.16; size(b, w); } } });
    shook.forEach((q, id) => { const b = built.get(id), n = q + dt; if (!b) { shook.delete(id); return; } const a = n > 0.32 ? 0 : Math.sin(n * 70) * 0.13 * (1 - n / 0.32); b.mesh.position.x = cx(b.t) + a; b.mesh.position.z = cz(b.t) - a * 0.6; if (n > 0.32) shook.delete(id); else shook.set(id, n); });
    if (ghostMesh) ghostMesh.position.y = 0.45 + Math.sin(time * 4) * 0.08; if (bits.busy) bits.step(dt, near); if (!raiding) people?.step(dt, target.x, target.z, across() * Math.max(0.8, (H / W) * 0.8) + 5); gl.info.reset(); gl.render(scene, cam);
  }
  const DPR = { low: 1.25, mid: 1.6, high: 2 }, SH = { low: 1024, mid: 2048, high: 3072 };
  function tier(q: Quality) { quality = q; gl.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, DPR[q])); sun.shadow.mapSize.set(SH[q], SH[q]); sun.shadow.map?.dispose(); sun.shadow.map = null; gl.shadowMap.needsUpdate = true; gl.setSize(W, H, false); }
  const api: ClubView = {
    ready: (async () => { await Promise.all([loadSkins(u, quality === "low" ? 256 : 512), set.open()]); if (state) await apply(state); })(),
    setState(s) { state = s; void api.ready.then(() => apply(s)); },
    pick(px, py) { const g = ground(px, py), fx = g ? g.x / SQUARE + LAND / 2 : -1, fy = g ? g.z / SQUARE + LAND / 2 : -1; const h = ray.intersectObjects(Array.from(built.values(), (b) => b.mesh), false)[0]; let id: string | null = (h?.object.userData.id as string | undefined) ?? null; const x = Math.floor(fx), y = Math.floor(fy); if (!id) id = state?.things.find((t) => x >= t.x && x < t.x + t.w && y >= t.y && y < t.y + t.h)?.id ?? null; return { x, y, fx, fy, id }; },
    project(x, y, up = 0) { const p = new THREE.Vector3(wx(x), up, wx(y)).project(cam); return { x: ((p.x + 1) / 2) * W, y: ((1 - p.y) / 2) * H }; },
    top: (id) => { const b = built.get(id); return b ? b.m.top * b.mesh.scale.y : 2; }, select(id) { chosen = id; },
    picture(kind, level) { const id = `${kind}.${lookOf(kind, level)}`; let p = shots.get(id); if (!p) shots.set(id, (p = api.ready.then(async () => { const k = kind === "road" ? "" : keyFor(set, kind, level); if (!k) return ""; await set.need(new Set([k])); return dead ? "" : later(k); }))); return p; },
    ghost(g) {
      const moved = g?.of !== ghostAt?.of; ghostAt = g; built.forEach((b, id) => (b.mesh.visible = !(g?.of && g.of === id))); works.forEach((b, id) => (b.mesh.visible = !(g?.of && g.of === id))); land.grid(g ? 1 : 0); tiles.visible = !!g; if (moved) gl.shadowMap.needsUpdate = true; if (!g) { if (ghostMesh) scene.remove(ghostMesh); ghostMesh = null; return; }
      const f = FOOT[g.kind], bad = new Set((g.bad ?? []).map((b) => b.join())), o = new THREE.Object3D(), c = new THREE.Color(); let n = 0; for (let a = 0; a < f[0]; a++) for (let b = 0; b < f[1]; b++) { o.position.set(wx(g.x + a + 0.5), 0.14, wx(g.y + b + 0.5)); o.updateMatrix(); tiles.setMatrixAt(n, o.matrix); tiles.setColorAt(n++, c.set((bad.size ? !bad.has(`${g.x + a},${g.y + b}`) : g.ok) ? "#5fe05a" : "#ff3b2f")); } tiles.count = n; tiles.instanceMatrix.needsUpdate = tiles.instanceColor!.needsUpdate = true;
      const key = g.kind === "road" ? "" : keyFor(set, g.kind, g.level), at = () => ghostMesh!.position.set(wx(g.x + f[0] / 2), ghostMesh!.position.y || 0.45, wx(g.y + f[1] / 2)); if (ghostMesh && ghostMesh.userData.key === key) return void at(); if (ghostMesh) scene.remove(ghostMesh); ghostMesh = null; if (!key) return;
      const put = () => { const m = set.models.get(key); if (!m || ghostMesh || ghostAt?.kind !== g.kind || dead) return; ghostMesh = new THREE.Mesh(m.geo, /^(oak|birch|bush)/.test(key) ? leaf : mat); ghostMesh.receiveShadow = true; ghostMesh.userData.key = key; scene.add(ghostMesh); at(); }; if (set.models.has(key)) put(); else void set.need(new Set([key])).then(() => ghostAt && api.ghost(ghostAt));
    },
    collect(id, what, to = { x: W / 2, y: 40 }) { const b = built.get(id); if (b) { bits.coins(new THREE.Vector3(cx(b.t), b.m.top + 0.6, cz(b.t)), to, what, Math.max(0.4, across() / 38)); pop.set(id, 0.12); } },
    celebrate(id) { const b = built.get(id); if (b && state) { bits.dust(cx(b.t), cz(b.t), b.t.w * SQUARE, b.t.h * SQUARE, state.kit); pop.set(id, 0); } },
    camera: {
      get: () => ({ ...pose }), set(p, ms = 0) { vel = null; const b = { ...pose, ...p }; if (ms) glide = { a: { ...pose }, b, t: 0, d: ms }; else { glide = null; Object.assign(pose, b); look(); } },
      pan(dx, dy) { glide = null; const a = ground(W / 2, H / 2)?.clone(), b = ground(W / 2 - dx, H / 2 - dy); if (a && b) { pose.x += (b.x - a.x) / SQUARE; pose.y += (b.z - a.z) / SQUARE; look(); } },
      zoomBy(k, px, py) { glide = null; const a = ground(px, py)?.clone(); pose.zoom -= Math.log(k) / Math.log(CLOSE / wide()); look(); const b = ground(px, py); if (a && b) { pose.x += (a.x - b.x) / SQUARE; pose.y += (a.z - b.z) / SQUARE; look(); } }, fling(vx, vy) { glide = null; vel = [vx, vy]; },
    },
    raid(r) {
      if (!r) { if (!raiding) return; raiding = false; raid?.hide(); if (people) people.group.visible = true; Array.from(shut.keys()).forEach((id) => closed(id, false)); return; }
      raiding = true; if (people) people.group.visible = false; const a = set.models.get("person.1"), b = set.models.get("fan.1"); if (!a || !b || dead) return; if (!raid) { raid = new RaidShow(a.geo, b.geo, u); scene.add(raid.group); }
      for (const id in r.hurt) closed(id, r.hurt[id] <= 0); shut.forEach((_, id) => { if (!(id in r.hurt)) closed(id, false); });
      raid.show(r, (id) => { const q = built.get(id); return q ? { x: cx(q.t), z: cz(q.t), top: api.top(id), w: q.t.w * SQUARE } : null; }, across());
    },
    hit(id) { const b = built.get(id); if (b) { shook.set(id, 0); bits.puff(cx(b.t), cz(b.t), b.t.w * SQUARE, b.t.h * SQUARE, Math.min(4, b.m.top)); } },
    setDusk(v) { duskTo = v; if (!time) { dusk = v; light(); } }, setQuality(q) { auto = q === "auto"; if (q !== "auto") tier(q); },
    resize() { W = canvas.clientWidth || 390; H = canvas.clientHeight || 664; cam.aspect = W / H; tier(quality); look(); }, pause(v) { paused = v; }, step,
    stats: () => ({ draws: gl.info.render.calls, triangles: gl.info.render.triangles, fps: Math.round(fps), quality }),
    dispose() { dead = true; land.dispose(); bits.dispose(); raid?.dispose(); dim.dispose(); shut.forEach((m) => m.geometry.dispose()); tiles.geometry.dispose(); (tiles.material as THREE.Material).dispose(); works.forEach((w) => w.mesh.geometry.dispose()); people?.dispose(); set.dispose(); [mat, leaf, leafD, fanMat, glowMat].forEach((m) => m.dispose()); u.uSkin.value?.dispose(); u.uBump.value?.dispose(); u.uLeaf.value?.dispose(); scene.environment?.dispose(); gl.dispose(); },
  };
  light(); api.resize(); return api;
};
export { FOOT };

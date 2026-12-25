/** The picture of your club. See lib/club/view-api.ts for what the game may ask of it. */
import * as THREE from "three";
import { FOOT, LAND, SQUARE, type CameraPose, type ClubState, type ClubView, type CreateClubView, type Kind, type Quality, type Thing } from "@/lib/club/view-api";
import { ClubSet, lookOf, type Model } from "./set";
import { leafDepth, loadSkins, shared, skinMaterial } from "./skin";
import { Land, rng, wx } from "./land";
import { People } from "./people";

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
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.info.autoReset = false;
  const u = shared(), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1, 10, 900), set = new ClubSet(); let quality: Quality = opt.quality && opt.quality !== "auto" ? opt.quality : "high", auto = !opt.quality || opt.quality === "auto";
  const pm = new THREE.PMREMGenerator(gl), room = skyRoom(); scene.environment = pm.fromScene(room, 0.02).texture; pm.dispose();
  const sun = new THREE.DirectionalLight("#ffd9a0", 4.6), fill = new THREE.HemisphereLight("#a9c6f2", "#7c7a3c", 0.55); sun.castShadow = true; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.shadow.radius = 2.2; scene.add(sun, sun.target, fill); scene.fog = new THREE.Fog("#d9c39a", 260, 520); scene.background = new THREE.Color("#d9c39a");
  const mat = skinMaterial(u), leaf = skinMaterial(u, true), leafD = leafDepth(u), land = new Land(u); scene.add(land.group);
  const still = new THREE.Group(), crowdG = new THREE.Group(), glow = new THREE.Group(); scene.add(still, crowdG, glow); let people: People | null = null;
  let state: ClubState | null = null, W = 1, H = 1, dead = false, paused = false, time = 0, dusk = 0, duskTo = 0, fps = 60, chosen: string | null = null; const built = new Map<string, { mesh: THREE.Mesh; key: string; t: Thing; m: Model }>();
  const pose: CameraPose = { x: LAND / 2, y: LAND / 2, zoom: 0 }; let glide: { a: CameraPose; b: CameraPose; t: number; d: number } | null = null, vel: [number, number] | null = null;

  const inst = (key: string, at: { x: number; z: number; ry?: number; k?: number; ky?: number }[], leaves = false, cast = true, tint?: () => THREE.Color) => {
    const m = set.models.get(key); if (!m || !at.length) return null; const q = new THREE.InstancedMesh(m.geo, leaves ? leaf : mat, at.length), o = new THREE.Object3D(); at.forEach((a, i) => { o.position.set(a.x, 0, a.z); o.rotation.y = a.ry ?? 0; const k = a.k ?? 1; o.scale.set(k, k * (a.ky ?? 1), k); o.updateMatrix(); q.setMatrixAt(i, o.matrix); if (tint) q.setColorAt(i, tint()); });
    q.castShadow = cast; q.receiveShadow = true; if (leaves) q.customDepthMaterial = leafD; q.frustumCulled = false; still.add(q); return q;
  };
  /** Trees, fences, the town: everything drawn many at once. */
  function scatter(s: ClubState) {
    still.children.slice().forEach((c) => { still.remove(c); (c as THREE.InstancedMesh).dispose?.(); }); const extra: { key: string; x: number; z: number; ry: number }[] = [], R = rng(77), o = s.open, oak: { x: number; z: number; ry: number; k: number; ky?: number }[] = [], birch: typeof oak = [], bush: typeof oak = [], rock: typeof oak = [], tuft: typeof oak = [];
    for (const t of s.things) if (t.kind === "tree") (((t.x * 7 + t.y * 3) % 3) ? oak : birch).push({ x: cx(t), z: cz(t), ry: t.x * 1.7 + t.y, k: 0.8 + ((t.x * 13 + t.y * 5) % 7) * 0.035 }); else if (t.kind === "bush") bush.push({ x: cx(t), z: cz(t), ry: t.x, k: 0.8 });
    // the wild land you have not opened, thick at the far edge, thinner toward you so the ground shows
    const spots: [number, number][] = [], free = (x: number, z: number, d: number) => spots.every(([a, b]) => (a - x) ** 2 + (b - z) ** 2 > d * d);
    for (let i = 0; i < 900 && spots.length < 160; i++) { const x = (R() - 0.5) * (LAND * 2 + 12), z = (R() - 0.5) * (LAND * 2 + 12), gx = x / 2 + LAND / 2, gy = z / 2 + LAND / 2; const inside = gx > o.x0 - 0.9 && gx < o.x1 + 0.9 && gy > o.y0 - 0.9 && gy < o.y1 + 0.9; if (inside || Math.max(Math.abs(x), Math.abs(z)) > LAND + 4.5) continue; const front = gx > o.x1 || gy > o.y1; if (!free(x, z, front ? 4.6 : 3.3) || (front && R() < 0.35)) continue; spots.push([x, z]); const p = R(); (p < 0.5 ? oak : p < 0.76 ? birch : p < 0.93 ? bush : rock).push({ x, z, ry: R() * 6.3, k: 0.85 + R() * 0.4 }); }
    for (let i = 0; i < 60; i++) { const a = R() * 200 - 100, far = LAND + 22 + R() * R() * 60; if (R() < 0.5) oak.push({ x: a, z: -far - 4, ry: R() * 6, k: 1 + R() * 0.6 }); else oak.push({ x: -far - 4, z: a, ry: R() * 6, k: 1 + R() * 0.6 }); }
    for (let i = 0; i < 28; i++) { const a = R() * 150 - 75, f = LAND + 15 + R() * 24; if (R() < 0.5) birch.push({ x: a, z: f, ry: R() * 6, k: 0.9 + R() * 0.5 }); else oak.push({ x: f, z: a, ry: R() * 6, k: 0.9 + R() * 0.4 }); }
    for (let i = 0; i < 900; i++) { const x = (R() - 0.5) * (LAND * 2 + 10), z = (R() - 0.5) * (LAND * 2 + 10), gx = x / 2 + LAND / 2, gy = z / 2 + LAND / 2; if (gx > o.x0 - 0.2 && gx < o.x1 + 0.2 && gy > o.y0 - 0.2 && gy < o.y1 + 0.2) continue; tuft.push({ x, z, ry: R() * 6, k: 0.8 + R() * 0.9 }); }
    const c = new THREE.Color(), tint = () => c.setHSL(0.13 + R() * 0.1, 0.35 + R() * 0.3, 0.72 + R() * 0.16);
    inst("oak.1", oak, true, true, tint); inst("birch.1", birch, true, true, tint); inst("bush.1", bush, true, true, tint); inst("rocks.1", rock); inst("tuft.1", tuft, false, false); for (const [l, k] of [[oak, "oak.1"], [birch, "birch.1"], [bush, "bush.1"], [rock, "rocks.1"]] as const) for (const a of l) extra.push({ key: k, x: a.x, z: a.z, ry: a.ry });
    const f: typeof oak = [], whole = o.x1 - o.x0 >= LAND, gapX = new Set(s.things.filter((t) => t.kind === "road" && (t.y === o.y1 - 1 || t.y === o.y0)).map((t) => t.x + "," + t.y)), gapY = new Set(s.things.filter((t) => t.kind === "road" && (t.x === o.x1 - 1 || t.x === o.x0)).map((t) => t.x + "," + t.y));
    for (let x = o.x0; x < o.x1; x++) { if (!gapX.has(x + "," + o.y0)) f.push({ x: wx(x + 0.5), z: wx(o.y0), ry: 0, k: 1 }); if (!gapX.has(x + "," + (o.y1 - 1))) f.push({ x: wx(x + 0.5), z: wx(o.y1), ry: 0, k: 1 }); } for (let y = o.y0; y < o.y1; y++) { if (!gapY.has(o.x0 + "," + y)) f.push({ x: wx(o.x0), z: wx(y + 0.5), ry: Math.PI / 2, k: 1 }); if (!gapY.has(o.x1 - 1 + "," + y)) f.push({ x: wx(o.x1), z: wx(y + 0.5), ry: Math.PI / 2, k: 1 }); }
    inst(whole ? "fence.2" : "fence.1", f); const E = LAND + 18, row = [-1, 0, 1].map((i) => ({ x: i * 25.5 + 4, z: -E, ry: 0 })), row2 = [-1, 0, 1].map((i) => ({ x: -E, z: i * 25.5 + 4, ry: Math.PI / 2 })); inst("terrace.1", [...row, ...row2]); [...row, ...row2].forEach((r) => extra.push({ key: "terrace.1", ...r }));
    const walls = s.things.filter((t) => t.kind === "wall"), on = new Map(walls.map((t) => [t.x + "," + t.y, t])); for (const l of [1, 2, 3]) { const w = walls.filter((t) => lookOf("wall", t.level) === l); inst(`wall.${l}`, w.map((t) => ({ x: cx(t), z: cz(t) }))); inst(`wallx.${l}`, w.filter((t) => on.has(t.x + 1 + "," + t.y)).map((t) => ({ x: cx(t), z: cz(t) }))); inst(`wallz.${l}`, w.filter((t) => on.has(t.x + "," + (t.y + 1))).map((t) => ({ x: cx(t), z: cz(t) }))); }
    return extra;
  }
  function crowd() {
    crowdG.children.slice().forEach((c) => { crowdG.remove(c); (c as THREE.InstancedMesh).dispose(); }); const g = set.models.get("fan.1"); if (!g) return; const at: number[][] = []; built.forEach(({ t, m }) => m.fans.forEach((f) => (f[4] || f[1] >= 0.2) && at.push([cx(t) + f[0], f[1], cz(t) + f[2], f[3], f[4]]))); if (!at.length) return;
    const q = new THREE.InstancedMesh(g.geo, fanMat, at.length), o = new THREE.Object3D(), R = rng(3), c = new THREE.Color(); at.forEach((a, i) => { o.position.set(a[0], a[1] - (a[4] ? 0.35 : 0), a[2]); o.rotation.y = (a[3] * Math.PI) / 180 + (R() - 0.5) * 0.5; o.scale.setScalar(1 + R() * 0.12); o.updateMatrix(); q.setMatrixAt(i, o.matrix); const p = R(); q.setColorAt(i, p < 0.52 ? u.uKit1.value : p < 0.74 ? u.uKit2.value : c.setHSL(R(), 0.25, 0.25 + R() * 0.35)); }); q.frustumCulled = false; q.receiveShadow = true; crowdG.add(q);
  }
  const fanMat = new THREE.MeshStandardMaterial({ roughness: 0.9 }); fanMat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aCol, aExt; varying vec3 vC; varying float vS;").replace("#include <begin_vertex>", "#include <begin_vertex>\nfloat id = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9, 78.2))) * 43758.5); vS = aExt.y / 255.; vC = aCol.b > .9 && aCol.r < .1 ? mix(vec3(.86, .55, .36), vec3(.16, .07, .03), id * id) : aCol.b > .9 ? mix(vec3(.02), vec3(.22, .12, .05), fract(id * 7.)) : aCol.g > .9 ? vec3(.05, .06, .09) : vec3(-1.);"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vC; varying float vS;").replace("#include <color_fragment>", "diffuseColor.rgb = vC.r < 0. ? vColor : vC;").replace("#include <aomap_fragment>", "reflectedLight.indirectDiffuse *= vS; reflectedLight.indirectSpecular *= vS;"); };
  const glowMat = new THREE.ShaderMaterial({ uniforms: { uNight: u.uNight }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: "varying vec2 q; void main(){ q = uv * 2. - 1.; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }", fragmentShader: "varying vec2 q; uniform float uNight; void main(){ float d = max(0., 1. - length(q)); gl_FragColor = vec4(vec3(1., .60, .26) * d * d * .62 * uNight, 1.); }" });
  function lamps() { glow.children.slice().forEach((c) => { glow.remove(c); (c as THREE.InstancedMesh).dispose(); }); const at: number[][] = []; built.forEach(({ t, m }) => m.lamps.forEach((l) => at.push([cx(t) + l[0] * (l[1] > 5 ? 0.6 : 1), cz(t) + l[2] * (l[1] > 5 ? 0.6 : 1), l[3] * (l[1] > 5 ? 1.5 : 1)]))); if (!at.length) return; const q = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), glowMat, at.length), o = new THREE.Object3D(); at.forEach((a, i) => { o.position.set(a[0], 0.2, a[1]); o.scale.setScalar(a[2]); o.updateMatrix(); q.setMatrixAt(i, o.matrix); }); q.frustumCulled = false; glow.add(q); }

  async function apply(s: ClubState) {
    const keys = new Set(["oak.1", "birch.1", "bush.1", "person.1", "fan.1", "tuft.1", "rocks.1", "terrace.1", "fence.1", "fence.2"]); for (const t of s.things) if (t.kind === "wall") for (const a of ["wall", "wallx", "wallz"]) keys.add(`${a}.${lookOf("wall", t.level)}`); else if (t.kind !== "road") keys.add(keyFor(set, t.kind, t.level));
    await set.need(keys); if (dead || state !== s) return; u.uKit1.value.set(s.kit[0]); u.uKit2.value.set(s.kit[1]);
    const seen = new Set<string>(); for (const t of s.things) { if (many.has(t.kind) || t.level === 0) continue; seen.add(t.id); const key = keyFor(set, t.kind, t.level), was = built.get(t.id), m = set.models.get(key)!; if (was && was.key === key) { was.t = t; was.mesh.position.set(cx(t), 0, cz(t)); continue; } if (was) scene.remove(was.mesh); const mesh = new THREE.Mesh(m.geo, mat); mesh.castShadow = mesh.receiveShadow = true; mesh.position.set(cx(t), 0, cz(t)); mesh.userData.id = t.id; scene.add(mesh); built.set(t.id, { mesh, key, t, m }); }
    built.forEach((b, id) => { if (!seen.has(id)) { scene.remove(b.mesh); built.delete(id); } });
    const extra = scatter(s); land.paint(s, set, (t) => (many.has(t.kind) ? null : keyFor(set, t.kind, t.level)), extra); people ??= (() => { const p = new People(set.models.get("person.1")!.geo, set.models.get("fan.1")!.geo, u); scene.add(p.group); return p; })(); people.settle(s, Array.from(built.values()).flatMap(({ t, m }) => m.fans.filter((f) => !f[4] && f[1] < 0.2).map((f) => [cx(t) + f[0], f[1], cz(t) + f[2], f[3]]))); crowd(); lamps(); gl.shadowMap.needsUpdate = true; look();
  }

  // ── the eye
  const target = new THREE.Vector3(), ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitP = new THREE.Vector3();
  const wide = () => { const o = state?.open ?? { x0: 0, x1: LAND, y0: 0, y1: LAND }; return Math.max(46, (o.x1 - o.x0) * SQUARE * (0.86 - 0.006 * (o.x1 - o.x0))); };
  const across = () => wide() * Math.pow(CLOSE / wide(), pose.zoom);
  function look() {
    const o = state?.open ?? { x0: 0, x1: LAND, y0: 0, y1: LAND }; pose.zoom = Math.min(1, Math.max(0, pose.zoom)); pose.x = Math.min(o.x1, Math.max(o.x0, pose.x)); pose.y = Math.min(o.y1, Math.max(o.y0, pose.y));
    const span = W < H ? across() : (across() * W) / H, dist = span / 2 / (Math.tan((FOV * Math.PI) / 360) * cam.aspect); target.set(wx(pose.x), 0, wx(pose.y)); const tilt = TILT - pose.zoom * 0.16;
    cam.position.set(target.x + Math.sin(YAW) * Math.cos(tilt) * dist, Math.sin(tilt) * dist, target.z + Math.cos(YAW) * Math.cos(tilt) * dist); cam.lookAt(target); cam.near = Math.max(2, dist * 0.35); cam.far = dist * 3 + 200; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); (scene.fog as THREE.Fog).near = dist * 1.06; (scene.fog as THREE.Fog).far = dist * 2.0 + 40; refit();
  }
  let fitted = 0; /** the shadow picture covers what you can see, and is only drawn again when that changes a lot */
  function refit() { const r = Math.min(74, across() * 1.15 + 14), key = Math.round(Math.log2(r) * 3) * 1e4 + Math.round(target.x / (r * 0.3)) * 100 + Math.round(target.z / (r * 0.3)); if (key === fitted) return; fitted = key; const c = sun.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 10; c.far = 320; c.updateProjectionMatrix(); sun.target.position.copy(target); sun.position.copy(target).addScaledVector(u.uSun.value, 160); sun.target.updateMatrixWorld(); gl.shadowMap.needsUpdate = true; }
  const ground = (px: number, py: number) => { ray.setFromCamera(v2.set((px / W) * 2 - 1, 1 - (py / H) * 2), cam); return ray.ray.intersectPlane(flat, hitP) ? hitP : null; };
  const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function light() { const n = u.uNight.value = Math.min(1, Math.max(0, dusk)); sun.color.setRGB(1, 0.72 - 0.26 * n, 0.40 - 0.12 * n); sun.intensity = 6.6 * (1 - n) + 0.35 * n; fill.intensity = 0.55 + 1.5 * n; fill.color.set("#a9c6f2").lerp(new THREE.Color("#4a62b8"), n); scene.environmentIntensity = 0.72 * (1 - n) + 0.34 * n; gl.toneMappingExposure = 1.04 + 0.35 * n; (scene.fog as THREE.Fog).color.set("#dcc49a").lerp(new THREE.Color("#2b3358"), n); (scene.background as THREE.Color).copy((scene.fog as THREE.Fog).color); }
  function step(dt: number) {
    if (dead) return; time += dt; u.uTime.value = time; if (dusk !== duskTo) { dusk += Math.sign(duskTo - dusk) * Math.min(Math.abs(duskTo - dusk), dt * 0.35); light(); }
    if (glide) { glide.t += dt * 1000; const k = ease(Math.min(1, glide.t / glide.d)); for (const q of ["x", "y", "zoom"] as const) pose[q] = glide.a[q] + (glide.b[q] - glide.a[q]) * k; if (glide.t >= glide.d) glide = null; look(); } else if (vel) { api.camera.pan(vel[0] * dt, vel[1] * dt); const k = Math.exp(-dt * 5); vel = [vel[0] * k, vel[1] * k]; if (Math.hypot(...vel) < 8) vel = null; }
    built.forEach((b, id) => { const y = id === chosen ? 0.35 + Math.sin(time * 4) * 0.06 : 0; b.mesh.position.y += (y - b.mesh.position.y) * Math.min(1, dt * 14); }); people?.step(dt); gl.info.reset(); gl.render(scene, cam);
  }
  const DPR = { low: 1.25, mid: 1.6, high: 2 }, SH = { low: 1024, mid: 2048, high: 3072 };
  function tier(q: Quality) { quality = q; gl.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, DPR[q])); sun.shadow.mapSize.set(SH[q], SH[q]); sun.shadow.map?.dispose(); sun.shadow.map = null; gl.shadowMap.needsUpdate = true; gl.setSize(W, H, false); }
  let last = 0, raf = 0, slow = 0; const frame = (now: number) => { if (dead) return; raf = requestAnimationFrame(frame); const dt = Math.min(0.1, (now - last) / 1000); last = now; if (paused || !dt || document.hidden) return; fps += (1 / dt - fps) * 0.05; if (auto && fps < 40) { if ((slow += dt) > 2.5 && quality !== "low") { tier(quality === "high" ? "mid" : "low"); slow = 0; fps = 60; } } else slow = 0; step(dt); };

  const api: ClubView = {
    ready: (async () => { await Promise.all([loadSkins(u, quality === "low" ? 256 : 512), set.open()]); if (state) await apply(state); })(),
    setState(s) { state = s; void api.ready.then(() => apply(s)); },
    pick(px, py) { const g = ground(px, py), fx = g ? g.x / SQUARE + LAND / 2 : -1, fy = g ? g.z / SQUARE + LAND / 2 : -1; const h = ray.intersectObjects(Array.from(built.values(), (b) => b.mesh), false)[0]; let id: string | null = (h?.object.userData.id as string | undefined) ?? null; const x = Math.floor(fx), y = Math.floor(fy); if (!id) id = state?.things.find((t) => x >= t.x && x < t.x + t.w && y >= t.y && y < t.y + t.h)?.id ?? null; return { x, y, fx, fy, id }; },
    project(x, y, up = 0) { const p = new THREE.Vector3(wx(x), up, wx(y)).project(cam); return { x: ((p.x + 1) / 2) * W, y: ((1 - p.y) / 2) * H }; },
    top: (id) => built.get(id)?.m.top ?? 2, picture: async () => "", select(id) { chosen = id; }, ghost() {}, collect() {}, celebrate() {},
    camera: {
      get: () => ({ ...pose }), set(p, ms = 0) { vel = null; const b = { ...pose, ...p }; if (ms) glide = { a: { ...pose }, b, t: 0, d: ms }; else { glide = null; Object.assign(pose, b); look(); } },
      pan(dx, dy) { const a = ground(W / 2, H / 2)?.clone(), b = ground(W / 2 - dx, H / 2 - dy); if (a && b) { pose.x += (b.x - a.x) / SQUARE; pose.y += (b.z - a.z) / SQUARE; look(); } },
      zoomBy(k, px, py) { const a = ground(px, py)?.clone(); pose.zoom -= Math.log(k) / Math.log(CLOSE / wide()); look(); const b = ground(px, py); if (a && b) { pose.x += (a.x - b.x) / SQUARE; pose.y += (a.z - b.z) / SQUARE; look(); } }, fling(vx, vy) { vel = [vx, vy]; },
    },
    setDusk(v) { duskTo = v; if (opt.manual && !time) { dusk = v; light(); } }, setQuality(q) { auto = q === "auto"; if (q !== "auto") tier(q); },
    resize() { W = canvas.clientWidth || 390; H = canvas.clientHeight || 664; cam.aspect = W / H; tier(quality); look(); }, pause(v) { paused = v; }, step,
    stats: () => ({ draws: gl.info.render.calls, triangles: gl.info.render.triangles, fps: Math.round(fps), quality }),
    dispose() { dead = true; cancelAnimationFrame(raf); land.dispose(); people?.dispose(); set.dispose(); [mat, leaf, leafD, fanMat, glowMat].forEach((m) => m.dispose()); u.uSkin.value?.dispose(); u.uBump.value?.dispose(); u.uLeaf.value?.dispose(); scene.environment?.dispose(); gl.dispose(); },
  };
  light(); api.resize(); if (!opt.manual) raf = requestAnimationFrame(frame); return api;
};
export { FOOT };

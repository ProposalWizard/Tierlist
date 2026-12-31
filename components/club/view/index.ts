/** The picture of your club. See lib/club/view-api.ts for what the game may ask of it. */
import * as THREE from "three";
import { FOOT, LAND, SQUARE, type CameraPose, type ClubState, type ClubView, type CreateClubView, type Kind, type Quality, type Thing } from "@/lib/club/view-api";
import { ClubSet, lookOf, type Model } from "./set";
import { BUILDINGS, type BuildingId } from "@/lib/club/data";
import { landOf, wearLand } from "./lands";
import { Walls } from "./walls";
import { Beams, keeperOf, swing } from "./defence";
import { leafDepth, loadSkins, shared, skinMaterial } from "./skin";
import { Land, rng, sit, wx } from "./land";
import { People } from "./people";
import { RaidShow } from "./raid";
import { board, drop, litter, shutters, slump, Smoke } from "./ruin";
import { Bits, scaffold, site } from "./extras";

const YAW = Math.PI / 4, TILT = 0.76, FOV = 22, CLOSE = 13;
const TREE: Record<string, string> = { tree: "oak.1", bush: "bush.1" };
const many = new Set<Kind>(["tree", "bush", "wall", "road"]);
const cx = (t: Thing) => wx(t.x + t.w / 2), cz = (t: Thing) => wx(t.y + t.h / 2);
const keyFor = (set: ClubSet, k: Kind, level: number) => TREE[k] ?? set.key(k, lookOf(k, level));

/** The shed: a big window on one side, a lamp on the other, dark rafters, the warm bench below. What shiny and shaded things see. */
function shed(): THREE.Scene {
  const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: `varying vec3 p; float pane(vec3 d, vec3 to, float w, float h){ to = normalize(to); vec3 r = normalize(cross(vec3(0., 1., 0.), to)), u = cross(to, r); float k = dot(d, to); vec2 q = vec2(dot(d, r), dot(d, u)) / max(k, .001); return k > 0. ? smoothstep(w, w * .85, abs(q.x)) * smoothstep(h, h * .85, abs(q.y)) * (abs(fract(q.x / w * 1.5) - .5) < .46 ? 1. : .15) : 0.; }
    void main(){ vec3 d = normalize(p); vec3 c = mix(vec3(.34, .22, .13), vec3(.30, .29, .33), smoothstep(-.1, .2, d.y)); c = mix(c, vec3(.20, .17, .16), smoothstep(.5, 1., d.y)); c += vec3(1., .97, .9) * 9. * pane(d, vec3(-.5, .52, .6), .75, .5); c += vec3(.7, .85, 1.1) * 3.2 * pane(d, vec3(.9, .4, -.1), .5, .35); c += vec3(1., .75, .45) * 2.5 * pane(d, vec3(.5, .7, .9), .35, .2); gl_FragColor = vec4(c, 1.); }` }))); return s;
}

export const createClubView: CreateClubView = (canvas, opt = {}) => {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" }); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false; gl.toneMapping = THREE.NeutralToneMapping; gl.info.autoReset = false;
  const u = shared(), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1, 10, 900), set = new ClubSet(); let quality: Quality = opt.quality && opt.quality !== "auto" ? opt.quality : "high", auto = !opt.quality || opt.quality === "auto";
  const pm = new THREE.PMREMGenerator(gl), room = shed(); scene.environment = pm.fromScene(room, 0.02).texture; pm.dispose();
  const sun = new THREE.DirectionalLight("#fff0d8", 3), fill = new THREE.HemisphereLight("#cfe0f5", "#8a6a45", 0.5); sun.castShadow = true; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.shadow.radius = 2.2; scene.add(sun, sun.target, fill); scene.fog = new THREE.Fog("#d9c39a", 260, 520); scene.background = new THREE.Color("#d9c39a");
  // Every group of buildings wears its own colour: takings green, scouting blue, the squad amber, keeping people out graphite, decoration burgundy. The stadium keeps the club's.
  const GROUP: Record<string, [string, string, string]> = { cash: ["#1f9d4d", "#fff6df", "#2f8f56"], talent: ["#1d74d8", "#eef6ff", "#2f6fb4"], team: ["#f08a1d", "#fff3dc", "#d9822b"], defend: ["#3b4658", "#ffce3a", "#4b5666"], looks: ["#a3283a", "#fff4e4", "#8f3a44"] }, inks = new Map<string, THREE.MeshStandardMaterial>();
  const matFor = (kind: string): THREE.MeshStandardMaterial => { if (kind === "stadium") return homeMat; const g = BUILDINGS[kind as BuildingId]?.group, c = g && GROUP[g]; if (!c) return mat; let m = inks.get(g); if (!m) { const r = new THREE.Color(c[2]); inks.set(g, (m = skinMaterial({ ...u, uKit1: { value: new THREE.Color(c[0]) }, uKit2: { value: new THREE.Color(c[1]) }, uRoof: { value: new THREE.Vector4(r.r, r.g, r.b, 0.86) } }))); } return m; };
  const mat = skinMaterial(u), homeMat = skinMaterial({ ...u, uLit: { value: 0.95 } }), leaf = skinMaterial(u, true), leafD = leafDepth(u), land = new Land(u); scene.add(land.group);
  const still = new THREE.Group(), crowdG = new THREE.Group(), glow = new THREE.Group(); scene.add(still, crowdG, glow); let people: People | null = null; const bits = new Bits(); scene.add(bits.group); let sigLand = "", sigFolk = "";
  const dim = skinMaterial({ ...u, uNight: { value: 0 } }, false, true), smoke = new Smoke(), shut = new Map<string, { t: number; low: ReturnType<typeof slump>; group: THREE.Group; doors: THREE.Mesh | null; sign: THREE.Mesh; floor: THREE.Mesh; at: [number, number, number]; puff: number }>(), shook = new Map<string, number>(); let raidKit: [string, string] | null = null, raid: RaidShow | null = null, raiding = false;
  scene.add(smoke.mesh); let due = 0; /** shadows again, but soon, not at once: it draws the whole club */ const shadeSoon = () => { if (due <= 0) due = 0.2; }; const walls = new Walls(set, mat, smoke, shadeSoon), beams = new Beams(), arms = new Map<string, number>(); scene.add(walls.group, beams.group); const works = new Map<string, { mesh: THREE.Mesh; key: string }>(), pop = new Map<string, number>(), shots = new Map<string, Promise<string>>();
  // the squares under a building being placed: drawn over everything, so the model never hides them
  const tiles = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.86, 1.86).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5, depthWrite: false, depthTest: false, toneMapped: false }), 200); tiles.frustumCulled = false; tiles.visible = false; tiles.renderOrder = 6; tiles.setColorAt(0, new THREE.Color()); scene.add(tiles); let ghostMesh: THREE.Mesh | null = null, ghostAt: Parameters<ClubView["ghost"]>[0] = null;
  let state: ClubState | null = null, W = 1, H = 1, dead = false, paused = false, slow = 0, time = 0, dusk = 0, duskTo = 0, fps = 60, chosen: string | null = null; const built = new Map<string, { mesh: THREE.Mesh; key: string; t: Thing; m: Model }>();
  const pose: CameraPose = { x: LAND / 2, y: LAND / 2, zoom: 0 }; let glide: { a: CameraPose; b: CameraPose; t: number; d: number } | null = null, vel: [number, number] | null = null;

  const inst = (key: string, at: { x: number; z: number; ry?: number; k?: number; ky?: number }[], leaves = false, cast = true, tint?: () => THREE.Color) => {
    const m = set.models.get(key); if (!m || !at.length) return null; const q = new THREE.InstancedMesh(away ? m.far : m.geo, leaves ? leaf : mat, at.length), o = new THREE.Object3D(); at.forEach((a, i) => { o.position.set(a.x, 0, a.z); o.rotation.y = a.ry ?? 0; const k = a.k ?? 1; o.scale.set(k, k * (a.ky ?? 1), k); o.updateMatrix(); q.setMatrixAt(i, o.matrix); if (tint) q.setColorAt(i, tint()); });
    q.userData.m = m; q.castShadow = cast; q.receiveShadow = true; if (leaves) q.customDepthMaterial = leafD; q.frustumCulled = false; still.add(q); return q;
  };
  const size = (b: { mesh: THREE.Mesh; t: Thing }, w = 0) => { const k = sit(b.t.kind); b.mesh.scale.set(k * (1 - w * 0.6), k * (1 + w), k * (1 - w * 0.6)); };
  /** From far away the thin and tiny parts are left out. */
  let away = false; const wear = (id: string) => { const b = built.get(id), q = shut.get(id); if (b) b.mesh.geometry = (q && q.t >= FALL ? q.low : { near: b.m.geo, far: b.m.far })[away ? "far" : "near"]; };
  function detail() { const v = across() > 27; if (v === away) return; away = v; built.forEach((_, id) => wear(id)); still.children.forEach((c) => { const m = c.userData.m as Model | undefined; if (m) (c as THREE.Mesh).geometry = v ? m.far : m.geo; }); }
  const FALL = 0.13;
  /** Beaten in an attack: the roof gives way, the takings fly, the lights die, shutters slam, a board drops. `now` = already so when we look. */
  function closed(id: string, on: boolean, now = false) {
    const b = built.get(id), was = shut.get(id); if (on === !!was) return; gl.shadowMap.needsUpdate = true;
    if (was) { scene.remove(was.group); was.group.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); was.low.near.dispose(); was.low.far.dispose(); shut.delete(id); if (b) { b.mesh.material = matFor(b.t.kind); size(b); wear(id); if (b.t.kind === "stadium") crowdG.visible = true; } return; } if (!b) return;
    const w = b.t.w * SQUARE, d = b.t.h * SQUARE, big = b.t.kind === "stadium", group = new THREE.Group(), solid = (g: THREE.BufferGeometry | null) => { if (!g) return null; const q = new THREE.Mesh(g, mat); q.castShadow = q.receiveShadow = true; q.visible = false; group.add(q); return q; };
    const front = b.m.shuts.filter((s) => Math.abs(s[5]) < 40).sort((p, q) => q[2] - p[2])[0], sign = solid(board(big ? 2.3 : Math.min(1.25, 0.62 + w * 0.09)))!; sign.position.set(0, 0, 0); sign.rotation.set(0, big ? Math.PI / 4 : 0.12, 0.1); const at: [number, number, number] = big ? [d * 0.475, 3.4, d * 0.475] : [front ? front[0] * 0.5 : 0, Math.min(2.6, 0.9 + b.m.top * 0.22), (front ? front[2] : d * 0.3) + 0.35];
    const q = { t: now ? 9 : 0, low: slump(b.m, big), group, doors: solid(shutters(b.m)), sign, floor: solid(litter(w, d))!, at, puff: 0 }; group.position.set(cx(b.t), 0, cz(b.t)); group.scale.setScalar(sit(b.t.kind)); scene.add(group); shut.set(id, q); if (now) ruin(id, 0); else { smoke.ring(cx(b.t), cz(b.t), w, d, big ? 34 : 16); }
  }
  function ruin(id: string, dt: number) {
    const q = shut.get(id)!, b = built.get(id); if (!b) return; const was = q.t, t = (q.t += dt), hit = (at: number) => was <= at && t > at, w = b.t.w * SQUARE, d = b.t.h * SQUARE, x = cx(b.t), z = cz(b.t), T = Math.min(b.m.top, 9);
    if (t < 1.2) { size(b, !dt ? 0 : t < FALL ? -0.12 * Math.sin((t / FALL) * Math.PI) : 0.14 * (1 - drop((t - FALL) / 0.42))); if (hit(FALL) || hit(0.62) || hit(1.08)) gl.shadowMap.needsUpdate = true; } // three times, not every frame: it draws the whole club again
    if (hit(FALL) || !dt) { wear(id); if (b.t.kind === "stadium") crowdG.visible = false; if (dt) { bits.spill(x, T * 0.45, z + d * 0.2, w); for (let i = 0; i < 9; i++) smoke.add(x + (Math.random() - 0.5) * w * 0.6, T * 0.75, z + (Math.random() - 0.5) * d * 0.5, (Math.random() - 0.5) * 3, 1.6 + Math.random() * 1.6, (Math.random() - 0.5) * 3, 0.9 + Math.random() * 0.8, 1.1 + Math.random() * 0.7, 0.7, i % 3 ? "#b9ad98" : "#6e6a66"); } }
    b.mesh.material = t > 0.5 || (t > FALL && Math.sin(t * 60) > 0) ? dim : matFor(b.t.kind); q.floor.visible = t > 1;
    if (q.doors) { q.doors.visible = t > 0.26; const k = drop((t - 0.26) / 0.3); q.doors.scale.y = 1; q.doors.position.y = 0.6 * (1 - k); }
    q.sign.visible = t > 0.5; const k = drop((t - 0.5) / 0.55); q.sign.position.set(q.at[0], q.at[1] + (1 - k) * 6, q.at[2]); q.sign.rotation.z = 0.1 + Math.sin(Math.max(0, t - 0.7) * 11) * 0.16 * Math.exp(-Math.max(0, t - 0.7) * 3); if (hit(0.7) && dt) smoke.ring(x + q.at[0], z + q.at[2] + 0.4, 2, 1, 7);
    if (dt && t > 0.4 && (q.puff -= dt) < 0) { q.puff = t < 4 ? 0.22 : 0.75; smoke.add(x + w * 0.1 + (Math.random() - 0.5) * 0.8, T * 0.62, z - d * 0.08, 0.35, 1.5 + Math.random() * 0.5, -0.2, 0.55 + Math.random() * 0.35, 2.2, t < 4 ? 0.6 : 0.4, "#77736f"); }
  }
  /** The big things lying round the mat: where, and how large. */
  const round = (s: ClubState) => { const o = s.open, x0 = wx(o.x0), x1 = wx(o.x1), z0 = wx(o.y0), z1 = wx(o.y1), w = x1 - x0, d = z1 - z0; return landOf(s).bench.map(([key, side, along, out, ry = 0, k = 1]) => ({ key, ry, k, x: side === "l" ? x0 - out : side === "n" ? x1 + out : x0 + w * along, z: side === "r" ? z0 - out : side === "f" ? z1 + out : z0 + d * along })); };
  /** Wild things that would poke through one of them are left out of the picture until the land reaches them. */
  const under = (s: ClubState) => { const big = round(s).map((b) => { const m = set.models.get(b.key)?.box; return { ...b, r: m ? Math.hypot(m[0], m[1]) * b.k * 0.8 : 5 }; }), o = s.open; return new Set(s.things.filter((t) => (t.x + t.w <= o.x0 || t.y + t.h <= o.y0 || t.x >= o.x1 || t.y >= o.y1) && big.some((b) => Math.hypot(b.x - cx(t), b.z - cz(t)) < b.r + Math.max(t.w, t.h) * 0.8)).map((t) => t.id)); };
  /** Trees, fences, the town: everything drawn many at once. */
  function scatter(s: ClubState) {
    still.children.slice().forEach((c) => { still.remove(c); (c as THREE.InstancedMesh).dispose?.(); }); const extra: { key: string; x: number; z: number; ry: number }[] = [], R = rng(77), o = s.open, oak: { x: number; z: number; ry: number; k: number; ky?: number }[] = [], birch: typeof oak = [], bush: typeof oak = [], rock: typeof oak = [], tuft: typeof oak = [];
    const kind = landOf(s), sx = wx(o.x0) - 3, sz = wx(o.y0) - 3, dry = (x: number, z: number) => !kind.edge || (x > sx && z > sz); const gone = under(s); for (const t of s.things) if (gone.has(t.id) || !dry(cx(t), cz(t))) continue; else if (t.kind === "tree") (((t.x * 7 + t.y * 3) % 3) ? oak : birch).push({ x: cx(t), z: cz(t), ry: t.x * 1.7 + t.y, k: 0.8 + ((t.x * 13 + t.y * 5) % 7) * 0.035 }); else if (t.kind === "bush") bush.push({ x: cx(t), z: cz(t), ry: t.x, k: 0.8 });
    // off the mat: the rest of the bench, big things somebody put down
    const junk = new Map<string, { x: number; z: number; ry: number; k: number }[]>(), lay = (key: string, x: number, z: number, ry: number, k = 1) => { (junk.get(key) ?? junk.set(key, []).get(key)!).push({ x, z, ry, k }); };
    round(s).forEach((b) => lay(b.key, b.x, b.z, b.ry, b.k));
    junk.forEach((l, key) => { inst(key, l); l.forEach((a) => extra.push({ key, ...a })); });
    const c = new THREE.Color(), tint = () => kind.leaf(R, c), grass = kind.tuft ? () => c.set(kind.tuft).multiplyScalar(kind.snow ? 3 : 1.6) : undefined, kO = kind.oak ?? "oak.1", kB = kind.birch ?? "birch.1", pine = () => c.setHSL(0.2 + R() * 0.12, 0.25, 0.72 + R() * 0.24);
    inst(kO, oak, !kind.oak, true, kind.oak ? pine : tint); inst(kB, birch, !kind.birch, true, kind.birch ? pine : tint); inst("bush.1", bush, true, true, tint); inst("rocks.1", rock); inst("tuft.1", tuft, false, false, grass); for (const [l, k] of [[oak, kO], [birch, kB], [bush, "bush.1"], [rock, "rocks.1"]] as const) for (const a of l) extra.push({ key: k, x: a.x, z: a.z, ry: a.ry });
    const f: typeof oak = [], whole = o.x1 - o.x0 >= LAND, gapX = new Set(s.things.filter((t) => t.kind === "road" && (t.y === o.y1 - 1 || t.y === o.y0)).map((t) => t.x + "," + t.y)), gapY = new Set(s.things.filter((t) => t.kind === "road" && (t.x === o.x1 - 1 || t.x === o.x0)).map((t) => t.x + "," + t.y));
    for (let x = o.x0; x < o.x1; x++) { if (!gapX.has(x + "," + o.y0)) f.push({ x: wx(x + 0.5), z: wx(o.y0), ry: 0, k: 1 }); if (!gapX.has(x + "," + (o.y1 - 1))) f.push({ x: wx(x + 0.5), z: wx(o.y1), ry: 0, k: 1 }); } for (let y = o.y0; y < o.y1; y++) { if (!gapY.has(o.x0 + "," + y)) f.push({ x: wx(o.x0), z: wx(y + 0.5), ry: Math.PI / 2, k: 1 }); if (!gapY.has(o.x1 - 1 + "," + y)) f.push({ x: wx(o.x1), z: wx(y + 0.5), ry: Math.PI / 2, k: 1 }); }
    void whole; void f; const half = Math.min(LAND, (o.x1 - o.x0) * 0.5 * SQUARE + 6), mid = [(wx(o.x0) + wx(o.x1)) / 2, (wx(o.y0) + wx(o.y1)) / 2], stand = new Map<string, { x: number; z: number; ry: number; k: number }[]>(), off = kind.edge ? 2 : !kind.houses || half < LAND ? 4 : 14; for (const [key, side, along, out, ry = 0, k = 1] of kind.props) { const a = { x: side === "r" ? mid[0] + (along - 0.55) * half : wx(o.x0) - off - out, z: side === "r" ? wx(o.y0) - off - out : mid[1] + (along - 0.55) * half, ry: ry + (side === "r" ? 0 : Math.PI / 2), k }; (stand.get(key) ?? stand.set(key, []).get(key)!).push(a); } stand.forEach((l, key) => { inst(key, l); l.forEach((a) => extra.push({ key, ...a })); });
    const E = LAND + 18, row = [-1, 0].map((i) => ({ x: i * 25.5 + 2, z: -E, ry: 0 })), row2 = [-1, 0].map((i) => ({ x: -E, z: i * 25.5 + 2, ry: Math.PI / 2 })); if (kind.houses) inst("terrace.1", [...row, ...row2]); if (kind.houses) [...row, ...row2].forEach((r) => extra.push({ key: "terrace.1", ...r }));
    return extra;
  }
  /** Everyone in the ground: those with a seat are only head and shoulders. */
  function crowd() {
    crowdG.children.slice().forEach((c) => { crowdG.remove(c); (c as THREE.InstancedMesh).dispose(); }); const R = rng(3), c = new THREE.Color(), o = new THREE.Object3D();
    for (const [key, seat] of [["fan.1", 0], ["sitter.1", 1]] as const) {
      const g = set.models.get(key), at: number[][] = []; built.forEach(({ t, m }) => m.fans.forEach((f) => f[4] === seat && (seat || f[1] >= 0.2) && at.push([cx(t) + f[0] * sit(t.kind), f[1] * sit(t.kind), cz(t) + f[2] * sit(t.kind), f[3]]))); if (!g || !at.length) continue; const q = new THREE.InstancedMesh(g.geo, fanMat, at.length);
      at.forEach((a, i) => { o.position.set(a[0], a[1], a[2]); o.rotation.y = (a[3] * Math.PI) / 180 + (R() - 0.5) * 0.5; o.scale.setScalar(1 + R() * 0.12); o.updateMatrix(); q.setMatrixAt(i, o.matrix); const p = R(); q.setColorAt(i, p < 0.46 ? u.uKit1.value : p < 0.68 ? u.uKit2.value : c.setHSL(R(), 0.25, 0.25 + R() * 0.35)); }); q.frustumCulled = false; q.receiveShadow = true; crowdG.add(q);
    }
  }
  const fanMat = new THREE.MeshStandardMaterial({ roughness: 0.9 }); fanMat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aCol, aExt; varying vec3 vC; varying float vS;").replace("#include <begin_vertex>", "#include <begin_vertex>\nfloat id = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9, 78.2))) * 43758.5); vS = aExt.y / 255.; vC = aCol.b > .9 && aCol.r < .1 ? mix(vec3(.86, .55, .36), vec3(.16, .07, .03), id * id) : aCol.b > .9 ? mix(vec3(.02), vec3(.22, .12, .05), fract(id * 7.)) : aCol.g > .9 ? vec3(.05, .06, .09) : vec3(-1.);"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vC; varying float vS;").replace("#include <color_fragment>", "diffuseColor.rgb = vC.r < 0. ? vColor : vC;").replace("#include <aomap_fragment>", "reflectedLight.indirectDiffuse *= vS; reflectedLight.indirectSpecular *= vS;").replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += diffuseColor.rgb * uNight * .6;").replace("#include <common>", "#include <common>\nuniform float uNight;"); s.uniforms.uNight = u.uNight; };
  const glowMat = new THREE.ShaderMaterial({ uniforms: { uNight: u.uNight }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: "varying vec2 q; void main(){ q = uv * 2. - 1.; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }", fragmentShader: "varying vec2 q; uniform float uNight; void main(){ float d = max(0., 1. - length(q)); gl_FragColor = vec4(vec3(1., .60, .26) * d * d * .62 * uNight, 1.); }" });
  function lamps() { glow.children.slice().forEach((c) => { glow.remove(c); (c as THREE.InstancedMesh).dispose(); }); const at: number[][] = []; built.forEach(({ t, m }) => m.lamps.forEach((l) => at.push([cx(t) + l[0] * sit(t.kind) * (l[1] > 5 ? 0.6 : 1), cz(t) + l[2] * sit(t.kind) * (l[1] > 5 ? 0.6 : 1), l[3] * (l[1] > 5 ? 1.5 : 1)]))); if (!at.length) return; const q = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), glowMat, at.length), o = new THREE.Object3D(); at.forEach((a, i) => { o.position.set(a[0], 0.2, a[1]); o.scale.setScalar(a[2]); o.updateMatrix(); q.setMatrixAt(i, o.matrix); }); q.frustumCulled = false; glow.add(q); }

  async function apply(s: ClubState) {
    const keys = new Set(["oak.1", "birch.1", "bush.1", "person.1", "fan.1", "sitter.1", "rocks.1"]), kind = landOf(s); for (const k of [kind.oak, kind.birch, ...kind.props.map((p) => p[0]), ...kind.bench.map((p) => p[0])]) if (k) keys.add(k); for (const t of s.things) if (t.kind === "wall") for (const a of ["wall", "wallx", "wallz"]) keys.add(`${a}.${lookOf("wall", t.level)}`); else if (t.kind !== "road") keys.add(keyFor(set, t.kind, t.level));
    await set.need(keys); if (dead || state !== s) return; u.uKit1.value.set(s.kit[0]); u.uKit2.value.set(s.kit[1]); wearLand(u, kind); light();
    const seen = new Set<string>(), gone = under(s); for (const t of s.things) { if (many.has(t.kind) || t.level === 0 || gone.has(t.id)) continue; seen.add(t.id); const key = keyFor(set, t.kind, t.level), was = built.get(t.id), made = set.models.get(key); if (!made) continue; if (was && was.key === key) { was.t = t; was.mesh.position.set(cx(t), 0, cz(t)); continue; } if (was) { scene.remove(was.mesh); if (was.t.kind === "keeper") was.m.geo.dispose(); } const m = t.kind === "keeper" ? keeperOf(made) : made, mesh = new THREE.Mesh(away ? m.far : m.geo, matFor(t.kind)); mesh.castShadow = mesh.receiveShadow = true; mesh.position.set(cx(t), 0, cz(t)); mesh.userData.id = t.id; mesh.scale.setScalar(sit(t.kind)); scene.add(mesh); built.set(t.id, { mesh, key, t, m }); }
    built.forEach((b, id) => { if (!seen.has(id)) { scene.remove(b.mesh); if (b.t.kind === "keeper") b.m.geo.dispose(); built.delete(id); } });
    const busy = new Set<string>(); for (const t of s.things) if (t.busy !== undefined || (t.level === 0 && !many.has(t.kind))) {
      busy.add(t.id); const bare = t.level === 0, top = Math.min(8, bare ? 1.8 : (built.get(t.id)?.m.top ?? 3)), key = `${t.w},${t.h},${top.toFixed(1)},${bare}`; let w = works.get(t.id); if (w && w.key !== key) { scene.remove(w.mesh); w.mesh.geometry.dispose(); works.delete(t.id); w = undefined; }
      if (!w) { const mesh = new THREE.Mesh(scaffold(t.w * SQUARE, t.h * SQUARE, top), mat); mesh.castShadow = mesh.receiveShadow = true; if (bare) { const b = new THREE.Mesh(site(t.w * SQUARE, t.h * SQUARE), mat); b.castShadow = b.receiveShadow = true; mesh.add(b); } mesh.scale.setScalar(sit(t.kind)); scene.add(mesh); works.set(t.id, (w = { mesh, key })); } w.mesh.position.set(cx(t), 0, cz(t));
    }
    works.forEach((w, id) => { if (!busy.has(id)) { scene.remove(w.mesh); w.mesh.geometry.dispose(); works.delete(id); } });
    shut.forEach((_, id) => { if (!seen.has(id)) closed(id, false); });
    walls.lay(s.things); beams.lay(built, shut); beams.group.visible = raiding || dusk > 0.4;
    // the trees, the paths and the people are only laid out again when something they depend on has changed
    const sg = JSON.stringify([s.land ?? "summer", s.open, s.kit, s.things.filter((t) => t.kind !== "wall").map((t) => [t.kind, t.x, t.y, many.has(t.kind) ? Math.min(1, t.level) : lookOf(t.kind, t.level)])]), sf = sg + JSON.stringify([s.crowd, s.players, s.builders, s.things.filter((t) => t.kind !== "wall" && (t.busy !== undefined || t.clearing)).map((t) => t.id)]); if (sf === sigFolk) return;
    if (sg !== sigLand) land.paint(s, set, (t) => (many.has(t.kind) || t.level === 0 ? null : keyFor(set, t.kind, t.level)), scatter(s)); sigFolk = sf; people ??= (() => { const p = new People(set.models.get("person.1")!.geo, set.models.get("fan.1")!.geo, u); scene.add(p.group); return p; })(); people.settle(s, Array.from(built.values()).flatMap(({ t, m }) => m.fans.filter((f) => !f[4] && f[1] < 0.2).map((f) => [cx(t) + f[0] * sit(t.kind), f[1], cz(t) + f[2] * sit(t.kind), f[3]]))); if (sg !== sigLand) { crowd(); lamps(); } sigLand = sg; api.ghost(ghostAt); gl.shadowMap.needsUpdate = true; look();
  }

  // ── the eye
  const target = new THREE.Vector3(), ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitP = new THREE.Vector3();
  const wide = () => { const o = state?.open ?? { x0: 0, x1: LAND, y0: 0, y1: LAND }; return Math.max(46, (o.x1 - o.x0) * SQUARE * (0.86 - 0.006 * (o.x1 - o.x0))); };
  /** As far out as it goes: all of your land, however much you have bought. */
  const furthest = () => { const o = state?.open ?? { x0: 0, x1: LAND }; return -Math.log(Math.max(1, (60 + (o.x1 - o.x0 - 22) * 1.15) / wide())) / Math.log(wide() / CLOSE); };
  const across = () => wide() * Math.pow(CLOSE / wide(), pose.zoom);
  function look() {
    const o = state?.open ?? { x0: 0, x1: LAND, y0: 0, y1: LAND }; pose.zoom = Math.min(1, Math.max(furthest(), pose.zoom)); pose.x = Math.min(o.x1, Math.max(o.x0, pose.x)); pose.y = Math.min(o.y1, Math.max(o.y0, pose.y));
    const span = W < H ? across() : (across() * W) / H, dist = span / 2 / (Math.tan((FOV * Math.PI) / 360) * cam.aspect); target.set(wx(pose.x), 0, wx(pose.y)); const tilt = TILT - Math.max(0, pose.zoom) * 0.16;
    cam.position.set(target.x + Math.sin(YAW) * Math.cos(tilt) * dist, Math.sin(tilt) * dist, target.z + Math.cos(YAW) * Math.cos(tilt) * dist); cam.lookAt(target); cam.near = Math.max(2, dist * 0.35); cam.far = dist * 3 + 200; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); people?.far(across() > 21); detail(); (scene.fog as THREE.Fog).near = dist * 1.06; (scene.fog as THREE.Fog).far = dist * 2.0 + 40; refit();
  }
  let fitted = 0; /** the shadow picture covers what you can see, and is only drawn again when that changes a lot */
  function refit() { const r = Math.min(100, across() * 1.15 + 14), key = Math.round(Math.log2(r) * 3) * 1e4 + Math.round(target.x / (r * 0.3)) * 100 + Math.round(target.z / (r * 0.3)); if (key === fitted) return; fitted = key; const c = sun.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 10; c.far = 320; c.updateProjectionMatrix(); sun.target.position.copy(target); sun.position.copy(target).addScaledVector(u.uSun.value, 160); sun.target.updateMatrixWorld(); gl.shadowMap.needsUpdate = true; }
  const ground = (px: number, py: number) => { ray.setFromCamera(v2.set((px / W) * 2 - 1, 1 - (py / H) * 2), cam); return ray.ray.intersectPlane(flat, hitP) ? hitP : null; };
  const near = (px: number, py: number) => { ray.setFromCamera(v2.set((px / W) * 2 - 1, 1 - (py / H) * 2), cam); return ray.ray.at(cam.position.distanceTo(target) * 0.72, new THREE.Vector3()); };
  /** One building on its own, on nothing, for a menu: 4 by 3. */
  function portrait(key: string, kit?: [string, string]): string {
    const wore = [u.uKit1.value.getHex(), u.uKit2.value.getHex()] as const; if (kit) { u.uKit1.value.set(kit[0]); u.uKit2.value.set(kit[1]); } try { return drawn(key); } finally { u.uKit1.value.setHex(wore[0]); u.uKit2.value.setHex(wore[1]); }
  }
  function drawn(key: string): string {
    const m = set.models.get(key); if (!m) return ""; const PW = 384, PH = 288, s2 = new THREE.Scene(), box = m.geo.boundingBox!, c = box.getCenter(new THREE.Vector3()), k2 = new THREE.DirectionalLight("#fff0d8", 3.2), eye = new THREE.PerspectiveCamera(FOV, PW / PH, 1, 400), night = u.uNight.value, snow = u.uSnow.value; u.uSnow.value = 0;
    u.uNight.value = 0; k2.position.copy(u.uSun.value); s2.environment = scene.environment; s2.environmentIntensity = 0.8; s2.add(new THREE.Mesh(m.geo, /^(oak|birch|bush)/.test(key) ? leaf : matFor(key.split(".")[0])), k2, new THREE.HemisphereLight("#cfe0f5", "#8a6a45", 0.4)); eye.position.set(c.x + 80 * Math.sin(YAW) * Math.cos(0.6), c.y + 80 * Math.sin(0.6), c.z + 80 * Math.cos(YAW) * Math.cos(0.6)); eye.lookAt(c); eye.updateMatrixWorld();
    let mx = 0; const q = new THREE.Vector3(); for (let i = 0; i < 8; i++) { q.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(eye); mx = Math.max(mx, Math.abs(q.x), Math.abs(q.y)); } eye.zoom = 0.95 / mx; eye.updateProjectionMatrix();
    const pr = gl.getPixelRatio(), out = document.createElement("canvas"); out.width = PW; out.height = PH; gl.setPixelRatio(1); gl.setSize(PW, PH, false); gl.setClearColor(0, 0); gl.render(s2, eye); out.getContext("2d")!.drawImage(canvas, 0, 0); u.uNight.value = night; u.uSnow.value = snow; gl.setPixelRatio(pr); return out.toDataURL("image/webp", 0.9);
  }
  /** menu pictures wait for each other, so the club itself is drawn again only once after a batch */
  let queue: (() => void)[] = [];
  const flush = () => { if (dead) return; const t = performance.now(); do queue.shift()!(); while (queue.length && performance.now() - t < 40); gl.setSize(W, H, false); gl.render(scene, cam); if (queue.length) setTimeout(flush, 0); };
  const later = (key: string, kit?: [string, string]) => new Promise<string>((ok) => { queue.push(() => ok(portrait(key, kit))); if (queue.length === 1) setTimeout(flush, 0); });
  const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  /** Dusk warms before it darkens: long gold light first, then night with the floodlights doing the work. */
  function light() { const n = u.uNight.value = Math.min(1, Math.max(0, dusk)); const air = landOf(state); sun.color.setRGB(1, air.sun[0] - 0.26 * n, air.sun[1] - 0.12 * n); sun.intensity = 3.4 * (1 - n) ** 1.3 + 0.4 * n; fill.intensity = 0.4 + 0.35 * n; fill.color.set("#cfe0f5").lerp(new THREE.Color("#5a68c8"), n); scene.environmentIntensity = 0.85 * (1 - n) + 0.16 * n; gl.toneMappingExposure = 1.0 + 0.1 * n; (scene.fog as THREE.Fog).color.set(air.fog).lerp(new THREE.Color("#5a2c18"), Math.min(1, n * 2.2) * 0.8).lerp(new THREE.Color("#10131f"), Math.max(0, n - 0.35) / 0.65); (scene.background as THREE.Color).copy((scene.fog as THREE.Fog).color); }
  function step(dt: number) {
    if (dead || paused || !dt) return; time += dt; fps += (1 / dt - fps) * 0.05; if (auto && fps < 40 && quality !== "low") { if ((slow += dt) > 2.5) { tier(quality === "high" ? "mid" : "low"); slow = 0; fps = 60; } } else slow = 0; u.uTime.value = time; if (dusk !== duskTo) { dusk += Math.sign(duskTo - dusk) * Math.min(Math.abs(duskTo - dusk), dt * 0.35); light(); }
    if (glide) { glide.t += dt * 1000; const k = ease(Math.min(1, glide.t / glide.d)); for (const q of ["x", "y", "zoom"] as const) pose[q] = glide.a[q] + (glide.b[q] - glide.a[q]) * k; if (glide.t >= glide.d) glide = null; look(); } else if (vel) { api.camera.pan(vel[0] * dt, vel[1] * dt); const k = Math.exp(-dt * 5); vel = [vel[0] * k, vel[1] * k]; if (Math.hypot(...vel) < 8) vel = null; }
    land.step(dt); built.forEach((b, id) => { const y = id === chosen ? 0.6 + Math.sin(time * 4) * 0.1 : 0; b.mesh.position.y += (y - b.mesh.position.y) * Math.min(1, dt * 14); const p = pop.get(id); if (p !== undefined) { const q = p + dt; if (q > 0.7) { pop.delete(id); size(b); } else { pop.set(id, q); const w = Math.exp(-q * 6) * Math.sin(q * 20) * 0.16; size(b, w); } } });
    shook.forEach((q, id) => { const b = built.get(id), n = q + dt; if (!b) { shook.delete(id); return; } const a = n > 0.32 ? 0 : Math.sin(n * 70) * 0.13 * (1 - n / 0.32); b.mesh.position.x = cx(b.t) + a; b.mesh.position.z = cz(b.t) - a * 0.6; if (n > 0.32) shook.delete(id); else shook.set(id, n); });
    if (ghostMesh) ghostMesh.position.y = 0.45 + Math.sin(time * 4) * 0.08; shut.forEach((_, id) => ruin(id, dt)); if (bits.busy) bits.step(dt, near); walls.step(dt); arms.forEach((q, id) => { const b = built.get(id), n = q + dt; if (b) swing(b.m, n); if (!b || n > 0.6) arms.delete(id); else arms.set(id, n); }); if (due > 0 && (due -= dt) <= 0) gl.shadowMap.needsUpdate = true; if (smoke.busy) smoke.step(dt); beams.group.visible = raiding || dusk > 0.4; if (!raiding) people?.step(dt, target.x, target.z, across() * Math.max(0.8, (H / W) * 0.8) + 5); gl.info.reset(); gl.render(scene, cam);
  }
  const DPR = { low: 1.25, mid: 1.6, high: 2 }, SH = { low: 1024, mid: 2048, high: 3072 };
  function tier(q: Quality) { quality = q; gl.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, DPR[q])); sun.shadow.mapSize.set(SH[q], SH[q]); sun.shadow.map?.dispose(); sun.shadow.map = null; gl.shadowMap.needsUpdate = true; gl.setSize(W, H, false); }
  const api: ClubView = {
    ready: (async () => { await Promise.all([loadSkins(u, quality === "low" ? 256 : 512), set.open()]); if (state) await apply(state); })(),
    setState(s) { state = s; void api.ready.then(() => apply(s)); },
    pick(px, py) { const g = ground(px, py), fx = g ? g.x / SQUARE + LAND / 2 : -1, fy = g ? g.z / SQUARE + LAND / 2 : -1; const h = ray.intersectObjects(Array.from(built.values(), (b) => b.mesh), false)[0], wl = walls.pick(ray.ray); let id: string | null = wl && (!h || wl.d < h.distance) ? wl.id : ((h?.object.userData.id as string | undefined) ?? null); const x = Math.floor(fx), y = Math.floor(fy); if (!id) id = state?.things.find((t) => x >= t.x && x < t.x + t.w && y >= t.y && y < t.y + t.h)?.id ?? null; return { x, y, fx, fy, id }; },
    project(x, y, up = 0) { const p = new THREE.Vector3(wx(x), up, wx(y)).project(cam); return { x: ((p.x + 1) / 2) * W, y: ((1 - p.y) / 2) * H }; },
    top: (id) => { const b = built.get(id); return b ? b.m.top * b.mesh.scale.y : walls.top(id); }, select(id) { chosen = id; walls.select(id); },
    picture(kind, level, kit) { const id = `${kind}.${lookOf(kind, level)}${kit ?? ""}`; let p = shots.get(id); if (!p) shots.set(id, (p = api.ready.then(async () => { const k = kind === "road" ? "" : keyFor(set, kind, level); if (!k) return ""; await set.need(new Set([k])); return dead ? "" : later(k, kit); }))); return p; },
    ghost(g) {
      const moved = g?.of !== ghostAt?.of; ghostAt = g; walls.hide(g?.of ?? null); built.forEach((b, id) => (b.mesh.visible = !(g?.of && g.of === id))); works.forEach((b, id) => (b.mesh.visible = !(g?.of && g.of === id))); land.grid(g ? 1 : 0); tiles.visible = !!g; if (moved && !(g?.of && walls.has(g.of))) shadeSoon(); if (!g) { if (ghostMesh) scene.remove(ghostMesh); ghostMesh = null; return; }
      const f = FOOT[g.kind], bad = new Set((g.bad ?? []).map((b) => b.join())), o = new THREE.Object3D(), c = new THREE.Color(); let n = 0; for (let a = 0; a < f[0]; a++) for (let b = 0; b < f[1]; b++) { o.position.set(wx(g.x + a + 0.5), 0.14, wx(g.y + b + 0.5)); o.updateMatrix(); tiles.setMatrixAt(n, o.matrix); tiles.setColorAt(n++, c.set((bad.size ? !bad.has(`${g.x + a},${g.y + b}`) : g.ok) ? "#5fe05a" : "#ff3b2f")); } tiles.count = n; tiles.instanceMatrix.needsUpdate = tiles.instanceColor!.needsUpdate = true;
      const key = g.kind === "road" ? "" : keyFor(set, g.kind, g.level), at = () => ghostMesh!.position.set(wx(g.x + f[0] / 2), ghostMesh!.position.y || 0.45, wx(g.y + f[1] / 2)); if (ghostMesh && ghostMesh.userData.key === key) return void at(); if (ghostMesh) scene.remove(ghostMesh); ghostMesh = null; if (!key) return;
      const put = () => { const m = set.models.get(key); if (!m || ghostMesh || ghostAt?.kind !== g.kind || dead) return; ghostMesh = new THREE.Mesh(m.geo, /^(oak|birch|bush)/.test(key) ? leaf : matFor(g.kind)); ghostMesh.receiveShadow = true; ghostMesh.scale.setScalar(sit(g.kind)); ghostMesh.userData.key = key; scene.add(ghostMesh); at(); }; if (set.models.has(key)) put(); else void set.need(new Set([key])).then(() => ghostAt && api.ghost(ghostAt));
    },
    collect(id, what, to = { x: W / 2, y: 40 }) { const b = built.get(id); if (b) { bits.coins(new THREE.Vector3(cx(b.t), b.m.top + 0.6, cz(b.t)), to, what, Math.max(0.4, across() / 38)); pop.set(id, 0.12); } },
    celebrate(id) { if (walls.has(id)) return walls.cheer(id); const b = built.get(id); if (b && state) { smoke.ring(cx(b.t), cz(b.t), b.t.w * SQUARE, b.t.h * SQUARE, 18); bits.confetti(cx(b.t), cz(b.t), b.t.w * SQUARE, b.t.h * SQUARE, raidKit ?? state.kit); pop.set(id, 0); } },
    camera: {
      get: () => ({ ...pose }), set(p, ms = 0) { vel = null; const b = { ...pose, ...p }; if (ms) glide = { a: { ...pose }, b, t: 0, d: ms }; else { glide = null; Object.assign(pose, b); look(); } },
      pan(dx, dy) { glide = null; const a = ground(W / 2, H / 2)?.clone(), b = ground(W / 2 - dx, H / 2 - dy); if (a && b) { pose.x += (b.x - a.x) / SQUARE; pose.y += (b.z - a.z) / SQUARE; look(); } },
      zoomBy(k, px, py) { glide = null; const a = ground(px, py)?.clone(); pose.zoom -= Math.log(k) / Math.log(CLOSE / wide()); look(); const b = ground(px, py); if (a && b) { pose.x += (a.x - b.x) / SQUARE; pose.y += (a.z - b.z) / SQUARE; look(); } }, fling(vx, vy) { glide = null; vel = [vx, vy]; },
    },
    grew() { land.grew(); const o = state?.open; if (o && state) for (const [a, b] of [[0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8], [0.5, 0.5]]) bits.confetti(wx(o.x0 + (o.x1 - o.x0) * a), wx(o.y0 + (o.y1 - o.y0) * b), 16, 16, state.kit); },
    raid(r) {
      if (!r) { if (!raiding) return; raiding = false; raidKit = null; raid?.hide(); walls.up(); if (people) people.group.visible = true; Array.from(shut.keys()).forEach((id) => closed(id, false)); return; }
      const first = !raiding; raiding = true; raidKit = r.kit; if (people) people.group.visible = false; const a = set.models.get("person.1"), b = set.models.get("fan.1"); if (!a || !b || dead) return; if (!raid) { raid = new RaidShow(a.geo, b.geo, u); scene.add(raid.group); }
      for (const id in r.hurt) if (walls.has(id)) walls.fall(id, r.hurt[id] <= 0, first); else closed(id, r.hurt[id] <= 0, first); walls.mend(r.hurt); shut.forEach((_, id) => { if (!(id in r.hurt)) closed(id, false); });
      if (first || beams.dark !== shut.size) beams.lay(built, shut); for (const id of r.throws ?? []) if (built.get(id)?.t.kind === "keeper" && !((arms.get(id) ?? 9) < 0.12)) arms.set(id, 0);
      raid.show(r, (id) => { const q = built.get(id); if (!q) return walls.spot(id); return q ? { x: cx(q.t), z: cz(q.t), top: api.top(id), w: q.t.w * SQUARE } : null; }, across());
    },
    hit(id) { if (walls.has(id)) return walls.thump(id); const b = built.get(id); if (b) { shook.set(id, 0); for (let i = 0; i < 5; i++) smoke.add(cx(b.t) + (Math.random() - 0.5) * b.t.w * 1.3, Math.min(4, b.m.top) * (0.3 + Math.random() * 0.4), cz(b.t) + b.t.h * 0.7, (Math.random() - 0.5) * 3, 0.7, 1 + Math.random() * 1.5, 0.45 + Math.random() * 0.35, 0.5 + Math.random() * 0.2, 0.7, "#d8c7a4"); } },
    setDusk(v) { duskTo = v; if (!time) { dusk = v; light(); } }, setQuality(q) { auto = q === "auto"; if (q !== "auto") tier(q); },
    resize() { W = canvas.clientWidth || 390; H = canvas.clientHeight || 664; cam.aspect = W / H; tier(quality); look(); }, pause(v) { paused = v; }, step,
    stats: () => ({ draws: gl.info.render.calls, triangles: gl.info.render.triangles, fps: Math.round(fps), quality }),
    dispose() { dead = true; land.dispose(); bits.dispose(); raid?.dispose(); dim.dispose(); shut.forEach((q) => { q.group.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); q.low.near.dispose(); q.low.far.dispose(); }); smoke.dispose(); walls.dispose(); beams.dispose(); tiles.geometry.dispose(); (tiles.material as THREE.Material).dispose(); works.forEach((w) => w.mesh.geometry.dispose()); people?.dispose(); set.dispose(); inks.forEach((m) => m.dispose()); [mat, homeMat, leaf, leafD, fanMat, glowMat].forEach((m) => m.dispose()); u.uSkin.value?.dispose(); u.uBump.value?.dispose(); u.uLeaf.value?.dispose(); scene.environment?.dispose(); gl.dispose(); },
  };
  light(); api.resize(); return api;
};
export { FOOT };

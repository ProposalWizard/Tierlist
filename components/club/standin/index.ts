/**
 * A STAND-IN PICTURE: plain boxes behind the same line as the real one (lib/club/view-api.ts), so the game can be
 * played and tested without waiting for, or loading, the real art. Open the page with ?boxes to see it.
 */
import * as THREE from "three";
import { FOOT, LAND, SQUARE as Q, type CameraPose, type ClubState, type CreateClubView, type Kind, type Thing } from "../../../lib/club/view-api";

const HUE: Partial<Record<Kind, [number, number]>> = { stadium: [0x4f9d4a, 0.4], turnstiles: [0xc8553d, 2.6], pies: [0xe9a23b, 2.4], shop: [0x3f6fb5, 3.4], tickets: [0x8b5fbf, 3], scout: [0x6d8a4a, 2.4], academy: [0xd9cdb4, 3.6], vault: [0xc9a227, 3.2], training: [0x69b35a, 0.3], changing: [0x7d8896, 2.8], cannon: [0x2c3440, 1.8], sprinkler: [0x46b5c9, 0.9], hut: [0x9a6b3f, 2.4], statue: [0xb8bcc2, 4], tree: [0x2f6b34, 4], bush: [0x4c8a45, 1.1], skip: [0xd8b400, 1.3], scrap: [0x80685a, 1.2], allotment: [0x7a5a36, 0.6], rocks: [0x8d9199, 1] };
const tall = (k: Kind, level: number) => (HUE[k]?.[1] ?? 2) * (level < 1 ? 0.25 : k === "stadium" ? 1 + (level - 1) * 6 : 0.8 + level * 0.2);

export const createStandIn: CreateClubView = (canvas) => {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true }), scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 900), ray = new THREE.Raycaster();
  scene.background = new THREE.Color(0x3c5a3a); scene.add(new THREE.HemisphereLight(0xfff4dd, 0x4d6a4d, 2.1)); const sun = new THREE.DirectionalLight(0xffe2b0, 2.2); sun.position.set(-30, 60, 25); scene.add(sun);
  const plane = (c: number, y: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial({ color: c })); m.rotation.x = -Math.PI / 2; m.position.y = y; scene.add(m); return m; };
  const wild = plane(0x5b7a4b, -0.04), open = plane(0x86b866, 0); wild.scale.set(LAND * Q, LAND * Q, 1); wild.position.set(LAND * Q / 2, -0.04, LAND * Q / 2);
  const box = new THREE.BoxGeometry(1, 1, 1), things = new Map<string, { m: THREE.Mesh; site: THREE.Mesh; t: Thing; bump: number }>(), ghosts = new THREE.Group(); scene.add(ghosts);
  let state: ClubState | null = null, W = 1, H = 1, chosen: string | null = null, ghostOf: string | null = null, vx = 0, vy = 0, paused = false, glide: { from: CameraPose; to: CameraPose; t: number; ms: number } | null = null, fps = 60;
  const pose: CameraPose = { x: LAND / 2, y: LAND / 2, zoom: 0.3 }, side = () => (state ? state.open.x1 - state.open.x0 : 22);
  const half = (z: number) => { const far = side() * Q * 0.74, near = 9; return far * (near / far) ** z; };
  const clamp = () => { pose.zoom = Math.min(1, Math.max(0, pose.zoom)); const p = state?.open ?? { x0: 0, y0: 0, x1: LAND, y1: LAND }; pose.x = Math.min(p.x1, Math.max(p.x0, pose.x)); pose.y = Math.min(p.y1, Math.max(p.y0, pose.y)); };
  const aim = () => { const w = half(pose.zoom), h = w * H / W, x = pose.x * Q, z = pose.y * Q; cam.left = -w; cam.right = w; cam.top = h; cam.bottom = -h; cam.position.set(x + 200, 217, z + 200); cam.lookAt(x, 0, z); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); };
  const cast = (px: number, py: number) => ray.setFromCamera(new THREE.Vector2(px / W * 2 - 1, 1 - py / H * 2), cam);
  const ground = (px: number, py: number) => { cast(px, py); const v = new THREE.Vector3(); ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), v); return { fx: v.x / Q, fy: v.z / Q }; };
  const set = (m: THREE.Object3D, t: { x: number; y: number; w: number; h: number }, up: number, pad = 0.35) => { m.scale.set(t.w * Q - pad, up, t.h * Q - pad); m.position.set((t.x + t.w / 2) * Q, up / 2, (t.y + t.h / 2) * Q); };
  const mesh = (c: number, see = 1) => new THREE.Mesh(box, new THREE.MeshLambertMaterial({ color: c, transparent: see < 1, opacity: see }));
  const move = (dx: number, dy: number) => { const a = ground(W / 2, H / 2), b = ground(W / 2 - dx, H / 2 - dy); pose.x += b.fx - a.fx; pose.y += b.fy - a.fy; clamp(); aim(); };
  const step = (dt: number) => {
    if (glide) { glide.t += dt * 1000; const k = Math.min(1, glide.t / glide.ms), e = 1 - (1 - k) ** 3; for (const q of ["x", "y", "zoom"] as const) pose[q] = glide.from[q] + (glide.to[q] - glide.from[q]) * e; if (k >= 1) glide = null; }
    else if (Math.abs(vx) + Math.abs(vy) > 4) { move(vx * dt, vy * dt); const f = Math.exp(-dt * 4.5); vx *= f; vy *= f; }
    clamp(); aim();
    for (const [id, k] of Array.from(things)) { k.bump = Math.max(0, k.bump - dt * 2.4); const up = tall(k.t.kind, k.t.level) * (1 + Math.sin(k.bump * 9) * k.bump * 0.18); set(k.m, k.t, up); k.m.position.y += id === chosen ? 0.7 : 0; k.m.visible = id !== ghostOf; k.site.visible = k.t.busy !== undefined && id !== ghostOf; set(k.site, k.t, up + 1.4, 0); }
    gl.render(scene, cam); if (dt > 0) fps += (1 / dt - fps) * 0.05;
  };
  const resize = () => { const r = canvas.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); gl.setPixelRatio(Math.min(2, devicePixelRatio)); gl.setSize(W, H, false); aim(); };
  const raiders = new THREE.Group(); scene.add(raiders); resize();
  return {
    ready: Promise.resolve(), step: (dt) => { if (!paused) step(dt); }, resize, pause: (v) => { paused = v; }, setDusk: (v) => { sun.intensity = 2.2 - v * 1.9; }, setQuality() {}, top: (id) => { const t = things.get(id)?.t; return t ? tall(t.kind, t.level) : 0; },
    stats: () => ({ draws: gl.info.render.calls, triangles: gl.info.render.triangles, fps: Math.round(fps), quality: "low" }),
    setState(s) {
      state = s; const p = s.open, w = p.x1 - p.x0, h = p.y1 - p.y0; open.scale.set(w * Q, h * Q, 1); open.position.set((p.x0 + w / 2) * Q, 0, (p.y0 + h / 2) * Q);
      const seen = new Set<string>(); for (const t of s.things) { seen.add(t.id); let k = things.get(t.id); if (!k) { const m = mesh(HUE[t.kind]?.[0] ?? 0x999999), site = mesh(0xf4c542, 0.35); m.name = t.id; scene.add(m, site); k = { m, site, t, bump: 0 }; things.set(t.id, k); } k.t = t; }
      for (const [id, k] of Array.from(things)) if (!seen.has(id)) { scene.remove(k.m, k.site); things.delete(id); }
    },
    pick(px, py) { const g = ground(px, py), hit = ray.intersectObjects(Array.from(things.values()).filter((k) => k.m.visible).map((k) => k.m))[0]; return { x: Math.floor(g.fx), y: Math.floor(g.fy), ...g, id: hit?.object.name ?? null }; },
    project(x, y, up = 0) { const v = new THREE.Vector3(x * Q, up, y * Q).project(cam); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H }; },
    async picture(kind, level) {
      const c = document.createElement("canvas"); c.width = 160; c.height = 130; const g = c.getContext("2d")!, [w, h] = FOOT[kind], s = 100 / (w + h), up = Math.min(50, tall(kind, Math.max(1, level)) * 9), a = w * s * 0.7, b = h * s * 0.7, x = 80 + (a - b) / 2, y = 122, col = new THREE.Color(HUE[kind]?.[0] ?? 0x999999);
      const face = (k: number, pts: number[][]) => { g.fillStyle = `#${col.clone().multiplyScalar(k).getHexString()}`; g.beginPath(); pts.forEach(([i, j]) => g.lineTo(i, j)); g.fill(); };
      face(1.15, [[x, y - up], [x + b, y - b / 2 - up], [x + b - a, y - b / 2 - a / 2 - up], [x - a, y - a / 2 - up]]); face(0.8, [[x, y], [x + b, y - b / 2], [x + b, y - b / 2 - up], [x, y - up]]); face(0.55, [[x, y], [x - a, y - a / 2], [x - a, y - a / 2 - up], [x, y - up]]); return c.toDataURL();
    },
    select: (id) => { chosen = id; },
    ghost(g) {
      for (const k of [...ghosts.children]) ghosts.remove(k); ghostOf = g?.of ?? null; if (!g) return; const [w, h] = FOOT[g.kind], m = mesh(HUE[g.kind]?.[0] ?? 0x999999, 0.85); set(m, { x: g.x, y: g.y, w, h }, tall(g.kind, Math.max(1, g.level))); m.position.y += 0.6; ghosts.add(m);
      for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) { const red = g.bad?.some(([a, b]) => a === g.x + i && b === g.y + j) ?? !g.ok, t = mesh(red ? 0xff3b30 : 0x35e06a, 0.75); set(t, { x: g.x + i, y: g.y + j, w: 1, h: 1 }, 0.12, 0.16); ghosts.add(t); }
    },
    camera: {
      get: () => ({ ...pose }), pan(dx, dy) { glide = null; vx = vy = 0; move(dx, dy); }, fling(x, y) { vx = x; vy = y; },
      set(p, ms = 0) { vx = vy = 0; if (ms) glide = { from: { ...pose }, to: { ...pose, ...p }, t: 0, ms }; else { glide = null; Object.assign(pose, p); clamp(); aim(); } },
      zoomBy(k, px, py) { glide = null; const a = ground(px, py), far = side() * Q * 0.74; pose.zoom += Math.log(k) / Math.log(far / 9); clamp(); aim(); const b = ground(px, py); pose.x += a.fx - b.fx; pose.y += a.fy - b.fy; clamp(); aim(); },
    },
    raid(r) {
      while (raiders.children.length) raiders.remove(raiders.children[0]); for (const k of Array.from(things.values())) k.m.scale.y = r && r.hurt[k.t.id] !== undefined ? Math.max(0.08, tall(k.t.kind, k.t.level) * r.hurt[k.t.id]) : k.m.scale.y; if (!r) return;
      for (const m of r.men) { const b = mesh(m.act === "off" ? 0x888888 : m.kind === "sunday" ? 0xd3222a : m.kind === "winger" ? 0xffe14d : 0x7a1015), w = m.kind === "centrehalf" ? 0.5 : 0.3; b.scale.set(w, w * 3, w); b.position.set(m.x * Q, w * 1.5, m.y * Q); raiders.add(b); } for (const k of r.balls) { const b = mesh(0xffffff); b.scale.set(0.2, 0.2, 0.2); b.position.set(k.x * Q, k.up, k.y * Q); raiders.add(b); }
    },
    hit: (id) => { const k = things.get(id); if (k) k.bump = 0.4; },
    collect: (id) => { const k = things.get(id); if (k) k.bump = 0.7; }, grew() {}, celebrate: (id) => { const k = things.get(id); if (k) k.bump = 1; },
    dispose() { gl.dispose(); },
  };
};

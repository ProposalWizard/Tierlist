/**
 * Game hub: the walkable office. Our own layout: a corridor, four rooms
 * (lib/hub/screens.ts ROOMS) and a meeting room at the far end. It only draws:
 * what is on the walls and who sits where comes in through `update`.
 * People are the game's own player model (public/star/shop3d), dressed by
 * dressInKit, at real size. Metres; -z is away from the front door.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { dressInKit } from "@/lib/star/shop3d/scene";
import { withMeshopt } from "@/lib/star/three3d/meshopt";
import { ROOMS, roomOf, type RoomKey, type Screen } from "./screens";
import type { HubJob, Now } from "./jobs";

export interface OfficeData { me: string; working: Record<string, Now>; jobs: HubJob[]; screens: Screen[] }
export interface Office {
  update(data: OfficeData): void;
  /** Another team member walking about (null = gone). */
  visitor(name: string, at: { x: number; z: number; yaw: number } | null): void;
  /** Where you are, for the others. */
  where(): { x: number; z: number; yaw: number };
  /** Hold to walk (-1..1); the phone buttons use this. */
  walk(forward: number): void;
  dispose(): void;
}

const PEOPLE = ["Harry", "Mikey", "Leo"];
const SHIRT: Record<string, string> = { Harry: "#1f6feb", Mikey: "#d1383d", Leo: "#e5a50a" };
const HAIR: Record<string, string> = { Harry: "#4a2e1c", Mikey: "#1d1611", Leo: "#8a5a2b" };
/** Each room: where its middle is; side = -1 west, 1 east. */
const PLACE: Record<RoomKey, { side: -1 | 1; z: number }> = {
  match: { side: -1, z: -4 }, "3d": { side: 1, z: -4 }, career: { side: -1, z: 4 }, video: { side: 1, z: 4 },
};
const HALF_W = 10, FRONT = 8, BACK = -15, MEET = -8, EYE = 1.65, BODY = 0.3;
const TABLE = { x: 0, z: -11.5, w: 3.2, d: 1.4 };

export async function makeOffice(el: HTMLElement, on: { screen: (s: Screen) => void; atTable: (yes: boolean) => void }): Promise<Office> {
  const THREE: any = await import("three");
  const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
  const SK: any = await import("three/examples/jsm/utils/SkeletonUtils.js");
  const SkeletonUtils = SK.default ?? SK;
  const loader = await withMeshopt(new GLTFLoader() as any);
  const load = (u: string) => (loader as any).loadAsync(u);
  const [charG, walkG, sitG] = await Promise.all([load("/star/shop3d/character.glb"), load("/star/shop3d/anims.glb"), load("/star/garden3d/anims.glb")]);
  const clip = (g: any, n: string) => g.animations.find((a: any) => a.name === n);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  el.appendChild(renderer.domElement);
  renderer.domElement.style.touchAction = "none";
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0d1420");
  const camera = new THREE.PerspectiveCamera(68, 1, 0.1, 80);
  camera.rotation.order = "YXZ";
  scene.add(new THREE.HemisphereLight("#fff4e2", "#3a4250", 2.2));
  const sun = new THREE.DirectionalLight("#ffffff", 1.1);
  sun.position.set(4, 10, 6);
  scene.add(sun);

  const mats = new Map<string, any>();
  const mat = (c: string) => mats.get(c) ?? mats.set(c, new THREE.MeshLambertMaterial({ color: c })).get(c);
  const walls: { x0: number; x1: number; z0: number; z1: number }[] = [];
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: string, solid = false) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c));
    m.position.set(x, y, z);
    scene.add(m);
    if (solid) walls.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
    return m;
  };

  /** A flat panel with words or a picture on it. */
  const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d")!);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  const words = (lines: string[], bg: string, w = 512, h = 128, size = 44) => canvasTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = "#fff"; g.textBaseline = "middle"; g.textAlign = "center";
    lines.forEach((l, i) => {
      g.font = `${i ? 500 : 800} ${i ? size * 0.66 : size}px system-ui, sans-serif`;
      g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.15, w - 24);
    });
  });
  const panel = (w: number, h: number, x: number, y: number, z: number, yaw: number, tex: any) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    m.position.set(x, y, z);
    m.rotation.y = yaw;
    scene.add(m);
    return m;
  };

  // ── The building ──
  box(HALF_W * 2, 0.1, FRONT - BACK, 0, -0.05, (FRONT + BACK) / 2, "#b08d63");
  for (const s of [-1, 1]) box(0.2, 3, FRONT - BACK, s * (HALF_W + 0.1), 1.5, (FRONT + BACK) / 2, "#e9e4da", true);
  for (const z of [FRONT, BACK]) box(HALF_W * 2, 3, 0.2, 0, 1.5, z, "#e9e4da", true);
  for (const s of [-1, 1]) {
    for (const z of [0, MEET]) box(8, 3, 0.2, s * 6, 1.5, z, "#d9d3c7", true); // room to room
    for (const zc of [-4, 4]) for (const off of [-2.9, 2.9]) box(0.15, 3, 2.2, s * 2, 1.5, zc + off, "#d9d3c7", true); // door gaps
  }

  const wallScreens: { room: RoomKey; mesh: any }[] = [];
  for (const r of ROOMS) {
    const { side, z } = PLACE[r.key];
    box(7.8, 0.02, 7.8, side * 6, 0.01, z, "#59616e");
    box(0.06, 0.5, 7.6, side * (HALF_W - 0.03), 2.6, z, r.colour);
    panel(2.4, 0.5, side * 1.9, 2.6, z, -side * Math.PI / 2, words([r.name], r.colour, 512, 108, 40));
    panel(2.4, 0.5, side * (HALF_W - 0.07), 2.6, z, -side * Math.PI / 2, words([r.name], r.colour, 512, 108, 40));
    for (let i = 0; i < 3; i++) {
      const sz = z + (i - 1) * 2.45;
      box(0.05, 1.33, 2.3, side * (HALF_W - 0.025), 1.55, sz, "#11151c");
      wallScreens.push({ room: r.key, mesh: panel(2.2, 1.24, side * (HALF_W - 0.06), 1.55, sz, -side * Math.PI / 2, words(["Nothing yet"], "#1a2230", 512, 288, 34)) });
    }
  }

  // ── Meeting room ──
  box(19.8, 0.02, 6.8, 0, 0.011, (MEET + BACK) / 2, "#3f4a5c");
  box(TABLE.w, 0.08, TABLE.d, TABLE.x, 0.74, TABLE.z, "#6b4a2f", true);
  for (const s of [-1, 1]) box(0.12, 0.7, 1.0, TABLE.x + s * 1.3, 0.35, TABLE.z, "#2a2f38");
  panel(3, 0.55, 0, 2.55, MEET - 0.2, 0, words(["Meeting room"], "#263248", 512, 96, 44));
  const board = panel(5, 2.2, 0, 1.55, BACK + 0.12, 0, words(["Jobs"], "#f4f1ea", 1000, 440));

  // ── People ──
  const person = (name: string) => {
    const root = SkeletonUtils.clone(charG.scene);
    const U = {
      uShirt: { value: new THREE.Color(SHIRT[name] ?? "#444") }, uTrim: { value: new THREE.Color("#1c222c") },
      uBoot: { value: new THREE.Color("#141416") }, uNum: { value: canvasTex(64, 64, () => {}) },
      uPelvis: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3(0, 1, 0) },
      uRight: { value: new THREE.Vector3(1, 0, 0) }, uFwd: { value: new THREE.Vector3(0, 0, 1) },
    };
    root.traverse((o: any) => {
      if (!o.isMesh) return;
      o.frustumCulled = false;
      if (o.material?.name === "Skin") { o.material = o.material.clone(); o.material.name = "Skin"; if (o.isSkinnedMesh) dressInKit(THREE, o, U, `hub-${name}`); }
      if (o.material?.name === "Hair") { o.material = o.material.clone(); o.material.name = "Hair"; o.material.color.set(HAIR[name] ?? "#2a1c12"); }
    });
    scene.add(root);
    const mixer = new THREE.AnimationMixer(root);
    const act = (g: any, n: string) => { const a = mixer.clipAction(clip(g, n)); a.play(); a.setEffectiveWeight(0); return a; };
    const acts = { idle: act(walkG, "Idle_Loop"), walk: act(walkG, "Walk_Loop"), sit: act(sitG, "Sitting_Idle_Loop") };
    const pose = (p: "idle" | "walk" | "sit") => { for (const k of Object.keys(acts) as (keyof typeof acts)[]) acts[k].setEffectiveWeight(k === p ? 1 : 0); };
    return { root, mixer, pose };
  };
  const label = (lines: string[], colour: string) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: words(lines, colour, 512, 128, 44) }));
    s.scale.set(1.3, 0.325, 1);
    scene.add(s);
    return s;
  };

  /** Each person's own desk and figure; moved to the room they are working in. */
  const staff = PEOPLE.map((name) => {
    const desk = new THREE.Group();
    const add = (w: number, h: number, d: number, x: number, y: number, z: number, c: string) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); desk.add(m); return m;
    };
    add(1.3, 0.05, 0.6, 0, 0.73, 0.68, "#c8a978");
    for (const s of [-1, 1]) add(0.06, 0.7, 0.56, s * 0.6, 0.36, 0.68, "#2a2f38");
    add(0.46, 0.06, 0.52, 0, 0.42, -0.14, "#20252e"); // seat
    add(0.46, 0.5, 0.05, 0, 0.72, -0.5, "#20252e"); // back
    add(0.08, 0.4, 0.08, 0, 0.2, -0.08, "#20252e");
    add(0.06, 0.18, 0.04, 0, 0.84, 0.89, "#11151c"); // monitor stand
    add(0.62, 0.38, 0.03, 0, 1.1, 0.86, "#11151c");
    const monitor = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.34), new THREE.MeshBasicMaterial({ color: "#1a2230", toneMapped: false }));
    monitor.position.set(0, 1.1, 0.84); monitor.rotation.y = Math.PI; desk.add(monitor);
    desk.visible = false;
    scene.add(desk);
    return { name, desk, monitor, man: person(name), tag: null as any, key: "", solid: null as null | (typeof walls)[number] };
  });

  // ── Pictures on screens ──
  const textures = new Map<string, any>();
  const videos: HTMLVideoElement[] = [];
  const texture = (s: Screen) => {
    let t = textures.get(s.url);
    if (t) return t;
    if (s.video) {
      const v = document.createElement("video");
      Object.assign(v, { src: s.url, crossOrigin: "anonymous", muted: true, loop: true, playsInline: true });
      v.play().catch(() => {});
      videos.push(v);
      t = new THREE.VideoTexture(v);
    } else {
      t = new THREE.TextureLoader().load(s.url);
    }
    t.colorSpace = THREE.SRGBColorSpace;
    textures.set(s.url, t);
    return t;
  };
  const show = (mesh: any, s: Screen | undefined) => {
    mesh.userData.screen = s;
    mesh.userData.empty ??= mesh.material.map;
    mesh.material.map = s ? texture(s) : mesh.userData.empty;
    mesh.material.color.set(!s && !mesh.material.map ? "#1a2230" : "#ffffff");
    mesh.material.needsUpdate = true;
  };

  let boardKey = "";
  const update = (data: OfficeData) => {
    for (const r of ROOMS) {
      const mine = data.screens.filter((s) => roomOf(s.area) === r.key);
      wallScreens.filter((w) => w.room === r.key).forEach((w, i) => show(w.mesh, mine[i]));
    }
    staff.forEach((p, i) => {
      const now = data.working[p.name];
      const latest = data.screens.find((s) => s.person === p.name);
      const room = now ? roomOf(now.area) : null;
      const key = `${room}|${now?.title ?? ""}`;
      show(p.monitor, latest);
      if (key === p.key) return;
      p.key = key;
      if (p.tag) { scene.remove(p.tag); p.tag.material.map.dispose(); p.tag.material.dispose(); }
      if (p.solid) { walls.splice(walls.indexOf(p.solid), 1); p.solid = null; }
      p.desk.visible = !!room;
      if (room) {
        const { side, z } = PLACE[room];
        const x = side * 6, dz = z + (i - 1) * 2.3;
        // the chair's back is to the corridor, so the desk and its screen face the wall pictures
        p.desk.position.set(x, 0, dz); p.desk.rotation.y = side * Math.PI / 2;
        p.man.root.position.set(x, 0, dz); p.man.root.rotation.y = side * Math.PI / 2;
        p.man.pose("sit");
        p.solid = { x0: x - 1, x1: x + 1, z0: dz - 0.7, z1: dz + 0.7 };
        walls.push(p.solid);
      } else {
        // not at a desk: standing by the meeting table
        p.man.root.position.set((i - 1) * 1.2, 0, TABLE.z - 1.3); p.man.root.rotation.y = 0;
        p.man.pose("idle");
      }
      p.tag = label([p.name, now?.title || (now ? "Working" : "Free")], SHIRT[p.name]);
      p.tag.position.set(p.man.root.position.x, room ? 1.85 : 2.1, p.man.root.position.z);
    });
    const lines = data.jobs.slice(0, 7).map((j) => `${j.owner}: ${j.title}`);
    if (lines.join("\n") !== boardKey || !boardKey) {
      boardKey = lines.join("\n");
      board.material.map.dispose();
      board.material.map = canvasTex(1000, 440, (g) => {
        g.fillStyle = "#f4f1ea"; g.fillRect(0, 0, 1000, 440);
        g.fillStyle = "#1c222c"; g.font = "800 46px system-ui"; g.fillText(`To do (${data.jobs.length})`, 30, 60);
        g.font = "500 32px system-ui";
        lines.forEach((l, i) => g.fillText(l, 30, 118 + i * 48, 940));
      });
      board.material.needsUpdate = true;
    }
  };

  // ── Visitors ──
  const others = new Map<string, { man: ReturnType<typeof person>; tag: any; to: { x: number; z: number; yaw: number } }>();
  const visitor = (name: string, at: { x: number; z: number; yaw: number } | null) => {
    let o = others.get(name);
    if (!at) { if (o) { scene.remove(o.man.root); scene.remove(o.tag); others.delete(name); } return; }
    if (!o) {
      o = { man: person(name), tag: label([name, "walking about"], SHIRT[name] ?? "#444"), to: at };
      o.man.root.position.set(at.x, 0, at.z);
      others.set(name, o);
    }
    o.to = at;
  };

  // ── You ──
  const me = { x: 0, z: 6.5, yaw: 0, pitch: -0.05 };
  const keys = new Set<string>();
  let held = 0, wasAtTable = false;
  const blocked = (x: number, z: number) => walls.some((w) => x > w.x0 - BODY && x < w.x1 + BODY && z > w.z0 - BODY && z < w.z1 + BODY);
  const step = (dt: number) => {
    const fwd = held || (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0) - (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0);
    const side = (keys.has("KeyD") ? 1 : 0) - (keys.has("KeyA") ? 1 : 0);
    me.yaw += ((keys.has("ArrowLeft") ? 1 : 0) - (keys.has("ArrowRight") ? 1 : 0)) * dt * 2;
    const sp = 3 * dt;
    const dx = (-Math.sin(me.yaw) * fwd + Math.cos(me.yaw) * side) * sp;
    const dz = (-Math.cos(me.yaw) * fwd - Math.sin(me.yaw) * side) * sp;
    if (!blocked(me.x + dx, me.z)) me.x += dx;
    if (!blocked(me.x, me.z + dz)) me.z += dz;
    const atTable = Math.hypot(me.x - TABLE.x, me.z - TABLE.z) < 2.6;
    if (atTable !== wasAtTable) { wasAtTable = atTable; on.atTable(atTable); }
    camera.position.set(me.x, EYE, me.z);
    camera.rotation.set(me.pitch, me.yaw, 0);
  };

  const typing = () => ["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement?.tagName ?? "");
  const down = (e: KeyboardEvent) => { if (!typing()) { keys.add(e.code); if (e.code.startsWith("Arrow")) e.preventDefault(); } };
  const up = (e: KeyboardEvent) => keys.delete(e.code);
  window.addEventListener("keydown", down);
  window.addEventListener("keyup", up);
  let drag: null | { x: number; y: number; far: number } = null;
  const cv: HTMLCanvasElement = renderer.domElement;
  const ray = new THREE.Raycaster();
  cv.onpointerdown = (e) => { drag = { x: e.clientX, y: e.clientY, far: 0 }; cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.far += Math.abs(dx) + Math.abs(dy);
    drag.x = e.clientX; drag.y = e.clientY;
    me.yaw += dx * 0.005;
    me.pitch = Math.max(-0.6, Math.min(0.5, me.pitch + dy * 0.003));
  };
  cv.onpointerup = (e) => {
    const tap = drag && drag.far < 8;
    drag = null;
    if (!tap) return;
    const r = cv.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    const hit = ray.intersectObjects(scene.children, true).find((h: any) => !h.object.isSprite && !h.object.isSkinnedMesh);
    const s = hit?.object.userData.screen as Screen | undefined;
    if (s) on.screen(s);
  };

  const size = () => {
    const w = el.clientWidth, h = el.clientHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  size();
  window.addEventListener("resize", size);

  let last = performance.now();
  renderer.setAnimationLoop((t: number) => {
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    step(dt);
    for (const p of staff) p.man.mixer.update(dt);
    others.forEach((o) => {
      const p = o.man.root.position, dx = o.to.x - p.x, dz = o.to.z - p.z;
      const moving = Math.hypot(dx, dz) > 0.05;
      p.x += dx * Math.min(1, dt * 6); p.z += dz * Math.min(1, dt * 6);
      o.man.root.rotation.y = o.to.yaw + Math.PI;
      o.man.pose(moving ? "walk" : "idle");
      o.man.mixer.update(dt);
      o.tag.position.set(p.x, 2.1, p.z);
    });
    renderer.render(scene, camera);
  });

  return {
    update, visitor,
    where: () => ({ x: me.x, z: me.z, yaw: me.yaw }),
    walk: (f) => { held = f; },
    dispose() {
      renderer.setAnimationLoop(null);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("resize", size);
      videos.forEach((v) => { v.pause(); v.removeAttribute("src"); });
      renderer.dispose();
      cv.remove();
    },
  };
}

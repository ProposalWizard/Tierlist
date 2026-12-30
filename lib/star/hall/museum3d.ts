/**
 * THE MUSEUM, LIVE (look A): the same hall as its still pictures, in 3D, to walk along. The light is painted on (tools/hall/
 * museum.py bakes it): one shape for a bay, drawn once for each legend, no lights and no shadows to work out, so it is light
 * work for a phone. His club's light is a second layer of paint in his colour. Every legend stands as his own picture until
 * you stop in front of him; then he is built in 3D, breathes, and turns right round when you tap him.
 *
 * It draws only while something moves, and gives everything back when the page closes.
 */
import type * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { youPicture, YOU_LIGHT, YOU_WHOLE } from "../youPicture/make";
import { wholeYou, type YouLook } from "../youPicture/look";
import { quality3dTier, TIER_PROFILES } from "../three3d/quality";
import { CASE, PITCH, PLINTH_TOP, TROPHY_METRES, caseSpots, viewFor } from "./museum";
import { TROPHY_TALL, type LegendTrophy } from "./legend";

export interface MuseumBay { id: string; look: YouLook | null; trophies: LegendTrophy[]; glow: string; lit: boolean; name: string; under: string }
export interface MuseumLive {
  /** Walk to bay x (2.5 = half way from the third to the fourth). `now`: be there already. */
  walk(x: number, now?: boolean): void;
  /** He turns all the way round. */
  turn(): void;
  close(): void;
  /** The hall, and the man you stand in front of, are drawn. */
  ready: Promise<void>;
}

const DIM = 0.42;

export async function openMuseum(canvas: HTMLCanvasElement, bays: MuseumBay[], onLost: () => void): Promise<MuseumLive | null> {
  const [T, { GLTFLoader }, { withMeshopt }, { safeCompileAsync }] = await Promise.all([
    import("three"), import("three/examples/jsm/loaders/GLTFLoader.js"), import("../three3d/meshopt"), import("../three3d/safeCompile"),
  ]);
  const prof = TIER_PROFILES[quality3dTier()];
  const context = canvas.getContext("webgl2", { antialias: prof.antialias, alpha: false, powerPreference: "low-power" });
  if (!context) return null;
  const renderer = new T.WebGLRenderer({ canvas, context: context as unknown as WebGLRenderingContext, antialias: prof.antialias });
  renderer.setPixelRatio(Math.min(prof.maxPixelRatio, window.devicePixelRatio || 1));
  renderer.setClearColor("#060403", 1);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const loader = await withMeshopt(new GLTFLoader()), files = new T.TextureLoader();
  const flat = (t: THREE.Texture) => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = prof.anisotropy; return t; };
  const pic = async (url: string) => flat(await files.loadAsync(url));

  let dead = false;
  const trash: { dispose(): void }[] = [];
  const keep = <X extends { dispose(): void }>(x: X) => { trash.push(x); return x; };
  const [hall, paint, glow] = await Promise.all([loader.loadAsync("/star/hall/museum-bay.glb") as Promise<GLTF>, pic("/star/hall/museum-bay.webp"), pic("/star/hall/museum-bay-glow.webp")]);
  for (const t of [paint, glow]) { t.flipY = false; keep(t); }
  let shape: THREE.BufferGeometry | null = null; const place = new T.Matrix4();
  hall.scene.updateMatrixWorld(true);
  hall.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !shape) { shape = m.geometry; place.copy(m.matrixWorld); } });
  if (!shape) throw new Error("no hall");
  const room = keep(shape as THREE.BufferGeometry);

  const scene = new T.Scene(), cam = new T.PerspectiveCamera(33, 1, 0.3, 40);
  const L = YOU_LIGHT.leg, hemi = new T.HemisphereLight(L.sky, L.ground, L.fill), sun = new T.DirectionalLight(L.sun, L.power);
  scene.add(hemi, sun, sun.target);
  const card = keep(new T.PlaneGeometry(1, 1).translate(0, 0.5, 0));     // stands on its bottom edge
  const shade = keep(new T.CanvasTexture(blob()));

  const walls = bays.map((b, i) => {
    const g = new T.Group(); g.position.x = i * PITCH; scene.add(g);
    const base = keep(new T.MeshBasicMaterial({ map: paint, toneMapped: false })); base.color.setScalar(b.lit ? 1 : DIM);
    const light = keep(new T.MeshBasicMaterial({ map: glow, toneMapped: false, blending: T.AdditiveBlending, transparent: true, depthWrite: false })); light.color.set(b.glow).multiplyScalar(b.lit ? 1 : 0.22);
    for (const m of [base, light]) { const o = new T.Mesh(room, m); o.applyMatrix4(place); g.add(o); }
    const sh = new T.Mesh(keep(new T.PlaneGeometry(1.0, 0.62)), keep(new T.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false, toneMapped: false }))); sh.rotation.x = -Math.PI / 2; sh.position.set(0, PLINTH_TOP + 0.004, 0.02); g.add(sh);
    const name = new T.Mesh(keep(new T.PlaneGeometry(1.34, 0.268)), keep(new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false }))); name.position.set(0, 0.17, 1.262); g.add(name);
    const letters = keep(flat(new T.CanvasTexture(plate(b.name, b.under, getComputedStyle(canvas).getPropertyValue("--font-pitch").trim())))); (name.material as THREE.MeshBasicMaterial).map = letters;
    return { b, g, card: null as THREE.Mesh | null, asked: false };
  });

  /** A picture standing in the hall. */
  const stand = async (g: THREE.Group, url: string, tall: number, at: [number, number, number], bright = 1): Promise<THREE.Mesh | null> => {
    const t = await pic(url); if (dead) { t.dispose(); return null; }
    keep(t); const im = t.image as { width: number; height: number };
    const m = new T.Mesh(card, keep(new T.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }))); (m.material as THREE.MeshBasicMaterial).color.setScalar(bright);
    m.scale.set((tall * im.width) / im.height, tall, 1); m.position.set(...at); g.add(m); return m;
  };
  /** What stands in one bay: him, his trophies. Only for the bays near you. */
  const fill = async (i: number) => {
    const w = walls[i]; if (!w || w.asked) return; w.asked = true; const { b, g } = w;
    const places = caseSpots(b.trophies.length);
    const cups = b.trophies.map((t, k) => stand(g, t.pic, TROPHY_METRES * TROPHY_TALL[t.shape], [places[k].x, CASE.top, -places[k].y], b.lit ? 1 : 0.7).catch(() => null));
    if (b.look) { const url = await youPicture(wholeYou(b.look)!); if (url && !dead) w.card = await stand(g, url, YOU_WHOLE.tall, [0, PLINTH_TOP - YOU_WHOLE.under, 0], b.lit ? 1 : 0.4); }
    else await stand(g, "/star/hall/ball.webp", 1.18, [0, PLINTH_TOP - 0.02, 0]);
    await Promise.all(cups); dirty = true;
  };

  // ── the man in front of you ──
  type Man = Awaited<ReturnType<typeof import("../youPicture/make").buildYou>> & { i: number; yaw: number; from: number };
  let man: Man | null = null, building = -1, people: typeof import("../people3d") | null = null, parts: import("../youPicture/make").YouParts | null = null;
  const build = async (i: number) => {
    const b = bays[i]; if (!b?.look || !b.lit || building === i || man?.i === i) return;
    building = i;
    try {
      const make = await import("../youPicture/make");
      if (!parts) {
        const [ppl, SkU] = await Promise.all([import("../people3d"), import("three/examples/jsm/utils/SkeletonUtils.js")]);
        people = ppl; parts = { T, people: ppl, loader, SK: ((SkU as unknown as { default?: unknown }).default ?? SkU) as import("../youPicture/make").YouParts["SK"], anims: await ppl.loadPeople3d(loader, "anims", "new") };
      }
      const made = await make.buildYou(parts, b.look, "hall");
      if (dead || Math.round(at) !== i) { made.free(); return; }
      man?.free(); if (man) { const old = walls[man.i].card; if (old) old.visible = true; }
      made.p.root.position.set(0, PLINTH_TOP, 0); walls[i].g.add(made.p.root);
      const { setToonRim } = await import("../style3d/toon/shader"); setToonRim(T, { color: L.rim, strength: L.edge, from: [-0.4, 0.55, -1] });
      if (dead) { made.free(); return; }
      sun.position.set(i * PITCH + L.from[0], PLINTH_TOP + L.from[1], L.from[2]); sun.target.position.set(i * PITCH, PLINTH_TOP + 0.9, 0);
      try { await safeCompileAsync(renderer, scene, cam, 4000); } catch { /* built in the draw */ }
      if (dead) { made.free(); return; }
      if (walls[i].card) walls[i].card!.visible = false;
      man = { ...made, i, yaw: made.p.root.rotation.y, from: -1 };
    } catch (e) { console.warn("the hall's man", e); } finally { if (building === i) building = -1; dirty = true; }
  };

  // ── the walk ──
  let want = 0, at = 0, dirty = true, raf = 0, last = 0, still = 0, w = 0, h = 0;
  const size = () => {
    const nw = canvas.clientWidth, nh = canvas.clientHeight; if (!nw || !nh || (nw === w && nh === h)) return;
    w = nw; h = nh; renderer.setSize(w, h, false); const v = viewFor(w, h); cam.fov = v.fov; cam.aspect = w / h; cam.position.set(at * PITCH, v.eye[2], -v.eye[1]); cam.lookAt(at * PITCH + v.at[0], v.at[2], -v.at[1]); cam.updateProjectionMatrix(); dirty = true;
  };
  const draw = () => { cam.position.x = at * PITCH; renderer.render(scene, cam); };
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (document.hidden) return;
    const gap = Math.min(80, now - last), going = Math.abs(want - at) > 0.0004, alive = !!man;
    if (!going && !dirty && (!alive || now - last < (man!.from >= 0 ? 15 : 1000 / prof.stillFps))) return;
    last = now; size();
    if (going) { at += (want - at) * Math.min(1, gap / 70); if (Math.abs(want - at) < 0.001) at = want; still = now; }
    const near = Math.round(at);
    for (const d of [0, 1, -1, 2, -2]) void fill(near + d);
    if (now - still > 380) void build(near);
    if (man && people) {
      const m = man, t = now / 1000;
      people.poseClips(m.p, [["idle", 0.6 + t % 60, 1]]);
      people.turnBoneInBody(T, m.p, "LeftUpLeg", [0, 0, 1], 3.2); people.turnBoneInBody(T, m.p, "RightUpLeg", [0, 0, 1], -3.2); people.relaxToonArms(T, m.p, 1, 5);
      let turn = 0;
      if (m.from >= 0) { const k = Math.min(1, (now - m.from) / 2600); turn = Math.PI * 2 * (k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2); if (k >= 1) m.from = -1; }
      m.p.root.rotation.y = m.yaw + turn; m.p.root.updateMatrixWorld(true);
      m.face?.set({ blink: Math.sin(t * 0.9) > 0.992 ? 1 : 0 });
    }
    dirty = false; draw();
  };
  const lost = (e: Event) => { e.preventDefault(); if (!dead) { live.close(); onLost(); } };
  canvas.addEventListener("webglcontextlost", lost);
  const seen = new ResizeObserver(() => { dirty = true; }); seen.observe(canvas);

  const ready = (async () => {
    size(); at = want;
    await fill(Math.round(at));
    try { await safeCompileAsync(renderer, scene, cam, 4000); } catch { /* built in the draw */ }
    if (dead) return;
    last = still = performance.now(); draw(); raf = requestAnimationFrame(frame);
  })();
  const live: MuseumLive = {
    walk(x, now) { want = Math.max(-0.35, Math.min(bays.length - 0.65, x)); if (now) { at = want; dirty = true; } },
    turn() { if (man && man.from < 0) man.from = performance.now(); },
    close() {
      if (dead) return; dead = true; cancelAnimationFrame(raf); seen.disconnect(); canvas.removeEventListener("webglcontextlost", lost);
      man?.free(); trash.forEach((x) => x.dispose());
      void import("../style3d/toon/shader").then(({ setToonRim }) => setToonRim(T, { color: "#ffffff", strength: 0 }));
      // (the canvas is the page's own and may be used again: the 3D is let go, the canvas stays)
      renderer.dispose();
    },
    ready,
  };
  return live;
}

/** The soft dark under his boots. */
function blob(): HTMLCanvasElement {
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!, r = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  r.addColorStop(0, "rgba(0,0,0,.82)"); r.addColorStop(0.5, "rgba(0,0,0,.42)"); r.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return c;
}
/** His name in gold on the front of the case. */
function plate(name: string, under: string, family: string): HTMLCanvasElement {
  const W = 1000, H = 200, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!, font = `${family ? `${family}, ` : ""}Impact, sans-serif`, up = name.toUpperCase();
  g.textAlign = "center"; g.font = `118px ${font}`; const k = Math.min(1, (W * 0.94) / g.measureText(up).width); g.font = `${118 * k}px ${font}`;
  const gold = g.createLinearGradient(0, 20, 0, 130); gold.addColorStop(0, "#fff3c4"); gold.addColorStop(0.45, "#ffcf55"); gold.addColorStop(1, "#b9770f"); g.fillStyle = gold; g.fillText(up, W / 2, 122);
  g.font = "800 36px system-ui, sans-serif"; g.fillStyle = "#f3dfb4"; const k2 = Math.min(1, (W * 0.94) / g.measureText(under).width); g.font = `800 ${36 * k2}px system-ui, sans-serif`; g.fillText(under, W / 2, 174); return c;
}

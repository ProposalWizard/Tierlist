/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * KARTING — the 3D (job N, 28 Nov 2026). Draws ./sim.ts: the track (tarmac ribbon, kerbs, the white edges,
 * the chequered line), the tyre walls, the grass, a gantry over the line, the pit garage and the café, trees,
 * and five karts with their drivers in helmets. The camera sits behind your kart. Code-built, painted in
 * vertex colours and joined into a few draws (the world kit's painter, world3d/gymPlace.ts). The light, the
 * tone curve, the haze and the finishing pass are the HOUSE LOOK's (lib/star/houseLook: "day", the garden's
 * own day), not this file's: one sky light, one sun (the light rule). The grass, the tarmac and the kerbs are
 * the HOUSE MATERIALS (lib/star/houseLook/materials.ts): the only download is the scanned grass picture.
 *
 * The drivers are simple helmeted figures for this first version (the kit's people bodies cannot sit in a
 * kart yet: a seated-in-a-kart pose is the next pass).
 */
import type { Quality3d } from "../three3d/quality";
import { startArea3d } from "../houseLook/startArea3d";
import { publishFrameStep } from "../frameStep";
import { painter, shadeOf } from "../world3d/gymPlace";
import { skyCanvas } from "../garden3d/textures";
import { signCanvasOf, cv } from "../world3d/storyPlaces/canvases";
import { buildTrack, startRace, stepRace, orderOf, resultOf, worldOf, leftOf, botSteer, TRACK_W2, GRASS, type Driver, type Race, type KartOut } from "./sim";

export interface KartHud { phase: Race["phase"]; count: number; lap: number; laps: number; place: number; of: number; t: number; order: { name: string; you: boolean }[] }
export interface KartOpts { drivers: Driver[]; laps?: number; seed?: number; quality?: Quality3d; /** The gantry's words (your track: your name). */ banner?: string; /** Drive yourself with the bot (stills, the test page). */ bot?: number | null; /** Hold on the grid until start() (the track's garage view). */ wait?: boolean }
export interface KartCallbacks { onHud: (h: KartHud) => void; onDone: (r: KartOut) => void }
export interface KartController { steer: (v: number) => void; start: () => void; quit: () => KartOut; dispose: () => void; race: () => Race }

export async function startKartRace(container: HTMLElement, cb: KartCallbacks, opts: KartOpts): Promise<KartController> {
  const THREE: any = await import("three");
  const { mergeGeometries }: any = await import("three/examples/jsm/utils/BufferGeometryUtils.js");
  // the house look by day; no shadow map (a phone: blobs under the karts). The one thing of its own: the haze
  // starts further out, the track is 200 m across
  const area = await startArea3d(THREE, container, {
    area: "karting", lighting: "day", quality: opts.quality, shadows: false,
    own: { fog: { color: "#e3d3b6", near: 90, far: 260 }, reason: "karting: the track is 200 m across, so the haze starts at 90 m, not the garden's 30 m" },
  });
  const { renderer, release, isOwner, prof, scene, look } = area;
  const camera = new THREE.PerspectiveCamera(64, 1, 0.1, 400);
  const tex = (c: HTMLCanvasElement, rep?: [number, number]) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = prof.anisotropy; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; };
  const add = (g: any, m: any) => { const me = new THREE.Mesh(g, m); scene.add(me); return me; };

  const T = buildTrack();
  let R = startRace(opts.drivers, { laps: opts.laps ?? 3, seed: opts.seed ?? 7, T });
  if (opts.wait) R.count = Infinity;

  // ── the light and the sky ──
  // (the sky light, the sun and the haze are already in the scene: startArea3d)
  const skyC = look.sky ?? ["#3f78bf", "#9cc2e4", "#f4dcb4"];
  const sky = add(new THREE.SphereGeometry(300, 24, 12), new THREE.MeshBasicMaterial({ map: tex(skyCanvas(skyC[0], skyC[1], skyC[2])), side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
  sky.renderOrder = -1;
  // the ground is the house materials': scanned lawn (wide faint mown stripes), dark tarmac, red and white kerbs
  const { loadHouseMaterials, groundGeometry } = await import("../houseLook/materials");
  const mats = await loadHouseMaterials(THREE, { area: "karting", tier: area.tier, anisotropy: prof.anisotropy, photos: ["lawn"] });
  const grass = add(groundGeometry(THREE, 500, 500, { tones: 0.07, cell: 10, stripe: 8, stripeK: 0.2 }), mats.lawn({ tones: true }));
  grass.rotation.x = -Math.PI / 2;

  // ── the track: one ribbon (tarmac), the kerbs, the edge lines, the chequered line ──
  const ribbon = (w0: number, w1: number, y: number) => {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= T.n; i++) {
      const j = i % T.n, [lx, lz] = leftOf(T, j);
      pos.push(T.x[j] + lx * w0, y, T.z[j] + lz * w0, T.x[j] + lx * w1, y, T.z[j] + lz * w1);
      uv.push(w0, i * T.step, w1, i * T.step); // in metres (the house materials' rule)
      if (i < T.n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  add(ribbon(-TRACK_W2, TRACK_W2, 0.02), Object.assign(mats.tarmacRoad(), { side: THREE.DoubleSide }));
  // the dark rubber the karts lay down the middle of the track (the racing line)
  add(ribbon(-1.5, 1.5, 0.024), mats.rubberLine(3));
  // the run-off (lighter grass worn) is the lawn itself; kerbs: red and white blocks, 1 m each
  const kerbM = mats.kerb();
  for (const s of [-1, 1]) add(ribbon(s * TRACK_W2, s * (TRACK_W2 + 0.7), 0.03), kerbM);
  const lineM = new THREE.MeshBasicMaterial({ color: "#f2f2ee", side: THREE.DoubleSide });
  for (const s of [-1, 1]) add(ribbon(s * (TRACK_W2 - 0.25), s * (TRACK_W2 - 0.12), 0.035), lineM);
  {
    const [cc, cg] = cv(64, 16); for (let x = 0; x < 8; x++) for (let y = 0; y < 2; y++) { cg.fillStyle = (x + y) % 2 ? "#111" : "#f4f4f0"; cg.fillRect(x * 8, y * 8, 8, 8); }
    const i0 = 0, [lx, lz] = leftOf(T, i0);
    const g = new THREE.PlaneGeometry(TRACK_W2 * 2, 1.4); g.rotateX(-Math.PI / 2);
    const m = add(g, new THREE.MeshBasicMaterial({ map: tex(cc) }));
    m.position.set(T.x[i0], 0.04, T.z[i0]); m.rotation.y = Math.atan2(lx, lz);
  }

  // ── the tyre walls (stacks of black tyres, every 1.6 m, both sides), one draw ──
  const P = painter(THREE, mergeGeometries), S = painter(THREE, mergeGeometries);
  const wall = TRACK_W2 + GRASS + 0.55;
  for (let i = 0; i < T.n; i += Math.max(1, Math.round(1.6 / T.step))) {
    const [lx, lz] = leftOf(T, i);
    for (const s of [-1, 1]) {
      const x = T.x[i] + lx * s * wall, z = T.z[i] + lz * s * wall;
      // not where the other side of the loop is nearby (the infield's tyres would sit on the track)
      let clash = false;
      for (let j = 0; j < T.n; j += 3) { if (Math.abs(j - i) < 12 || Math.abs(j - i) > T.n - 12) continue; if (Math.hypot(T.x[j] - x, T.z[j] - z) < TRACK_W2 + 1.2) { clash = true; break; } }
      if (clash) continue;
      const c = (i / 2) % 7 === 0 ? "#f4f4f0" : "#1b1c1f";
      P.cyl(0.36, 0.36, 0.26, c, x, 0.13, z, 0, 0, 0, 10); P.cyl(0.36, 0.36, 0.26, "#1b1c1f", x, 0.4, z, 0, 0, 0, 10);
    }
  }
  // ── the gantry over the line, the pit garage, the café, the trees ──
  {
    const i0 = 0, [lx, lz] = leftOf(T, i0), yaw = Math.atan2(T.tx[i0], T.tz[i0]);
    for (const s of [-1, 1]) S.box(0.3, 4.6, 0.3, "#3a3d44", T.x[i0] + lx * s * (TRACK_W2 + 1.2), 2.3, T.z[i0] + lz * s * (TRACK_W2 + 1.2));
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(TRACK_W2 * 2 + 2.4, 1.1), new THREE.MeshBasicMaterial({ map: tex(signCanvasOf(opts.banner ?? "KART TRACK", [], { band: "#d8322c", w: 1024, h: 160 })), side: THREE.DoubleSide, toneMapped: false }));
    banner.position.set(T.x[i0], 4.3, T.z[i0]); banner.rotation.y = yaw; scene.add(banner);
    // the garage along the outside of the start straight
    const gx = T.x[i0] - lx * (wall + 6), gz = T.z[i0] - lz * (wall + 6);
    const bld = new THREE.Mesh(new THREE.BoxGeometry(22, 4.2, 7), new THREE.MeshStandardMaterial({ color: "#d9d6cf", roughness: 0.85 }));
    bld.position.set(gx, 2.1, gz); bld.rotation.y = yaw; scene.add(bld);
    for (let k = -2; k <= 2; k++) {
      const dx = T.tx[i0] * k * 4.2, dz = T.tz[i0] * k * 4.2;
      P.box(0.05, 3.0, 3.2, k % 2 ? "#3c5a7a" : "#2f4a68", gx + dx + lx * 3.52, 1.5, gz + dz + lz * 3.52, 0, yaw + Math.PI / 2);
    }
    P.box(0.2, 0.5, 22.4, "#d8322c", gx + lx * 3.6, 3.9, gz + lz * 3.6, 0, yaw);
  }
  for (let k = 0; k < 26; k++) {
    const a = (k / 26) * Math.PI * 2, r = 70 + ((k * 37) % 20);
    const x = Math.cos(a) * r, z = Math.sin(a) * r - 10;
    P.cyl(0.25, 0.35, 3.6, "#5a4632", x, 1.8, z, 0, 0, 0, 8);
    P.ball(2.4 + (k % 3) * 0.4, shadeOf("#3f6e34", 0.85 + (k % 4) * 0.05), x, 4.8, z, 9);
  }
  const pm = P.merged(); if (pm) add(pm, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }));
  const sm = S.merged(); if (sm) add(sm, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.7 }));

  // ── the karts: a low chassis, bumpers, the engine, four wheels, the driver in his helmet ──
  const blobM = new THREE.MeshBasicMaterial({ color: "#000", transparent: true, opacity: 0.32, depthWrite: false });
  const karts = R.karts.map((k) => {
    const g = new THREE.Group();
    const KP = painter(THREE, mergeGeometries);
    const col = k.d.colour;
    KP.box(1.05, 0.08, 1.75, "#2a2d33", 0, 0.16, 0);
    KP.box(1.15, 0.14, 0.18, col, 0, 0.2, 0.98); KP.box(0.9, 0.22, 0.5, col, 0, 0.26, 0.7, -0.2);
    KP.box(1.15, 0.12, 0.16, "#1b1c1f", 0, 0.2, -0.95);
    for (const s of [-1, 1]) KP.box(0.12, 0.16, 0.9, col, s * 0.56, 0.22, 0);
    KP.box(0.38, 0.28, 0.32, "#8d949b", 0.28, 0.3, -0.62);
    KP.box(0.46, 0.5, 0.12, "#16181c", 0, 0.42, -0.32, 0.25); KP.box(0.46, 0.08, 0.42, "#16181c", 0, 0.22, -0.12);
    // the driver: race suit in his colour, arms to the wheel, the helmet and its visor
    KP.box(0.42, 0.46, 0.26, shadeOf(col, 0.75), 0, 0.58, -0.18, -0.15);
    for (const s of [-1, 1]) { KP.box(0.1, 0.1, 0.42, shadeOf(col, 0.75), s * 0.2, 0.6, 0.06, 0.35); KP.box(0.12, 0.12, 0.5, "#2a2d33", s * 0.16, 0.3, 0.38); }
    KP.ball(0.17, k.d.helmet, 0, 0.98, -0.12, 14);
    KP.box(0.24, 0.08, 0.06, "#111418", 0, 0.98, 0.04);
    KP.cyl(0.14, 0.14, 0.03, "#16181c", 0, 0.55, 0.32, 1.1, 0, 0, 14);
    g.add(new THREE.Mesh(KP.merged(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 })));
    const wheels: any[] = [];
    for (const [x, z, r] of [[-0.6, 0.62, 0.14], [0.6, 0.62, 0.14], [-0.62, -0.62, 0.16], [0.62, -0.62, 0.16]] as [number, number, number][]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.18, 14), new THREE.MeshStandardMaterial({ color: "#151619", roughness: 0.9 }));
      w.rotation.z = Math.PI / 2; const h = new THREE.Group(); h.position.set(x, r, z); h.add(w); g.add(h); wheels.push(h);
    }
    const b = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.1), blobM); b.rotation.x = -Math.PI / 2; b.position.y = 0.03; g.add(b);
    scene.add(g);
    return { k, g, wheels };
  });

  // ── the camera: behind your kart ──
  const me = karts.find((x) => x.k.d.you) ?? karts[0];
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
  let first = true;
  const resize = () => { const w = container.clientWidth || 1, h = container.clientHeight || 1; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 0.8 ? 68 : 55; camera.updateProjectionMatrix(); };
  resize();
  const ro = new ResizeObserver(resize); ro.observe(container);
  const place = () => {
    for (const x of karts) {
      const w = worldOf(T, x.k);
      x.g.position.set(w.x, 0, w.z); x.g.rotation.y = w.yaw;
      for (const wh of x.wheels) wh.rotation.x += x.k.v * 0.016 * 6;
    }
    const w = worldOf(T, me.k);
    const fx = Math.sin(w.yaw), fz = Math.cos(w.yaw);
    const garage = R.phase === "count" && !Number.isFinite(R.count);
    const back = garage ? 7.5 : 4.6, up = garage ? 3.6 : 2.1;
    const want = new THREE.Vector3(w.x - fx * back + (garage ? fz * 3 : 0), up, w.z - fz * back - (garage ? fx * 3 : 0));
    const look = new THREE.Vector3(w.x + fx * 6, 0.6, w.z + fz * 6);
    if (first) { camPos.copy(want); camLook.copy(look); first = false; } else { camPos.lerp(want, 0.16); camLook.lerp(look, 0.22); }
    camera.position.copy(camPos); camera.lookAt(camLook);
  };

  let steer = 0, doneSent = false, hudT = 0, disposed = false;
  const hud = (): KartHud => {
    const o = orderOf(R);
    const meK = me.k;
    return { phase: R.phase, count: Number.isFinite(R.count) ? R.count : 99, lap: Math.max(1, Math.min(R.laps, meK.lap + 1)), laps: R.laps, place: o.indexOf(meK) + 1, of: o.length, t: Math.max(0, R.t - 3.2), order: o.map((k) => ({ name: k.d.name, you: !!k.d.you })) };
  };
  const step = (dt: number) => {
    const u = opts.bot != null ? botSteer(R, opts.bot) : steer;
    stepRace(R, dt, u);
    place();
    hudT -= dt;
    if (hudT <= 0) { hudT = 0.1; cb.onHud(hud()); }
    if (R.phase === "done" && !doneSent) { doneSent = true; cb.onHud(hud()); cb.onDone(resultOf(R)); }
  };
  let last = performance.now(), filming = false;
  const loop = () => {
    if (filming || disposed) return;
    const now = performance.now();
    let dt = Math.min(0.1, (now - last) / 1000); last = now;
    while (dt > 1e-4) { const h = Math.min(1 / 60, dt); step(h); dt -= h; }
    area.frame(now);
    area.render(scene, camera);
  };
  place();
  await area.compile(scene, camera);
  if (isOwner()) renderer.setAnimationLoop(loop);
  let simT = 0;
  const unpublish = publishFrameStep({
    duration: 90,
    seek: (t: number) => { if (!filming) { filming = true; renderer.setAnimationLoop(null); } while (simT + 1 / 120 < t) { step(1 / 60); simT += 1 / 60; } area.render(scene, camera); },
  });
  const ctrl: KartController = {
    steer: (v) => { steer = Math.max(-1, Math.min(1, v)); },
    start: () => { if (!Number.isFinite(R.count)) R.count = 3.2; },
    quit: () => resultOf(R, true),
    race: () => R,
    dispose: () => {
      disposed = true; unpublish();
      if (isOwner()) renderer.setAnimationLoop(null);
      ro.disconnect();
      area.dispose();
      release(scene);
      if ((window as any).__kart === ctrl) delete (window as any).__kart;
    },
  };
  (window as any).__kart = ctrl;
  void R; R = R as Race;
  return ctrl;
}

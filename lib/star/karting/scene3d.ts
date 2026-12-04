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
 * The drivers are the game's own people, sat in the karts (./driver3d.ts, 3 Dec 2026): the only download.
 * The kart is built round a 1.8 m man (KART_SEAT): people are never resized (RUL-3D-006). If the people
 * files do not load, the old box figure drives (boxDriver), so a race always starts.
 */
import { buildCrowd, crowdKitOn, type Crowd, type CrowdSpot } from "../crowd3d";
import { guardRand } from "../guardOfHonour";
import { toonHeadsFor } from "../people3d";
import type { Quality3d } from "../three3d/quality";
import { startArea3d } from "../houseLook/startArea3d";
import { publishFrameStep } from "../frameStep";
import { painter, shadeOf } from "../world3d/gymPlace";
import { signCanvasOf, cv } from "../world3d/storyPlaces/canvases";
import { loadKartCrew, type KartSeat, type KartCrew } from "./driver3d";
import type { FarBodies } from "../world3d/farBodies";
import { buildTrack, startRace, stepRace, orderOf, resultOf, worldOf, leftOf, botSteer, TRACK_W2, GRASS, type Driver, type Race, type KartOut } from "./sim";

export interface KartHud { phase: Race["phase"]; count: number; lap: number; laps: number; place: number; of: number; t: number; order: { name: string; you: boolean }[] }
export interface KartOpts { drivers: Driver[]; laps?: number; seed?: number; quality?: Quality3d; /** The gantry's words (your track: your name). */ banner?: string; /** Drive yourself with the bot (stills, the test page). */ bot?: number | null; /** Hold on the grid until start() (the track's garage view). */ wait?: boolean }
export interface KartCallbacks { onHud: (h: KartHud) => void; onDone: (r: KartOut) => void }
export interface KartController { steer: (v: number) => void; start: () => void; quit: () => KartOut; dispose: () => void; race: () => Race }

/**
 * Where the driver sits in the kart (metres, the kart's own frame). Set by eye from stills of a 1.8 m man:
 * hips low in the seat, legs out to the pedals either side of the steering column, hands on the rim above
 * and outside the knees. Read with ?kseat=hx,hy,hz,lean,fx,fy,fz,ax,ay,az on the test page to try others.
 */
export const KART_SEAT: KartSeat = { hips: [0, 0.3, -0.34], lean: 20, feet: [0.17, 0.28, 0.36], hands: [0.15, 0.7, 0.02] };
/** The steering wheel's middle (the rim is 14 cm out from it), between the hands. */
const WHEEL: [number, number, number] = [0, 0.69, 0.05];
/** Karts farther than this from the camera draw the coarse body (m). */
const FAR_DRIVER_M = 12;

function seatFromUrl(): KartSeat {
  if (typeof window === "undefined") return KART_SEAT;
  try {
    const v = new URLSearchParams(window.location.search).get("kseat")?.split(",").map(Number);
    if (v && v.length === 10 && v.every(Number.isFinite)) return { hips: [v[0], v[1], v[2]], lean: v[3], feet: [v[4], v[5], v[6]], hands: [v[7], v[8], v[9]] };
  } catch { /* the default */ }
  return KART_SEAT;
}

export async function startKartRace(container: HTMLElement, cb: KartCallbacks, opts: KartOpts): Promise<KartController> {
  const THREE: any = await import("three");
  const { mergeGeometries }: any = await import("three/examples/jsm/utils/BufferGeometryUtils.js");
  // the house look by day. Medium and High: the sun's shadow map (it follows your kart); Low: soft patches under
  // the karts and the trees. The one thing of its own: the haze starts further out, the track is 200 m across
  const area = await startArea3d(THREE, container, {
    area: "karting", lighting: "day", quality: opts.quality, wide: true,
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
  // the ground is the house materials': scanned lawn (wide faint mown stripes), dark tarmac, red and white kerbs
  const { loadHouseMaterials, groundGeometry } = await import("../houseLook/materials");
  const mats = await loadHouseMaterials(THREE, { area: "karting", tier: area.tier, anisotropy: prof.anisotropy, photos: ["lawn", "trees"] });
  // the sky, the trees and everything past the tyres are the HOUSE SCENERY's (lib/star/houseLook/scenery.ts)
  const { houseScenery, ringSpots, clumpSpots } = await import("../houseLook/scenery");
  const scn = houseScenery(THREE, scene, { area: "karting", tier: area.tier, look, sun: area.sun, mats, shadowMap: area.sun.castShadow, seed: 7 });
  scn.sky();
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
  // ── past the tyres (the house scenery): a timber fence round the site, the garden's low-poly trees outside it
  // and in the infield, grass tufts off the mown part, then rolling fields and a far tree line into the haze ──
  {
    const i0 = 0, [lx, lz] = leftOf(T, i0), gx = T.x[i0] - lx * (wall + 6), gz = T.z[i0] - lz * (wall + 6);
    /** How far a spot is from the middle of the track (metres). */
    const offTrack = (x: number, z: number) => { let d = 1e9; for (let j = 0; j < T.n; j += 2) d = Math.min(d, Math.hypot(T.x[j] - x, T.z[j] - z)); return d; };
    const built = (x: number, z: number) => offTrack(x, z) < wall + 4.5 || Math.hypot(x - gx, z - gz) < 17;
    const C: [number, number] = [6, -10];
    const rail: [number, number][] = [];
    for (let k = 0; k < 44; k++) { const a = (k / 44) * Math.PI * 2; rail.push([C[0] + Math.cos(a) * 66, C[1] + Math.sin(a) * 62]); }
    scn.fence(rail, { closed: true });
    scn.trees([
      ...ringSpots(7, 34, 70, 104, { centre: C }),
      ...clumpSpots(11, -60, 34, 5, 8, "lime"), ...clumpSpots(13, 72, -48, 6, 9, "pine"), ...clumpSpots(17, 60, 44, 4, 7, "oak"), ...clumpSpots(19, -66, -52, 5, 8, "poplar"),
      ...[...clumpSpots(23, 6, 8, 5, 9, "oak"), ...clumpSpots(29, -6, -30, 4, 8, "chestnut"), ...clumpSpots(31, 30, 8, 3, 6, "lime")].filter((s) => !built(s.x, s.z)),
    ], { seed: 7 });
    const bush: [number, number, number][] = [];
    for (let k = 0; k < 22; k++) { const a = (k / 22) * Math.PI * 2 + 0.07, x = C[0] + Math.cos(a) * 64, z = C[1] + Math.sin(a) * 60; if (k % 3 !== 1 && !built(x, z)) bush.push([x, z, 0.9 + (k % 4) * 0.2]); }
    scn.bushes(bush);
    scn.tufts({ n: 520, box: [-74, 86, -86, 66], skip: (x, z) => offTrack(x, z) < wall + 1.2 || Math.hypot(x - gx, z - gz) < 13, seed: 7 });
    scn.backdrop({ kind: "country", inner: 122, width: 130, centre: C });
    // the paddock and the walk to the fence (the HOUSE GROUND DETAIL, lib/star/houseLook/ground.ts)
    const { kartGround } = await import("../houseLook/areaGround");
    kartGround(THREE, scene, { tier: area.tier, mats, scn, at: [gx, gz] });
  }
  // ── SPECTATORS (lib/star/crowd3d, Dec 2026): people along the start straight behind the tyres, both sides, in
  // bright tops, cheering; cards baked from the game's own people (a real one or two by the line on High).
  // ?crowd=0: none (as before).
  let crowd: Crowd | null = null;
  if (crowdKitOn()) {
    const spots: CrowdSpot[] = [];
    const span = Math.round(34 / T.step), every = Math.max(1, Math.round(0.75 / T.step));
    let at = 0;
    for (let k = -span; k <= span; k += every) {
      const i = (k + T.n) % T.n, [lx, lz] = leftOf(T, i);
      for (const side of [-1, 1]) {
        // the garage side (left of the line, -1) has two rows; the infield one
        for (const row of side < 0 ? [0, 1] : [0]) {
          const j = guardRand(opts.seed ?? 7, at++, 601);
          if (j < 0.18) continue; // gaps: a crowd in clumps, not a wall
          const off = wall + 1.5 + row * 0.85 + (j - 0.5) * 0.25;
          const x = T.x[i] + lx * side * off + T.tx[i] * (row * 0.37), z = T.z[i] + lz * side * off + T.tz[i] * (row * 0.37);
          // not where the other side of the loop is close (the infield's people would stand on the track)
          let clash = false;
          for (let q = 0; q < T.n; q += 3) { if (Math.abs(q - i) < 12 || Math.abs(q - i) > T.n - 12) continue; if (Math.hypot(T.x[q] - x, T.z[q] - z) < TRACK_W2 + GRASS) { clash = true; break; } }
          if (clash) continue;
          spots.push({ x, y: 0, z, yaw: Math.atan2(-lx * side, -lz * side) + (guardRand(opts.seed ?? 7, at, 602) - 0.5) * 0.5, group: Math.floor(guardRand(opts.seed ?? 7, at, 603) * 4) });
        }
      }
    }
    try {
      crowd = await buildCrowd(THREE, renderer, {
        seed: opts.seed ?? 7, tier: area.tier, spots, dress: "fan", mood: "cheer",
        groups: [{ shirt: "#d8322c", trim: "#f4f4f0" }, { shirt: "#2f6fd6", trim: "#f4f4f0" }, { shirt: "#f2c230", trim: "#1b1c1f" }, { shirt: "#2e9e5b", trim: "#f4f4f0" }],
        focus: [T.x[0], 1, T.z[0]], near: { low: 0, medium: 2, high: 3 }[area.tier as "low" | "medium" | "high"], nearMenOnly: true,
        // the drivers' own heads only (each head is one more picture on the chip)
        heads: toonHeadsFor(R.karts.map((k) => (k.d.you ? { you: true } : { who: `kart-${k.d.id}` }))), newHeads: 0,
        light: 1.0, tint: "#fff6e8", nearCut: 2.0,
      });
      scene.add(crowd.root);
    } catch (e) { console.warn("karting: the spectators did not load", e); }
  }

  const pm = P.merged(); if (pm) add(pm, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }));
  const sm = S.merged(); if (sm) add(sm, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.7 }));

  // ── the karts: a low chassis, bumpers, the engine, four wheels, the driver in his helmet ──
  const seat = seatFromUrl();
  let crowdT = 0;
  let crew: KartCrew | null = null;
  // ?kdriver=box (test stills only): the old box figures, for a before picture
  const boxOnly = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("kdriver") === "box";
  if (!boxOnly) try { crew = await loadKartCrew(THREE, R.karts.map((k) => k.d), { outline: prof.outlines ? 0.006 : 0 }); } catch (e) { console.warn("karting: the drivers did not load, box figures drive", e); }
  const karts = R.karts.map((k) => {
    const g = new THREE.Group();
    const KP = painter(THREE, mergeGeometries);
    const col = k.d.colour;
    KP.box(1.05, 0.08, 1.75, "#2a2d33", 0, 0.16, 0);
    KP.box(1.15, 0.14, 0.18, col, 0, 0.2, 0.98); KP.box(0.9, 0.22, 0.5, col, 0, 0.26, 0.7, -0.2);
    KP.box(1.15, 0.12, 0.16, "#1b1c1f", 0, 0.2, -0.95);
    for (const s of [-1, 1]) KP.box(0.12, 0.16, 0.9, col, s * 0.56, 0.22, 0);
    // the engine, behind his right shoulder and clear of his back
    KP.box(0.34, 0.26, 0.3, "#8d949b", 0.36, 0.3, -0.74);
    // the seat: a pan under him and a back behind him (he leans on it)
    const hz = seat.hips[2];
    KP.box(0.46, 0.06, 0.44, "#16181c", 0, 0.2, hz + 0.08);
    KP.box(0.46, 0.46, 0.06, "#16181c", 0, 0.42, hz - 0.2, 0.3);
    for (const s of [-1, 1]) KP.box(0.05, 0.16, 0.36, "#16181c", s * 0.24, 0.27, hz + 0.02);
    // the steering column from the floor up to the wheel, between his knees; the wheel faces him
    KP.cyl(0.018, 0.018, 0.66, "#3a3d44", 0, (WHEEL[1] + 0.2) / 2, (WHEEL[2] + 0.5) / 2, -Math.atan2(0.5 - WHEEL[2], WHEEL[1] - 0.2), 0, 0, 6);
    // a rim, a hub and a bar across (a solid disc caught the sky at a slant and drew as a pale plate)
    const wt = -Math.atan2(0.5 - WHEEL[2], WHEEL[1] - 0.2);
    KP.ring(0.135, 0.016, "#16181c", WHEEL[0], WHEEL[1], WHEEL[2], wt - Math.PI / 2);
    KP.cyl(0.035, 0.035, 0.04, "#2a2d33", WHEEL[0], WHEEL[1], WHEEL[2], wt, 0, 0, 10);
    KP.box(0.26, 0.012, 0.03, "#16181c", WHEEL[0], WHEEL[1], WHEEL[2], wt);
    // the pedals
    for (const s of [-1, 1]) KP.box(0.08, 0.14, 0.02, "#8d949b", s * seat.feet[0], seat.feet[1] - 0.05, seat.feet[2] + 0.14, -0.5);
    if (crew) g.add(crew.seat(k.d, seat));
    else {
      // the old box figure (the people files did not load)
      KP.box(0.42, 0.46, 0.26, shadeOf(col, 0.75), 0, 0.58, hz + 0.02, -0.15);
      for (const s of [-1, 1]) KP.box(0.12, 0.12, 0.6, shadeOf(col, 0.75), s * 0.16, 0.34, hz + 0.45);
      KP.ball(0.17, k.d.helmet, 0, 0.98, hz + 0.02, 14);
      KP.box(0.24, 0.08, 0.06, "#111418", 0, 0.98, hz + 0.18);
    }
    g.add(new THREE.Mesh(KP.merged(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 })));
    const wheels: any[] = [];
    for (const [x, z, r] of [[-0.6, 0.62, 0.14], [0.6, 0.62, 0.14], [-0.62, -0.62, 0.16], [0.62, -0.62, 0.16]] as [number, number, number][]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.18, 14), new THREE.MeshStandardMaterial({ color: "#151619", roughness: 0.9 }));
      w.rotation.z = Math.PI / 2; const h = new THREE.Group(); h.position.set(x, r, z); h.add(w); g.add(h); wheels.push(h);
    }
    scene.add(g);
    return { k, g, wheels };
  });
  // ── shadows. Medium and High: the sun's map, kept round your kart (everything solid casts, the ground takes
  // it). Without a map (Low, or the governor's last rung): a soft patch under each kart, a little away from the sun ──
  const sun = area.sun, sunOff = sun.position.clone(), shift = scn.shadowShift();
  Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 1, far: 140 });
  scene.traverse((m: any) => { if (m.isMesh && !m.isInstancedMesh && m.material?.isMeshStandardMaterial) { m.receiveShadow = true; m.castShadow = !m.material.map; } });
  // the drivers: no shadow of their own below High (five skinned bodies in the shadow pass are a phone's frame)
  if (crew) for (const x of karts) x.g.traverse((m: any) => { if (m.isSkinnedMesh || m.userData?.helmet) m.castShadow = area.tier === "high"; });
  const shades = karts.map((x) => { const b = scn.blob(1.9, 2.7); scene.add(b); return { x, b }; });

  // far karts draw the coarse body (five full bodies are most of a phone's frame)
  const far: FarBodies | null = crew ? crew.far((d) => { const x = karts.find((q) => q.k.d === d)!; return [x.g.position.x, x.g.position.z]; }, FAR_DRIVER_M) : null;

  // ── the camera: behind your kart ──
  const me = karts.find((x) => x.k.d.you) ?? karts[0];
  /** Test stills only (?kcam=close|side|front|top): a camera round your own kart instead of the race camera. */
  const kcam = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("kcam") : null;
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
    for (const s of shades) { s.b.visible = !sun.castShadow; s.b.position.set(s.x.g.position.x + shift.x * 0.35, s.b.position.y, s.x.g.position.z + shift.z * 0.35); s.b.rotation.y = s.x.g.rotation.y; }
    const w = worldOf(T, me.k);
    sun.target.position.set(w.x, 0, w.z); sun.position.copy(sunOff).add(sun.target.position);
    const fx = Math.sin(w.yaw), fz = Math.cos(w.yaw);
    const garage = R.phase === "count" && !Number.isFinite(R.count);
    const back = garage ? 7.5 : 4.6, up = garage ? 3.6 : 2.1;
    const want = new THREE.Vector3(w.x - fx * back + (garage ? fz * 3 : 0), up, w.z - fz * back - (garage ? fx * 3 : 0));
    const look = new THREE.Vector3(w.x + fx * 6, 0.6, w.z + fz * 6);
    if (first) { camPos.copy(want); camLook.copy(look); first = false; } else { camPos.lerp(want, 0.16); camLook.lerp(look, 0.22); }
    camera.position.copy(camPos); camera.lookAt(camLook);
    if (kcam) {
      const rx = fz, rz = -fx; // the kart's right
      const [b, r, u] = kcam === "side" ? [0.1, 2.3, 0.75] : kcam === "front" ? [-2.4, 0, 0.9] : kcam === "top" ? [0.2, 0.01, 2.6] : [1.7, 1.5, 1.25];
      camera.position.set(w.x - fx * b + rx * r, u, w.z - fz * b + rz * r);
      camera.lookAt(w.x + fx * 0.05, 0.5, w.z + fz * 0.05);
    }
    far?.update(camera.position);
    crowd?.update(Math.max(0, R.t - crowdT), R.t, camera);
    crowdT = R.t;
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
      crew?.dispose();
      if (crowd) { scene.remove(crowd.root); crowd.dispose(); }
      area.dispose();
      release(scene);
      if ((window as any).__kart === ctrl) delete (window as any).__kart;
    },
  };
  (window as any).__kart = ctrl;
  void R; R = R as Race;
  return ctrl;
}

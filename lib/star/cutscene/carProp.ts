/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * YOUR CAR AS A CUT-SCENE PROP (the transition clips, 28 Nov 2026; lib/star/transitions/plan.ts).
 *
 * The very car the drive loads (drive3d/cars.ts carFile, rigged by drive3d/rig.ts with its paint
 * evened out, the light copy on a Low phone), turned to face +z with its middle on the ground at 0,
 * and its DRIVER'S DOOR CUT OUT on a hinge: every triangle of the body inside the door's box
 * (plan.ts CAR_FIT: from the front wheel's back edge to the B pillar, the cabin floor to the
 * window frame, on the right-hand, −x, side) goes into its own mesh whose origin is the hinge, so
 * the director swings it with a plain prop "place" (its yaw). The cut pieces fit each other: shut,
 * the car is the car. Behind the hole a dark cabin (floor, two seats, the dash, the far side), so
 * an open door shows the inside, never the sky; a small handle bar on the door for the hand.
 *
 * Both props ("car" and "car-door") of one car share ONE load (`carParts`), so they always match.
 * The measure (`window.__carFit`) is what scripts/transitions/measure-cars.mjs reads to keep
 * CAR_FIT true to the files.
 */
import { CAR_FIT, doorHandle, type CarFit } from "../transitions/plan";
import { carFile, DRIVE_CARS, type DriveCarId } from "../drive3d/cars";

export interface CarParts {
  body: any;
  door: any;
  fit: CarFit;
  /** Measured off the file: its box (car-local), the four wheel hubs, the roof's height over the seat. */
  measured: { min: number[]; max: number[]; wheels: number[][]; roofAtSeat: number | null; doorTris: number; tris: number; skinX: number };
}

const cache = new Map<string, Promise<CarParts>>();

/** One car's parts for this scene (the car and its door share it). `low`: the light copy, as the drive loads on Low. */
export function carParts(T: any, loader: any, id: DriveCarId, low: boolean, key: string): Promise<CarParts> {
  const k = `${key}|${id}|${low ? 1 : 0}`;
  let p = cache.get(k);
  if (!p) { p = buildParts(T, loader, id, low); cache.set(k, p); p.catch(() => cache.delete(k)); }
  return p;
}
/** Forget a scene's parts (its director is gone). */
export function dropCarParts(key: string) { for (const k of Array.from(cache.keys())) if (k.startsWith(`${key}|`)) cache.delete(k); }

async function buildParts(T: any, loader: any, id: DriveCarId, low: boolean): Promise<CarParts> {
  const { loadGltfCached } = await import("../three3d/perf");
  const { rigCar } = await import("../drive3d/rig");
  const { toCreasedNormals }: any = await import("three/examples/jsm/utils/BufferGeometryUtils.js");
  const g: any = await loadGltfCached(loader, carFile(id, low));
  const rig = rigCar(T, g.scene.clone(true), { creased: toCreasedNormals, paint: DRIVE_CARS[id].paint });
  const fit = CAR_FIT[id];
  // face +z: the front wheels ahead of the back ones
  const holder = new T.Group();
  holder.add(rig.root);
  const fw = rig.wheels.filter((w: any) => w.front).map((w: any) => w.node.position.z);
  const rw = rig.wheels.filter((w: any) => !w.front).map((w: any) => w.node.position.z);
  const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
  if (fw.length && rw.length && avg(fw) < avg(rw)) rig.root.rotation.y = Math.PI;
  holder.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(rig.tilt);
  // its middle over 0, its wheels on the ground (the rig's own frame already stands on y = 0)
  rig.root.position.x -= (box.min.x + box.max.x) / 2;
  rig.root.position.z -= (box.min.z + box.max.z) / 2;
  holder.updateMatrixWorld(true);
  const b2 = new T.Box3().setFromObject(rig.tilt);
  const wheels = rig.wheels.map((w: any) => { const v = new T.Vector3(); w.node.getWorldPosition(v); return [v.x, v.y, v.z]; });

  // ── cut the driver's door out ──
  const D = fit.door;
  const sideX = b2.min.x;
  // only the side's skin: the outer third of the half-width (the roof and the far side never come with the door)
  const inner = -fit.width / 2 * 0.66;
  void sideX;
  const doorGroup = new T.Group();
  const hinge = new T.Vector3(-fit.width / 2, 0, D.z0);
  const toHinge = new T.Matrix4().makeTranslation(-hinge.x, -hinge.y, -hinge.z);
  let doorTris = 0, tris = 0;
  /** The door's outer skin (car-local x, the most outward triangle middle below the window line): the side's true line. */
  let skinX = 0, skinTop = 0;
  const winLine = fit.height * 0.62;
  const meshes: any[] = [];
  rig.tilt.traverse((m: any) => { if (m.isMesh && m.name !== "arch-liner") meshes.push(m); });
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  for (const m of meshes) {
    const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry;
    const pos = geo.attributes.position;
    const n = pos.count / 3;
    tris += n;
    const keep: number[] = [], cut: number[] = [];
    for (let i = 0; i < n; i++) {
      a.fromBufferAttribute(pos, i * 3).applyMatrix4(m.matrixWorld);
      b.fromBufferAttribute(pos, i * 3 + 1).applyMatrix4(m.matrixWorld);
      c.fromBufferAttribute(pos, i * 3 + 2).applyMatrix4(m.matrixWorld);
      const cx = (a.x + b.x + c.x) / 3, cy = (a.y + b.y + c.y) / 3, cz = (a.z + b.z + c.z) / 3;
      const inDoor = cx < inner && cz <= D.z0 && cz >= D.z1 && cy >= D.y0 && cy <= D.y1;
      (inDoor ? cut : keep).push(i);
      if (inDoor && cy < winLine && cy > D.y0 + 0.1) skinX = Math.min(skinX, cx);
      if (inDoor && cy > D.y1 - 0.14 && cz < D.z0 - 0.3) skinTop = Math.min(skinTop, cx); // (not the mirror)
    }
    if (!cut.length) continue;
    doorTris += cut.length;
    const sub = (ids: number[]) => {
      const out = new T.BufferGeometry();
      for (const name of Object.keys(geo.attributes)) {
        const at = geo.attributes[name], sz = at.itemSize;
        const arr = new (at.array.constructor as any)(ids.length * 3 * sz);
        for (let j = 0; j < ids.length; j++) for (let v = 0; v < 3; v++) for (let q = 0; q < sz; q++) arr[(j * 3 + v) * sz + q] = at.getComponent ? at.getComponent(ids[j] * 3 + v, q) : at.array[(ids[j] * 3 + v) * sz + q];
        out.setAttribute(name, new T.BufferAttribute(arr, sz, at.normalized));
      }
      return out;
    };
    const dm = new T.Mesh(sub(cut), m.material);
    // the door piece where it was, in the hinge's frame
    dm.matrixAutoUpdate = false;
    dm.matrix.copy(toHinge).multiply(m.matrixWorld);
    dm.castShadow = true; dm.receiveShadow = true;
    doorGroup.add(dm);
    m.geometry = sub(keep);
  }

  // the handle: a short dark bar on the door's outside, and one inside
  const handleM = new T.MeshStandardMaterial({ color: "#1d2024", roughness: 0.45, metalness: 0.5 });
  const hl = doorHandle(fit);
  const hb = new T.Mesh(new T.BoxGeometry(0.03, 0.035, 0.17), handleM);
  hb.position.set(hl[0] - 0.005, hl[1], hl[2]);
  doorGroup.add(hb);
  // ── THE DOOR AS A DOOR (fix round, 28 Nov 2026: "a flat black plank with ragged edges") ──
  // Its outside is the car's own painted skin (the cut triangles keep the body's material). Its inside is a
  // door card in the car's paint, darker, with a dark armrest and the window's glass above it; and all round
  // its edge a dark rubber seal band that closes the cut (the ragged triangle ends sit under it), with the
  // same seal round the body's opening, so open or shut it reads as a car door, never a slab.
  const DL = D.z0 - D.z1;
  const hx = (x: number) => x - hinge.x;
  const sx = hx(skinX), st = hx(skinTop || skinX + 0.1);
  const winY = Math.min(D.y1 - 0.08, fit.height * 0.64);
  const [pr, pg, pb] = DRIVE_CARS[id].paint;
  const cardM = new T.MeshStandardMaterial({ color: new T.Color().setRGB(pr * 0.62, pg * 0.62, pb * 0.62, T.SRGBColorSpace), roughness: 0.6, metalness: 0.15 });
  const trimM = new T.MeshStandardMaterial({ color: "#121316", roughness: 0.85 });
  const glassM = new T.MeshStandardMaterial({ color: "#26323b", roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.55 });
  const dbox = (parent: any, w: number, h: number, d: number, x: number, y: number, z: number, m: any, rz = 0) => {
    const me = new T.Mesh(new T.BoxGeometry(w, h, d), m); me.position.set(x, y, z); me.rotation.z = rz; me.castShadow = true; me.receiveShadow = true; parent.add(me); return me;
  };
  // the door card (the inside), ~8 cm in from the skin, the whole door below the window
  dbox(doorGroup, 0.03, winY - D.y0 - 0.02, DL - 0.04, sx + 0.08, (D.y0 + winY) / 2, -DL / 2, cardM);
  dbox(doorGroup, 0.07, 0.05, DL * 0.55, sx + 0.11, winY - 0.18, -DL / 2 - 0.05, trimM); // the armrest
  dbox(doorGroup, 0.012, D.y1 - winY - 0.04, DL - 0.1, (sx + st) / 2 + 0.05, (winY + D.y1) / 2, -DL / 2, glassM); // the window
  // the seal band round the door's edge: bottom, front, back (slanting in with the window), top
  const seal = (parent: any, x0: number, xTop: number, zFront: number, zBack: number, grow: number, bottom = true) => {
    const t = 0.045 + grow, dep = Math.max(0.1, xTop - x0 + 0.12);
    if (bottom) dbox(parent, dep, t, (zFront - zBack) + 2 * grow, x0 + dep / 2 - 0.012, D.y0 + t / 2 - grow, (zFront + zBack) / 2, trimM);
    const h = D.y1 - D.y0 + 2 * grow, lean = Math.atan2(xTop - x0, D.y1 - D.y0);
    for (const z of [zFront - t / 2 + grow, zBack + t / 2 - grow]) dbox(parent, 0.1, h, t, (x0 + xTop) / 2 + 0.04, (D.y0 + D.y1) / 2, z, trimM, -lean);
    dbox(parent, 0.1, t, (zFront - zBack) + 2 * grow, xTop + 0.04, D.y1 - t / 2 + grow, (zFront + zBack) / 2, trimM);
  };
  seal(doorGroup, sx - 0.006, st - 0.006, 0, -DL, 0);
  // the opening's own seal in the body (a touch bigger, so the two never fight when shut)
  const rim = new T.Group(); rim.name = "door-rim";
  // (no band along the sill: your feet step over it, getting in and out)
  seal(rim, skinX + 0.004, (skinTop || skinX + 0.1) + 0.004, D.z0, D.z1, 0.012, false);
  holder.add(rim);

  // ── the cabin behind the hole: a floor, two seats, the dash, the far side, all inside the shell ──
  const cab = new T.Group(); cab.name = "cabin";
  const dark = new T.MeshStandardMaterial({ color: "#1b1d21", roughness: 0.95 });
  const seatM = new T.MeshStandardMaterial({ color: "#2a2b2f", roughness: 0.8 });
  const W = fit.width, L = D.z0 - D.z1;
  const add = (w: number, h: number, d: number, x: number, y: number, z: number, mt: any) => { const me = new T.Mesh(new T.BoxGeometry(w, h, d), mt); me.position.set(x, y, z); me.receiveShadow = true; cab.add(me); return me; };
  add(W * 0.78, 0.02, L * 1.25, 0, fit.floor - 0.01, (D.z0 + D.z1) / 2, dark);
  add(0.02, (D.y1 - D.y0) * 0.75, L * 1.2, W * 0.36, fit.floor + (D.y1 - D.y0) * 0.37, (D.z0 + D.z1) / 2, dark);
  add(W * 0.74, 0.32, 0.4, 0, fit.floor + 0.5, D.z0 + 0.1, dark);
  add(W * 0.74, (D.y1 - D.y0) * 0.75, 0.02, 0, fit.floor + (D.y1 - D.y0) * 0.37, D.z1 - 0.35, dark);
  for (const sx of [fit.seat[0], -fit.seat[0]]) {
    add(0.5, 0.12, 0.5, sx, fit.floor + SEAT_TOP - 0.06, fit.seat[2] - 0.05, seatM);
    const back = add(0.5, 0.62, 0.12, sx, fit.floor + SEAT_TOP + 0.3, fit.seat[2] - 0.34, seatM);
    back.rotation.x = -0.2;
  }
  cab.traverse((o: any) => { if (o.isMesh) o.userData.cameraPass = true; });
  holder.add(cab);

  // the roof's height over the driver's seat (the measure: your head must clear it)
  const ray = new T.Raycaster(new T.Vector3(fit.seat[0], 5, fit.seat[2]), new T.Vector3(0, -1, 0));
  const hits = ray.intersectObjects(meshes, false);
  const roofAtSeat = hits.length ? hits[0].point.y : null;
  rig.root.traverse((o: any) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const measured = { min: b2.min.toArray(), max: b2.max.toArray(), wheels, roofAtSeat, doorTris, tris, skinX };
  if (typeof window !== "undefined") ((window as any).__carFit ??= {})[id] = { ...measured, fit };
  return { body: holder, door: doorGroup, fit, measured };
}

/** The seat cushion's top over the cabin floor (m): where a seated man's hips rest. */
export const SEAT_TOP = 0.3;

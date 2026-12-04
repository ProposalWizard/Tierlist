/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE STADIUM AT NIGHT: an upper tier, a back wall and a roof over each stand, with a strip of lights under
 * the roof's front edge, for the floodlit ceremonies (the farewell's guard of honour, the standing ovation).
 * 3D audit fix 6 (Dec 2026): above the low terraces the top 40% of the picture was a black sky with a few
 * stars; now the roof line closes the bowl and its lights read as a stadium at night.
 *
 *     await stadiumNight(T, scene, { mats, sides: [{ axis: "z", at: -24, sign: -1, from: -30, to: 30, top: 5.5, depth: 12 }] });
 *
 * Cheap on purpose: every side's rake, wall and roof are one merged mesh in the house concrete (one draw),
 * and every light strip is one more (an unlit warm white, so it blooms on High). No new lights. No crowd
 * (the crowd kit is another job): the upper tier is empty concrete rows in the dark.
 */
import { boxGeometryM, type HouseMaterials } from "./materials";

export interface StandSide {
  /** "z": the stand runs along x at a fixed z; "x": along z at a fixed x. */
  axis: "x" | "z";
  /** Where its terraces start (the front row), on that axis. */
  at: number;
  /** Which way is outwards (away from the pitch). */
  sign: 1 | -1;
  /** Its extent along the other axis. */
  from: number;
  to: number;
  /** Height of the top terrace (m) and how deep the terraces go outwards from `at` (m). */
  top: number;
  depth: number;
}

export interface StadiumNightOptions {
  mats: HouseMaterials;
  sides: StandSide[];
  /** The upper tier's rise above the terraces (m). Default 7. */
  rise?: number;
  /** The concrete's colour (dark: a stand at night). Default "#2c3343". */
  colour?: string;
  /** The light strip's colour. Default warm white. */
  light?: string;
  /** The upper tier's seats (the home club's colour reads as a real ground). Default a dark blue. */
  seat?: string;
}

/** Rows of seats, 2 m across and one 0.8 m row high: a riser, the seat backs in the seat colour, 0.5 m apart. */
function seatCanvas(seat: string): HTMLCanvasElement {
  const c = document.createElement("canvas"); c.width = 128; c.height = 64;
  const g = c.getContext("2d")!;
  g.fillStyle = "#1b2029"; g.fillRect(0, 0, 128, 64);
  // the seat backs: the top half of the row; four seats across 2 m, a dark gap between
  g.fillStyle = seat;
  for (let k = 0; k < 4; k++) g.fillRect(k * 32 + 3, 6, 26, 30);
  // the step's lip, lighter
  g.fillStyle = "#3a4250"; g.fillRect(0, 54, 128, 4);
  // a night stand under floodlights: the colour a shade down, so it never outshines the pitch
  g.fillStyle = "rgba(8,10,16,0.28)"; g.fillRect(0, 0, 128, 64);
  return c;
}

export async function stadiumNight(T: any, scene: any, o: StadiumNightOptions): Promise<{ group: any; draws: number; triangles: number }> {
  const { mergeGeometries } = await import("three/examples/jsm/utils/BufferGeometryUtils.js");
  const rise = o.rise ?? 7;
  const solid: any[] = [], strips: any[] = [], rakes: any[] = [];
  const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), s1 = new T.Vector3(1, 1, 1), p = new T.Vector3();
  /** A box `len` along the stand, `h` high, `d` deep (outwards), its centre `out` metres outwards from `at` and `y` up, tilted `tilt` (radians, its outer edge up). */
  const put = (list: any[], sd: StandSide, len: number, h: number, d: number, out: number, y: number, tilt = 0) => {
    const g = sd.axis === "z" ? boxGeometryM(T, len, h, d) : boxGeometryM(T, d, h, len);
    const mid = (sd.from + sd.to) / 2, c = sd.at + sd.sign * out;
    if (sd.axis === "z") { e.set(-sd.sign * tilt, 0, 0); p.set(mid, y, c); } else { e.set(0, 0, sd.sign * tilt); p.set(c, y, mid); }
    m4.compose(p, q.setFromEuler(e), s1);
    g.applyMatrix4(m4);
    list.push(g);
  };
  for (const sd of o.sides) {
    const len = Math.abs(sd.to - sd.from) + 2;
    // the upper tier: a rake from the top terrace's back edge, up and out
    const run = rise * 1.15, tilt = Math.atan2(rise, run), slope = Math.hypot(rise, run);
    put(rakes, sd, len, 0.5, slope, sd.depth + run / 2, sd.top + rise / 2, tilt);
    // its front: a balcony wall over the terraces, the height of a man
    put(solid, sd, len, 1.2, 0.3, sd.depth + 0.15, sd.top + 0.4);
    // the back wall, from the ground to the roof
    const back = sd.depth + run + 0.4, roofY = sd.top + rise + 2.6;
    put(solid, sd, len, roofY, 0.5, back, roofY / 2);
    // the roof: from the back wall out over the upper tier and the top of the terraces, its front a touch up
    const front = sd.depth - 2.5, roofD = back - front;
    put(solid, sd, len, 0.35, roofD, front + roofD / 2, roofY, -0.05);
    // the fascia: a deeper band along the roof's front edge, and the lights under it
    put(solid, sd, len, 0.9, 0.3, front + 0.15, roofY - 0.1);
    put(strips, sd, len - 1, 0.16, 0.22, front + 0.45, roofY - 0.62);
  }
  const group = new T.Group();
  group.name = "stadium-night";
  const solidGeo = mergeGeometries(solid, false);
  for (const g of solid) g.dispose();
  const concrete = o.mats.concrete({ colour: o.colour ?? "#2c3343" });
  const shell = new T.Mesh(solidGeo, concrete);
  shell.receiveShadow = false; shell.castShadow = false;
  group.add(shell);
  // the upper tier: rows of seats (one more draw)
  const rakeGeo = mergeGeometries(rakes, false);
  for (const g of rakes) g.dispose();
  const seatMap = new T.CanvasTexture(seatCanvas(o.seat ?? "#26375a"));
  seatMap.colorSpace = T.SRGBColorSpace; seatMap.wrapS = seatMap.wrapT = T.RepeatWrapping; seatMap.repeat.set(1 / 2, 1 / 0.8); seatMap.anisotropy = 4;
  const rake = new T.Mesh(rakeGeo, new T.MeshStandardMaterial({ map: seatMap, roughness: 0.85, metalness: 0 }));
  group.add(rake);
  const stripGeo = mergeGeometries(strips, false);
  for (const g of strips) g.dispose();
  const strip = new T.Mesh(stripGeo, new T.MeshBasicMaterial({ color: new T.Color(o.light ?? "#fff4d6").multiplyScalar(1.6), toneMapped: false, fog: false }));
  group.add(strip);
  scene.add(group);
  const tris = (g: any) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  return { group, draws: 3, triangles: tris(solidGeo) + tris(rakeGeo) + tris(stripGeo) };
}

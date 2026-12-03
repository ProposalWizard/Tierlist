/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE STORY PLACES, the 3D (job N, 28 Nov 2026). The plan is ./plan.ts (sizes, solids, spots); this builds
 * each place code-built in the world kit's look, no new models, nothing to download: every still piece is
 * painted in vertex colours and joined into a few draws as the gym and the compound's rooms do
 * (gymPlace.ts painter: one matte, one metal, one lit, one glass), the pictures are canvases
 * (./canvases.ts). The floors, the walls and the ground are the HOUSE MATERIALS (lib/star/houseLook/materials.ts:
 * tile, plaster, carpet, parquet, lawn, tarmac, paving, brick), never a picture of this file's own; the only
 * downloads are their photo files (the scanned grass, the pavers, the parquet). Outdoors, the sky, the trees,
 * the hedges and everything past the place's edge are the HOUSE SCENERY (lib/star/houseLook/scenery.ts). The light is the kit's rule: one sky light, one sun (the only shadow), glow planes for
 * lamps, never a new realtime light (handbook: the governor).
 *
 * First versions (Harry, 28 Nov: "they might not be perfect but then we can pass over and perfect them").
 */
import { plantMesh, type PlantKind } from "../../home3d/plants";
import { glowCanvas } from "../../home3d/textures";
import { groundGeometry, stripedGround, wallGeometry, boxGeometryM, toneAgainst, type HouseMaterials, type PhotoKind } from "../../houseLook/materials";
import { houseScenery, rowSpots, type HouseScenery, type TreeKind } from "../../houseLook/scenery";
import { storyGround } from "../../houseLook/areaGround";
import type { Quality3d } from "../../three3d/quality";
import { painter, shadeOf } from "../gymPlace";
import { drawCrest } from "../compoundPlace";
import { seatObject, standObject, type SmartObject } from "../smartObject";
import {
  STORY_PLACES, KIT_ROOM, PHYSIO, CAFE, HOTEL, COACH, PARK, TUNNEL, CORNER, CAGE, MURAL, allSolids,
  type StoryPlaceId, type PlaceTime, type Solid,
} from "./plan";
import {
  chalkDoorCanvas, shelvesCanvas, signCanvasOf, anatomyCanvas, cafeMenuCanvas, outsideCanvas, tunnelWallCanvas,
  doorWordCanvas, meshCanvas, plaqueCanvasOf, muralCanvas, terraceCanvas, housesBackCanvas, woodCanvas, cv,
} from "./canvases";
import { buildLegendsRoom } from "./legendsRoom";

export interface PlaceEnv {
  THREE: any;
  scene: any;
  prof: { anisotropy: number; shadows: boolean };
  /** The quality tier (the house scenery draws fewer trees on Low). Default: from `prof.shadows`. */
  tier?: Quality3d;
  /** Your club's kit (the walls, the shirts on the shelves, the mural). */
  kit: { shirt: string; trim: string };
  club: string;
  /** The away ground's club and kit (the tunnel). */
  away?: { club: string; shirt: string; trim: string };
  mergeGeometries: (g: any[]) => any;
  RoundedBox?: any;
  /** You: your name (the chalk door, the mural, the plaque) and number. */
  you: { name: string; number: number; skin?: string };
  /** The career's unlocks (life/unlocks.ts ids): your name on the door, Den's visits. */
  has: ReadonlySet<string>;
  /** A story moment's time of day (else the place's own). */
  time?: PlaceTime;
  /** Your town's name (the mural's line). */
  town?: string;
  /** The house look's sky light and sun, already in the scene (lib/star/houseLook/startArea3d.ts), and its numbers. */
  light: { hemi: any; sun: any; look: import("../../houseLook/baseline").ResolvedLook };
  /** The house materials (lib/star/houseLook/materials.ts), loaded with storyPhotos(id). */
  mats: HouseMaterials;
}
/** The house materials' photo kinds a place uses (fetched before it is built: scene.ts). */
export function storyPhotos(id: StoryPlaceId): PhotoKind[] {
  switch (id) {
    // ("trees": the garden's leaf-card tree picture for the house scenery's trees, Medium and High)
    case "park-pitch": return ["lawn", "pitch", "trees"];
    case "cage-pitch": return ["pitch", "trees"];
    case "den-corner": return ["lawn", "paving", "trees"];
    case "town-mural": return ["paving", "lawn", "trees"];
    case "cafe": case "old-club-room": return ["boards"];
    case "hotel-room": case "team-coach": case "legends-lounge": return ["carpet"];
    default: return [];
  }
}
export interface PlaceOut {
  objects: SmartObject[];
  solids: Solid[];
  bounds: [number, number, number, number];
  you: { x: number; z: number; yaw: number };
  ceil: number;
  camBox: [number, number, number, number];
  sun: any;
  /** Each frame (the coach's motorway going past). */
  update: (dt: number) => void;
  /** A story moment changes the place: "name-on-door" (the kit room: your name goes on his door in chalk). */
  show: (what: string) => void;
  meshes: number;
  time: PlaceTime;
}

/** Build a story place into env.scene. */
export function buildStoryPlace(id: StoryPlaceId, env: PlaceEnv): PlaceOut {
  const { THREE, scene, prof, kit, mats } = env;
  const pl = STORY_PLACES[id];
  const time: PlaceTime = env.time ?? pl.time;
  // the light is the house look's (lib/star/houseLook): this file only places the sun for the room
  const { hemi, sun, look } = env.light;
  const Lt = { hemi: look.hemi.intensity, sunI: look.sun.intensity };
  const { W2, D2, H } = pl;
  let meshes = 0;
  const updates: ((dt: number) => void)[] = [];
  const shows: Record<string, () => void> = {};
  const tex = (c: HTMLCanvasElement, rep?: [number, number]) => {
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = prof.anisotropy;
    if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
    return t;
  };
  const mesh = (g: any, m: any, o: { cast?: boolean; receive?: boolean } = {}) => { const me = new THREE.Mesh(g, m); me.castShadow = !!o.cast; me.receiveShadow = o.receive ?? true; meshes++; scene.add(me); return me; };
  /** A picture on a wall: w × h, its middle at x,y,z, turned ry (0 faces south). */
  const pic = (c: HTMLCanvasElement | any, w: number, h: number, x: number, y: number, z: number, ry = 0, o: { lit?: boolean; alpha?: boolean; rough?: number } = {}) => {
    const map = c instanceof HTMLCanvasElement ? tex(c) : c;
    const m = o.lit ? new THREE.MeshBasicMaterial({ map, toneMapped: false, transparent: !!o.alpha }) : new THREE.MeshStandardMaterial({ map, roughness: o.rough ?? 0.75, transparent: !!o.alpha, alphaTest: o.alpha ? 0.3 : 0 });
    const p = mesh(new THREE.PlaneGeometry(w, h), m, { receive: !o.lit });
    p.position.set(x, y, z); p.rotation.y = ry;
    return p;
  };

  // ── light: one sky light, one sun ──
  const reach = Math.max(W2, D2);
  sun.position.set(pl.indoor ? -2.5 : -reach * 0.7, pl.indoor ? 6.5 : reach * 0.9 + (time === "evening" ? -reach * 0.35 : 0), pl.indoor ? D2 + 2.5 : reach * 0.6);
  sun.target.position.set(0.5, 0, -0.5);
  { const r = reach + 1; Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 0.5, far: reach * 4 + 12 }); }

  const P = painter(THREE, env.mergeGeometries); // matte
  const S = painter(THREE, env.mergeGeometries); // metal
  const L = painter(THREE, env.mergeGeometries); // lit
  const Gl = painter(THREE, env.mergeGeometries); // glass
  const soft = (w: number, h: number, d: number, c: string, x: number, y: number, z: number, r = 0.04, rx = 0, ry = 0, rz = 0) => {
    if (!env.RoundedBox) { P.box(w, h, d, c, x, y, z, rx, ry, rz); return; }
    P.geo(new env.RoundedBox(w, h, d, 2, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3)), c, x, y, z, rx, ry, rz);
  };
  const glows: any[] = [];
  const glow = (x: number, z: number, w: number, dd: number) => { const g = new THREE.PlaneGeometry(w, dd); g.applyMatrix4(new THREE.Matrix4().makeRotationX(-Math.PI / 2)); g.applyMatrix4(new THREE.Matrix4().makeTranslation(x, 0.006, z)); glows.push(g); };
  const plants: [number, number, PlantKind, number][] = [];
  const objects: SmartObject[] = [];
  const shirt = kit.shirt, trim = kit.trim;
  const dark = "#26282d";

  // ── an indoor room: floor, walls (the door's gap), ceiling, skirting, ceiling lights ──
  const room = (o: RoomOpts) => {
    // the floor: a house material by kind, in the room's own colour when it names one
    const fm = o.floor === "carpet" ? mats.carpet({ colour: o.floorColour })
      : o.floor === "boards" ? mats.boards({ colour: o.floorColour ?? "#e3e6ea" })
      : o.floor === "oak" ? mats.boards({ colour: o.floorColour ?? "#b58a62" })
      : o.floor === "concrete" ? mats.concrete({ colour: o.floorColour })
      : mats.tile({ colour: o.floorColour ?? (o.floor === "stone" ? "#d8cdb9" : "#e2e7e6") });
    const floor = mesh(groundGeometry(THREE, W2 * 2, D2 * 2), fm);
    floor.rotation.x = -Math.PI / 2;
    // the walls: house plaster in the room's paint; each piece carries the wall's shade and a little unevenness
    const parts: any[] = [];
    const dado = o.dado ? { h: o.dado.h, k: toneAgainst(THREE, o.dado.colour, o.paint) } : undefined;
    const wall = (w: number, h: number, x: number, y: number, z: number, ry: number) => {
      if (w <= 0.001 || h <= 0.001) return;
      const along = Math.abs(Math.sin(ry)) > 0.5 ? z : x;
      const g = wallGeometry(THREE, w, h, { y0: y - h / 2, roomH: H, u0: along, dado, seed: Math.round(ry * 10) + 40 });
      g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(1, 1, 1)));
      parts.push(g);
    };
    const skirtC = o.skirt ?? "#3a3631";
    /** The skirting board (and the dado's rail) along a piece of wall. */
    const trim = (w: number, x: number, z: number, ry: number) => {
      if (w <= 0.001) return;
      P.box(w, 0.11, 0.014, skirtC, x, 0.055, z, 0, ry);
      if (o.dado) P.box(w, 0.04, 0.02, o.dado.rail ?? "#f1f0ec", x, o.dado.h, z, 0, ry);
    };
    wall(W2 * 2, H, 0, H / 2, -D2, 0);
    wall(D2 * 2, H, -W2, H / 2, 0, Math.PI / 2);
    wall(D2 * 2, H, W2, H / 2, 0, -Math.PI / 2);
    const d = pl.door, dh = 2.2;
    if (d) {
      const a0 = -W2, a1 = d.x - d.w2, b0 = d.x + d.w2, b1 = W2;
      wall(a1 - a0, H, (a0 + a1) / 2, H / 2, D2, Math.PI);
      wall(b1 - b0, H, (b0 + b1) / 2, H / 2, D2, Math.PI);
      wall(d.w2 * 2, H - dh, d.x, dh + (H - dh) / 2, D2, Math.PI);
      trim(a1 - a0 - 0.08, (a0 + a1) / 2 - 0.04, D2 - 0.007, 0); trim(b1 - b0 - 0.08, (b0 + b1) / 2 + 0.04, D2 - 0.007, 0);
      for (const sx of [-1, 1]) P.box(0.08, dh, 0.16, dark, d.x + sx * (d.w2 + 0.04), dh / 2, D2 - 0.02);
      P.box(d.w2 * 2 + 0.16, 0.08, 0.16, dark, d.x, dh + 0.04, D2 - 0.02);
      // the corridor's light through the open door (never black)
      L.box(d.w2 * 2 + 1.2, dh + 0.4, 0.02, "#dcdad3", d.x, (dh + 0.4) / 2, D2 + 1.2);
      P.box(d.w2 * 2 + 1.2, 0.02, 1.2, "#b9b4a9", d.x, 0.002, D2 + 0.6);
      for (const sx of [-1, 1]) L.box(0.02, dh + 0.4, 1.2, "#cbc7bd", d.x + sx * (d.w2 + 0.6), (dh + 0.4) / 2, D2 + 0.6);
    } else { wall(W2 * 2, H, 0, H / 2, D2, Math.PI); trim(W2 * 2, 0, D2 - 0.007, 0); }
    mesh(env.mergeGeometries(parts), mats.plaster({ colour: o.paint, tones: true }));
    for (const g of parts) g.dispose();
    const cm = new THREE.MeshStandardMaterial({ color: o.ceil ?? "#efece6", emissive: new THREE.Color(o.ceil ?? "#efece6"), emissiveIntensity: 0.35, roughness: 0.95 });
    const ce = mesh(new THREE.PlaneGeometry(W2 * 2, D2 * 2), cm); ce.rotation.x = Math.PI / 2; ce.position.y = H;
    for (const [w, x, z, ry] of [[W2 * 2, 0, -D2 + 0.007, 0], [D2 * 2, -W2 + 0.007, 0, Math.PI / 2], [D2 * 2, W2 - 0.007, 0, Math.PI / 2]] as [number, number, number, number][]) trim(w, x, z, ry);
    for (const [x, z] of o.lights ?? []) {
      const lw = o.lightW ?? 1.0;
      P.box(lw + 0.08, 0.03, 0.34, "#d6d4cd", x, H - 0.015, z); L.box(lw, 0.02, 0.26, time === "night" ? "#ffe3b0" : "#f6f8fb", x, H - 0.03, z);
      glow(x, z, 2.4, 2.0);
    }
  };
  type XZs = [number, number][];
  type RoomOpts = {
    floor: "carpet" | "boards" | "oak" | "stone" | "marble" | "concrete";
    /** The floor's own colour (a carpet's, a darker tile). */
    floorColour?: string;
    floorRough?: number;
    /** The walls' paint. */
    paint: string;
    /** A lower band of wall in another colour, with a rail (a treatment room, a corridor). */
    dado?: { h: number; colour: string; rail?: string };
    skirt?: string;
    ceil?: string; lights?: XZs; lightW?: number;
  };

  // ── an outdoor patch: the ground, then the house scenery: the sky, and past the place's edge a far row of
  // rooftops and trees (`inner`: metres from the middle where that starts) ──
  let scn: HouseScenery | null = null;
  const outdoor = (o: { ground: "lawn" | "tarmac" | "paving"; far?: "houses" | "hedge" | "none"; fog?: [number, number]; inner: number }): HouseScenery => {
    scn = houseScenery(THREE, scene, { area: `story-${id}`, tier: env.tier ?? (prof.shadows ? "high" : "low"), look, sun, mats, shadowMap: prof.shadows, seed: id.length });
    scn.sky();
    scn.backdrop({ kind: "town", inner: o.inner, width: 70 });
    // the haze is the house look's colour; a story place is bigger than the garden's lawn, so it starts further out
    if (scene.fog) { scene.fog.near = o.fog?.[0] ?? 40; scene.fog.far = o.fog?.[1] ?? 120; }
    const big = 140;
    // the ground is a house material; soft light and dark patches in the surface hide the picture repeating
    const gm = o.ground === "lawn" ? mats.lawn({ tones: true }) : o.ground === "paving" ? mats.paving({ tones: true }) : mats.tarmacYard({ tones: true });
    const g = mesh(groundGeometry(THREE, big, big, { tones: o.ground === "lawn" ? 0.07 : 0.05, cell: 5 }), gm);
    g.rotation.x = -Math.PI / 2;
    if (o.far === "houses") {
      const hb = tex(housesBackCanvas());
      for (const [x, z, ry] of [[0, -D2 - 8, 0], [-W2 - 8, 0, Math.PI / 2], [W2 + 8, 0, -Math.PI / 2], [0, D2 + 10, Math.PI]] as [number, number, number][]) {
        const p = pic(hb, (ry === 0 || ry === Math.PI ? W2 : D2) * 2 + 20, 7, x, 3.4, z, ry, { alpha: true });
        (p.material as any).fog = true;
      }
    }
    return scn;
  };

  // ═══════════════════════════════════════════════════════════════════════
  if (id === "kit-room") {
    room({ floor: "stone", paint: "#d9d2c2", ceil: "#ece7dc", lights: [[-1.6, -0.6], [1.6, -0.6], [0, 1.8]] });
    const K = KIT_ROOM;
    // the shelves of kit (west): the dark frame, the folded shirts as one picture
    const [sx0, sx1, sz0, sz1] = K.shelves;
    P.box(sx1 - sx0, 2.3, 0.05, "#4b3b2c", (sx0 + sx1) / 2, 1.15, sz0); P.box(sx1 - sx0, 2.3, 0.05, "#4b3b2c", (sx0 + sx1) / 2, 1.15, sz1);
    pic(shelvesCanvas(shirt, trim), sz1 - sz0, 2.2, sx1 - 0.02, 1.12, (sz0 + sz1) / 2, Math.PI / 2, { rough: 0.9 });
    P.box(sx1 - sx0, 0.04, sz1 - sz0, "#4b3b2c", (sx0 + sx1) / 2, 2.31, (sz0 + sz1) / 2);
    // the boot rack (north): a bench, a slatted shelf, a row of pegs, boots on the shelf and hanging by their laces
    const [rx0, rx1, rz0, rz1] = K.rack;
    P.box(rx1 - rx0, 0.06, rz1 - rz0, "#8a6a48", (rx0 + rx1) / 2, 0.45, (rz0 + rz1) / 2);
    for (const x of [rx0 + 0.1, (rx0 + rx1) / 2, rx1 - 0.1]) P.box(0.06, 0.45, rz1 - rz0 - 0.04, "#6e5640", x, 0.225, (rz0 + rz1) / 2);
    P.box(rx1 - rx0, 0.05, 0.3, "#8a6a48", (rx0 + rx1) / 2, 1.05, -D2 + 0.16);
    P.box(rx1 - rx0, 0.12, 0.03, "#6e5640", (rx0 + rx1) / 2, 1.6, -D2 + 0.02);
    const bootCols = ["#16181c", "#f2f2ee", shirt, "#f6c453", "#16181c", "#2f7dd1", "#16181c", "#e23b2e"];
    for (let i = 0; i < 14; i++) {
      const x = rx0 + 0.25 + i * ((rx1 - rx0 - 0.5) / 13), c = bootCols[i % bootCols.length];
      for (const dz of [-0.05, 0.06]) { P.box(0.1, 0.09, 0.26, c, x + dz * 0.6, 1.12, -D2 + 0.17); P.box(0.1, 0.015, 0.27, "#d8d4cb", x + dz * 0.6, 1.075, -D2 + 0.17); }
      S.cyl(0.012, 0.012, 0.08, "#9aa0a8", x, 1.6, -D2 + 0.06, Math.PI / 2);
      if (i % 3 === 0) { P.box(0.09, 0.24, 0.1, c, x, 1.4, -D2 + 0.1, 0.15); P.box(0.09, 0.24, 0.1, c, x + 0.08, 1.38, -D2 + 0.1, -0.1); }
    }
    // the washers (north-east), a basket on top
    const [wx0, wx1, wz0, wz1] = K.washers;
    for (const z of [wz0 + 0.3, wz1 - 0.3]) { P.box(wx1 - wx0, 0.85, 0.6, "#ecebe6", (wx0 + wx1) / 2, 0.425, z); S.ring(0.17, 0.03, "#9aa0a8", wx0 - 0.005, 0.47, z, 0, Math.PI / 2); Gl.cyl(0.16, 0.16, 0.01, "#7c8c99", wx0 - 0.01, 0.47, z, 0, 0, Math.PI / 2, 20); }
    P.box(0.5, 0.25, 0.4, "#c6a86d", (wx0 + wx1) / 2, 0.98, wz0 + 0.3);
    // the hook and his coat, his flask on the shelf
    S.cyl(0.015, 0.015, 0.1, "#9aa0a8", K.hook[0], 1.75, -D2 + 0.06, Math.PI / 2);
    soft(0.5, 0.95, 0.16, "#2d3a4b", K.hook[0], 1.3, -D2 + 0.12, 0.06);
    // the hamper (wicker), towels in it
    const [hx0, hx1, hz0, hz1] = K.hamper;
    P.box(hx1 - hx0, 0.6, hz1 - hz0, "#b08a55", (hx0 + hx1) / 2, 0.3, (hz0 + hz1) / 2);
    for (let k = 0; k < 5; k++) P.box(hx1 - hx0 - 0.1, 0.03, 0.02, "#8a6a40", (hx0 + hx1) / 2, 0.1 + k * 0.11, hz0 - 0.005);
    soft(hx1 - hx0 - 0.12, 0.12, hz1 - hz0 - 0.12, "#f2f2ee", (hx0 + hx1) / 2, 0.62, (hz0 + hz1) / 2, 0.05);
    // the table: a mug of tea, a roll of tape, a boot being cleaned, the brush
    const [tx0, tx1, tz0, tz1] = K.table, tx = (tx0 + tx1) / 2, tz = (tz0 + tz1) / 2;
    P.box(tx1 - tx0, 0.05, tz1 - tz0, "#9b7a55", tx, 0.78, tz);
    for (const [x, z] of [[tx0 + 0.06, tz0 + 0.06], [tx1 - 0.06, tz0 + 0.06], [tx0 + 0.06, tz1 - 0.06], [tx1 - 0.06, tz1 - 0.06]]) P.box(0.05, 0.76, 0.05, "#6e5640", x, 0.38, z);
    P.cyl(0.045, 0.04, 0.1, "#f2efe8", tx - 0.5, 0.86, tz + 0.1); P.cyl(0.035, 0.035, 0.01, "#6b4a2e", tx - 0.5, 0.905, tz + 0.1);
    P.cyl(0.06, 0.06, 0.05, "#f2f2ee", tx + 0.2, 0.83, tz - 0.12, 0, 0, 0, 16);
    P.box(0.11, 0.1, 0.3, "#16181c", tx + 0.5, 0.86, tz + 0.05, 0, 0.4); P.box(0.18, 0.04, 0.06, "#8a5a36", tx + 0.25, 0.83, tz + 0.15, 0, -0.3);
    // a bag of balls under the table
    for (let k = 0; k < 6; k++) P.ball(0.11, k % 2 ? "#f2f2ee" : "#e9e4da", tx - 0.3 + (k % 3) * 0.2, 0.11 + Math.floor(k / 3) * 0.18, tz - 0.05 + (k % 2) * 0.12, 10);
    // HIS DOOR on the east wall: green, the chalk, the frame, the brass handle
    const cd = K.chalkDoor;
    P.box(0.12, cd.h + 0.08, cd.w2 * 2 + 0.2, "#3a3631", W2 - 0.04, (cd.h + 0.08) / 2, cd.z);
    const you = env.has.has("kit-room-door") ? env.you.name : null;
    const door = pic(chalkDoorCanvas({ you, top: true }), cd.w2 * 2, cd.h, W2 - 0.105, cd.h / 2, cd.z, -Math.PI / 2, { rough: 0.85 });
    shows["name-on-door"] = () => { const m = door.material as any; m.map?.dispose?.(); m.map = tex(chalkDoorCanvas({ you: env.you.name, top: true })); m.needsUpdate = true; };
    S.cyl(0.03, 0.03, 0.05, "#b8923e", W2 - 0.13, 1.02, cd.z - cd.w2 + 0.12, 0, 0, Math.PI / 2, 10);
    P.box(0.04, 0.03, 0.12, "#f4f1ea", W2 - 0.12, 0.98, cd.z + cd.w2 - 0.1); // the stub of chalk on the ledge
    objects.push(standObject({ id: "chalk-door", kind: "door", label: "His door", front: [W2 - 0.85, cd.z], face: [W2, cd.z], verb: "Read the chalk", lines: you ? [`${env.you.name}: a hundred out of a hundred. In chalk, on his door.`] : ["Forty years of chalk. A hundred out of a hundred goes on the door."], pickR: 0.6, pickH: 2.1, who: "you" }));
    // a notice on the north wall: the rota
    pic(signCanvasOf("KIT ROOM", ["Boots out by 9", "Nothing on the floor", "Ask before you borrow"], { band: shirt }), 0.7, 0.52, -1.6, 1.95, -D2 + 0.012);
    plants.push([-3.2, 2.7, "snake", 0.9]);
  }

  // ═══════════════════════════════════════════════════════════════════════
  else if (id === "physio-room") {
    room({ floor: "marble", paint: "#e3e9e8", dado: { h: 1.05, colour: "#b5cdcd" }, skirt: "#8f9a9a", ceil: "#f2f4f4", lights: [[-1.4, -0.9], [1.6, -0.9], [-1.4, 1.6], [1.6, 1.6]] });
    const Ph = PHYSIO;
    // the treatment bed: the padded top in the club's colour, the steel legs, a paper roll at its head
    const bed = (b: Solid, top: number) => {
      const [x0, x1, z0, z1] = b, x = (x0 + x1) / 2, z = (z0 + z1) / 2;
      soft(x1 - x0, 0.1, z1 - z0, shadeOf(shirt, 0.7), x, top - 0.05, z, 0.04);
      P.box(x1 - x0 - 0.1, 0.03, z1 - z0 - 0.15, "#f4f3ef", x - 0.05, top + 0.005, z);
      for (const [lx, lz] of [[x0 + 0.1, z0 + 0.1], [x1 - 0.1, z0 + 0.1], [x0 + 0.1, z1 - 0.1], [x1 - 0.1, z1 - 0.1]]) S.cyl(0.025, 0.025, top - 0.1, "#b9bec4", lx, (top - 0.1) / 2, lz, 0, 0, 0, 8);
      S.box(x1 - x0 - 0.2, 0.03, 0.03, "#b9bec4", x, 0.2, z);
      P.cyl(0.07, 0.07, z1 - z0 - 0.1, "#f4f3ef", x0 + 0.08, top + 0.07, z, Math.PI / 2, 0, 0, 12);
    };
    bed(Ph.bed, Ph.bedTop); bed(Ph.bed2, Ph.bedTop);
    objects.push(seatObject({ id: "treatment-bed", label: "Treatment bed", at: [-1.0, -0.8], facing: 0, seats: 1, y: Ph.bedTop, front: 0.17, lines: ["Sit up on the bed."] }));
    // the ice bath: a round steel tub, the water, the steps
    const [ix0, ix1, iz0, iz1] = Ph.ice, ix = (ix0 + ix1) / 2, iz = (iz0 + iz1) / 2;
    S.cyl(0.55, 0.55, 0.8, "#c4cad0", ix, 0.4, iz, 0, 0, 0, 28);
    Gl.cyl(0.5, 0.5, 0.02, "#9fd8ef", ix, 0.7, iz, 0, 0, 0, 28);
    P.box(0.4, 0.2, 0.3, "#8d949b", ix - 0.6, 0.1, iz + 0.3);
    for (let k = 0; k < 6; k++) P.box(0.08, 0.06, 0.08, "#e8f6fc", ix - 0.2 + (k % 3) * 0.18, 0.73, iz - 0.1 + Math.floor(k / 3) * 0.2, 0.2 * k, 0.3 * k);
    // the wall bars (north)
    const [bx0, bx1] = Ph.bars;
    for (let x = bx0 + 0.05; x <= bx1; x += 0.5) P.box(0.06, 2.4, 0.06, "#b08a55", x, 1.2, -D2 + 0.12);
    for (let y = 0.25; y < 2.4; y += 0.22) P.cyl(0.02, 0.02, bx1 - bx0, "#c9a77a", (bx0 + bx1) / 2, y, -D2 + 0.12, 0, 0, Math.PI / 2, 8);
    // the sink and the shelves of tape, bottles and rollers (west)
    const [kx0, kx1, kz0, kz1] = Ph.sink;
    P.box(kx1 - kx0, 0.9, kz1 - kz0, "#eef0ee", (kx0 + kx1) / 2, 0.45, (kz0 + kz1) / 2);
    S.box(kx1 - kx0 - 0.04, 0.03, kz1 - kz0, "#c9cdd3", (kx0 + kx1) / 2, 0.915, (kz0 + kz1) / 2);
    S.box(0.3, 0.06, 0.4, "#b9bec4", kx0 + 0.25, 0.9, kz0 + 0.4);
    P.box(0.3, 0.03, kz1 - kz0, "#eef0ee", kx0 + 0.15, 1.55, (kz0 + kz1) / 2);
    const tapes = ["#f2f2ee", "#2f7dd1", "#e23b2e", "#1d1f24", "#f6c453", "#3fa34d"];
    for (let k = 0; k < 10; k++) P.cyl(0.04, 0.04, 0.05, tapes[k % tapes.length], kx0 + 0.15, 1.6, kz0 + 0.15 + k * 0.14, Math.PI / 2, 0, 0, 10);
    for (let k = 0; k < 4; k++) P.cyl(0.07, 0.07, 0.42, ["#2f7dd1", "#1d1f24", "#e23b2e", "#3fa34d"][k], -1.4 + k * 0.22, 0.07, 2.6, 0, 0, Math.PI / 2, 12);
    P.box(1.8, 0.012, 1.0, "#3a4a5a", -1.0, 0.006, 2.4);
    // the leg poster, the club's crest sticker on the bath
    pic(anatomyCanvas(), 0.75, 1.0, 0.3, 1.65, -D2 + 0.012);
    pic(signCanvasOf("RECOVERY", ["Ice: 10 minutes", "Water: 2 litres", "Sleep: 9 hours"], { band: shirt }), 0.8, 0.6, W2 - 0.012, 1.7, 0.7, -Math.PI / 2);
    plants.push([3.1, 2.7, "monstera", 1.1]);
  }

  // ═══════════════════════════════════════════════════════════════════════
  else if (id === "cafe") {
    room({ floor: "boards", paint: "#e8dcc4", ceil: "#efe7d8", lights: [[-1.8, -0.4], [1.8, -0.4], [0.4, 1.8]], lightW: 0.4 });
    const C = CAFE;
    // the shop front (south wall): the street through big windows (over the wall, slightly in)
    const street = outsideCanvas("street");
    pic(street, 4.6, 2.2, 1.6, 1.35, D2 - 0.02, Math.PI, { lit: true });
    for (const x of [-0.68, 1.6, 3.9]) P.box(0.08, 2.4, 0.1, "#2e3a33", x, 1.2, D2 - 0.06);
    P.box(4.7, 0.08, 0.12, "#2e3a33", 1.6, 2.45, D2 - 0.06); P.box(4.7, 0.25, 0.14, "#2e3a33", 1.6, 0.12, D2 - 0.06);
    Gl.box(4.6, 2.2, 0.01, "#d8ecf4", 1.6, 1.35, D2 - 0.08);
    // the counter: wood front, a steel top, the coffee machine, the cake stand under a dome, the till
    const [cx0, cx1, cz0, cz1] = C.counter, cx = (cx0 + cx1) / 2, cz = (cz0 + cz1) / 2;
    P.box(cx1 - cx0, C.counterTop - 0.04, cz1 - cz0, "#7a5636", cx, (C.counterTop - 0.04) / 2, cz);
    for (let x = cx0 + 0.1; x < cx1; x += 0.22) P.box(0.02, C.counterTop - 0.12, 0.01, "#5e4128", x, (C.counterTop - 0.04) / 2, cz1 + 0.005);
    S.box(cx1 - cx0 + 0.06, 0.04, cz1 - cz0 + 0.06, "#c9cdd3", cx, C.counterTop, cz);
    S.box(0.6, 0.45, 0.42, "#b9bec4", cx0 + 0.6, C.counterTop + 0.245, cz - 0.05); S.box(0.5, 0.06, 0.3, "#2a2d33", cx0 + 0.6, C.counterTop + 0.5, cz - 0.05);
    for (const dx of [-0.12, 0.12]) P.cyl(0.04, 0.035, 0.07, "#f2efe8", cx0 + 0.6 + dx, C.counterTop + 0.06, cz + 0.12);
    P.cyl(0.17, 0.17, 0.02, "#f2efe8", cx + 0.6, C.counterTop + 0.03, cz); Gl.ball(0.17, "#e8f2f6", cx + 0.6, C.counterTop + 0.1, cz, 14);
    P.cyl(0.12, 0.12, 0.1, "#8a4a2e", cx + 0.6, C.counterTop + 0.09, cz, 0, 0, 0, 14); P.cyl(0.12, 0.12, 0.02, "#f4e6d0", cx + 0.6, C.counterTop + 0.15, cz, 0, 0, 0, 14);
    S.box(0.3, 0.2, 0.25, "#2a2d33", cx1 - 0.4, C.counterTop + 0.12, cz);
    // the shelves behind: cups and the tins
    P.box(cx1 - cx0, 0.03, 0.25, "#7a5636", cx, 1.6, -D2 + 0.13);
    for (let k = 0; k < 14; k++) P.cyl(0.04, 0.035, 0.08, ["#f2efe8", "#2f7dd1", "#e23b2e", "#f6c453"][k % 4], cx0 + 0.2 + k * 0.3, 1.66, -D2 + 0.13);
    pic(cafeMenuCanvas("The Corner Café"), 2.6, 0.98, cx, 2.25, -D2 + 0.012);
    // the four round tables with two chairs each, a sugar pot and a sauce bottle on each
    C.tables.forEach(([x, z], i) => {
      P.cyl(C.tableR, C.tableR, 0.04, "#f1ece2", x, 0.74, z, 0, 0, 0, 24); S.cyl(0.03, 0.03, 0.72, "#2a2d33", x, 0.36, z, 0, 0, 0, 8); S.cyl(0.22, 0.22, 0.02, "#2a2d33", x, 0.01, z, 0, 0, 0, 16);
      P.cyl(0.035, 0.035, 0.08, "#e9e4da", x - 0.1, 0.8, z); P.cyl(0.025, 0.025, 0.14, i % 2 ? "#c0392b" : "#7a4a1e", x + 0.1, 0.83, z + 0.05, 0, 0, 0, 8);
      for (const s of [-1, 1]) {
        const ax = x + s * C.chairOff;
        P.box(0.42, 0.04, 0.42, "#8a6a48", ax, 0.46, z); for (const [lx, lz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) P.box(0.03, 0.46, 0.03, "#5e4128", ax + lx, 0.23, z + lz);
        P.box(0.04, 0.42, 0.4, "#8a6a48", ax + s * 0.2, 0.69, z);
        objects.push(seatObject({ id: `chair-${i}-${s < 0 ? "w" : "e"}`, label: "Chair", at: [ax, z], facing: s < 0 ? Math.PI / 2 : -Math.PI / 2, seats: 1, y: 0.48, front: 0.17, lines: ["Sit down."] }));
      }
    });
    plants.push([3.8, -2.9, "fiddle", 1.5], [-3.9, 2.9, "palm", 1.3]);
  }

  // ═══════════════════════════════════════════════════════════════════════
  else if (id === "hotel-room") {
    room({ floor: "carpet", floorColour: "#6d6577", paint: "#cfc6b8", ceil: "#e8e2d8", lights: [] });
    const Ho = HOTEL;
    // the window (north, between the beds): the city at night, the curtains half drawn
    pic(outsideCanvas(time === "night" ? "city-night" : "street"), 1.9, 1.5, -0.3, 1.55, -D2 + 0.015, 0, { lit: true });
    P.box(2.0, 0.06, 0.12, "#3a3631", -0.3, 2.33, -D2 + 0.06); P.box(2.0, 0.06, 0.16, "#e9e4da", -0.3, 0.78, -D2 + 0.08);
    for (const s of [-1, 1]) soft(0.5, 2.1, 0.08, "#5a4a6e", -0.3 + s * 1.15, 1.25, -D2 + 0.12, 0.03);
    // the two beds: headboards, white duvets with a runner, pillows; your kit bag on yours
    const bedOf = (b: Solid, seed: number) => {
      const [x0, x1, z0, z1] = b, x = (x0 + x1) / 2, z = (z0 + z1) / 2;
      P.box(x1 - x0, 0.3, z1 - z0, "#3a3631", x, 0.15, z);
      soft(x1 - x0 - 0.04, 0.22, z1 - z0 - 0.05, "#f4f3ef", x, Ho.bedTop - 0.1, z + 0.02, 0.06);
      soft(x1 - x0 + 0.02, 0.05, 0.5, "#6e5a86", x, Ho.bedTop + 0.02, z + 0.45, 0.02);
      for (const dx of [-0.32, 0.32]) soft(0.5, 0.14, 0.32, "#ffffff", x + dx * (x1 - x0) / 1.4, Ho.bedTop + 0.07, z0 + 0.28, 0.06);
      soft(x1 - x0 + 0.06, 1.1, 0.08, "#5a4a3e", x, 0.6, z0 + 0.04, 0.03);
      void seed;
    };
    bedOf(Ho.bedA, 1); bedOf(Ho.bedB, 2);
    objects.push(seatObject({ id: "bed-a", label: "Your bed", at: [-1.32, -2.3], facing: Math.PI / 2, seats: 1, y: Ho.bedTop, front: 0.17, lines: ["Sit on the edge of the bed."] }));
    objects.push(seatObject({ id: "bed-b", label: "His bed", at: [0.72, -2.3], facing: -Math.PI / 2, seats: 1, y: Ho.bedTop, front: 0.17, lines: ["Sit on the edge of the bed."] }));
    // the bedside table and its lamp (the room's only light at 2 am: a warm glow, no light of its own)
    const [nx0, nx1, nz0, nz1] = Ho.bedside, nx = (nx0 + nx1) / 2, nz = (nz0 + nz1) / 2;
    P.box(nx1 - nx0, 0.5, nz1 - nz0, "#5a4a3e", nx, 0.25, nz);
    P.cyl(0.07, 0.09, 0.28, "#d6cdbd", nx, 0.64, nz); L.cyl(0.16, 0.2, 0.22, "#ffe0a8", nx, 0.88, nz, 0, 0, 0, 16);
    glow(nx, nz + 0.9, 3.4, 3.0); glow(-1.8, -1.6, 2.6, 2.4); glow(1.2, -1.6, 2.6, 2.4);
    // the desk (east): the kettle, two cups, the TV over it, the room card
    const [dx0, dx1, dz0, dz1] = Ho.desk, dx = (dx0 + dx1) / 2, dz = (dz0 + dz1) / 2;
    P.box(dx1 - dx0, 0.04, dz1 - dz0, "#6e5640", dx, 0.74, dz); P.box(dx1 - dx0, 0.72, 0.04, "#5a4a3e", dx, 0.36, dz0 + 0.02); P.box(dx1 - dx0, 0.72, 0.04, "#5a4a3e", dx, 0.36, dz1 - 0.02);
    S.cyl(0.08, 0.09, 0.2, "#e8eaec", dx, 0.86, dz0 + 0.3, 0, 0, 0, 14); for (const k of [0, 1]) P.cyl(0.04, 0.035, 0.08, "#f2efe8", dx - 0.05, 0.8, dz0 + 0.6 + k * 0.14);
    S.box(0.04, 0.62, 1.05, "#16181c", W2 - 0.03, 1.55, dz); L.box(0.01, 0.56, 0.98, "#1a2a44", W2 - 0.055, 1.55, dz);
    // the armchair and your bag, the suitcase open on the floor
    const [ax0, ax1, az0, az1] = Ho.chair, ax = (ax0 + ax1) / 2, az = (az0 + az1) / 2;
    soft(ax1 - ax0, 0.42, az1 - az0, "#7a6a5a", ax, 0.21, az, 0.06); soft(0.16, 0.6, az1 - az0, "#7a6a5a", ax0 + 0.08, 0.5, az, 0.06); soft(ax1 - ax0, 0.6, 0.16, "#7a6a5a", ax, 0.5, az1 - 0.08, 0.06);
    const [cx0, cx1, cz0, cz1] = Ho.case;
    P.box(cx1 - cx0, 0.2, cz1 - cz0, "#1d2330", (cx0 + cx1) / 2, 0.1, (cz0 + cz1) / 2, 0, 0.2);
    soft(0.4, 0.12, 0.25, shirt, (cx0 + cx1) / 2, 0.24, (cz0 + cz1) / 2, 0.04, 0, 0.2);
    soft(0.5, 0.25, 0.3, "#16181c", -1.9, Ho.bedTop + 0.12, -1.75, 0.06);
    // the door's card and the do-not-disturb hanger
    pic(signCanvasOf("ROOM 412", ["Squad floor", "Breakfast 8:00"], { band: shirt, w: 256, h: 192 }), 0.3, 0.22, (pl.door?.x ?? 0) + 0.9, 1.5, D2 - 0.012, Math.PI);
  }

  // ═══════════════════════════════════════════════════════════════════════
  else if (id === "team-coach") {
    room({ floor: "carpet", floorColour: "#4b505c", paint: "#dad7d0", ceil: "#e6e4df", lights: [] });
    const Co = COACH;
    // the luggage racks along the top, a lit strip under each, the reading lights
    for (const s of [-1, 1]) {
      P.box(0.55, 0.05, D2 * 2 - 0.4, "#3a3d44", s * (W2 - 0.28), H - 0.45, -0.2);
      P.box(0.04, 0.2, D2 * 2 - 0.4, "#3a3d44", s * (W2 - 0.55), H - 0.36, -0.2);
      L.box(0.02, 0.02, D2 * 2 - 0.5, "#cfe2ff", s * (W2 - 0.56), H - 0.47, -0.2);
      for (const z of Co.rows) L.cyl(0.03, 0.03, 0.01, "#fff1d0", s * (W2 - 0.3), H - 0.48, z, 0, 0, 0, 8);
    }
    // the windows both sides: the motorway going past (its picture scrolls each frame)
    const vCanvas = outsideCanvas("verge");
    const vMap = tex(vCanvas, [2, 1]);
    for (const s of [-1, 1]) {
      const g = new THREE.PlaneGeometry(D2 * 2 - 1.0, 0.95);
      const w = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: vMap, toneMapped: false }));
      w.position.set(s * (W2 - 0.012), 1.35, -0.3); w.rotation.y = -s * Math.PI / 2;
      if (s > 0) w.scale.x = -1;
      scene.add(w); meshes++;
      for (let z = -D2 + 0.5; z < D2 - 0.6; z += 1.7) P.box(0.04, 1.0, 0.08, "#2a2d33", s * (W2 - 0.03), 1.35, z);
      P.box(0.05, 0.06, D2 * 2 - 1, "#2a2d33", s * (W2 - 0.03), 0.85, -0.3); P.box(0.05, 0.06, D2 * 2 - 1, "#2a2d33", s * (W2 - 0.03), 1.85, -0.3);
    }
    updates.push((dt) => { vMap.offset.x = (vMap.offset.x + dt * 0.18) % 1; });
    // the seats in pairs, the club's colour on the headrest covers; the table in the middle
    for (let ri = 0; ri < Co.rows.length; ri++) {
      const z = Co.rows[ri];
      for (const s of [-1, 1]) {
        for (let k = 0; k < Co.seatX.length; k++) {
          const sx = Co.seatX[k];
          const x = s * sx;
          soft(0.44, 0.12, 0.46, "#2f3540", x, Co.seatY - 0.04, z - 0.01, 0.04);
          soft(0.44, 0.72, 0.1, "#2f3540", x, Co.seatY + 0.34, z - 0.25, 0.04, -0.12);
          soft(0.36, 0.16, 0.03, shirt, x, Co.seatY + 0.62, z - 0.31, 0.01, -0.12);
          objects.push(seatObject({ id: `row-${ri}-${s < 0 ? "w" : "e"}${k ? "o" : ""}`, label: "Seat", at: [x, z], facing: 0, seats: 1, y: Co.seatY + 0.02, front: 0.17, lines: ["Sit down."] }));
        }
        P.box(0.94, Co.seatY - 0.1, 0.4, "#24282f", s * 0.85, (Co.seatY - 0.1) / 2, z - 0.05);
      }
    }
    for (const s of [-1, 1]) { P.box(0.8, 0.04, Co.table.z1 - Co.table.z0, "#c9c2b4", s * 0.85, 0.72, (Co.table.z0 + Co.table.z1) / 2); }
    // the cards on the table (the card school)
    for (let k = 0; k < 7; k++) P.box(0.06, 0.004, 0.09, k % 2 ? "#f4f1ea" : "#c0392b", -0.85 + (k - 3) * 0.08, 0.745, -0.82, 0, (k - 3) * 0.2);
    // the front: the driver's screen, the windscreen's motorway ahead, the door's steps
    P.box(W2 * 2, 1.0, 0.1, "#2a2d33", 0, 0.5, D2 - 1.9);
    pic(outsideCanvas("verge"), W2 * 2 - 0.1, 1.0, 0, 1.6, D2 - 0.02, Math.PI, { lit: true });
    P.box(0.4, 0.9, 0.5, "#2f3540", -0.85, 0.45, D2 - 1.4);
    pic(signCanvasOf(env.club.toUpperCase(), ["Team coach"], { band: shirt, w: 512, h: 160 }), 1.4, 0.26, 0, 2.0, D2 - 1.86, Math.PI);
    pic(signCanvasOf("PLEASE WEAR YOUR SEATBELT", [], { band: "#1d2330", w: 512, h: 96 }), 0.9, 0.17, 0, H - 0.25, D2 - 2.0, 0);
  }

  // ═══════════════════════════════════════════════════════════════════════
  else if (id === "away-tunnel") {
    const aw = env.away ?? { club: "Away Ground", shirt: "#1d4ea0", trim: "#ffffff" };
    room({ floor: "concrete", paint: "#e7e5df", ceil: "#dedbd3", lights: [[0, 3.6], [0, 0.6], [0, -2.4]], lightW: 1.4 });
    // their colours along both walls, their name, the padding near the top, the doors
    const wallT = tex(tunnelWallCanvas(aw.club, aw.shirt, aw.trim), [1, 1]);
    for (const s of [-1, 1]) {
      const p = pic(wallT, 9.6, 2.4, s * (W2 - 0.012), 1.2, 1.4, -s * Math.PI / 2);
      if (s > 0) p.scale.x = -1;
      soft(0.1, 1.9, 3.0, shadeOf(aw.shirt, 0.6), s * (W2 - 0.06), 1.05, -4.0, 0.04);
    }
    for (const d of TUNNEL.doors) {
      const x = d.side * (W2 - 0.03);
      P.box(0.06, 2.1, 1.0, "#3a3631", x, 1.05, d.z);
      P.box(0.03, 2.0, 0.9, d.word === "AWAY" ? "#d8d4cb" : shadeOf(aw.shirt, 0.8), x - d.side * 0.03, 1.0, d.z);
      pic(doorWordCanvas(d.word, d.word === "AWAY" ? "#1d1f24" : aw.shirt), 0.6, 0.22, x - d.side * 0.05, 1.75, d.z, -d.side * Math.PI / 2);
    }
    // the steps up (north) into the light: the pitch, the far stand, the noise
    for (let k = 0; k < 6; k++) P.box(W2 * 2, 0.16 * (k + 1), 0.32, "#bdb9b0", 0, 0.08 * (k + 1), TUNNEL.stepsZ - 0.16 - k * 0.3);
    for (const s of [-1, 1]) S.cyl(0.025, 0.025, 2.0, "#c9cdd3", s * (W2 - 0.15), 1.4, TUNNEL.stepsZ - 0.9, Math.PI / 2 - 0.5);
    // the far wall is the mouth: the pitch at night through it, bright
    pic(outsideCanvas("pitch-night", aw.shirt), W2 * 2, H, 0, H / 2, -D2 + 0.01, 0, { lit: true });
    glow(0, -4.6, W2 * 2, 2.4); glow(0, -2.6, W2 * 2, 2.0);
    // the badge on the wall, the sign over the mouth
    { const [c, g] = cv(256, 256); g.fillStyle = "rgba(0,0,0,0)"; g.fillRect(0, 0, 256, 256); drawCrest(g, 128, 128, 1.3, aw.shirt, aw.trim, aw.club); pic(c, 0.8, 0.8, -(W2 - 0.015), 1.8, -2.8, Math.PI / 2, { alpha: true }); }
    pic(signCanvasOf(`WELCOME TO ${aw.club.toUpperCase()}`, [], { band: aw.shirt, w: 1024, h: 128 }), 2.9, 0.36, 0, H - 0.3, TUNNEL.stepsZ + 0.2, 0);
    // the ceiling pipes
    for (const x of [-0.8, 0.6]) S.cyl(0.05, 0.05, D2 * 2, "#a7acb2", x, H - 0.12, 0, Math.PI / 2, 0, 0, 8);
  }

  // ═══════════════════════════════════════════════════════════════════════
  else if (id === "park-pitch") {
    const scn = outdoor({ ground: "lawn", far: "houses", fog: [30, 90], inner: 46 });
    const Pk = PARK, [px, pz] = Pk.P2;
    // the pitch itself: the house pitch grass, mown in stripes about 3.3 m wide, over the park's lawn
    { const pg = mesh(stripedGround(THREE, px * 2 + 3, pz * 2 + 3, { stripe: (px * 2 + 3) / 10, stripeK: 0.3, cell: 4 }), mats.pitch()); pg.rotation.x = -Math.PI / 2; pg.position.y = 0.004; }
    // the lines (faded), the worn goalmouths, the centre circle
    const lines: any[] = [];
    const line = (x0: number, z0: number, x1: number, z1: number) => { const len = Math.hypot(x1 - x0, z1 - z0); const g = new THREE.PlaneGeometry(0.1, len); g.applyMatrix4(new THREE.Matrix4().makeRotationX(-Math.PI / 2)); g.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.atan2(x1 - x0, z1 - z0))); g.applyMatrix4(new THREE.Matrix4().makeTranslation((x0 + x1) / 2, 0.012, (z0 + z1) / 2)); lines.push(g); };
    line(-px, -pz, px, -pz); line(-px, pz, px, pz); line(-px, -pz, -px, pz); line(px, -pz, px, pz); line(0, -pz, 0, pz);
    for (let k = 0; k < 24; k++) { const a0 = (k / 24) * Math.PI * 2, a1 = ((k + 1) / 24) * Math.PI * 2; line(Math.cos(a0) * 3, Math.sin(a0) * 3, Math.cos(a1) * 3, Math.sin(a1) * 3); }
    for (const s of [-1, 1]) { line(s * px, -4, s * (px - 4), -4); line(s * px, 4, s * (px - 4), 4); line(s * (px - 4), -4, s * (px - 4), 4); }
    mesh(env.mergeGeometries(lines), new THREE.MeshStandardMaterial({ color: "#f0f2ea", roughness: 0.9, transparent: true, opacity: 0.65 }), { receive: false });
    for (const g of lines) g.dispose();
    // bare earth, soft at its edge (the glow picture's fade is its shape)
    const worn = new THREE.MeshStandardMaterial({ map: tex(glowCanvas()), color: "#6f5d40", roughness: 1, transparent: true, opacity: 0.7, depthWrite: false });
    for (const s of [-1, 1]) { const w = mesh(new THREE.CircleGeometry(2.2, 20), worn); w.rotation.x = -Math.PI / 2; w.position.set(s * (px - 1.2), 0.008, 0); }
    // the goals: white posts, no nets
    for (const s of [-1, 1]) {
      for (const dz of [-Pk.goal2, Pk.goal2]) S.cyl(0.05, 0.05, Pk.goalH, "#f2f2ee", s * px, Pk.goalH / 2, dz, 0, 0, 0, 10);
      S.cyl(0.05, 0.05, Pk.goal2 * 2, "#f2f2ee", s * px, Pk.goalH, 0, Math.PI / 2, 0, 0, 10);
    }
    // the hedge round three sides, the path along the south, the bench and the bin, a lamp post, the trees
    // (the east and west hedges stop for a gate where the path goes through: two posts each side)
    const gateZ = 13.6, gap = 1.4;
    for (const [w, x, z, ry] of [[W2 * 2, 0, -D2 + 0.5, 0], ...[-1, 1].flatMap((s) => [[gateZ - gap + D2, s * (W2 - 0.5), (-D2 + gateZ - gap) / 2, Math.PI / 2], [D2 - gateZ - gap, s * (W2 - 0.5), (gateZ + gap + D2) / 2, Math.PI / 2]])] as [number, number, number, number][]) { const h = scn.hedge(w, 1.8, 1.0); h.position.set(x, 0.9, z); h.rotation.y = ry; }
    for (const s of [-1, 1]) for (const dz of [-gap + 0.08, gap - 0.08]) S.cyl(0.05, 0.05, 1.25, "#24382c", s * (W2 - 0.5), 0.62, gateZ + dz, 0, 0, 0, 8);
    // the path, the worn walks and the worn goalmouths: the house ground detail (houseLook/areaGround.ts)
    meshes += storyGround(THREE, scene, "park-pitch", { W2, D2, park: { P2: Pk.P2, goal2: Pk.goal2, bench: Pk.bench, bin: Pk.bin, pathZ: gateZ, gateZ } }, { tier: env.tier ?? (prof.shadows ? "high" : "low"), mats, scn }).draws;
    const [bx, bz] = Pk.bench;
    P.box(1.7, 0.05, 0.42, "#7a5636", bx, 0.45, bz); P.box(1.7, 0.4, 0.05, "#7a5636", bx, 0.72, bz + 0.2); for (const dx of [-0.75, 0.75]) S.box(0.05, 0.45, 0.42, "#2a2d33", bx + dx, 0.22, bz);
    S.cyl(0.22, 0.2, 0.75, "#2f5a3a", Pk.bin[0], 0.38, Pk.bin[1], 0, 0, 0, 12);
    S.cyl(0.06, 0.08, 5.0, "#3a3d44", 9, 2.5, 13.0, 0, 0, 0, 8); L.box(0.4, 0.15, 0.25, time === "night" || time === "evening" ? "#ffd99a" : "#e9ecef", 9, 4.95, 12.8);
    if (time === "night" || time === "evening") glow(9, 12.2, 6, 6);
    // the park's trees (the garden's low-poly ones), more of them over the hedge, and rough grass at the hedge's foot
    const kinds: TreeKind[] = ["oak", "lime", "chestnut", "oak", "poplar"];
    scn.trees(Pk.trees.map(([x, z], i) => ({ x, z, kind: kinds[i % kinds.length], h: 6.4 + ((i * 5) % 4) * 0.7 })), { seed: 3 });
    scn.trees([...rowSpots(5, -24, -21, 24, -21.5, 8, { jitter: 1.6 }), ...rowSpots(7, -27, -12, -27.5, 14, 9, { jitter: 1.4 }), ...rowSpots(9, 27, -13, 27.5, 13, 9, { jitter: 1.4 })], { seed: 5 });
    scn.tufts({ n: 170, box: [-W2 + 1.2, W2 - 1.2, -D2 + 1.2, 12.2], skip: (x, z) => Math.abs(x) < px + 2.5 && Math.abs(z) < pz + 2.5, seed: 3 });
    // a pile of jumpers on the touchline (somebody's coat for a post)
    for (let k = 0; k < 3; k++) soft(0.5, 0.08, 0.35, ["#2d3a4b", "#8a2b2b", "#3f6e34"][k], -1.2 + k * 0.12, 0.04 + k * 0.07, 10.4, 0.03, 0, k * 0.7);
    for (let k = 0; k < 2; k++) P.ball(0.11, "#f2f2ee", 1.2 + k * 0.5, 0.11, 10.2 - k * 0.3, 10);
  }

  // ═══════════════════════════════════════════════════════════════════════
  else if (id === "den-corner") {
    const scn = outdoor({ ground: "lawn", far: "none", fog: [25, 80], inner: 30 });
    const Cn = CORNER;
    // the garden's walls: brick on the north and the west, a fence on the east, the back of your house south
    const brick = mats.brick();
    for (const [w, x, z, ry] of [[W2 * 2, 0, -D2, 0], [D2 * 2, -W2, 0, Math.PI / 2]] as [number, number, number, number][]) { const b = mesh(boxGeometryM(THREE, w, 2.0, 0.25), brick, { cast: true }); b.position.set(x, 1.0, z); b.rotation.y = ry; }
    for (let z = -D2; z < D2; z += 1.8) { P.box(0.06, 1.8, 1.78, "#8a6a48", W2, 0.9, z + 0.9); P.box(0.1, 1.9, 0.1, "#6e5640", W2, 0.95, z); }
    const patio = mesh(groundGeometry(THREE, W2 * 2, 2.6), mats.paving());
    patio.rotation.x = -Math.PI / 2; patio.position.set(0, 0.008, D2 - 1.3);
    // the house's back wall beyond the patio, the back door, a window glowing
    { const h = mesh(boxGeometryM(THREE, W2 * 2, 6, 0.3), mats.brick({ colour: "#a4583c" })); h.position.set(0, 3, D2 + 0.15); }
    L.box(1.4, 1.0, 0.02, time === "night" || time === "evening" ? "#ffd99a" : "#cfe0ea", 2.4, 1.6, D2 - 0.01); P.box(1.5, 0.08, 0.1, "#f4f1ea", 2.4, 1.06, D2 - 0.04);
    P.box(0.95, 2.1, 0.06, "#2c4a6e", -2.0, 1.05, D2 - 0.03);
    // THE GOAL in the corner: a small frame, a net, and the tyre hung from the bar (his drill)
    const G = Cn.goal;
    for (const dx of [-G.w2, G.w2]) S.cyl(0.04, 0.04, G.h, "#f2f2ee", G.x + dx, G.h / 2, G.z, 0, 0, 0, 10);
    S.cyl(0.04, 0.04, G.w2 * 2, "#f2f2ee", G.x, G.h, G.z, 0, 0, Math.PI / 2, 10);
    for (const dx of [-G.w2, G.w2]) S.cyl(0.03, 0.03, 0.9, "#f2f2ee", G.x + dx, 0.03, G.z - 0.45, Math.PI / 2, 0, 0, 8);
    const net = new THREE.MeshStandardMaterial({ map: tex(meshCanvas(), [6, 3]), transparent: true, alphaTest: 0.25, side: THREE.DoubleSide, roughness: 0.9, color: "#f2f2ee" });
    { const back = mesh(new THREE.PlaneGeometry(G.w2 * 2, Math.hypot(G.h, 0.9)), net, { receive: false }); back.position.set(G.x, G.h / 2, G.z - 0.45); back.rotation.x = Math.atan2(0.9, G.h); }
    S.cyl(0.006, 0.006, 0.4, "#5a4a3e", G.x + 0.6, G.h - 0.2, G.z, 0, 0, 0, 4);
    P.ring(0.22, 0.07, "#1d1f24", G.x + 0.6, G.h - 0.52, G.z, 0, 0, 0);
    P.cyl(0.14, 0.11, 0.24, "#8d949b", G.x - 0.9, 0.12, G.z + 0.3, 0, 0, 0, 12); // the bucket (knock it over)
    // HIS BALL BAG and the cone
    const [bx, bz] = Cn.bag;
    for (let k = 0; k < 9; k++) P.ball(0.11, k % 3 ? "#f2f2ee" : "#e2dccf", bx + Math.cos(k * 1.7) * 0.14, 0.11 + Math.floor(k / 4) * 0.17, bz + Math.sin(k * 1.7) * 0.14, 10);
    const bagNet = new THREE.MeshStandardMaterial({ map: tex(meshCanvas(), [3, 2]), transparent: true, alphaTest: 0.25, side: THREE.DoubleSide, color: "#2d3a4b" });
    { const b = mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.6, 14, 1, true), bagNet, { receive: false }); b.position.set(bx, 0.3, bz); }
    P.cyl(0.02, 0.15, 0.3, "#f08b2a", Cn.cone[0], 0.15, Cn.cone[1], 0, 0, 0, 12);
    objects.push(standObject({ id: "ball-bag", kind: "spot", label: "His ball bag", front: [bx + 0.2, bz + 0.85], face: [bx, bz], verb: "Do his hundred", lines: ["Ten balls, ten rounds. His hundred, in your own garden."], pickR: 0.6, pickH: 1.0, who: "you" }));
    // the shed: its door has the chalk (the same green as his)
    const [sx0, sx1, sz0, sz1] = Cn.shed, sx = (sx0 + sx1) / 2, sz = (sz0 + sz1) / 2;
    P.box(sx1 - sx0, 2.1, sz1 - sz0, "#6e5640", sx, 1.05, sz);
    for (let x = sx0; x < sx1; x += 0.2) P.box(0.02, 2.1, 0.01, "#5a4632", x, 1.05, sz1 + 0.004);
    P.box(sx1 - sx0 + 0.3, 0.06, sz1 - sz0 + 0.3, "#3a3d44", sx, 2.25, sz, 0.12);
    pic(chalkDoorCanvas({ you: env.you.name, top: true, seed: 4 }), 0.8, 1.8, sx - 0.4, 0.95, sz1 + 0.012, 0, { rough: 0.85 });
    objects.push(standObject({ id: "shed-door", kind: "door", label: "The shed door", front: [sx - 0.4, sz1 + 0.8], face: [sx - 0.4, sz1], verb: "Read it", lines: ["A hundred out of a hundred, in chalk. He wrote it himself."], pickR: 0.6, pickH: 2.0, who: "you" }));
    // the bench, a flask on it; the plants along the walls
    const [nx, nz] = Cn.bench;
    P.box(0.42, 0.05, 1.7, "#7a5636", nx, 0.45, nz); P.box(0.05, 0.4, 1.7, "#7a5636", nx + 0.2, 0.72, nz); for (const dz of [-0.75, 0.75]) S.box(0.42, 0.45, 0.05, "#2a2d33", nx, 0.22, nz + dz);
    objects.push(seatObject({ id: "bench", label: "The bench", at: [nx, nz], facing: -Math.PI / 2, seats: 2, y: 0.47, front: 0.17, spacing: 0.7 }));
    S.cyl(0.05, 0.05, 0.28, "#2f5a3a", nx, 0.61, nz + 0.6, 0, 0, 0, 10);
    // the bushes along the north wall, the neighbours' trees over the walls, rough grass at the walls' foot
    scn.bushes(Array.from({ length: 7 }, (_, k): [number, number, number] => [-W2 + 0.8 + k * 1.6, -D2 + 0.65, 0.5 + (k % 3) * 0.12]));
    scn.trees([{ x: -11.5, z: -10, kind: "oak", h: 8.5 }, { x: -3, z: -12.5, kind: "lime", h: 9.5 }, { x: 5.5, z: -11.5, kind: "chestnut", h: 7.5 }, { x: 12.5, z: -7, kind: "poplar", h: 10.5 }, { x: 13, z: 2.5, kind: "oak", h: 8 }, { x: -12.5, z: 1.5, kind: "pine", h: 9 }, { x: -13, z: -4, kind: "lime", h: 7.5 }], { seed: 4 });
    scn.tufts({ n: 60, box: [-W2 + 0.3, W2 - 0.3, -D2 + 0.3, D2 - 2.8], skip: (x, z) => Math.abs(x) < W2 - 0.9 && z > -D2 + 1.3, seed: 6 });
    // the path to the shed, his worn line to the goal, the patio's edging, grime at the walls' foot (houseLook/areaGround.ts)
    meshes += storyGround(THREE, scene, "den-corner", { W2, D2, corner: { goal: Cn.goal, bag: Cn.bag, shed: Cn.shed, bench: Cn.bench, patioZ: D2 - 2.6 } }, { tier: env.tier ?? (prof.shadows ? "high" : "low"), mats, scn }).draws;
    if (time === "evening" || time === "night") { S.cyl(0.03, 0.04, 1.0, "#2a2d33", -W2 + 0.5, 0.5, 2.5, 0, 0, 0, 8); L.ball(0.08, "#ffd99a", -W2 + 0.5, 1.05, 2.5, 8); glow(-W2 + 1.2, 2.5, 3, 3); }
  }

  // ═══════════════════════════════════════════════════════════════════════
  else if (id === "cage-pitch") {
    const scn = outdoor({ ground: "tarmac", far: "houses", fog: [30, 100], inner: 42 });
    // street trees down each side of the yard, past its edge
    scn.trees([...rowSpots(3, -20.5, -9, -21, 12, 7, { jitter: 0.8, kinds: ["lime", "oak"] }), ...rowSpots(4, 20.5, -9, 21, 12, 7, { jitter: 0.8, kinds: ["oak", "lime"] })], { seed: 8 });
    const Cg = CAGE, [cx, cz] = Cg.C2;
    // the turf, the lines, the goals with nets
    // (an all-weather pitch: the house pitch grass, even, no mown stripes)
    const turf = mesh(groundGeometry(THREE, cx * 2, cz * 2, { tones: 0.03, cell: 2 }), mats.pitch({ colour: "#74c2a6" }));
    turf.rotation.x = -Math.PI / 2; turf.position.y = 0.01;
    const lines: any[] = [];
    const strip = (w: number, d: number, x: number, z: number) => { const g = new THREE.PlaneGeometry(w, d); g.applyMatrix4(new THREE.Matrix4().makeRotationX(-Math.PI / 2)); g.applyMatrix4(new THREE.Matrix4().makeTranslation(x, 0.016, z)); lines.push(g); };
    strip(0.08, cz * 2 - 0.6, 0, 0); strip(cx * 2 - 0.6, 0.08, 0, -cz + 0.3); strip(cx * 2 - 0.6, 0.08, 0, cz - 0.3); strip(0.08, cz * 2 - 0.6, -cx + 0.3, 0); strip(0.08, cz * 2 - 0.6, cx - 0.3, 0);
    for (let k = 0; k < 20; k++) { const a = (k / 20) * Math.PI * 2; strip(0.25, 0.08, Math.cos(a) * 1.8, Math.sin(a) * 1.8); }
    for (const s of [-1, 1]) { strip(0.08, 6, s * (cx - 3.3), 0); strip(3, 0.08, s * (cx - 1.8), -3); strip(3, 0.08, s * (cx - 1.8), 3); }
    mesh(env.mergeGeometries(lines), new THREE.MeshBasicMaterial({ color: "#f2f4ee", toneMapped: false }), { receive: false });
    for (const g of lines) g.dispose();
    const net = new THREE.MeshStandardMaterial({ map: tex(meshCanvas(), [4, 2]), transparent: true, alphaTest: 0.25, side: THREE.DoubleSide, color: "#f2f2ee" });
    for (const s of [-1, 1]) {
      const gx = s * (cx - 0.35);
      for (const dz of [-Cg.goal2, Cg.goal2]) S.cyl(0.04, 0.04, Cg.goalH, "#f2f2ee", gx, Cg.goalH / 2, dz, 0, 0, 0, 10);
      S.cyl(0.04, 0.04, Cg.goal2 * 2, "#f2f2ee", gx, Cg.goalH, 0, Math.PI / 2, 0, 0, 10);
      const b = mesh(new THREE.PlaneGeometry(Cg.goal2 * 2, Cg.goalH), net, { receive: false }); b.position.set(gx + s * 0.25, Cg.goalH / 2, 0); b.rotation.y = Math.PI / 2;
    }
    // the fence: green posts every 2.5 m, the mesh panels (see-through), a kick board along the foot
    const fenceH = 4.0;
    const fm = new THREE.MeshStandardMaterial({ map: tex(meshCanvas(), [10, 2]), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, color: "#3d5a45", roughness: 0.7 });
    const panel = (w: number, x: number, z: number, ry: number) => { const p = mesh(new THREE.PlaneGeometry(w, fenceH - 0.9), fm, { receive: false }); p.position.set(x, 0.9 + (fenceH - 0.9) / 2, z); p.rotation.y = ry; };
    panel(cx * 2, 0, -cz, 0); panel(cz * 2, -cx, 0, Math.PI / 2); panel(cz * 2, cx, 0, Math.PI / 2);
    panel(cx - Cg.gate2, -(cx + Cg.gate2) / 2, cz, 0); panel(cx - Cg.gate2, (cx + Cg.gate2) / 2, cz, 0);
    for (const [w, x, z, ry] of [[cx * 2, 0, -cz, 0], [cz * 2, -cx, 0, Math.PI / 2], [cz * 2, cx, 0, Math.PI / 2], [cx - Cg.gate2, -(cx + Cg.gate2) / 2, cz, 0], [cx - Cg.gate2, (cx + Cg.gate2) / 2, cz, 0]] as [number, number, number, number][]) P.box(w, 0.9, 0.06, "#3d5a45", x, 0.45, z, 0, ry);
    for (let x = -cx; x <= cx + 0.01; x += 2.5) for (const z of [-cz, cz]) { if (z > 0 && Math.abs(x) < Cg.gate2) continue; S.cyl(0.05, 0.05, fenceH, "#2f4a38", x, fenceH / 2, z, 0, 0, 0, 8); }
    for (let z = -cz; z <= cz + 0.01; z += 2.4) for (const x of [-cx, cx]) S.cyl(0.05, 0.05, fenceH, "#2f4a38", x, fenceH / 2, z, 0, 0, 0, 8);
    for (const dx of [-Cg.gate2, Cg.gate2]) S.cyl(0.07, 0.07, fenceH + 0.3, "#2f4a38", dx, (fenceH + 0.3) / 2, cz, 0, 0, 0, 8);
    S.box(Cg.gate2 * 2, 0.08, 0.08, "#2f4a38", 0, fenceH + 0.2, cz);
    // the plaque on the gate post: your name, the year
    pic(plaqueCanvasOf(["THE CAGE", `Built by ${env.you.name}`, "for the kids of this town"]), 0.9, 0.45, -Cg.gate2 - 0.6, 1.5, cz + 0.06, 0);
    objects.push(standObject({ id: "plaque", kind: "spot", label: "The plaque", front: [-Cg.gate2 - 0.6, cz + 0.9], face: [-Cg.gate2 - 0.6, cz], verb: "Read it", lines: [`"The Cage. Built by ${env.you.name}, for the kids of this town."`], pickR: 0.6, pickH: 2.0, who: "you" }));
    // the floodlights on the corners (glow only), a bench outside, the flats behind
    for (const [x, z] of [[-cx - 0.6, -cz - 0.6], [cx + 0.6, -cz - 0.6], [-cx - 0.6, cz + 0.6], [cx + 0.6, cz + 0.6]]) {
      S.cyl(0.08, 0.12, 7, "#3a3d44", x, 3.5, z, 0, 0, 0, 8); S.box(0.8, 0.3, 0.3, "#2a2d33", x, 7.0, z);
      L.box(0.7, 0.04, 0.24, time === "night" || time === "evening" ? "#fff6dc" : "#e9ecef", x, 6.84, z);
    }
    if (time === "night" || time === "evening") { glow(0, 0, cx * 2, cz * 2); glow(-cx / 2, 0, cx, cz * 2); glow(cx / 2, 0, cx, cz * 2); }
    P.box(1.7, 0.05, 0.42, "#7a5636", 5, 0.45, cz + 2.4); P.box(1.7, 0.4, 0.05, "#7a5636", 5, 0.72, cz + 2.6); for (const dx of [-0.75, 0.75]) S.box(0.05, 0.45, 0.42, "#2a2d33", 5 + dx, 0.22, cz + 2.4);
    for (const [x, z, w, h] of [[-8, -cz - 9, 12, 14], [8, -cz - 10, 14, 18]] as [number, number, number, number][]) {
      const b = mesh(new THREE.BoxGeometry(w, h, 6), new THREE.MeshStandardMaterial({ map: tex(terraceCanvas(Math.round(w)), [w / 8, h / 6]), roughness: 0.9 }), { cast: false }); b.position.set(x, h / 2, z);
    }
    for (let k = 0; k < 3; k++) P.ball(0.11, "#f2f2ee", -2 + k * 1.6, 0.12, -1 + k * 0.8, 10);
    // the slabs at the gate, worn turf, grime at the boards, the tarmac's marks (houseLook/areaGround.ts)
    meshes += storyGround(THREE, scene, "cage-pitch", { W2, D2, cage: { C2: Cg.C2, goal2: Cg.goal2, gate2: Cg.gate2 } }, { tier: env.tier ?? (prof.shadows ? "high" : "low"), mats, scn }).draws;
  }

  // ═══════════════════════════════════════════════════════════════════════
  else if (id === "town-mural") {
    const scn = outdoor({ ground: "paving", far: "none", fog: [35, 110], inner: 48 });
    const M = MURAL;
    // trees behind the terrace (their tops over the roofs), and a row across the road
    scn.trees([...rowSpots(3, -34, M.wallZ - 7.5, 34, M.wallZ - 8, 8.5, { jitter: 1.2, kinds: ["lime", "poplar", "oak", "lime", "pine"] })].map((t) => ({ ...t, h: 10.5 + ((Math.abs(Math.round(t.x)) * 3) % 5) * 0.4 })), { seed: 6 });
    scn.trees([{ x: -17.5, z: -1.2, kind: "lime", h: 7.5 }, { x: 17.5, z: -1.4, kind: "lime", h: 8 }], { seed: 2 });
    scn.trees(rowSpots(8, -36, M.road[1] + 5, 36, M.road[1] + 5.5, 12, { jitter: 1, kinds: ["oak", "chestnut"] }), { seed: 9 });
    // the road (south of the pavement), its kerb and lines
    const [r0, r1] = M.road;
    const road = mesh(groundGeometry(THREE, 140, r1 - r0), mats.tarmacRoad());
    road.rotation.x = -Math.PI / 2; road.position.set(0, 0.01, (r0 + r1) / 2);
    // the kerbs, gutters, drains, the worn centre line, the grass verge across the road (houseLook/areaGround.ts)
    meshes += storyGround(THREE, scene, "town-mural", { W2, D2, mural: { wallZ: M.wallZ, wallW2: M.wallW2, road: M.road } }, { tier: env.tier ?? (prof.shadows ? "high" : "low"), mats, scn }).draws;
    // the gable end and the terrace running off it (both sides), the mural on the gable
    const wall = mesh(boxGeometryM(THREE, M.wallW2 * 2, M.wallH, 3.5), mats.brick(), { cast: true });
    wall.position.set(0, M.wallH / 2, M.wallZ - 1.75);
    P.box(M.wallW2 * 2 + 0.4, 0.3, 4.0, "#4b4f57", 0, M.wallH + 0.1, M.wallZ - 1.75);
    pic(muralCanvas({ name: env.you.name, number: env.you.number, shirt, trim, skin: env.you.skin, town: env.town }), M.wallW2 * 2 - 0.6, M.wallH - 0.8, 0, (M.wallH - 0.8) / 2 + 0.3, M.wallZ + 0.012, 0, { rough: 0.85 });
    for (const s of [-1, 1]) {
      const t = mesh(new THREE.BoxGeometry(12, 7, 3), new THREE.MeshStandardMaterial({ map: tex(terraceCanvas(s > 0 ? 3 : 5), [1.5, 1]), roughness: 0.9 }));
      t.position.set(s * (M.wallW2 + 1.2 + 6), 3.5, M.wallZ - 2.1);
      P.box(12, 0.25, 3.4, "#3f434a", s * (M.wallW2 + 7.2), 7.1, M.wallZ - 2.1);
    }
    objects.push(standObject({ id: "mural", kind: "spot", label: "The mural", front: [0, M.wallZ + 2.6], face: [0, M.wallZ], verb: "Look at it", lines: ["Your face, on the gable end of the last house before the training ground."], pickR: 3.5, pickH: 9, who: "you" }));
    // the lamp posts, the bus stop, a bin, the paint tins left at the foot
    for (const x of [-8, 7]) { S.cyl(0.06, 0.08, 5.5, "#3a3d44", x, 2.75, r0 - 0.4, 0, 0, 0, 8); L.box(0.45, 0.15, 0.28, "#e9ecef", x, 5.45, r0 - 0.6); }
    P.box(2.4, 0.06, 1.0, "#3a3d44", 9.5, 2.3, r0 - 1.0); for (const dx of [-1.15, 1.15]) S.cyl(0.04, 0.04, 2.3, "#9aa0a8", 9.5 + dx, 1.15, r0 - 1.4, 0, 0, 0, 8); Gl.box(2.3, 1.8, 0.02, "#cfe2ec", 9.5, 1.2, r0 - 1.45);
    for (let k = 0; k < 4; k++) P.cyl(0.1, 0.1, 0.18, [shirt, trim, "#f6c453", "#16181d"][k], -3.4 + k * 0.28, 0.09, M.wallZ + 0.4, 0, 0, 0, 12);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // job S (key items): the old club room (the brass key) and the legends' lounge (the stopped watch)
  else if (id === "old-club-room" || id === "legends-lounge") {
    buildLegendsRoom(id, { THREE, env, time, W2, D2, H, P, S, L, Gl, room, pic, soft, glow, mesh, tex, objects, plants, shows, updates, hemi, sun, Lt });
  }

  // ── the plants (real leaves: home3d/plants.ts), one draw ──
  if (plants.length) {
    const parts: any[] = [];
    for (const [x, z, kind, h] of plants) {
      const pm = plantMesh(THREE, kind, Math.abs(x * 31 + z * 17), { h, pot: "#2b2c30" });
      const g = pm.geometry.clone(); g.applyMatrix4(new THREE.Matrix4().makeTranslation(x, 0, z));
      parts.push(g); pm.geometry.dispose(); (pm.material as any)?.dispose?.();
    }
    mesh(env.mergeGeometries(parts), new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.72, envMapIntensity: 0.6 }), { cast: true });
    for (const g of parts) g.dispose();
  }
  // ── join the painters ──
  const pm = P.merged(); if (pm) mesh(pm, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), { cast: true });
  const sm = S.merged(); if (sm) mesh(sm, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.85, envMapIntensity: 1.3 }), { cast: true });
  const lm = L.merged(); if (lm) mesh(lm, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), { receive: false });
  const gl = Gl.merged();
  if (gl) { const m = mesh(gl, new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.3, roughness: 0.08, metalness: 0.3, depthWrite: false }), { receive: false }); m.renderOrder = 3; }
  if (glows.length) {
    const gm = mesh(env.mergeGeometries(glows), new THREE.MeshBasicMaterial({ map: tex(glowCanvas()), color: new THREE.Color(time === "night" ? "#ffd9a0" : "#ffe8c8").multiplyScalar(time === "night" ? 0.3 : 0.12), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), { receive: false });
    gm.renderOrder = 2;
    for (const g of glows) g.dispose();
  }
  void woodCanvas;
  if (scn) meshes += (scn as HouseScenery).stats().draws;
  return {
    objects, solids: allSolids(pl), meshes, time,
    bounds: [-W2, W2, -D2, D2],
    you: { ...pl.you },
    ceil: pl.indoor ? H - 0.12 : 30,
    camBox: pl.indoor ? [-W2 + 0.22, W2 - 0.22, -D2 + 0.22, D2 - 0.22] : [-W2 + 0.5, W2 - 0.5, -D2 + 0.5, D2 - 0.5],
    sun,
    update: (dt) => { for (const u of updates) u(dt); },
    show: (what) => shows[what]?.(),
  };
}

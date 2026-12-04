/**
 * THE 3D MAP (free driving, 3 Dec 2026; docs/plans/FREE_DRIVE_AND_MAP.md "The map").
 *
 * Harry, 3 Dec: "when going full screen it should have that Ocarina 3D vibe."
 *
 * A table-top MODEL of the neighbourhood, seen from above at an angle: a turf board with a bevelled edge
 * floating in the dark, the streets painted into it (./mapPaint.ts), every building a small chunky block,
 * and each place its own little model made here in code (your house, the training pitch, the row of shops,
 * the casino with a die on its roof, the stadium bowl, the story places). A marker bounces over your car, a
 * beam and an arrow stand over where you are going, the way there is a raised yellow ribbon. Our own look:
 * no other game's art, names, icons or layout. No street names, no brands.
 *
 * ONE 3D CONTEXT, ONE LOOP: it draws with the drive's own renderer, on the drive's own canvas, from the
 * drive's own frames (scene.ts `overlay`): while the map is open the drive's picture is simply not drawn.
 * So a phone holds no second 3D context, and there is no second animation loop.
 *
 * The look: the tone curve and brightness are the drive's (untouched). The lights are the map's own, on
 * purpose: a model on a table under studio light (listed in scripts/look-guard.mjs, OWN_LOOK).
 * Nothing is downloaded: every texture is painted on a canvas.
 */
import type { DriveMapData, DrivePose } from "./scene";
import { modelUnit, siteModels, type MapPlace, type MapPlaceId } from "./mapPlaces";
import type { PlaceModelId } from "./placeDefs";
import { paintMap, drawBadge, drawUnknownBadge, MAP_PAD_M } from "./mapPaint";

export interface MapDiorama {
  /** Draw one frame (the drive's loop calls it). */
  draw: (renderer: any, dt: number) => void;
  /** The clear part of the screen the board should sit in: its middle and size, CSS px from the canvas's corner. */
  setBox: (cx: number, cy: number, w: number, h: number) => void;
  /** A drag (px): turn it, tip it. */
  drag: (dx: number, dy: number) => void;
  /** Zoom by a factor (over 1 = closer). */
  zoom: (f: number) => void;
  /** The place under a tap (px), or null. */
  pick: (px: number, py: number) => MapPlaceId | null;
  select: (id: MapPlaceId | null) => void;
  /**
   * A NEW PLACE, OR ONE THAT IS OVER (3 Dec 2026): play each in turn. The camera glides to the spot; a new place
   * rises out of the board with a small burst, one whose mission is over sinks back into it; then the view goes
   * back. `hud.card` says which, for the screen's name card. `done` is called after the last.
   */
  play: (list: { id: MapPlaceId; kind: "rise" | "sink" }[], done?: () => void) => void;
  /** Read after each frame: where north is on the screen (radians, 0 = up, clockwise), where the picked place's
   *  name goes (px), how far the opening has got (0 to 1), and the place being shown rising or sinking. */
  hud: { north: number; label: { x: number; y: number } | null; open: number; card: { id: MapPlaceId; name: string; kind: "new" | "gone"; k: number } | null };
  /** For stills: hold the opening at `open`, the view at yaw / pitch (radians) / zoom, with no sway; `seq` holds
   *  a place's rise or sink at `t` seconds into it (0 to SEQ_S). */
  hold: { open?: number; yaw?: number; pitch?: number; zoom?: number; seq?: { id: MapPlaceId; kind: "rise" | "sink"; t: number };
    /** MOVING DAY (towns, 3 Dec 2026): 0 = here, 1 = the board has tilted away, edge on, its pieces sunk. */
    away?: number } | null;
  dispose: () => void;
}

/** How steeply you look down (radians above the horizon), and its limits when dragged. */
const PITCH = 0.96, PITCH_MIN = 0.55, PITCH_MAX = 1.32;
const OPEN_S = 0.55;
/** A place rising or sinking: the glide to it, the rise, the hold on its name, the way back (seconds). */
const SEQ = { glide: 0.9, act: 1.2, hold: 1.5, back: 0.6 };
export const SEQ_S = SEQ.glide + SEQ.act + SEQ.hold + SEQ.back;
/** Heights are stretched: a real house on a map this wide would be a crumb. */
const VEX = 1.6;

const WALLS = ["#efe3cc", "#e6d3b4", "#d9b99a", "#f3ead8", "#cfa58a", "#e9dcc6"];
const ROOFS = ["#b9573d", "#8c8f99", "#c98a5a", "#a2493a", "#70757f", "#96614a"];

export async function createMapDiorama(data: DriveMapData, pose: () => DrivePose | null): Promise<MapDiorama> {
  const T: any = await import("three");
  const scene = new T.Scene();
  const tex = (cv: HTMLCanvasElement) => { const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return t; };

  // ── the backdrop: dark and soft, lighter behind the board ──
  {
    const c = document.createElement("canvas"); c.width = 64; c.height = 128;
    const g = c.getContext("2d")!;
    const gr = g.createRadialGradient(32, 60, 4, 32, 60, 92);
    gr.addColorStop(0, "#2b4038"); gr.addColorStop(0.5, "#16221f"); gr.addColorStop(1, "#080b0f");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 128);
    scene.background = tex(c);
  }
  // studio light: a soft sky, a warm key from the upper left, a cool fill from behind
  scene.add(new T.HemisphereLight("#f4f7ff", "#51604a", 1.25));
  const key = new T.DirectionalLight("#fff0d2", 2.4); key.position.set(0.55, 1, -0.5); scene.add(key);
  const fill = new T.DirectionalLight("#a9c6ff", 0.7); fill.position.set(-0.6, 0.5, 0.7); scene.add(fill);

  // ── where each place's model stands (./mapPlaces.ts siteModels: beside its bay, clear of the other places, and
  //    for a story's place the side with the fewest houses). The ordinary houses under a model are taken off the
  //    board, their painted shadows too. ──
  /** A place's model is this wide (m of map). */
  const U = modelUnit(data.bounds, MAP_PAD_M);
  if (data.places.some((p) => p.mx === undefined)) siteModels(data.places, { bounds: data.bounds, lines: data.lines, bldg: data.bldg, pad: MAP_PAD_M });
  const spot = new Map<MapPlaceId, { x: number; z: number }>();
  for (const p of data.places) spot.set(p.id, { x: p.mx!, z: p.mz! });
  const nearPlace = (x: number, z: number, r: number) => { let hit = false; spot.forEach((s) => { if (Math.hypot(s.x - x, s.z - z) < r) hit = true; }); return hit; };
  const midOf = (R: number[]) => { const n = R.length / 2; let mx = 0, mz = 0; for (let k = 0; k < n; k++) { mx += R[k * 2]; mz += R[k * 2 + 1]; } return [mx / n, mz / n]; };
  const bldgLeft = (data.bldg ?? []).filter((b) => { const [mx, mz] = midOf(b.ring); return !nearPlace(mx, mz, U * 0.66); });

  // ── the board ──
  const longM = Math.max(data.bounds[2] - data.bounds[0], data.bounds[3] - data.bounds[1]) + 56;
  const painted = paintMap({ ...data, bldg: bldgLeft }, { s: Math.min(3.2, 1536 / longM), blocks: false, border: true, fog: data.fog });
  const { x0, z0, x1, z1 } = painted;
  const BW = x1 - x0, BD = z1 - z0, long = Math.max(BW, BD);
  const cx0 = (x0 + x1) / 2, cz0 = (z0 + z1) / 2;
  const boardT = tex(painted.cv); boardT.anisotropy = 4;
  {
    const g = new T.BufferGeometry();
    // +x of the world is the picture's left; north (+z) is its top
    g.setAttribute("position", new T.Float32BufferAttribute([x1, 0, z0, x0, 0, z0, x0, 0, z1, x1, 0, z0, x0, 0, z1, x1, 0, z1], 3));
    g.setAttribute("uv", new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
    g.computeVertexNormals();
    scene.add(new T.Mesh(g, new T.MeshStandardMaterial({ map: boardT, roughness: 0.95, side: T.DoubleSide })));
  }
  const TH = long * 0.05, BEV = long * 0.014;
  {
    // the slab under it: a pale bevel, dark sides, a bevel under
    const ringAt = (out: number, y: number) => [[x1 + out, y, z0 - out], [x0 - out, y, z0 - out], [x0 - out, y, z1 + out], [x1 + out, y, z1 + out]];
    const rings = [ringAt(0, -0.05), ringAt(BEV, -BEV), ringAt(BEV, -TH + BEV), ringAt(0, -TH)];
    const cols = ["#e2cc8d", "#5a3d27", "#2c1d13"].map((c) => new T.Color(c));
    const p: number[] = [], c: number[] = [];
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) {
      const a = rings[r][i], b = rings[r][(i + 1) % 4], d = rings[r + 1][(i + 1) % 4], e = rings[r + 1][i];
      for (const v of [a, b, d, a, d, e]) { p.push(v[0], v[1], v[2]); c.push(cols[r].r, cols[r].g, cols[r].b); }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.computeVertexNormals();
    scene.add(new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: T.DoubleSide })));
    // the shadow it throws on nothing: it floats
    const sc = document.createElement("canvas"); sc.width = sc.height = 128;
    const sg = sc.getContext("2d")!; const gr = sg.createRadialGradient(64, 64, 20, 64, 64, 64);
    gr.addColorStop(0, "rgba(0,0,0,.6)"); gr.addColorStop(1, "rgba(0,0,0,0)"); sg.fillStyle = gr; sg.fillRect(0, 0, 128, 128);
    const sh = new T.Mesh(new T.PlaneGeometry(BW * 1.5, BD * 1.5), new T.MeshBasicMaterial({ map: tex(sc), transparent: true, depthWrite: false, toneMapped: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.set(cx0, -TH - long * 0.09, cz0); scene.add(sh);
  }

  // ── the bin: many small solids in one mesh, each a flat colour ──
  const tmpC = new T.Color(), tmpM = new T.Matrix4(), tmpQ = new T.Quaternion(), tmpV = new T.Vector3(), tmpS = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
  const boxG = new T.BoxGeometry(1, 1, 1).toNonIndexed(), icoG = new T.IcosahedronGeometry(1, 0);
  const cylGs = new Map<string, any>();
  class Bin {
    p: number[] = []; c: number[] = [];
    /** Greyed (a place not built yet). */
    grey = false;
    private col(col: string) {
      tmpC.set(col);
      if (this.grey) { const l = tmpC.r * 0.3 + tmpC.g * 0.55 + tmpC.b * 0.15; tmpC.setRGB(l * 0.6 + 0.1 + tmpC.r * 0.1, l * 0.6 + 0.12 + tmpC.g * 0.1, l * 0.6 + 0.16 + tmpC.b * 0.1); }
      return tmpC;
    }
    private put(g: any, col: string, x: number, y: number, z: number, sx: number, sy: number, sz: number, ry: number) {
      tmpM.compose(tmpV.set(x, y, z), tmpQ.setFromAxisAngle(UP, ry), tmpS.set(sx, sy, sz));
      const P = g.getAttribute("position"), k = this.col(col), v = new T.Vector3();
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(tmpM); this.p.push(v.x, v.y, v.z); this.c.push(k.r, k.g, k.b); }
    }
    /** A box standing on y. */
    box(x: number, y: number, z: number, w: number, h: number, d: number, col: string, ry = 0) { this.put(boxG, col, x, y + h / 2, z, w, h, d, ry); }
    /** A drum, a cone, a pyramid, standing on y. */
    cyl(x: number, y: number, z: number, rTop: number, rBot: number, h: number, n: number, col: string, ry = 0, sz = 1) {
      const k = `${n}|${rTop === 0 ? 0 : (rTop / rBot).toFixed(3)}`;
      let g = cylGs.get(k); if (!g) { g = new T.CylinderGeometry(rTop / rBot, 1, 1, n).toNonIndexed(); cylGs.set(k, g); }
      this.put(g, col, x, y + h / 2, z, rBot, h, rBot * sz, ry);
    }
    ball(x: number, y: number, z: number, r: number, col: string) { this.put(icoG, col, x, y, z, r, r, r, 0); }
    /** A pitched roof standing on y: the ridge runs along its width. */
    roof(x: number, y: number, z: number, w: number, h: number, d: number, col: string, ry = 0) {
      const a = w / 2, b = d / 2, cs = Math.cos(ry), sn = Math.sin(ry), k = this.col(col);
      const V = (lx: number, ly: number, lz: number) => [x + lx * cs + lz * sn, y + ly, z - lx * sn + lz * cs];
      const A0 = V(-a, 0, -b), A1 = V(-a, 0, b), A2 = V(-a, h, 0), B0 = V(a, 0, -b), B1 = V(a, 0, b), B2 = V(a, h, 0);
      for (const v of [A1, B1, B2, A1, B2, A2, B0, A0, A2, B0, A2, B2, A0, A1, A2, B1, B0, B2]) { this.p.push(v[0], v[1], v[2]); this.c.push(k.r, k.g, k.b); }
    }
    geo() {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(this.p, 3)); g.setAttribute("color", new T.Float32BufferAttribute(this.c, 3));
      g.computeVertexNormals();
      return g;
    }
  }

  /** Everything that stands up from the board: it grows as the map opens. */
  const raised = new T.Group(); scene.add(raised);

  // ── the ordinary buildings and the trees: one mesh ──
  {
    const seenBin = new Bin(), fogBin = new Bin(); fogBin.grey = true;
    const fog = data.fog;
    let bin = seenBin;
    bldgLeft.forEach((b, i) => {
      const R = b.ring, n = R.length / 2;
      const [mx, mz] = midOf(R);
      // towns: a house in a part of town you have not been to stands grey and see-through
      bin = fog && !fog.seen(mx, mz) ? fogBin : seenBin;
      // its long side sets which way it faces
      let best = 0, ang = 0;
      for (let k = 0; k < n; k++) { const dx = R[((k + 1) % n) * 2] - R[k * 2], dz = R[((k + 1) % n) * 2 + 1] - R[k * 2 + 1], L = Math.hypot(dx, dz); if (L > best) { best = L; ang = Math.atan2(-dz, dx); } }
      const cs = Math.cos(ang), sn = Math.sin(ang);
      let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
      for (let k = 0; k < n; k++) { const dx = R[k * 2] - mx, dz = R[k * 2 + 1] - mz; const u = dx * cs - dz * sn, v = dx * sn + dz * cs; a0 = Math.min(a0, u); a1 = Math.max(a1, u); b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
      const w = Math.max(3, (a1 - a0) * 0.94), d = Math.max(3, (b1 - b0) * 0.94);
      const ox = (a0 + a1) / 2, oz = (b0 + b1) / 2;
      const X = mx + ox * cs + oz * sn, Z = mz - ox * sn + oz * cs;
      const lv = Math.max(1, Math.min(5, b.levels)), h = (lv * 3 + 0.6) * VEX;
      const t = (b.tint + i) % 6;
      bin.box(X, 0, Z, w, h, d, WALLS[t], ang);
      if (lv >= 3 || Math.min(w, d) > 16) bin.box(X, h, Z, w * 0.94, 0.9 * VEX, d * 0.94, ROOFS[(t + 1) % 6], ang);
      else bin.roof(X, h, Z, w * 1.06, Math.min(w, d) * 0.42, d * 1.08, ROOFS[t], ang);
    });
    const tr = data.trees ?? [], step = Math.max(1, Math.ceil(tr.length / 2 / 520));
    for (let i = 0; i + 1 < tr.length; i += 2 * step) {
      if (nearPlace(tr[i], tr[i + 1], U * 0.6)) continue;
      if (fog && !fog.seen(tr[i], tr[i + 1])) continue;
      const k = ((i * 7919) % 13) / 13, r = 2.6 + k * 1.6;
      seenBin.cyl(tr[i], 0, tr[i + 1], 0, r, (6 + k * 5) * VEX, 5, k < 0.5 ? "#2f7a3c" : "#3f8f45", i);
    }
    if (seenBin.p.length) raised.add(new T.Mesh(seenBin.geo(), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })));
    if (fogBin.p.length) raised.add(new T.Mesh(fogBin.geo(), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, transparent: true, opacity: 0.42, depthWrite: false })));
  }

  // ── the places: one small model each, built in a box 1 wide and scaled to U ──
  const G = "#58a04a", G2 = "#6cb45a", WHITE = "#f6f4ee", DARK = "#252a33", STONE = "#cfc8ba";
  /** A goal at (x, z): its mouth runs along z. */
  const goal = (b: Bin, x: number, z: number, w: number) => {
    const h = 0.09;
    for (const s of [-1, 1]) b.box(x, 0.03, z + s * w / 2, 0.016, h, 0.016, WHITE);
    b.box(x, 0.03 + h, z, 0.016, 0.016, w + 0.016, WHITE);
  };
  const pitch = (b: Bin, z: number, w: number, d: number) => {
    b.box(0, 0, z, w, 0.03, d, G);
    for (let i = 0; i < 6; i += 2) b.box(-w / 2 + (i + 0.5) * w / 6, 0.03, z, w / 6, 0.004, d, G2);
    b.box(0, 0.034, z, 0.012, 0.004, d * 0.94, WHITE);
    for (const s of [-1, 1]) { b.box(0, 0.034, z + s * d * 0.47, w * 0.94, 0.004, 0.012, WHITE); b.box(s * w * 0.47, 0.034, z, 0.012, 0.004, d * 0.94, WHITE); goal(b, s * w * 0.46, z, d * 0.3); }
  };
  const tree = (b: Bin, x: number, z: number, s = 1) => { b.box(x, 0.03, z, 0.03 * s, 0.1 * s, 0.03 * s, "#6b4a30"); b.cyl(x, 0.1 * s, z, 0, 0.11 * s, 0.16 * s, 6, "#2f7a3c"); b.cyl(x, 0.2 * s, z, 0, 0.08 * s, 0.14 * s, 6, "#3f8f45"); };
  const MODELS: Record<PlaceModelId, (b: Bin, accent: string, trim?: string) => number> = {
    home: (b, ac, tr) => {
      b.box(0, 0, 0, 1, 0.03, 1, G2);
      b.box(0, 0.03, -0.1, 0.62, 0.3, 0.46, "#f3e8d2");
      b.roof(0, 0.33, -0.1, 0.7, 0.26, 0.56, ac);
      b.box(0.19, 0.4, -0.2, 0.09, 0.24, 0.09, "#a2493a");
      // the front door: the club's colour in a town (towns v2), else plain wood
      b.box(0, 0.03, 0.135, 0.11, 0.18, 0.02, tr ?? "#5a3b28");
      for (const s of [-1, 1]) { b.box(s * 0.19, 0.14, 0.135, 0.12, 0.1, 0.02, "#3d566b"); b.box(s * 0.3, 0.03, 0.46, 0.34, 0.08, 0.06, "#2f6b37"); }
      b.box(0, 0.03, 0.32, 0.1, 0.006, 0.36, STONE);
      tree(b, 0.38, 0.22, 0.9);
      return 0.62;
    },
    compound: (b, ac, tr) => {
      pitch(b, 0.12, 1, 0.66);
      b.box(0, 0, -0.36, 1, 0.03, 0.28, "#9a9d9f");
      b.box(-0.1, 0.03, -0.38, 0.56, 0.17, 0.18, "#eee7d8"); b.box(-0.1, 0.2, -0.38, 0.6, 0.04, 0.22, ac);
      // the club's trim under its band, and its flag by the door (towns: the training ground wears the club's kit)
      if (tr) { b.box(-0.1, 0.17, -0.38, 0.6, 0.03, 0.225, tr); b.box(-0.44, 0.03, -0.24, 0.012, 0.34, 0.012, DARK); b.box(-0.4, 0.29, -0.24, 0.08, 0.06, 0.008, ac); b.box(-0.4, 0.27, -0.24, 0.08, 0.02, 0.01, tr); }
      b.box(0.34, 0.03, -0.38, 0.2, 0.11, 0.16, "#d9d2c4"); b.box(0.34, 0.14, -0.38, 0.22, 0.03, 0.18, DARK);
      for (let i = 0; i < 4; i++) b.cyl(-0.3 + i * 0.09, 0.034, 0.02 + (i % 2) * 0.07, 0, 0.022, 0.05, 6, "#ff7a1a");
      b.ball(0.12, 0.062, 0.2, 0.03, WHITE);
      return 0.3;
    },
    highstreet: (b, ac) => {
      b.box(0, 0, 0.04, 1, 0.03, 0.62, "#bdb7aa");
      const cols = ["#efe3cc", "#c4775c", "#b9c7d6", "#ecd58f"], hs = [0.3, 0.4, 0.27, 0.35];
      for (let i = 0; i < 4; i++) {
        const x = -0.36 + i * 0.24;
        b.box(x, 0.03, -0.1, 0.225, hs[i], 0.32, cols[i]);
        b.box(x, 0.03 + hs[i], -0.1, 0.235, 0.025, 0.33, ["#b9573d", "#70757f", "#96614a", "#8c8f99"][i]);
        b.box(x, 0.035, 0.065, 0.17, 0.09, 0.012, "#2f4558");
        b.box(x, 0.14, 0.1, 0.225, 0.018, 0.09, i % 2 ? WHITE : ac);
        if (hs[i] > 0.28) b.box(x, 0.2, 0.065, 0.1, 0.06, 0.012, "#2f4558");
      }
      for (const x of [-0.42, 0.42]) { b.box(x, 0.03, 0.26, 0.014, 0.2, 0.014, DARK); b.box(x, 0.23, 0.26, 0.05, 0.02, 0.03, "#fff3c4"); }
      b.box(0, 0.03, 0.22, 0.14, 0.035, 0.05, "#8b5a34");
      return 0.48;
    },
    casino: (b, ac) => {
      b.cyl(0, 0, 0, 0.44, 0.48, 0.06, 8, "#3b3350", Math.PI / 8);
      b.cyl(0, 0.06, 0, 0.36, 0.36, 0.2, 8, "#f1ead9", Math.PI / 8);
      b.cyl(0, 0.2, 0, 0.375, 0.375, 0.05, 8, ac, Math.PI / 8);
      b.cyl(0, 0.26, 0, 0.14, 0.34, 0.11, 8, "#dcb648", Math.PI / 8);
      // the die on the roof
      b.box(0, 0.37, 0, 0.17, 0.17, 0.17, WHITE, 0.6);
      b.box(0, 0.54, 0, 0.04, 0.006, 0.04, DARK, 0.6);
      for (const [dx, dz] of [[-0.05, -0.05], [0.05, 0.05]]) { const cs = Math.cos(0.6), sn = Math.sin(0.6); b.box(dx * cs + dz * sn, 0.54, -dx * sn + dz * cs, 0.036, 0.006, 0.036, DARK, 0.6); }
      b.box(0, 0.06, 0.36, 0.2, 0.13, 0.08, "#2a2438"); b.box(0, 0.19, 0.38, 0.26, 0.025, 0.14, ac);
      for (const s of [-1, 1]) b.cyl(s * 0.17, 0.06, 0.43, 0.014, 0.014, 0.13, 6, "#dcb648");
      return 0.6;
    },
    stadium: (b, ac) => {
      b.cyl(0, 0, 0, 0.5, 0.5, 0.03, 16, "#9a9d9f", 0, 0.84);
      b.box(0, 0.03, 0, 0.46, 0.012, 0.3, G);
      for (let i = 0; i < 4; i += 2) b.box(-0.23 + (i + 0.5) * 0.115, 0.042, 0, 0.115, 0.003, 0.3, G2);
      b.box(0, 0.044, 0, 0.01, 0.003, 0.29, WHITE);
      const N = 14;
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2, ry = a;
        // two steps of stand: the low one in the club's seats, the high one behind it
        const lo = { x: Math.sin(a) * 0.33, z: Math.cos(a) * 0.24 }, hi = { x: Math.sin(a) * 0.43, z: Math.cos(a) * 0.335 };
        b.box(lo.x, 0.03, lo.z, 0.17, 0.09, 0.09, ac, ry);
        b.box(hi.x, 0.03, hi.z, 0.21, 0.19, 0.1, i % 2 ? "#dfe3e8" : "#c9ced6", ry);
      }
      for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { b.box(sx * 0.4, 0.03, sz * 0.33, 0.02, 0.4, 0.02, "#6f7680"); b.box(sx * 0.39, 0.42, sz * 0.32, 0.09, 0.05, 0.03, WHITE, sx * sz > 0 ? -0.8 : 0.8); }
      return 0.52;
    },
    "kart-track": (b, ac) => {
      b.box(0, 0, 0, 1, 0.03, 0.8, G);
      const N = 18;
      for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; b.box(Math.sin(a) * 0.36, 0.03, Math.cos(a) * 0.25, 0.15, 0.012, 0.11, "#4a4f58", a + Math.PI / 2); if (i % 2 === 0) b.box(Math.sin(a) * 0.43, 0.03, Math.cos(a) * 0.31, 0.07, 0.02, 0.03, i % 4 ? "#d6453a" : WHITE, a + Math.PI / 2); }
      b.box(0.36, 0.045, 0.02, 0.06, 0.03, 0.1, ac); b.box(0.36, 0.075, 0, 0.04, 0.025, 0.04, DARK);
      for (let i = 0; i < 3; i++) b.cyl(-0.05 + i * 0.05, 0.03, 0, 0.022, 0.022, 0.05, 8, DARK);
      b.box(-0.02, 0.03, -0.1, 0.012, 0.3, 0.012, STONE);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) b.box(0.02 + i * 0.045, 0.24 + j * 0.045, -0.1, 0.045, 0.045, 0.008, (i + j) % 2 ? DARK : WHITE);
      return 0.36;
    },
    "cage-pitch": (b, ac) => {
      b.box(0, 0, 0, 0.9, 0.03, 0.6, "#3d8a6a");
      b.box(0, 0.03, 0, 0.01, 0.004, 0.56, WHITE);
      for (const s of [-1, 1]) goal(b, s * 0.41, 0, 0.18);
      // the cage: posts, a rail at the top and one half way
      for (let i = 0; i <= 6; i++) for (const s of [-1, 1]) b.box(-0.45 + i * 0.15, 0.03, s * 0.3, 0.014, 0.26, 0.014, ac);
      for (let i = 1; i < 4; i++) for (const s of [-1, 1]) b.box(s * 0.45, 0.03, -0.3 + i * 0.15, 0.014, 0.26, 0.014, ac);
      for (const y of [0.16, 0.28]) { for (const s of [-1, 1]) { b.box(0, y, s * 0.3, 0.914, 0.012, 0.012, ac); b.box(s * 0.45, y, 0, 0.012, 0.012, 0.614, ac); } }
      return 0.36;
    },
    "the-rec": (b) => {
      pitch(b, 0, 0.9, 0.6);
      b.box(0, 0, 0, 1, 0.028, 0.86, "#63a851");
      tree(b, -0.4, -0.37, 1.1); tree(b, 0.36, -0.38, 0.9); tree(b, 0.44, 0.38, 0.8);
      b.box(-0.2, 0.03, 0.37, 0.14, 0.03, 0.04, "#8b5a34");
      return 0.34;
    },
    "town-mural": (b, ac) => {
      b.box(0, 0, 0.08, 0.9, 0.03, 0.4, "#bdb7aa");
      b.box(0, 0.03, -0.06, 0.82, 0.44, 0.07, "#ddd5c6");
      const cols = [ac, "#fde047", "#f472b6", "#38bdf8", "#fb923c"];
      [[-0.28, 0.1, 0.2, 0.26], [-0.06, 0.2, 0.18, 0.2], [0.12, 0.08, 0.14, 0.3], [0.28, 0.24, 0.16, 0.16], [-0.2, 0.34, 0.3, 0.08]].forEach(([x, y, w, h], i) => b.box(x, y, -0.02, w, h, 0.012, cols[i]));
      for (let i = 0; i < 3; i++) b.cyl(-0.3 + i * 0.07, 0.03, 0.14, 0.022, 0.022, 0.04, 8, cols[i + 1]);
      return 0.52;
    },
    "statue-plinth": (b) => {
      b.cyl(0, 0, 0, 0.36, 0.4, 0.03, 8, "#bdb7aa", Math.PI / 8);
      b.box(0, 0.03, 0, 0.26, 0.05, 0.26, STONE); b.box(0, 0.08, 0, 0.18, 0.2, 0.18, "#e3ddd0");
      const GOLD = "#d8b44a";
      for (const s of [-1, 1]) b.box(s * 0.03, 0.28, 0, 0.04, 0.14, 0.045, GOLD);
      b.box(0, 0.42, 0, 0.12, 0.15, 0.06, GOLD); b.ball(0, 0.62, 0, 0.04, GOLD);
      b.box(0.085, 0.5, 0, 0.03, 0.2, 0.035, GOLD); b.box(-0.08, 0.42, 0, 0.03, 0.13, 0.035, GOLD);
      b.ball(0.02, 0.29, 0.07, 0.035, WHITE);
      return 0.72;
    },
    // ── a set for stories to point at (3 Dec 2026) ──
    studio: (b, ac) => {
      // a warehouse studio: a saw-tooth roof, a big shutter, a dish and a mast, a truck with a light on a stand
      b.box(0, 0, 0.04, 1, 0.03, 0.8, "#8f9499");
      b.box(-0.06, 0.03, -0.1, 0.7, 0.24, 0.44, "#d9dde2");
      for (let i = 0; i < 3; i++) b.roof(-0.29 + i * 0.233, 0.27, -0.1, 0.233, 0.09, 0.44, i % 2 ? "#6b7280" : "#7c8591", Math.PI / 2);
      b.box(-0.16, 0.03, 0.125, 0.24, 0.17, 0.012, "#3a4250"); b.box(0.12, 0.03, 0.125, 0.07, 0.13, 0.012, DARK);
      b.box(-0.06, 0.21, 0.125, 0.5, 0.045, 0.014, ac);
      b.box(0.36, 0.03, -0.2, 0.014, 0.5, 0.014, "#6f7680"); b.cyl(0.36, 0.5, -0.2, 0.07, 0.015, 0.05, 8, WHITE, 0.4);
      b.ball(0.36, 0.56, -0.2, 0.02, "#ef4444");
      b.box(0.36, 0.03, 0.2, 0.16, 0.11, 0.3, WHITE); b.box(0.36, 0.03, 0.39, 0.15, 0.08, 0.08, ac);
      b.box(-0.36, 0.03, 0.32, 0.012, 0.2, 0.012, DARK); b.box(-0.36, 0.22, 0.32, 0.08, 0.06, 0.04, "#fff3c4");
      return 0.6;
    },
    office: (b, ac) => {
      b.box(0, 0, 0, 0.8, 0.03, 0.7, "#bdb7aa");
      b.box(0, 0.03, -0.04, 0.44, 0.1, 0.4, "#aab4bf");
      for (let i = 0; i < 5; i++) { b.box(0, 0.13 + i * 0.11, -0.04, 0.4, 0.075, 0.36, "#4a6b8a"); b.box(0, 0.205 + i * 0.11, -0.04, 0.42, 0.035, 0.38, "#e8ecf0"); }
      b.box(0, 0.68, -0.04, 0.2, 0.05, 0.16, "#6f7680"); b.box(0.12, 0.68, -0.12, 0.012, 0.16, 0.012, DARK);
      b.box(0, 0.03, 0.17, 0.2, 0.09, 0.03, "#27303b"); b.box(0, 0.12, 0.2, 0.26, 0.02, 0.1, ac);
      tree(b, -0.31, 0.24, 0.7); tree(b, 0.31, 0.24, 0.7);
      return 0.82;
    },
    restaurant: (b, ac) => {
      b.box(0, 0, 0.04, 0.9, 0.03, 0.74, "#c9b99c");
      b.box(0, 0.03, -0.14, 0.6, 0.2, 0.36, "#f3e8d2"); b.roof(0, 0.23, -0.14, 0.66, 0.14, 0.42, "#a2493a");
      b.box(0.2, 0.3, -0.2, 0.06, 0.16, 0.06, "#70757f");
      b.box(0, 0.16, 0.08, 0.6, 0.02, 0.12, ac);
      for (const x of [-0.18, 0.18]) b.box(x, 0.05, 0.045, 0.16, 0.09, 0.012, "#3d566b");
      b.box(0, 0.03, 0.045, 0.08, 0.13, 0.012, "#5a3b28");
      for (const x of [-0.24, 0.04, 0.3]) { b.cyl(x, 0.03, 0.28, 0.05, 0.05, 0.045, 8, "#8b5a34"); b.box(x, 0.075, 0.28, 0.01, 0.1, 0.01, DARK); b.cyl(x, 0.17, 0.28, 0, 0.09, 0.05, 8, x === 0.04 ? WHITE : ac); }
      return 0.5;
    },
    hospital: (b) => {
      b.box(0, 0, 0.02, 1, 0.03, 0.8, "#b9bdc2");
      b.box(-0.08, 0.03, -0.12, 0.66, 0.3, 0.3, "#f4f5f6"); b.box(0.24, 0.03, 0.1, 0.24, 0.2, 0.3, "#e9ecef");
      for (let i = 0; i < 3; i++) b.box(-0.08, 0.09 + i * 0.085, 0.032, 0.58, 0.04, 0.012, "#7fa7c4");
      b.box(-0.08, 0.33, -0.12, 0.7, 0.02, 0.34, "#8c8f99");
      // the cross on the roof
      b.box(-0.08, 0.35, -0.12, 0.2, 0.012, 0.06, "#dc2626"); b.box(-0.08, 0.35, -0.12, 0.06, 0.012, 0.2, "#dc2626");
      b.box(-0.22, 0.03, 0.1, 0.22, 0.012, 0.16, "#dc2626"); b.box(-0.22, 0.12, 0.1, 0.26, 0.02, 0.2, WHITE);
      for (const x of [-0.32, -0.12]) b.box(x, 0.03, 0.18, 0.014, 0.09, 0.014, "#6f7680");
      b.box(-0.3, 0.03, 0.33, 0.1, 0.07, 0.18, WHITE); b.box(-0.3, 0.1, 0.3, 0.1, 0.012, 0.03, "#dc2626");
      return 0.5;
    },
    hotel: (b, ac) => {
      b.box(0, 0, 0.02, 0.9, 0.03, 0.7, "#bdb7aa");
      b.box(0, 0.03, -0.1, 0.62, 0.42, 0.3, "#efe3cc");
      for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) b.box(-0.24 + c * 0.12, 0.1 + r * 0.09, 0.052, 0.07, 0.05, 0.012, (r + c) % 3 ? "#3d566b" : "#fde68a");
      b.box(0, 0.45, -0.1, 0.66, 0.03, 0.34, ac);
      b.box(0, 0.03, 0.12, 0.26, 0.012, 0.16, "#7f1d1d"); b.box(0, 0.12, 0.12, 0.3, 0.02, 0.18, ac);
      for (const x of [-0.13, 0.13]) b.box(x, 0.03, 0.2, 0.014, 0.09, 0.014, "#dcb648");
      b.box(0.24, 0.48, -0.1, 0.012, 0.16, 0.012, "#6f7680"); b.box(0.275, 0.59, -0.1, 0.06, 0.04, 0.008, ac);
      tree(b, -0.38, 0.22, 0.75); tree(b, 0.38, 0.22, 0.75);
      return 0.68;
    },
    park: (b, ac) => {
      b.box(0, 0, 0, 1, 0.03, 0.86, "#63a851");
      b.cyl(0.14, 0.03, 0.06, 0.2, 0.2, 0.008, 12, "#4c9bd4", 0, 0.7); b.cyl(0.14, 0.03, 0.06, 0.23, 0.23, 0.004, 12, "#d9c9a0", 0, 0.7);
      for (let i = 0; i < 6; i++) b.box(-0.42 + i * 0.1, 0.03, 0.3 - i * 0.07, 0.11, 0.004, 0.05, "#d9c9a0", 0.6);
      tree(b, -0.36, -0.3, 1.2); tree(b, -0.1, -0.34, 0.9); tree(b, 0.4, -0.3, 1.05); tree(b, 0.42, 0.34, 0.8); tree(b, -0.4, 0.06, 0.85);
      b.box(-0.14, 0.03, 0.2, 0.14, 0.03, 0.04, "#8b5a34"); b.box(-0.14, 0.06, 0.185, 0.14, 0.035, 0.01, "#8b5a34");
      b.box(0.3, 0.03, -0.06, 0.012, 0.12, 0.012, DARK); b.box(0.3, 0.15, -0.06, 0.1, 0.05, 0.012, ac);
      return 0.42;
    },
  };

  /** `rise`: 0 = still in the board, 1 = standing (a new place starts at 0, the rest at 1). */
  interface Piece { place: MapPlace; group: any; mesh: any; top: number; lift: number; badge: any; halo: any; ring: any; pulse: any; rise: number; hidden: boolean }
  const pieces: Piece[] = [];
  const BADGE_PX = 30;
  for (const p of data.places) {
    const s = spot.get(p.id)!;
    // a place you have not found yet (towns: the fog) is a grey see-through model under a "?"
    const ghost = !p.built || !!p.unknown;
    const bin = new Bin(); bin.grey = ghost;
    const top1 = (MODELS[p.model] ?? MODELS.office)(bin, p.accent?.main ?? p.colour, p.accent?.trim) * U;
    const mesh = new T.Mesh(bin.geo(), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, transparent: ghost, opacity: p.unknown ? 0.5 : ghost ? 0.66 : 1 }));
    // a story's place is a smaller model than the five that are always there
    const small = p.temp || p.gone ? 0.86 : p.unlocked ? 0.74 : 1;
    const top = top1 * small;
    mesh.scale.setScalar(U * small);
    const group = new T.Group();
    // its front faces the road it stands by
    group.position.set(s.x, 0.4, s.z); group.rotation.y = Math.atan2(p.x - s.x, p.z - s.z);
    group.add(mesh);
    // the badge over it: the same picture as on the mini-map
    const bc = document.createElement("canvas"); bc.width = bc.height = 96;
    if (p.unknown) drawUnknownBadge(bc.getContext("2d")!, 48, 50, 33); else drawBadge(bc.getContext("2d")!, p, 48, 50, 33);
    const badge = new T.Sprite(new T.SpriteMaterial({ map: tex(bc), transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false, toneMapped: false }));
    badge.renderOrder = 20; badge.position.set(s.x, top + U * 0.42, s.z);
    // where you stop for it: a ring on the road, and a ring under the model when it is picked
    const ring = new T.Mesh(new T.RingGeometry(U * 0.07, U * 0.12, 20), new T.MeshBasicMaterial({ color: !ghost ? p.colour : "#aab1bb", toneMapped: false, side: T.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(p.x, 0.8, p.z); scene.add(ring);
    // a temporary place (a mission): an amber ring that pulses out from under its model
    let pulse: any = null;
    if (p.temp && !p.gone) {
      pulse = new T.Mesh(new T.RingGeometry(U * 0.5, U * 0.6, 40), new T.MeshBasicMaterial({ color: "#fb923c", toneMapped: false, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false }));
      pulse.rotation.x = -Math.PI / 2; pulse.position.set(s.x, 1.1, s.z); scene.add(pulse);
    }
    const halo = new T.Mesh(new T.RingGeometry(U * 0.6, U * 0.72, 40), new T.MeshBasicMaterial({ color: "#ffffff", toneMapped: false, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false }));
    halo.rotation.x = -Math.PI / 2; halo.position.set(s.x, 1, s.z); scene.add(halo);
    raised.add(group, badge);
    pieces.push({ place: p, group, mesh, top, lift: 0, badge, halo, ring, pulse, rise: p.fresh ? 0 : 1, hidden: false });
  }

  // ── your car: a small white car, a marker bouncing and turning over it, a ring under it ──
  const car = new T.Group();
  {
    const b = new Bin();
    b.box(0, 0.06, 0, 0.46, 0.2, 1, WHITE); b.box(0, 0.26, -0.06, 0.4, 0.17, 0.5, "#27303b");
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(sx * 0.22, 0, sz * 0.3, 0.1, 0.16, 0.2, DARK);
    const m = new T.Mesh(b.geo(), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }));
    m.scale.setScalar(U * 0.3); car.add(m);
  }
  const marker = new T.Mesh(new T.CylinderGeometry(U * 0.13, 0, U * 0.24, 4).toNonIndexed(), new T.MeshStandardMaterial({ color: "#ffffff", emissive: "#7dd3fc", emissiveIntensity: 0.9, roughness: 0.4, flatShading: true }));
  marker.geometry.computeVertexNormals();
  const carRing = new T.Mesh(new T.RingGeometry(U * 0.2, U * 0.26, 28), new T.MeshBasicMaterial({ color: "#ffffff", toneMapped: false, transparent: true, opacity: 0.8, side: T.DoubleSide, depthWrite: false }));
  carRing.rotation.x = -Math.PI / 2;
  raised.add(car, marker); scene.add(carRing);

  // ── where you are going: a beam and an arrow ──
  const beamC = document.createElement("canvas"); beamC.width = 4; beamC.height = 64;
  { const g = beamC.getContext("2d")!; const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, "rgba(255,225,70,0)"); gr.addColorStop(1, "rgba(255,225,70,1)"); g.fillStyle = gr; g.fillRect(0, 0, 4, 64); }
  const beam = new T.Mesh(new T.CylinderGeometry(U * 0.34, U * 0.2, U * 2.3, 16, 1, true), new T.MeshBasicMaterial({ map: tex(beamC), transparent: true, blending: T.AdditiveBlending, side: T.DoubleSide, depthWrite: false, toneMapped: false }));
  const arrow = new T.Mesh(new T.CylinderGeometry(U * 0.17, 0, U * 0.3, 4).toNonIndexed(), new T.MeshStandardMaterial({ color: "#fde047", emissive: "#fde047", emissiveIntensity: 0.7, roughness: 0.4, flatShading: true }));
  arrow.geometry.computeVertexNormals();
  beam.visible = arrow.visible = false; raised.add(beam, arrow);
  // a story wants you somewhere: a gold star turning over it
  const stars: { mesh: any; piece: Piece }[] = [];
  {
    const sh = new T.Shape();
    for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.42 : 1; if (i) sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); else sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    sh.closePath();
    for (const pc of pieces) if (pc.place.wanted) {
      const g = new T.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false }); g.translate(0, 0, -0.15);
      const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: "#fde047", emissive: "#f59e0b", emissiveIntensity: 0.7, roughness: 0.35, flatShading: true }));
      m.scale.setScalar(U * 0.2); raised.add(m); stars.push({ mesh: m, piece: pc });
    }
  }

  // ── a place rising or sinking: a ring that spreads over the board and a throw of small coloured pieces ──
  const burstRing = new T.Mesh(new T.RingGeometry(0.82, 1, 48), new T.MeshBasicMaterial({ color: "#fff7c2", toneMapped: false, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false }));
  burstRing.rotation.x = -Math.PI / 2; burstRing.visible = false; scene.add(burstRing);
  const bits = (() => {
    const b = new Bin(), cols = ["#fde047", "#f472b6", "#38bdf8", "#34d399", "#fb923c", "#ffffff"];
    for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2 + (i % 3) * 0.13, r = 0.72 + (i % 4) * 0.1; b.box(Math.sin(a) * r, (i % 5) * 0.09, Math.cos(a) * r, 0.07, 0.07, 0.07, cols[i % cols.length], a * 3); }
    const m = new T.Mesh(b.geo(), new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true, opacity: 0, depthWrite: false }));
    m.visible = false; scene.add(m); return m;
  })();
  let seq: { id: MapPlaceId; kind: "rise" | "sink" }[] = [], seqT = 0, seqDone: (() => void) | null = null;

  // ── the way there: a raised yellow ribbon with a glow under it ──
  const ribbonM = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: T.DoubleSide });
  const glowM = new T.MeshBasicMaterial({ color: "#ffd92e", transparent: true, opacity: 0.3, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, side: T.DoubleSide });
  let ribbon: any = null, glow: any = null, ribbonN = -1;
  const buildRibbon = (rt: number[] | null) => {
    for (const m of [ribbon, glow]) if (m) { scene.remove(m); m.geometry.dispose(); }
    ribbon = glow = null;
    if (!rt || rt.length < 4) return;
    // thin it: a point every 3 m is plenty
    const P: number[] = [rt[0], rt[1]];
    for (let i = 2; i + 1 < rt.length; i += 2) if (Math.hypot(rt[i] - P[P.length - 2], rt[i + 1] - P[P.length - 1]) > 3 || i + 2 >= rt.length) P.push(rt[i], rt[i + 1]);
    const n = P.length / 2; if (n < 2) return;
    const hw = Math.max(2.2, long * 0.0062), y = Math.max(1.6, long * 0.0045);
    const top = new T.Color("#ffe14a"), side = new T.Color("#b8860b");
    const p: number[] = [], c: number[] = [], gp: number[] = [];
    const L: number[][] = [], Rr: number[][] = [], GL: number[][] = [], GR: number[][] = [];
    for (let i = 0; i < n; i++) {
      const ax = P[Math.max(0, i - 1) * 2], az = P[Math.max(0, i - 1) * 2 + 1], bx = P[Math.min(n - 1, i + 1) * 2], bz = P[Math.min(n - 1, i + 1) * 2 + 1];
      const d = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / d, nz = (bx - ax) / d;
      const x = P[i * 2], z = P[i * 2 + 1];
      L.push([x + nx * hw, z + nz * hw]); Rr.push([x - nx * hw, z - nz * hw]);
      GL.push([x + nx * hw * 2.6, z + nz * hw * 2.6]); GR.push([x - nx * hw * 2.6, z - nz * hw * 2.6]);
    }
    const quad = (a: number[], b: number[], d: number[], e: number[], col: any) => { for (const v of [a, b, d, a, d, e]) { p.push(v[0], v[1], v[2]); c.push(col.r, col.g, col.b); } };
    for (let i = 0; i + 1 < n; i++) {
      quad([L[i][0], y, L[i][1]], [Rr[i][0], y, Rr[i][1]], [Rr[i + 1][0], y, Rr[i + 1][1]], [L[i + 1][0], y, L[i + 1][1]], top);
      quad([L[i][0], y, L[i][1]], [L[i + 1][0], y, L[i + 1][1]], [L[i + 1][0], 0.3, L[i + 1][1]], [L[i][0], 0.3, L[i][1]], side);
      quad([Rr[i][0], y, Rr[i][1]], [Rr[i + 1][0], y, Rr[i + 1][1]], [Rr[i + 1][0], 0.3, Rr[i + 1][1]], [Rr[i][0], 0.3, Rr[i][1]], side);
      for (const v of [GL[i], GR[i], GR[i + 1], GL[i], GR[i + 1], GL[i + 1]]) gp.push(v[0], 0.5, v[1]);
    }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    ribbon = new T.Mesh(g, ribbonM); ribbon.renderOrder = 2;
    const gg = new T.BufferGeometry(); gg.setAttribute("position", new T.Float32BufferAttribute(gp, 3));
    glow = new T.Mesh(gg, glowM); glow.renderOrder = 1;
    scene.add(glow, ribbon);
  };

  // ── the camera: it circles the board's middle ──
  const camera = new T.PerspectiveCamera(30, 1, long * 0.1, long * 20);
  const target = new T.Vector3(cx0, 0, cz0);
  const view = { yaw: 0, pitch: PITCH, zoom: 1, dist: 0 };
  const box = { cx: 0, cy: 0, w: 0, h: 0 };
  let W = 1, H = 1, t = 0, open = 0, idle = 0, sel: MapPlaceId | null = null;
  const v3 = new T.Vector3();
  const toPx = (x: number, y: number, z: number): [number, number, number] => { v3.set(x, y, z).project(camera); return [(v3.x * 0.5 + 0.5) * W, (-v3.y * 0.5 + 0.5) * H, v3.z]; };
  const aim = (yaw: number, pitch: number, dist: number) => {
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    camera.position.set(target.x - Math.sin(yaw) * cp * dist, sp * dist, target.z - Math.cos(yaw) * cp * dist);
    camera.up.set(Math.sin(yaw) * sp, cp, Math.cos(yaw) * sp);
    camera.lookAt(target);
    camera.updateMatrixWorld();
  };
  /** How far back the camera must be for the whole board to sit in the clear part of the screen. */
  const fit = (yaw: number, pitch: number) => {
    const bw = box.w || W, bh = box.h || H, bx = box.w ? box.cx : W / 2, by = box.h ? box.cy : H / 2;
    const m = long * 0.02;
    const pts = [[x0 - m, 0, z0 - m], [x1 + m, 0, z0 - m], [x0 - m, 0, z1 + m], [x1 + m, 0, z1 + m], [x0, U * 0.9, z0], [x1, U * 0.9, z0], [x0, U * 0.9, z1], [x1, U * 0.9, z1]];
    let lo = long * 0.4, hi = long * 14;
    for (let i = 0; i < 22; i++) {
      const d = (lo + hi) / 2; aim(yaw, pitch, d);
      let ok = true;
      for (const q of pts) { const [px, py, pz] = toPx(q[0], q[1], q[2]); if (pz > 1 || Math.abs(px - bx) > bw / 2 || Math.abs(py - by) > bh / 2) { ok = false; break; } }
      if (ok) hi = d; else lo = d;
    }
    return hi;
  };
  const ease = (k: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);

  const hud: MapDiorama["hud"] = { north: 0, label: null, open: 0, card: null };
  const back = (k: number) => { const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
  const api: MapDiorama = {
    hud, hold: null,
    setBox: (cx, cy, w, h) => { box.cx = cx; box.cy = cy; box.w = w; box.h = h; },
    drag: (dx, dy) => { view.yaw -= dx * 0.008; view.pitch = Math.max(PITCH_MIN, Math.min(PITCH_MAX, view.pitch + dy * 0.006)); idle = 0; },
    zoom: (f) => { view.zoom = Math.max(0.8, Math.min(3.2, view.zoom * f)); idle = 0; },
    select: (id) => { sel = id; idle = 0; },
    play: (list, done) => {
      seq = list.filter((q) => pieces.some((pc) => pc.place.id === q.id)); seqT = 0; seqDone = done ?? null; idle = 0;
      if (!seq.length) { seqDone = null; done?.(); }
    },
    pick: (px, py) => {
      let best = 34, hit: MapPlaceId | null = null;
      for (const pc of pieces) {
        if (pc.hidden || pc.rise < 1 || pc.place.gone) continue;
        // the model's middle and its badge both count
        for (const y of [pc.top * 0.5 + pc.lift, pc.badge.position.y]) {
          const [x, yy, z] = toPx(pc.group.position.x, y, pc.group.position.z);
          const d = Math.hypot(x - px, yy - py);
          if (z < 1 && d < best) { best = d; hit = pc.place.id; }
        }
      }
      return hit;
    },
    draw: (renderer, dt) => {
      const el = renderer.domElement;
      W = el.clientWidth || 1; H = el.clientHeight || 1;
      t += dt; idle += dt;
      const h = api.hold;
      open = h?.open ?? Math.min(1, open + dt / OPEN_S);
      hud.open = open;
      const o = ease(open);
      // the view: it tilts up from flat as it opens; left alone, it sways a little
      // moving day: the old town's board turns and tips away from you, edge on, and its pieces sink into it
      const aw = ease(h?.away ?? 0);
      const yaw = (h?.yaw ?? view.yaw + (idle > 1.5 ? Math.sin((idle - 1.5) * 0.45) * 0.07 * Math.min(1, (idle - 1.5) / 2) : 0)) + (1 - o) * -0.3 + aw * 0.8;
      const pitch = ((h?.pitch ?? view.pitch) * o + (Math.PI / 2 - 0.02) * (1 - o)) * (1 - aw) + 0.07 * aw;
      const zoom = h?.zoom ?? view.zoom;
      camera.aspect = W / H;
      const bx = box.w ? box.cx : W / 2, by = box.h ? box.cy : H / 2;
      camera.setViewOffset(W, H, W / 2 - bx, H / 2 - by, W, H);
      camera.updateProjectionMatrix();
      const want = fit(yaw, pitch) / zoom;
      view.dist = view.dist ? view.dist + (want - view.dist) * Math.min(1, dt * 9) : want;
      if (h) view.dist = want;
      // zoomed in: look at the car, not the board's middle
      const p = pose();
      const k = Math.min(1, (zoom - 1) / 0.8);
      target.set(cx0 + ((p?.x ?? cx0) - cx0) * k, 0, cz0 + ((p?.z ?? cz0) - cz0) * k);

      // ── a place rising or sinking: glide to it, play it, hold on its name, go back ──
      const cur = h?.seq ?? (open >= 1 ? seq[0] : undefined);
      const cp = cur ? pieces.find((q) => q.place.id === cur.id) : undefined;
      let focus = 0;
      hud.card = null; burstRing.visible = bits.visible = false;
      if (cur && cp) {
        if (h?.seq) seqT = h.seq.t; else seqT += dt;
        idle = 0;
        const a = Math.min(1, Math.max(0, (seqT - SEQ.glide) / SEQ.act));
        const out = Math.min(1, Math.max(0, (seqT - SEQ.glide - SEQ.act - SEQ.hold) / SEQ.back));
        focus = ease(seqT / SEQ.glide) * (1 - ease(out));
        cp.hidden = false;
        cp.rise = cur.kind === "rise" ? a : 1 - a;
        if (seqT > SEQ.glide * 0.5 && out < 0.5) hud.card = { id: cur.id, name: cp.place.name, kind: cur.kind === "rise" ? "new" : "gone", k: a };
        const sx = cp.group.position.x, sz = cp.group.position.z;
        if (a > 0 && a < 1) {
          burstRing.visible = true; burstRing.position.set(sx, 1.4, sz); burstRing.scale.setScalar(U * (0.35 + ease(a) * 1.25));
          burstRing.material.opacity = (1 - a) * 0.9; burstRing.material.color.set(cur.kind === "rise" ? "#fff7c2" : "#cbd5e1");
          if (cur.kind === "rise") { bits.visible = true; bits.position.set(sx, cp.top * 0.4 + Math.sin(a * Math.PI) * U * 0.55, sz); bits.scale.setScalar(U * (0.3 + ease(a) * 0.75)); bits.rotation.y = a * 1.6; bits.material.opacity = Math.min(1, (1 - a) * 2.2); }
        }
        target.set(target.x + (sx - target.x) * focus, 0, target.z + (sz - target.z) * focus);
        if (!h?.seq && seqT >= SEQ_S) {
          if (cur.kind === "sink") cp.hidden = true; else cp.rise = 1;
          seq.shift(); seqT = 0;
          if (!seq.length) { const d = seqDone; seqDone = null; d?.(); }
        }
      }
      aim(yaw, pitch, (view.dist / (1 + focus * 1.15)) * (1 + aw * 1.7));

      // everything that stands up grows as it opens (a little spring at the end)
      const grow = open < 1 ? Math.max(0.02, o + Math.sin(o * Math.PI) * 0.12) : 1;
      raised.scale.y = Math.max(0.004, grow * (1 - aw));

      const badgeS = (BADGE_PX / H) * 2 * Math.tan((camera.fov * Math.PI) / 360);
      for (const pc of pieces) {
        const on = sel === pc.place.id;
        pc.lift += ((on ? U * 0.3 : 0) - pc.lift) * Math.min(1, dt * 10);
        pc.group.position.y = 0.4 + pc.lift + (on ? Math.sin(t * 3) * U * 0.025 : 0);
        pc.group.scale.setScalar(1 + (pc.lift / (U * 0.3)) * 0.14);
        // a new place rises out of the board (a little spring at the top); one that is over sinks back into it
        const up = pc.hidden ? 0 : pc.rise >= 1 ? 1 : Math.max(0, back(pc.rise));
        pc.group.visible = up > 0.004; pc.group.scale.y *= Math.max(0.004, up);
        pc.ring.visible = !pc.place.gone && pc.rise >= 1 && !pc.hidden;
        pc.badge.position.y = pc.top * up * (1 + (pc.lift / (U * 0.3)) * 0.14) + U * 0.42 + pc.lift;
        pc.badge.scale.setScalar(badgeS * (on ? 1.25 : 1));
        pc.badge.material.opacity = o * (1 - aw) * (pc.hidden ? 0 : Math.min(1, Math.max(0, (pc.rise - 0.55) / 0.45)));
        if (pc.pulse) { const f = (t * 0.75) % 1; pc.pulse.visible = pc.rise >= 1; pc.pulse.scale.setScalar(0.85 + f * 0.75); pc.pulse.material.opacity = (1 - f) * 0.85 * o; }
        pc.halo.material.opacity = (pc.lift / (U * 0.3)) * (0.55 + Math.sin(t * 4) * 0.2);
        pc.halo.material.color.set(pc.place.built ? pc.place.colour : "#cbd5e1");
      }
      // your car
      if (p) {
        car.visible = marker.visible = carRing.visible = true;
        car.position.set(p.x, 0.5, p.z); car.rotation.y = p.yaw;
        marker.position.set(p.x, U * 0.52 + Math.abs(Math.sin(t * 3.2)) * U * 0.16, p.z); marker.rotation.y = t * 2.4;
        const rs = 1 + ((t * 0.9) % 1) * 1.1;
        carRing.position.set(p.x, 0.9, p.z); carRing.scale.setScalar(rs); carRing.material.opacity = 0.85 * (1 - ((t * 0.9) % 1)) * o;
      } else car.visible = marker.visible = carRing.visible = false;
      // where you are going
      const dp = p?.dest ? pieces.find((q) => q.place.id === p.dest) : null;
      beam.visible = arrow.visible = !!dp;
      if (dp) {
        const gx = dp.group.position.x, gz = dp.group.position.z;
        beam.position.set(gx, U * 1.15, gz); beam.scale.set(1 + Math.sin(t * 3.4) * 0.12, 1, 1 + Math.sin(t * 3.4) * 0.12);
        beam.material.opacity = (0.5 + Math.sin(t * 3.4) * 0.22) * o;
        arrow.position.set(gx, dp.badge.position.y + U * (dp.place.wanted ? 0.95 : 0.42) + Math.abs(Math.sin(t * 2.6)) * U * 0.2, gz); arrow.rotation.y = -t * 2;
      }
      for (const s of stars) { s.mesh.visible = s.piece.rise >= 1 && !s.piece.hidden; s.mesh.position.set(s.piece.group.position.x, s.piece.badge.position.y + U * 0.5 + Math.sin(t * 2.2) * U * 0.05, s.piece.group.position.z); s.mesh.rotation.y = t * 1.8; }
      const rn = p ? p.routeN : -2;
      if (rn !== ribbonN) { ribbonN = rn; buildRibbon(p?.route ?? null); }
      if (glow) glowM.opacity = 0.26 + Math.sin(t * 3.4) * 0.12;

      // for the screen's own words: north, and the picked place's name
      { const a = toPx(target.x, 0, target.z), b = toPx(target.x, 0, target.z + long * 0.1); hud.north = Math.atan2(b[0] - a[0], -(b[1] - a[1])); }
      const sp = sel ? pieces.find((q) => q.place.id === sel) : null;
      if (sp && open >= 1) { const q = toPx(sp.group.position.x, sp.badge.position.y + U * 0.3, sp.group.position.z); hud.label = { x: q[0], y: q[1] }; } else hud.label = null;

      renderer.render(scene, camera);
    },
    dispose: () => {
      buildRibbon(null);
      scene.traverse((o: any) => {
        o.geometry?.dispose?.();
        const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
        for (const m of ms) { m.map?.dispose?.(); m.dispose?.(); }
      });
      scene.background?.dispose?.();
      boxG.dispose(); icoG.dispose(); cylGs.forEach((g) => g.dispose());
      seq = []; seqDone = null;
      ribbonM.dispose(); glowM.dispose();
    },
  };
  return api;
}

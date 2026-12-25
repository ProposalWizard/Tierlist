/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE CORNER: the corner of the ground a goal is celebrated in (celebrations, Dec 2026).
 *
 * Its own origin is THE CORNER FLAG: the pitch is x < 0 (towards the goal you scored in, whose middle is
 * x = -34, z = 0) and z > 0 (up the pitch); the goal end's stand is behind z = 0, the side stand beyond x = 0.
 *
 * Built from the house pieces, so it looks like the farewell and the ovation: the scanned lawn, the stadium
 * bowl (houseLook/stadiumNight.ts), the crowd kit (crowd3d: the nearest fans are real people, the rest are
 * cards made from them). How big the ground is comes from the club's real capacity (stadiums.ts):
 *
 *   big     18,000 or more   two tiers all round, more terraces the bigger the ground
 *   medium  5,000 to 18,000  three terraces and a small upper tier
 *   small   under 5,000      a rail round the pitch, a few rows of fans, one low covered stand, trees
 *
 * script.set.options: capacity (number), end ("home" | "away": whose fans are in this corner), away and
 * away2 (the other club's colours), nearX / nearZ (where the camera looks at the fans: real people there), beats
 * (the seconds his fans leap with him, "1.9,3.4").
 */
import type { StyleKit } from "../style3d/kit";
import type { Quality3d } from "../three3d/quality";
import type { SetOpts } from "./locations3d";
import { TIER_PROFILES } from "../three3d/quality";
import { along, bowlDims, bowlPath, bowlSpots, offsetPath, type BowlShape } from "../houseLook/bowl";
import { rng } from "./math";

export type GroundSize = "big" | "medium" | "small";
export const groundSize = (capacity: number): GroundSize => (capacity >= 18000 ? "big" : capacity >= 5000 ? "medium" : "small");

/** How far the stands start behind the goal line and beside the touchline (m), and the bowl's corner radius. */
export const CORNER = { behind: 5.2, beside: 5.6, r: 8, pitchW: 68, pitchL: 105 } as const;
const GOAL = { w: 7.32, h: 2.44, d: 2 } as const;

type Tod = "day" | "golden" | "night";
export interface CornerSet { group: any; ready: Promise<void>; update(t: number, dt: number, camera?: any): void; dispose(): void }

export function buildCornerSet(T: any, kit: StyleKit, tier: Quality3d, o: SetOpts & { tod: Tod }): CornerSet {
  const G = new T.Group();
  G.name = "set:corner";
  const disp: any[] = [];
  const keep = <X>(x: X): X => { disp.push(x); return x; };
  const prof = TIER_PROFILES[tier];
  const opt = o.options ?? {};
  const capacity = Number(opt.capacity ?? 30000);
  const size = groundSize(capacity);
  const away = opt.end === "away";
  const night = o.tod === "night", golden = o.tod === "golden";
  const R = rng(o.seed + 41);
  const ticks: ((t: number, dt: number, camera?: any) => void)[] = [];
  const closers: (() => void)[] = [];
  let dead = false;

  const shadowed = (m: any, cast = false) => { m.receiveShadow = prof.shadows; m.castShadow = cast && prof.shadows; return m; };

  // ── the white lines: one mesh, 8 mm over the grass, lit and shadowed like the grass under them ──
  {
    const pos: number[] = [], idx: number[] = [];
    const quad = (x0: number, z0: number, x1: number, z1: number) => { const b = pos.length / 3; pos.push(x0, 0, z0, x1, 0, z0, x1, 0, z1, x0, 0, z1); idx.push(b, b + 2, b + 1, b, b + 3, b + 2); };
    const W = 0.12, arc = (cx: number, cz: number, r: number, a0: number, a1: number, n: number) => {
      for (let i = 0; i < n; i++) {
        const p = (a: number, rr: number) => [cx + Math.cos(a) * rr, 0, cz + Math.sin(a) * rr];
        const a = a0 + ((a1 - a0) * i) / n, b = a0 + ((a1 - a0) * (i + 1)) / n, k = pos.length / 3;
        pos.push(...p(a, r - W), ...p(a, r), ...p(b, r), ...p(b, r - W)); idx.push(k, k + 2, k + 1, k, k + 3, k + 2, k, k + 1, k + 2, k, k + 2, k + 3);
      }
    };
    const X = -CORNER.pitchW, L = CORNER.pitchL;
    quad(X, 0, 0, W); quad(X, L - W, 0, L); quad(-W, 0, 0, L); quad(X, 0, X + W, L); // the touchlines and goal lines
    quad(X, L / 2 - W / 2, 0, L / 2 + W / 2); // halfway
    for (const [z0, s] of [[0, 1], [L, -1]] as const) for (const [w, d] of [[40.32, 16.5], [18.32, 5.5]]) {
      const a = -34 - w / 2, b = -34 + w / 2, z = (v: number) => z0 + s * v;
      const q = (x0: number, za: number, x1: number, zb: number) => quad(x0, Math.min(za, zb), x1, Math.max(za, zb));
      q(a, z(0), a + W, z(d)); q(b - W, z(0), b, z(d)); q(a, z(d - W), b, z(d));
    }
    arc(0, 0, 1, Math.PI / 2, Math.PI, 14); // the corner arc
    arc(-34, 11, 9.15, 0.2235 * Math.PI, 0.7765 * Math.PI, 26); // the D
    arc(-34, L / 2, 9.15, 0, 2 * Math.PI, 48);
    const g = keep(new T.BufferGeometry());
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setIndex(idx);
    const m = shadowed(new T.Mesh(g, keep(new T.MeshStandardMaterial({ color: "#eef1ea", roughness: 0.95, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }))));
    m.position.y = 0.006; G.add(m);
  }

  // ── the corner flag: the pole, and the flag in the club's colour moving in the wind ──
  {
    const white = keep(new T.MeshStandardMaterial({ color: "#f5f5f0", roughness: 0.45 }));
    const pole = shadowed(new T.Mesh(keep(new T.CylinderGeometry(0.018, 0.022, 1.55, 8)), white), true);
    pole.position.set(0.02, 0.775, -0.02); pole.name = "corner-flag"; pole.userData.cameraPass = true; G.add(pole);
    const fg = keep(new T.PlaneGeometry(0.46, 0.34, 8, 3)); fg.translate(0.23, 0, 0);
    const flag = shadowed(new T.Mesh(fg, keep(new T.MeshStandardMaterial({ color: o.shirt, roughness: 0.75, side: T.DoubleSide }))), true);
    flag.position.set(0.035, 1.36, -0.02); flag.rotation.y = -2.5; flag.userData.cameraPass = true; G.add(flag);
    const base = Float32Array.from(fg.attributes.position.array as ArrayLike<number>);
    ticks.push((t) => {
      const p = fg.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const bx = base[i * 3], by = base[i * 3 + 1], k = bx / 0.46;
        p.setXYZ(i, bx * (1 - 0.06 * k), by - 0.05 * k * k + Math.sin(t * 5.1 + bx * 9) * 0.012 * k, Math.sin(t * 6.3 - bx * 13 + by * 3) * 0.05 * k);
      }
      p.needsUpdate = true; fg.computeVertexNormals();
    });
  }

  // ── the goal: frame and net (two draws), its middle 34 m from the flag ──
  const goals = async () => {
    const { mergeGeometries } = await import("three/examples/jsm/utils/BufferGeometryUtils.js");
    if (dead) return;
    const frame: any[] = [], net: any[] = [];
    const tube = (r: number, h: number, x: number, y: number, z: number, rx = 0, rz = 0) => { const g = new T.CylinderGeometry(r, r, h, r > 0.04 ? 12 : 6); g.rotateX(rx); g.rotateZ(rz); g.translate(x, y, z); return g; };
    const cell = 0.14;
    const sheet = (p: number[][], u: number, v: number) => {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute([...p[0], ...p[1], ...p[2], ...p[3]], 3));
      g.setAttribute("uv", new T.Float32BufferAttribute([0, 0, u / cell, 0, u / cell, v / cell, 0, v / cell], 2));
      g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); return g;
    };
    const one = (cx: number, z: number, s: number) => {
      const H = GOAL.w / 2, h = GOAL.h, d = GOAL.d;
      for (const sx of [-1, 1]) { frame.push(tube(0.06, h + 0.06, cx + sx * H, (h + 0.06) / 2, z), tube(0.024, h * 0.9, cx + sx * H, h * 0.45, z - s * d), tube(0.024, d, cx + sx * H, h * 0.9, z - (s * d) / 2, Math.PI / 2)); }
      frame.push(tube(0.06, GOAL.w + 0.12, cx, h, z, 0, Math.PI / 2));
      net.push(sheet([[cx - H, 0, z - s * d], [cx + H, 0, z - s * d], [cx + H, h * 0.9, z - s * d], [cx - H, h * 0.9, z - s * d]], GOAL.w, h * 0.9));
      net.push(sheet([[cx - H, h * 0.9, z - s * d], [cx + H, h * 0.9, z - s * d], [cx + H, h, z], [cx - H, h, z]], GOAL.w, d));
      for (const sx of [-1, 1]) net.push(sheet([[cx + sx * H, 0, z], [cx + sx * H, 0, z - s * d], [cx + sx * H, h * 0.9, z - s * d], [cx + sx * H, h, z]], d, h));
    };
    one(-34, 0, 1); one(-34, CORNER.pitchL, -1);
    const fg = keep(mergeGeometries(frame, false)), ng = keep(mergeGeometries(net, false));
    for (const g of [...frame, ...net]) g.dispose();
    const fm = shadowed(new T.Mesh(fg, keep(new T.MeshStandardMaterial({ color: "#ffffff", roughness: 0.35, emissive: "#ffffff", emissiveIntensity: 0.22 }))), true);
    fm.userData.cameraPass = true; G.add(fm);
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const g = c.getContext("2d")!; g.strokeStyle = "#ffffff"; g.lineWidth = 7; g.beginPath(); g.moveTo(0, 32); g.lineTo(32, 0); g.lineTo(64, 32); g.lineTo(32, 64); g.closePath(); g.stroke();
    const nt = keep(new T.CanvasTexture(c)); nt.colorSpace = T.SRGBColorSpace; nt.wrapS = nt.wrapT = T.RepeatWrapping; nt.anisotropy = 4;
    const nm = new T.Mesh(ng, keep(new T.MeshStandardMaterial({ map: nt, transparent: true, opacity: 0.75, depthWrite: false, side: T.DoubleSide, roughness: 0.9, emissive: "#ffffff", emissiveIntensity: 0.12, emissiveMap: nt })));
    nm.userData.cameraPass = true; nm.renderOrder = 2; G.add(nm);
  };

  // ── the rest needs the house modules (loaded on demand): the lawn, the stands, the boards, the crowd ──
  const build = async () => {
    const M = await import("../houseLook/materials");
    const mats = await M.loadHouseMaterials(T, { area: "corner", tier, anisotropy: prof.anisotropy, photos: size === "small" ? ["lawn", "trees"] : ["lawn"] });
    if (dead) return;
    const grass = shadowed(new T.Mesh(M.groundGeometry(T, 220, 240, { tones: 0.06, cell: 8 }), mats.lawn({ tones: true })));
    grass.rotation.x = -Math.PI / 2; grass.position.set(-CORNER.pitchW / 2, -0.004, CORNER.pitchL / 2); G.add(grass);
    // mown stripes across the pitch, 5.25 m each (20 to a pitch): the geometry's stripes run along its depth, turned a quarter
    const pitch = shadowed(new T.Mesh(M.stripedGround(T, CORNER.pitchL, CORNER.pitchW, { stripe: 5.25, stripeK: 0.17, tones: 0.05, cell: 3 }), mats.pitch()));
    pitch.rotation.x = -Math.PI / 2; pitch.rotation.z = Math.PI / 2; pitch.position.set(-CORNER.pitchW / 2, 0, CORNER.pitchL / 2); G.add(pitch);
    disp.push(grass.geometry, pitch.geometry);
    await goals();
    if (dead) return;
    if (size === "small") await smallGround(M, mats); else await bigGround(mats);
  };

  /** Fans: two clubs' colours, everyone up. `yours` says which spots hold the scorer's fans. */
  const fans = async (spots: { x: number; y: number; z: number; yaw: number }[], yours: (x: number, z: number) => boolean, near: number) => {
    if (!o.renderer || dead) return;
    const { buildCrowd } = await import("../crowd3d");
    const ours = { shirt: o.shirt, trim: o.trim }, theirs = { shirt: String(opt.away ?? "#1f2937"), trim: String(opt.away2 ?? "#e5e7eb") };
    const light = { day: 1.02, golden: 0.98, night: 0.66 }[o.tod], tint = { day: "#ffffff", golden: "#ffeed6", night: "#e8ecff" }[o.tod];
    const fx = Number(opt.nearX ?? 1.5), fz = Number(opt.nearZ ?? -4);
    const mine = spots.filter((s) => yours(s.x, s.z)), other = spots.filter((s) => !yours(s.x, s.z));
    // the scorer's fans are up and bouncing; the other end just stands there
    for (const [list, group, mood, n] of [[mine, ours, "cheer", near], [other, theirs, "idle", 0]] as const) {
      if (!list.length || dead) continue;
      const crowd = await buildCrowd(T, o.renderer, {
        seed: o.seed + (mood === "idle" ? 5 : 0), tier, spots: list, groups: [group], dress: "fan", focus: [fx, 1.4, fz], near: n, nearMenOnly: true, plainTops: true, light, tint, mood,
        nearCut: 1.5, faces: true,
        // the scorer's own fans leap with him: on the beats the scene names (not on Low: two more pictures a look)
        ...(mood === "cheer" && opt.beats && tier !== "low" ? { beats: String(opt.beats).split(",").map(Number).filter(Number.isFinite) } : {}),
      });
      if (dead) { crowd.dispose(); return; }
      crowd.root.userData.cameraPass = true;
      G.add(crowd.root);
      let was = -1;
      ticks.push((t, dt, camera) => { const step = was < 0 || t < was ? dt : Math.min(0.1, t - was); was = t; if (camera) crowd.update(step, t, camera); });
      closers.push(() => crowd.dispose());
    }
  };

  const bigGround = async (mats: any) => {
    const { stadiumNight } = await import("../houseLook/stadiumNight");
    const shape: BowlShape = { left: -CORNER.pitchW - CORNER.beside, right: CORNER.beside, back: -CORNER.behind, front: CORNER.pitchL + CORNER.behind, r: CORNER.r };
    const terraces = size === "medium" ? 3 : Math.max(4, Math.min(8, Math.round(capacity / 8500)));
    const rise = size === "medium" ? 3.4 : Math.max(5.5, Math.min(11, capacity / 6000));
    const st = await stadiumNight(T, G, {
      mats, shape, terraces, rise, seat: away ? String(opt.away ?? "#26375a") : o.shirt,
      lowColour: night ? "#4a5060" : "#8b9099", colour: night ? "#2c3343" : "#59616d",
    });
    if (dead) { st.dispose(); return; }
    st.group.userData.cameraPass = true;
    closers.push(() => st.dispose());
    const shell = st.group.children[1];
    if (!night) for (const m of st.group.children) {
      // by day the lamps are off: no glow, the lamp glass a plain pale grey
      if (m.material.blending === T.AdditiveBlending) m.visible = false;
      else if (m.material.isMeshBasicMaterial) { m.material.color.set(golden ? "#d9c7a8" : "#cfd6dc"); m.material.toneMapped = true; m.material.fog = true; }
      // the light the pitch throws back up under the roof: without it the underside is a black band
      else if (m === shell) { m.material.emissive.set(golden ? "#5a4c3c" : "#4c545e"); m.material.emissiveIntensity = 0.6; }
    }
    roofSteel(st.path, st.dims);
    await boards(offsetPath(st.path, -1.35), 0.92);
    // the crowd: every seat near the flag, fewer far across the pitch (a far fan is a dot)
    const low = tier === "low", d = st.dims;
    const R0 = 46, near = (x: number, z: number) => Math.hypot(x, z) < R0;
    const gap = (salt: number) => (i: number) => rnd(i + salt) < 0.05;
    const rows = low ? [1.2] : [0.65, 1.7];
    const upper = Math.max(3, Math.round((d.rakeY1 - d.rakeY0) / 0.78));
    const spots = [
      ...bowlSpots(st.path, d, { lowRows: rows, upperRows: low ? Math.ceil(upper / 2) : upper, spacing: low ? 0.72 : 0.62, upperSpacing: low ? 0.8 : 0.64, keep: near, gap: gap(1) }),
      ...bowlSpots(st.path, d, { lowRows: [1.2], upperRows: Math.ceil(upper / 2), spacing: low ? 1.7 : 0.95, upperSpacing: low ? 1.8 : 1.0, keep: (x, z) => !near(x, z), gap: gap(7) }),
    ];
    // at home the whole ground is yours but one far block; away, your fans have this corner and nothing else
    const yours = away ? (x: number, z: number) => x > -15 && z < 17 : (x: number, z: number) => !(x < -52 && z > 62);
    await fans(spots, yours, { low: 10, medium: 18, high: 28 }[tier]);
  };

  /** Under the roof near the flag: a beam every 4.5 m from the back wall to the front edge, and rails along it. One draw. */
  const roofSteel = (path: ReturnType<typeof bowlPath>, d: ReturnType<typeof bowlDims>) => {
    const pos: number[] = [], tone: number[] = [], idx: number[] = [], REACH = 62, y1 = d.roofY + 0.06;
    // a steel's thin sides a shade under its face: it reads as a beam, not a stripe
    const quad = (a: number[], b: number[], c: number[], e: number[], k = 1) => { const i = pos.length / 3; pos.push(...a, ...b, ...c, ...e); for (let q = 0; q < 12; q++) tone.push(k); idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    const from = d.roofFront + 0.42, to = d.backOut - 0.05, w = 0.13, h = 0.36;
    for (const p of along(path, from, 4.5, 1)) {
      if (Math.hypot(p.x, p.z) > REACH) continue;
      const tx = -p.nz * w, tz = p.nx * w, ex = p.x + p.nx * (to - from), ez = p.z + p.nz * (to - from), y0 = y1 - h;
      quad([p.x - tx, y0, p.z - tz], [p.x + tx, y0, p.z + tz], [ex + tx, y0, ez + tz], [ex - tx, y0, ez - tz]);
      for (const s of [-1, 1]) quad([p.x + s * tx, y0, p.z + s * tz], [p.x + s * tx, y1, p.z + s * tz], [ex + s * tx, y1, ez + s * tz], [ex + s * tx, y0, ez + s * tz], 0.68);
    }
    for (let out = from + 1.5; out < to; out += 2.1) {
      const a = offsetPath(path, out), b = offsetPath(path, out + 0.12);
      for (let i = 0; i < a.length - 1; i++) {
        if (Math.hypot(a[i].x, a[i].z) > REACH) continue;
        quad([a[i].x, y1 - 0.15, a[i].z], [b[i].x, y1 - 0.15, b[i].z], [b[i + 1].x, y1 - 0.15, b[i + 1].z], [a[i + 1].x, y1 - 0.15, a[i + 1].z]);
        quad([a[i].x, y1 - 0.15, a[i].z], [a[i].x, y1, a[i].z], [a[i + 1].x, y1, a[i + 1].z], [a[i + 1].x, y1 - 0.15, a[i + 1].z], 0.68);
      }
    }
    const g = keep(new T.BufferGeometry());
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new T.Float32BufferAttribute(tone, 3)); g.setIndex(idx); g.computeBoundingSphere();
    // its own flat colour, no light on it: a lamp on the thin side of a beam drew a pale line that flickered as the
    // camera moved. Pushed back a hair: a beam seen dead along its side would print a line through the roof's front edge
    const m = new T.Mesh(g, keep(new T.MeshBasicMaterial({ color: night ? "#1b1d22" : golden ? "#8a7a66" : "#87919c", vertexColors: true, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })));
    m.userData.cameraPass = true; G.add(m);
  };

  /** Lit advert boards along a line (our own invented brands, look H's picture), scrolling slowly. One draw. */
  const boards = async (line: { x: number; z: number; nx: number; nz: number; s: number }[], h: number) => {
    const { hTexture } = await import("../style3d/real/assets");
    const map = (await hTexture(T, "led.webp", { repeat: true }).catch(() => null))?.clone();
    if (dead) return;
    if (map) { map.wrapS = T.RepeatWrapping; map.needsUpdate = true; keep(map); }
    const pos: number[] = [], uv: number[] = [], idx: number[] = [], len = h * 9.2;
    // the face, seen from the pitch: the line runs with the outside on its left or right, so u runs with it to read the right way round
    for (const p of line) { pos.push(p.x, 0.02, p.z, p.x, 0.02 + h, p.z); const u = p.s / len; uv.push(u, 0.02, u, 0.98); }
    for (let i = 0; i < line.length - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = keep(new T.BufferGeometry());
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere();
    const mat = keep(new T.MeshBasicMaterial({ map, color: new T.Color(map ? "#ffffff" : o.shirt).multiplyScalar(night ? 0.95 : 0.88), side: T.DoubleSide }));
    const m = new T.Mesh(g, mat); m.userData.cameraPass = true; G.add(m);
    if (map) ticks.push((t) => { map.offset.x = (t * 0.016) % 1; });
  };

  const smallGround = async (M: any, mats: any) => {
    const { mergeGeometries } = await import("three/examples/jsm/utils/BufferGeometryUtils.js");
    if (dead) return;
    const white = keep(new T.MeshStandardMaterial({ color: "#e9ebe6", roughness: 0.55 }));
    // the rail: a post every 2.4 m, one bar on top, 2.6 m outside the lines all the way round
    const off = 2.6, x0 = -CORNER.pitchW - off, x1 = off, z0 = -off, z1 = CORNER.pitchL + off, parts: any[] = [];
    const bx = (w: number, h: number, d: number, x: number, y: number, z: number) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
    for (const z of [z0, z1]) { parts.push(bx(x1 - x0, 0.06, 0.06, (x0 + x1) / 2, 1.02, z)); for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 30) parts.push(bx(0.07, 1.02, 0.07, x, 0.51, z)); }
    for (const x of [x0, x1]) { parts.push(bx(0.06, 0.06, z1 - z0, x, 1.02, (z0 + z1) / 2)); for (let z = z0; z <= z1 + 0.01; z += (z1 - z0) / 46) parts.push(bx(0.07, 1.02, 0.07, x, 0.51, z)); }
    const rail = shadowed(new T.Mesh(keep(mergeGeometries(parts, false)), white), true); for (const g of parts) g.dispose();
    rail.userData.cameraPass = true; G.add(rail);
    // the path the fans stand on, outside the rail
    const { houseGround } = await import("../houseLook/ground");
    if (dead) return;
    const gd = houseGround(T, G, { area: "corner", tier, mats });
    gd.path([[x0, z0 - 1.1], [x1 + 1.1, z0 - 1.1]], { kind: "gravel", width: 2.0, smooth: false, fade: 0 });
    gd.path([[x1 + 1.1, z0 - 1.1], [x1 + 1.1, 60]], { kind: "gravel", width: 2.0, smooth: false, fade: 0 });
    gd.done();
    // one low covered stand behind the goal end: three steps, a pitched tin roof on posts, the club's colour on its front
    const sx0 = -46, sx1 = -12, back: any[] = [], tin: any[] = [];
    for (let k = 0; k < 3; k++) back.push(M.boxGeometryM(T, sx1 - sx0, 0.42 * (k + 1), 0.9).translate((sx0 + sx1) / 2, 0.21 * (k + 1), -5.2 - k * 0.9));
    back.push(M.boxGeometryM(T, sx1 - sx0, 3.4, 0.2).translate((sx0 + sx1) / 2, 1.7, -7.6));
    const steps = shadowed(new T.Mesh(keep(mergeGeometries(back, false)), mats.concrete({ colour: "#9a9c9d" })), true); steps.userData.cameraPass = true; G.add(steps); for (const g of back) g.dispose();
    for (let x = sx0; x <= sx1 + 0.01; x += (sx1 - sx0) / 6) tin.push(bx(0.12, 3.0, 0.12, x, 1.5, -4.7));
    const posts = shadowed(new T.Mesh(keep(mergeGeometries(tin, false)), white), true); posts.userData.cameraPass = true; G.add(posts); for (const g of tin) g.dispose();
    const roofG = keep(new T.BoxGeometry(sx1 - sx0 + 1, 0.12, 3.9)), roof = shadowed(new T.Mesh(roofG, keep(new T.MeshStandardMaterial({ color: "#6f7a80", roughness: 0.6 }))), true);
    roof.position.set((sx0 + sx1) / 2, 3.25, -6.1); roof.rotation.x = -0.13; roof.userData.cameraPass = true; G.add(roof);
    const fasc = new T.Mesh(keep(new T.BoxGeometry(sx1 - sx0 + 1, 0.42, 0.06)), keep(new T.MeshStandardMaterial({ color: o.shirt, roughness: 0.7 }))); fasc.position.set((sx0 + sx1) / 2, 2.95, -4.2); fasc.userData.cameraPass = true; G.add(fasc);
    // four floodlight poles
    const lamp = keep(new T.MeshBasicMaterial({ color: night ? new T.Color("#fff4d6").multiplyScalar(1.7) : new T.Color("#cfd6dc"), toneMapped: !night, fog: !night })), poles: any[] = [], heads: any[] = [];
    for (const [px, pz] of [[7, -7], [-75, -7], [7, 60], [-75, 60]]) { const c = new T.CylinderGeometry(0.1, 0.16, 13, 8); c.translate(px, 6.5, pz); poles.push(c); for (const dx of [-0.7, 0.7]) heads.push(bx(1.1, 0.7, 0.3, px + dx, 13.1, pz)); }
    const pm = new T.Mesh(keep(mergeGeometries(poles, false)), keep(new T.MeshStandardMaterial({ color: "#8d949b", roughness: 0.6 }))), hm = new T.Mesh(keep(mergeGeometries(heads, false)), lamp);
    pm.userData.cameraPass = hm.userData.cameraPass = true; G.add(pm, hm); for (const g of [...poles, ...heads]) g.dispose();
    // the world beyond: trees and rooftops, so a small ground sits in a small town
    const [{ houseScenery, rowSpots, clumpSpots }, { resolveLook }] = await Promise.all([import("../houseLook/scenery"), import("../houseLook/baseline")]);
    if (dead) return;
    const sun = { position: new T.Vector3(...kit.def.sunDir).multiplyScalar(50), target: { position: new T.Vector3() } };
    const wrap = new T.Group(); wrap.userData.cameraPass = true; G.add(wrap);
    const scn = houseScenery(T, wrap, { area: "corner", tier, look: resolveLook(night ? "night" : golden ? "goldenHour" : "day"), sun, mats, shadowMap: false, seed: o.seed });
    scn.trees([...rowSpots(5, -74, -17, 14, -16, 5.5, { jitter: 1.6 }), ...rowSpots(8, 14, -12, 15, 90, 6, { jitter: 1.8 }), ...clumpSpots(3, 12, -20, 6, 6)]);
    scn.trees([...rowSpots(12, -110, 118, 40, 118, 7, { jitter: 3 }), ...rowSpots(13, -92, -10, -92, 118, 7, { jitter: 3 })], { far: true });
    scn.backdrop({ kind: "town", inner: 120, centre: [-34, 52], seed: o.seed });
    // the fans: along the rail, two deep near the flag, thinning out; on the stand's steps
    const spots: { x: number; y: number; z: number; yaw: number }[] = [];
    const share = Math.max(0.25, Math.min(1, capacity / 3500));
    const add = (x: number, y: number, z: number, yaw: number, p: number) => { if (R.next() < p) spots.push({ x: x + (R.next() - 0.5) * 0.2, y, z: z + (R.next() - 0.5) * 0.12, yaw: yaw + (R.next() - 0.5) * 0.5 }); };
    for (let x = x1; x > x0; x -= 0.66) { const k = Math.max(0.25, 1 - Math.abs(x) / 60) * share; add(x, 0, z0 - 0.5, 0, 0.95 * k); add(x + 0.3, 0, z0 - 1.2, 0, 0.6 * k); }
    for (let z = z0; z < 70; z += 0.66) { const k = Math.max(0.2, 1 - Math.abs(z) / 50) * share; add(x1 + 0.5, 0, z, -Math.PI / 2, 0.95 * k); add(x1 + 1.2, 0, z + 0.3, -Math.PI / 2, 0.55 * k); }
    for (let a = 0; a < 5; a++) { const an = (a / 4) * (Math.PI / 2); add(x1 + 0.55 * Math.cos(an) * 1.2, 0, z0 - 0.55 * Math.sin(an) * 1.2, -Math.PI / 2 + an, 0.95); }
    for (let k = 0; k < 3; k++) for (let x = sx0 + 0.6; x < sx1 - 0.4; x += 0.64) add(x, 0.42 * (k + 1), -5.2 - k * 0.9, 0, 0.72 * share);
    await fans(spots, () => true, { low: 10, medium: 16, high: 24 }[tier]);
  };

  /** 0..1, the same for the same number. */
  const rnd = (i: number) => { let h = Math.imul((i + 1) ^ (o.seed * 7919), 2654435761); h = Math.imul(h ^ (h >>> 15), 2246822519); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };

  return {
    group: G,
    ready: build(),
    update(t, dt, camera) { for (const f of ticks) f(t, dt, camera); },
    dispose() { dead = true; for (const f of closers) f(); for (const d of disp) d?.dispose?.(); },
  };
}

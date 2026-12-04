/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE JEWELLER'S DISPLAYS (look round 6, 4 Dec 2026). Harry, after round 5 made the pieces real size: the piece
 * read as "a tiny grey speck in a case, and the big lit wall niche behind it is empty". Three parts, all at
 * real size (a ring 2 cm, a watch case 4 cm, a necklace's bust 31 cm). Never scale a piece up.
 *
 *  - closeShot: the counter card's camera is a jeweller's counter shot. A long lens (CLOSE_FOV, 26 degrees)
 *    from outside the case, so the piece fills about 70% of the frame's width (a watch) or half its height
 *    (a necklace on its bust), with the case's posts and lid out of the picture.
 *  - makeSparkle: a few soft glints that come and go on a piece (one Points draw). Peak 0.7 in linear light,
 *    under the finishing pass's glow threshold: a twinkle, never a glare.
 *  - dressNiches: each wall niche gets a velvet ring tray (eight rings, some with a stone), a velvet bust with a
 *    necklace and a pendant, and a velvet watch stand with three watches. Every piece is a loose mesh in one
 *    of four shared materials (velvet, gold, silver, stone): freezeStatic (../freezeStatic.ts) joins them,
 *    about four draws for all five niches. The stones also get glints (one more Points draw).
 */

/** The counter card's lens, degrees (vertical): a long lens, like a product shot over a jeweller's counter. */
export const CLOSE_FOV = 26;
/** A piece's size as it stands (metres): its widest side across, and its height. */
export interface PieceFit { w: number; h: number }
/** Part of the frame's width / height the piece fills in the close shot. */
const FILL_W = 0.85, FILL_H = 0.6;

/**
 * Where the camera stands and looks for the close shot of a piece standing at (x, y0, z) (y0: the top of its
 * riser). From the front, a little right and above, at the distance the long lens needs to fit it.
 */
export function closeShot(x: number, y0: number, z: number, fit: PieceFit, aspect: number, fov = CLOSE_FOV): { cam: [number, number, number]; look: [number, number, number]; d: number } {
  const t = Math.tan((fov * Math.PI) / 360);
  const d = Math.max(fit.w / (FILL_W * 2 * t * Math.max(0.2, aspect)), fit.h / (FILL_H * 2 * t));
  const yc = y0 + fit.h * 0.5;
  return { cam: [x + d * 0.1, yc + d * 0.26, z + d], look: [x, yc, z], d };
}

/** A soft four-ray glint, white in the middle (alpha in the picture; the colour comes from each point). */
function glintCanvas(): HTMLCanvasElement {
  const S = 64, c = document.createElement("canvas"); c.width = c.height = S;
  const g = c.getContext("2d")!;
  const rg = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  rg.addColorStop(0, "rgba(255,255,255,1)"); rg.addColorStop(0.18, "rgba(255,255,255,0.55)"); rg.addColorStop(0.45, "rgba(255,255,255,0.08)"); rg.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = rg; g.fillRect(0, 0, S, S);
  for (const [w, h] of [[S, 3], [3, S]]) {
    const lg = w > h ? g.createLinearGradient(0, 0, S, 0) : g.createLinearGradient(0, 0, 0, S);
    lg.addColorStop(0, "rgba(255,255,255,0)"); lg.addColorStop(0.5, "rgba(255,255,255,0.9)"); lg.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = lg; g.fillRect((S - w) / 2, (S - h) / 2, w, h);
  }
  return c;
}
let GLINT: any = null;
const glintTex = (T: any) => {
  if (!GLINT) { GLINT = new T.CanvasTexture(glintCanvas()); GLINT.colorSpace = T.SRGBColorSpace; }
  return GLINT;
};

/** A seeded 0..1 random. */
const rnd = (seed: number) => { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

export interface Sparkle {
  points: any;
  /** Put the glints on this mesh (in its own space), at `n` of its points in its upper part; size in metres. */
  setOn: (mesh: any, size: number, seed: number) => void;
  /** Twinkle: `t` seconds, `k` 0..1 how present (0 hides it). */
  step: (t: number, k: number) => void;
  dispose: () => void;
}

/**
 * Glints that come and go. `positions` (optional, world): fixed points (the niche stones). Without them, the glints
 * wait for setOn. Each point flashes briefly on its own beat (a sharp pulse), so one or two are lit at a time.
 */
export function makeSparkle(T: any, n: number, positions?: number[], size = 0.01): Sparkle {
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  if (positions) pos.set(positions.slice(0, n * 3));
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(pos, 3));
  g.setAttribute("color", new T.BufferAttribute(col, 3));
  const m = new T.PointsMaterial({ size, map: glintTex(T), vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, fog: false, sizeAttenuation: true, depthTest: !!positions });
  const points = new T.Points(g, m);
  points.frustumCulled = false;
  points.renderOrder = 3;
  points.visible = !!positions;
  const r = rnd(7);
  const beat = Array.from({ length: n }, () => ({ w: 0.9 + r() * 1.4, ph: r() * Math.PI * 2, warm: r() }));
  let owner: any = null;
  return {
    points,
    setOn: (mesh, sz, seed) => {
      if (owner === mesh) return;
      owner = mesh;
      const p = mesh.geometry?.attributes?.position;
      if (!p) return;
      mesh.geometry.computeBoundingBox?.();
      const bb = mesh.geometry.boundingBox;
      const v = new T.Vector3(), rr = rnd(seed);
      // only where the piece's own picture is bright (metal and stones, not the dark bust or cushion): read it
      // small, once, when it can be drawn (a packed KTX2 picture cannot: then any point in the upper part)
      const uv = mesh.geometry.attributes.uv;
      let bright: ((i: number) => boolean) | null = null;
      try {
        const img = mesh.material?.map?.image;
        if (uv && img && (img.width ?? 0) > 0 && !mesh.material.map.isCompressedTexture) {
          const S = 64, cv = document.createElement("canvas"); cv.width = cv.height = S;
          const cg = cv.getContext("2d", { willReadFrequently: true })!;
          cg.drawImage(img, 0, 0, S, S);
          const px = cg.getImageData(0, 0, S, S).data, flip = mesh.material.map.flipY;
          const u2 = new T.Vector2();
          bright = (i) => {
            u2.fromBufferAttribute(uv, i);
            const x = Math.min(S - 1, Math.max(0, Math.floor((u2.x - Math.floor(u2.x)) * S)));
            const fy = u2.y - Math.floor(u2.y), y = Math.min(S - 1, Math.max(0, Math.floor((flip ? 1 - fy : fy) * S)));
            const o = (y * S + x) * 4;
            return 0.3 * px[o] + 0.55 * px[o + 1] + 0.15 * px[o + 2] > 150;
          };
        }
      } catch { bright = null; }
      let k = 0;
      for (let tries = 0; k < n && tries < 6000; tries++) {
        const idx = Math.floor(rr() * p.count);
        v.fromBufferAttribute(p, idx);
        // the upper two thirds: the bezel, the crown, the pendant, the chain on the chest (not the cushion or the plinth)
        if (bb && (v.y - bb.min.y) / Math.max(1e-6, bb.max.y - bb.min.y) < 0.33) continue;
        if (bright && tries < 5000 && !bright(idx)) continue;
        pos[k * 3] = v.x; pos[k * 3 + 1] = v.y; pos[k * 3 + 2] = v.z; k++;
      }
      g.attributes.position.needsUpdate = true;
      mesh.add(points);
      m.size = sz;
    },
    step: (t, k) => {
      points.visible = k > 0.02;
      if (!points.visible) return;
      for (let i = 0; i < n; i++) {
        const b = beat[i];
        const s = Math.max(0, Math.sin(t * b.w + b.ph));
        const a = Math.pow(s, 6) * 0.75 * k; // a brief flash, peak 0.75: under the glow threshold
        col[i * 3] = a; col[i * 3 + 1] = a * (0.94 + 0.04 * b.warm); col[i * 3 + 2] = a * (0.86 + 0.12 * (1 - b.warm));
      }
      g.attributes.color.needsUpdate = true;
    },
    dispose: () => { g.dispose(); m.dispose(); },
  };
}

export interface NicheOpts {
  /** The niches' centres along x. */
  xs: number[];
  /** The shelf's top (y) and the line the pieces stand on (z). */
  shelfTop: number;
  z: number;
  tier: "low" | "medium" | "high";
  velvetM: any;
  /** The light pool's material (additive), laid on the shelf under the pieces. */
  poolM?: any;
}

/**
 * Fill the wall niches with real-size dressing (see the top). Returns the stones' world positions (for the glints)
 * and how many pieces were added.
 */
export function dressNiches(T: any, scene: any, o: NicheOpts): { stones: number[]; pieces: number; mats: any[] } {
  const lo = o.tier === "low";
  const seg = (n: number) => (lo ? Math.max(4, Math.round(n * 0.6)) : n);
  const goldM = new T.MeshStandardMaterial({ color: "#e4b65c", metalness: 1, roughness: 0.24, envMapIntensity: 1.35 });
  const silverM = new T.MeshStandardMaterial({ color: "#e3e7ee", metalness: 1, roughness: 0.2, envMapIntensity: 1.35 });
  // a cut stone: clear, very glossy, a faint cool light of its own so it reads at the back of the niche
  const stoneM = new T.MeshStandardMaterial({ color: "#f4f8ff", metalness: 0, roughness: 0.05, envMapIntensity: 2.2, emissive: "#a9c8ff", emissiveIntensity: 0.35 });
  const velvet = o.velvetM;
  let pieces = 0;
  const stones: number[] = [];
  const put = (geo: any, m: any, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
    const me = new T.Mesh(geo, m);
    me.position.set(x, y, z); me.rotation.set(rx, ry, rz);
    scene.add(me); pieces++;
    return me;
  };
  // ── shared shapes, real size ──
  const R_RING = 0.0095; // a ring: 19 mm across the inside, a 1.8 mm band
  const ringG = new T.TorusGeometry(R_RING, 0.0018, seg(4), seg(10));
  const stoneG = new T.OctahedronGeometry(0.0035);
  const pillowG = new T.CylinderGeometry(0.022, 0.022, 0.05, seg(10)).rotateZ(Math.PI / 2); // a wrist pillow, along x
  const strapG = new T.TorusGeometry(0.0245, 0.0055, seg(4), seg(14)).rotateY(Math.PI / 2); // round the pillow
  const caseG = new T.CylinderGeometry(0.019, 0.019, 0.01, seg(12)); // a 38 mm case, 10 mm thick
  const dialG = new T.CircleGeometry(0.0155, seg(12));
  // the bust: a neck on sloping shoulders and a chest, on a round foot; flattened front to back
  const bustPts = [[0.062, 0], [0.062, 0.012], [0.03, 0.022], [0.027, 0.09], [0.09, 0.15], [0.118, 0.19], [0.11, 0.225], [0.07, 0.243], [0.036, 0.255], [0.032, 0.31], [0, 0.312]].map(([r, y]) => new T.Vector2(r, y));
  const bustG = new T.LatheGeometry(bustPts, seg(14)).scale(1, 1, 0.5);
  /** The chain round the bust's neck, falling to a point on the chest (follows the flattened bust's surface). */
  const chainG = (() => {
    const pts: any[] = [];
    for (let k = 0; k < 40; k++) {
      const a = (k / 40) * Math.PI * 2, front = Math.max(0, Math.cos(a));
      const y = 0.236 - 0.044 * Math.pow(front, 1.6);
      const rx = 0.068 + 0.03 * front, rz = 0.5 * (0.074 + 0.075 * front) + 0.004;
      pts.push(new T.Vector3(Math.sin(a) * rx, y, Math.cos(a) * rz));
    }
    return new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), seg(40), 0.0022, seg(4), true);
  })();
  const pendantG = new T.OctahedronGeometry(0.008).scale(0.85, 1.4, 0.6);
  /** The back board (velvet over a panel, 1.0 x 0.6 m) and a necklace hanging on it: a 45 cm chain from a hook. */
  const boardG = new T.BoxGeometry(1.0, 0.6, 0.02);
  const HANG_DROP = 0.17;
  const hangG = (() => {
    // a 45 cm chain hanging from its hook: a deep U (near enough a catenary)
    const pts: any[] = [];
    for (let k = 0; k <= 24; k++) { const t = (k / 24) * 2 - 1; pts.push(new T.Vector3(t * 0.055 * (1 - 0.35 * (1 - t * t)), -HANG_DROP * (1 - t * t), 0)); }
    return new T.TubeGeometry(new T.CatmullRomCurve3(pts), seg(20), 0.0018, seg(3), false);
  })();
  const hookG = new T.CylinderGeometry(0.004, 0.004, 0.012, seg(8)).rotateX(Math.PI / 2);
  const studG = new T.TorusGeometry(0.006, 0.0012, seg(4), seg(8));

  o.xs.forEach((X, i) => {
    const y0 = o.shelfTop, z = o.z;
    const goldNiche = i % 2 === 0;
    const metal = (k: number) => ((k + i) % 3 === 0) === goldNiche ? silverM : goldM;
    // ── a ring tray on the left: velvet, eight rings standing in two rows of slots ──
    const tx = X - 0.31;
    put(new T.BoxGeometry(0.28, 0.022, 0.15), velvet, tx, y0 + 0.011, z);
    for (let row = 0; row < 2; row++) for (let c = 0; c < 4; c++) {
      const k = row * 4 + c, rx = tx - 0.09 + c * 0.06, rz = z - 0.035 + row * 0.07, ry = y0 + 0.022 + R_RING - 0.004;
      put(ringG, metal(k), rx, ry, rz);
      if ((k + i) % 2 === 0) {
        const sy = ry + R_RING + 0.0045;
        put(stoneG, stoneM, rx, sy, rz);
        stones.push(rx, sy, rz);
      }
    }
    // ── a bust in the middle, a necklace on it with a stone pendant ──
    const bz = z - 0.03;
    put(bustG, velvet, X, y0, bz);
    const chainM = goldNiche ? goldM : silverM;
    put(chainG, chainM, X, y0, bz);
    const py = y0 + 0.236 - 0.044 - 0.012, pz = bz + 0.5 * 0.149 + 0.009;
    put(pendantG, stoneM, X, py, pz);
    stones.push(X, py, pz);
    // ── a watch stand on the right: a velvet step and three pillows, a watch round each ──
    const wx = X + 0.3;
    put(new T.BoxGeometry(0.24, 0.05, 0.11), velvet, wx, y0 + 0.025, z);
    const th = 0.9; // the face turned this far (radians) from straight up towards you
    for (let k = 0; k < 3; k++) {
      const px = wx - 0.075 + k * 0.075, py2 = y0 + 0.05 + 0.022;
      put(pillowG, velvet, px, py2, z);
      const m = metal(k + 1);
      put(strapG, m, px, py2, z);
      const dy = Math.cos(th) * 0.031, dz = Math.sin(th) * 0.031;
      put(caseG, m, px, py2 + dy, z + dz, th);
      put(dialG, velvet, px, py2 + Math.cos(th) * 0.0365, z + Math.sin(th) * 0.0365, th - Math.PI / 2);
      if (k !== 1) stones.push(px + 0.012, py2 + Math.cos(th) * 0.038, z + Math.sin(th) * 0.034);
    }
    // ── a velvet board at the back of the niche: five necklaces hanging from it (45 cm chains), earrings under them ──
    const boardZ = z - 0.2, boardH = 0.6, boardY = y0 + boardH / 2;
    put(boardG, velvet, X, boardY, boardZ);
    for (let k = 0; k < 5; k++) {
      const hx = X - 0.4 + k * 0.2, top = boardY + boardH / 2 - 0.05, m = (k + i) % 2 === 0 ? (goldNiche ? goldM : silverM) : (goldNiche ? silverM : goldM);
      put(hookG, m, hx, top + 0.006, boardZ + 0.016);
      put(hangG, m, hx, top, boardZ + 0.016);
      const gy = top - HANG_DROP - 0.012;
      put(pendantG, stoneM, hx, gy, boardZ + 0.02);
      stones.push(hx, gy, boardZ + 0.024);
      // a pair of drop earrings between this necklace and the next
      if (k < 4) for (const ex of [-0.018, 0.018]) {
        const exx = hx + 0.1 + ex, ey = top - 0.07;
        put(studG, m, exx, ey, boardZ + 0.016);
        put(stoneG, stoneM, exx, ey - 0.012, boardZ + 0.018);
        if (ex < 0) stones.push(exx, ey - 0.012, boardZ + 0.022);
      }
    }
    // the niche light's pool on the shelf, under the pieces
    if (o.poolM) put(new T.PlaneGeometry(0.98, 0.34), o.poolM, X, y0 + 0.002, z, -Math.PI / 2).renderOrder = 1;
  });
  return { stones, pieces, mats: [goldM, silverM, stoneM] };
}

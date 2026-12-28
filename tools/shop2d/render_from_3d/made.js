/**
 * THE ELEVEN THINGS WITH NO 3D MODEL, BUILT HERE (25 Dec 2026, "one of each").
 *
 * The 3D shop has a model for every car, home, watch and chain. It has none for the phone, headphones, speakers,
 * console, tablet, TV, gaming PC, suit, painting, cap and sunglasses, so the flat shop showed old blocky drawings of
 * them. These are built from shapes and shot in the same studio (index.html), so all 33 pictures are one set.
 *
 * Each builder returns a THREE.Group standing on y = 0, facing +z, in metres (the studio scales and frames it).
 * Colours follow what your player wears in the game (lib/star/wearables.ts, at each thing's look level) and the
 * screens are our own: the phone's home screen, our goal celebration, a painting made from our 3D match.
 * No brands: every logo-sized mark is a plain shape.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { TessellateModifier } from "three/addons/modifiers/TessellateModifier.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const col = (h) => new THREE.Color(h);
const std = (color, roughness = 0.5, metalness = 0, more = {}) => new THREE.MeshPhysicalMaterial({ color: col(color), roughness, metalness, ...more });
const gloss = (color, more = {}) => std(color, 0.28, 0, { clearcoat: 1, clearcoatRoughness: 0.28, ...more });
/** A lit screen: its picture as it is (no light, no tone curve). */
const lit = (map, more = {}) => new THREE.MeshBasicMaterial({ map, toneMapped: false, ...more });
const glow = (color, k = 1) => new THREE.MeshBasicMaterial({ color: col(color).multiplyScalar(k), toneMapped: false });

const texLoader = new THREE.TextureLoader();
const tex = async (file, srgb = true) => { const t = await texLoader.loadAsync(`/tex/${file}`); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; return t; };
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8;
  return t;
}

function put(g, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m;
}
const rbox = (w, h, d, r, s = 5) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

function roundRect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}
/** A flat slab with round corners and a soft edge (a phone, a tablet), its middle at the origin, facing +z. */
function slab(w, h, d, r, bevel) {
  const g = new THREE.ExtrudeGeometry(roundRect(w - 2 * bevel, h - 2 * bevel, Math.max(0.0005, r - bevel)), { depth: d - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 6, curveSegments: 20 });
  g.translate(0, 0, -(d - 2 * bevel) / 2);
  return g;
}
/** A flat round-cornered picture, its texture filling it exactly. */
function face(w, h, r) {
  const g = new THREE.ShapeGeometry(roundRect(w, h, r), 20), p = g.getAttribute("position"), uv = g.getAttribute("uv");
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  return g;
}
/** A surface from a function of (u, v), smooth. */
function surf(nu, nv, f, closeU = false) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = f(i / nu, j / nv); pos.push(p.x, p.y, p.z); uv.push(i / nu, j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  if (closeU) { // the seam's two edges share one normal
    const n = g.getAttribute("normal");
    for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu; const s = V(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, s.x, s.y, s.z); n.setXYZ(b, s.x, s.y, s.z); }
  }
  return g;
}
const curve = (pts, closed = false) => new THREE.CatmullRomCurve3(pts.map((p) => V(...p)), closed, "centripetal");
const tube = (pts, r, n = 60, closed = false) => new THREE.TubeGeometry(curve(pts, closed), n, r, 14, closed);
/** A flat strap swept along a curve: `w` wide (along `side`), `t` thick, its edges round. */
function strap(c, w, t, n, side) {
  const K = 16, pos = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, p = c.getPointAt(u), tan = c.getTangentAt(u), s = side.clone().addScaledVector(tan, -side.dot(tan)).normalize(), nn = V(0, 0, 0).crossVectors(tan, s).normalize();
    for (let k = 0; k < K; k++) {
      const a = (k / K) * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a), e = 0.42;
      const x = Math.sign(cs) * Math.abs(cs) ** e * w / 2, y = Math.sign(sn) * Math.abs(sn) ** 0.8 * t / 2;
      const q = p.clone().addScaledVector(s, x).addScaledVector(nn, y); pos.push(q.x, q.y, q.z);
    }
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < K; k++) { const a = i * K + k, b = i * K + (k + 1) % K, c2 = a + K, d = b + K; idx.push(a, c2, d, a, d, b); }
  for (const [o, flip] of [[0, true], [n * K, false]]) for (let k = 1; k < K - 1; k++) flip ? idx.push(o, o + k, o + k + 1) : idx.push(o, o + k + 1, o + k);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// ── The phone: the game's own phone, front and back ─────────────────────
async function phone() {
  const g = new THREE.Group(), W = 0.0795, H = 0.1455, D = 0.0082, R = 0.0125;
  const frame = std("#6d737c", 0.32, 0.95), glassBlack = gloss("#050608"), screen = await tex("phone-screen.jpg");
  const body = (back) => {
    const p = new THREE.Group();
    put(p, slab(W, H, D, R, 0.0016), frame);
    put(p, face(W - 0.0026, H - 0.0026, R - 0.0013), glassBlack, 0, 0, D / 2 + 0.00008);
    put(p, face(W - 0.0062, H - 0.0062, R - 0.0031), lit(screen), 0, 0, D / 2 + 0.0002);
    put(p, rbox(0.0011, 0.021, 0.0034, 0.0005), frame, W / 2 + 0.0002, 0.026, 0);
    put(p, rbox(0.0011, 0.011, 0.0034, 0.0005), frame, -W / 2 - 0.0002, 0.036, 0);
    put(p, rbox(0.0011, 0.011, 0.0034, 0.0005), frame, -W / 2 - 0.0002, 0.021, 0);
    if (back) {
      put(p, face(W - 0.0026, H - 0.0026, R - 0.0013), std("#1b3f6b", 0.36, 0.55, { clearcoat: 0.8, clearcoatRoughness: 0.35 }), 0, 0, -D / 2 - 0.00008, 0, Math.PI, 0);
      const isl = put(p, slab(0.037, 0.037, 0.0026, 0.0095, 0.0008), std("#27527f", 0.3, 0.6, { clearcoat: 1, clearcoatRoughness: 0.28 }), 0.0155, H / 2 - 0.0245, -D / 2 - 0.0012);
      void isl;
      for (const [x, y] of [[0.0245, 0.0085], [0.0245, -0.0085], [0.0072, 0]]) {
        const lx = x, ly = H / 2 - 0.0245 + y, lz = -D / 2 - 0.0026;
        put(p, new THREE.CylinderGeometry(0.0074, 0.0078, 0.0024, 40), std("#8d949d", 0.3, 0.95), lx, ly, lz - 0.0008, Math.PI / 2);
        put(p, new THREE.CylinderGeometry(0.006, 0.006, 0.0007, 40), gloss("#07090d"), lx, ly, lz - 0.0021, Math.PI / 2);
        put(p, new THREE.CircleGeometry(0.0034, 32), gloss("#142c4e"), lx, ly, lz - 0.00246, 0, Math.PI, 0);
        put(p, new THREE.CircleGeometry(0.0009, 16), glow("#a9d4ff", 0.9), lx + 0.0014, ly + 0.0016, lz - 0.0025, 0, Math.PI, 0);
      }
      put(p, new THREE.CircleGeometry(0.0021, 24), glow("#fff3d6", 0.9), 0.0072, H / 2 - 0.0245 + 0.0115, -D / 2 - 0.0026, 0, Math.PI, 0);
    }
    return p;
  };
  const lean = (p, x, z, ry) => { const h = new THREE.Group(); p.position.y = H / 2; h.add(p); h.rotation.set(-0.13, 0, 0); const o = new THREE.Group(); o.add(h); o.position.set(x, 0, z); o.rotation.y = ry; g.add(o); };
  const b = body(true); b.rotation.y = Math.PI; lean(b, -0.044, -0.034, 0.1);
  lean(body(false), 0.02, 0.014, -0.02);
  return g;
}

// ── Headphones: white, over the ear (worn: white band, grey cups) ────────
async function headphones() {
  const g = new THREE.Group(), white = std("#eceae4", 0.42, 0, { clearcoat: 0.35, clearcoatRoughness: 0.4 }), grey = std("#cfcdc7", 0.55), pad = std("#8f8f8c", 0.82), steel = std("#c4c9cf", 0.26, 0.95), dark = std("#2b2c30", 0.8);
  const R = 0.083, top = 0.172, y0 = 0.05;
  const arc = (r, up, a0, a1, n = 24) => { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * (i / n); p.push([Math.cos(a) * r, y0 + 0.03 + Math.sin(a) * up, 0]); } return p; };
  put(g, strap(curve(arc(R, top - y0 - 0.03, Math.PI * 0.965, Math.PI * 0.035)), 0.0285, 0.0062, 90, V(0, 0, 1)), white);
  put(g, strap(curve(arc(R - 0.0068, top - y0 - 0.0376, Math.PI * 0.86, Math.PI * 0.14)), 0.0265, 0.0088, 80, V(0, 0, 1)), pad);
  for (const s of [-1, 1]) {
    const side = new THREE.Group();
    // the slider and the yoke
    put(side, rbox(0.0032, 0.046, 0.0125, 0.0015), steel, s * (R - 0.0002), y0 + 0.027, 0);
    put(side, new THREE.TorusGeometry(0.036, 0.0024, 12, 48, Math.PI), steel, s * (R + 0.0015), y0 - 0.0005, 0, 0, Math.PI / 2, 0);
    // the cup: an oval shell, its plate and ring, the cushion
    const cup = new THREE.Group(), pr = [];
    for (const [r, x] of [[0.0005, 0.0162], [0.012, 0.0161], [0.022, 0.0155], [0.0285, 0.0136], [0.0318, 0.0098], [0.0325, 0.004], [0.0322, -0.003], [0.0305, -0.0065], [0.0005, -0.0066]]) pr.unshift(new THREE.Vector2(r, x));
    const shell = put(cup, new THREE.LatheGeometry(new THREE.SplineCurve(pr).getPoints(60), 64), white, 0, 0, 0, 0, 0, -Math.PI / 2); shell.scale.set(1.2, 1, 1);
    const ring = put(cup, new THREE.TorusGeometry(0.0205, 0.0009, 10, 64), steel, 0.01585, 0, 0, 0, Math.PI / 2, 0); ring.scale.set(1, 1.2, 1);
    const plate = put(cup, new THREE.CylinderGeometry(0.0198, 0.0198, 0.0009, 64), grey, 0.0159, 0, 0, 0, 0, -Math.PI / 2); plate.scale.set(1.2, 1, 1);
    const cush = put(cup, new THREE.TorusGeometry(0.0228, 0.0092, 22, 64), pad, -0.0118, 0, 0, 0, Math.PI / 2, 0); cush.scale.set(1, 1.2, 1.05);
    put(cup, new THREE.CylinderGeometry(0.022, 0.022, 0.001, 48), dark, -0.0068, 0, 0, 0, 0, -Math.PI / 2).scale.set(1.2, 1, 1);
    cup.position.set(s * (R + 0.0005), y0 - 0.002, 0); cup.scale.x = s; cup.rotation.z = s * -0.05; cup.rotation.y = s * -0.1;
    side.add(cup); g.add(side);
  }
  g.position.y = -(y0 - 0.002 - 0.0325 * 1.2);
  const o = new THREE.Group(); o.add(g); return o;
}

const woodTex = (base, dark, seed) => canvasTex(512, 1024, (c, w, h) => {
  let r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 150; i++) {
    const x = rnd() * w, a = 0.05 + rnd() * 0.16; c.strokeStyle = dark; c.globalAlpha = a; c.lineWidth = 0.6 + rnd() * 3.2; c.beginPath(); c.moveTo(x, 0);
    let xx = x; for (let y = 0; y <= h; y += 40) { xx += (rnd() - 0.5) * 7 + Math.sin(y / 170 + i) * 1.6; c.lineTo(xx, y); } c.stroke();
  }
  c.globalAlpha = 1;
});
const clothTex = (rep = 60) => { const t = canvasTex(64, 64, (c, w, h) => { c.fillStyle = "#808080"; c.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { c.fillStyle = (x + y) % 2 ? "#b4b4b4" : "#4c4c4c"; c.fillRect(x * 8 + 1, y * 8 + 1, 6, 6); } }, false); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); return t; };

// ── Speakers: a pair, walnut boxes ───────────────────────────────────────
async function speakers() {
  const g = new THREE.Group(), wood = std("#ffffff", 0.45, 0, { map: woodTex("#7a4a2a", "#3a1f10", 11), clearcoat: 0.35, clearcoatRoughness: 0.4 });
  const baffle = std("#17181b", 0.62), rubber = std("#0d0e10", 0.75), ring = std("#b9bec5", 0.28, 0.95), cone = std("#d9b45a", 0.55, 0.2, { bumpMap: clothTex(18), bumpScale: 0.6 }), cap = std("#1c1d21", 0.42);
  const one = () => {
    const s = new THREE.Group(), W = 0.2, H = 0.335, D = 0.22;
    const T = 0.024, face0 = D / 2 + T; // the front panel's thickness; where its face is
    put(s, rbox(W, H, D, 0.01), wood, 0, H / 2, 0);
    { const sh = roundRect(W - 0.004, H - 0.004, 0.009), hole = new THREE.Path(); hole.absarc(0, 0.118 - H / 2, 0.0675, 0, Math.PI * 2, true); sh.holes.push(hole);
      const q = new THREE.ExtrudeGeometry(sh, { depth: T - 0.004, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelOffset: -0.002, bevelSegments: 4, curveSegments: 72 }); put(s, q, baffle, 0, H / 2, D / 2 + 0.002); }
    put(s, new THREE.CircleGeometry(0.068, 64), std("#08090a", 0.9), 0, 0.118, D / 2 + 0.0008);
    const drv = (y, r, big) => {
      const z = face0;
      put(s, new THREE.TorusGeometry(r, r * 0.055, 14, 72), ring, 0, y, z);
      put(s, new THREE.RingGeometry(r * 0.72, r * 0.99, 72), rubber, 0, y, z + 0.0005);
      put(s, new THREE.TorusGeometry(r * 0.83, r * (big ? 0.095 : 0.05), 16, 72), rubber, 0, y, z + 0.0005);
      if (big) {
        const pr = []; for (let i = 0; i <= 20; i++) { const t = i / 20; pr.push(new THREE.Vector2(r * (0.2 + 0.56 * t), -r * 0.3 * (1 - t) ** 1.5)); }
        put(s, new THREE.LatheGeometry(pr, 72), cone, 0, y, z + 0.002, Math.PI / 2).material.side = THREE.DoubleSide;
        put(s, new THREE.SphereGeometry(r * 0.27, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), cap, 0, y, z - r * 0.22, Math.PI / 2).scale.set(1, 0.75, 1);
      } else {
        put(s, new THREE.SphereGeometry(r * 0.62, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), cone, 0, y, z, Math.PI / 2).scale.set(1, 0.6, 1);
      }
      for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + (k * Math.PI) / 2; put(s, new THREE.CylinderGeometry(0.0026, 0.0026, 0.002, 12), ring, Math.cos(a) * r * 1.0, y + Math.sin(a) * r * 1.0, z + r * 0.05, Math.PI / 2); }
    };
    drv(0.118, 0.07, true); drv(0.262, 0.03, false);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put(s, new THREE.CylinderGeometry(0.011, 0.012, 0.008, 20), rubber, x * 0.078, -0.002, z * 0.1);
    return s;
  };
  const a = one(); a.position.set(-0.125, 0.006, 0.05); a.rotation.y = 0.14; g.add(a);
  const b = one(); b.position.set(0.145, 0.006, -0.06); b.rotation.y = -0.2; g.add(b);
  return g;
}

/** A game pad: two grips, two sticks, a cross, four plain buttons. Lies face up, its front to +z. */
function gamepad(shell, dark, accent) {
  const g = new THREE.Group(), s = new THREE.Shape();
  s.moveTo(-0.03, 0.028); s.bezierCurveTo(-0.045, 0.034, -0.063, 0.032, -0.068, 0.018); s.bezierCurveTo(-0.077, -0.006, -0.083, -0.037, -0.077, -0.049); s.bezierCurveTo(-0.071, -0.061, -0.057, -0.056, -0.048, -0.042);
  s.bezierCurveTo(-0.041, -0.031, -0.034, -0.026, -0.025, -0.026); s.lineTo(0.025, -0.026); s.bezierCurveTo(0.034, -0.026, 0.041, -0.031, 0.048, -0.042); s.bezierCurveTo(0.057, -0.056, 0.071, -0.061, 0.077, -0.049);
  s.bezierCurveTo(0.083, -0.037, 0.077, -0.006, 0.068, 0.018); s.bezierCurveTo(0.063, 0.032, 0.045, 0.034, 0.03, 0.028); s.closePath();
  const b = 0.0105, geo = new THREE.ExtrudeGeometry(s, { depth: 0.011, bevelEnabled: true, bevelThickness: b, bevelSize: b * 0.62, bevelOffset: -b * 0.4, bevelSegments: 10, curveSegments: 24 });
  const top = 0.011 + b;
  put(g, geo, shell);
  for (const [x, y] of [[-0.0235, -0.0105], [0.0235, -0.0105]]) {
    put(g, new THREE.CylinderGeometry(0.0118, 0.0124, 0.0018, 40), dark, x, y, top + 0.0003, Math.PI / 2);
    put(g, new THREE.CylinderGeometry(0.0046, 0.0056, 0.0068, 24), dark, x, y, top + 0.0038, Math.PI / 2);
    put(g, new THREE.CylinderGeometry(0.0088, 0.0078, 0.0034, 40), dark, x, y, top + 0.0082, Math.PI / 2);
    put(g, new THREE.TorusGeometry(0.0072, 0.0013, 10, 40), dark, x, y, top + 0.0099);
  }
  put(g, rbox(0.0185, 0.0062, 0.0046, 0.0012), dark, -0.0475, 0.0115, top + 0.0012); put(g, rbox(0.0062, 0.0185, 0.0046, 0.0012), dark, -0.0475, 0.0115, top + 0.0012);
  for (const [x, y, c] of [[0, 0.0078, accent], [0, -0.0078, dark], [0.0078, 0, dark], [-0.0078, 0, dark]]) put(g, new THREE.CylinderGeometry(0.0034, 0.0036, 0.0042, 28), c, 0.0475 + x, 0.0115 + y, top + 0.0014, Math.PI / 2);
  put(g, slab(0.034, 0.018, 0.0018, 0.004, 0.0006), dark, 0, 0.0135, top + 0.0002);
  for (const x of [-0.0225, 0.0225]) put(g, rbox(0.0056, 0.0024, 0.0016, 0.0007), dark, x, 0.0205, top + 0.0004);
  for (const x of [-1, 1]) put(g, rbox(0.03, 0.009, 0.012, 0.004), dark, x * 0.0475, 0.0275, 0.0115);
  g.rotation.x = -Math.PI / 2;
  const o = new THREE.Group(); o.add(g); return o;
}

// ── Games console: a low graphite box and its pad ────────────────────────
async function consoleBox() {
  const g = new THREE.Group(), graphite = std("#34373d", 0.42, 0.25, { clearcoat: 0.4, clearcoatRoughness: 0.4 }), black = std("#0c0d10", 0.5), cream = std("#e9e3d6", 0.42, 0, { clearcoat: 0.4, clearcoatRoughness: 0.35 }), orange = std("#f08a24", 0.4);
  const W = 0.33, D = 0.24;
  put(g, rbox(W, 0.03, D, 0.009), graphite, 0, 0.02, 0);
  put(g, rbox(W - 0.012, 0.009, D - 0.012, 0.002), black, 0, 0.0385, 0);
  put(g, rbox(W - 0.0145, 0.003, 0.003, 0.0012), glow("#ff9a2e", 1), 0, 0.0385, D / 2 - 0.0052);
  put(g, rbox(W, 0.026, D, 0.009), cream, 0, 0.0555, 0);
  put(g, rbox(0.135, 0.0026, 0.002, 0.0009), black, 0.055, 0.0565, D / 2 + 0.0002);
  put(g, new THREE.CylinderGeometry(0.0048, 0.0048, 0.002, 28), orange, -0.137, 0.0565, D / 2 + 0.0002, Math.PI / 2);
  for (const x of [-0.106, -0.087]) put(g, rbox(0.011, 0.0046, 0.002, 0.0009), black, x, 0.0565, D / 2 + 0.0002);
  for (let i = 0; i < 15; i++) put(g, rbox(0.0034, 0.0012, 0.13, 0.0005), black, 0.03 + i * 0.0078, 0.0687, -0.012);
  for (const x of [-1, 1]) for (const z of [-1, 1]) put(g, new THREE.CylinderGeometry(0.011, 0.012, 0.006, 24), black, x * 0.13, 0.003, z * 0.085);
  const pad = gamepad(cream, std("#2a2c31", 0.55), orange); pad.scale.setScalar(1.22); pad.position.set(-0.035, 0.0, 0.235); pad.rotation.y = 0.3; g.add(pad);
  return g;
}

// ── Tablet: a tactics board, its pen ─────────────────────────────────────
async function tablet() {
  const g = new THREE.Group(), W = 0.252, H = 0.182, D = 0.0068, alu = std("#aeb4bb", 0.34, 0.92);
  const board = canvasTex(1440, 1040, (c, w, h) => {
    for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? "#2f9d55" : "#2a9150"; c.fillRect((i * w) / 12, 0, w / 12 + 1, h); }
    c.strokeStyle = "rgba(255,255,255,.92)"; c.lineWidth = 7; const m = 46;
    c.strokeRect(m, m + 70, w - 2 * m, h - 2 * m - 70); const cy = (h + 70) / 2;
    c.beginPath(); c.moveTo(w / 2, m + 70); c.lineTo(w / 2, h - m); c.stroke(); c.beginPath(); c.arc(w / 2, cy, 118, 0, 7); c.stroke();
    c.strokeRect(m, cy - 250, 210, 500); c.strokeRect(w - m - 210, cy - 250, 210, 500); c.strokeRect(m, cy - 115, 78, 230); c.strokeRect(w - m - 78, cy - 115, 78, 230);
    const man = (x, y, f, n, ink = "#fff") => { c.fillStyle = "rgba(0,0,0,.28)"; c.beginPath(); c.arc(x + 4, y + 7, 41, 0, 7); c.fill(); c.fillStyle = f; c.beginPath(); c.arc(x, y, 40, 0, 7); c.fill(); c.lineWidth = 6; c.strokeStyle = "#fff"; c.stroke(); c.fillStyle = ink; c.font = "900 44px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(n, x, y + 2); };
    const arrow = (pts, colr, dash) => { c.strokeStyle = colr; c.lineWidth = 13; c.lineCap = "round"; c.setLineDash(dash ? [28, 26] : []); c.beginPath(); c.moveTo(...pts[0]); c.quadraticCurveTo(...pts[1], ...pts[2]); c.stroke(); c.setLineDash([]); const a = Math.atan2(pts[2][1] - pts[1][1], pts[2][0] - pts[1][0]); c.fillStyle = colr; c.beginPath(); c.moveTo(pts[2][0] + Math.cos(a) * 34, pts[2][1] + Math.sin(a) * 34); c.lineTo(pts[2][0] + Math.cos(a + 2.5) * 34, pts[2][1] + Math.sin(a + 2.5) * 34); c.lineTo(pts[2][0] + Math.cos(a - 2.5) * 34, pts[2][1] + Math.sin(a - 2.5) * 34); c.fill(); };
    arrow([[760, 760], [930, 900], [1130, 850]], "#ffe14d", false); arrow([[900, cy], [1040, cy - 20], [1150, cy - 60]], "#ffe14d", true); arrow([[640, 330], [840, 190], [1080, 270]], "#ffffff", true);
    for (const [x, y, n] of [[110, cy, "1"], [330, 260, "2"], [300, 460, "5"], [300, 690, "6"], [330, 900, "3"], [560, 440, "4"], [560, 720, "8"], [620, 330, "7"], [735, 770, "11"], [880, cy, "9"]]) man(x, y, "#e23b3b", n);
    for (const [x, y, n] of [[1330, cy, "1"], [1120, 420, "5"], [1130, 690, "6"], [1010, 330, "2"], [1000, 800, "3"], [820, 480, "8"]]) man(x, y, "#2f6fe0", n);
    c.fillStyle = "#0e1a2a"; c.fillRect(0, 0, w, 84); c.fillStyle = "#fff"; c.font = "900 44px Inter, Arial"; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText("TACTICS", 46, 44);
    ["#e23b3b", "#2f6fe0", "#ffe14d", "#ffffff"].forEach((k, i) => { c.fillStyle = k; c.beginPath(); c.arc(w - 60 - i * 66, 42, 21, 0, 7); c.fill(); });
  });
  const t = new THREE.Group();
  put(t, slab(W, H, D, 0.013, 0.0015), alu);
  put(t, face(W - 0.0028, H - 0.0028, 0.0117), gloss("#050608"), 0, 0, D / 2 + 0.0001);
  put(t, face(W - 0.0175, H - 0.0175, 0.0052), lit(board), 0, 0, D / 2 + 0.00025);
  // a folding stand behind it
  const lean = new THREE.Group(); t.position.y = H / 2; lean.add(t); lean.rotation.x = -0.3; g.add(lean);
  put(g, slab(W * 0.98, 0.075, 0.0035, 0.008, 0.001), std("#22262d", 0.75), 0, 0.0018, 0.004, -Math.PI / 2);
  // the pen, lying in front
  const pen = new THREE.Group(), white = std("#f1f0ec", 0.4, 0, { clearcoat: 0.5, clearcoatRoughness: 0.3 });
  put(pen, new THREE.CylinderGeometry(0.0044, 0.0044, 0.145, 32), white); put(pen, new THREE.ConeGeometry(0.0044, 0.0135, 32), std("#3a3d43", 0.5), 0, 0.0793, 0); put(pen, new THREE.CylinderGeometry(0.00446, 0.00446, 0.004, 32), alu, 0, -0.058, 0);
  pen.rotation.set(0, 0, Math.PI / 2 + 0.0); const ph = new THREE.Group(); ph.add(pen); ph.position.set(0.02, 0.0044, 0.092); ph.rotation.y = 0.16; g.add(ph);
  return g;
}

// ── Big TV: our own goal celebration on it, a sound bar in front ──────────
async function tv() {
  const g = new THREE.Group(), W = 1.45, H = 0.836, D = 0.035, black = std("#0d0e11", 0.4, 0.4), metal = std("#3c4047", 0.32, 0.9);
  const y = 0.085 + H / 2;
  put(g, slab(W, H, D, 0.012, 0.004), black, 0, y, 0);
  put(g, face(W - 0.02, H - 0.02, 0.006), lit(await tex("tv-screen.jpg")), 0, y, D / 2 + 0.0006);
  for (const s of [-1, 1]) { // two slim feet
    put(g, rbox(0.022, 0.1, 0.03, 0.006), metal, s * 0.52, 0.052, 0); put(g, rbox(0.05, 0.012, 0.3, 0.005), metal, s * 0.52, 0.006, 0.02);
  }
  const cloth = std("#26282d", 0.95, 0, { bumpMap: clothTex(1), bumpScale: 1.2 }); cloth.bumpMap.repeat.set(90, 7);
  put(g, rbox(0.86, 0.062, 0.095, 0.026), cloth, 0, 0.034, 0.155);
  put(g, rbox(0.862, 0.006, 0.05, 0.002), std("#4a4e56", 0.4, 0.7), 0, 0.0655, 0.155);
  put(g, new THREE.CircleGeometry(0.0045, 20), glow("#57e08a", 1), 0.36, 0.034, 0.2032);
  return g;
}

// ── Gaming PC: a glass-sided tower ───────────────────────────────────────
async function pc() {
  const g = new THREE.Group(), W = 0.225, H = 0.46, D = 0.43, black = std("#15161a", 0.5, 0.3), dark = std("#0a0b0d", 0.75), steel = std("#8f969f", 0.35, 0.9);
  const ringCol = (y) => new THREE.Color().setHSL(0.52 + 0.33 * (1 - y), 1, 0.6);
  const haloTex = canvasTex(256, 256, (c) => { const r = c.createRadialGradient(128, 128, 30, 128, 128, 128); r.addColorStop(0, "rgba(255,255,255,0)"); r.addColorStop(0.48, "rgba(255,255,255,0)"); r.addColorStop(0.64, "rgba(255,255,255,.95)"); r.addColorStop(0.8, "rgba(255,255,255,.28)"); r.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = r; c.fillRect(0, 0, 256, 256); });
  const spot = canvasTex(256, 256, (c) => { const r = c.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, "rgba(255,255,255,.9)"); r.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = r; c.fillRect(0, 0, 256, 256); });
  const add = (map, c, o = 1) => new THREE.MeshBasicMaterial({ map, color: c, transparent: true, opacity: o, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  // the frame: floor, roof, back, the far side; the near side (−x) and the front are glass
  put(g, rbox(W, 0.03, D, 0.01), black, 0, 0.032, 0); put(g, rbox(W, 0.026, D, 0.01), black, 0, H + 0.004, 0);
  put(g, rbox(0.012, H, D, 0.004), black, W / 2 - 0.006, H / 2 + 0.02, 0); put(g, rbox(W, H, 0.012, 0.004), black, 0, H / 2 + 0.02, -D / 2 + 0.006);
  for (const [x, z] of [[-W / 2 + 0.008, D / 2 - 0.008], [W / 2 - 0.008, D / 2 - 0.008], [-W / 2 + 0.008, -D / 2 + 0.008]]) put(g, rbox(0.016, H, 0.016, 0.004), black, x, H / 2 + 0.02, z);
  for (const [x, z] of [[-0.08, 0.16], [0.08, 0.16], [-0.08, -0.16], [0.08, -0.16]]) put(g, new THREE.CylinderGeometry(0.015, 0.017, 0.02, 24), dark, x, 0.009, z);
  // inside: the power box, the board, the card, the memory, the cooler
  put(g, rbox(W - 0.03, 0.095, D - 0.03, 0.006), dark, 0, 0.094, 0);
  const boardT = canvasTex(1024, 1024, (c, w, h) => { let r = 5; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; c.fillStyle = "#12161d"; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { c.strokeStyle = `rgba(${90 + rnd() * 60},${120 + rnd() * 60},${150 + rnd() * 60},.28)`; c.lineWidth = 2; let x = Math.round(rnd() * 32) * 32, y = Math.round(rnd() * 32) * 32; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 4; k++) { if (rnd() > 0.5) x += (rnd() - 0.5) * 260; else y += (rnd() - 0.5) * 260; c.lineTo(x, y); } c.stroke(); } for (let i = 0; i < 90; i++) { c.fillStyle = rnd() > 0.5 ? "#2a313c" : "#1b2028"; const s = 16 + rnd() * 50; c.fillRect(rnd() * w, rnd() * h, s, s * (0.5 + rnd())); } });
  put(g, new THREE.PlaneGeometry(D - 0.09, 0.3), std("#ffffff", 0.6, 0.2, { map: boardT }), W / 2 - 0.0135, 0.3, -0.025, 0, -Math.PI / 2, 0);
  const card = new THREE.Group(); // the graphics card, two fans on its near face
  put(card, rbox(0.058, 0.112, 0.285, 0.008), std("#24272d", 0.45, 0.4)); put(card, rbox(0.004, 0.02, 0.26, 0.0015), add(null, col("#ff3fae"), 1), -0.0305, 0.043, 0);
  for (const z of [-0.07, 0.07]) { put(card, new THREE.CylinderGeometry(0.043, 0.043, 0.004, 48), dark, -0.0295, -0.008, z, 0, 0, Math.PI / 2); for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; const bl = put(card, rbox(0.002, 0.031, 0.011, 0.001), std("#3d424b", 0.5, 0.3), -0.0322, -0.008 + Math.sin(a) * 0.022, z + Math.cos(a) * 0.022); bl.rotation.x = -a + Math.PI / 2 + 0.35; } put(card, new THREE.CylinderGeometry(0.01, 0.01, 0.006, 24), steel, -0.0325, -0.008, z, 0, 0, Math.PI / 2); }
  card.position.set(0.052, 0.215, -0.02); g.add(card);
  for (let i = 0; i < 4; i++) { put(g, rbox(0.03, 0.105, 0.0065, 0.002), std("#1d2026", 0.4, 0.5), W / 2 - 0.03, 0.36, 0.055 + i * 0.013); put(g, rbox(0.004, 0.105, 0.0066, 0.001), glow(["#37d6ff", "#5b8cff", "#a05bff", "#ff4fc3"][i], 1), W / 2 - 0.046, 0.36, 0.055 + i * 0.013); }
  put(g, new THREE.CylinderGeometry(0.04, 0.042, 0.045, 48), std("#1a1c21", 0.4, 0.5), W / 2 - 0.035, 0.36, -0.045, 0, 0, Math.PI / 2);
  put(g, new THREE.TorusGeometry(0.033, 0.003, 12, 64), glow("#44d2ff", 1), W / 2 - 0.0585, 0.36, -0.045, 0, Math.PI / 2, 0);
  put(g, new THREE.PlaneGeometry(0.12, 0.12), add(haloTex, col("#44d2ff"), 0.55), W / 2 - 0.0592, 0.36, -0.045, 0, Math.PI / 2, 0);
  // the lit fans: three in the front, one at the back
  const fan = (x, y, z, ry, c, r = 0.062) => {
    const f = new THREE.Group();
    put(f, rbox(r * 2.12, r * 2.12, 0.02, 0.008), dark, 0, 0, -0.013);
    put(f, new THREE.CylinderGeometry(r * 0.9, r * 0.9, 0.0205, 48), std("#1a1c22", 0.6), 0, 0, -0.0125, Math.PI / 2);
    for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2, b = put(f, rbox(r * 0.62, r * 0.3, 0.0022, 0.001), std("#cdd6e2", 0.4, 0, { transparent: true, opacity: 0.5, emissive: c, emissiveIntensity: 0.55 }), Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.52, 0.0005); b.rotation.set(0.35, 0, a + 0.5); }
    put(f, new THREE.CylinderGeometry(r * 0.24, r * 0.24, 0.008, 32), dark, 0, 0, 0.002, Math.PI / 2);
    put(f, new THREE.TorusGeometry(r * 0.93, r * 0.058, 12, 72), glow(c, 1), 0, 0, 0.001);
    put(f, new THREE.PlaneGeometry(r * 2.95, r * 2.95), add(haloTex, c, 0.75), 0, 0, 0.004);
    f.position.set(x, y, z); f.rotation.y = ry; g.add(f);
  };
  [0.115, 0.248, 0.381].forEach((y) => fan(0, y + 0.012, D / 2 - 0.022, 0, ringCol(y / H)));
  fan(-0.01, 0.37, -D / 2 + 0.026, 0, ringCol(0.9), 0.055);
  put(g, new THREE.PlaneGeometry(0.4, 0.32), add(spot, col("#7a4bff"), 0.34), W / 2 - 0.0142, 0.3, 0, 0, -Math.PI / 2, 0);
  // the glass
  const glass = new THREE.MeshPhysicalMaterial({ color: col("#9fb4cc"), roughness: 0.26, metalness: 0, transparent: true, opacity: 0.1, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.25 });
  put(g, rbox(0.005, H - 0.014, D - 0.016, 0.002), glass, -W / 2 + 0.001, H / 2 + 0.02, 0); put(g, rbox(W - 0.016, H - 0.014, 0.005, 0.002), glass, 0, H / 2 + 0.02, D / 2 - 0.001);
  for (let i = 0; i < 16; i++) put(g, rbox(0.15, 0.002, 0.008, 0.001), dark, 0, H + 0.0172, -0.15 + i * 0.02);
  put(g, new THREE.CylinderGeometry(0.007, 0.007, 0.003, 24), glow("#dff3ff", 1), -0.07, H + 0.0175, D / 2 - 0.04);
  return g;
}

// ── The painting: an oil of our own footballer, in a carved gold frame ────
async function painting() {
  const g = new THREE.Group(), w = 0.6, h = 0.8, gold = std("#c8952f", 0.36, 0.95), deep = std("#8a5f1a", 0.45, 0.9), pic = await tex("painting.jpg"), bump = await tex("painting-bump.jpg", false);
  // the frame's moulding: [out from the picture, height above the wall], swept round with mitred corners
  const sweep = (prof, mat) => {
    const pos = [], C = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    const P = (c, [o, z]) => V(C[c][0] * (w / 2 + o), C[c][1] * (h / 2 + o), z);
    for (let c = 0; c < 4; c++) for (let k = 0; k < prof.length - 1; k++) { const a = P(c, prof[k]), b = P((c + 1) % 4, prof[k]), d = P(c, prof[k + 1]), e = P((c + 1) % 4, prof[k + 1]); for (const p of [a, d, e, a, e, b]) pos.push(p.x, p.y, p.z); }
    const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); q.computeVertexNormals(); const m = mat.clone(); m.side = THREE.DoubleSide; put(g, q, m); return q;
  };
  const arcP = (o0, z0, r, a0, a1, n, sx = 1) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * (i / n); return [o0 + Math.cos(a) * r * sx, z0 + Math.sin(a) * r]; });
  sweep([[-0.006, 0.008], [-0.006, 0.016], ...arcP(0.006, 0.018, 0.008, Math.PI, 0, 10), [0.016, 0.016]], gold);
  sweep([[0.016, 0.016], ...arcP(0.045, 0.047, 0.031, Math.PI * 1.02, Math.PI * 1.5, 12, 0.93), [0.05, 0.0165]], deep);
  sweep([[0.05, 0.0165], ...arcP(0.075, 0.03, 0.026, Math.PI * 0.95, Math.PI * 0.05, 16)], gold);
  sweep([[0.101, 0.032], [0.106, 0.024], [0.107, 0.0]], deep);
  const bead = new THREE.SphereGeometry(0.0062, 14, 10), leaf = new THREE.SphereGeometry(0.0125, 14, 10);
  for (const [n, len, at] of [[34, w, (t, s) => [t, s * (h / 2 + 0.0235), 0.0185]], [44, h, (t, s) => [s * (w / 2 + 0.0235), t, 0.0185]]]) for (const s of [-1, 1]) for (let i = 0; i < n; i++) put(g, bead, gold, ...at(((i + 0.5) / n - 0.5) * (len + 0.04), s));
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { // the carved corners
    const c = new THREE.Group(); c.position.set(sx * (w / 2 + 0.06), sy * (h / 2 + 0.06), 0.04); c.rotation.z = Math.atan2(sy, sx);
    for (const [a, r, k] of [[0, 0.028, 1.5], [0.62, 0.03, 1.25], [-0.62, 0.03, 1.25], [1.3, 0.034, 1], [-1.3, 0.034, 1]]) { const m = put(c, leaf, gold, Math.cos(a) * r, Math.sin(a) * r, 0.004); m.scale.set(1.5 * k, 0.72 * k, 0.75); m.rotation.z = a; }
    put(c, leaf, gold, 0, 0, 0.009).scale.set(1.15, 1.15, 0.9); g.add(c);
  }
  put(g, new THREE.PlaneGeometry(w, h), std("#ffffff", 0.52, 0, { map: pic, bumpMap: bump, bumpScale: 1.5, clearcoat: 0.25, clearcoatRoughness: 0.45 }), 0, 0, 0.01);
  put(g, new THREE.PlaneGeometry(w + 0.2, h + 0.2), std("#3a2a1a", 0.9), 0, 0, 0.0005, 0, Math.PI, 0);
  put(g, rbox(0.12, 0.02, 0.003, 0.001), std("#e4c26a", 0.35, 0.9), 0, -(h / 2 + 0.074), 0.0575);
  const o = new THREE.Group(); g.position.y = h / 2 + 0.107; o.add(g); o.rotation.x = -0.07; const p = new THREE.Group(); p.add(o); return p;
}

// ── The cap: navy, a cream crest ─────────────────────────────────────────
async function cap() {
  const g = new THREE.Group(), RX = 0.082, RZ = 0.098, RY = 0.104;
  const twill = canvasTex(64, 64, (c) => { c.fillStyle = "#777"; c.fillRect(0, 0, 64, 64); c.strokeStyle = "#a8a8a8"; c.lineWidth = 5; for (let i = -64; i < 128; i += 16) { c.beginPath(); c.moveTo(i, 64); c.lineTo(i + 64, 0); c.stroke(); } }, false); twill.wrapS = twill.wrapT = THREE.RepeatWrapping; twill.repeat.set(70, 26);
  const navy = std("#17223b", 0.88, 0, { bumpMap: twill, bumpScale: 0.8, sheen: 0.25, sheenColor: col("#5a6f9f"), sheenRoughness: 0.6 }), stitch = std("#4f628c", 0.8);
  // the crown: a dome, its front a little taller, pinched along six seams
  const crownAt = (th, ph, off = 0) => { // th: round (0 = front), ph: 0 at the band, 1 at the top
    const a = ph * Math.PI / 2, c = Math.cos(a) ** 0.72, s = Math.sin(a) ** 0.92, front = (1 + Math.cos(th)) / 2;
    const seam = Math.abs(Math.sin(th * 3)); // six panels, a seam at th = 0, 60…
    const k = 1 - 0.018 * (1 - seam) ** 6 * (0.35 + 0.65 * ph);
    const r = c * k, x = Math.sin(th) * (RX * r + off * c), z = Math.cos(th) * (RZ * r + off * c) + 0.004 * front * (1 - ph), y = s * RY * (1 + 0.07 * front * c) * (0.4 + 0.6 * k) / (0.4 + 0.6) + off * s;
    return V(x, y, z);
  };
  put(g, surf(180, 60, (u, v) => crownAt(u * Math.PI * 2, v), true), navy).material.side = THREE.DoubleSide;
  for (let k = 0; k < 6; k++) for (const d of [-0.042, 0.042]) for (let i = 1; i < 25; i++) { // the stitching each side of a seam
    if ((k === 0) && i < 17 && false) continue;
    const th = (k * Math.PI) / 3 + d / Math.max(0.25, Math.cos((i / 27) * Math.PI / 2)), p = crownAt(th, i / 27, 0.0004), q = crownAt(th, (i + 0.55) / 27, 0.0004), m = put(g, new THREE.CapsuleGeometry(0.00042, p.distanceTo(q) * 0.8, 3, 6), stitch, ...p.clone().add(q).multiplyScalar(0.5).toArray()); m.quaternion.setFromUnitVectors(V(0, 1, 0), q.clone().sub(p).normalize());
  }
  for (let k = 0; k < 6; k++) { const th = ((k + 0.5) * Math.PI) / 3, p = crownAt(th, 0.66, 0.0006), q = crownAt(th, 0.66, 0.01).sub(p).normalize(), m = put(g, new THREE.TorusGeometry(0.0024, 0.0008, 8, 24), stitch, ...p.toArray()); m.quaternion.setFromUnitVectors(V(0, 0, 1), q); }
  put(g, new THREE.SphereGeometry(0.0078, 28, 16), navy, 0, RY * 1.0 + 0.001, 0.002).scale.y = 0.55;
  // the peak: curved down at its sides, a rounded edge, rows of stitching
  const A = 1.2, peak = (u, v, t = 0) => { const th = (u - 0.5) * 2 * A, inn = crownAt(th, 0), len = 0.0715 * Math.max(0.02, 1 - Math.abs(th / A) ** 2.7) ** 0.62, f = v * len, dir = V(Math.sin(th) * 0.55, 0, 1).normalize(); const p = inn.clone().addScaledVector(dir, f - 0.004); const w = Math.min(1, v * 1.15); p.y = 0.003 - 7.4 * p.x * p.x * w * w * (3 - 2 * w) - 0.16 * f + t; return p; };
  const T = 0.0016; put(g, surf(90, 26, (u, v) => peak(u, v, T)), navy); const under = surf(90, 26, (u, v) => peak(1 - u, v, -T)); put(g, under, std("#111a2e", 0.9));
  const edge = Array.from({ length: 61 }, (_, i) => peak(i / 60, 1).toArray()); put(g, tube(edge, 0.0021, 120), navy);
  for (const v of [0.3, 0.44, 0.58, 0.72, 0.86]) for (let i = 2; i < 64; i++) { const p = peak(i / 66, v, T + 0.0003), q = peak((i + 0.6) / 66, v, T + 0.0003), m = put(g, new THREE.CapsuleGeometry(0.0004, p.distanceTo(q) * 0.75, 3, 6), stitch, ...p.clone().add(q).multiplyScalar(0.5).toArray()); m.quaternion.setFromUnitVectors(V(0, 1, 0), q.clone().sub(p).normalize()); }
  // the crest: cream and gold, sewn on the front
  const crest = canvasTex(512, 560, (c, w, h) => {
    c.clearRect(0, 0, w, h); const sh = (k) => { const m = (1 - k) * w / 2; c.beginPath(); c.moveTo(m, 26 + m * 0.6); c.quadraticCurveTo(w / 2, 26 + m * 1.2 - 30, w - m, 26 + m * 0.6); c.lineTo(w - m, h * 0.5); c.quadraticCurveTo(w - m, h * 0.82 - m * 0.4, w / 2, h - 14 - m * 1.1); c.quadraticCurveTo(m, h * 0.82 - m * 0.4, m, h * 0.5); c.closePath(); };
    sh(0.97); c.fillStyle = "#d3a63f"; c.fill(); sh(0.87); c.fillStyle = "#f1efe6"; c.fill(); sh(0.8); c.save(); c.clip(); c.fillStyle = "#1a2744"; c.fillRect(0, 0, w / 2, h); c.restore();
    const cx = w / 2, cy = h * 0.47, r = 108; c.fillStyle = "#fbfaf4"; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill(); c.lineWidth = 10; c.strokeStyle = "#1a2236"; c.stroke();
    const pent = (x, y, q, a0) => { c.beginPath(); for (let i = 0; i < 5; i++) { const a = a0 + (i * Math.PI * 2) / 5; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); };
    c.fillStyle = "#1a2236"; pent(cx, cy, 40, -Math.PI / 2); c.fill(); c.lineWidth = 7; c.save(); c.beginPath(); c.arc(cx, cy, r - 4, 0, 7); c.clip(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * Math.PI * 2) / 5; c.beginPath(); c.moveTo(cx + Math.cos(a) * 40, cy + Math.sin(a) * 40); c.lineTo(cx + Math.cos(a) * 78, cy + Math.sin(a) * 78); c.stroke(); pent(cx + Math.cos(a) * 104, cy + Math.sin(a) * 104, 34, a + Math.PI); c.fill(); } c.restore();
  });
  const cw = 0.056, ch = 0.061, th0 = cw / RZ / 2, at = (u, v, o) => { const ph = 0.3 + (v - 0.5) * (ch / (RY * 1.32)); return crownAt((u - 0.5) * 2 * th0 * 1.18, ph, o); };
  put(g, surf(30, 30, (u, v) => at(u, v, 0.0022)), std("#ffffff", 0.7, 0, { map: crest, alphaTest: 0.5, bumpMap: crest, bumpScale: 2 }));
  put(g, surf(30, 30, (u, v) => at(u, v, 0.0012)), std("#8c6a22", 0.8, 0, { map: crest, alphaTest: 0.5 }));
  // the inside, so no light comes through from below
  put(g, surf(60, 8, (u, v) => { const p = crownAt(u * Math.PI * 2, v * 0.3); return V(p.x * 0.97, p.y, p.z * 0.97); }, true), std("#141a28", 0.95)).material.side = THREE.DoubleSide;
  const o = new THREE.Group(); g.position.y = 0.045; g.rotation.x = 0.1; o.add(g); return o;
}

// ── Sunglasses: black, brown lenses ──────────────────────────────────────
async function shades() {
  const g = new THREE.Group(), black = gloss("#0f1013"), metal = std("#c9ced5", 0.28, 0.95), W = 0.0705, bend = (x) => -1.9 * x * x;
  const lens = (s, k) => { // one eye: a soft trapezium, wider at the brow
    const cx = s * 0.0345, pts = [[-0.0225, 0.0148], [-0.004, 0.0166], [0.0165, 0.0158], [0.0238, 0.0118], [0.0236, 0.0005], [0.0178, -0.0138], [0.0055, -0.0202], [-0.0085, -0.0194], [-0.0196, -0.0108], [-0.0243, 0.004]].map(([x, y]) => new THREE.Vector2(cx + s * x * k, y * k)); if (s < 0) pts.reverse(); return new THREE.SplineCurve([...pts, pts[0]]).getPoints(90); };
  const out = new THREE.Shape(), o = [[0, 0.0105], [0.0085, 0.0155], [0.022, 0.0202], [0.042, 0.0212], [0.06, 0.0198], [0.0685, 0.0172], [W, 0.013], [0.0692, 0.0078], [0.0655, 0.0025], [0.0622, -0.0098], [0.053, -0.0212], [0.0385, -0.0256], [0.0225, -0.0242], [0.0108, -0.0128], [0.0072, -0.0005], [0, 0.0032]];
  const half = new THREE.CatmullRomCurve3(o.map(([x, y]) => V(x, y, 0)), false, "centripetal").getPoints(120).map((p) => new THREE.Vector2(p.x, p.y));
  out.setFromPoints([...half, ...half.slice().reverse().map((p) => new THREE.Vector2(-p.x, p.y))]);
  for (const s of [-1, 1]) out.holes.push(new THREE.Path(lens(s, 0.955)));
  const bendGeo = (flat) => { flat.deleteAttribute("uv"); flat.deleteAttribute("normal"); const q = mergeVertices(new TessellateModifier(0.0022, 9).modify(flat), 1e-6); const p = q.getAttribute("position"); for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + bend(p.getX(i))); q.computeVertexNormals(); return q; };
  put(g, bendGeo(new THREE.ExtrudeGeometry(out, { depth: 0.0028, bevelEnabled: true, bevelThickness: 0.0013, bevelSize: 0.0011, bevelSegments: 5, curveSegments: 90, steps: 1 })), black);
  const tint = canvasTex(8, 256, (c) => { const r = c.createLinearGradient(0, 0, 0, 256); r.addColorStop(0, "#0d0907"); r.addColorStop(0.55, "#20150e"); r.addColorStop(1, "#4b3322"); c.fillStyle = r; c.fillRect(0, 0, 8, 256); });
  for (const s of [-1, 1]) {
    const sh = new THREE.Shape(lens(s, 1.05)), q = new THREE.ShapeGeometry(sh, 90), p = q.getAttribute("position"), uv = q.getAttribute("uv");
    for (let i = 0; i < p.count; i++) { uv.setXY(i, 0.5, (p.getY(i) + 0.021) / 0.038); const dx = p.getX(i) - s * 0.0345, dy = p.getY(i); p.setZ(i, bend(p.getX(i)) + 0.0012 + 0.0012 - 1.6 * (dx * dx + dy * dy)); }
    q.computeVertexNormals(); put(g, q, std("#ffffff", 0.12, 0, { map: tint, clearcoat: 1, clearcoatRoughness: 0.05, userData: { keepGloss: true } })).material.side = THREE.DoubleSide;
    // the arm: from the corner straight back, then down behind the ear
    const x = s * (W + 0.0005), z0 = bend(W) + 0.001, arm = curve([[x - s * 0.002, 0.0132, z0 + 0.0022], [x + s * 0.0012, 0.0136, z0 - 0.02], [x + s * 0.0018, 0.0138, z0 - 0.06], [x + s * 0.0008, 0.0128, z0 - 0.092], [x - s * 0.0015, 0.004, z0 - 0.118], [x - s * 0.003, -0.012, z0 - 0.134]]);
    put(g, strap(arm, 0.0078, 0.0036, 90, V(0, 1, 0)), black);
    for (const y of [0.0158, 0.0118]) put(g, new THREE.SphereGeometry(0.0011, 14, 10), metal, s * (W - 0.0055), y, bend(W - 0.0055) + 0.0042).scale.z = 0.5;
    put(g, new THREE.SphereGeometry(0.0036, 20, 14), std("#d8d2c6", 0.4, 0, { transparent: true, opacity: 0.55 }), s * 0.0098, -0.0055, -0.0022).scale.set(0.55, 1.5, 0.9);
  }
  // standing on its rims and the arms' ends
  const o2 = new THREE.Group(); g.position.y = 0.0275; o2.add(g); o2.rotation.x = 0.045; const p = new THREE.Group(); p.add(o2); return p;
}

// ── The suit: a navy jacket, white shirt and gold tie on a tailor's bust ──
async function suit() {
  const g = new THREE.Group(), S = 2048;
  // the body's outline by height (metres): half width, half depth, how far forward
  const rows = [[-0.37, 0.206, 0.128, 0.004], [-0.3, 0.203, 0.127, 0.004], [-0.2, 0.192, 0.118, 0.005], [-0.08, 0.176, 0.107, 0.007], [0.0, 0.178, 0.108, 0.01], [0.1, 0.194, 0.121, 0.014], [0.18, 0.206, 0.126, 0.012], [0.235, 0.211, 0.117, 0.004], [0.268, 0.2, 0.1, -0.004], [0.292, 0.168, 0.083, -0.01], [0.308, 0.122, 0.07, -0.013], [0.32, 0.081, 0.062, -0.014]];
  const cr = [1, 2, 3].map((k) => new THREE.CatmullRomCurve3(rows.map((r) => V(r[0], r[k], 0)), false, "centripetal"));
  const y0 = rows[0][0], y1 = rows[rows.length - 1][0];
  const lookup = cr.map((c) => { const p = c.getPoints(600); return (y) => { let i = 1; while (i < p.length - 1 && p[i].x < y) i++; const a = p[i - 1], b = p[i], t = Math.min(1, Math.max(0, (y - a.x) / Math.max(1e-9, b.x - a.x))); return a.y + (b.y - a.y) * t; }; });
  const bodyAt = (th, y, off = 0) => { const e = 2 / 2.35, c = Math.cos(th), s = Math.sin(th), w = lookup[0](y) + off, d = lookup[1](y) + off; return V(Math.sign(s) * Math.abs(s) ** e * w, y, Math.sign(c) * Math.abs(c) ** e * d + lookup[2](y)); };
  // drawn flat, then wrapped: X = across the front in metres (−0.3…0.3), Y = height
  const px = (x) => (x / 0.62 + 0.5) * S, py = (y) => (1 - (y - y0) / (y1 - y0)) * S;
  const poly = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(px(x), py(y)) : c.moveTo(px(x), py(y)))); c.closePath(); };
  const bez = (c, a, ...segs) => { c.beginPath(); c.moveTo(px(a[0]), py(a[1])); for (const q of segs) q.length === 3 ? c.bezierCurveTo(px(q[0][0]), py(q[0][1]), px(q[1][0]), py(q[1][1]), px(q[2][0]), py(q[2][1])) : c.lineTo(px(q[0]), py(q[1])); };
  const vee = [[-0.062, 0.318], [-0.055, 0.2], [-0.02, 0.03], [0.004, -0.045], [0.026, 0.03], [0.055, 0.2], [0.062, 0.318]];
  const lapel = (s) => [[s * 0.066, 0.322], [s * 0.1, 0.292], [s * 0.121, 0.236], [s * 0.096, 0.222], [s * 0.128, 0.203], [s * 0.088, 0.09], [s * 0.004, -0.05], [s * 0.026, 0.03], [s * 0.05, 0.17]];
  const NAVY = "#111b36", LAP = "#16223f", LINE = "#060a16";
  const colour = canvasTex(S, S, (c) => {
    c.fillStyle = NAVY; c.fillRect(0, 0, S, S);
    c.globalAlpha = 0.13; c.strokeStyle = "#4c5f94"; c.lineWidth = 2; for (let i = -S; i < S * 2; i += 9) { c.beginPath(); c.moveTo(i, S); c.lineTo(i + S, 0); c.stroke(); } c.globalAlpha = 1;
    poly(c, vee); c.fillStyle = "#f5f4ef"; c.fill(); c.save(); poly(c, vee); c.clip(); c.strokeStyle = "rgba(120,130,150,.35)"; c.lineWidth = 4; for (const x of [-0.034, 0.034]) { c.beginPath(); c.moveTo(px(x * 1.1), py(0.32)); c.lineTo(px(x * 0.5), py(0.0)); c.stroke(); } c.restore();
    // the tie: a knot, a blade, slanted stripes
    const tie = () => { bez(c, [-0.0125, 0.262], [-0.029, 0.09], [-0.0245, -0.02], [0, -0.055], [0.0245, -0.02], [0.029, 0.09], [0.0125, 0.262]); c.closePath(); };
    c.save(); poly(c, vee); c.clip(); tie(); c.fillStyle = "#a67a1d"; c.fill(); c.save(); tie(); c.clip(); c.strokeStyle = "#6f500f"; c.lineWidth = 15; for (let y = -0.2; y < 0.4; y += 0.03) { c.beginPath(); c.moveTo(px(-0.05), py(y)); c.lineTo(px(0.05), py(y + 0.055)); c.stroke(); } c.restore();
    poly(c, [[-0.0195, 0.301], [0.0195, 0.301], [0.0128, 0.258], [-0.0128, 0.258]]); c.fillStyle = "#b28526"; c.fill(); c.strokeStyle = "#6f500f"; c.lineWidth = 5; c.stroke(); c.restore();
    for (const s of [1, -1]) { poly(c, lapel(s)); c.fillStyle = LAP; c.fill(); c.strokeStyle = LINE; c.lineWidth = 7; c.stroke(); c.beginPath(); c.moveTo(px(s * 0.066), py(0.262)); c.lineTo(px(s * 0.096), py(0.222)); c.strokeStyle = LINE; c.lineWidth = 6; c.stroke(); }
    // the front edge, the buttons, the pockets, the darts
    c.strokeStyle = LINE; c.lineWidth = 9; bez(c, [0.004, -0.05], [0.004, -0.25], [[0.004, -0.32], [0.03, -0.355], [0.075, -0.372]]); c.stroke();
    c.lineWidth = 5; for (const s of [-1, 1]) { bez(c, [s * 0.098, 0.05], [[s * 0.092, -0.03], [s * 0.095, -0.1], [s * 0.104, -0.16]]); c.stroke(); poly(c, [[s * 0.062, -0.168], [s * 0.146, -0.158], [s * 0.147, -0.196], [s * 0.063, -0.206]]); c.fillStyle = "#152140"; c.fill(); c.stroke(); }
    poly(c, [[0.066, 0.118], [0.128, 0.13], [0.126, 0.108], [0.064, 0.096]]); c.fillStyle = "#152140"; c.fill(); c.stroke();
    poly(c, [[0.071, 0.118], [0.078, 0.148], [0.09, 0.128], [0.101, 0.154], [0.112, 0.131], [0.124, 0.13]]); c.fillStyle = "#f4f2ea"; c.fill(); c.strokeStyle = "#b9b6aa"; c.lineWidth = 3; c.stroke();
  });
  const height = canvasTex(1024, 1024, (c) => {
    const k = 1024 / S; c.scale(k, k); c.fillStyle = "#808080"; c.fillRect(0, 0, S, S); poly(c, vee); c.fillStyle = "#4a4a4a"; c.fill(); c.save(); poly(c, vee); c.clip(); bez(c, [-0.0125, 0.262], [-0.029, 0.09], [-0.0245, -0.02], [0, -0.055], [0.0245, -0.02], [0.029, 0.09], [0.0125, 0.262]); c.closePath(); c.fillStyle = "#767676"; c.fill(); poly(c, [[-0.0195, 0.301], [0.0195, 0.301], [0.0128, 0.258], [-0.0128, 0.258]]); c.fillStyle = "#9a9a9a"; c.fill(); c.restore();
    for (const s of [1, -1]) { poly(c, lapel(s)); c.fillStyle = "#b8b8b8"; c.fill(); poly(c, [[s * 0.062, -0.168], [s * 0.146, -0.158], [s * 0.147, -0.196], [s * 0.063, -0.206]]); c.fillStyle = "#a0a0a0"; c.fill(); } poly(c, [[0.066, 0.118], [0.128, 0.13], [0.126, 0.108], [0.064, 0.096]]); c.fillStyle = "#a0a0a0"; c.fill();
    c.fillStyle = "#8c8c8c"; poly(c, [[0.004, -0.05], [0.004, -0.37], [-0.2, -0.37], [-0.2, -0.05]]); c.globalCompositeOperation = "lighten"; c.fill(); c.globalCompositeOperation = "source-over";
  }, false);
  const hd = height.image.getContext("2d").getImageData(0, 0, 1024, 1024).data, blur = new Float32Array(1024 * 1024), R = 4;
  { const a = new Float32Array(1024 * 1024); for (let i = 0; i < a.length; i++) a[i] = hd[i * 4] / 255 - 0.5; for (let y = 0; y < 1024; y++) for (let x = 0; x < 1024; x++) { let s = 0, n = 0; for (let j = -R; j <= R; j += 2) for (let i = -R; i <= R; i += 2) { const q = Math.min(1023, Math.max(0, y + j)) * 1024 + Math.min(1023, Math.max(0, x + i)); s += a[q]; n++; } blur[y * 1024 + x] = s / n; } }
  const hAt = (X, Y) => { const x = Math.round((X / 0.62 + 0.5) * 1023), y = Math.round((1 - (Y - y0) / (y1 - y0)) * 1023); return x < 0 || x > 1023 || y < 0 || y > 1023 ? 0 : blur[y * 1024 + x]; };
  const cloth = std("#ffffff", 0.82, 0, { map: colour, sheen: 0.16, sheenColor: col("#6d82b8"), sheenRoughness: 0.5 }), plain = std(NAVY, 0.84, 0, { sheen: 0.16, sheenColor: col("#6d82b8"), sheenRoughness: 0.5 });
  // front half (−100°…100°) carries the drawing, the back is plain
  const F = 1.75, front = surf(520, 560, (u, v) => { const th = (u - 0.5) * 2 * F, y = y0 + (y1 - y0) * v, p = bodyAt(th, y), q = bodyAt(th, y, 0.012 * hAt(p.x + (Math.abs(th) > 1.4 ? Math.sign(th) * 0.05 : 0), y)); return q; });
  { const p = front.getAttribute("position"), uv = front.getAttribute("uv"); for (let i = 0; i < p.count; i++) { const th = (uv.getX(i) - 0.5) * 2 * F; uv.setXY(i, Math.min(0.999, Math.max(0.001, (p.getX(i) + (Math.abs(th) > 1.4 ? Math.sign(th) * 0.05 : 0)) / 0.62 + 0.5)), (p.getY(i) - y0) / (y1 - y0)); } }
  put(g, front, cloth); put(g, surf(120, 120, (u, v) => bodyAt(F + u * (2 * Math.PI - 2 * F), y0 + (y1 - y0) * v)), plain);
  // the sleeves, the shirt's cuffs, three buttons each
  for (const s of [-1, 1]) {
    const c = curve([[s * 0.138, 0.226, -0.006], [s * 0.192, 0.2, -0.004], [s * 0.232, 0.112, 0.0], [s * 0.259, -0.02, 0.008], [s * 0.262, -0.14, 0.026], [s * 0.258, -0.262, 0.05]]), rad = (t) => 0.05 + 0.0185 * Math.min(1, t / 0.13) ** 0.7 - 0.0255 * Math.max(0, t - 0.1) / 0.9;
    const fr = c.computeFrenetFrames(120, false); void fr;
    const sl = surf(48, 120, (u, v) => { const p = c.getPointAt(v), t = c.getTangentAt(v), n = V(0, 0, 1).addScaledVector(t, -t.z).normalize(), b = V(0, 0, 0).crossVectors(t, n), a = u * Math.PI * 2, wr = 0.0016 * Math.sin(v * 46 + Math.cos(a) * 2.4) * Math.exp(-(((v - 0.52) / 0.16) ** 2)); return p.addScaledVector(n, Math.cos(a) * (rad(v) * 1.06 + wr)).addScaledVector(b, Math.sin(a) * (rad(v) * 0.92 + wr)); }, true);
    const m = plain.clone(); m.side = THREE.DoubleSide; put(g, sl, m);
    const e = c.getPointAt(1), t = c.getTangentAt(1), q = new THREE.Quaternion().setFromUnitVectors(V(0, -1, 0), t);
    const cuff = put(g, new THREE.CylinderGeometry(0.0385, 0.0385, 0.03, 40, 1), std("#f5f4ef", 0.7), ...e.clone().addScaledVector(t, 0.004).toArray()); cuff.quaternion.copy(q);
    put(g, new THREE.CylinderGeometry(0.0355, 0.0355, 0.0305, 40, 1), std("#4a3524", 0.9), ...e.clone().addScaledVector(t, 0.0042).toArray()).quaternion.copy(q);
    for (let k = 0; k < 3; k++) { const v = 0.93 - k * 0.032, p = c.getPointAt(v); put(g, new THREE.SphereGeometry(0.0046, 18, 12), std("#0d1222", 0.4), p.x + s * 0.03, p.y, p.z + 0.036).scale.set(1, 1, 0.55); }
  }
  for (const y of [-0.062, -0.158]) { const p = bodyAt(-0.03, y, 0.0035); put(g, new THREE.CylinderGeometry(0.0082, 0.0086, 0.0036, 32), std("#0b1020", 0.36), p.x, y, p.z + 0.001, Math.PI / 2); for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) put(g, new THREE.CylinderGeometry(0.0009, 0.0009, 0.004, 8), std("#4a567c", 0.6), p.x + a * 0.0022, y + b * 0.0022, p.z + 0.0014, Math.PI / 2); }
  // the shirt's collar: a band and two points
  const white = std("#f7f6f1", 0.66); white.side = THREE.DoubleSide;
  put(g, surf(60, 6, (u, v) => { const a = u * Math.PI * 2; return V(Math.sin(a) * (0.0665 - 0.004 * v), 0.306 + v * 0.032 - 0.012 * Math.max(0, Math.cos(a)) * (1 - v), Math.cos(a) * (0.0585 - 0.003 * v) - 0.013); }, true), white);
  for (const s of [-1, 1]) { const L = new THREE.Shape([[0, 0.034], [s * 0.052, 0.034], [s * 0.062, 0.016], [s * 0.047, -0.026], [s * 0.004, 0.016]].map((p) => new THREE.Vector2(...p))), q = new THREE.ExtrudeGeometry(L, { depth: 0.0016, bevelEnabled: true, bevelThickness: 0.0006, bevelSize: 0.0006, bevelSegments: 2 }), p = q.getAttribute("position"); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x, 0.303 + y, Math.sqrt(Math.max(0.0001, 0.0668 ** 2 - x * x)) * 0.93 - 0.0125 + p.getZ(i) + 0.003 + Math.max(0, 0.034 - y) * 0.28); } q.computeVertexNormals(); put(g, q, white); }
  // the bust: a linen neck with a walnut cap, a brass pole, a round foot
  const linen = std("#cdbb9a", 0.92), walnut = std("#5a3820", 0.42, 0, { clearcoat: 0.6, clearcoatRoughness: 0.3 }), brass = std("#c39a45", 0.32, 0.95);
  put(g, new THREE.CylinderGeometry(0.047, 0.056, 0.09, 48), linen, 0, 0.352, -0.013); put(g, new THREE.CylinderGeometry(0.05, 0.05, 0.012, 48), walnut, 0, 0.402, -0.013); put(g, new THREE.SphereGeometry(0.02, 32, 20), walnut, 0, 0.42, -0.013);
  put(g, surf(80, 2, (u, v) => bodyAt(u * Math.PI * 2, y0 + 0.004, -0.004 - v * 0.2).setY(y0 + 0.006)), std("#0d1222", 0.95)).material.side = THREE.DoubleSide;
  put(g, new THREE.CylinderGeometry(0.0125, 0.0125, 0.16, 28), brass, 0, y0 - 0.07, 0); put(g, new THREE.CylinderGeometry(0.105, 0.115, 0.022, 64), walnut, 0, y0 - 0.152, 0); put(g, new THREE.TorusGeometry(0.018, 0.006, 14, 40), brass, 0, y0 - 0.138, 0, Math.PI / 2);
  g.position.y = -(y0 - 0.163); const o = new THREE.Group(); o.add(g); return o;
}

export const MAKE = { phone, headphones, speakers, console: consoleBox, tablet, tv, pc, painting, cap, shades, suit };

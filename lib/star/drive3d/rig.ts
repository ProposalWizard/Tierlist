/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * A DRIVE CAR'S PARTS (driving phase 1-2, 28 Nov 2026): a cut-wheel car (tools/cars/cut_wheels.py,
 * public/star/drive3d/car-<id>.glb) split into its body (under a tilt group: roll, pitch) and its four
 * wheels (on the root: they stay on the road; the fronts steer). Used by the drive (./scene.ts) and the
 * arrival at the real compound (lib/star/world3d/testScene.ts, ./arrival.ts).
 */
/** Your car's parts: the body under a tilt group (roll, pitch), the wheels on the root (they stay on the road). */
export function rigCar(T: any, root: any, o: { creased?: (g: any, angle: number) => any; /** the car's own paint (sRGB 0..1, cars.ts): its baked light and shade evened out */ paint?: [number, number, number] } = {}) {
  const out = new T.Group();
  const tilt = new T.Group();
  out.add(tilt);
  const wheels: { node: any; front: boolean }[] = [];
  const kids = [...root.children];
  let body: any = null;
  for (const k of kids) {
    if (/^wheel_/.test(k.name)) { k.rotation.order = "YXZ"; out.add(k); wheels.push({ node: k, front: /^wheel_F/.test(k.name) }); }
    else { tilt.add(k); if (!body) body = k; }
  }
  // the body's shading from its own shape (BufferGeometryUtils.toCreasedNormals, 45°): the file's normals are packed
  // to 8 bits (scripts/perf3d/shrink-models.mjs) and read dented close up; the parked compound cars do the same
  // the paint first (its colours tell the body from the glass and the trim), then the lumps out of the paint, then the normals
  let aerial: any = null;
  if (o.paint) { const fin = layFin(T, tilt); aerial = fin; evenPaint(T, tilt, o.paint, fin, rearPlate(T, tilt, wheels.some((w) => w.front && w.node.position.z < 0) ? 1 : -1)); relaxPaint(T, tilt, o.paint); }
  if (o.creased) tilt.traverse((m: any) => { if (m.isMesh && !m.userData.creased) { const g = o.creased!(m.geometry, Math.PI / 4); if (g && g !== m.geometry) { m.geometry = g; m.userData.creased = true; } } });
  if (aerial) smoothFin(T, tilt, aerial);
  const box = new T.Box3().setFromObject(tilt);
  // a wheel that came out of the cut with a bit of body on it (the light copies' front arches): the bit spins with
  // the wheel and leaves a hole. Every wheel keeps only the triangles round its hub (within 1.12 × its radius).
  if (wheels.length) {
    const rW = wheels.reduce((a, w) => a + w.node.position.y, 0) / wheels.length;
    for (const w of wheels) trimWheel(T, w.node, rW * 1.12);
    // and slivers of body left inside a wheel's own space (under the arch, below the hub): they hang below the sill
    clearArches(T, tilt, wheels.map((w) => w.node.position.clone()), rW);
  }
  const fz = wheels.filter((w) => w.front).map((w) => w.node.position.z), rz = wheels.filter((w) => !w.front).map((w) => w.node.position.z);
  const wheelbase = fz.length && rz.length ? Math.abs(fz.reduce((a, b) => a + b, 0) / fz.length - rz.reduce((a, b) => a + b, 0) / rz.length) : 2.6;
  const wheelR = wheels.length ? wheels.reduce((a, w) => a + w.node.position.y, 0) / wheels.length : 0.4;
  // arch liners: a dark half-drum over each wheel inside the arch, so a gap the wheel cut left in the body (the light
  // copies' front arches) shows a dark arch, never the sky through the car
  // (all of them, and the aerial, one draw)
  if (wheels.length) {
    const pos: number[] = [], nor: number[] = [], add = (g: any, x: number, y: number, z: number) => { const q = g.index ? g.toNonIndexed() : g, P = q.attributes.position, N = q.attributes.normal; for (let i = 0; i < P.count; i++) { pos.push(P.getX(i) + x, P.getY(i) + y, P.getZ(i) + z); nor.push(N.getX(i), N.getY(i), N.getZ(i)); } g.dispose(); };
    // a little inboard of the tyre's outer face
    for (const w of wheels) { const g = new T.CylinderGeometry(wheelR * 1.1, wheelR * 1.1, 0.26, 14, 1, true, 0, Math.PI); g.rotateZ(Math.PI / 2); add(g, w.node.position.x - Math.sign(w.node.position.x || 1) * 0.05, w.node.position.y, w.node.position.z); }
    if (aerial) {
      // a small shark's fin, leaning back, as the roof slopes
      const front = wheels.some((w) => w.front && w.node.position.z < 0) ? -1 : 1, z = (aerial.x + aerial.y) / 2, y = (aerial.z + aerial.w) / 2, g = new T.BufferGeometry(), sec = (h: number, zz: number, wd: number, L: number) => [[0, h, zz + front * L], [wd, h, zz], [0, h, zz - front * L], [-wd, h, zz]];
      const R = [sec(-0.02, 0, 0.034, 0.095), sec(0.018, -front * 0.012, 0.02, 0.066), sec(0.05, -front * 0.04, 0.007, 0.026)], p: number[] = [];
      for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const k = (i + 1) % 4; p.push(...R[j][i], ...R[j][k], ...R[j + 1][k], ...R[j][i], ...R[j + 1][k], ...R[j + 1][i]); }
      p.push(...R[2][0], ...R[2][1], ...R[2][2], ...R[2][0], ...R[2][2], ...R[2][3]);
      g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.rotateX(Math.atan2(-(aerial.w - aerial.z), aerial.y - aerial.x)); g.computeVertexNormals(); add(g, 0, y, z);
    }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
    const liner = new T.Mesh(g, new T.MeshStandardMaterial({ color: "#0d0e10", roughness: 1, side: T.DoubleSide })); liner.name = "arch-liner"; tilt.add(liner);
  }
  return { root: out, tilt, body: tilt, wheels, wheelbase, wheelR, width: box.max.x - box.min.x, length: box.max.z - box.min.z };
}


const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
/**
 * The little fin on the roof (a generated aerial, painted the car's colour): from behind it read as a red spike. It is
 * laid down onto the roof, in the roof's own shine and paint, and a real one (small, black) stands there. Gives back where it is, in the car's own space: from,
 * to (along the car), and the roof's height at each end.
 */
function layFin(T: any, root: any): any {
  const found = new T.Vector4(0, -1, 99, 99);
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), v = new T.Vector3();
  root.traverse((m: any) => {
    if (!m.isMesh || !m.material?.map || m.material.name === "plate" || m.userData.finless) return;
    const p = m.geometry.attributes.position, M = inv.clone().multiply(m.matrixWorld), back = M.clone().invert();
    const P: number[] = []; let top = 0;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); P.push(v.x, v.y, v.z); top = Math.max(top, v.y); }
    // the roof beside it: a straight line fitted through the points near this distance along the car
    const side: [number, number][] = [], mid: number[] = [];
    for (let i = 0; i < P.length; i += 3) { const x = Math.abs(P[i]); if (P[i + 1] < top * 0.8) continue; if (x > 0.13 && x < 0.34) side.push([P[i + 2], P[i + 1]]); else if (x < 0.1) mid.push(i); }
    const level = (z: number) => {
      let w = 0, wz = 0, wy = 0, zz = 0, zy = 0;
      for (const [a, y] of side) { const d = a - z; if (Math.abs(d) > 0.3) continue; const k = Math.exp(-d * d * 90); w += k; wz += k * d; wy += k * y; zz += k * d * d; zy += k * d * y; }
      const D = w * zz - wz * wz;
      return w < 1 ? null : D > 1e-6 ? (wy * zz - wz * zy) / D : wy / w;
    };
    // the roof's crown: how much higher its middle is than its sides (most middle points are plain roof)
    const lv = mid.map((i) => level(P[i + 2])), up = mid.map((i, k) => (lv[k] === null ? null : P[i + 1] - lv[k]!)).filter((q): q is number => q !== null).sort((a, b) => a - b);
    const crown = up.length ? Math.max(0, Math.min(0.05, up[Math.floor(up.length * 0.4)])) : 0;
    let g: any = null; const at = [Infinity, -Infinity];
    mid.forEach((i, k) => {
      const y = lv[k];
      if (y === null || P[i + 1] < y + crown + 0.018) return;
      if (!g) { g = m.geometry.clone(); const f = new Float32Array(p.count * 3); for (let q = 0; q < p.count; q++) { f[q * 3] = p.getX(q); f[q * 3 + 1] = p.getY(q); f[q * 3 + 2] = p.getZ(q); } g.setAttribute("position", new T.BufferAttribute(f, 3)); }
      at[0] = Math.min(at[0], P[i + 2]); at[1] = Math.max(at[1], P[i + 2]);
      v.set(P[i], y + crown, P[i + 2]).applyMatrix4(back);
      g.attributes.position.setXYZ(i / 3, v.x, v.y, v.z);
    });
    if (g) { m.geometry = g; found.set(at[0], at[1], (level(at[0]) ?? 99) + crown, (level(at[1]) ?? 99) + crown); }
    m.userData.finless = true;
  });
  return found.y > found.x ? found : null;
}
/** The folded triangles left there shine as the roof beside them does. */
function smoothFin(T: any, root: any, fin: any) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), v = new T.Vector3(), n = new T.Vector3();
  root.traverse((m: any) => {
    const g = m.geometry; if (!m.isMesh || !g?.attributes.normal || !m.userData.evened) return;
    const p = g.attributes.position, M = inv.clone().multiply(m.matrixWorld), back = M.clone().invert(), roofY = (z: number) => fin.z + ((fin.w - fin.z) * (z - fin.x)) / (fin.y - fin.x);
    const near: number[] = [], beside: number[][] = [];
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(M); if (v.z < fin.x - 0.15 || v.z > fin.y + 0.15 || Math.abs(v.y - roofY(v.z)) > 0.05) continue;
      if (Math.abs(v.x) < 0.12) near.push(i, v.z); else if (Math.abs(v.x) < 0.32) { n.fromBufferAttribute(g.attributes.normal, i).transformDirection(M); if (n.y > 0.7) beside.push([v.z, n.y, n.z]); }
    }
    if (!near.length || !beside.length) return;
    const N = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { N[i * 3] = g.attributes.normal.getX(i); N[i * 3 + 1] = g.attributes.normal.getY(i); N[i * 3 + 2] = g.attributes.normal.getZ(i); }
    for (let k = 0; k < near.length; k += 2) { let y = 0, z = 0; for (const [a, b, c] of beside) { const w = Math.exp(-((a - near[k + 1]) ** 2) * 120); y += w * b; z += w * c; } if (y < 1e-6) continue; n.set(0, y, z).normalize().transformDirection(back); N.set([n.x, n.y, n.z], near[k] * 3); }
    g.setAttribute("normal", new T.BufferAttribute(N, 3));
  });
}
/** The middle of the back number plate, in the tilt group's own space (`end`: which way the back of the car is), or null. */
function rearPlate(T: any, root: any, end: 1 | -1): any {
  let at: any = null;
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), v = new T.Vector3();
  root.traverse((m: any) => {
    if (!m.isMesh || m.material?.name !== "plate") return;
    const p = m.geometry.attributes.position, b = new T.Box3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).applyMatrix4(inv); if (v.z * end > 0) b.expandByPoint(v); }
    if (!b.isEmpty()) at = b.getCenter(new T.Vector3());
  });
  return at;
}

/**
 * The generated cars' pictures carry baked light and shade: on the paint it reads as dents and lumps close up. Where
 * the picture is the car's own paint colour, most of that is taken out (the paint's own colour, 30% of the picture's
 * light and dark kept), so the real lights and the smoothed normals shape the body instead. Glass, lamps, tyres,
 * trim and the plates keep their picture.
 * `plate`: the made-up lettering the car came with was painted out in one flat near-black (tools/models3d/deplate.mjs),
 * and that patch is wider than the new plate: round the back plate, anything that dark is the car's paint again.
 */
function evenPaint(T: any, root: any, paint: [number, number, number], fin: any, plate: any = null) {
  const f = new T.Vector3(lin(paint[0]), lin(paint[1]), lin(paint[2]));
  const fl = Math.max(1e-3, 0.2126 * f.x + 0.7152 * f.y + 0.0722 * f.z);
  root.traverse((m: any) => {
    if (!m.isMesh || !m.material?.map || m.material.name === "plate" || m.userData.evened) return;
    const mat = m.material.clone();
    root.updateMatrixWorld(true);
    const toCar = root.matrixWorld.clone().invert().multiply(m.matrixWorld), at = plate ?? new T.Vector3(0, -99, 0);
    mat.onBeforeCompile = (sh: any) => {
      sh.uniforms.uPaint = { value: f }; sh.uniforms.uPaintL = { value: fl }; sh.uniforms.uToCar = { value: toCar }; sh.uniforms.uPlate = { value: at }; sh.uniforms.uFin = { value: fin ?? new T.Vector4(0, -1, 99, 99) };
      sh.vertexShader = "uniform mat4 uToCar; uniform vec3 uPlate; varying vec3 vPlate;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n  vPlate = (uToCar * vec4(position, 1.0)).xyz - uPlate;");
      sh.fragmentShader = "uniform vec3 uPaint; uniform float uPaintL; uniform vec4 uFin; uniform vec3 uPlate; varying vec3 vPlate;\n" + sh.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
  float paintK = 0.0;
  {
    vec3 cc = diffuseColor.rgb;
    float l = dot(cc, vec3(0.2126, 0.7152, 0.0722));
    float near = 1.0 - smoothstep(0.16, 0.45, distance(cc / max(l, 1e-3), uPaint / uPaintL));
    near *= smoothstep(0.02, 0.08, l / uPaintL) * (1.0 - smoothstep(1.6, 2.4, l / uPaintL));
    // a flat panel's white shine is painted into the picture too: on the roof and the bonnet, pale is paint
    vec3 fn = normalize(cross(dFdx(vPlate), dFdy(vPlate)));
    near = max(near, smoothstep(0.74, 0.88, abs(fn.y)) * smoothstep(1.0, 1.5, l / uPaintL));
    diffuseColor.rgb = mix(cc, uPaint * mix(1.0, min(l / uPaintL, 1.5), 0.3), near); paintK = near;
    vec3 q = abs(vPlate);
    if (q.x < 0.6 && q.y < 0.22 && q.z < 0.3) diffuseColor.rgb = mix(uPaint * 0.8, diffuseColor.rgb, smoothstep(0.3, 0.62, l / uPaintL));
    // where the old aerial stood, plain paint
    vec3 fp = vPlate + uPlate; float ft = (fp.z - uFin.x) / max(uFin.y - uFin.x, 0.01);
    if (abs(fn.y) > 0.86 && abs(fp.x) < 0.12 && ft > -0.15 && ft < 1.0 && fp.y > mix(uFin.z, uFin.w, ft) - 0.01) diffuseColor.rgb = mix(uPaint, diffuseColor.rgb, smoothstep(0.3, 0.75, l / uPaintL));
  }`).replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n  roughnessFactor = max(roughnessFactor, 0.52 * paintK); ").replace("#include <aomap_fragment>", "#include <aomap_fragment>\n  { vec3 ds = reflectedLight.directSpecular, es = reflectedLight.indirectSpecular; reflectedLight.indirectSpecular = mix(es, es * 0.6 / (1.0 + 9.0 * dot(es, vec3(0.333))), paintK); reflectedLight.directSpecular = mix(ds, ds * 0.25 / (1.0 + 4.0 * dot(ds, vec3(0.333))), paintK); } // the bright sky on a flat roof was a white sheet");
    };
    mat.customProgramCacheKey = () => `drive-even-${paint.join(",")}`;
    m.material = mat; m.userData.evened = true;
  });
}

/** The colour of a car's picture under each vertex (its uv), linear 0..1, or null when the picture can't be read. */
function vertexColoursFromMap(m: any): Float32Array | null {
  const img = m.material?.map?.image;
  const uv = m.geometry.attributes.uv;
  if (!img || !uv || typeof document === "undefined") return null;
  const W = Math.min(512, img.width || 512), H = Math.min(512, img.height || 512);
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d", { willReadFrequently: true });
  if (!x) return null;
  try { x.drawImage(img, 0, 0, W, H); } catch { return null; }
  const px = x.getImageData(0, 0, W, H).data;
  const flip = m.material.map.flipY;
  const out = new Float32Array(uv.count * 3);
  for (let i = 0; i < uv.count; i++) {
    let u = uv.getX(i) % 1, v = uv.getY(i) % 1; if (u < 0) u += 1; if (v < 0) v += 1;
    const xx = Math.min(W - 1, Math.floor(u * W)), yy = Math.min(H - 1, Math.floor((flip ? 1 - v : v) * H));
    const k = (yy * W + xx) * 4;
    out[i * 3] = lin(px[k] / 255); out[i * 3 + 1] = lin(px[k + 1] / 255); out[i * 3 + 2] = lin(px[k + 2] / 255);
  }
  return out;
}

/**
 * The generated bodies are lumpy (the picture-to-3D model's surface): a few passes of Taubin smoothing (shrink-free)
 * over the PAINT only, welded across the seams, so the panels read smooth; the glass, lamps, grille, trim and the
 * edges where paint meets them stay where they are. Runs once per car on load (16k triangles: a few milliseconds).
 */
function relaxPaint(T: any, root: any, paint: [number, number, number], passes = 7) {
  const P = [lin(paint[0]), lin(paint[1]), lin(paint[2])];
  const pl = Math.max(1e-3, 0.2126 * P[0] + 0.7152 * P[1] + 0.0722 * P[2]);
  root.traverse((m: any) => {
    const g0 = m.isMesh && m.material?.map && m.material.name !== "plate" ? m.geometry : null;
    if (!g0 || m.userData.relaxed) return;
    const colA = vertexColoursFromMap(m);
    if (!colA) return;
    const g = g0.clone(); // shared with the cached file: never change that one
    const pos = g.attributes.position, n = pos.count;
    const col = { getX: (i: number) => colA[i * 3], getY: (i: number) => colA[i * 3 + 1], getZ: (i: number) => colA[i * 3 + 2] };
    // weld by position
    const key = new Map<string, number>(), wid = new Int32Array(n);
    const wp: number[] = [];
    const isPaint: boolean[] = [];
    for (let i = 0; i < n; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const k = `${Math.round(x * 2e4)},${Math.round(y * 2e4)},${Math.round(z * 2e4)}`;
      let w = key.get(k);
      const r = col.getX(i), gg = col.getY(i), b = col.getZ(i), l = 0.2126 * r + 0.7152 * gg + 0.0722 * b;
      const paintish = l > 0.02 && Math.hypot(r / l - P[0] / pl, gg / l - P[1] / pl, b / l - P[2] / pl) < 0.2;
      if (w === undefined) { w = wp.length / 3; key.set(k, w); wp.push(x, y, z); isPaint.push(paintish); }
      else if (!paintish) isPaint[w] = false; // a seam with anything else on it stays put
      wid[i] = w;
    }
    const W = wp.length / 3;
    const nb: Set<number>[] = Array.from({ length: W }, () => new Set<number>());
    const idx: ArrayLike<number> = g.index ? g.index.array : Array.from({ length: n }, (_, i) => i);
    for (let t = 0; t < idx.length; t += 3) {
      const a = wid[idx[t]], b = wid[idx[t + 1]], c = wid[idx[t + 2]];
      nb[a].add(b); nb[a].add(c); nb[b].add(a); nb[b].add(c); nb[c].add(a); nb[c].add(b);
    }
    // a paint vertex next to a non-paint one is an edge (a lamp's rim, a window line): it stays too
    const free = isPaint.map((p, w) => p && Array.from(nb[w]).every((q) => isPaint[q]));
    let cur = Float32Array.from(wp);
    const step = (f: number) => {
      const nx = Float32Array.from(cur);
      for (let w = 0; w < W; w++) {
        if (!free[w] || !nb[w].size) continue;
        let sx = 0, sy = 0, sz = 0;
        nb[w].forEach((q) => { sx += cur[q * 3]; sy += cur[q * 3 + 1]; sz += cur[q * 3 + 2]; });
        const k = nb[w].size;
        nx[w * 3] += f * (sx / k - cur[w * 3]); nx[w * 3 + 1] += f * (sy / k - cur[w * 3 + 1]); nx[w * 3 + 2] += f * (sz / k - cur[w * 3 + 2]);
      }
      cur = nx;
    };
    for (let i = 0; i < passes; i++) { step(0.5); step(-0.53); }
    const out = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const w = wid[i]; out[i * 3] = cur[w * 3]; out[i * 3 + 1] = cur[w * 3 + 1]; out[i * 3 + 2] = cur[w * 3 + 2]; }
    g.setAttribute("position", new T.BufferAttribute(out, 3));
    g.computeBoundingBox(); g.computeBoundingSphere();
    m.geometry = g; m.userData.relaxed = true;
  });
}

/** Keep only the wheel's own triangles: every corner within `r` of the hub's axle (the node's x axis, local metres). */
function trimWheel(T: any, node: any, r: number) {
  node.updateMatrixWorld(true);
  const inv = new T.Matrix4().copy(node.matrixWorld).invert();
  const v = new T.Vector3();
  node.traverse((m: any) => {
    if (!m.isMesh || m.userData.trimmed) return;
    const g = m.geometry, pos = g.attributes.position, n = pos.count;
    const toNode = new T.Matrix4().multiplyMatrices(inv, m.matrixWorld);
    const ok = new Uint8Array(n);
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(toNode); ok[i] = Math.hypot(v.y, v.z) <= r ? 1 : 0; }
    const idx: ArrayLike<number> = g.index ? g.index.array : Array.from({ length: n }, (_, i) => i);
    const keep: number[] = [];
    let dropped = 0;
    for (let t = 0; t < idx.length; t += 3) {
      if (ok[idx[t]] && ok[idx[t + 1]] && ok[idx[t + 2]]) keep.push(idx[t], idx[t + 1], idx[t + 2]); else dropped++;
    }
    if (!dropped) return;
    const g2 = g.clone(); // shared with the cached file: never change that one
    g2.setIndex(keep);
    m.geometry = g2; m.userData.trimmed = true;
  });
}

/** Drop body triangles lying wholly under a wheel's arch (below the hub, the tyre's width, ±1.2 × r along) that reach
 *  down to the ground: the cut's leftovers there show as dark shards hanging under the sill. */
function clearArches(T: any, body: any, hubs: any[], r: number) {
  body.updateMatrixWorld(true);
  const v = new T.Vector3();
  body.traverse((m: any) => {
    if (!m.isMesh || m.name === "arch-liner" || m.userData.archCleared || m.material?.name === "arch_liner") return;
    const g = m.geometry, pos = g.attributes.position, n = pos.count;
    const inDrum = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
      for (const h of hubs) if (Math.abs(v.x - h.x) < 0.3 && v.y < h.y && Math.abs(v.z - h.z) < r * 1.2) { inDrum[i] = v.y < 0.1 ? 2 : 1; break; }
    }
    const idx: ArrayLike<number> = g.index ? g.index.array : Array.from({ length: n }, (_, i) => i);
    const keep: number[] = [];
    let dropped = 0;
    for (let t = 0; t < idx.length; t += 3) {
      // wholly under the arch, and reaching down to the ground (a dangling shard, never the sill or the bumper's edge)
      const a0 = inDrum[idx[t]], a1 = inDrum[idx[t + 1]], a2 = inDrum[idx[t + 2]];
      if (a0 && a1 && a2 && (a0 === 2 || a1 === 2 || a2 === 2)) dropped++; else keep.push(idx[t], idx[t + 1], idx[t + 2]);
    }
    if (!dropped) return;
    const g2 = g.clone(); g2.setIndex(keep);
    m.geometry = g2; m.userData.archCleared = true;
  });
}

/*
 * PLACES, WEATHER AND CLOSE-UPS: the tunnel, the training pitch, goal nets that give, rain, mist, breath, spray,
 * grass you can put a camera in, laces, and the boot on its own. film.js calls all of this.
 * Everything is worked out from the time alone (no chance, no memory), so a moment always looks the same.
 */
window.KIBPLACES = (T, L, K) => {
const V = (a) => new T.Vector3(...a), clamp = K.clamp, mix = K.mix, rad = Math.PI / 180;
/** The same number between 0 and 1 for the same a and b, always. */
const pick = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 16), 1911520717); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
K.pick = pick;
const bothSides = (m) => { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;"); }; return m; };
/** A picture drawn with canvas code, ready to put on a surface. */
function picture(w, h, paint, repeat) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; paint(c.getContext("2d"), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...repeat); } return t;
}
K.picture = picture;
const blend = (a, b, k) => "#" + new T.Color(a).lerp(new T.Color(b), k).getHexString();
const soft = picture(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.45, "rgba(255,255,255,.42)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });

// ── goal nets that give when the ball hits them ──
const HW = 3.66, TOP = 2.44, ROOF = 0.9, DEEP = 2, SLOPE = Math.hypot(TOP, DEEP - ROOF), TY = -TOP / SLOPE, TZ = -(DEEP - ROOF) / SLOPE, NY = -TZ, NZ = TY;
const netAt = (v) => (v < ROOF ? [TOP, -v] : [TOP + TY * (v - ROOF), -ROOF + TZ * (v - ROOF)]);
/** Where the ball ends up in the net: x across, y high. `stretch` is how far it pushes the net back, in metres. */
K.inNet = (x, y, stretch = 0.45, far = false) => { const v = ROOF + (TOP - y) / -TY, [py, pz] = netAt(v), d = stretch - K.BALL_R, p = [x, Math.max(K.BALL_R, py + NY * d), pz + NZ * d]; return far ? [-p[0], p[1], 105 - p[2]] : p; };
const rope = picture(64, 64, (g) => { g.strokeStyle = "#fff"; g.lineWidth = 7; g.strokeRect(0, 0, 64, 64); g.fillStyle = "#fff"; for (const x of [0, 64]) for (const y of [0, 64]) { g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); } }, [1, 1]);
function makeNet() {
  const g = new T.Group(), m = new T.MeshBasicMaterial({ map: rope, color: "#e4e8ee", transparent: true, alphaTest: 0.08, side: T.DoubleSide, depthWrite: false }), len = ROOF + SLOPE, nx = 72, nv = 36, cell = 0.125;
  const s = new T.BufferGeometry(), P = new Float32Array((nx + 1) * (nv + 1) * 3), U = [], I = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nx; i++) { U.push((i / nx) * 2 * HW / cell, (j / nv) * len / cell); if (i < nx && j < nv) { const a = j * (nx + 1) + i, b = a + nx + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } }
  s.setAttribute("position", new T.BufferAttribute(P, 3)); s.setAttribute("uv", new T.Float32BufferAttribute(U, 2)); s.setIndex(I);
  const sheet = new T.Mesh(s, m); sheet.frustumCulled = false; g.add(sheet);
  for (const sx of [-1, 1]) { const c = [[0, 0], [TOP, 0], [TOP, -ROOF], [0, -DEEP]], b = new T.BufferGeometry(); b.setAttribute("position", new T.Float32BufferAttribute(c.flatMap(([y, z]) => [sx * HW, y, z]), 3)); b.setAttribute("uv", new T.Float32BufferAttribute(c.flatMap(([y, z]) => [z / cell, y / cell]), 2)); b.setIndex([0, 1, 2, 0, 2, 3]); g.add(new T.Mesh(b, m)); }
  let still = null;
  // ball: where it is now in this goal's own frame. hit: { t: seconds since it first touched, x, v } or null
  g.userData.pose = (ball, hit) => {
    let push = 0, bx = 0, bv = 0;
    if (ball && ball[2] < 0.1 && ball[2] > -DEEP - 1.5 && Math.abs(ball[0]) < HW) { push = Math.max(0, (ball[1] - TOP) * NY + (ball[2] + ROOF) * NZ + K.BALL_R); bx = ball[0]; bv = clamp(ROOF + (ball[1] - TOP) * TY + (ball[2] + ROOF) * TZ, ROOF, len); }
    const wave = hit && hit.t >= 0 ? 0.13 * Math.exp(-2.4 * hit.t) * Math.sin(13 * hit.t) : 0;
    if (!push && Math.abs(wave) < 1e-4) { if (still) return; still = true; } else still = false;
    const w2 = 2 * (0.3 + 0.35 * push) ** 2;
    for (let j = 0, q = 0; j <= nv; j++) { const v = (j / nv) * len, [y, z] = netAt(v), pin = clamp(v / 0.35) * clamp((len - v) / 0.3); for (let i = 0; i <= nx; i++, q += 3) {
      const x = -HW + (i / nx) * 2 * HW, side = clamp((HW - Math.abs(x)) / 0.35); let d = push ? push * Math.exp(-((x - bx) ** 2 + (v - bv) ** 2) / w2) : 0;
      if (wave) d += wave * Math.exp(-((x - hit.x) ** 2 + (v - hit.v) ** 2) / 2.6) * pin * side;
      P[q] = x; P[q + 1] = Math.max(0.01, y + NY * d); P[q + 2] = z + NZ * d;
    } }
    s.attributes.position.needsUpdate = true;
  };
  g.userData.pose(null, null); return g;
}
const nets = [makeNet(), makeNet()]; nets[1].rotation.y = Math.PI; nets[1].position.z = 105;
function poseNets(both, ball, hit) {
  nets[1].visible = both; nets[0].userData.pose(ball && ball[2] < 52 ? ball : null, hit && !hit.far ? hit : null);
  if (both) nets[1].userData.pose(ball && ball[2] >= 52 ? [-ball[0], ball[1], 105 - ball[2]] : null, hit?.far ? hit : null);
}
/** Has the ball at p touched the back of a net? */
const netTouch = (p) => { const far = p[2] > 52, q = far ? [-p[0], p[1], 105 - p[2]] : p; if (q[2] > -0.2 || q[2] < -4 || Math.abs(q[0]) > HW || q[1] > TOP) return null; return (q[1] - TOP) * NY + (q[2] + ROOF) * NZ + K.BALL_R > 0 ? { far, x: q[0], v: ROOF + (q[1] - TOP) * TY + (q[2] + ROOF) * TZ } : null; };

// ── rain, splashes and mist: many small cards placed by their own number and the time ──
function cards(n, vert, frag, order = 6) {
  const g = new T.InstancedBufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const s = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) s[i] = pick(i, n); g.setAttribute("seed", new T.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, fog: false, uniforms: { uT: { value: 0 }, uC: { value: new T.Vector3() }, uAmt: { value: 1 }, uCol: { value: new T.Color("#ffffff") }, uLen: { value: 0.03 }, uPx: { value: 0.001 } },
    vertexShader: `attribute vec4 seed; uniform float uT, uAmt, uLen, uPx; uniform vec3 uC; varying vec2 vQ; varying float vA, vK, vS;\nvec3 wrap(vec3 p, vec3 b) { return mod(p - uC + b * 0.5, b) + uC - b * 0.5; }\nfloat h11(float n) { return fract(sin(n * 127.1) * 43758.5453); }\n${vert}`,
    fragmentShader: `uniform vec3 uCol; uniform float uAmt; varying vec2 vQ; varying float vA, vK, vS;\nfloat h11(float n) { return fract(sin(n * 127.1) * 43758.5453); }\n${frag}` }));
  m.frustumCulled = false; m.renderOrder = order; m.visible = false; return m;
}
const rain = cards(6000, `void main() {
  vQ = position.xy; float v = 8.5 + 3.0 * seed.w; vec3 fall = normalize(vec3(0.11, -1.0, 0.05)), p = wrap(seed.xyz * vec3(16.0, 9.0, 16.0) + fall * v * uT, vec3(16.0, 9.0, 16.0));
  float d = distance(p, cameraPosition), len = max(0.012, uLen * v), w = max(0.0016, d * uPx * 0.75); vec3 side = normalize(cross(fall, cameraPosition - p));
  vA = step(seed.w * 0.999, uAmt) * smoothstep(0.35, 1.4, d) * (1.0 - smoothstep(9.0, 15.0, d)) * step(0.0, p.y); vK = 0.0;
  p += side * position.x * w - fall * position.y * len; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
  `void main() { gl_FragColor = vec4(uCol, vA * 0.5 * (1.0 - abs(vQ.x) * 0.6) * smoothstep(0.0, 0.25, vQ.y) * smoothstep(1.0, 0.4, vQ.y)); }`);
const splash = cards(420, `void main() {
  vQ = position.xy; float life = 0.3, s = uT / life + seed.x * 7.0, n = floor(s); vK = fract(s); vec3 p = wrap(vec3(h11(seed.y * 91.0 + n * 3.1) * 9.0, 0.0, h11(seed.z * 57.0 + n * 5.7) * 9.0), vec3(9.0, 1.0, 9.0)); p.y = 0.0;
  float d = distance(p, cameraPosition); vS = seed.x + n * 0.37; vA = step(seed.w * 0.999, uAmt) * smoothstep(0.7, 1.5, d) * (1.0 - smoothstep(4.0, 7.5, d)); vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), cameraPosition - p)); float k = 0.035 + 0.04 * seed.w;
  p += side * position.x * k + vec3(0.0, position.y * k * 1.7, 0.0); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
  `void main() { float a = 0.0; for (int j = -2; j <= 2; j++) { float f = float(j); float q = h11(vS + f * 0.7), z = h11(vS * 1.7 + f); vec2 c = vec2((f + q - 0.5) * 0.4 * vK, (0.8 + 1.7 * z) * vK * (1.05 - vK) * 1.1); a += smoothstep(0.05 + 0.09 * q, 0.02, length((vQ - c) * vec2(1.0, 1.7))) * (1.0 - vK); } gl_FragColor = vec4(uCol, clamp(a, 0.0, 1.0) * vA * 0.7); }`);
const mist = cards(46, `void main() {
  vQ = vec2(position.x, position.y * 2.0 - 1.0); vec3 p = wrap(vec3(seed.x * 90.0 + uT * (0.25 + 0.3 * seed.w), 0.0, seed.z * 90.0 + uT * 0.12), vec3(90.0, 1.0, 90.0)); p.y = 0.15 + 1.5 * seed.y * seed.y;
  float d = distance(p.xz, cameraPosition.xz), r = 7.0 + 9.0 * seed.w; vA = smoothstep(5.0, 15.0, d) * (1.0 - smoothstep(34.0, 45.0, d)); vK = 0.0; vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), vec3(cameraPosition.x - p.x, 0.0, cameraPosition.z - p.z)));
  p += side * position.x * r + vec3(0.0, (position.y - 0.5) * r * 0.3, 0.0); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
  `void main() { float r = clamp(1.0 - length(vQ), 0.0, 1.0); gl_FragColor = vec4(uCol, r * r * vA * uAmt * 0.42); }`, 5);

// ── breath in cold air; spray and torn grass from a strike ──
const puffs = Array.from({ length: 36 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: soft, transparent: true, depthWrite: false, fog: false, color: "#dfe8f5" })); s.renderOrder = 7; s.visible = false; return s; });
function poseBreath(list, t) {
  let n = 0;
  for (const { mouth, forward, back, every, amount } of list) {
    const now = Math.floor(t / every);
    for (let k = now; k >= now - 1 && k >= -1; k--) for (let j = 0; j < 7 && n < puffs.length; j++) {
      const age = t - (k * every + j * 0.11); if (age <= 0 || age > 1.7) continue;
      const s = puffs[n++], out = 0.05 + 0.5 * (1 - Math.exp(-1.7 * age)), m = back(age);
      s.position.set(mouth[0] + forward[0] * out + m[0] + (pick(k, j) - 0.5) * 0.12 * age, mouth[1] - 0.02 + 0.07 * age + (pick(j, k) - 0.5) * 0.08 * age, mouth[2] + forward[2] * out + m[1]);
      s.scale.setScalar(0.07 + 0.3 * age); s.material.opacity = 0.24 * amount * clamp(age / 0.12) * (1 - age / 1.7) ** 1.5; s.visible = true;
    }
  }
  for (; n < puffs.length; n++) puffs[n].visible = false;
}
const drops = new T.InstancedMesh(new T.IcosahedronGeometry(0.0055, 1), new T.MeshBasicMaterial({ color: "#dfeaf6" }), 260), bits = new T.InstancedMesh(new T.PlaneGeometry(0.007, 0.034), bothSides(new T.MeshLambertMaterial({ color: "#5c9a45", side: T.DoubleSide })), 90);
for (const m of [drops, bits]) { m.frustumCulled = false; m.visible = false; }
const M4 = new T.Matrix4(), Q = new T.Quaternion(), S3 = new T.Vector3(), P3 = new T.Vector3(), E3 = new T.Euler();
function poseSpray(list, t) {
  for (const [mesh, per, wet] of [[drops, 130, true], [bits, 45, false]]) {
    let n = 0;
    for (let q = 0; q < Math.min(2, list.length); q++) {
      const { t0, at, to, power, water, grass } = list[q], s = t - t0; if (s < 0 || s > 1.6) continue;
      for (let i = 0; i < per * clamp(wet ? water : grass); i++) {
        const a = to * rad + (pick(i, 1) - 0.5) * 1.9, up = (0.6 + 2.6 * pick(i, 2)) * power, out = (0.4 + 3.2 * pick(i, 3) ** 1.5) * power * (wet ? 1 : 0.6), y = at[1] + up * s - 4.9 * s * s * (wet ? 1 : 0.8); if (y < 0) continue;
        P3.set(at[0] + Math.sin(a) * out * s + (pick(i, 5) - 0.5) * 0.12, y, at[2] + Math.cos(a) * out * s + (pick(i, 6) - 0.5) * 0.12);
        E3.set(pick(i, 7) * 6 + s * 9, pick(i, 8) * 6 + s * 7, 0, "XYZ"); Q.setFromEuler(E3); S3.setScalar(wet ? 0.5 + 1.3 * pick(i, 9) ** 2 : 0.8 + 0.6 * pick(i, 9)); mesh.setMatrixAt(n++, M4.compose(P3, Q, S3));
      }
    }
    mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = true;
  }
}

// ── grass blades round a low, close camera ──
const BLADE = 0.022, SIDE = 150, blades = (() => {
  const g = new T.BufferGeometry(), w = 0.0034; g.setAttribute("position", new T.Float32BufferAttribute([-w, 0, 0, w, 0, 0, -w * 0.75, 0.5, 0.05, w * 0.75, 0.5, 0.05, 0, 1, 0.2], 3)); g.setAttribute("normal", new T.Float32BufferAttribute(Array(5).fill([0, 1, 0.25]).flat(), 3)); g.setAttribute("color", new T.Float32BufferAttribute([.6, .6, .6, .6, .6, .6, .9, .9, .9, .9, .9, .9, 1.15, 1.15, 1.05], 3)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
  const m = new T.InstancedMesh(g, bothSides(new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })), SIDE * SIDE); m.frustumCulled = false; m.receiveShadow = true; m.visible = false; return m;
})(), dew = new T.InstancedMesh(new T.IcosahedronGeometry(0.0022, 1), new T.MeshBasicMaterial({ color: "#f2f8ff" }), 1200); dew.frustumCulled = false; dew.visible = false;
let bladesKey = "";
function poseGrass(on, x, z, def, wet) {
  blades.visible = on; dew.visible = on && wet > 0; if (!on) return;
  const cx = Math.round(x / 0.4) * 0.4, cz = Math.round(z / 0.4) * 0.4, key = [cx, cz, ...def.grass, wet].join(); if (key === bladesKey) return; bladesKey = key;
  const i0 = Math.round(cx / BLADE), k0 = Math.round(cz / BLADE), c = new T.Color(), two = def.grass.map((h) => new T.Color(h)), R = SIDE * BLADE / 2; let n = 0, w = 0;
  for (let a = -SIDE / 2; a < SIDE / 2; a++) for (let b = -SIDE / 2; b < SIDE / 2; b++) {
    const i = i0 + a, k = k0 + b, px = (i + pick(i, k)) * BLADE, pz = (k + pick(k, i + 7)) * BLADE, r = Math.hypot(px - cx, pz - cz) / R; if (r > 1) continue;
    const h = (0.024 + 0.026 * pick(i + 3, k)) * (1 - r * r * r), band = Math.floor(pz / (105 / 18)); if (h < 0.004) continue;
    E3.set((pick(i, k + 5) - 0.5) * 0.7, pick(i + 9, k) * 6.283, 0, "YXZ"); P3.set(px, 0, pz); S3.set(1, h, h); blades.setMatrixAt(n, M4.compose(P3, Q.setFromEuler(E3), S3)); blades.setColorAt(n++, c.copy(two[((band % 2) + 2) % 2]).multiplyScalar(0.82 + 0.5 * pick(i, k + 11)));
    if (wet && w < dew.instanceMatrix.count && pick(i + 21, k) < 0.07 * wet * (1 - r * r)) { P3.set(px, h * 0.96, pz); dew.setMatrixAt(w++, M4.compose(P3, Q.identity(), S3.setScalar(0.5 + 0.9 * pick(k, i + 31)))); }
  }
  blades.count = n; dew.count = w; blades.instanceMatrix.needsUpdate = blades.instanceColor.needsUpdate = dew.instanceMatrix.needsUpdate = true;
}

// ── the places ──
const plane = (w, h, m, x, y, z, rx = 0, ry = 0) => { const o = new T.Mesh(new T.PlaneGeometry(w, h), m); o.rotation.set(rx, ry, 0); o.position.set(x, y, z); o.receiveShadow = true; return o; };
const box = (w, h, d, m, x, y, z) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; };
const hideOldNets = (g) => g.traverse((o) => { if (o.isLineSegments) { o.visible = false; for (const s of o.parent.children) if (s.geometry?.type === "PlaneGeometry") s.visible = false; } });
const TUNNEL = K.TUNNEL = { mouth: -39, end: -61, z: 52.5, half: 1.7, height: 2.75 };
function tunnel(kit, words) {
  const G = new T.Group(), { mouth, end, z, half, height } = TUNNEL, len = mouth - end, mid = (mouth + end) / 2, B = words ?? {}, main = B.colour ?? "#14161c", ink = B.ink ?? "#f4f4ee", name = B.words?.[0] ?? "";
  const wall = kit.mat("#ffffff", { map: picture(1024, 256, (g, w, h) => { g.fillStyle = "#c9ccd1"; g.fillRect(0, 0, w, h); g.fillStyle = main; g.fillRect(0, h * 0.56, w, h * 0.44); g.fillStyle = ink; g.fillRect(0, h * 0.545, w, 5); g.strokeStyle = "rgba(0,0,0,.16)"; g.lineWidth = 2; for (let y = 0, r = 0; y < h; y += 21.4, r++) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = r % 2 * 26; x < w; x += 52) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 21.4); g.stroke(); } } g.fillStyle = ink; g.font = "900 78px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(name, w / 2, h * 0.78); }, [len / 11, 1]) });
  const floor = kit.mat("#ffffff", { map: picture(128, 256, (g, w, h) => { g.fillStyle = "#30333a"; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { g.fillStyle = pick(i, 3) < 0.5 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.14)"; g.fillRect(pick(i, 1) * w, pick(i, 2) * h, 2, 2); } const r = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, h * 0.42); r.addColorStop(0, "rgba(235,240,255,.34)"); r.addColorStop(1, "rgba(235,240,255,0)"); g.fillStyle = r; g.fillRect(0, 0, w, h); }, [1, len / 2.75]) });
  const fl = plane(half * 2, len + 2, floor, mid + 1, 0.012, z, -Math.PI / 2); fl.rotation.z = Math.PI / 2; G.add(fl);
  G.add(plane(len, height, wall, mid, height / 2, z - half), plane(len, height, wall, mid, height / 2, z + half, 0, Math.PI), plane(len, half * 2, kit.mat("#7d8187"), mid, height, z, Math.PI / 2), plane(half * 2, height, kit.mat("#3a3d44"), end, height / 2, z, 0, Math.PI / 2));
  const lamp = new T.MeshBasicMaterial({ color: new T.Color(2.6, 2.7, 2.9) }); for (let x = end + 1.4; x < mouth - 0.6; x += 2.75) G.add(box(0.14, 0.035, 1.5, lamp, x, height - 0.02, z), box(0.22, 0.05, 1.6, kit.mat("#55585e"), x, height, z));
  const out = kit.mat(kit.def.stand); G.add(box(0.5, 13, 48, out, mouth - 0.24, 6.5, z - half - 24), box(0.5, 13, 48, out, mouth - 0.24, 6.5, z + half + 24), box(0.5, 13 - height, half * 2, out, mouth - 0.24, height + (13 - height) / 2, z));
  const sign = new T.MeshBasicMaterial({ map: picture(1024, 128, (g, w, h) => { g.fillStyle = main; g.fillRect(0, 0, w, h); g.fillStyle = ink; g.font = "900 82px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(name, w / 2, h * 0.54); }) });
  G.add(plane(half * 2, 0.42, sign, mouth - 0.6, height - 0.24, z, 0, -Math.PI / 2)); return G;
}
K.TRAINING = { dummies: { x: [-4.2, -3.5, -2.8, -2.1], z: 13 }, cones: { x: 12, z: [10, 31] }, balls: { x: [-15, -12.5], z: [5, 7.5] } };
function training(kit, o) {
  const G = new T.Group(), def = kit.def, line = new T.MeshBasicMaterial({ color: "#eeeee4" }), white = kit.mat("#f4f4f2", { emissive: "#ffffff", emissiveIntensity: 0.18 }), dark = kit.mat("#3b4046"), BAND = 105 / 18;
  const turf = picture(512, 1024, (g, w, h) => { for (let i = 0; i < 16; i++) { g.fillStyle = def.grass[(i + 1) % 2]; g.fillRect(0, i * h / 16, w, h / 16 + 1); } for (let i = 0; i < 26000; i++) { g.fillStyle = pick(i, 1) < 0.5 ? "rgba(0,0,0,.09)" : "rgba(255,255,230,.05)"; g.fillRect(pick(i, 2) * w, pick(i, 3) * h, 1.5, 3); } }, [2, 1]);
  G.add(plane(150, BAND * 16, kit.mat("#ffffff", { map: turf }), 0, 0, BAND * 5, -Math.PI / 2), plane(700, 700, kit.mat(blend(def.grass[0], "#1d2a1c", 0.45)), 0, -0.03, 40, -Math.PI / 2));
  const strip = (x1, z1, x2, z2) => G.add(plane(Math.abs(x2 - x1) + 0.12, Math.abs(z2 - z1) + 0.12, line, (x1 + x2) / 2, 0.01, (z1 + z2) / 2, -Math.PI / 2)), six = HW + 5.5, big = HW + 16.5;
  strip(-32, 0, 32, 0); for (const s of [-1, 1]) { strip(s * six, 0, s * six, 5.5); strip(s * big, 0, s * big, 16.5); strip(s * 32, 0, s * 32, 46); } strip(-six, 5.5, six, 5.5); strip(-big, 16.5, big, 16.5);
  const D = Math.acos(5.5 / 9.15), arc = new T.Mesh(new T.RingGeometry(9.09, 9.21, 40, 1, -Math.PI / 2 - D, 2 * D), line); arc.rotation.x = -Math.PI / 2; arc.position.set(0, 0.01, 11); const dot = new T.Mesh(new T.CircleGeometry(0.15, 16), line); dot.rotation.x = -Math.PI / 2; dot.position.set(0, 0.011, 11); G.add(arc, dot);
  const tube = (r, h, m, x, y, z) => { const c = new T.Mesh(new T.CylinderGeometry(r, r, h, 12), m); c.position.set(x, y, z); c.castShadow = true; G.add(c); return c; };
  for (const s of [-1, 1]) tube(0.06, TOP + 0.06, white, s * HW, (TOP + 0.06) / 2, 0); tube(0.06, 2 * HW + 0.12, white, 0, TOP, 0).rotation.z = Math.PI / 2;
  const mesh = kit.mat("#8b949c", { map: picture(64, 64, (g) => { g.strokeStyle = "#fff"; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 32); g.lineTo(32, 0); g.lineTo(64, 32); g.lineTo(32, 64); g.closePath(); g.stroke(); }, [260, 10]), alphaTest: 0.35, side: T.DoubleSide });
  G.add(plane(76, 3, mesh, 0, 1.5, -9)); for (let x = -38; x <= 38; x += 4) tube(0.04, 3.1, dark, x, 1.55, -9);
  for (const s of [-1, 1]) { G.add(plane(64, 3, mesh, s * 38, 1.5, 23, 0, Math.PI / 2)); for (let z = -5; z <= 55; z += 4) tube(0.04, 3.1, dark, s * 38, 1.55, z); }
  // hills and trees all round, in the colours of the haze
  const far = blend(def.fog.color, "#20301f", 0.45), near = blend(def.fog.color, "#142012", 0.78), ring = new T.Mesh(new T.CylinderGeometry(150, 150, 34, 64, 1, true), new T.MeshBasicMaterial({ transparent: true, side: T.BackSide, fog: false, depthWrite: false, map: picture(4096, 256, (g, w, h) => {
    const row = (c, base, tall, step, seed) => { g.fillStyle = c; for (let x = 0, i = 0; x < w; i++) { const r = step * (0.5 + pick(i, seed)), y = base - tall * (0.35 + 0.65 * pick(i, seed + 1)); g.beginPath(); g.ellipse(x, y + r, r, r * 1.35, 0, 0, 7); g.fill(); g.fillRect(x - r, y + r, r * 2, h); x += r * 1.15; } };
    row(far, h * 0.72, 34, 90, 2); row(blend(far, near, 0.55), h * 0.8, 40, 34, 5); row(near, h * 0.93, 52, 24, 8); }) })); ring.position.set(0, 15.5, 30); ring.renderOrder = -5; G.add(ring);
  const lit = new T.MeshBasicMaterial({ color: def.floodOn ? new T.Color(5, 5, 4.6) : new T.Color("#d9d9d0") }); for (const [x, z] of [[-40, -11], [40, -11], [-40, 48], [40, 48]]) { tube(0.16, 13, dark, x, 6.5, z); const h = new T.Group(); for (const q of [-1.1, 0, 1.1]) h.add(box(0.95, 0.7, 0.18, lit, q, 0, 0.12)); h.add(box(3.4, 0.95, 0.16, dark, 0, 0, 0)); h.position.set(x, 13.2, z); h.lookAt(0, 0, 18); G.add(h); if (def.floodOn) { const s = new T.Sprite(new T.SpriteMaterial({ map: soft, color: "#e8f0ff", blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false, opacity: 0.6 })); s.scale.setScalar(9); s.position.copy(h.position); G.add(s); } }
  const solid = []; G.userData.solid = solid;
  if (o.dummies !== false) for (const x of K.TRAINING.dummies.x) { const m = new T.Mesh(new T.CapsuleGeometry(0.2, 1.15, 6, 16), kit.mat("#f2b632")); m.scale.z = 0.42; m.position.set(x, 1.0, 13); m.castShadow = true; G.add(m, box(0.5, 0.05, 0.34, dark, x, 0.03, 13)); solid.push([x, 13, 0.22, "a dummy"]); }
  if (o.cones !== false) for (let z = 10; z <= 31; z += 3) { const c = new T.Mesh(new T.ConeGeometry(0.13, 0.3, 16), kit.mat("#ff7a2a")); c.position.set(12, 0.15, z); c.castShadow = true; G.add(c); solid.push([12, z, 0.13, "a cone"]); }
  if (o.balls !== false) for (let i = 0; i < 5; i++) { const b = L.makeRealBall(T, K.BALL_R); b.castShadow = true; b.position.set(-15 + 2.5 * pick(i, 1), K.BALL_R, 5 + 2.5 * pick(i, 2)); b.rotation.set(pick(i, 3) * 6, pick(i, 4) * 6, 0); G.add(b); solid.push([b.position.x, b.position.z, 0.11, "a spare ball"]); }
  return G;
}
/** One place in one light. Made once, then kept. */
function build(kit, place, boards) {
  const o = typeof place === "object" ? place : { name: place }, G = new T.Group(); let bowl = null, solid = [];
  if (o.name === "training") { const t = training(kit, o); G.add(t); solid = t.userData.solid; }
  else if (o.name === "tunnel" || o.name === "stadium") {
    bowl = L.buildStadium(T, kit, "high", o.name === "tunnel" ? { skip: ["W"] } : {}); G.add(bowl.group); hideOldNets(bowl.group); bowl.group.traverse((s) => { if (s.isSprite) { s.scale.set(15, 15, 1); s.material.opacity = 0.7; } });
    if (o.name === "tunnel") { G.add(tunnel(kit, boards)); for (const c of bowl.group.children) if (c.isMesh && Math.abs(c.position.x + 38) < 0.01 && c.geometry.type === "BoxGeometry") c.visible = false; }
  } else throw new Error(`no place called "${o.name}". Use "stadium", "tunnel" or "training"`);
  for (const z of o.name === "training" ? [0] : [0, 105]) for (const x of [-HW, HW]) solid.push([x, z, 0.06, "a goalpost"]);
  return { group: G, name: o.name, solid, stadium: bowl?.group ?? G, update: (dt, t) => bowl?.update(dt, t) };
}

// ── laces: tied over any boot, by laying a cord on its surface ──
const RAY = new T.Raycaster(), DOWN = new T.Vector3(0, -1, 0);
function cord(points, r, sides = 6) { return new T.TubeGeometry(new T.CatmullRomCurve3(points), Math.max(4, points.length * 2), r, sides, false); }
/** mesh: the boot's top. o = { origin, forward, from, to, rows, wide: [top, toe], r, colour, dark }. The cord lies on a smoothed copy of the boot's top. */
function lace(mesh, o) {
  const F = V(o.forward).normalize(), R = new T.Vector3(F.z, 0, -F.x), O = V(o.origin), r = o.r, W = o.wide[0] * 2.2, A = o.from - 0.004, B = o.to + 0.014, NF = 26, NS = 26;
  let h = []; for (let i = 0; i <= NF; i++) { h.push([]); for (let j = 0; j <= NS; j++) { RAY.set(O.clone().addScaledVector(F, mix(A, B, i / NF)).addScaledVector(R, mix(-W, W, j / NS)).setY(1), DOWN); h[i].push(RAY.intersectObject(mesh, false)[0]?.point.y ?? 0); } }
  for (let n = 0; n < 4; n++) h = h.map((row, i) => row.map((v, j) => { let a = 0, w = 0; for (const [x, y, k] of [[0, 0, 4], [1, 0, 2], [-1, 0, 2], [0, 1, 2], [0, -1, 2]]) { const q = h[i + x]?.[j + y]; if (q !== undefined) { a += q * k; w += k; } } return a / w; }));
  const H = (f, s) => { const x = clamp((f - A) / (B - A)) * NF, y = clamp((s + W) / (2 * W)) * NS, i = Math.min(NF - 1, Math.floor(x)), j = Math.min(NS - 1, Math.floor(y)); return mix(mix(h[i][j], h[i + 1][j], x - i), mix(h[i][j + 1], h[i + 1][j + 1], x - i), y - j); };
  const on = (f, s, up = 1) => { const e = 0.003, n = new T.Vector3(0, 1, 0).addScaledVector(F, -(H(f + e, s) - H(f - e, s)) / (2 * e)).addScaledVector(R, -(H(f, s + e) - H(f, s - e)) / (2 * e)).normalize(); return O.clone().addScaledVector(F, f).addScaledVector(R, s).setY(H(f, s)).addScaledVector(n, r * (up + 0.25)); };
  const parts = [], add = (g, c) => { const n = g.attributes.position.count, q = new T.Color(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) q.toArray(a, i * 3); g.setAttribute("color", new T.BufferAttribute(a, 3)); g.deleteAttribute("uv"); parts.push(g.index ? g.toNonIndexed() : g); };
  const at = (i) => { const k = i / (o.rows - 1); return [mix(o.to, o.from, k), mix(o.wide[1], o.wide[0], k)]; }, run = (a, b, up) => { const p = []; for (let i = 0; i <= 8; i++) { const k = i / 8; p.push(on(mix(a[0], b[0], k), mix(a[1], b[1], k), 0.9 + up * Math.sin(k * Math.PI))); } add(cord(p, r), o.colour); };
  // the tongue between the eyelets
  const grid = []; for (let i = 0; i <= 14; i++) { const k = i / 14, f = mix(o.to + 0.007, o.from - 0.004, k), w = mix(o.wide[1], o.wide[0], k) * 0.8; for (let j = 0; j <= 8; j++) grid.push(on(f, mix(-w, w, j / 8), 0.1)); }
  {
    const g = new T.BufferGeometry(), one = [], two = []; for (let i = 0; i < 14; i++) for (let j = 0; j < 8; j++) { const a = i * 9 + j, b = a + 9; one.push(a, a + 1, b, b, a + 1, b + 1); two.push(a, b, a + 1, b, b + 1, a + 1); }
    g.setAttribute("position", new T.Float32BufferAttribute(grid.flatMap((q) => q.toArray()), 3)); g.setIndex(one); g.computeVertexNormals(); if (g.attributes.normal.getY(4) < 0) { g.setIndex(two); g.computeVertexNormals(); } add(g, o.dark);
  }
  for (let i = 0; i < o.rows; i++) {
    const [f, w] = at(i); for (const s of [-1, 1]) { const p = on(f, s * w, 0.3), e = new T.TorusGeometry(r * 1.5, r * 0.55, 6, 12); e.rotateX(Math.PI / 2); e.translate(p.x, p.y, p.z); add(e, o.dark); }
    if (i === 0) run([f, -w], [f, w], 0.3); else { const [f0, w0] = at(i - 1); run([f0, -w0], [f, w], i % 2 ? 1.6 : 0.4); run([f0, w0], [f, -w], i % 2 ? 0.4 : 1.6); }
  }
  // a small bow, its loops out to the sides
  const [ft, wt] = at(o.rows - 1), k = o.wide[0] / 0.017, c = on(ft + 0.002, 0, 2.4);
  for (const s of [-1, 1]) {
    add(cord([c.clone(), ...[[0.004, 0.45, 2.8], [0.008, 0.95, 2.6], [0.007, 1.4, 1.9], [0.001, 1.5, 1.6], [0, 1.0, 1.9], [0.001, 0.45, 2.2]].map(([f, q, u]) => on(ft + f * k, s * wt * q, u)), c.clone()], r * 0.9), o.colour);
    add(cord([c.clone(), ...[[0.008, 0.3, 2.6], [0.016, 0.7, 2.2], [0.022, 1.1, 1.6]].map(([f, q, u]) => on(ft + f * k, s * wt * q, u))], r * 0.85), o.colour);
  }
  const knot = new T.SphereGeometry(r * 1.8, 10, 8); knot.scale(1.3, 0.8, 1); knot.translate(c.x, c.y, c.z); add(knot, o.colour);
  const g = new T.BufferGeometry(); for (const key of ["position", "normal", "color"]) { const a = new Float32Array(parts.reduce((s, q) => s + q.attributes[key].array.length, 0)); let i = 0; for (const q of parts) { a.set(q.attributes[key].array, i); i += q.attributes[key].array.length; } g.setAttribute(key, new T.BufferAttribute(a, 3)); }
  return g;
}
/** Laces on both of a player's own boots. They bend with his feet. */
function laceMan(p, colour, dark) {
  const body = p.body, g = body.geometry, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, bootY = p.meta.kit.bootY, ids = [], v = new T.Vector3();
  for (let i = 0; i < P.count; i++) if (P.getY(i) < bootY + 0.03) ids.push(i);
  const keep = new Set(ids), idx = [], src = g.index.array; for (let i = 0; i < src.length; i += 3) if (keep.has(src[i]) && keep.has(src[i + 1]) && keep.has(src[i + 2])) idx.push(src[i], src[i + 1], src[i + 2]);
  const low = new T.BufferGeometry(); low.setAttribute("position", P); low.setIndex(idx); const boot = new T.Mesh(low, new T.MeshBasicMaterial({ side: T.DoubleSide })), geos = [];
  for (const s of ["Left", "Right"]) {
    const a = p.meta.joints[s + "Foot"], b = p.meta.joints[s + "ToeBase"], f = V([b[0] - a[0], 0, b[2] - a[2]]).normalize(), top = (d) => { RAY.set(new T.Vector3(a[0] + f.x * d, 1, a[2] + f.z * d), DOWN); return RAY.intersectObject(boot, false)[0]?.point.y ?? 9; };
    let from = 0.02; while (from < 0.12 && top(from) > bootY - 0.004) from += 0.004;
    geos.push(lace(boot, { origin: a, forward: f.toArray(), from, to: from + 0.078, rows: 5, wide: [0.026, 0.02], r: 0.0029, colour, dark }));
  }
  const G = new T.BufferGeometry(); for (const k of ["position", "normal", "color"]) { const a = new Float32Array(geos.reduce((s, q) => s + q.attributes[k].array.length, 0)); let o = 0; for (const q of geos) { a.set(q.attributes[k].array, o); o += q.attributes[k].array.length; } G.setAttribute(k, new T.BufferAttribute(a, 3)); }
  const A = G.attributes.position, n = A.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(A, i); let best = 1e9, q = 0; for (const j of ids) { const d = (P.getX(j) - v.x) ** 2 + (P.getY(j) - v.y) ** 2 + (P.getZ(j) - v.z) ** 2; if (d < best) { best = d; q = j; } } for (let c = 0; c < 4; c++) { si[i * 4 + c] = SI.getComponent(q, c); sw[i * 4 + c] = SW.getComponent(q, c); } }
  G.setAttribute("skinIndex", new T.BufferAttribute(si, 4)); G.setAttribute("skinWeight", new T.BufferAttribute(sw, 4));
  const m = new T.SkinnedMesh(G, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })); m.name = "Laces"; m.frustumCulled = false; m.castShadow = true; m.position.copy(body.position); m.quaternion.copy(body.quaternion); m.scale.copy(body.scale); body.parent.add(m); m.bind(body.skeleton, body.bindMatrix); return m;
}

// ── the boot on its own (30 cm long, studs down, toe towards +z) ──
let bootFile = null; const loadBoot = async () => { bootFile ??= (await L.makeLoader().loadAsync("boot.glb")).scene; };
/** c: { upper, sole, studs, laces, tongue, collar, inside, foot, mark(g, w, h, toe) }. `mark` paints each side of the boot; toe is 1 when the toe is on the right of the picture, -1 when it is on the left. */
K.makeBoot = (kit, c = {}) => {
  const G = new T.Group(), inner = new T.Group(), by = {}; bootFile.traverse((o) => { if (o.isMesh) by[o.name] = o.geometry; });
  const left = c.foot === "left", upper = c.upper ?? "#f4f4f4", g = by.upper.toNonIndexed(), P = g.attributes.position, N = g.attributes.normal, uv = new Float32Array(P.count * 2);
  for (let i = 0; i < P.count; i += 3) { const s = N.getZ(i) + N.getZ(i + 1) + N.getZ(i + 2) > 0; for (let j = i; j < i + 3; j++) { const x = clamp((P.getX(j) + 0.145) / 0.29); uv[j * 2] = s ? x : 1 - x; uv[j * 2 + 1] = (s ? 0.5 : 0) + 0.5 * clamp((P.getY(j) - 0.018) / 0.07, 0.01, 0.99); } } g.setAttribute("uv", new T.BufferAttribute(uv, 2));
  const skin = picture(2048, 1024, (q, w, h) => { q.fillStyle = upper; q.fillRect(0, 0, w, h); if (c.mark) for (const s of [0, 1]) { q.save(); q.translate(0, s * h / 2); q.beginPath(); q.rect(0, 0, w, h / 2); q.clip(); if (left) { q.translate(w, 0); q.scale(-1, 1); } c.mark(q, w, h / 2, (s ? -1 : 1) * (left ? -1 : 1)); q.restore(); } });
  const put = (geo, m) => { const o = new T.Mesh(geo, m); o.castShadow = o.receiveShadow = true; inner.add(o); return o; }, top = put(g, kit.mat("#ffffff", { map: skin }));
  put(by.inside, kit.mat(c.inside ?? "#1a1b20")); put(by.sole, kit.mat(c.sole ?? "#14161c")); put(by.collar, kit.mat(c.collar ?? c.sole ?? "#14161c")); put(by.studs, kit.mat(c.studs ?? "#d8dade"));
  const ray = new T.Mesh(by.upper, new T.MeshBasicMaterial({ side: T.DoubleSide })); put(lace(ray, { origin: [0, 0, -0.002], forward: [1, 0, 0], from: -0.022, to: 0.055, rows: 6, wide: [0.0155, 0.0125], r: 0.0017, colour: c.laces ?? "#f4f4f4", dark: c.tongue ?? blend(upper, "#101014", 0.45) }), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
  inner.rotation.y = -Math.PI / 2; G.add(inner); if (left) G.scale.x = -1; return G;
};

/** Everything a shot's weather, breath, spray, nets and close-up grass need, for one moment. */
function pose({ def, shot, camera, ball, hit, look, t, rate, place, rainAmt, mistAmt, breath, spray, height }) {
  const f = camera.getWorldDirection(new T.Vector3()), inside = place === "tunnel" && camera.position.x < TUNNEL.mouth, px = 2 * Math.tan(camera.fov * rad / 2) / height;
  poseNets(place !== "training", ball, hit);
  rain.visible = splash.visible = rainAmt > 0 && !inside; mist.visible = mistAmt > 0 && !inside;
  for (const [m, d, amt, col] of [[rain, 6, rainAmt, def.rainColour ?? "#b9c8dc"], [splash, 3.4, rainAmt, def.rainColour ?? "#b9c8dc"], [mist, 14, mistAmt, def.mistColour ?? def.fog.color]]) { const u = m.material.uniforms; u.uT.value = t + 100; u.uPx.value = px; u.uC.value.copy(camera.position).addScaledVector(f, d); u.uAmt.value = amt; u.uCol.value.set(col); u.uLen.value = 0.034 * clamp(rate, 0.05, 1); }
  poseGrass(!inside && place !== "tunnel" && !!(shot.grass ?? (camera.position.y < 1.5 && camera.position.distanceTo(look) < 3.2)), look.x, look.z, def, Math.max(rainAmt, def.dew ?? 0));
  poseBreath(breath, t); poseSpray(spray, t);
}
return { build, laceMan, loadBoot, pose, netTouch, all: [...nets, rain, splash, mist, ...puffs, drops, bits, blades, dew] };
};

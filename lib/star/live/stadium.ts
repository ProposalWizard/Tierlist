/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * LIVE MATCH: ITS OWN LIGHT STADIUM (v2). The main game's stadium is drawn
 * into a big high-precision picture first, which took 60 ms a frame on a plain
 * laptop. This one goes straight to the screen: grass, lines, stands and sky
 * are worked out with sums, not large pictures, so it stays smooth on weak
 * graphics chips and phones. Colours here are the final screen colours.
 */
import { hTexture, type TimeOfDay } from "../style3d/real/assets";
import { CX, GOAL_H, GOAL_W, L, W } from "./base";

export interface StadiumLook { tod: TimeOfDay; rain: number; home: string; home2: string; away: string }
export interface Stadium {
  /** Roof corner the sun is at, for the shadows: where a shadow falls (x, z), and how long (1 = his height). */
  shade: { x: number; z: number; long: number; dark: number };
  update(dt: number, cam: any, excite: number): void;
  cheer(v: number): void;
  /** The ball hit a net: which end (z of the goal), and where across. */
  net(z: number, x: number, y: number, hard: number): void;
  dispose(): void;
}

const TOD = {
  day: { top: "#3f86d6", low: "#cfe6f7", sun: "#fff6df", grassA: "#3f9138", grassB: "#4ba242", shade: 0.62, light: 1.0, hemi: 1.75, sunI: 2.5, sky2: "#eaf4fb", dir: [0.55, 1, 0.35], long: 0.7, dark: 0.42 },
  golden: { top: "#4f74b4", low: "#f6c78f", sun: "#ffdca6", grassA: "#4a8f34", grassB: "#5ba33c", shade: 0.55, light: 0.96, hemi: 1.45, sunI: 2.9, sky2: "#ffe3bb", dir: [0.95, 0.75, 0.5], long: 1.5, dark: 0.4 },
  night: { top: "#070d1f", low: "#1c2b4d", sun: "#eef4ff", grassA: "#2f8038", grassB: "#3a9443", shade: 0.86, light: 0.8, hemi: 1.5, sunI: 2.4, sky2: "#26365c", dir: [0.35, 1, 0.45], long: 0.5, dark: 0.34 },
} as const;

const hex = (h: string) => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255] as [number, number, number]; };

const NOISE = /* glsl */ `
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }`;

const PITCH_F = /* glsl */ `
precision highp float;
varying vec3 vP; uniform vec3 gA, gB, sunC; uniform float shade, light, wet, slant; uniform vec3 eye;
${NOISE}
// distance to a line, sharpened to the pixel so far lines never sparkle
float ln(float d, float w, float px){ return clamp((w - abs(d)) / px + .5, 0., 1.) * min(1., 2. * w / px); }
void main(){
  vec2 p = vP.xz; float dist = length(vP - eye); vec2 fw = fwidth(p); float px = max(.004, max(fw.x, fw.y));
  // mown stripes along the pitch, and a faint cross-cut
  float s = p.y / 5.25, e = fwidth(s) + .02, st = fract(s * .5); float stripe = smoothstep(0., e, st) - smoothstep(.5, .5 + e, st);
  float chk = step(.5, fract(p.x / 17.)); stripe = mix(stripe, 1. - stripe, chk * .22);
  vec3 c = mix(gA, gB, stripe);
  float fine = exp(-dist * .045);
  c *= 1. + (vn(p * 22.) - .5) * .20 * fine + (vn(p * vec2(60., 26.)) - .5) * .20 * fine * fine + (vn(p * .35) - .5) * .09;
  // outside the lines
  float ax = abs(p.x), my = min(p.y, ${L.toFixed(1)} - p.y); float outx = max(ax - ${(W / 2).toFixed(1)}, -my);
  c = mix(c, gA * .84, smoothstep(.0, .3, outx - .2)); c = mix(c, vec3(.20, .23, .27) * light, smoothstep(4.6, 4.7, outx));
  // the lines (one half, mirrored)
  float w = .06, a = 0.; float inP = step(ax, ${(W / 2).toFixed(1)} + w) * step(-w, my);
  a = max(a, ln(ax - ${(W / 2).toFixed(1)}, w, px) * step(-w, my)); a = max(a, ln(my, w, px) * inP); a = max(a, ln(p.y - ${(L / 2).toFixed(1)}, w, px) * inP);
  vec2 q = vec2(ax, my); float dc = length(p - vec2(0., ${(L / 2).toFixed(1)})); a = max(a, ln(dc - 9.15, w, px)); a = max(a, clamp((.16 - dc) / px + .5, 0., 1.));
  a = max(a, ln(q.x - 20.16, w, px) * step(q.y, 16.5 + w) * inP); a = max(a, ln(q.y - 16.5, w, px) * step(q.x, 20.16 + w));
  a = max(a, ln(q.x - 9.16, w, px) * step(q.y, 5.5 + w) * inP); a = max(a, ln(q.y - 5.5, w, px) * step(q.x, 9.16 + w));
  float dp = length(q - vec2(0., 11.)); a = max(a, clamp((.14 - dp) / px + .5, 0., 1.)); a = max(a, ln(dp - 9.15, w, px) * step(16.5, q.y));
  a = max(a, ln(length(q - vec2(${(W / 2).toFixed(1)}, 0.)) - 1., w, px) * inP);
  c = mix(c, vec3(.95, .97, .95) * mix(.86, 1., light), a * .88);
  // the stand's shadow lies across one side
  float edge = p.x * .9 + (p.y - 52.) * .12 + slant; float sh = smoothstep(-.7, .7, edge); c *= mix(shade, 1., sh) ; c += sunC * .035 * sh;
  // wet grass catches the light
  if (wet > .01) { vec3 v = normalize(vP - eye); float gl = pow(1. - abs(v.y), 5.); c = mix(c, sunC * .75, gl * wet * .32); c *= 1. - .1 * wet; }
  gl_FragColor = vec4(c, 1.);
}`;
const POS_V = /* glsl */ `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;

const BOWL_V = /* glsl */ `attribute float kind; varying vec2 vU; varying float vK; varying vec3 vP; void main(){ vU = uv; vK = kind; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const BOWL_F = /* glsl */ `
precision highp float;
varying vec2 vU; varying float vK; varying vec3 vP; uniform sampler2D tC; uniform vec3 home, home2, away, haze, sunC; uniform float t, up, light, night; 
${NOISE}
void main(){
  vec3 c; 
  if (vK < .5) { // people
    vec2 cell = floor(vec2(vU.x / .62, vU.y / .8)); float r = h21(cell), r2 = h21(cell + 7.3);
    float hop = up * max(0., sin(t * (7. + r2 * 4.) + r * 6.28)) * .26;
    vec3 tx = texture2D(tC, vec2(vU.x / 14.9, (vU.y - hop) / 8.35)).rgb; float l = dot(tx, vec3(.3, .5, .2));
    // the away fans have one corner
    float aw = step(18., vP.x) * step(vP.z, 6.); vec3 club = mix(home, away, aw), club2 = mix(home2, vec3(.12), aw);
    vec3 shirt = r < .55 ? club : r < .72 ? club2 : tx * 1.3; float white = smoothstep(.42, .78, l);
    c = mix(tx * .82, shirt * (l * 1.18 + .06), white * (r < .72 ? .86 : .3));
    // steps between the blocks, and a few empty seats
    float g = abs(fract(vU.x / 15.) - .5) * 15.; c = mix(vec3(.45, .47, .5) * (.8 + .2 * step(.5, fract(vU.y / .4))), c, smoothstep(.5, .62, g)); 
    c = mix(c, club * .5, step(.965, r2)); c *= mix(.62, 1., smoothstep(34., 4., vP.y)) * light;
    // camera flashes when it matters
    c += step(.9985, h21(cell + floor(t * 9.))) * up * 1.4;
  } else if (vK < 1.5) c = mix(home * .75, vec3(.9), step(.86, fract(vU.y * .5)) * .5) * light * .8; // front walls in club colour
  else if (vK < 2.5) { c = vec3(.17, .19, .23) * light; c *= .82 + .18 * step(.12, abs(fract(vU.x / 7.) - .5)); } // roof, underneath
  else if (vK < 3.5) { float d = length(vec2(fract(vU.x / 2.4) - .5, (vU.y - .5) * .9)); vec3 on = mix(vec3(.72), vec3(1.), night); c = mix(vec3(.3, .33, .38) * light, on, smoothstep(.36, .3, d) * mix(.25, 1., night)); } // lamps along the edge
  else c = vec3(.13, .15, .19) * light;
  c = mix(c, haze, clamp((length(vP - cameraPosition) - 45.) / 330., 0., .42));
  gl_FragColor = vec4(c, 1.);
}`;

const SKY_V = /* glsl */ `varying vec3 vD; void main(){ vD = position; vec4 q = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = q.xyww; }`;
const SKY_F = /* glsl */ `precision highp float; varying vec3 vD; uniform vec3 top, low, sky2, sunC, sunD; uniform float night;
${NOISE}
void main(){ vec3 d = normalize(vD); float h = clamp(d.y, 0., 1.); vec3 c = mix(low, top, pow(h, .6)); vec2 q = d.xz / (d.y + .16) * 1.6; float n = vn(q) * .6 + vn(q * 2.3 + 4.) * .3 + vn(q * 5.1) * .1;
 c = mix(c, sky2, smoothstep(.52, .8, n) * .55 * (1. - night * .75)); c += sunC * pow(max(0., dot(d, sunD)), 60.) * .5 * (1. - night); gl_FragColor = vec4(c, 1.); }`;

const NET_V = /* glsl */ `varying vec2 vU; uniform vec4 hit; uniform float hz; void main(){ vU = uv; vec3 p = position; float d = length(p.xy - hit.xy); float w = exp(-d * d * .55) * hit.z * step(abs(hz - hit.w), 1.); p.z += sign(hz - 50.) * w; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`;
const NET_F = /* glsl */ `precision highp float; varying vec2 vU; void main(){ vec2 g = abs(fract(vU * 7.) - .5), f = fwidth(vU * 7.); float m = max(smoothstep(f.x * 1.5, 0., .5 - g.x), smoothstep(f.y * 1.5, 0., .5 - g.y)); float far = clamp(max(f.x, f.y) * 1.6, 0., 1.); gl_FragColor = vec4(vec3(.95), mix(m * .72, .3, far)); }`;

export async function createStadium(T: any, scene: any, look: StadiumLook): Promise<Stadium> {
  const D = TOD[look.tod], own: any[] = [], keep = <A,>(o: A): A => { own.push(o); return o; }, root = new T.Group(), v3 = (h: string) => new T.Vector3(...hex(h)); root.name = "live-stadium"; scene.add(root);
  const night = look.tod === "night" ? 1 : 0, dull = look.rain > 0.2 ? 0.86 : 1, sunD = new T.Vector3(...D.dir).normalize();
  const mat = (o: any) => keep(new T.ShaderMaterial(o)), add = (g: any, m: any, order = 0) => { const q = new T.Mesh(keep(g), m); q.frustumCulled = false; q.matrixAutoUpdate = false; q.renderOrder = order; root.add(q); return q; };

  // light on the players only; the ground and stands carry their own
  const sun = new T.DirectionalLight(D.sun, D.sunI * dull); sun.position.copy(sunD).multiplyScalar(100); const hemi = new T.HemisphereLight(night ? "#cfdcff" : "#e8f1ff", "#6f8f5c", D.hemi); const rim = new T.DirectionalLight("#ffffff", 0.7); rim.position.set(-50, 40, -60); root.add(sun, hemi, rim); sun.updateMatrixWorld(); sun.target.updateMatrixWorld();

  // grass
  const M = 9.6, gp = new T.PlaneGeometry(W + M * 2, L + M * 2); gp.rotateX(-Math.PI / 2); gp.translate(0, 0, L / 2);
  const pu = { gA: { value: v3(D.grassA).multiplyScalar(dull) }, gB: { value: v3(D.grassB).multiplyScalar(dull) }, sunC: { value: v3(D.sun) }, shade: { value: look.rain > 0.2 ? 1 : D.shade }, light: { value: D.light }, wet: { value: look.rain }, slant: { value: look.tod === "golden" ? 15 : 27 }, eye: { value: new T.Vector3() } };
  add(gp, mat({ uniforms: pu, vertexShader: POS_V, fragmentShader: PITCH_F }), 2);

  // the bowl: one outline round the pitch, swept through a list of steps up and back
  const N = 88, hw = W / 2, hl = L / 2, r0 = 6;
  const ring = (d: number, k: number): [number, number, number] => { // a point on a rounded box `d` metres outside the lines, and how far round
    const r = r0 + d, sx = hw - r0, sz = hl - r0, arc = Math.PI / 2 * r, per = 4 * sx + 4 * sz + 4 * arc; let s = (k / N) * per; const seg: [number, (q: number) => [number, number]][] = [
      [2 * sx, (q) => [-sx + q, -sz - r]], [arc, (q) => [sx + Math.sin(q / r) * r, -sz - Math.cos(q / r) * r]], [2 * sz, (q) => [sx + r, -sz + q]], [arc, (q) => [sx + Math.cos(q / r) * r, sz + Math.sin(q / r) * r]],
      [2 * sx, (q) => [sx - q, sz + r]], [arc, (q) => [-sx - Math.sin(q / r) * r, sz + Math.cos(q / r) * r]], [2 * sz, (q) => [-sx - r, sz - q]], [arc, (q) => [-sx - Math.cos(q / r) * r, -sz - Math.sin(q / r) * r]]];
    for (const [len, f] of seg) { if (s <= len + 1e-6) { const p = f(s); return [p[0], p[1] + hl, k / N * per]; } s -= len; } const p = seg[0][1](0); return [p[0], p[1] + hl, per];
  };
  const pos: number[] = [], uv: number[] = [], kind: number[] = [], idx: number[] = [];
  const strip = (d0: number, h0: number, d1: number, h1: number, k: number) => { const base = pos.length / 3, w = Math.hypot(d1 - d0, h1 - h0); for (let i = 0; i <= N; i++) { const a = ring(d0, i % N), b = ring(d1, i % N), U = ring((d0 + d1) / 2, i)[2]; const um = i === N ? ring((d0 + d1) / 2, 0)[2] + U : U; pos.push(a[0], h0, a[1], b[0], h1, b[1]); uv.push(um, 0, um, k === 3 ? 1 : w); kind.push(k, k); if (i < N) { const q = base + i * 2; idx.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } } };
  strip(8.6, 0, 8.6, 1.5, 1); strip(8.6, 1.5, 24, 10.5, 0); strip(24, 10.5, 24, 14.2, 1); strip(24, 14.2, 41, 27, 0); strip(41, 27, 41, 33, 4); strip(25, 35.5, 42, 32.5, 2); strip(25, 35.5, 25, 37.4, 3); strip(25, 37.4, 42, 34.5, 4);
  const gb = new T.BufferGeometry(); gb.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); gb.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); gb.setAttribute("kind", new T.Float32BufferAttribute(kind, 1)); gb.setIndex(idx);
  const [crowd0, led] = await Promise.all([hTexture(T, "crowd.webp"), hTexture(T, "led.webp")]);
  // the crowd picture at half size: these fans are far away, and small pictures are quick to read
  let crowd = crowd0; const im = crowd0.image; if (im && typeof document !== "undefined" && im.width) { try { const c = document.createElement("canvas"); c.width = 768; c.height = 432; c.getContext("2d")!.drawImage(im, 0, 0, 768, 432); crowd = keep(new T.CanvasTexture(c)); crowd.wrapS = crowd.wrapT = T.RepeatWrapping; crowd.anisotropy = 2; } catch { crowd = crowd0; } }
  if (crowd === crowd0) { crowd = keep(crowd0.clone()); crowd.needsUpdate = true; } crowd.colorSpace = T.NoColorSpace;
  const bu = { tC: { value: crowd }, home: { value: v3(look.home) }, home2: { value: v3(look.home2) }, away: { value: v3(look.away) }, haze: { value: v3(D.low) }, sunC: { value: v3(D.sun) }, t: { value: 0 }, up: { value: 0 }, light: { value: D.light * dull }, night: { value: night } };
  add(gb, mat({ uniforms: bu, vertexShader: BOWL_V, fragmentShader: BOWL_F, side: T.DoubleSide }), 3);

  // advertising boards all the way round
  const ledT = keep(led.clone()); ledT.colorSpace = T.NoColorSpace; ledT.wrapS = T.RepeatWrapping; ledT.anisotropy = 4; ledT.needsUpdate = true;
  { const g = new T.BufferGeometry(), P: number[] = [], Q: number[] = [], I: number[] = [], x = hw + 4.4, z0 = -4.6, z1 = L + 4.6, h = 0.92, side = (ax: number, az: number, bx: number, bz: number) => { const len = Math.hypot(bx - ax, bz - az), b = P.length / 3; P.push(ax, 0, az, bx, 0, bz, ax, h, az, bx, h, bz); const u = len / 8.5; Q.push(0, 0, u, 0, 0, 1, u, 1); I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); };
    side(-x, z0, x, z0); side(x, z0, x, z1); side(x, z1, -x, z1); side(-x, z1, -x, z0); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(Q, 2)); g.setIndex(I);
    add(g, mat({ uniforms: { m: { value: ledT }, o: { value: 0 }, k: { value: 0.72 + night * 0.2 } }, side: T.DoubleSide, vertexShader: "varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "precision highp float; varying vec2 vU; uniform sampler2D m; uniform float o, k; void main(){ vec3 c = gl_FrontFacing ? texture2D(m, vec2((vU.x + o) / 5. , vU.y)).rgb * k : vec3(.12); gl_FragColor = vec4(c, 1.); }" }), 1).name = "boards"; }
  const boards = root.children.find((c: any) => c.name === "boards");

  // goals
  const post = keep(new T.MeshBasicMaterial({ color: "#f4f7fb", toneMapped: false })), hit = { value: new T.Vector4(0, 1, 0, 0) }, nets: any[] = [];
  for (const [z, back] of [[0, -1], [L, 1]] as const) {
    const bar = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r: number) => { const a = new T.Vector3(x0, y0, z0), b = new T.Vector3(x1, y1, z1), len = a.distanceTo(b), g = new T.CylinderGeometry(r, r, len, 8); g.translate(0, len / 2, 0); const m = add(g, post); m.position.copy(a); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize()); m.updateMatrix(); };
    const gx = GOAL_W / 2 + 0.06, hh = GOAL_H + 0.06, d = 1.9 * back; bar(-gx, 0, z, -gx, hh, z, 0.06); bar(gx, 0, z, gx, hh, z, 0.06); bar(-gx, hh, z, gx, hh, z, 0.06); bar(-gx, 0, z + d, -gx, hh * 0.92, z + d, 0.03); bar(gx, 0, z + d, gx, hh * 0.92, z + d, 0.03);
    const nm = mat({ uniforms: { hit, hz: { value: z } }, vertexShader: NET_V, fragmentShader: NET_F, transparent: true, depthWrite: false, side: T.DoubleSide }); nets.push(nm);
    const quad = (a: number[], b: number[], c: number[], e: number[], sw: number, sh: number, n: number) => { const g = new T.BufferGeometry(), P: number[] = [], Q: number[] = [], I: number[] = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = i / n, v = j / n; for (let k = 0; k < 3; k++) P.push((a[k] * (1 - u) + b[k] * u) * (1 - v) + (c[k] * (1 - u) + e[k] * u) * v); Q.push(u * sw, v * sh); if (i < n && j < n) { const q = j * (n + 1) + i; I.push(q, q + 1, q + n + 1, q + n + 1, q + 1, q + n + 2); } } g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(Q, 2)); g.setIndex(I); add(g, nm, 60); };
    quad([-gx, 0, z + d], [gx, 0, z + d], [-gx, hh * 0.92, z + d], [gx, hh * 0.92, z + d], 7.4, 2.4, 14); quad([-gx, hh * 0.92, z + d], [gx, hh * 0.92, z + d], [-gx, hh, z], [gx, hh, z], 7.4, 1.9, 1);
    quad([-gx, 0, z], [-gx, 0, z + d], [-gx, hh, z], [-gx, hh * 0.92, z + d], 1.9, 2.4, 1); quad([gx, 0, z], [gx, 0, z + d], [gx, hh, z], [gx, hh * 0.92, z + d], 1.9, 2.4, 1);
  }
  // corner flags
  const flag = keep(new T.MeshBasicMaterial({ color: look.home, side: T.DoubleSide, toneMapped: false })); for (const x of [-hw, hw]) for (const z of [0, L]) { const p = add(new T.CylinderGeometry(0.025, 0.025, 1.5, 5), post); p.position.set(x, 0.75, z); p.updateMatrix(); const f = add(new T.PlaneGeometry(0.42, 0.3), flag); f.position.set(x + (x < 0 ? 0.21 : -0.21), 1.34, z); f.updateMatrix(); }

  // sky, painted last and only where nothing covers it
  const sky = add(new T.SphereGeometry(200, 20, 12), mat({ uniforms: { top: { value: v3(look.rain > 0.2 ? "#66788c" : D.top) }, low: { value: v3(look.rain > 0.2 && !night ? "#b4bfca" : D.low) }, sky2: { value: v3(look.rain > 0.2 && !night ? "#8f9dab" : D.sky2) }, sunC: { value: v3(D.sun) }, sunD: { value: sunD }, night: { value: night } }, vertexShader: SKY_V, fragmentShader: SKY_F, side: T.BackSide, depthWrite: false }), 50);
  sky.renderOrder = 50;

  let clock = 0, up = 0, burst = 0, bounce = 0, hard = 0;
  return {
    shade: { x: -sunD.x / Math.hypot(sunD.x, sunD.z), z: -sunD.z / Math.hypot(sunD.x, sunD.z), long: D.long, dark: look.rain > 0.2 ? 0.26 : D.dark },
    update(dt, cam, excite) {
      clock += dt; burst = Math.max(0, burst - dt / 5); up += (Math.max(excite * 0.55, burst) - up) * Math.min(1, dt * 3); bu.t.value = clock % 600; bu.up.value = up; pu.eye.value.copy(cam.position);
      if (boards) boards.material.uniforms.o.value = Math.floor(clock / 6) + Math.min(1, (clock % 6) / 0.7);
      bounce += dt; hit.value.z = hard > 0 ? hard * Math.exp(-bounce * 3.2) * Math.cos(Math.min(bounce * 11, 40)) : 0;
    },
    cheer(v) { burst = Math.max(burst, v); },
    net(z, x, y, h) { hit.value.set(x - CX, Math.min(2, Math.max(0.2, y)), 0, z); bounce = 0; hard = Math.min(1.1, h); },
    dispose() { scene.remove(root); own.forEach((o) => o?.dispose?.()); void nets; },
  };
}

/** Black, stars, the Milky Way, the Earth with its weather, and the sun as a hard white hole. The Earth is worked out once into a picture. */
import * as T from "three";
import { FILM, LIGHT, OUT, f } from "../../scene/glsl";
import type { Uniforms } from "../../scene/materials";
import { EARTH, EARTH_R, SUN } from "./light";

const VS = "varying vec2 q; void main() { q = position.xy; gl_Position = vec4(position.xy, 0., 1.); }", tri = () => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); return g; };
function once(gl: T.WebGLRenderer, to: T.WebGLRenderTarget, fragmentShader: string, uniforms: Record<string, T.IUniform> = {}) { const m = new T.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, depthTest: false, depthWrite: false }), o = new T.Mesh(tri(), m), s = new T.Scene(); o.frustumCulled = false; s.add(o); m.toneMapped = false; const was = gl.getRenderTarget(); gl.setRenderTarget(to); gl.render(s, new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)); gl.setRenderTarget(was); o.geometry.dispose(); m.dispose(); }
const basis = () => { const d = new T.Vector3(...EARTH), r = new T.Vector3(0, 1, 0).cross(d).normalize().negate(), u = r.clone().cross(d).normalize(); if (u.y < 0) u.negate(); return { d, r, u }; };

/** The Earth as you would see it from here: seas, land, cloud, a thin blue edge. Colour squeezed to half so it can be brighter than white. */
export function earth(gl: T.WebGLRenderer): T.WebGLRenderTarget {
  const t = new T.WebGLRenderTarget(1024, 1024, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter }), { d, r, u } = basis(), S = new T.Vector3(...SUN), s = new T.Vector3(S.dot(r), S.dot(u), -S.dot(d)).normalize();
  once(gl, t, `precision highp float; varying vec2 q;
float hash(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) { vec3 i = floor(x), k = fract(x); k = k * k * (3. - 2. * k); return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), k.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), k.x), k.y), mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), k.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), k.x), k.y), k.z); }
float fbm(vec3 p) { float a = .5, s = 0.; for (int i = 0; i < 7; i++) { s += a * noise(p); p = p * 2.03 + 1.7; a *= .5; } return s; }
void main() { vec2 e = q * 1.08; float r = length(e); vec3 s = vec3(${f(s.x)}, ${f(s.y)}, ${f(s.z)});
  if (r > 1.) { float a = exp(-(r - 1.) * 70.); vec2 w = e / r; float l = smoothstep(-.35, .5, dot(vec3(w, 0.), s)); gl_FragColor = vec4(vec3(.16, .42, 1.) * a * l * .45, a * l * .4); return; }
  vec3 n = vec3(e, sqrt(1. - r * r)); float t = .42, c = cos(t), k = sin(t); vec3 p = vec3(n.x * c - n.y * k, n.x * k + n.y * c, n.z); float y = 2.55; p = vec3(p.x * cos(y) + p.z * sin(y), p.y, -p.x * sin(y) + p.z * cos(y));
  float land = fbm(p * 1.75 + 3.1) + .16 * fbm(p * 7.) , L = smoothstep(.555, .575, land), lat = abs(p.y); vec3 sea = mix(vec3(.006, .032, .115), vec3(.012, .085, .17), smoothstep(.47, .56, land));
  float dry = smoothstep(.42, .62, fbm(p * 3.3 + 8.)) * smoothstep(.62, .25, abs(lat - .3)); vec3 ground = mix(vec3(.035, .072, .026), vec3(.30, .20, .10), dry); ground *= .7 + .6 * fbm(p * 14.); vec3 col = mix(sea, ground, L); col = mix(col, vec3(.75, .8, .85), smoothstep(.83, .9, lat + .1 * (land - .5)));
  vec3 w = p * vec3(2.1, 3.6, 2.1); vec3 o = vec3(fbm(w + 1.2), fbm(w + 5.7), fbm(w + 9.1)); float cl = fbm(w * 1.3 + o * 2.4), band = .5 + .5 * cos(p.y * 9. + o.x * 3.); cl = smoothstep(.50, .74, cl + .07 * band); float thin = smoothstep(.45, .75, fbm(w * 4. + o * 3.)) * .35; cl = clamp(cl + thin * smoothstep(.38, .6, o.y), 0., 1.);
  float day = dot(n, s), lit = smoothstep(-.09, .22, day) * max(day * .85 + .15, 0.); vec3 h = normalize(s + vec3(0., 0., 1.)); float spec = pow(max(dot(n, h), 0.), 60.) * (1. - L) * (1. - cl) * .8;
  col = mix(col, vec3(.80, .83, .88), cl * .94); col = col * lit * 2.1 + vec3(1., .93, .8) * spec * step(0., day); float rim = pow(1. - n.z, 2.6); col = mix(col, vec3(.20, .46, 1.05) * smoothstep(-.18, .4, day), rim * .78); col += vec3(.02, .06, .16) * (1. - n.z) * smoothstep(-.2, .3, day);
  gl_FragColor = vec4(col * .5, 1.) * smoothstep(1., .994, r) + vec4(.16 * .45, .42 * .45, .45, .4) * .5 * (1. - smoothstep(1., .994, r)) * smoothstep(-.35, .5, day); gl_FragColor.a = max(gl_FragColor.a, smoothstep(1., .994, r)); }`);
  return t;
}
/** What shiny things see: black above, bright dust below, the Earth. Held as square roots, like the other worlds' pictures. */
export function mirrorOf(gl: T.WebGLRenderer): T.WebGLRenderTarget {
  const t = new T.WebGLRenderTarget(256, 128, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping });
  once(gl, t, `precision highp float; varying vec2 q; void main() { float a = q.x * 3.14159265, e = q.y * 1.5707963; vec3 d = vec3(sin(a) * cos(e), sin(e), -cos(a) * cos(e)), E = vec3(${EARTH.map(f).join(",")}), S = vec3(${SUN.map(f).join(",")});
  float side = .5 + .5 * dot(normalize(d.xz + 1e-4), normalize(S.xz)); vec3 c = mix(vec3(.62, .61, .59) * (.55 + .6 * side), vec3(.004, .005, .009), smoothstep(-.03, .035, d.y + .02 * sin(a * 7.) + .012 * sin(a * 17.))); c *= mix(1., .55, smoothstep(-.35, -1., d.y)); c = mix(c, vec3(.16, .34, .75), smoothstep(${f(Math.cos(EARTH_R * 1.25))}, ${f(Math.cos(EARTH_R * 0.9))}, dot(d, E))); gl_FragColor = vec4(sqrt(c / 2.), 1.); }`); return t;
}
export function space(u: Uniforms, e: T.Texture): T.Mesh {
  const { d, r, u: up } = basis(), V = (x: T.Vector3) => `vec3(${f(x.x)}, ${f(x.y)}, ${f(x.z)})`;
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { ...u, tE: { value: e } }, vertexShader: `varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position.z = gl_Position.w * .99999; }`, fragmentShader: `${LIGHT}${FILM} varying vec3 vD; uniform sampler2D tE;
float hash(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec3 x) { vec3 i = floor(x), k = fract(x); k = k * k * (3. - 2. * k); return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), k.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), k.x), k.y), mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), k.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), k.x), k.y), k.z); }
/** Stars on the inside of a cube: a cell has one or none, and it stays a round dot however sharp the screen is. */
vec3 stars(vec3 d, float n, float much, float px) { vec3 a = abs(d); vec2 p; float s; if (a.z > a.x && a.z > a.y) { p = d.xy / a.z; s = d.z > 0. ? 1. : 2.; } else if (a.x > a.y) { p = d.zy / a.x; s = d.x > 0. ? 3. : 4.; } else { p = d.xz / a.y; s = d.y > 0. ? 5. : 6.; } p *= n; vec2 c = floor(p); float h = hash(vec3(c, s + n)); if (h > much) return vec3(0.); vec2 o = p - c - .5 - (vec2(hash(vec3(c, s + 9.)), hash(vec3(c, s + 19.))) - .5) * .7; float b = hash(vec3(c, s + 29.)); b = .10 + 1.6 * b * b * b * b * b; float w = px * n * (1. + .5 * min(b, 1.)), l = exp(-dot(o, o) / (w * w)); vec3 tint = mix(vec3(1., .82, .64), vec3(.72, .84, 1.), hash(vec3(c, s + 39.))); return tint * b * l; }
void main() { vec3 d = normalize(vD); vec3 col = vec3(.0012, .0016, .003); float px = max(length(dFdx(d)), length(dFdy(d))) * 1.05;
  vec3 pole = normalize(vec3(.62, .52, .35)); float b = dot(d, pole), band = exp(-b * b * 22.); if (band > .01) { float n = noise(d * 5.) * .5 + noise(d * 11.) * .3 + noise(d * 27.) * .2, lane = smoothstep(.42, .62, noise(d * 7. + 3.) * .6 + noise(d * 19.) * .4) * exp(-b * b * 160.); col += band * (.012 + .05 * n * n) * mix(vec3(.62, .72, 1.), vec3(1., .86, .72), exp(-b * b * 60.)) * (1. - .75 * lane); }
  col += stars(d, 26., .5, px) * 2.2 + stars(d, 61., .42 + .3 * band, px) * .8 + stars(d, 130., .3 + .5 * band, px) * .3;
  float z = dot(d, ${V(d)}); if (z > .9) { vec2 q = vec2(dot(d, ${V(r)}), dot(d, ${V(up)})) / z / ${f(EARTH_R)}; float l = length(q); if (l < 1.08) { vec4 e = texture2D(tE, q / 1.08 * .5 + .5); col = col * (1. - e.a) + e.rgb * 2.; } col += vec3(.10, .22, .5) * .10 * exp(-max(l - 1., 0.) * 2.6) * step(1., l); }
  float g = max(dot(d, uSunDir), 0.); col += vec3(1., .98, .94) * (30. * smoothstep(.99982, .99990, g) + .5 * pow(g, 900.) + .05 * pow(g, 60.)); float soft01 = 0., alpha = 1.; ${OUT} }` });
  m.toneMapped = false; const o = new T.Mesh(new T.SphereGeometry(20, 48, 24), m); o.frustumCulled = false; o.renderOrder = -10; return o;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE GARDEN "LIKE THE REC": HIS HOODIE HANGS LIKE CLOTH (Harry, 25 Dec 2026: the red back was one flat colour). Bends the
 * cloth's own surface where a hoodie creases, so the garden's sun makes the lit and the shaded side of every fold and
 * they turn with him. Places are metres on the body at rest (toon/clothes `vRest`): y 1.36 the hood's lower edge,
 * 0.95 the waist, the elbow a little over 20 cm down the sleeve. Nothing extra is drawn.
 */
const FOLDS = `
float gHollow = 0.0, gHood = 0.0;
float recFold(vec3 r, float pad) {
  float ax = abs(r.x), sleeve = smoothstep(0.17, 0.215, ax), back = step(r.z, 0.0);
  float w1 = sin(r.x * 19.0 + 1.3) , w2 = sin(r.x * 31.0 - r.y * 9.0 + 0.6);
  // the waist: cloth slumped over the hem, three or four uneven rolls
  float waist = smoothstep(0.84, 0.9, r.y) * (1.0 - smoothstep(0.98, 1.12, r.y));
  float a = sin(r.y * 88.0 + w1 * 1.5 + r.x * 7.0);
  // the back: long soft pulls from the shoulder blades in towards the waist
  float mid = smoothstep(0.95, 1.06, r.y) * (1.0 - smoothstep(1.22, 1.33, r.y));
  float b = sin((sqrt(r.x * r.x + 0.0016) + (1.36 - r.y) * 0.62) * 46.0 + sin(r.x * 12.0) * 0.8 + w2 * 0.5);
  // the sleeve: bunched at the elbow and again over the cuff
  float s = (ax - 0.16) * 0.57 + (1.4 - r.y) * 0.82;
  float el = exp(-pow((s - 0.225) / 0.075, 2.0)) + 0.8 * smoothstep(0.34, 0.42, s);
  float c = sin(s * 120.0 + r.z * 26.0 + w2 * 0.6);
  // the hood is a piece of its own (pad), already a darker red, and its shade falls on the back under it
  float t = 1.0 - sleeve;
  gHollow = t * (waist * (0.5 - 0.5 * a) + 0.45 * mid * (0.5 - 0.5 * b)) + sleeve * min(1.0, el) * (0.5 - 0.5 * c);
  // the shade the hood lays on the back under it: deepest right against it, gone a hand lower
  gHood = (1.0 - pad) * back * smoothstep(1.2, 1.35, r.y) * (1.0 - smoothstep(0.1, 0.2, ax));
  // the hood itself: soft rolls round the neck, and it hollows towards the middle
  if (pad > 0.5) { float q = r.y * 60.0 + sin(r.x * 24.0) * 1.1 + r.z * 22.0; gHollow = back * (0.35 * (0.5 - 0.5 * sin(q)) + 0.4 * (1.0 - smoothstep(0.0, 0.07, ax))); return back * sin(q) * 0.0042; }
  return t * (waist * a * 0.0075 + mid * b * 0.006) + sleeve * el * c * 0.0055;
}`;
const BEND = `#include <normal_fragment_maps>
if (int(vGar + 0.5) == 0) {
  float h = recFold(vRest, step(0.25, vBand.x)); vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px);
  float det = dot(px, r1); vec3 grad = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
  normal = normalize(abs(det) * normal - grad); diffuseColor.rgb *= 0.93 + 0.1 * sin(vRest.x * 11.0 + sin(vRest.y * 9.0) * 1.7) * sin(vRest.y * 13.0 + vRest.z * 8.0) + 0.05 * sin(vRest.y * 310.0) * sin((vRest.x + vRest.z) * 300.0) * (1.0 - smoothstep(0.5, 1.6, fwidth(vRest.y) * 310.0)); // washed a few times: not one even red, and a knit close up
  diffuseColor.rgb *= (1.0 - 0.34 * min(1.0, gHollow)) * (1.0 - 0.45 * gHood);
}
if (int(vGar + 0.5) == 2) {
  // his trainers: a grey sole with a line over it, crossed laces down a grey tongue, a stripe on each side, a seam at the toe
  float ax = abs(vRest.x), foot = abs(ax - uFootX), y = vRest.y, z = vRest.z - uFootZ; vec3 c = diffuseColor.rgb;
  float lace = step(foot, 0.021) * smoothstep(0.045, 0.055, y) * smoothstep(0.0, 0.01, z) * (1.0 - smoothstep(0.09, 0.1, z));
  c = mix(c, c * vec3(0.42, 0.44, 0.5), lace); float x1 = abs(fract((z + foot * 0.5) * 46.0) - 0.5), x2 = abs(fract((z - foot * 0.5) * 46.0) - 0.5); c = mix(c, vec3(0.9), lace * step(min(x1, x2), 0.13));
  // (seen along the shoe the stripe is not drawn: from behind it stood past the heel as a red scrap at his trouser end)
  float side = smoothstep(0.3, 0.45, abs(dot(normalize(normal), normalize(vViewPosition)))) * step(0.026, foot) * smoothstep(0.03, 0.034, y) * (1.0 - smoothstep(0.062, 0.066, y)); c = mix(c, uStripe, side * step(abs(z - 0.035 + (y - 0.05) * 0.8), 0.011)); c = mix(c, uStripe, side * step(abs(z - 0.065 + (y - 0.05) * 0.8), 0.011));
  c *= 1.0 - 0.3 * smoothstep(0.0035, 0.0, abs(z - 0.115)) * step(0.03, y); // the toe cap's seam
  c = mix(c, vec3(0.5, 0.5, 0.52), 1.0 - smoothstep(0.021, 0.024, y)); c *= 1.0 - 0.45 * smoothstep(0.003, 0.0, abs(y - 0.026));
  c = mix(c, vec3(0.05), 1.0 - smoothstep(0.012, 0.014, y)); // the tread
  diffuseColor.rgb = c * 0.9;
}`;
/** `foot`: the middle of a foot on the body at rest (metres: out from the middle, and forward), `stripe`: the colour down the side of his trainers. */
export function foldCloth(T: any, mat: any, foot: [number, number], stripe: string): any {
  const m = mat.clone(), was = mat.onBeforeCompile, key = mat.customProgramCacheKey?.() ?? "";
  m.onBeforeCompile = (sh: any, r: any) => {
    was.call(m, sh, r); sh.uniforms.uFootX = { value: foot[0] }; sh.uniforms.uFootZ = { value: foot[1] }; sh.uniforms.uStripe = { value: new T.Color(stripe) };
    sh.fragmentShader = sh.fragmentShader.replace("void main() {", `uniform float uFootX, uFootZ; uniform vec3 uStripe;\n${FOLDS}\nvoid main() {`).replace("#include <normal_fragment_maps>", BEND);
  };
  m.customProgramCacheKey = () => `${key}-rec-folds`;
  // from shade to sun in small steps (the cloth's own three were almost one colour): a round back reads as round
  const g = new T.DataTexture(new Uint8Array([54, 78, 128, 196, 240, 255]), 6, 1, T.RedFormat); g.minFilter = g.magFilter = T.LinearFilter; g.needsUpdate = true; m.gradientMap = g;
  return m;
}

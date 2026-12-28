/**
 * A CAR IN ANOTHER COLOUR. The generated cars come with their paint in their picture; this swaps that one colour for
 * another in the shader and leaves the light, the glass, the lamps and the wheels alone. No new model or picture.
 *
 * Used by the drive's traffic (drive3d/scene.ts) and by the cars you win on the Star Pass, which are not the shop's
 * colour (three3d/parkedCar.ts; 25 Dec 2026).
 */
import { DRIVE_CARS, toLinear } from "../drive3d/cars";

/** The body colour of a shop car's picture (its shop base id), for `repaint`'s `from`. */
export function carPaintOf(shopId: string): [number, number, number] | null {
  return Object.values(DRIVE_CARS).find((c) => c.shopId === shopId)?.paint ?? null;
}

/**
 * Repaint a car: where the picture is the car's own paint colour, use `to` instead (keeping light and shade).
 *
 * A coloured car: each spot is so much paint plus so much white light on it. The amount of paint is how far its colour
 * goes the paint's way; that much of the new colour takes its place and the light stays. So pale, dark and shiny parts
 * all turn (the red hatchback kept red smears with the measure below, 25 Dec 2026).
 * A grey or black car has no colour to go by: a spot close to its grey is the paint.
 */
export function repaint(T: any, root: any, from: [number, number, number], to: string): void {
  const f = new T.Vector3(toLinear(from[0]), toLinear(from[1]), toLinear(from[2]));
  const tc = new T.Color(to);
  const fl = Math.max(1e-3, 0.2126 * f.x + 0.7152 * f.y + 0.0722 * f.z);
  const top = Math.max(f.x, f.y, f.z), coloured = (top - Math.min(f.x, f.y, f.z)) / Math.max(top, 1e-3) > 0.45;
  root.traverse((o: any) => {
    if (!o.isMesh || !o.material?.map || o.material.name === "plate") return; // the plates keep their colours
    const m = o.material.clone();
    m.onBeforeCompile = (sh: any) => {
      sh.uniforms.uFrom = { value: f }; sh.uniforms.uTo = { value: new T.Vector3(tc.r, tc.g, tc.b) }; sh.uniforms.uFromL = { value: fl };
      sh.fragmentShader = "uniform vec3 uFrom; uniform vec3 uTo; uniform float uFromL;\n" + sh.fragmentShader.replace("#include <map_fragment>", coloured ? `#include <map_fragment>
  {
    vec3 cc = diffuseColor.rgb;
    vec3 pf = uFrom - dot(uFrom, vec3(1.0 / 3.0)), pc = cc - dot(cc, vec3(1.0 / 3.0));
    float amount = dot(pc, pf) / dot(pf, pf);
    float near = smoothstep(0.80, 0.93, dot(pc, pf) / max(length(pc) * length(pf), 1e-6));
    vec3 rest = cc - amount * uFrom;
    float light = max(min(rest.r, min(rest.g, rest.b)), 0.0);
    diffuseColor.rgb = mix(cc, amount * uTo + light, near);
  }` : `#include <map_fragment>
  {
    vec3 cc = diffuseColor.rgb;
    float l = dot(cc, vec3(0.2126, 0.7152, 0.0722));
    vec3 hueA = cc / max(l, 1e-3), hueB = uFrom / uFromL;
    float near = 1.0 - smoothstep(0.18, 0.55, distance(hueA, hueB));
    near *= smoothstep(0.004, 0.02, l);
    diffuseColor.rgb = mix(cc, uTo * (l / uFromL), near);
  }`);
    };
    m.customProgramCacheKey = () => (coloured ? "car-repaint" : "car-repaint-grey"); // (the colours are uniforms: one program each)
    o.material = m;
  });
}

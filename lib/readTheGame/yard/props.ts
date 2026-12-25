/**
 * The things in the yard. One list of parts makes both what the ball hits and what you see,
 * so a ball can never bounce off thin air. Boxes, rods and turned walls only.
 */
import { axisMat, type V3, v3 } from "../../toss/vec";
import { collider, frame, type Shape } from "../../toss/shapes";
import type { Bit, Ground, Stuff, World } from "./ball";

export type Paint = "white" | "steel" | "lime" | "blue" | "red" | "black" | "tyre" | "glass" | "wood" | "orange" | "skip" | "brick" | "net" | "concrete" | "grey" | "crowd" | "lamp";
export interface Part { s: Shape; stuff: Stuff; paint: Paint; /** seen but not hit */ air?: boolean; /** hit but not seen */ ghost?: boolean; round?: number }
export interface Prop { kind: "goal" | "bin" | "skip" | "van" | "hoop" | "wall" | "tyre" | "plank" | "bucket"; x: number; z: number; yaw?: number; y?: number; name?: string; /** size, where it has one */ k?: number }
const box = (x: number, y: number, z: number, w: number, h: number, d: number): Shape => ({ k: "box", c: v3(x, y, z), h: v3(w / 2, h / 2, d / 2) });
const rod = (a: [number, number, number], b: [number, number, number], r: number): Shape => ({ k: "rod", a: v3(...a), b: v3(...b), r });
const ring = (r: number, y: number, th: number, n = 14): Shape[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI, b = ((i + 1) / n) * 2 * Math.PI; return rod([Math.cos(a) * r, y, Math.sin(a) * r], [Math.cos(b) * r, y, Math.sin(b) * r], th); });

export function partsOf(o: Prop): Part[] {
  switch (o.kind) {
    case "goal": { const P = 0.06, X = 3.66 + P, Y = 2.44 + P, D = 2, net = (s: Shape): Part => ({ s, stuff: "net", paint: "net", ghost: true });
      return [{ s: rod([-X, 0, 0], [-X, Y, 0], P), stuff: "steel", paint: "white" }, { s: rod([X, 0, 0], [X, Y, 0], P), stuff: "steel", paint: "white" }, { s: rod([-X, Y, 0], [X, Y, 0], P), stuff: "steel", paint: "white" },
        ...[-X, X].flatMap((x): Part[] => [{ s: rod([x, Y, 0], [x, Y - 0.1, -1.1], 0.03), stuff: "steel", paint: "steel" }, { s: rod([x, Y - 0.1, -1.1], [x, 0, -D], 0.03), stuff: "steel", paint: "steel" }]),
        net(box(0, Y / 2, -D - 0.06, 2 * X, Y, 0.08)), net(box(-X, Y / 2, -D / 2, 0.05, Y, D)), net(box(X, Y / 2, -D / 2, 0.05, Y, D)), net(box(0, Y + 0.02, -D / 2 - 0.05, 2 * X, 0.05, D))]; }
    // an open wheelie bin
    case "bin": { const w = 0.62, h = 1.02, t = 0.03; return [box(-w / 2, h / 2, 0, t, h, w), box(w / 2, h / 2, 0, t, h, w), box(0, h / 2, -w / 2, w, h, t), box(0, h / 2, w / 2, w, h, t), box(0, 0.06, 0, w, 0.08, w)].map((s): Part => ({ s, stuff: "bin", paint: "blue" })).concat([[-1, 0, 0, 1], [1, 0, 0, 1], [0, -1, 1, 0], [0, 1, 1, 0]].map(([x, z, a, c]): Part => ({ s: rod([x * w / 2 - a * w / 2, h, z * w / 2 - c * w / 2], [x * w / 2 + a * w / 2, h, z * w / 2 + c * w / 2], 0.035), stuff: "plastic", paint: "blue" })), [{ s: rod([-w / 2 + 0.06, 0.09, -w / 2 - 0.02], [-w / 2 + 0.14, 0.09, -w / 2 - 0.02], 0.09), stuff: "rubber", paint: "tyre", air: true }, { s: rod([w / 2 - 0.14, 0.09, -w / 2 - 0.02], [w / 2 - 0.06, 0.09, -w / 2 - 0.02], 0.09), stuff: "rubber", paint: "tyre", air: true }]); }
    // a builder's skip
    case "skip": { const w = 3.2, h = 1.15, d = 1.7, t = 0.06; return [box(0, h / 2, -d / 2, w, h, t), box(0, h / 2, d / 2, w, h, t), box(-w / 2, h / 2, 0, t, h, d), box(w / 2, h / 2, 0, t, h, d), box(0, 0.12, 0, w, 0.1, d)].map((s): Part => ({ s, stuff: "bin", paint: "skip" })).concat([[-w / 2, -d / 2, w / 2, -d / 2], [-w / 2, d / 2, w / 2, d / 2], [-w / 2, -d / 2, -w / 2, d / 2], [w / 2, -d / 2, w / 2, d / 2]].map(([a, b, c, e]): Part => ({ s: rod([a, h, b], [c, h, e], 0.05), stuff: "steel", paint: "skip" })), [-1.1, -0.37, 0.37, 1.1].map((x): Part => ({ s: box(x, h / 2, d / 2 + 0.05, 0.08, h - 0.1, 0.06), stuff: "steel", paint: "skip", air: true }))); }
    case "van": return [ // side on, nose to the right
      { s: box(-0.55, 1.18, 0, 3.7, 1.62, 1.9), stuff: "van", paint: "white", round: 0.1 }, { s: box(1.95, 0.9, 0, 1.3, 1.02, 1.86), stuff: "van", paint: "white", round: 0.12 }, { s: box(1.42, 1.62, 0, 0.62, 0.7, 1.74), stuff: "van", paint: "glass", round: 0.1 },
      { s: box(1.4, 1.62, 0.9, 0.55, 0.5, 0.06), stuff: "van", paint: "glass", air: true }, { s: box(0, 0.42, 0, 5.1, 0.14, 1.84), stuff: "van", paint: "black" }, { s: box(-0.55, 1.05, 0.955, 3.6, 0.32, 0.01), stuff: "van", paint: "lime", air: true },
      ...[-1.5, 1.75].flatMap((x) => [0.86, -0.86].map((z): Part => ({ s: rod([x, 0.33, z - 0.06], [x, 0.33, z + 0.06], 0.33), stuff: "rubber", paint: "tyre" }))), { s: box(2.6, 0.95, 0.68, 0.04, 0.2, 0.34), stuff: "van", paint: "lamp", air: true }, { s: box(2.6, 0.95, -0.68, 0.04, 0.2, 0.34), stuff: "van", paint: "lamp", air: true }];
    case "hoop": { const y = 3.05, r = 0.29; return [{ s: rod([0, 0, -1.25], [0, 3.2, -1.25], 0.07), stuff: "steel", paint: "grey" }, { s: rod([0, 3.2, -1.25], [0, 3.35, -0.5], 0.05), stuff: "steel", paint: "grey" }, { s: box(0, 3.48, -0.42, 1.8, 1.05, 0.05), stuff: "wood", paint: "white" }, { s: box(0, 3.32, -0.39, 0.59, 0.45, 0.012), stuff: "wood", paint: "orange", air: true }, { s: box(0, 3.32, -0.385, 0.49, 0.35, 0.014), stuff: "wood", paint: "white", air: true }, { s: rod([0, y, -0.4], [0, y, -r], 0.02), stuff: "hoop", paint: "orange" }, ...ring(r, y, 0.013, 18).map((s): Part => ({ s, stuff: "hoop", paint: "orange" })),
      ...Array.from({ length: 12 }, (_, i): Part => { const a = (i / 12) * 6.283, b = ((i + 0.5) / 12) * 6.283; return { s: rod([Math.cos(a) * r, y, Math.sin(a) * r], [Math.cos(b) * r * 0.62, y - 0.42, Math.sin(b) * r * 0.62], 0.006), stuff: "net", paint: "white", air: true }; }), ...Array.from({ length: 12 }, (_, i): Part => { const a = (i / 12) * 6.283, b = ((i - 0.5) / 12) * 6.283; return { s: rod([Math.cos(a) * r, y, Math.sin(a) * r], [Math.cos(b) * r * 0.62, y - 0.42, Math.sin(b) * r * 0.62], 0.006), stuff: "net", paint: "white", air: true }; })]; }
    case "wall": return [{ s: box(0, (o.k ?? 2) / 2, 0, 4, o.k ?? 2, 0.24), stuff: "brick", paint: "brick" }, { s: box(0, (o.k ?? 2) + 0.04, 0, 4.1, 0.08, 0.34), stuff: "concrete", paint: "concrete" }];
    case "tyre": { const r = 0.62; return [...Array.from({ length: 16 }, (_, i): Part => { const a = (i / 16) * 6.283, b = ((i + 1) / 16) * 6.283; return { s: rod([Math.cos(a) * r, Math.sin(a) * r, 0], [Math.cos(b) * r, Math.sin(b) * r, 0], 0.13), stuff: "rubber", paint: "tyre" }; }), { s: rod([0, r, 0], [0, 6, 0], 0.02), stuff: "rubber", paint: "wood", air: true }]; }
    case "plank": return [{ s: box(0, 0, 0, 2.4, 0.06, 1), stuff: "wood", paint: "wood" }];
    case "bucket": { const r = o.k ?? 0.3, h = 0.6; return [{ s: { k: "turned", pts: [0, 0.03, r * 0.78, 0.03, r, h], th: 0.02 }, stuff: "bin", paint: "red" }, ...ring(r, h, 0.022, 16).map((s): Part => ({ s, stuff: "plastic", paint: "red" }))]; }
  }
}
export const placeOf = (o: Prop) => { const yaw = (o.yaw ?? 0) * (Math.PI / 180), f = frame(v3(o.x, o.y ?? 0, o.z), axisMat(v3(0, 1, 0), yaw)); if (o.kind === "plank") f.m = axisMat(v3(0, 0, 1), yaw); return f; };
/** Where a ball has to drop to be in it. */
function mouthOf(o: Prop): { name: string; x: number; y: number; z: number; r: number; w?: number } | null {
  const name = o.name ?? o.kind, y = o.y ?? 0;
  return o.kind === "bin" ? { name, x: o.x, y: y + 0.85, z: o.z, r: 0.3 } : o.kind === "hoop" ? { name, x: o.x, y: 2.9, z: o.z, r: 0.29 } : o.kind === "bucket" ? { name, x: o.x, y: y + 0.42, z: o.z, r: o.k ?? 0.3 } : o.kind === "skip" ? { name, x: o.x, y: y + 0.7, z: o.z, r: 0.82, w: 1.56 } : null;
}
export function worldOf(ground: Ground, props: Prop[], more: Bit[] = []): World {
  const bits: Bit[] = [...more], mouths: NonNullable<World["mouths"]> = [];
  for (const o of props) { const f = placeOf(o); for (const p of partsOf(o)) if (!p.air) bits.push({ c: collider(f, p.s, o.name ?? o.kind, p.paint, "wood"), stuff: p.stuff, name: o.kind === "goal" ? (p.stuff === "net" ? "net" : p.s.k === "rod" && p.s.a.y === p.s.b.y ? "bar" : "post") : o.name ?? o.kind }); const m = mouthOf(o); if (m) mouths.push(m); }
  return { ground, bits, mouths, goal: props.some((o) => o.kind === "goal") };
}
/** A man standing in the way: legs and body, a head on top. */
export function manBits(x: number, z: number, up = 0): Bit[] { const f = frame(v3(x, up, z)), a = (s: Shape): Bit => ({ c: collider(f, s, "man", "man", "wood"), stuff: "man", name: "wall" }); return [a(rod([0, 0.15, 0], [0, 1.35, 0], 0.22)), a(rod([0, 1.62, 0], [0, 1.72, 0], 0.11))]; }
export type { V3 };

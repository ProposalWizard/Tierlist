/**
 * THE STADIUM ROUND THE BIGGER PITCH (real/arena.ts `wide`), built ahead in small steps in the real match: it must be the very stadium that
 * building one for that pitch gives (boards, goals, crowd, lamps), out of the first one's own paints, and the first one must be untouched after.
 */
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { buildArena } from "../../lib/star/style3d/real/arena";
import { bigGround, DRIBBLE_PITCH, onRunComing, runIsComing } from "../../lib/star/dribblePitch";

// (the paints are drawn on a canvas: none here)
const pen = new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true });
(globalThis as unknown as { document: unknown }).document = { createElement: () => ({ width: 0, height: 0, getContext: () => pen }) };
const bad: string[] = [], ok = (c: boolean, s: string) => { if (!c) bad.push(s); };
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
/** Every shape there is, where it stands, and whether it throws a shadow. */
const shapes = (group: Any) => {
  group.updateMatrixWorld(true);
  const out: string[] = [], paints = new Set<Any>();
  const walk = (o: Any) => {
    if (/^h-arena-/.test(o.name) && !o.visible) return;
    if (o.geometry) {
      let h = 0; const add = (a: ArrayLike<number>) => { for (let i = 0; i < a.length; i++) h = (Math.imul(h, 31) + Math.round(a[i] * 1000)) | 0; };
      for (const k of Object.keys(o.geometry.attributes).sort()) if (!(k === "normal" && o.name === "h-crowd")) add(o.geometry.attributes[k].array);
      if (o.geometry.index) add(o.geometry.index.array);
      add(o.matrixWorld.elements); if (o.instanceMatrix) add(o.instanceMatrix.array);
      out.push(`${o.type} ${o.name} ${o.castShadow} ${h}`); paints.add(o.material);
    }
    o.children.forEach(walk);
  };
  walk(group); return { out, paints };
};
const g = bigGround(DRIBBLE_PITCH), ground = { halfW: g.halfW, len: g.len }, maps = { crowd: new T.Texture(), led: new T.Texture() };
for (const tier of ["low", "medium"] as const) for (const big of ["big", "mid", "small"] as const) {
  const o = { play: true, big, merge: mergeGeometries as Any }, a = buildArena(T, tier, maps, o), first = shapes(a.group), name = `${tier} ${big}`;
  const steps = a.wide!(ground); let n = 0; while (!steps.next().done) n++;
  ok(shapes(a.group).out.join() === first.out.join(), `${name}: building it ahead changed what is there`);
  a.showWide!(true);
  const wide = shapes(a.group), want = shapes(buildArena(T, tier, maps, { ...o, ground }).group);
  ok(wide.out.slice().sort().join() === want.out.slice().sort().join(), `${name}: not the stadium for that pitch (${wide.out.length} shapes, ${want.out.length} wanted)`);
  ok(Array.from(wide.paints).every((m) => first.paints.has(m)), `${name}: it brought paints of its own`);
  ok(n > 50, `${name}: only ${n} steps`);
  a.showWide!(false); ok(shapes(a.group).out.join() === first.out.join(), `${name}: the real one is not back as it was`);
}
// said before the picture is there, after, and twice; and not kept for the next match
{ let n = 0; runIsComing(); const off = onRunComing(() => n++); ok(n === 1, "a run said early is not heard"); runIsComing(); ok(n === 2, "a run said later is not heard"); off(); runIsComing(); ok(n === 2, "still heard after the match"); const off2 = onRunComing(() => n++); off2(); const off3 = onRunComing(() => n++); ok(n === 3, "kept for a match after"); off3(); }

if (bad.length) { console.log("\nPROBLEMS"); bad.forEach((b) => console.log(" - " + b)); process.exit(1); }
console.log("bigStadium ok");

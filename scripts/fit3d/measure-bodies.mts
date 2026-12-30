/**
 * MEASURE EVERY BODY FILE ONCE (docs/plans/ACCESSORY_FIT.md) → lib/star/style3d/fit/fitData.json.
 *
 *   npx tsx scripts/fit3d/measure-bodies.mts                  every Style A body file (people3d/toon-*, women3d/toon-*):
 *                                                             the bodies that wear things (accessories.ts needs Style A)
 *   npx tsx scripts/fit3d/measure-bodies.mts --all            and the old bodies too (people3d, onebody)
 *   npx tsx scripts/fit3d/measure-bodies.mts public/star/women3d/toon-w1.glb …   only these files (merged into the table)
 *
 * For each file: the head's cage and landmarks, neck, waist, wrists, hand grips, shoulders, feet (measure.ts),
 * all in the file's own bind space, each on its bone. Then every hair scalp (a hair file's `base`) against every
 * head: how far the hair would float off, or the scalp poke through it (hairMatch, read by hair.ts).
 * A file that is not a skinned body with joints is skipped and named.
 */
import fs from "node:fs";
import path from "node:path";
import * as THREE from "three";
import { nodeLoader } from "./nodeGltf";
import { measureBody, cageRadius, CAGE_AZ, CAGE_EL, CAGE_EL0, type BodyFit, type V3 } from "../../lib/star/style3d/fit/measure";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const OUT = path.join(ROOT, "lib/star/style3d/fit/fitData.json");
const DIRS = ["public/star/people3d", "public/star/women3d", "public/star/kids3d", "public/star/onebody"];

const all = process.argv.includes("--all");
const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const files = args.length ? args : DIRS.flatMap((d) => fs.readdirSync(path.join(ROOT, d)).filter((f) => f.endsWith(".glb") && !f.includes(".ktx2.") && f !== "anims.glb" && (all || f.startsWith("toon-"))).map((f) => `${d}/${f}`));

interface Table { v: number; bodies: Record<string, BodyFit>; scalps: Record<string, string>; hairMatch: Record<string, Record<string, { lift: number; inMm: number; outMm: number }>> }
const table: Table = fs.existsSync(OUT) && args.length ? JSON.parse(fs.readFileSync(OUT, "utf8")) : { v: 1, bodies: {}, scalps: {}, hairMatch: {} };

for (const f of files) {
  const key = path.basename(f, ".glb");
  try {
    const g = (await nodeLoader.loadAsync(path.join(ROOT, f))) as { scene: THREE.Object3D };
    const body = g.scene.getObjectByName("Body") as THREE.SkinnedMesh | undefined;
    const meta = g.scene.userData as { model?: string; joints?: Record<string, V3>; face?: { chinY: number; eyeY: number; browY: number }; hands?: never; quant?: { scale: number; offset: V3 } };
    if (!body?.isSkinnedMesh || !meta.joints || !meta.face) { console.log(`skip ${f}: not a skinned body with joints`); continue; }
    const pa = body.geometry.getAttribute("position");
    const n = pa.count, pos = new Float32Array(n * 3);
    const q = meta.quant;
    for (let i = 0; i < n; i++) {
      const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i);
      pos[i * 3] = q ? x * q.scale + q.offset[0] : x; pos[i * 3 + 1] = q ? y * q.scale + q.offset[1] : y; pos[i * 3 + 2] = q ? z * q.scale + q.offset[2] : z;
    }
    const si = body.geometry.getAttribute("skinIndex"), sw = body.geometry.getAttribute("skinWeight");
    const SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      let t = 0;
      for (let k = 0; k < 4; k++) { SI[i * 4 + k] = si.getComponent(i, k); SW[i * 4 + k] = sw.getComponent(i, k); t += SW[i * 4 + k]; }
      for (let k = 0; k < 4; k++) SW[i * 4 + k] /= t || 1;
    }
    const ix = body.geometry.index;
    const idx = ix ? Uint32Array.from(ix.array as ArrayLike<number>) : Uint32Array.from({ length: n }, (_, i) => i);
    const fit = measureBody({ pos, si: SI, sw: SW, idx, bones: body.skeleton.bones.map((b) => b.name), joints: meta.joints, face: meta.face, hands: meta.hands });
    // a Style A body by its model name (people3d.ts keeps it as meta.file); the old bodies by folder/file
    const name = String(meta.model ?? "").startsWith("toon-") ? String(meta.model) : `${path.basename(path.dirname(f))}/${key}`;
    if (fit.wristL.bone === "Hips") { delete table.bodies[name]; console.log(`skip ${name}: a head with no arms (the game measures her whole, when she is built)`); continue; }
    table.bodies[name] = fit;
    console.log(`${name}: head ${fit.head.e.map((x) => x * 2).join("×")} mm, crown y ${fit.head.crown[1]}, chin y ${fit.head.chin[1]}, wrist ring ${Math.min(...fit.wristL.ring)}–${Math.max(...fit.wristL.ring)} mm on ${fit.wristL.bone}`);
  } catch (e) { console.log(`skip ${f}: ${String(e).slice(0, 160)}`); }
}

// the scalps a hair set is built on (a hair file's extras.base) → the body file that is that scalp
table.scalps = { h3: "toon-p3", w1: "toon-w1", w2: "toon-w2", w3: "toon-w3" };
// every head against every scalp: the hair moved up by the crowns' difference, then over the top of the head
// (elevation 10° and up) how far the scalp's surface is from this head's: outMm the hair would float off,
// inMm this head would come out through it
table.hairMatch = {};
for (const [head, hf] of Object.entries(table.bodies)) {
  for (const [scalp, sf] of Object.entries(table.scalps)) {
    const base = table.bodies[sf];
    if (!base) continue;
    const H = hf.head, B = base.head;
    const lift = (H.crown[1] - B.crown[1]) / 1000;
    let inMm = 0, outMm = 0;
    const elStep = (90 - CAGE_EL0) / (CAGE_EL - 1);
    for (let ei = 0; ei < CAGE_EL; ei++) {
      const el = CAGE_EL0 + ei * elStep;
      if (el < 10) continue;
      for (let ai = 0; ai < CAGE_AZ; ai++) {
        const az = (ai * 360) / CAGE_AZ;
        const d: V3 = [Math.cos((el * Math.PI) / 180) * Math.sin((az * Math.PI) / 180), Math.sin((el * Math.PI) / 180), Math.cos((el * Math.PI) / 180) * Math.cos((az * Math.PI) / 180)];
        const rb = B.cage[ei * CAGE_AZ + ai] / 1000;
        // the scalp's surface point, moved with the hair, seen from this head's centre
        const S: V3 = [B.c[0] / 1000 + d[0] * rb, B.c[1] / 1000 + d[1] * rb + lift, B.c[2] / 1000 + d[2] * rb];
        const v: V3 = [S[0] - H.c[0] / 1000, S[1] - H.c[1] / 1000, S[2] - H.c[2] / 1000];
        const gap = Math.hypot(...v) - cageRadius(H, ...v);
        if (gap > 0) outMm = Math.max(outMm, gap * 1000); else inMm = Math.max(inMm, -gap * 1000);
      }
    }
    (table.hairMatch[head] ??= {})[scalp] = { lift: Math.round(lift * 1000), inMm: Math.round(inMm), outMm: Math.round(outMm) };
  }
}

fs.writeFileSync(OUT, JSON.stringify(table));
console.log(`wrote ${path.relative(ROOT, OUT)}: ${Object.keys(table.bodies).length} bodies, ${(fs.statSync(OUT).size / 1024).toFixed(1)} KB`);
// the hair check on its own (hair.ts reads only this: a few KB, not the whole table)
const HM = path.join(path.dirname(OUT), "hairMatch.json");
fs.writeFileSync(HM, JSON.stringify(table.hairMatch));
console.log(`wrote ${path.relative(ROOT, HM)}: ${(fs.statSync(HM).size / 1024).toFixed(1)} KB`);

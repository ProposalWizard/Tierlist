/**
 * lib/mb/sculpt.ts — everyone and everything that moves, as sculpted shapes (Mikey, 28 Dec 2026: "Mario Wii level … and no
 * different with lag"). The shapes are made in Blender's Python by `tools/mb/art/` (heroes.py, foes.py, things.py) and saved
 * in a few small files in public/mb/art. A file is asked for once; until it is here its shapes are empty, and the
 * cover waits for it (art.ts `hung`). Every copy of a thing shares one shape, and shapes are never thrown away, so
 * nothing has to be sent to the graphics chip twice.
 */
import * as THREE from "three"; import { neat } from "./clean";

interface Pack { ready: boolean; tries: number; t: number; parts: Map<string, THREE.BufferGeometry> }
const packs = new Map<string, Pack>();
/** Changes when the shapes are made again, so nobody keeps an old file. */ const MADE = 8;
const V = 12;
/** Lets the page draw and listen, then carries on (a timer would wait at least 4 ms each time). */
const breath = () => new Promise<void>((go) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); go(); }; c.port2.postMessage(0); });
/** Unpacks a file a few milliseconds at a time: in one go it held a phone up for a third of a second. */
async function fill(p: Pack, buf: ArrayBuffer) {
  let t0 = performance.now();
  const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as Record<string, number[]>, base = 4 + n;
  for (const k of Object.keys(head)) {
    if (performance.now() - t0 > 5) { await breath(); t0 = performance.now(); }
    const [at, nv, ni, lx, ly, lz, sx, sy, sz] = head[k], a = new Uint8Array(buf, base + at, nv * V), pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 4), col = new Float32Array(nv * 3);
    // Saved column by column, each number as the step from the one before: that is what makes the file small.
    const q = [0, 0, 0, 0, 0, 0, 0, 0, 0]; for (let i = 0; i < nv; i++) { for (let j = 0; j < 3; j++) { q[j] = (q[j] + a[j * 2 * nv + i] + a[(j * 2 + 1) * nv + i] * 256) & 65535; q[3 + j] = (q[3 + j] + a[(6 + j) * nv + i]) & 255; q[6 + j] = (q[6 + j] + a[(9 + j) * nv + i]) & 255; nor[i * 4 + j] = (q[3 + j] << 24) >> 24; col[i * 3 + j] = LIN[q[6 + j]]; } pos[i * 3] = lx + (q[0] / 4095) * sx; pos[i * 3 + 1] = ly + (q[1] / 4095) * sy; pos[i * 3 + 2] = lz + (q[2] / 4095) * sz; }
    const b = new Uint8Array(buf, base + at + nv * V, ni * 2), idx = new Uint16Array(ni); let u = 0; for (let i = 0; i < ni; i++) { u = (u + b[i] + b[ni + i] * 256) & 65535; idx[i] = u; }
    const g = part(p, k); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 4, true)); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere(); g.computeBoundingBox();
    const wa = head[k][9]; if (wa !== undefined) { /* it bends: each point follows two joints */ const d = new Uint8Array(buf, base + wa, nv * 3), si = new Uint8Array(nv * 4), sw = new Uint8Array(nv * 4), c = [0, 0, 0]; for (let i = 0; i < nv; i++) { for (let j = 0; j < 3; j++) c[j] = (c[j] + d[j * nv + i]) & 255; si[i * 4] = c[0]; si[i * 4 + 1] = c[1]; sw[i * 4] = 255 - c[2]; sw[i * 4 + 1] = c[2]; } g.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4, true)); }
  }
  p.ready = true;
}
const LIN = Float32Array.from({ length: 256 }, (_, i) => Math.pow(i / 255, 2.2));
function part(p: Pack, name: string) { let g = p.parts.get(name); if (!g) { g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(9, 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Int8Array(12), 4, true)); g.setAttribute("color", new THREE.Float32BufferAttribute(9, 3)); g.setIndex([0, 1, 2]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1); g.name = name; g.dispose = () => {}; p.parts.set(name, g); } return g; }
/** Small where the browser can unpack it (all since 2023), plain otherwise. */
/** Has a file waiting on the phone before it is asked for (it is not unpacked until then, so nothing stutters). */ export const soon = (f: string) => { const file = neat(f); if (!packs.has(file) && typeof DecompressionStream !== "undefined") void fetch(`/mb/art/${file}.gz.bin?v=${MADE}`, { priority: "low" } as RequestInit).then((r) => r.blob()).catch(() => 0); };
async function get(f: string) { const file = neat(f), url = `/mb/art/${file}`; if (typeof DecompressionStream !== "undefined") { const r = await fetch(`${url}.gz.bin?v=${MADE}`); if (!r.ok || !r.body) throw new Error(String(r.status)); return new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(); } const r = await fetch(`${url}.bin?v=${MADE}`); if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }
function pack(file: string) {
  let p = packs.get(file); if (p) return p; const q: Pack = (p = { ready: false, tries: 0, t: performance.now(), parts: new Map() }); packs.set(file, q); if (typeof window === "undefined") return q;
  const go = () => { get(file).then((b) => fill(q, b)).catch(() => { if (++q.tries < 12) setTimeout(go, Math.min(4000, 300 * q.tries)); }); }; go(); return q;
}
/** This file is here (asks for it if nobody has). */ export const got = (file: string) => pack(file).ready;
/** A sculpted shape out of one of the files. */ export const sculpted = (file: string, name: string) => part(pack(file), name);
/** The same shape as a loose copy: three corners to a triangle, free to be moved, coloured and joined to others. Only once `carved()`. */
export function loose(file: string, name: string) { const g = part(pack(file), name), i = g.index!, o = new THREE.BufferGeometry(); o.name = name; for (const k of ["position", "normal", "color"]) { const a = g.attributes[k] as THREE.BufferAttribute, f = new Float32Array(i.count * 3); for (let n = 0; n < i.count; n++) { const v = i.getX(n); f[n * 3] = a.getX(v); f[n * 3 + 1] = a.getY(v); f[n * 3 + 2] = a.getZ(v); } o.setAttribute(k, new THREE.BufferAttribute(f, 3)); } return o; }
/** Everything asked for has arrived (or has had a very long time to). */ export const carved = () => { for (const p of Array.from(packs.values())) if (!p.ready && performance.now() - p.t < 25000) return false; return true; };

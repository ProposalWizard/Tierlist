/** THE RIVALS: bases laid out by hand. Each has one way in that is much better than the rest, and one that is a trap. */
import type { Kind } from "./data";
import type { Base, Placed } from "./raid";
const put = (kind: Kind, x: number, y: number, level = 1): Placed => ({ kind, level, x, y });
/** A run of hoardings round a square, both ends counted, with squares left out. */
const ring = (x0: number, y0: number, x1: number, y1: number, level = 1, gaps: [number, number][] = []): Placed[] => { const out: Placed[] = [], ok = (x: number, y: number) => !gaps.some(([a, b]) => a === x && b === y); for (let x = x0; x <= x1; x++) { if (ok(x, y0)) out.push(put("wall", x, y0, level)); if (ok(x, y1)) out.push(put("wall", x, y1, level)); } for (let y = y0 + 1; y < y1; y++) { if (ok(x0, y)) out.push(put("wall", x0, y, level)); if (ok(x1, y)) out.push(put("wall", x1, y, level)); } return out; };
const line = (x0: number, y0: number, x1: number, y1: number, level = 1): Placed[] => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); return Array.from({ length: n + 1 }, (_, i) => put("wall", Math.round(x0 + ((x1 - x0) * i) / (n || 1)), Math.round(y0 + ((y1 - y0) * i) / (n || 1)), level)); };
const once = (all: Placed[]) => { const s = new Set<string>(); return all.filter((p) => { if (p.kind !== "wall") return true; const k = `${p.x},${p.y}`; if (s.has(k)) return false; s.add(k); return true; }); };

export interface Foe extends Base { /** what they wear */ kit: [string, string]; cups: number }
export const FOES: Foe[] = [
  { name: "Mudlark Athletic", seed: 3, kit: ["#2f6fb5", "#f4ead2"], cups: 0, cash: 420, talent: 320, things: once([
    put("stadium", 16, 16), put("cannon", 11, 19), put("tower", 26, 15), put("turnstile", 9, 12), put("office", 26, 21), put("scout", 17, 28), put("training", 18, 9), put("changing", 9, 25), put("academy", 23, 27),
    ...line(14, 14, 14, 26), ...line(14, 26, 20, 26), ...line(15, 14, 19, 14),
  ]) },
  { name: "Saltmarsh Rovers", seed: 11, kit: ["#2f6fb5", "#f4ead2"], cups: 60, cash: 900, talent: 800, things: once([
    put("stadium", 16, 16, 2), put("cannon", 12, 17, 2), put("cannon", 25, 22, 1), put("tower", 19, 13, 2), put("lobber", 18, 25, 1), put("sprinkler", 26, 18, 1), put("keeper", 12, 22, 1), put("tackle", 25, 14, 1), put("range", 30, 25, 1),
    put("office", 13, 12, 2), put("academy", 23, 26, 2), put("turnstile", 6, 15, 2), put("turnstile", 7, 27, 1), put("scout", 32, 12, 2), put("scout", 17, 32, 1), put("training", 18, 5, 2), put("changing", 31, 31, 2), put("hut", 7, 8), put("hut", 33, 20),
    ...ring(10, 10, 29, 30, 2), ...line(15, 16, 15, 24, 2), ...line(11, 21, 14, 21, 2), ...line(24, 16, 24, 24, 2), ...line(16, 24, 23, 24, 2),
    put("flag", 22, 31), put("flag", 8, 20),
  ]) },
  { name: "Kingsway", seed: 23, kit: ["#2f6fb5", "#f4ead2"], cups: 140, cash: 2200, talent: 1900, things: once([
    put("stadium", 16, 16, 3), put("cannon", 12, 12, 2), put("cannon", 26, 25, 3), put("cannon", 12, 25, 2), put("tower", 19, 13, 2), put("tower", 26, 20, 3), put("lobber", 25, 12, 2), put("sprinkler", 13, 19, 2), put("sprinkler", 20, 25, 2), put("keeper", 22, 30, 2), put("tackle", 30, 16, 2), put("range", 6, 12, 2),
    put("office", 16, 28, 3), put("office", 30, 21, 2), put("academy", 22, 12, 3), put("academy", 7, 22, 2), put("turnstile", 4, 17, 3), put("turnstile", 34, 26, 2), put("scout", 33, 9, 3), put("scout", 9, 33, 2), put("training", 17, 4, 3), put("changing", 30, 32, 2), put("changing", 3, 27, 2), put("hut", 26, 6), put("hut", 12, 6), put("hut", 36, 15),
    ...ring(11, 11, 29, 29, 3), ...line(15, 15, 24, 15, 3), ...line(15, 24, 24, 24, 3), ...line(15, 15, 15, 24, 3), ...line(24, 15, 24, 24, 3), ...line(12, 17, 14, 17, 3), ...line(25, 18, 28, 18, 3), ...line(19, 25, 19, 28, 3),
    put("flag", 20, 31), put("flag", 9, 19), put("flag", 31, 24),
  ]) },
];
/** Do any two things stand on the same square? (the tests ask) */
export const clashes = (b: Base, size: (k: Kind) => number): string[] => { const s = new Map<string, string>(), bad: string[] = []; for (const p of b.things) for (let y = 0; y < size(p.kind); y++) for (let x = 0; x < size(p.kind); x++) { const k = `${p.x + x},${p.y + y}`; if (s.has(k)) bad.push(`${p.kind} on ${s.get(k)} at ${k}`); s.set(k, p.kind); } return bad; };

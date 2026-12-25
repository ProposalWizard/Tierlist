/** Notes on a picture: what a drawing is made of, and the words for where a note is. Pure. */
import { clip } from "./time";

/** Colours that can be seen on grass, crowds and kits. */
export const INKS = ["red", "yellow", "blue", "white"] as const;
export type Ink = (typeof INKS)[number];
export const SHAPES = ["pen", "box", "arrow"] as const;
/** Places on the picture run from 0 to 1, left to right and top to bottom, so a drawing fits the picture at any size. */
export interface Shape { k: (typeof SHAPES)[number]; c: Ink; p: [number, number][] }
export interface Drawing { shapes: Shape[] }
export const MOST_SHAPES = 40, MOST_POINTS = 500;

/** A drawing from anywhere, checked. Null when there is nothing in it that can be drawn. */
export function readDrawing(d: unknown): Drawing | null {
  const list = d && typeof d === "object" && Array.isArray((d as Drawing).shapes) ? (d as { shapes: unknown[] }).shapes : null; if (!list) return null;
  const at = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? Math.round(Math.max(0, Math.min(1, v)) * 1e4) / 1e4 : null), out: Shape[] = [];
  for (const x of list.slice(0, MOST_SHAPES) as Partial<Shape>[]) {
    if (!x || !SHAPES.includes(x.k as never) || !Array.isArray(x.p)) continue;
    const p = x.p.slice(0, MOST_POINTS).map((q) => (Array.isArray(q) ? [at(q[0]), at(q[1])] : [null, null])).filter((q): q is [number, number] => q[0] !== null && q[1] !== null);
    if (p.length >= 2) out.push({ k: x.k!, c: INKS.includes(x.c as never) ? x.c! : "red", p: x.k === "pen" ? p : [p[0]!, p[p.length - 1]!] });
  }
  return out.length ? { shapes: out } : null;
}
/** A line drawn by hand has far more points than it needs. Keeps the ones that bend it. */
export function thin(p: [number, number][], slack = 0.0022): [number, number][] {
  if (p.length < 3) return p; const [a, b] = [p[0]!, p[p.length - 1]!], dx = b[0] - a[0], dy = b[1] - a[1], long = Math.hypot(dx, dy); let far = 0, at = 0;
  for (let i = 1; i < p.length - 1; i++) { const q = p[i]!, off = long ? Math.abs(dy * (q[0] - a[0]) - dx * (q[1] - a[1])) / long : Math.hypot(q[0] - a[0], q[1] - a[1]); if (off > far) { far = off; at = i; } }
  return far <= slack ? [a, b] : [...thin(p.slice(0, at + 1), slack).slice(0, -1), ...thin(p.slice(at), slack)];
}

/** "top left", "right", "middle" */
export function spot(x: number, y: number): string { const v = y < 1 / 3 ? "top" : y > 2 / 3 ? "bottom" : "", h = x < 1 / 3 ? "left" : x > 2 / 3 ? "right" : ""; return [v, h].filter(Boolean).join(" ") || "middle"; }
/** What is marked on the picture, for someone (or a Claude) who can't see it: "box, top left; arrow to the middle". */
export function markWords(n: { x: number | null; y: number | null; drawing: unknown }): string | null {
  const said: string[] = []; if (n.x != null && n.y != null) said.push(`point, ${spot(n.x, n.y)}`);
  for (const s of readDrawing(n.drawing)?.shapes ?? []) { const xs = s.p.map((q) => q[0]), ys = s.p.map((q) => q[1]), end = s.p[s.p.length - 1]!; said.push(s.k === "arrow" ? `arrow to the ${spot(end[0], end[1])}` : `${s.k === "box" ? "box" : "drawing"}, ${spot((Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2)}`); }
  return said.length ? [...new Set(said)].slice(0, 4).join("; ") : null;
}

interface Said { atS: number | null; toS: number | null; page?: number | null; x: number | null; y: number | null; drawing: unknown; text: string; answers?: { text: string; by: string }[] }
/** "0:03.2", "0:03.2 to 0:05.0", "Picture 2" or "The whole video" */
export function momentWords(n: Pick<Said, "atS" | "toS" | "page">, still = false): string { return still ? (n.page != null ? `Picture ${n.page + 1}` : "All of it") : n.atS == null ? "The whole video" : n.toS != null && n.toS > n.atS ? `${clip(n.atS, true)} to ${clip(n.toS, true)}` : clip(n.atS, true); }
/** The open notes as a numbered list to paste anywhere: when, where on the picture, what to change. */
export function fixList(notes: readonly Said[], name: (id: string) => string, still = false): string {
  return notes.map((n, i) => { const m = markWords(n), words = n.text.trim().replace(/\s*\n\s*/g, " / "); return [`${i + 1}. ${momentWords(n, still)}${m ? ` (${m})` : ""}: ${words}`, ...(n.answers ?? []).map((a) => `   ${name(a.by)} answered: ${a.text.trim().replace(/\s*\n\s*/g, " / ")}`)].join("\n"); }).join("\n");
}

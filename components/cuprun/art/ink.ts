/** The inks of the Saturday Pink, and the few shapes every drawing is made of. All drawings are strings of SVG. */
import type { Kind } from "@/lib/cuprun/cards";
export const INK = { paper: "#f1b59d", deep: "#e59a7e", ink: "#1c1613", white: "#f7f0e6", red: "#c8281c", blue: "#1c5590", gold: "#eda81c", green: "#1f6e48", sky: "#8fc3d6", brown: "#7a4426" } as const;
/** Each action's own ink: the card's colour, and what prints well on top of it. */
export const KIND_INK: Record<Kind, { bg: string; on: string; back: string }> = { pass: { bg: "#1c5590", on: "#f7f0e6", back: "#3d7ab8" }, dribble: { bg: "#eda81c", on: "#1c1613", back: "#f7c751" }, cross: { bg: "#1f6e48", on: "#f7f0e6", back: "#3a9366" }, shot: { bg: "#c8281c", on: "#f7f0e6", back: "#e25540" } };
export type P = [number, number];
const f = (n: number) => +n.toFixed(1);
/** A limb: thick at one end, thinner at the other, round at both. */
export function limb(a: P, b: P, wa: number, wb: number, fill: string, more = ""): string { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, A = wa / 2, B = wb / 2; return `<path d="M${f(a[0] + nx * A)} ${f(a[1] + ny * A)}L${f(b[0] + nx * B)} ${f(b[1] + ny * B)}A${B} ${B} 0 0 0 ${f(b[0] - nx * B)} ${f(b[1] - ny * B)}L${f(a[0] - nx * A)} ${f(a[1] - ny * A)}A${A} ${A} 0 0 0 ${f(a[0] + nx * A)} ${f(a[1] + ny * A)}Z" fill="${fill}"${more}/>`; }
export const path = (d: string, fill: string, more = "") => `<path d="${d}" fill="${fill}" ${more}/>`;
export const line = (d: string, stroke: string, w: number, more = "") => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
export const dot = (x: number, y: number, r: number, fill: string, more = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
/** An old laced ball: panels, not a pattern of hexagons. */
export const ball = (x: number, y: number, r: number) => `<g transform="translate(${x} ${y}) scale(${r / 10})"><circle r="10" fill="#f7f0e6"/><path d="M0-3.600 3.600-.900 2.200 3.300-2.200 3.300-3.600-.900ZM0-10 2.900-7.500 0-5.500-2.900-7.500ZM9.500-3 8.300.400 5.500-1.500 6.600-5ZM5.900 8.100 2.700 6.900 4.600 4.300 7.600 5ZM-5.900 8.100-2.700 6.900-4.600 4.300-7.600 5ZM-9.500-3-8.300.400-5.500-1.500-6.600-5Z" fill="#1c1613"/><path d="M0 10A10 10 0 0 0 10 0C8 5 4 7 0 7-4 7-7 5-9 3A10 10 0 0 0 0 10Z" fill="#1c1613" opacity=".22"/><circle r="9.500" fill="none" stroke="#1c1613" stroke-width="1.100"/></g>`;
export const rays = (cx: number, cy: number, n: number, c: string, r = 200) => { let d = ""; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = a + Math.PI / n; d += `M${cx} ${cy}L${f(cx + Math.cos(a) * r)} ${f(cy + Math.sin(a) * r)}L${f(cx + Math.cos(b) * r)} ${f(cy + Math.sin(b) * r)}Z`; } return `<path d="${d}" fill="${c}"/>`; };
let made = 0; export const uid = () => `cr${++made}`;

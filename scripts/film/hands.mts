/**
 * HANDS FOR THE FILMER: tap a button, find where a spot on the pitch is on the glass, take a kick with real touches.
 * Shared by the scene scripts that play the real match engine (scenes/drills.mts, scenes/relgames.mts).
 */
import type { Page } from "playwright";
import { vStep } from "./vclock.mjs";

/** Tap the last button on the screen whose words (or label) match. Gives back its words, or "" when there is none. */
export const tap = (p: Page, re: string) => p.evaluate((src) => {
  const all = [...document.querySelectorAll<HTMLElement>("button,a,[role=button]")].filter((e) => new RegExp(src, "i").test((e.innerText || e.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ")) && !(e as HTMLButtonElement).disabled && e.getClientRects().length);
  const q = all.pop(); q?.click(); return q ? (q.innerText || q.getAttribute("aria-label") || "").replace(/\s+/g, " ").slice(0, 60) : "";
}, re);

/** The picture's own map from pitch metres to the glass, from four spots it tells us. */
export type Pt = { x: number; y: number; cx: number; cy: number };
export function pitchToGlass(pts: Pt[]) {
  const A: number[][] = [], b: number[] = [];
  for (const q of pts) { A.push([q.x, q.y, 1, 0, 0, 0, -q.cx * q.x, -q.cx * q.y]); b.push(q.cx); A.push([0, 0, 0, q.x, q.y, 1, -q.cy * q.x, -q.cy * q.y]); b.push(q.cy); }
  const n = 8;
  for (let i = 0; i < n; i++) { let m = i; for (let r = i; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[m][i])) m = r; [A[i], A[m]] = [A[m], A[i]]; [b[i], b[m]] = [b[m], b[i]]; for (let r = 0; r < n; r++) if (r !== i) { const f = A[r][i] / A[i][i]; for (let c = i; c < n; c++) A[r][c] -= f * A[i][c]; b[r] -= f * b[i]; } }
  const h = b.map((v, i) => v / A[i][i]);
  return (x: number, y: number) => { const w = h[6] * x + h[7] * y + 1; return { x: (h[0] * x + h[1] * y + h[2]) / w, y: (h[3] * x + h[4] * y + h[5]) / w }; };
}

export const matchPhase = (p: Page) => p.evaluate(() => (window as unknown as { __starMatch?: { phase(): string } }).__starMatch?.phase?.() ?? null);
/** Drag back from the ball so it goes along `dir` (pitch) as hard as `power`, then strike it at (cx, cy). */
export async function kick(p: Page, aim: { from: { x: number; y: number }; to: { x: number; y: number } }, power: number, cx: number, cy: number) {
  const n = Math.hypot(aim.to.x - aim.from.x, aim.to.y - aim.from.y) || 1, ux = (aim.to.x - aim.from.x) / n, uy = (aim.to.y - aim.from.y) / n;
  const pw = (d: number) => p.evaluate(([x, y]) => (window as unknown as { __starMatch: { power(a: number, b: number): number } }).__starMatch.power(x, y), [ux * d, uy * d]);
  let lo = 4, hi = 330; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if ((await pw(m)) < power) lo = m; else hi = m; }
  const L = Math.min(hi, (836 - aim.from.y) / Math.max(0.05, uy));
  await p.mouse.move(aim.from.x, aim.from.y); await p.mouse.down(); await vStep(p, 2);
  for (let i = 1; i <= 14; i++) { const e = 1 - (1 - i / 14) ** 2; await p.mouse.move(aim.from.x + ux * L * e, aim.from.y + uy * L * e); await vStep(p, 1); }
  await vStep(p, 7); await p.mouse.up();
  const ball = p.locator('div.cursor-pointer[style*="aspect-ratio"]').first();
  // (a free kick has its run-up first: about three seconds)
  for (let i = 0; i < 180 && !(await ball.count()); i++) await vStep(p, 1);
  if (!(await ball.count())) return false;
  await vStep(p, 14); const q = (await ball.boundingBox())!, r = q.width / 2;
  await p.mouse.click(q.x + r + cx * r, q.y + r + cy * r);
  return true;
}

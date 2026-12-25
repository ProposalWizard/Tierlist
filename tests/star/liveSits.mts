/**
 * LIVE MATCH: the 16 situations, played through the real session (no picture) by
 * a simple robot and by someone who does nothing. Each must build, resolve in
 * time, be winnable, and reward playing over standing still.
 *   npx tsx tests/star/liveSits.mts [tries] [from] [to]
 */
import { CX, clamp, goalY, hyp, openXg, U, type State } from "../../lib/star/live/base";
import { Session } from "../../lib/star/live/session";
import { SITS } from "../../lib/star/live/situations";
import type { LiveView } from "../../lib/star/live/view";

export const noView = () => ({ draw() {}, ground: () => null, goal: () => null, net() {}, screen: () => ({ x: 0, y: 0, off: true }), cheer() {}, size: () => ({ w: 390, h: 844 }), loop() {}, info: () => ({ calls: 0, tris: 0, tier: "", rung: "", ratio: 1 }), dispose() {} }) as unknown as LiveView;
/** Push the stick towards (x, y) on the pitch: what a thumb does. */
function steer(s: Session, x: number, y: number, full = false) { const y0 = s.S.men[s.S.you], dx = x - y0.x, dy = y - y0.y, d = hyp(dx, dy), h = s.cam.heading; if (d < 0.4) { s.stick = { x: 0, y: 0 }; return; } const wx = dx / d, wy = dy / d, m = full ? 1 : Math.min(1, d / 1.5); s.stick = { x: (-Math.sin(h) * wx + Math.cos(h) * wy) * m, y: -(Math.cos(h) * wx + Math.sin(h) * wy) * m }; s.sprint = d > 4; }
export interface Mind { wait: number; react?: number; side?: number }
/** An average player with the real buttons: runs at goal, shoots when it's on, passes when closed down, answers most tackles, presses when it's lost. */
export function robot(s: Session, m: Mind, dt: number) {
  const S = s.S as State, y = S.men[S.you], b = S.ball, gy = goalY(0), tap = (k: "pass" | "through" | "skill") => { s.press(k, true); s.press(k, false); }; m.wait -= dt; if (S.adv) { s.foul(!S.adv.box); return; }
  const foe = S.men.filter((q) => !q.off && q.team === 1 && !q.keeper).reduce((a, q) => Math.min(a, hyp(q.x - y.x, q.y - y.y)), 99), gd = hyp(CX - y.x, gy - y.y), o = S.owner >= 0 ? S.men[S.owner] : null, theirs = o ? o.team === 1 : S.lastTeam === 1 && !S.pass;
  if (S.phase !== "play" || !theirs) s.press("pass", false);
  if (!s.charge) s.press("shoot", false);
  if (s.charge) { const want = 0.42 + clamp(gd / 60, 0, 0.35); if (s.charge.t > want) s.press("shoot", false); if (S.owner === S.you) steer(s, CX, gy); return; }
  if (S.phase === "dead" && S.restart?.taker === S.you) { s.stick = { x: 0, y: 0 }; if (S.restart.ready && m.wait < 0) { m.wait = 1; if (S.restart.kind === "penalty" || S.restart.direct && gd < 30 || S.restart.kind === "corner") s.press("shoot", true); else tap("pass"); } return; }
  if (S.phase !== "play") return;
  if (S.owner === S.you) {
    if (S.lunge) { m.react = (m.react ?? 0) + dt; m.side ??= Math.random() < 0.5 ? 1 : -1; const q = S.men[S.lunge.by], a = Math.atan2(q.y - y.y, q.x - y.x) + m.side * 1.1; if (m.react > 0.24) { steer(s, y.x + Math.cos(a) * 6, y.y + Math.sin(a) * 6, true); if (m.react > 0.3 && m.wait < 0.2) { m.wait = 0.5; if (Math.random() < 0.7) tap("skill"); } return; } } else { m.react = 0; m.side = undefined; }
    if (m.wait < 0 && gd < 32) { const here = openXg(0, y.x, y.y); for (const [id, p] of (s as unknown as { open: Map<number, number> }).open) { const c = S.men[id]; if (p > 0.6 && openXg(0, c.x, c.y) > Math.max(0.09, here * 1.5)) { m.wait = 0.7; steer(s, c.x, c.y); if (Math.random() < 0.6) { const w = Math.atan2(c.y - y.y, c.x - y.x); S.ctl.mx = Math.cos(w); S.ctl.my = Math.sin(w); tap("pass"); return; } break; } } }
    if (m.wait < 0 && gd < 20 && Math.abs(y.x - CX) < 14) { m.wait = 0.9; s.press("shoot", true); return; }
    if (m.wait < 0 && foe < 2.6) { m.wait = 0.8; let best = 0.3, q: (typeof y) | null = null; for (const [id, p] of (s as unknown as { open: Map<number, number> }).open) { const c = S.men[id], v = p + (y.y - c.y) * 0.008; if (v > best) { best = v; q = c; } } if (q) { const w = Math.atan2(q.y - y.y, q.x - y.x); S.ctl.mx = Math.cos(w); S.ctl.my = Math.sin(w); steer(s, q.x, q.y); if (Math.random() < 0.75) tap(q.y < y.y - 6 && Math.random() < 0.4 ? "through" : "pass"); } return; }
    steer(s, lerp2(y.x, CX, 0.5), gy + 8); return;
  }
  if (S.pass?.to === S.you) { steer(s, S.pass.x, S.pass.y); return; }
  if (theirs) { const d = hyp(b.x - y.x, b.y - y.y); if (d < 30) { s.press("pass", true); steer(s, b.x, b.y); if (m.wait < 0 && d < 2.2) { m.wait = 0.6; tap("skill"); } } else { s.press("pass", false); steer(s, CX + (y.x - CX) * 0.7, clamp(b.y - 18, 20, 70)); } return; }
  if (!o && !S.pass) { steer(s, b.x + b.vx * 0.4, b.y + b.vy * 0.4); return; }
  const ahead = clamp(b.y - (S.practice ? 22 : 15), gy + 9, 95); steer(s, clamp(b.x + (y.x > b.x ? 1 : -1) * 9, 14, 54), ahead); if (m.wait < 0 && foe > 2.5) { m.wait = 2; tap("pass"); }
}
const lerp2 = (a: number, b: number, k: number) => a + (b - a) * k;

if (process.argv[1]?.includes("liveSits")) {
  let seed = 7; Math.random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const N = Number(process.argv[2] ?? 24), from = Number(process.argv[3] ?? 0), to = Number(process.argv[4] ?? 16); let bad = 0;
  for (const sit of SITS.slice(from, to)) {
    const res = [0, 0], secs = [0, 0], why: Record<string, number> = {};
    for (const who of [0, 1]) for (let i = 0; i < N; i++) {
      const s = new Session({ mode: "practice", style: (["striker", "winger", "playmaker"] as const)[i % 3], name: "You", level: 1, rain: 0, seed: 100 + i * 17, cam: "close", sit: sit.id }); s.view = noView(); let v: { won: boolean; text: string } | null = null, t = 0; const m: Mind = { wait: 0.3 }; s.onHud = (h) => { v ??= h.verdict; };
      while (!v && t < 40) { if (who === 0) robot(s, m, 1 / 60); s.frame(1 / 60); t += 1 / 60; for (const q of s.S.men) if (!Number.isFinite(q.x + q.y + q.vx)) throw new Error(`${sit.id}: a man went missing`); }
      if (!v) { bad++; console.log(`  ${sit.id} never ended (seed ${i})`); continue; } if ((v as { won: boolean }).won) res[who]++; secs[who] += t; if (who === 0) why[(v as { text: string }).text] = (why[(v as { text: string }).text] ?? 0) + 1;
    }
    console.log(`${sit.id.padEnd(13)} robot ${Math.round(res[0] / N * 100)}%  idle ${Math.round(res[1] / N * 100)}%  ${(secs[0] / N).toFixed(1)}s  ${Object.entries(why).map(([a, b]) => `${a}:${b}`).join(", ")}`);
  }
  if (bad) { console.error(`${bad} never ended`); process.exit(1); }
}

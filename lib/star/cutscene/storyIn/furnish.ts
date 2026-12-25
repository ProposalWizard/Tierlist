/* eslint-disable @typescript-eslint/no-explicit-any */
/** Things more than one of the story's inside places has: a hand-held thing left lying about, a telly with the match on. */
import type { PropSpec } from "../types";
import { rng } from "../math";
import { canvas } from "../storyMesh";
import { buildStoryProp } from "../storyProps";
import { SANS, rect, type P3, type Room } from "./room";

/** One of the story's own things (storyProps.ts), lying where nobody picks it up. */
export function leave(r: Room, kind: string, at: P3, yaw = 0, state?: string, more: Partial<PropSpec> = {}) {
  const p = buildStoryProp(r.T, r.kit, { id: `set-${kind}`, kind, state, ...more } as PropSpec, { club: "Kingsmoor City", player: "Jamie Rook", surname: "ROOK", manager: "Vic", number: 39, rows: [], shirt: r.o.shirt, trim: r.o.trim });
  if (!p) return null;
  p.group.position.set(...at); p.group.rotation.y = (yaw * Math.PI) / 180; p.group.traverse((x: any) => { x.castShadow = false; }); r.G.add(p.group); r.own(p as never); r.on((t) => p.update?.(t));
  return p.group;
}

/**
 * The match on a telly: a small picture drawn about seven times a second. `score` is the bug in its corner. Returns the
 * screen; its light flickers through `light` (0.75..1.15, slowly, as cameras cut).
 */
export function telly(r: Room, at: P3, w: number, h: number, yaw: number, o: { a?: string; b?: string; home?: string; away?: string; score?: string; clock?: number; close?: boolean } = {}) {
  const W = 256, H = Math.round((256 * h) / w), c = canvas(W, H), g = c.getContext("2d")!, tex = r.tex(c), T = r.T, R = rng(17), men = Array.from({ length: 16 }, (_, i) => [R.next(), R.next(), i % 2, R.next() * 6]);
  const crowd = canvas(W, 40), k = crowd.getContext("2d")!; rect(k, "#26222c", 0, 0, W, 40); for (let i = 0; i < 900; i++) rect(k, [o.home ?? "#c3272f", "#d8c9b0", "#3a3644", "#8a4a3e", "#e6e2da"][i % 5], R.next() * W, R.next() * 40, 1.6, 2.2);
  let last = -1; const paintAt = (t: number) => {
    const shot = Math.floor(t / 7) % 3, pan = Math.sin(t * 0.33) * 40; rect(g, "#3f7a3a", 0, 0, W, H); for (let i = -1; i < 9; i++) if (i % 2) rect(g, "rgba(255,255,255,0.055)", i * 34 - pan * 0.8, 30, 34, H);
    if (shot === 2) { rect(g, "#2a2430", 0, 0, W, H); g.globalAlpha = 0.55; g.drawImage(crowd, 0, 0, 120, 40, -pan, 0, W * 1.6, H); g.globalAlpha = 1; g.fillStyle = "#c98f6c"; g.beginPath(); g.ellipse(W * 0.5 + pan * 0.3, H * 0.46, 22, 29, 0, 0, 7); g.fill(); g.fillStyle = "#b4531c"; g.beginPath(); g.ellipse(W * 0.5 + pan * 0.3, H * 0.29, 25, 15, 0, 0, 7); g.fill(); g.fillStyle = o.home ?? "#c3272f"; g.beginPath(); g.ellipse(W * 0.5 + pan * 0.3, H * 1.02, 62, 48, 0, 0, 7); g.fill(); }
    else { g.drawImage(crowd, -pan * 0.2 - 10, 0, W + 40, 32); g.strokeStyle = "rgba(255,255,255,0.75)"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, 36); g.lineTo(W, 36); g.moveTo(W * 0.55 - pan, 36); g.lineTo(W * 0.42 - pan, H); g.stroke(); const s = shot ? 1.7 : 1; for (const [x, y, side, p] of men) { const px = ((x * 1.5 + 0.06 * Math.sin(t * 0.7 + p)) % 1.5) * W - pan - 40, py = 44 + y * (H - 58) + 4 * Math.sin(t * 0.9 + p); rect(g, "rgba(0,0,0,0.25)", px - 3 * s, py + 7 * s, 8 * s, 2 * s); rect(g, side ? o.home ?? "#c3272f" : o.away ?? "#eeece6", px - 2 * s, py - 4 * s, 4 * s, 6 * s); rect(g, "#1f2024", px - 2 * s, py + 2 * s, 4 * s, 5 * s); rect(g, "#c98f6c", px - 1.3 * s, py - 7 * s, 2.6 * s, 3 * s); } g.fillStyle = "#fff"; g.beginPath(); g.arc(W * (0.5 + 0.2 * Math.sin(t * 0.8)), H * 0.62 + 12 * Math.sin(t * 1.3), 1.8 * s, 0, 7); g.fill(); }
    rect(g, "rgba(16,18,28,0.88)", 10, 9, 92, 17); rect(g, o.home ?? "#c3272f", 10, 9, 4, 17); g.fillStyle = "#fff"; g.font = `800 12px ${SANS}`; g.textAlign = "left"; g.fillText(`${o.a ?? "STA"} ${o.score ?? "3-0"} ${o.b ?? "DUN"}`, 19, 22, 78);
    tex.needsUpdate = true;
  };
  const P = r.parts(true); P.add(new T.PlaneGeometry(w, h), "#ffffff", { at, rot: [0, yaw, 0] }); const me = r.flat(P, { map: tex, pass: true, name: "telly" }); let light = 1;
  r.on((t) => { const f = Math.floor(t * 7); if (f === last) return; last = f; paintAt(f / 7); light = 0.95 + 0.14 * Math.sin(f * 0.21) + (Math.floor(t / 7) % 3 === 2 ? -0.16 : 0.03); me.material.color.setScalar(1.12); });
  return { mesh: me, light: () => light };
}

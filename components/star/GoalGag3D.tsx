"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * HIGHLIGHTS GAGS (v2) — short comedy inserts between the goals, in the same
 * look H stadium and with the same people and clips as the goal recreation:
 *
 *   gag "bench":  the No.2 on the bench slides off it onto the grass; the man
 *                 next to him points.
 *   gag "slip":   a player sprints, his feet go, he lands on his side, gets up.
 *   gag "boss":   the manager (stylised: a dark suit, no real face) on the
 *                 touchline, talking with his hands (the line is added in the edit).
 *
 * Clips: mocap seated_idle / seated_talk / get_up_side / point / talk / idle
 * (public/star/anims3d). The bodies run on play3d; for the gag men the pose is
 * set each frame from the script (a cross-fade of two clips at given times),
 * in the rig hook, after play3d animates and before it draws.
 * Filmed frame by frame (window.__frameStep). Test page: /star-goal-recreate2-dev?gag=bench
 */
import { useEffect, useRef, useState } from "react";
import { toThree } from "@/lib/star/three3d/proClubsCam";
import type { RecreateMatch } from "@/lib/star/goalRecreate/plan";
import { SAMPLE_MATCH } from "@/lib/star/goalRecreate/sample";

const CX = 34;
const STEP = 1 / 60;
type P = { x: number; y: number; z: number };
export type Gag = "bench" | "slip" | "boss";
export const GAG_LEN: Record<Gag, number> = { bench: 3.0, slip: 2.6, boss: 2.8 };

function readMatch(): RecreateMatch {
  const w = window as any;
  if (w.__goalRecreate) return w.__goalRecreate as RecreateMatch;
  const g = new URLSearchParams(location.search).get("g");
  if (g) { try { return JSON.parse(decodeURIComponent(escape(atob(g.replace(/-/g, "+").replace(/_/g, "/"))))); } catch { /* sample */ } }
  return SAMPLE_MATCH;
}

const sm = (a: number, b: number, t: number) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };

export default function GoalGag3D({ gag }: { gag: Gag }) {
  const box = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState("loading");
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let dead = false;
    let dispose: (() => void) | null = null;
    const w = window as any;
    const match = readMatch();
    // the gags are about Manchester United (Harry's brief); any other match: the home side
    const utdHome = /Manchester United/.test(match.home.name) || !/Manchester United/.test(match.away.name);
    const us = utdHome ? match.home : match.away;
    const them = utdHome ? match.away : match.home;
    const len = GAG_LEN[gag];
    let ctrl: any = null, h: any = null;
    let ready: () => void = () => {};
    const built = new Promise<void>((res) => { ready = res; });
    let filmNow = 0, stepping = false;
    const fs = {
      duration: len, byScene: false,
      async seek(t: number) {
        await built; stepping = true;
        try {
          if (t - filmNow < 1e-6) { ctrl.step(0, true); return; }
          while (t - filmNow > 1e-6) { const d = Math.min(STEP, t - filmNow); filmNow += d; ctrl.step(d, t - filmNow <= 1e-6); }
        } finally { stepping = false; }
      },
    };
    w.__frameStep = fs;
    // the moments the edit puts sound on (film seconds)
    w.__gag = { gag, len, events: gag === "bench" ? { fall: 1.0, land: 1.22 } : gag === "slip" ? { slip: 0.95, land: 1.18 } : { line: 0.55 } };

    (async () => {
      const [{ World }, { makePlayer }, { createPlay3DScene }, { play3dH }] = await Promise.all([
        import("@/lib/star/play3d/world"), import("@/lib/star/play3d/player"),
        import("@/lib/star/play3d/scene"), import("@/lib/star/style3d/real/play3dH"),
      ]);
      const skills = { overall: 80, pace: 80, power: 80, technique: 80 };
      // ── the cast and where they are ──
      type Man = { id: string; team: 0 | 1; keeper?: boolean; x: number; y: number; facing: number; move?: (t: number) => { x: number; y: number } };
      const cast: Man[] = [];
      const BX = -2.6, BY = 34; // the bench, just off the near touchline, facing the pitch (+x)
      if (gag === "bench") {
        cast.push({ id: "mate1", team: 0, x: BX, y: BY - 0.8, facing: 0 });
        cast.push({ id: "dalot", team: 0, x: BX, y: BY, facing: 0 });
        cast.push({ id: "mate2", team: 0, x: BX, y: BY + 0.8, facing: 0 });
      } else if (gag === "slip") {
        const run = (y0: number, v: number, stopAt?: number) => (t: number) => {
          if (stopAt === undefined || t < stopAt) return { x: 30, y: y0 - v * t };
          // the slide: on along the grass, slowing to a stop in 0.45 s
          const s = Math.min(0.45, t - stopAt);
          return { x: 30, y: y0 - v * stopAt - v * (s - (s * s) / 0.9) };
        };
        cast.push({ id: "slipper", team: 0, x: 30, y: 36, facing: -Math.PI / 2, move: run(36, 7, 0.95) });
        cast.push({ id: "chaser", team: 1, x: 32.6, y: 40, facing: -Math.PI / 2, move: (t) => ({ x: 32.6, y: 40 - 6.2 * Math.min(t, 1.25) - 2.5 * Math.max(0, t - 1.25) }) });
      } else {
        cast.push({ id: "boss", team: 0, keeper: true, x: -1.3, y: 36.6, facing: 0 }); // in his technical area, beside the dugout
      }
      const players = cast.map((m) => makePlayer({ id: m.id, x: m.x, y: m.y, skills, team: m.team, keeper: !!m.keeper, name: m.id, facing: m.facing } as any));
      const world = new World({ seed: 1, players, rules: { id: "gag", finished: () => false } });
      world.timeScale = 1;
      Object.assign(world.ball, { x: 60, y: 30, z: 0.11, vx: 0, vy: 0, vz: 0 });
      let tau = 0;
      const apply = (t: number) => {
        for (const m of cast) {
          const p = players.find((q) => q.id === m.id)!;
          if (m.move) {
            const a = m.move(t), b = m.move(t + 1 / 30);
            p.x = a.x; p.y = a.y; p.vx = (b.x - a.x) * 30; p.vy = (b.y - a.y) * 30;
          } else { p.x = m.x; p.y = m.y; p.vx = 0; p.vy = 0; }
          p.facing = m.facing; p.act = "none"; p.actT = 9;
        }
      };
      (world as any).advance = (dt: number) => { if (!stepping) return; tau += dt; world.t = tau; apply(tau); };
      apply(0);

      // ── poses: [clip, clip time, weight] per man, from the script ──
      type Layer = [string, number, number];
      const poseOf = (id: string, t: number): Layer[] | null => {
        if (gag === "bench") {
          if (id === "dalot") {
            const k = sm(1.0, 1.24, t);
            if (t < 1.0) return [["seated_idle", 0.4 + t, 1]];
            // off the front of the bench: the seated pose gives way to lying on his side, then he gets up
            const up = Math.max(0, t - 1.75);
            return [["seated_idle", 1.4, 1 - k], ["get_up_side", up * 0.85, k]];
          }
          if (id === "mate1") return t < 1.35 ? [["seated_talk", 0.2 + t, 1]] : [["seated_talk", 1.55, 1 - sm(1.35, 1.6, t)], ["point", (t - 1.35), sm(1.35, 1.6, t)]];
          if (id === "mate2") return [["seated_idle", 1.1 + t * 0.9, 1]];
        }
        if (gag === "slip" && id === "slipper") {
          if (t < 0.95) return null; // play3d's own run
          const k = sm(0.95, 1.18, t);
          return [["sprint", 0.3, 1 - k], ["get_up_side", Math.max(0, t - 1.6) * 0.9, k]];
        }
        if (gag === "boss" && id === "boss") return t < 0.45 ? [["idle", t, 1]] : t < 1.5 ? [["idle", 0.45, 1 - sm(0.45, 0.65, t)], ["talk", (t - 0.45) * 1.3, sm(0.45, 0.65, t)]] : [["talk", 1.37, 1 - sm(1.5, 1.75, t)], ["point", t - 1.5, sm(1.5, 1.75, t)]];
        return null;
      };
      const posePeople = () => {
        const bodies = w.__play3d?.bodies as any[] | undefined;
        if (!bodies) return;
        for (const b of bodies) {
          const L = poseOf(b.who.id, tau);
          if (!L) continue;
          const p = b.p;
          p.mixer.stopAllAction();
          for (const [clip, ct, wt] of L) {
            const a = p.actions[clip];
            if (!a || wt <= 0.001) continue;
            a.reset(); a.play(); a.setEffectiveWeight(wt);
            a.time = Math.min(ct, a.getClip().duration - 0.001);
          }
          p.mixer.update(0);
          b.state = "gag";
          // the bench: he comes off its front edge onto the grass
          if (gag === "bench" && b.who.id === "dalot") p.root.position.x = (BX - CX) + 0.55 * sm(1.0, 1.24, tau);
        }
      };

      // ── the cameras ──
      const rig = () => {
        posePeople();
        const aspect = el.clientWidth / Math.max(1, el.clientHeight);
        const tall = aspect < 0.8;
        let pos: P, look: P, fov: number;
        if (gag === "bench") {
          // from the pitch, a little to the side, at sitting-eye height, a slow push in
          const k = sm(0, len, tau);
          pos = { x: BX + 5.6 - k * 0.8, y: BY + 1.6, z: 1.15 };
          look = { x: BX + 0.2, y: BY - 0.05, z: 0.62 };
          fov = tall ? 46 : 34;
        } else if (gag === "slip") {
          // side-on at the slipper's height, panning with him
          const s = players.find((q) => q.id === "slipper")!;
          look = { x: s.x, y: s.y - 0.6, z: 0.8 };
          pos = { x: s.x + 6.2, y: s.y + 0.8, z: 1.45 };
          fov = tall ? 44 : 32;
        } else {
          // the manager: a touchline close-up from the pitch, a slow push in
          const k = sm(0, len, tau);
          // waist up (Harry: the suit must read; the kit's shorts stay out of shot)
          // head to toe, the dugout behind him: the suit and long trousers read at once
          pos = { x: -1.3 + 4.0 - k * 0.5, y: 36.6 + 1.5, z: 1.3 };
          look = { x: -1.3, y: 36.6 + 0.35, z: 1.12 };
          fov = tall ? 40 : 30;
        }
        const heading = Math.atan2(look.y - pos.y, look.x - pos.x);
        return { pos: toThree(pos, CX), look: toThree(look, CX), heading, fov, own: true };
      };

      h = await play3dH(world, { tod: "night", clean: true, focus: gag === "slip" ? { x: -4, z: 30 } : { x: -36, z: 36 }, colours: { home: match.home.kit.shirt, home2: match.home.kit.trim, away: match.away.kit.shirt } }); // floodlit, clean grade (Harry: "bloom was way too much")
      if (dead) { h?.dispose(); return; }
      const people: Record<string, any> = {
        dalot: { skin: "#a8714a", hair: "#1b120c", hairStyle: "short" },
        mate1: { skin: "#f1c27d", hair: "#3a2a1a", hairStyle: "buzz" },
        mate2: { skin: "#5a3a22", hair: "#0c0a08", hairStyle: "buzz" },
        slipper: { skin: "#e0ac69", hair: "#2b1b12", hairStyle: "short" },
        chaser: { skin: "#c68642", hair: "#1b120c", hairStyle: "buzz" },
        boss: { skin: "#e0ac69", hair: "#8d8d8d", hairStyle: "short", grey: 0.7, suit: { coat: "#161b26", trousers: "#161b26", shirt: "#f5f5f5", tie: "#161b26", shoes: "#0d0d0d" } }, // a manager: dark suit, white shirt, long trousers (Harry: "why is the ref a gaffer")
      };
      // the manager wears the "keeper" kit slot: a dark suit
      const suit = { shirt: "#1b2230", trim: "#e5e7eb", shorts: "#1b2230", socks: "#111111" };
      ctrl = await createPlay3DScene(el, world, { kit: us.kit as any, oppKit: them.kit as any, keeperKit: suit, people } as any, {
        camera: "chase", bare: true, sharp: true, rig,
        draw: h.opts.draw,
        onBuilt: (ctx) => {
          h?.opts.onBuilt(ctx);
          for (const b of ctx.bodies) if (b.p.outline) b.p.outline.visible = false;
          if (gag === "bench" || gag === "boss") {
            // the bench: a dark seat and back under a clear-roofed dugout
            const T = ctx.THREE;
            const mat = new T.MeshStandardMaterial({ color: "#20242c", roughness: 0.6 });
            const red = new T.MeshStandardMaterial({ color: "#b91c1c", roughness: 0.5 });
            const glass = new T.MeshStandardMaterial({ color: "#cfe3ff", roughness: 0.1, transparent: true, opacity: 0.18 });
            const add = (geo: any, m: any, x: number, y: number, z: number) => { const o = new T.Mesh(geo, m); o.position.set(x - CX, y, z); o.castShadow = true; o.receiveShadow = true; ctx.root.add(o); return o; };
            add(new T.BoxGeometry(0.5, 0.08, 3.2), red, BX - 0.18, 0.46, BY);
            add(new T.BoxGeometry(0.08, 0.6, 3.2), red, BX - 0.45, 0.8, BY);
            for (const dz of [-1.4, 0, 1.4]) add(new T.BoxGeometry(0.06, 0.42, 0.06), mat, BX - 0.18, 0.21, BY + dz);
            add(new T.BoxGeometry(0.06, 2.1, 3.6), mat, BX - 0.75, 1.05, BY);
            add(new T.BoxGeometry(1.4, 0.05, 3.6), glass, BX - 0.1, 2.1, BY);
          }
        },
        onFrame: (dt) => { h?.frame(dt); },
        isDead: () => dead,
      });
      if (dead) { ctrl.dispose(); return; }
      dispose = () => { ctrl.dispose(); h?.dispose(); };
      for (let i = 0; i < 600 && h && !h.ready(); i++) await new Promise((r) => setTimeout(r, 100));
      (w.__play3d?.stepper)?.freeze?.();
      ready();
      setStatus("ready");
      w.__goalRecreateReady = true;
      const q = new URLSearchParams(location.search);
      if (q.get("at")) await fs.seek(Math.min(len, Number(q.get("at")) || 0));
    })().catch((e) => { console.error(e); setStatus(`failed: ${e?.message ?? e}`); });
    return () => { dead = true; dispose?.(); if (w.__frameStep === fs) delete w.__frameStep; };
  }, [gag]);
  return (
    <div className="relative h-full w-full bg-black">
      <div ref={box} className="absolute inset-0" />
      {status !== "ready" && <div className="absolute left-2 top-2 rounded bg-black/60 px-2 py-1 text-xs text-white" data-hide-in-film>{status}</div>}
    </div>
  );
}

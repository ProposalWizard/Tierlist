"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * GOAL RECREATION — one real goal played in our 3D world (play3d people and
 * football clips, look H stadium), filmed with the Pro Clubs camera
 * (lib/star/three3d/proClubsCam.ts) or the slow-motion replay angle.
 *
 * The goal is DATA (lib/star/goalRecreate/plan.ts): the World is never
 * simulated here; every frame the plan says where each man and the ball are,
 * and play3d's own picture (play3d/scene.ts) picks the clips: runs, the pass,
 * the cross, the strike or header, the keeper's dive, the celebration.
 *
 * Filming: publishes window.__frameStep (lib/star/frameStep.ts) before the
 * scene does, so scripts/film/frames3d.mjs films it frame by frame.
 * Test page only (/star-goal-recreate-dev). Not in the career.
 */
import { useEffect, useRef, useState } from "react";
import { planGoal, pathAt, type GoalPlan, type RecreateMatch } from "@/lib/star/goalRecreate/plan";
import { SAMPLE_MATCH } from "@/lib/star/goalRecreate/sample";
import { PRO_CLUBS_CAM, makeProClubsCam, stepProClubsCam, proClubsFov, toThree } from "@/lib/star/three3d/proClubsCam";

const CX = 34;
const SKINS = ["#8d5524", "#c68642", "#e0ac69", "#f1c27d", "#5a3a22", "#ffdbac", "#a8714a"];
const HAIRS = ["#1b120c", "#2b1b12", "#3a2a1a", "#0c0a08", "#5a3b22"];
const STEP = 1 / 60;
const SLOW = 0.5;

export type Take = "main" | "replay";

// A mirrored body (root scale.x < 0) mirrors the kit shader's rest-space lettering too, so the number,
// name and chest number read backwards (seen 17 Dec 2026, "PIRES 11"). The mirrored scorer wears
// left-right flipped copies of his own number and name textures instead; the sizes are unchanged.
const flippedTex = new WeakMap<object, unknown>();
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function flipTexture(T: any, t: any): any {
  const img = t?.image;
  const drawable = typeof HTMLCanvasElement !== "undefined" && (img instanceof HTMLCanvasElement || img instanceof HTMLImageElement || (typeof ImageBitmap !== "undefined" && img instanceof ImageBitmap));
  if (!drawable) return t; // a blank DataTexture has no picture to flip
  if (!flippedTex.has(t)) {
    const c = document.createElement("canvas");
    c.width = img.width; c.height = img.height;
    const g = c.getContext("2d");
    if (!g) return t;
    g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(img, 0, 0);
    const f = new T.CanvasTexture(c);
    f.colorSpace = t.colorSpace; f.anisotropy = t.anisotropy; f.flipY = t.flipY;
    f.userData.mirrorOf = t;
    flippedTex.set(t, f);
  }
  return flippedTex.get(t);
}
/** Keep a mirrored body's shirt lettering reading the right way round (number, name, chest number). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function shirtReadsMirrored(T: any, p: any) {
  const u = p?.u;
  if (!u) return;
  for (const [k, on] of [["uNum", "uNumOn"], ["uName", "uNameOn"]] as const) {
    const v = u[k]?.value;
    if (!v || !(u[on]?.value > 0.5) || v.userData?.mirrorOf) continue; // not worn, or already the flipped copy
    u[k].value = flipTexture(T, v);
  }
}

function readMatch(): RecreateMatch {
  const w = window as any;
  if (w.__goalRecreate) return w.__goalRecreate as RecreateMatch;
  const g = new URLSearchParams(location.search).get("g");
  if (g) {
    try { return JSON.parse(decodeURIComponent(escape(atob(g.replace(/-/g, "+").replace(/_/g, "/"))))); } catch (e) { console.error("bad ?g=", e); }
  }
  return SAMPLE_MATCH;
}

export default function GoalRecreate3D({ goalIndex, take, plain }: { goalIndex: number; take: Take; plain?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState("loading");
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let dead = false;
    let dispose: (() => void) | null = null;
    const w = window as any;
    const match = readMatch();
    const goal = match.goals[Math.max(0, Math.min(match.goals.length - 1, goalIndex))];
    if (!goal) { setStatus("no goals in this match"); return; }
    const plan: GoalPlan = planGoal(goal, { seed: 1 });
    // looks from the goal itself (not its number), so a re-run films the same men
    const gk = Array.from(goal.scorerName + goal.minute).reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 97;
    const scoring = goal.side === "home" ? match.home : match.away;
    const conceding = goal.side === "home" ? match.away : match.home;
    const filmLen = take === "main" ? plan.duration - plan.start : (plan.replay[1] - plan.replay[0]) / SLOW;
    const startAt = take === "main" ? plan.start : plan.replay[0];

    // ── frame stepping, published first so the scene keeps its hands off ──
    let ctrl: any = null;
    let h: any = null;
    let ready: () => void = () => {};
    const built = new Promise<void>((res) => { ready = res; });
    let filmNow = 0;
    let started = false;
    /** The plan's clock moves only while the film steps it (the scene's own real-time loop runs until then). */
    let stepping = false;
    const fs = {
      duration: filmLen, byScene: false,
      async seek(t: number) {
        await built;
        stepping = true;
        try { await go(t); } finally { stepping = false; }
      },
    };
    const go = async (t: number) => {
        if (!started) {
          // run (not drawn) from plan time 0 to the film's first moment: every clip and dive in the state it would be
          started = true;
          let pre = 0;
          while (pre < startAt - 1e-6) { const d = Math.min(STEP, startAt - pre); pre += d; ctrl.step(d, false); }
        }
        if (t < filmNow - 1e-6) throw new Error("goal recreation only runs forward");
        if (t - filmNow < 1e-6) { ctrl.step(0, true); return; }
        while (t - filmNow > 1e-6) {
          const d = Math.min(STEP, t - filmNow);
          filmNow += d;
          ctrl.step(d * (take === "replay" ? SLOW : 1), t - filmNow <= 1e-6);
        }
    };
    w.__frameStep = fs;
    w.__goalPlan = { duration: plan.duration, start: plan.start, tContact: plan.tContact, tGoal: plan.tGoal, replay: plan.replay, film: filmLen, notes: plan.notes, goal };

    (async () => {
      const [{ World }, { makePlayer }, { createPlay3DScene }, { play3dH }] = await Promise.all([
        import("@/lib/star/play3d/world"), import("@/lib/star/play3d/player"),
        import("@/lib/star/play3d/scene"), import("@/lib/star/style3d/real/play3dH"),
      ]);
      const skills = { overall: 80, pace: 80, power: 80, technique: 80 };
      const players = plan.actors.map((a) => {
        const p = makePlayer({ id: a.id, x: a.path[0].x, y: a.path[0].y, skills, team: a.team, keeper: a.keeper, name: a.id });
        return p;
      });
      const world = new World({ seed: 1, players, rules: { id: "recreate", finished: () => false } });
      world.timeScale = 1;
      const byId = new Map(players.map((p) => [p.id, p]));
      const tgt = { x: plan.target.x, y: 0 };
      // plan time
      let tau = 0;
      const apply = (t: number) => {
        const b = plan.ball(t);
        Object.assign(world.ball, { x: b.x, y: b.y, z: b.z, vx: b.vx, vy: b.vy, vz: b.vz, inNet: b.inNet });
        world.owner = plan.owner(t);
        for (const a of plan.actors) {
          const p = byId.get(a.id)!;
          const q0 = pathAt(a.path, t), q1 = pathAt(a.path, t + 1 / 30);
          p.x = q0.x; p.y = q0.y;
          p.vx = (q1.x - q0.x) * 30; p.vy = (q1.y - q0.y) * 30;
          const sp = Math.hypot(p.vx, p.vy);
          // the act playing now (the latest whose wind-up has started)
          let act: any = null;
          for (const k of a.acts) if (k.t <= t) act = k;
          if (act) { p.act = act.act; p.actT = t - act.at; } else { p.act = "none"; p.actT = 9; }
          const striking = act && t < act.at + 0.35 && act.act !== "celebrate";
          if (a.keeper && a.dive && t >= a.dive.t0) {
            const prog = Math.min(1, (t - a.dive.t0) / 0.35);
            p.dive = { side: a.dive.side, up: a.dive.up, t: prog };
            p.act = "dive"; p.actT = t - a.dive.t0;
            p.x = q0.x + a.dive.side * a.dive.travel * (1 - (1 - prog) * (1 - prog));
            p.vx = 0; p.vy = 0;
            p.facing = Math.PI / 2;
          } else if (striking) {
            // into the strike: the scorer faces where it goes, the assister where he plays it
            const to = a.id === plan.scorer ? tgt : plan.shotFrom;
            p.facing = Math.atan2(to.y - p.y, to.x - p.x);
          } else if (sp > 0.7) p.facing = Math.atan2(p.vy, p.vx);
          else p.facing = Math.atan2(b.y - p.y, b.x - p.x);
        }
      };
      (world as any).advance = (dt: number) => { if (!stepping) return; tau += dt; world.t = tau; apply(tau); };
      apply(0);

      const people: Record<string, any> = {};
      plan.actors.forEach((a, i) => {
        people[a.id] = { skin: SKINS[(i * 3 + gk) % SKINS.length], hair: HAIRS[(i + gk) % HAIRS.length], hairStyle: (i + gk) % 3 === 0 ? "buzz" : "short" };
      });
      // ── cameras ──
      const cam = makeProClubsCam();
      let lastTau = -1;
      const S = plan.shotFrom, Gx = plan.target.x;
      // replay: high over the scorer's shoulder from a second angle (40° off his line, 5.5 m up), so heads in the box don't block him
      const dx = Gx - S.x, dy = 0 - S.y, L = Math.hypot(dx, dy) || 1;
      const ux = dx / L, uy = dy / L;
      const rot = (a: number) => ({ x: -(ux * Math.cos(a) - uy * Math.sin(a)), y: -(ux * Math.sin(a) + uy * Math.cos(a)) });
      const cand = [rot(0.7), rot(-0.7)].map((d) => ({ x: S.x + d.x * 10, y: S.y + d.y * 10 }));
      const pick = cand.sort((p, q) => Math.abs(p.x - CX) - Math.abs(q.x - CX) + (p.y < 3 ? 50 : 0) - (q.y < 3 ? 50 : 0))[0];
      const replayPos = { x: pick.x, y: Math.max(3, pick.y), z: 5.5 };
      let rLook: { x: number; y: number; z: number } | null = null;
      const scorer = byId.get(plan.scorer)!;
      const rig = () => {
        const dt = lastTau < 0 ? 0 : Math.max(0, tau - lastTau);
        lastTau = tau;
        const aspect = el.clientWidth / Math.max(1, el.clientHeight);
        const b = world.ball;
        if (take === "replay") {
          // before the strike: him (a little towards the ball); after it: the ball's flight, then the net
          const k = tau < plan.tContact ? 0.2 : Math.min(0.75, 0.2 + (tau - plan.tContact) * 1.2);
          const want = { x: b.x * k + scorer.x * (1 - k), y: b.y * k + scorer.y * (1 - k), z: Math.min(1.4, 0.9 + b.z * 0.3 * k) };
          rLook = rLook ? { x: rLook.x + (want.x - rLook.x) * 0.12, y: rLook.y + (want.y - rLook.y) * 0.12, z: rLook.z + (want.z - rLook.z) * 0.12 } : want;
          const heading = Math.atan2(rLook.y - replayPos.y, rLook.x - replayPos.x);
          return { pos: toThree(replayPos, CX), look: toThree(rLook, CX), heading, fov: aspect < 0.8 ? 46 : 38 };
        }
        const c = stepProClubsCam(cam, { you: { x: scorer.x, y: scorer.y, vx: scorer.vx, vy: scorer.vy }, ball: { x: b.x, y: b.y, z: b.z }, attack: tau > plan.tGoal + 0.25 && Math.hypot(scorer.vx, scorer.vy) > 1 ? { x: scorer.x + scorer.vx * 8, y: scorer.y + scorer.vy * 8 } : { x: (Gx + CX) / 2, y: 0 } }, dt, tau > plan.tGoal + 0.25 ? { ...PRO_CLUBS_CAM, runFollow: 1, back: 7.5, up: 3.4 } : undefined);
        return { pos: toThree(c.pos, CX), look: toThree(c.look, CX), heading: c.heading, fov: proClubsFov(aspect) };
      };

      if (!plain) h = await play3dH(world, { colours: { home: match.home.kit.shirt, home2: match.home.kit.trim, away: match.away.kit.shirt } });
      if (dead) { h?.dispose(); return; }
      const left = goal.bodyPart === "left foot";
      let builtCtx: any = null;
      const keeperKit = { shirt: "#facc15", trim: "#111111", shorts: "#111111", socks: "#facc15" };
      ctrl = await createPlay3DScene(el, world, { kit: scoring.kit as any, oppKit: conceding.kit as any, keeperKit, people }, {
        camera: "chase", bare: !plain, sharp: !plain, rig,
        ...(h ? { draw: h.opts.draw } : {}),
        onBuilt: (ctx) => { builtCtx = ctx; h?.opts.onBuilt(ctx); },
        onFrame: (dt) => {
          h?.frame(dt);
          // a left-footed finish: the strike clip mirrored (three.js flips the faces itself)
          if (left && builtCtx) for (const b of builtCtx.bodies) if (b.who.id === plan.scorer) { b.p.root.scale.x = -Math.abs(b.p.root.scale.x); shirtReadsMirrored(builtCtx.THREE, b.p); }
        },
        isDead: () => dead,
      });
      if (dead) { ctrl.dispose(); return; }
      dispose = () => { ctrl.dispose(); h?.dispose(); };
      // the stadium and its light first (look H loads after the scene is built)
      for (let i = 0; i < 600 && h && !h.ready(); i++) await new Promise((r) => setTimeout(r, 100));
      // stop the real-time loop: the film steps it
      (w.__play3d?.stepper)?.freeze?.();
      ready();
      setStatus("ready");
      w.__goalRecreateReady = true;
      // watching on the page (not filming): ?play=1 plays it in real time, ?at=S shows one moment
      const q = new URLSearchParams(location.search);
      if (q.get("play") === "1") {
        const t0 = performance.now();
        const loop = async () => {
          if (dead) return;
          const t = (performance.now() - t0) / 1000;
          if (t > filmLen) return;
          await fs.seek(t);
          requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
      } else if (q.get("at")) await fs.seek(Math.min(filmLen, Number(q.get("at")) || 0));
    })().catch((e) => { console.error(e); setStatus(`failed: ${e?.message ?? e}`); });
    return () => { dead = true; dispose?.(); if (w.__frameStep === fs) delete w.__frameStep; };
  }, [goalIndex, take, plain]);
  return (
    <div className="relative h-full w-full bg-black">
      <div ref={box} className="absolute inset-0" />
      {status !== "ready" && <div className="absolute left-2 top-2 rounded bg-black/60 px-2 py-1 text-xs text-white" data-hide-in-film>{status}</div>}
    </div>
  );
}

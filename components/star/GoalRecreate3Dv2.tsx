"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * GOAL RECREATION v2 — the same goal plan as v1 (lib/star/goalRecreate/plan.ts,
 * the first version, deleted 24 Dec 2026),
 * filmed like a TV match:
 *
 *   take "main":   build-up on the broadcast camera (high, side-on, panning with
 *                  the ball, so the assister and the pass are in it) → the Pro
 *                  Clubs camera behind the scorer → SWITCH ANGLE on the strike to
 *                  the goal-line camera (a cut on the strike:
 *                  the delivery wide, the
 *                  finish from a new side) → a low hero shot on the celebration.
 *   take "replay": slow motion from high behind the goal, opening on the box
 *                  (never on grass), pushing in through the finish.
 *
 * Cuts are hard (the rig smooths itself: Play3DRig.own). A left-footed finish
 * plays the real left-foot clip (kick_l) instead of a mirrored body.
 * Test page: /star-goal-recreate2-dev. Not in the career.
 */
import { useEffect, useRef, useState } from "react";
import { planGoal, pathAt, type GoalPlan, type RecreateMatch } from "@/lib/star/goalRecreate/plan";
import { SAMPLE_MATCH } from "@/lib/star/goalRecreate/sample";
import { cutsOf, SLOW2 } from "@/lib/star/goalRecreate/v2cuts";
import { goalCam } from "@/lib/star/goalRecreate/goalCam";
import { PRO_CLUBS_CAM, makeProClubsCam, stepProClubsCam, proClubsFov, toThree } from "@/lib/star/three3d/proClubsCam";

const CX = 34;
const SKINS = ["#8d5524", "#c68642", "#e0ac69", "#f1c27d", "#5a3a22", "#ffdbac", "#a8714a"];
const HAIRS = ["#1b120c", "#2b1b12", "#3a2a1a", "#0c0a08", "#5a3b22"];
const STEP = 1 / 60;

export type Take2 = "main" | "replay";
type P = { x: number; y: number; z: number };

function readMatch(): RecreateMatch {
  const w = window as any;
  if (w.__goalRecreate) return w.__goalRecreate as RecreateMatch;
  const g = new URLSearchParams(location.search).get("g");
  if (g) {
    try { return JSON.parse(decodeURIComponent(escape(atob(g.replace(/-/g, "+").replace(/_/g, "/"))))); } catch (e) { console.error("bad ?g=", e); }
  }
  return SAMPLE_MATCH;
}

export default function GoalRecreate3Dv2({ goalIndex, take, match: given, live = false, onReady, onEnd }: {
  goalIndex: number; take: Take2;
  /** The goal to film (the daily goal on Home); without it the page's own ?g= or the sample. */
  match?: RecreateMatch;
  /** Plays by itself at real speed, once (a filmed render steps it frame by frame instead). */
  live?: boolean;
  onReady?: () => void;
  /** The film is over, or it could not be built. */
  onEnd?: (ok: boolean) => void;
}) {
  const cb = useRef({ onReady, onEnd });
  cb.current = { onReady, onEnd };
  const box = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState("loading");
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let dead = false;
    let dispose: (() => void) | null = null;
    const w = window as any;
    const match = given ?? readMatch();
    const goal = match.goals[Math.max(0, Math.min(match.goals.length - 1, goalIndex))];
    if (!goal) { setStatus("no goals in this match"); return; }
    const plan: GoalPlan = planGoal(goal, { seed: 1, clearOfKeeper: live });
    const hasAssist = plan.actors.some((a) => a.id === "assist");
    const C = cutsOf(plan, hasAssist);
    const gk = Array.from(goal.scorerName + goal.minute).reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 97;
    const scoring = goal.side === "home" ? match.home : match.away;
    const conceding = goal.side === "home" ? match.away : match.home;
    const filmLen = take === "main" ? C.end - C.filmStart : (C.replayTo - C.replayFrom) / SLOW2;
    const startAt = take === "main" ? C.filmStart : C.replayFrom;

    let ctrl: any = null;
    let h: any = null;
    let ready: () => void = () => {};
    const built = new Promise<void>((res) => { ready = res; });
    let filmNow = 0;
    let started = false;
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
        started = true;
        let pre = 0;
        stepping = true;
        while (pre < startAt - 1e-6) { const d = Math.min(STEP, startAt - pre); pre += d; ctrl.step(d, false); }
      }
      if (t < filmNow - 1e-6) throw new Error("goal recreation only runs forward");
      if (t - filmNow < 1e-6) { ctrl.step(0, true); return; }
      while (t - filmNow > 1e-6) {
        const d = Math.min(STEP, t - filmNow);
        filmNow += d;
        ctrl.step(d * (take === "replay" ? SLOW2 : 1), t - filmNow <= 1e-6);
      }
    };
    w.__frameStep = fs;
    // film seconds of each moment, for the edit's sound and graphics
    const toFilm = (pt: number) => (take === "main" ? pt - C.filmStart : (pt - C.replayFrom) / SLOW2);
    w.__goalPlan2 = {
      take, film: filmLen, goal,
      contact: toFilm(plan.tContact), goal_t: toFilm(plan.tGoal),
      assist: hasAssist ? toFilm(1.4) : null,
      cuts: take === "main" ? { pro: toFilm(C.toPro), line: toFilm(C.toLine), hero: toFilm(C.toHero) } : {},
    };

    (async () => {
      const [{ World }, { makePlayer }, { createPlay3DScene }, { play3dH }] = await Promise.all([
        import("@/lib/star/play3d/world"), import("@/lib/star/play3d/player"),
        import("@/lib/star/play3d/scene"), import("@/lib/star/style3d/real/play3dH"),
      ]);
      const skills = { overall: 80, pace: 80, power: 80, technique: 80 };
      const players = plan.actors.map((a) => makePlayer({ id: a.id, x: a.path[0].x, y: a.path[0].y, skills, team: a.team, keeper: a.keeper, name: a.id }));
      const world = new World({ seed: 1, players, rules: { id: "recreate", finished: () => false } });
      world.timeScale = 1;
      const byId = new Map(players.map((p) => [p.id, p]));
      if (goal.bodyPart === "left foot") (byId.get(plan.scorer) as any).leftFoot = true;
      const tgt = { x: plan.target.x, y: 0 };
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
        // optional (an override from the reference): the side's sleeve colour, and the scorer's armband
        const side = a.keeper ? null : a.team === 0 ? scoring : conceding;
        const acc: { slot: string; color: string }[] = [];
        const sl = (side as { sleeves?: string } | null)?.sleeves;
        if (sl) acc.push({ slot: "arms", color: sl });
        if (a.id === plan.scorer && (goal as { armband?: string }).armband) acc.push({ slot: "armband", color: (goal as { armband?: string }).armband! });
        if (acc.length) people[a.id].accessories = acc;
      });

      // ── the director: one camera per stretch, hard cuts between them ──
      const S = plan.shotFrom, Gx = plan.target.x;
      const scorer = byId.get(plan.scorer)!;
      const assister = byId.get("assist");
      const keeper = byId.get("keeper");
      const pro = makeProClubsCam();
      let lastTau = -1;
      let shot = "";
      let cPos: P = { x: 0, y: 0, z: 0 }, cLook: P = { x: 0, y: 0, z: 0 };
      let heroDir: { x: number; y: number } | null = null;
      const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
      const lerpP = (a: P, b: P, k: number): P => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k });
      // the broadcast camera sits on the side of the pitch the ball is NOT coming from (the scorer's far side), high in the stand
      const tvSide = S.x > CX ? -1 : 1;
      const tvX = -9; // always the side that looks away from the low sun (no glare); tvSide kept for later
      void tvSide;
      // the goal-line camera: on the line, beyond the post the ball does NOT go in at, low
      const lineSide = Gx >= CX ? -1 : 1;
      const linePos: P = { x: CX + (S.x - CX) * 0.25 + (Gx >= CX ? -2.2 : 2.2), y: -6.5, z: 2.75 }; // the reverse angle: behind the goal, looking out at him // the low sun is behind this side: no glare
      void lineSide;
      // the replay: high behind the goal, a little to the scorer's side
      let repPos: P | null = null; // set on the replay's first frame: 12 m from the action, on its far side, 4.6 m up // the replay: high on the far side of him, a new angle
      const rig = () => {
        const dt = lastTau < 0 ? 0 : Math.max(0, tau - lastTau);
        lastTau = tau;
        const aspect = el.clientWidth / Math.max(1, el.clientHeight);
        const tall = aspect < 0.8;
        const b = world.ball;
        const ball: P = { x: b.x, y: b.y, z: b.z };
        const him: P = { x: scorer.x, y: scorer.y, z: 1.0 };
        let want = "";
        if (take === "replay") want = "replay";
        else if (tau < C.toPro) want = "tv";
        else if (tau < C.toLine) want = "pro";
        else if (tau < C.toHero) want = live ? "goal" : "line"; // today's goal on Home: the ball is seen going in (M68)
        else want = "hero";
        const cut = want !== shot;
        shot = want;
        let pos: P, look: P, fov: number;
        if (want === "tv") {
          // follows the ball like a TV camera operator, with the scorer pulled into the picture
          const mid = lerpP(ball, him, 0.4);
          const aim: P = { x: mid.x, y: mid.y, z: 0.6 };
          if (assister && tau < 1.4) { aim.x = (aim.x * 2 + assister.x) / 3; aim.y = (aim.y * 2 + assister.y) / 3; }
          look = cut ? aim : lerpP(cLook, aim, ease(3.2, dt));
          pos = { x: tvX, y: look.y + 6, z: 15 };
          fov = tall ? 25 : 18;
        } else if (want === "pro") {
          if (cut) pro.started = false;
          const c = stepProClubsCam(pro, { you: { x: scorer.x, y: scorer.y, vx: scorer.vx, vy: scorer.vy }, ball: { x: b.x, y: b.y, z: b.z }, attack: { x: (Gx + CX) / 2, y: 0 } }, dt);
          pos = c.pos; look = c.look; fov = proClubsFov(aspect);
        } else if (want === "goal") {
          ({ pos, look, fov } = goalCam(S, Gx, ball, tall));
        } else if (want === "line") {
          // the keeper, the ball and the net: look between the strike and the goal mouth, leaning to the ball
          const aim = lerpP({ x: S.x, y: S.y * 0.8, z: 0.9 }, { x: scorer.x, y: scorer.y, z: 1.0 }, 0.5);
          look = cut ? aim : lerpP(cLook, aim, ease(3, dt));
          pos = linePos;
          fov = tall ? 50 : 38;
        } else if (want === "hero") {
          // low, in front of him, as he runs off
          // his run sets the camera's side once (kept when he slows: no jump), and it never comes closer than 3.8 m
          const sp = Math.hypot(scorer.vx, scorer.vy);
          if (cut || !heroDir) heroDir = sp > 0.6 ? { x: scorer.vx / sp, y: scorer.vy / sp } : { x: Math.sign(CX - scorer.x) || 1, y: 0.5 };
          else if (sp > 1.5) { const k = ease(1.2, dt); const nx = heroDir.x + (scorer.vx / sp - heroDir.x) * k, ny = heroDir.y + (scorer.vy / sp - heroDir.y) * k, nl = Math.hypot(nx, ny) || 1; heroDir = { x: nx / nl, y: ny / nl }; }
          const dir = heroDir;
          const p0: P = { x: scorer.x + dir.x * 4.6 + dir.y * 1.2, y: Math.max(-0.5, scorer.y + dir.y * 4.6 - dir.x * 1.2), z: 1.05 };
          pos = cut ? p0 : lerpP(cPos, p0, ease(2.2, dt));
          const gap = Math.hypot(pos.x - scorer.x, pos.y - scorer.y);
          if (gap < 3.8) { const f = 3.8 / (gap || 1); pos = { x: scorer.x + (pos.x - scorer.x) * f, y: scorer.y + (pos.y - scorer.y) * f, z: pos.z }; }
          const aim: P = { x: scorer.x, y: scorer.y, z: 1.25 };
          look = cut ? aim : lerpP(cLook, aim, ease(5, dt));
          fov = tall ? 50 : 38;
        } else {
          // replay: opens on the box with him in it, follows the ball through the finish, pushes in
          const k = tau < plan.tContact ? 0.4 : Math.min(0.7, 0.4 + (tau - plan.tContact) * 1.0);
          const focus = lerpP(him, ball, k);
          const box: P = { x: focus.x, y: focus.y, z: 1.0 };
          const fresh = !repPos && tau >= C.replayFrom - 1e-3; // the replay's first real frame: snap, don't ease from the set-up
          if (fresh) { const side = S.x > CX ? -1 : 1; repPos = { x: box.x + side * 6.5, y: box.y + 2.2, z: 4.4 }; } // tight and high: the players fill the frame, no chaser in front of him
          look = cut || fresh || !repPos ? box : lerpP(cLook, box, ease(3, dt));
          const prog = Math.min(1, Math.max(0, (tau - C.replayFrom) / Math.max(0.1, C.replayTo - C.replayFrom)));
          const rp: P = repPos ?? { x: box.x + (S.x > CX ? -1 : 1) * 6.5, y: box.y + 2.2, z: 4.4 }; // before the replay's first frame (set-up): not kept
          pos = { x: rp.x + (S.x > CX ? 1 : -1) * prog * 1.2, y: rp.y - prog * 1.0, z: rp.z - prog * 0.6 };
          fov = (tall ? 44 : 34) - prog * 6;
        }
        cPos = pos; cLook = look;
        const heading = Math.atan2(look.y - pos.y, look.x - pos.x);
        return { pos: toThree(pos, CX), look: toThree(look, CX), heading, fov, own: true };
      };
      void keeper;

      h = await play3dH(world, { tod: "night", clean: true, focus: { x: 0, z: 14 } /* the light's shadow box stays put: no popping */, colours: { home: match.home.kit.shirt, home2: match.home.kit.trim, away: match.away.kit.shirt } }); // floodlit, clean grade (Harry: "bloom was way too much")
      if (dead) { h?.dispose(); return; }
      const keeperKit = (conceding as { keeperKit?: { shirt: string; trim: string; shorts: string; socks: string } }).keeperKit ?? { shirt: "#facc15", trim: "#111111", shorts: "#111111", socks: "#facc15" };
      ctrl = await createPlay3DScene(el, world, { kit: scoring.kit as any, oppKit: conceding.kit as any, keeperKit, people }, {
        camera: "chase", bare: true, sharp: true, rig,
        draw: h.opts.draw,
        onBuilt: (ctx) => {
          h?.opts.onBuilt(ctx);
          // no ink outline shells on the men (Harry: "outlines … not perfectly fitting"): under frame-by-frame capture the
          // shell shows gaps and doubled edges at the joints; look H's light and the grade separate them from the grass
          for (const b of ctx.bodies) if (b.p.outline) b.p.outline.visible = false;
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
      if (live) {
        cb.current.onReady?.();
        let last = performance.now(), film = 0;
        const tick = async (now: number) => {
          if (dead) return;
          film = Math.min(filmLen, film + Math.min(0.1, Math.max(0, now - last) / 1000)); // a slow phone plays it slower, never in jumps
          last = now;
          await fs.seek(film);
          if (dead) return;
          if (film >= filmLen) cb.current.onEnd?.(true); else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        return;
      }
      const q = new URLSearchParams(location.search);
      if (q.get("at")) await fs.seek(Math.min(filmLen, Number(q.get("at")) || 0));
    })().catch((e) => { console.error(e); setStatus(`failed: ${e?.message ?? e}`); if (!dead) cb.current.onEnd?.(false); });
    return () => { dead = true; dispose?.(); if (w.__frameStep === fs) delete w.__frameStep; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goalIndex, take, given, live]);
  return (
    <div className="relative h-full w-full bg-black">
      <div ref={box} className="absolute inset-0" />
      {status !== "ready" && !live && <div className="absolute left-2 top-2 rounded bg-black/60 px-2 py-1 text-xs text-white" data-hide-in-film>{status}</div>}
    </div>
  );
}

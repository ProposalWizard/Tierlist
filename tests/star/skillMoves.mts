/**
 * YOUR SKILL MOVES (lib/star/skillMoves.ts, style3d/skillClips.ts, style3d/skillPlay.ts, clips by tools/skillmoves).
 *   1. the table: which move opens when, every one with a clip, and never a move you do not have
 *   2. the thumb: a flick, a flick back across, a flick down the screen
 *   3. the clips, off either foot, on the six heads the match draws: the boot meets the ball at every touch
 *   4. played in a run: no jump, no teleport, the ball never left behind, his root and the ball exact at the touch
 *   5. the men you sell, in real runs of the 2D game: they go the wrong way, you never run through one, none snaps back
 * No browser: the bodies come from the model files (tools/motionref/nodeBody.mts).
 */
import * as THREE from "three";
import { nodeBody, parse, stripped, type NodeBody } from "../../tools/motionref/nodeBody.mts";
import { fitHipJoints } from "../../lib/star/three3d/hipFit";
import { addClips, ClipPlayer } from "../../lib/star/three3d/footballAnims";
import { HOME_MATCH_BUILD } from "../../lib/star/style3d/toon/shader";
import { SIZE3D } from "../../lib/star/style3d/size3d";
import { SKILL_MOVES, SOLD, skillMovesAt, nextSkillMove, manGoingIn, moveForFlick, sellMen, flickKind, type FlickKind, type GoneIn, type ThumbPoint } from "../../lib/star/skillMoves";
import { applyBurst, newRun, stepRun } from "../../lib/star/firstPersonDribble";
import { followStep } from "../../lib/star/style3d/figureFollow";
import { MIRROR, nudgeAt, skillBallAt, skillSetOf, clipToSide } from "../../lib/star/style3d/skillClips";
import { createSkillPlay, leaveAt } from "../../lib/star/style3d/skillPlay";
import type { EngineFrame, EngineFrameFigure } from "../../lib/star/engineFrame";

let fails = 0;
const ok = (c: boolean, m: string) => { if (!c) { fails++; console.error("  ✗ " + m); } else console.log("  ✓ " + m); };
const T = THREE as never as typeof import("three");
const set = skillSetOf(T, await parse(stripped("public/star/anims3d/skills.glb")));
const KINDS: FlickKind[] = ["out", "sell", "cut"];

console.log("The table");
ok(new Set(SKILL_MOVES.map((m) => m.id)).size === SKILL_MOVES.length && SKILL_MOVES.every((m, i) => !i || m.technique > SKILL_MOVES[i - 1].technique), `${SKILL_MOVES.length} moves, one more at each step of Technique (${SKILL_MOVES[0].technique} to ${SKILL_MOVES[SKILL_MOVES.length - 1].technique})`);
ok(SKILL_MOVES[0].technique <= 40 && !!SKILL_MOVES[0].flick, "everybody starts with one (every skill starts at 40)");
ok(SKILL_MOVES.every((m) => !!set.info[m.id] && !!set.info[m.id + MIRROR]), "every move has its clip, off either foot");
ok(SKILL_MOVES.every((m) => m.from < set.info[m.id].touches[0][0] - 0.02), "every move starts before its first touch");
ok(Object.values(SOLD).every((id) => !!set.info[id] && !!set.info[id + MIRROR]) && new Set(Object.values(SOLD)).size === 3, "each kind of flick sells a man in its own way, to either side");
let wrong = 0, same = 0;
for (let t = 0; t <= 99; t++) for (const k of KINDS) for (let n = 0; n < 6; n++) {
  const m = moveForFlick(k, t, n);
  if (!m.flick || m.technique > Math.max(t, 40)) wrong++;
  if (skillMovesAt(t).filter((x) => x.flick === k).length > 1 && moveForFlick(k, t, n + 1).id === m.id) same++;
}
ok(!wrong, "a flick only ever shows a move you have, whatever your Technique");
ok(!same, "two flicks in a row never show the same move once you have two of that kind");
ok(nextSkillMove(40)?.technique === SKILL_MOVES[1].technique && nextSkillMove(99) === null, "the next one to open is known, and there is none after the last");

console.log("The thumb (390 px wide)");
const path = (pts: [number, number][], ms = 16): ThumbPoint[] => pts.map(([x, y], i) => ({ x, y, t: i * ms }));
const go = (from: [number, number], to: [number, number], n: number): [number, number][] => Array.from({ length: n }, (_, i) => [from[0] + ((to[0] - from[0]) * i) / (n - 1), from[1] + ((to[1] - from[1]) * i) / (n - 1)]);
ok(flickKind(path(go([200, 600], [300, 600], 7)), 1, 390) === "out" && flickKind(path(go([200, 600], [100, 585], 7)), -1, 390) === "out", "a plain flick to a side: a quick one past him");
ok(flickKind(path([...go([200, 600], [150, 602], 6), ...go([150, 602], [260, 598], 7)]), 1, 390) === "sell", "one way first, then back across: sell him that side");
ok(flickKind(path([...go([200, 600], [195, 600], 3), ...go([195, 600], [300, 604], 7)]), 1, 390) === "out", "a 5 px wobble first is not a feint");
ok(flickKind(path(go([200, 560], [290, 640], 7)), 1, 390) === "cut", "down the screen and across: cut it back");
ok(flickKind(path([[200, 600]]), 1, 390) === "out" && flickKind([], 1, 0) === "out", "nothing to go on: a plain flick");

// ── a body, as makePerson3d leaves it ──
const anims = await parse(stripped("public/star/people3d/anims.glb"));
const loops = await parse(stripped("public/star/anims3d/mocap.glb"));
const FILE: Record<string, string> = { h1: "toon-p1", h2: "toon-p2", h3: "toon-p3", h4: "toon-p4", h5: "toon-p5", h6: "toon-p6" };
async function man(head: string) {
  const b: NodeBody = await nodeBody(`public/star/people3d/${FILE[head]}.glb@c1`);
  const s0 = b.inner.scale.clone();
  b.inner.scale.set(1, 1, 1);
  for (const n of ["neck", "Head", "LeftHand", "RightHand"]) b.bones[n]?.scale.set(1, 1, 1);
  b.root.updateMatrixWorld(true);
  const quant = b.meta.quant as { scale: number; offset: [number, number, number] } | undefined;
  if (quant) {
    const pos = b.body.geometry.getAttribute("position"), n = pos.count, P = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { P[i * 3] = pos.getX(i) * quant.scale + quant.offset[0]; P[i * 3 + 1] = pos.getY(i) * quant.scale + quant.offset[1]; P[i * 3 + 2] = pos.getZ(i) * quant.scale + quant.offset[2]; }
    b.body.geometry.setAttribute("position", new THREE.BufferAttribute(P, 3));
    const inv = new THREE.Matrix4().makeScale(quant.scale, quant.scale, quant.scale).setPosition(...quant.offset).invert();
    b.body.skeleton.boneInverses = b.body.skeleton.boneInverses.map((m) => m.clone().multiply(inv));
  }
  fitHipJoints(T, b.root, b.body, anims.scene);
  b.inner.scale.copy(s0).multiply(new THREE.Vector3(...HOME_MATCH_BUILD.across));
  b.root.updateMatrixWorld(true);
  const J = b.body.geometry.getAttribute("skinIndex"), W = b.body.geometry.getAttribute("skinWeight"), names = b.body.skeleton.bones.map((x) => x.name);
  const boot: Record<"L" | "R", number[]> = { L: [], R: [] };
  for (let i = 0; i < J.count; i++) {
    let c = 0;
    for (let k = 1; k < 4; k++) if (W.getComponent(i, k) > W.getComponent(i, c)) c = k;
    const m = /^(Left|Right)(Foot|ToeBase)/.exec(names[J.getComponent(i, c)]);
    if (m) boot[m[1] === "Left" ? "L" : "R"].push(i);
  }
  const mixer = new THREE.AnimationMixer(b.inner);
  const rest = new Map(Object.values(b.bones).map((o) => [o, [o.position.clone(), o.quaternion.clone()]] as const));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const p: any = { root: b.root, body: b.body, bones: b.bones, mixer, actions: {}, meta: b.meta, rest, hipsRest: b.bones.Hips.position.clone(), unit: 0.01, toonHead: head, hand: b.palm };
  addClips(T, p, loops); addClips(T, p, set.gltf);
  return { b, p, boot };
}
type Man = Awaited<ReturnType<typeof man>>;
const vtx = new THREE.Vector3();
/** How far that boot's skin is from the ball's (cm; under 0 is inside). */
const gap = (m: Man, foot: "L" | "R", ball: THREE.Vector3, r: number) => {
  m.b.root.updateMatrixWorld(true);
  let d = 9;
  for (const i of m.boot[foot]) { m.b.body.getVertexPosition(i, vtx); d = Math.min(d, vtx.applyMatrix4(m.b.body.matrixWorld).distanceTo(ball)); }
  return (d - r) * 100;
};

console.log("The clips on the match's own bodies");
let worst = 0, worstAt = "", touches = 0;
const men: Man[] = [];
for (const h of Object.keys(FILE)) {
  const m = await man(h);
  men.push(m);
  for (const n of Object.keys(set.info)) {
    const i = set.info[n], a = m.p.actions[n];
    for (const [t, foot] of i.touches) {
      for (const x of Object.values(m.p.actions) as THREE.AnimationAction[]) x.setEffectiveWeight(0);
      a.setEffectiveWeight(1); a.time = t; m.p.mixer.update(0);
      m.b.bones.Hips.position.x = m.p.hipsRest.x; m.b.bones.Hips.position.z = m.p.hipsRest.z;
      const w = skillBallAt(i, t), nd = nudgeAt(i, h, t), S = m.b.inner.scale;
      const g = gap(m, foot, new THREE.Vector3((w[0] + nd[0]) * S.x, w[1], (w[2] + nd[1]) * S.z), set.ballR);
      touches++;
      if (Math.abs(g) > worst) { worst = Math.abs(g); worstAt = `${n} at ${t} s on ${h}`; }
    }
  }
}
ok(set.ballR <= 0.11 * SIZE3D.ball + 1e-6 && 0.11 * SIZE3D.ball - set.ballR < 0.04, `the ball the match draws (${(22 * SIZE3D.ball).toFixed(0)} cm) is at most 4 cm in radius bigger than the clips' (${(set.ballR * 200).toFixed(0)} cm): skillPlay.ts moves it clear of his boot, and the gaps below are measured with it`);
ok(worst < 3.6, `${touches} touches (${SKILL_MOVES.length} moves, both feet, 6 heads): the boot is at most ${worst.toFixed(1)} cm off the ball (${worstAt})`);

console.log("Played in a run (your man, a flick every 1.4 s, 60 frames a second)");
const loopInfo = (n: string) => (loops.scene.userData.clips as Record<string, { plants?: { L: [number, number][]; R: [number, number][] }; speed?: number }>)[n];
let maxStep = 0, maxLag = 0, maxTurn = 0, maxBall = 0, maxBoneTurn = 0, played = 0, longest = 0, latest = 0, turnAt = "", ballAt = "", boneAt = "", lagAt = "", stepAt = "";
const touchGaps: number[] = [];
for (const move of SKILL_MOVES.filter((m) => m.flick)) for (const dir of [1, -1] as const) {
  const m = men[(played * 5 + 1) % men.length], root = new THREE.Group();
  for (const x of Object.values(m.p.actions) as THREE.AnimationAction[]) x.setEffectiveWeight(0);
  const sk = createSkillPlay(T, root, { loadAsync: () => Promise.reject(new Error("no")) }, loopInfo, set);
  const body = { p: m.p, play: new ClipPlayer(T, m.p.actions), state: "sprint", x: 34, y: 60, vx: 0, vy: -7.4, yaw: Math.PI };
  body.play.play("sprint", { fade: 0 });
  const dt = 1 / 60, spot = { x: 34, y: 60 };
  let last = { x: 34, y: 60, yaw: Math.PI }, lastBall: THREE.Vector3 | null = null, lastQ: Map<string, THREE.Quaternion> | null = null, flickAt = -1, seenTouch = -1, firstTouch = -1;
  const ball = new THREE.Vector3();
  for (let i = 0; i < 100; i++) {
    const t = i * dt, on = i >= 12, u = Math.max(0, Math.min(1, (t - 0.2) / 0.35)), e = 1 - Math.pow(1 - u, 3);
    // the 2D run: 7.4 m/s up the pitch, and 2.2 m across in 0.35 s on a flick
    spot.y -= 7.4 * (on && u < 1 ? 1.25 : 1) * dt;
    spot.x = 34 + dir * 2.2 * e;
    const fig = { sid: "you", x: spot.x, y: spot.y, skill: on ? { id: move.id, dir, n: 1 } : null } as unknown as EngineFrameFigure;
    sk.frame({ t, run: { line: { y: 20, x0: 0, x1: 68 }, arrows: [], rings: [], rate: 1 } } as unknown as EngineFrame);
    if (on && flickAt < 0) flickAt = t;
    const was = sk.now(body as never);
    // as engineView.placeFigure: he follows the 2D's spot at up to 9.5 m/s, unless the move has him
    const dx = spot.x - body.x, dy = spot.y - body.y, d = Math.hypot(dx, dy), go2 = Math.min(d, 9.5 * dt);
    if (d > 1e-9) { body.x += (dx / d) * go2; body.y += (dy / d) * go2; }
    if (!sk.step(body as never, fig, dt)) { body.play.update(dt); m.p.mixer.update(dt); }
    m.b.bones.Hips.position.x = m.p.hipsRest.x; m.b.bones.Hips.position.z = m.p.hipsRest.z;
    m.b.root.position.set(body.x - 34, 0, body.y); m.b.root.rotation.set(0, body.yaw, 0); m.b.root.updateMatrixWorld(true);
    ball.set(spot.x + dir * 0.4 - 34, set.ballR, spot.y - 0.9);
    sk.ball(ball, body as never, dt, SIZE3D.ball);
    const nowOn = sk.now(body as never);
    if (i > 0) {
      const step = Math.hypot(body.x - last.x, body.y - last.y);
      if (step > maxStep) { maxStep = step; stepAt = `${move.id} ${t.toFixed(2)}`; }
      if (lastBall && ball.distanceTo(lastBall) > maxBall) { maxBall = ball.distanceTo(lastBall); ballAt = `${move.id} ${(t - flickAt).toFixed(2)}`; }
    }
    const lag = Math.hypot(spot.x - body.x, spot.y - body.y);
    if (lag > maxLag) { maxLag = lag; lagAt = `${move.id} ${(t - flickAt).toFixed(2)}`; }
    // every bone's turn a frame, in the world (a bad hand-over shows here)
    const Q = new Map<string, THREE.Quaternion>();
    for (const n of ["Hips", "Spine", "Head", "LeftUpLeg", "RightUpLeg", "LeftLeg", "RightLeg", "LeftArm", "RightArm"]) Q.set(n, m.b.bones[n].getWorldQuaternion(new THREE.Quaternion()));
    if (lastQ) Q.forEach((v, n) => {
      const a = (lastQ!.get(n)!.angleTo(v) * 180) / Math.PI;
      if (n === "Hips" ? a > maxTurn : a > maxBoneTurn) { if (n === "Hips") { maxTurn = a; turnAt = `${move.id} ${(t - flickAt).toFixed(2)}`; } else { maxBoneTurn = a; boneAt = `${n} ${move.id} ${(t - flickAt).toFixed(2)}`; } }
    });
    lastQ = Q;
    if (nowOn && nowOn.out < 0) {
      const info = set.info[nowOn.clip];
      info.touches.forEach(([tt, foot], k) => {
        if (k > seenTouch && nowOn.t >= tt && (was?.t ?? 0) < tt) {
          seenTouch = k;
          if (firstTouch < 0) firstTouch = t - flickAt;
          if (info.touches[k][2] !== "sole") touchGaps.push(gap(m, foot, ball, 0.11 * SIZE3D.ball));
          if (k === info.touches.length - 1) latest = Math.max(latest, t - flickAt);
        }
      });
    }
    if (was && was.out < 0 && nowOn && nowOn.out >= 0) longest = Math.max(longest, t - flickAt);
    last = { x: body.x, y: body.y, yaw: body.yaw }; lastBall = ball.clone();
  }
  played++;
}
const big = Math.max(...touchGaps.map(Math.abs));
ok(played === SKILL_MOVES.filter((m) => m.flick).length * 2, `${played} runs: every flick move, to either side`);
ok(maxStep < 0.21, `he never jumps: at most ${maxStep.toFixed(2)} m in a frame (${stepAt})`);
ok(maxLag < 2.6, `he is never more than ${maxLag.toFixed(1)} m from where the match has him (${lagAt} s after the flick)`);
ok(maxTurn < 24, `his hips never snap: at most ${maxTurn.toFixed(0)} degrees a frame (${turnAt})`);
ok(maxBoneTurn < 60, `nor any other bone: ${maxBoneTurn.toFixed(0)} degrees a frame (${boneAt})`);
ok(maxBall < 0.45, `the ball never jumps: at most ${maxBall.toFixed(2)} m in a frame (${ballAt})`);
ok(latest < 0.62 && longest < 0.85, `the last touch comes within ${latest.toFixed(2)} s of the flick, and he is running again within ${longest.toFixed(2)} s`);
ok(big < 9, `and the boot meets the ball there too: worst ${big.toFixed(1)} cm over ${touchGaps.length} touches`);
ok(Object.values(set.info).every((i) => !i.touches.length || leaveAt(i).t > i.touches[i.touches.length - 1][0]) && SKILL_MOVES.every((m) => ([1, -1] as const).every((s) => set.info[clipToSide(set, m.id, s)!].side === s)), "every clip has a boot to leave on, and goes out of the side the thumb went");

console.log("The men you sell (real runs of the 2D game, a player who flicks the other way 0.25 s after the arrow)");
{
  const rngOf = (a: number) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const extra = await man("h2");
  men.push(extra);
  const dt = 1 / 60, kinds: FlickKind[] = ["sell", "out", "cut"], names = { sell: ["bodyfeint", "stepover", "stepburst", "elastico"], out: ["ballroll", "croqueta", "fakeflick", "roulette"], cut: ["chop", "fakeshot"] };
  let sold = 0, close = 9, closeAt = "", jump = 0, jumpAt = "", spin = 0, spinAt = "", bone = 0, boneAt2 = "", back = 0, tackled = 0, wentWrong = 0, low = 9;
  const seen: Record<string, number> = {};
  for (let seed = 1; seed <= 24; seed++) {
    const run = newRun({ pace: 100, oppStrength: 78, waveSizes: [1, 2, 1].slice(0, 1 + (seed % 3)), rng: rngOf(seed * 77), mates: 2 });
    const kind = kinds[seed % 3], sk = createSkillPlay(T, new THREE.Group(), { loadAsync: () => Promise.reject(new Error("no")) }, loopInfo, set);
    const mk = (m: Man, sid: string, x: number, y: number, vy: number, yaw: number) => {
      for (const x2 of Object.values(m.p.actions) as THREE.AnimationAction[]) x2.setEffectiveWeight(0);
      const b = { p: m.p, m, sid, play: new ClipPlayer(T, m.p.actions), state: "run", x, y, vx: 0, vy, yaw, last: null as null | { x: number; y: number }, q: null as null | Map<string, THREE.Quaternion>, side0: 0 };
      b.play.play(sid === "you" ? "sprint" : "run", { fade: 0 });
      return b;
    };
    const you = mk(men[0], "you", run.x, run.y, -7.4, Math.PI), them = run.defenders.map((d, i) => mk(men[1 + (i % (men.length - 1))], `td${i}`, d.x, d.y, 2.6, 0));
    const gone: GoneIn = new Map(), saw = new Map<number, number>();
    let skill: { id: string; dir: 1 | -1; n: number } | null = null, flicks = 0;
    for (let i = 0; i < 700 && run.phase === "running"; i++) {
      const before = run.defenders.map((d) => d.phase), t = i * dt;
      stepRun(run, dt);
      run.defenders.forEach((d, k) => { if (d.phase === "telegraph" && before[k] !== "telegraph") saw.set(k, t); });
      const figs = [{ sid: "you", x: run.x, y: run.y, skill }, ...run.defenders.map((d, k) => ({ sid: `td${k}`, x: d.x, y: d.y, ...manGoingIn(gone, k, d, t) }))];
      for (const [k, t0] of saw) if (t - t0 >= 0.25) {
        saw.delete(k);
        const dir = (-run.defenders[k].commitSide) as 1 | -1;
        if (applyBurst(run, dir)) { skill = { id: names[kind][flicks % names[kind].length], dir, n: ++flicks }; sellMen(gone, run.defenders, dir, kind); }
      }
      sk.frame({ t, figures: figs, run: { line: { y: run.clearY, x0: 0, x1: 68 }, arrows: [], rings: [], rate: run.timeScale } } as unknown as EngineFrame);
      for (const b of [you, ...them]) {
        const f = figs.find((g) => g.sid === b.sid)!, k = b === you ? -1 : them.indexOf(b as never), d = k >= 0 ? run.defenders[k] : null;
        // engineView.placeFigure: he follows the 2D's spot, unless a move has him
        const go = followStep(b, f, dt);
        if (go.snapped) { b.x = f.x; b.y = f.y; b.vx = b.vy = 0; } else { b.vx += ((go.x - b.x) / dt - b.vx) * 0.2; b.vy += ((go.y - b.y) / dt - b.vy) * 0.2; b.x = go.x; b.y = go.y; }
        const was = sk.now(b as never);
        if (!sk.step(b as never, f as unknown as EngineFrameFigure, dt)) { b.play.update(dt); b.p.mixer.update(dt); }
        const on = sk.now(b as never);
        if (d && (f as { act?: unknown }).act) { tackled++; b.last = null; b.q = null; continue; }
        if (d && on && !was) { sold++; b.side0 = b.x; }
        if (d && on && b.last) {
          const id = on.clip.replace(MIRROR, "");
          if (d.phase === "beaten" && before[k] !== "beaten") { seen[id] = (seen[id] ?? 0) + 1; if ((b.x - b.side0) * d.commitSide > 0.35) wentWrong++; else console.log(`    ${on.clip}: only ${((b.x - b.side0) * d.commitSide).toFixed(2)} m the wrong way (run ${seed})`); }
          const j = Math.hypot(b.x - b.last.x, b.y - b.last.y);
          if (j > jump) { jump = j; jumpAt = `${on.clip} ${on.t.toFixed(2)} out ${on.out.toFixed(2)}`; }
          if (d.phase === "beaten" && Math.hypot(b.x - d.x, b.y - d.y) > 4.2 && j > 0.3) back++;
        }
        b.last = { x: b.x, y: b.y };
        b.m.b.bones.Hips.position.x = b.p.hipsRest.x; b.m.b.bones.Hips.position.z = b.p.hipsRest.z;
        b.m.b.root.position.set(b.x - 34, 0, b.y); b.m.b.root.rotation.set(0, b.yaw, 0);
        // two men share a body in this test (there are seven of them), so his bones are only followed while he is the only one
        if (d && on && them.length < men.length) {
          b.m.b.root.updateMatrixWorld(true);
          const Q = new Map<string, THREE.Quaternion>();
          for (const n of ["Hips", "Spine", "Head", "LeftUpLeg", "RightUpLeg", "LeftLeg", "RightLeg", "LeftArm", "RightArm"]) Q.set(n, b.m.b.bones[n].getWorldQuaternion(new THREE.Quaternion()));
          if (b.q) Q.forEach((v, n) => {
            const a = (b.q!.get(n)!.angleTo(v) * 180) / Math.PI;
            if (n === "Hips" ? a > spin : a > bone) { if (n === "Hips") { spin = a; spinAt = `${on.clip} ${on.t.toFixed(2)} out ${on.out.toFixed(2)}`; } else { bone = a; boneAt2 = `${n} ${on.clip} ${on.t.toFixed(2)} out ${on.out.toFixed(2)}`; } }
          });
          b.q = Q;
          low = Math.min(low, b.m.b.bones.Hips.getWorldPosition(new THREE.Vector3()).y);
        }
        if (d && on && you.last) { const c = Math.hypot(b.x - you.x, b.y - you.y); if (c < close) { close = c; closeAt = `${on.clip} ${on.t.toFixed(2)}, you in ${sk.now(you as never)?.clip ?? "the run"} (run ${seed})`; } }
      }
    }
  }
  ok(sold >= 20 && Object.values(SOLD).every((id) => seen[id] >= 3), `${sold} men went in, sold every way (${Object.entries(seen).map(([k, v]) => `${k} ${v}`).join(", ")}; ${tackled ? "and some got the ball" : "nobody got the ball"})`);
  ok(wentWrong >= 0.9 * Object.values(seen).reduce((a, b) => a + b, 0), `${wentWrong} of ${Object.values(seen).reduce((a, b) => a + b, 0)} beaten men are well over to the wrong side as you pass`);
  ok(close > 0.6, `you never run through one: ${close.toFixed(2)} m from hips to hips at the closest (${closeAt})`);
  ok(jump < 0.21 && !back, `none jumps, and none is put back on his 2D spot: at most ${jump.toFixed(2)} m in a frame (${jumpAt})`);
  ok(spin < 24 && bone < 60, `none snaps round: hips ${spin.toFixed(0)}, any other bone ${bone.toFixed(0)} degrees a frame (${spinAt}; ${boneAt2})`);
  ok(low > 0.1 && low < 0.3, `the one who goes to ground is down on it (hips ${low.toFixed(2)} m up)`);
}

console.log("A step-over and no more (you run on; a man in front bites)");
{
  const dt = 1 / 60;
  for (const sells of [1, -1] as const) {
    const bodies = [men[0], men[3]].map((m, i) => {
      for (const x of Object.values(m.p.actions) as THREE.AnimationAction[]) x.setEffectiveWeight(0);
      const b = { p: m.p, m, play: new ClipPlayer(T, m.p.actions), state: "run", x: 34, y: i ? 52 : 60, vx: 0, vy: i ? 1 : -6, yaw: i ? 0 : Math.PI };
      b.play.play("run", { fade: 0 });
      return b;
    });
    const sk = createSkillPlay(T, new THREE.Group(), { loadAsync: () => Promise.reject(new Error("no")) }, loopInfo, set), gone: GoneIn = new Map();
    const him = { x: 34, y: 52, phase: "closing", commitSide: 1 as 1 | -1, bite: undefined as undefined | { dir: 1 | -1; n: number } };
    const spot = { x: 34, y: 60 }, ball = new THREE.Vector3();
    let across = 0, ballAcross = 0, lunge = 0, jump = 0, foot = 0, bites = 0, was = false, end = 0;
    const last = bodies.map((b) => ({ x: b.x, y: b.y }));
    for (let i = 0; i < 130; i++) {
      const t = i * dt; spot.y -= 6 * dt; him.y += 1 * dt;
      if (i === 30) him.bite = { dir: sells, n: 1 };          // 0.3 s after you began it, as the run decides it
      const figs = [{ sid: "you", ...spot, skill: i >= 12 ? { id: "stepover", dir: -sells, feint: true, n: 1 } : null }, { sid: "td0", x: him.x, y: him.y, ...manGoingIn(gone, 0, him, t) }];
      sk.frame({ t, figures: figs, run: { line: { y: 20, x0: 0, x1: 68 }, arrows: [], rings: [], rate: 1 } } as unknown as EngineFrame);
      bodies.forEach((b, k) => {
        const f = figs[k], dx = f.x - b.x, dy = f.y - b.y, d = Math.hypot(dx, dy), go = Math.min(d, 9.5 * dt);
        if (d > 1e-9) { b.x += (dx / d) * go; b.y += (dy / d) * go; }
        if (!sk.step(b as never, f as unknown as EngineFrameFigure, dt)) { b.play.update(dt); b.p.mixer.update(dt); }
        jump = Math.max(jump, Math.hypot(b.x - last[k].x, b.y - last[k].y)); last[k] = { x: b.x, y: b.y };
      });
      ball.set(spot.x - 34, set.ballR, spot.y - 0.9); sk.ball(ball, bodies[0] as never, dt, SIZE3D.ball);
      if (i > 45) { across = Math.max(across, Math.abs(bodies[0].x - 34)); ballAcross = Math.max(ballAcross, Math.abs(ball.x)); }
      if (i >= 12 && i < 30) {                                 // the boot that goes round goes to the side you sell
        const m = bodies[0].m; m.b.bones.Hips.position.x = m.p.hipsRest.x; m.b.bones.Hips.position.z = m.p.hipsRest.z;
        m.b.root.position.set(bodies[0].x - 34, 0, bodies[0].y); m.b.root.rotation.set(0, bodies[0].yaw, 0); m.b.root.updateMatrixWorld(true);
        for (const n of ["LeftFoot", "RightFoot"]) { const w = m.b.bones[n].getWorldPosition(new THREE.Vector3()); foot = Math.max(foot, (w.x - (bodies[0].x - 34)) * sells); }
      }
      lunge = Math.max(lunge, (bodies[1].x - 34) * sells);
      const on = !!sk.now(bodies[1] as never); if (on && !was) bites++; was = on; if (on) end = t;
    }
    const side = sells > 0 ? "right" : "left";
    ok(foot > 0.45, `sold to the ${side}: the boot goes round to the ${side} (${foot.toFixed(2)} m out)`);
    ok(across < 0.5 && ballAcross < 0.6, `he and the ball run straight on (at most ${across.toFixed(2)} and ${ballAcross.toFixed(2)} m across)`);
    ok(bites === 1 && lunge > 0.25 && end < 1.9, `the man lunges to the ${side}, once (${lunge.toFixed(2)} m), and is himself again by ${(end - 0.5).toFixed(2)} s later`);
    ok(jump < 0.21, `nobody jumps (${jump.toFixed(2)} m in a frame)`);
  }
}

if (fails) { console.error(`${fails} failed`); process.exit(1); }

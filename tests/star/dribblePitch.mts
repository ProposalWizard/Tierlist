/**
 * THE BIGGER PITCH WHILE YOU DRIBBLE (lib/star/dribblePitch.ts). The match stays on its own pitch, so what you see must be what it
 * decided: 100 shots, each drawn on the big pitch, against the engine's own answer (in, saved, off the frame, wide), the spot it
 * crosses the line, how fast it looks, and that it never jumps. Plus: the two pitches are one to one, the lines are where the men think
 * they are, and nobody in a build-up runs faster than a man or waits longer than before.
 */
import { buildScenario, initDefenders, launch, stepBall, stepDefenders, stepKeeper, stepReactions, type ScenarioKind } from "../../lib/star/canvasEngine";
import { aimFromBig, aimToBig, ballToBig, BigPicture, bigGround, DRIBBLE_PITCH, fromBig, leadOnBig, onBig, toBig } from "../../lib/star/dribblePitch";
import type { EngineFrame } from "../../lib/star/engineFrame";
import type { LeadIn } from "../../lib/star/leadIn";
import { FIELD } from "../../lib/star/carryBrain";
import { POST_L, POST_R } from "../../lib/star/pitch";
import { coversUs } from "../../lib/star/style3d/playCam";
import { mulberry32 } from "../../lib/star/season";

const bad: string[] = [], ok = (c: boolean, s: string) => { if (!c) bad.push(s); };
type P = { x: number; y: number };
const gap = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);

for (const k of [1.2, DRIBBLE_PITCH, 1.5]) {
  const rng = mulberry32(5);
  let off = 0, turn = 0;
  for (let i = 0; i < 4000; i++) {
    const p = { x: rng() * 68, y: rng() * 70 - 2 };
    off = Math.max(off, gap(p, fromBig(toBig(p, k), k)));
    const b = { x: 8 + rng() * 52, y: 12 + rng() * 34 }, a = rng() * Math.PI * 2, d = { x: Math.cos(a), y: Math.sin(a) }, e = aimToBig(b, aimFromBig(b, d, k), k);
    turn = Math.max(turn, gap(d, e));
  }
  ok(off < 1e-4, `x${k}: there and back is ${off.toFixed(5)} m off`);
  ok(turn < 1e-3, `x${k}: a pull does not come back as itself (${turn.toFixed(4)})`);
  for (const p of [{ x: 30, y: 0 }, { x: 37.6, y: 2 }, { x: 43, y: 5.4 }]) ok(gap(p, toBig(p, k)) < 1e-9, `x${k}: the six-yard box is not the match's own`);
  const g = bigGround(k), box = toBig({ x: 34 + 20.16, y: 16.5 }, k);
  ok(gap(box, { x: 34 + g.box[0], y: g.box[1] }) < 1e-9, `x${k}: the corner of the box is not where the grass has it`);
  // the D and the centre circle are circles for the men too
  for (const a of [0.7, 1.2, 1.57, 2.2]) for (const [cy, big] of [[11, 11], [52.5, g.len / 2]]) { const q = { x: 34 + 9.15 * Math.cos(a), y: cy + 9.15 * Math.sin(a) }; if (q.y > 16.5) ok(Math.abs(gap(toBig(q, k), { x: 34, y: big }) - 9.15 * k) < 1e-6, `x${k}: a circle is an egg`); }
}

const k = DRIBBLE_PITCH, N = 100, DT = 1 / 60, count: Record<string, number> = {}, fast: number[] = [], bends: number[] = [];
let crossed = 0, worstLine = 0, worstHand = 0, worstBlock = 0, worstPost = 0, touches = 0, worstJump = 0, disagree = 0;
const KINDS: ScenarioKind[] = ["long_range", "through_ball"];
for (let n = 0; n < N; n++) {
  const rng = mulberry32(900 + n * 37), sc = buildScenario(KINDS[n % 2], rng, 60, 60, 60);
  sc.ball.x = 34 + (rng() - 0.5) * 34; sc.ball.y = 15 + rng() * 17; sc.player.x = sc.ball.x + 0.4; sc.player.y = sc.ball.y + 0.7;
  initDefenders(sc, rng);
  const to = { x: 34 + (rng() - 0.5) * 9.4 }, d = { x: to.x - sc.ball.x, y: -sc.ball.y }, view = new BigPicture();
  const ball = launch(sc, d, 0.62 + rng() * 0.36, { cx: (rng() - 0.5) * 0.6, cy: -rng() * 0.45 }, { power: 70, technique: 70 }, rng);
  const draw = (t: number, run: boolean) => view.frame({
    t, phase: run ? "tdDribble" : "flight", kind: sc.kind, ...(run ? { run: { line: { y: 0, x0: 0, x1: 68 }, arrows: [], rings: [], rate: 1, carry: true } } : {}),
    ball: { x: ball.pos.x, y: ball.pos.y, z: ball.z, vx: run ? 0 : ball.vel.x, vy: run ? 0 : ball.vel.y, vz: 0, live: true, inNet: false },
    figures: [{ sid: "you", team: "us", ...sc.player }, ...sc.defenders.map((q, i) => ({ sid: `def${i}`, team: "them", x: q.x, y: q.y }))], keeper: { x: sc.keeper.x, y: sc.keeper.y },
    aim: null, ring: null, landing: null, leadIn: null, orders: null,
  } as unknown as EngineFrame, k);
  let was = draw(0, true).ball!, real = { ...ball.pos }, res: string | null = null, vel = { ...ball.vel }, t = 0, z0 = ball.z;
  const start = { ...was }, from = { ...ball.pos };
  let mid: P | null = null;
  for (let i = 0; i < 700 && !res; i++) {
    stepDefenders(sc, DT, ball.pos, false, ball); stepKeeper(sc, DT); stepReactions(sc, ball, DT, rng);
    res = stepBall(ball, sc, rng, DT); t += DT;
    const f = draw(t, false), b = f.ball!, step = gap(b, was), own = gap(ball.pos, real);
    // never a jump: it goes no more than twice as far as the match moved it, and a hand's breadth
    if (i) worstJump = Math.max(worstJump, step - own * 1.6);
    if (own > 0.1 && i > 2 && i < 12) fast.push(step / own);
    if (!mid && ball.pos.y < from.y / 2) mid = { x: b.x, y: b.y };
    // over the line: the same place, the same height, the same side of the post
    if (real.y > 0 && ball.pos.y <= 0) {
      const u = real.y / (real.y - ball.pos.y), xe = real.x + (ball.pos.x - real.x) * u, v = was.y / (was.y - b.y), xb = was.x + (b.x - was.x) * v, z = z0 + (ball.z - z0) * u;
      crossed++; worstLine = Math.max(worstLine, Math.abs(xe - xb));
      const inside = (x: number) => x > POST_L && x < POST_R && z < 2.44;
      if (inside(xe) !== inside(xb)) disagree++;
      if (mid) bends.push(Math.abs(mid.x - (start.x + (xb - start.x) * ((start.y - mid.y) / start.y))) - 0);
    }
    // the moment it is touched (its way changes): by him, in the picture too
    const turned = i ? Math.hypot(ball.vel.x - vel.x, ball.vel.y - vel.y) : 0;
    if (turned > 2.5) {
      const rel = (m: P, e: P) => Math.hypot(b.x - m.x - (ball.pos.x - e.x), b.y - m.y - (ball.pos.y - e.y));
      if (gap(sc.keeper, ball.pos) < 3) { touches++; worstHand = Math.max(worstHand, rel(f.keeper!, sc.keeper)); }
      sc.defenders.forEach((q, j) => { if (gap(q, ball.pos) < 1) { touches++; worstBlock = Math.max(worstBlock, rel(f.figures.find((g) => g.sid === `def${j}`)!, q)); } });
    }
    if (Math.abs(ball.pos.y) < 0.6 && Math.abs(ball.pos.x - 34) < 4.4) worstPost = Math.max(worstPost, gap(b, ball.pos)); // the frame of the goal
    vel = { ...ball.vel };
    was = { ...b }; real = { ...ball.pos }; z0 = ball.z;
  }
  count[res ?? "?"] = (count[res ?? "?"] ?? 0) + 1;
}
const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);
console.log(`100 shots: ${JSON.stringify(count)}`);
console.log(`  ${crossed} crossed the line, at most ${(worstLine * 100).toFixed(1)} cm from the match's own spot, ${disagree} on another side of a post; at the goal's frame ${(worstPost * 100).toFixed(1)} cm; of ${touches} touches, a keeper's ${(worstHand * 100).toFixed(1)} cm, a man's ${(worstBlock * 100).toFixed(1)} cm off`);
console.log(`  it looks ${mean(fast).toFixed(2)} x as fast as the match's (most ${Math.max(...fast).toFixed(2)}); worst jump ${(Math.max(0, worstJump) * 100).toFixed(1)} cm; bend against straight ${mean(bends).toFixed(2)} m`);
{ // the men's step runs between the big pitch's lines, and the real pitch is back after it, even when it breaks
  const was = JSON.stringify(FIELD), me = { x: 20, y: 40 }, k = 1.35; let sides = [0, 68], inside = "";
  const run = (breaks: boolean) => { try { onBig(k, [me], () => { inside = JSON.stringify(FIELD); if (breaks) throw new Error("broken step"); }, (a, b) => { sides = [a, b]; }); } catch { /* wanted */ } };
  for (const breaks of [false, true]) { run(breaks); ok(JSON.parse(inside).right > 79 && JSON.parse(inside).box > 18, "the brains do not have the big pitch's lines"); ok(JSON.stringify(FIELD) === was && sides[0] === 0 && sides[1] === 68 && gap(me, { x: 20, y: 40 }) < 1e-4, `the pitch is left big after a step${breaks ? " that broke" : ""}`); }
}
{ // only a man whose body covers you (or the ball, or the man you are taking on) is seen through
  const at = (x: number, bottom: number, tall: number, depth: number) => ({ x, half: tall * 0.22, top: bottom - tall, bottom, depth }), you = [at(0, 0.47, 0.075, 33)];
  ok(coversUs(at(0.15, 0.85, 0.12, 20), you) === 1 && coversUs(at(0, 0.7, 0.11, 24), you) === 1, "a man who covers nobody is seen through");
  ok(coversUs(at(0.01, 0.5, 0.09, 28), you) < 0.4, "a man in front of you hides you");
  ok(coversUs(at(0.01, 0.48, 0.076, 32.4), you) === 1, "a man in a tackle with you is seen through");
}
ok(crossed >= 25, `only ${crossed} crossed the line`);
ok(disagree === 0, `${disagree} shots are in for one and out for the other`);
ok(worstLine < 0.05, `a ball crosses the line ${worstLine.toFixed(2)} m from where the match has it`);
ok(worstPost < 0.06, `at the goal's frame it is ${worstPost.toFixed(2)} m off`);
ok(worstHand < 0.12, `a save is drawn ${worstHand.toFixed(2)} m off his hand`);
ok(worstBlock < 0.25, `a block is drawn ${worstBlock.toFixed(2)} m off him`);
ok(worstJump < 0.12, `the ball jumps ${worstJump.toFixed(2)} m`);
ok(mean(fast) < 1.32, `the shot looks ${mean(fast).toFixed(2)} x too fast`);

// a build-up: 8 s, three passes, a man running flat out
const lead: LeadIn = { durS: 8, passStart: [1, 3.4, 6], passEnd: [2.1, 4.5, 7.6], passMen: [{ from: "a", to: "b" }, { from: "b", to: "c" }, { from: "c", to: "you" }] as unknown as LeadIn["passMen"], ballAt: (t) => ({ x: 20 + t, y: 60 - t * 3, z: 0 }), posAt: (key, t) => (key === "you" ? { x: 34, y: 60 - 7.4 * Math.min(t, 4) } : null) };
const big = leadOnBig(lead, k);
ok(big.durS <= lead.durS + 0.5, `the build-up is ${(big.durS - lead.durS).toFixed(2)} s longer`);
let top = 0; for (let t = 0; t < big.durS - 0.05; t += 0.05) top = Math.max(top, gap(toBig(big.posAt("you", t)!, k), toBig(big.posAt("you", t + 0.05)!, k)) / 0.05);
ok(top < 7.6, `a man who ran 7.4 m/s runs ${top.toFixed(1)} m/s on the big pitch`);
ok(big.passStart!.length === big.passEnd!.length && big.passStart!.every((s, i) => s >= 0 && s < big.passEnd![i]), "its passes are out of order");
ok(gap(big.ballAt(big.durS), lead.ballAt(8)) < 1e-6, "it does not end where the chance begins");
// a ball at a man's feet is by his boots, not a third further off
ok(Math.abs(gap(ballToBig({ x: 30.4, y: 30.3 }, [{ x: 30, y: 30 }], k), toBig({ x: 30, y: 30 }, k)) - 0.5) < 1e-6, "a ball at his feet is drawn away from them");

if (bad.length) { console.log("\nPROBLEMS"); bad.forEach((b) => console.log(" - " + b)); process.exit(1); }
console.log("dribblePitch ok");

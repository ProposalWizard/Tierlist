/** TAKE HIM ON (lib/star/takeOn.ts, RUL-3D-033): the right flick in time always beats him, the wrong one never does. */
import { mulberry32 } from "../../lib/star/season";
import { applyStick } from "../../lib/star/firstPersonDribble";
import { answerTo, fightChance, newTakeOn, REASONS, TAKE_ON, runsOn, takeOnChance, tellLen, type TakeOnFlick, type TakeOnReason, type TellKind } from "../../lib/star/takeOn";
import { play } from "../../scripts/take-on-measure.mts";

let fails = 0;
const ok = (c: boolean, m: string) => { if (!c) { fails++; console.error("  ✗ " + m); } else console.log("  ✓ " + m); };
const DT = 1 / 60;

/** Run at him until he shows something, then answer `after` seconds in. */
function answer(seed: number, pick: (right: TakeOnFlick, kind: TellKind) => TakeOnFlick, after: number, o = { technique: 60, pace: 80, opp: 60 }) {
  const s = newTakeOn({ ...o, rng: mulberry32(seed) }), k = s.takeOn!;
  let kind: TellKind | null = null, last = { x: s.x, y: s.y }, jump = 0;
  for (let i = 0; i < 900 && s.phase === "running"; i++) {
    const d = s.defenders[0];
    applyStick(s, 0, Math.hypot(s.x - d.x, s.y - d.y) < 3.2 && k.past === null ? 0.4 : 0.9);
    if (k.tell && !kind && k.tell.t >= after * k.tell.len) { kind = k.tell.kind; k.flick(s, pick(answerTo(k.tell), kind)); }
    k.step(s, DT);
    jump = Math.max(jump, Math.hypot(s.x - last.x, s.y - last.y)); last = { x: s.x, y: s.y };
  }
  return { s, kind, how: k.tries[0]?.how, jump };
}
const N = 300, seeds = Array.from({ length: N }, (_, i) => i + 1);

{
  const r = seeds.map((q) => answer(q, (f) => f, 0.4)).filter((x) => x.kind);
  ok(r.length > N * 0.9, `he shows you something in ${r.length} of ${N}`);
  ok(r.every((x) => x.how === "past" && (x.s.phase === "clear" || x.s.phase === "fouled")), "the right flick while it shows always gets you past him");
  ok(new Set(r.map((x) => x.kind)).size === 3, "he leans, dives in and sits back");
  ok(Math.max(...r.map((x) => x.jump)) < 0.25, `nobody jumps: at most ${Math.max(...r.map((x) => x.jump)).toFixed(2)} m in a picture`);
}
{
  const wrong = (f: TakeOnFlick, k: TellKind): TakeOnFlick => (f.kind === "side" ? { kind: "side", dir: -f.dir as 1 | -1 } : k === "sit" ? { kind: "side", dir: 1 } : { kind: "on" });
  const r = seeds.map((q) => answer(q, wrong, 0.4)).filter((x) => x.kind);
  ok(r.every((x) => x.s.phase === "lost" && x.how === "wrong"), "the wrong one: he has it, every time");
}
{
  const r = seeds.map((q) => answer(q, (f) => f, 1.01)).filter((x) => x.kind && x.how), won = r.filter((x) => x.s.phase === "clear").length;
  ok(r.every((x) => x.how === "late") && won > r.length * 0.2 && won < r.length * 0.8, `just too late is a fight: he comes out of ${won} of ${r.length}`);
}
{
  const r = seeds.map((q) => answer(q, () => ({ kind: "back" }), 0.4)).filter((x) => x.kind && x.kind !== "dive");
  ok(r.every((x) => x.how === "safe"), "pulling it back from a man who is not diving in loses nothing");
}
ok(tellLen(90, 0.6) > tellLen(40, 0.6) * 1.2 && tellLen(60, 0.9) < tellLen(60, 0.5), "a better dribbler sees it longer, a better defender shows it less");
ok(fightChance(90, 0.6) > fightChance(40, 0.6), "a better dribbler wins more of the fights");
{
  // your body in the way: he can't reach it for a while, then he has to lean, and you roll him
  let safe = 0, rolled = 0, n = 0;
  for (const q of seeds) {
    const s = newTakeOn({ technique: 60, pace: 60, opp: 60, rng: mulberry32(q) }), k = s.takeOn!; let held = 0;
    for (let i = 0; i < 900 && s.phase === "running"; i++) {
      const d = s.defenders[0], g = Math.hypot(s.x - d.x, s.y - d.y);
      if (g < 3.6 && !k.tell && !k.move && k.past === null) k.hold = true;
      applyStick(s, 0, k.hold ? 0 : 0.9);
      if (k.holdT > 0) held = Math.max(held, k.holdT);
      if (k.hold && k.tell && k.tell.t > 0.25) k.flick(s, answerTo(k.tell));
      k.step(s, DT);
    }
    if (held > 0.3) { n++; if (held > 0.5 || s.phase === "clear") safe++; if (s.phase === "clear") rolled++; }
  }
  ok(n > N * 0.6 && rolled > n * 0.8, `holding him off works: past him in ${rolled} of ${n}`);
}
{
  const t: number[] = []; let reasons = 0;
  for (const id of Object.keys(REASONS) as TakeOnReason[]) { const s = play(70, 70, 60, 5, id); if (REASONS[id].ends.includes(takeOnChance(s).kind)) reasons++; }
  for (let i = 0; i < 400; i++) { const s = play(65, 65, 65, i); if (s.phase === "clear") t.push(s.elapsed); }
  ok(reasons === 3, "every reason ends in its own kind of chance");
  ok(Math.max(...t) <= TAKE_ON.time && Math.min(...t) > 2.5, `it takes ${Math.min(...t).toFixed(1)} to ${Math.max(...t).toFixed(1)} s to get past him`);
}
{
  const past = (tech: number, pace: number, thumb?: "guesses" | "nothing") => seeds.filter((q) => play(tech, pace, 65, q, undefined, thumb).phase === "clear").length / N;
  const w = past(40, 50), m = past(65, 65), g = past(90, 85);
  ok(w < m && m <= g && w > 0.3, `weak, middle and strong get past: ${[w, m, g].map((v) => Math.round(v * 100) + "%").join(", ")}`);
  ok(past(65, 65, "guesses") < 0.3 && past(65, 65, "nothing") === 0, "flicking without looking does not work, and nor does running at him");
}
{
  // the match's own run, won: he does not stop dead on the line, and he does not run into the goal
  const s = newTakeOn({ technique: 60, pace: 80, opp: 60, rng: mulberry32(3) }), v = { x: 0.5, y: -6.5 }; s.y = 12;
  let was = s.y, most = 0; for (let i = 0; i < 75; i++) { runsOn(s, v, DT); most = Math.max(most, was - s.y); was = s.y; }
  ok(12 - s.y > 1.2 && 12 - s.y < 3 && most < 0.12, `won, he eases off over ${(12 - s.y).toFixed(1)} m`);
  s.y = 4; runsOn(s, { x: 0, y: -6 }, DT); ok(s.y === 4, "never closer to the goal than he should be");
}
if (fails) { console.error(`\n${fails} failed`); process.exit(1); }
console.log("\nall good");

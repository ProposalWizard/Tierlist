/**
 * HOW OFTEN DOES EACH KIND OF PLAYER GET PAST: today's run against the new one (RUL-3D-033 asks for it before the match gets it).
 *   npx tsx scripts/take-on-measure.mts [runs]
 * The same thumb plays both: it sees what the man does, takes a human time to answer (0.42 s, give or take a tenth: it has three things to choose from), and reads him
 * wrong one time in twelve. Nobody has played these numbers: they compare the two, they do not say how hard it feels.
 */
import { mulberry32 } from "../lib/star/season";
import { newRun, stepRun, applyStick, applyBurst, pickWaveSizes, giveLegs } from "../lib/star/firstPersonDribble";
import { newLegs } from "../lib/star/legs";
import { answerTo, newTakeOn, REASONS, type TakeOnFlick, type TakeOnReason } from "../lib/star/takeOn";

const N = Number(process.argv[2]) || 1500, DT = 1 / 60;
const THUMB = { react: 0.42, spread: 0.14, wrong: 1 / 12 };
const react = (r: () => number) => THUMB.react + (r() + r() + r() - 1.5) * THUMB.spread * 1.6;
const pct = (n: number, d: number) => (d ? Math.round((100 * n) / d) : 0) + "%";

function today(tech: number, pace: number, opp: number) {
  let clear = 0, men = 0, t = 0;
  for (let i = 0; i < N; i++) {
    const r = mulberry32(1000 + i), h = mulberry32(77 + i);
    const s = newRun({ pace: 100, oppStrength: opp, waveSizes: pickWaveSizes(r, { minRounds: 3 }), rng: r });
    giveLegs(s, newLegs({ pace, energy: 90, bar: 100 } as never)); applyStick(s, 0, 0.8);
    const seen = new Map<number, number>();
    for (let k = 0; k < 60 * 25 && s.phase === "running"; k++) {
      s.defenders.forEach((d, j) => { if (d.phase === "telegraph" && !seen.has(j)) seen.set(j, s.elapsed / 1 + react(h)); });
      for (const [j, at] of seen) { const d = s.defenders[j]; if (at <= s.elapsed && at > 0) { seen.set(j, -1); if (d.phase === "telegraph" || d.phase === "committed") applyBurst(s, ((h() < THUMB.wrong ? 1 : -1) * d.commitSide) as 1 | -1); } }
      stepRun(s, DT);
    }
    if (s.phase === "clear") clear++;
    men += s.defenders.filter((d) => d.phase === "beaten").length; t += s.elapsed;
  }
  return `all the way ${pct(clear, N).padStart(4)}   men beaten ${(men / N).toFixed(1)}   ${(t / N).toFixed(1)} s`;
}

export function play(tech: number, pace: number, opp: number, seed: number, reason?: TakeOnReason, thumb: "reads" | "guesses" | "nothing" = "reads") {
  const s = newTakeOn({ technique: tech, pace, opp, reason, rng: mulberry32(1000 + seed) }), h = mulberry32(77 + seed), k = s.takeOn!;
  let seen = 0, at = Infinity, f: TakeOnFlick | null = null, guess = 1.6 + h();
  for (let i = 0; i < 60 * 12 && s.phase === "running"; i++) {
    const d = s.defenders[0], gap = Math.hypot(s.x - d.x, s.y - d.y);
    applyStick(s, 0, gap < 3.2 && s.takeOn!.past === null ? 0.45 : 0.9);
    if (thumb === "reads" && k.tell && k.shown !== seen) {
      seen = k.shown; at = s.elapsed + react(h); f = answerTo(k.tell);
      if (h() < THUMB.wrong) f = f.kind === "side" ? { kind: "side", dir: -f.dir as 1 | -1 } : { kind: "side", dir: h() < 0.5 ? 1 : -1 };
    }
    if (thumb === "guesses" && s.elapsed > guess && gap < 4) { const r = h(); k.flick(s, r < 0.6 ? { kind: "side", dir: r < 0.3 ? 1 : -1 } : r < 0.8 ? { kind: "back" } : { kind: "on" }); guess = s.elapsed + 0.7; }
    if (f && s.elapsed >= at) { k.flick(s, f); f = null; }
    k.step(s, DT);
  }
  return s;
}

function fresh(tech: number, pace: number, opp: number, thumb?: "reads" | "guesses" | "nothing") {
  const e: Record<string, number> = {}; const ts: number[] = [];
  for (let i = 0; i < N; i++) { const s = play(tech, pace, opp, i, undefined, thumb); e[s.phase] = (e[s.phase] ?? 0) + 1; ts.push(s.elapsed); }
  ts.sort((a, b) => a - b);
  return `past him ${pct(e.clear ?? 0, N).padStart(4)}   fouled ${pct(e.fouled ?? 0, N).padStart(3)}   lost ${pct(e.lost ?? 0, N).padStart(4)}   ${ts[N >> 1].toFixed(1)} s (${ts[Math.floor(N * 0.05)].toFixed(1)} to ${ts[Math.floor(N * 0.95)].toFixed(1)})`;
}

if (process.argv[1]?.endsWith("take-on-measure.mts")) {
  const men: [string, number, number][] = [["weak   (dribbling 40, pace 50)", 40, 50], ["middle (dribbling 65, pace 65)", 65, 65], ["strong (dribbling 90, pace 85)", 90, 85]];
  console.log(`${N} runs each. TODAY (the match's own: 3 or more waves, men at 100)`);
  for (const [n, t, p] of men) console.log("  ", n, today(t, p, 100));
  for (const opp of [45, 65, 85]) { console.log(`NEW, one man of ${opp}`); for (const [n, t, p] of men) console.log("  ", n, fresh(t, p, opp)); }
  console.log("NEW, middle against 65: flicks without looking", fresh(65, 65, 65, "guesses")); console.log("NEW, middle against 65: never flicks        ", fresh(65, 65, 65, "nothing"));
  void REASONS;
}

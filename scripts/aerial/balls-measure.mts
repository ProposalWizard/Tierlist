/**
 * THE EIGHT BALLS BY DIVISION (lib/star/style3d/ballTypes.ts BALL_MIX), before and after: how often each comes, your goals a
 * match, and how many of each go in for a weak, an average and a strong player. The real unseen match (hiddenMatch) hands out
 * the chances, makeChance makes them, the engine plays every shot (tests/star/shotLab.ts) with one assumed thumb.
 *   npx tsx scripts/aerial/balls-measure.mts [--n=200 matches a division] [--shots=800 a ball and player]
 */
import { readFileSync } from "node:fs";
import * as HM from "../../lib/star/hiddenMatch";
import { makeChance, PictureMemory, type MadeChance } from "../../lib/star/chanceMaker";
import { newSelectionMemory } from "../../lib/star/scenarioSelect";
import { BALL_MIX, BALL_TYPES, ballOf } from "../../lib/star/style3d/ballTypes";
import * as RMH from "../../lib/star/fhr/realMomentHighlights";
import { applyAirborne } from "../../lib/star/airborneChance";
import { botStrike, type AirKind, type AirStrikeOut } from "../../lib/star/airControl";
import type { Scenario } from "../../lib/star/canvasEngine";
import { mulberry32 } from "../../lib/star/season";
import { CX, POST_L, POST_R } from "../../lib/star/pitch";
import { shoot, type LabOptions } from "../../tests/star/shotLab";

const arg = (k: string, d: number) => Number(process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d);
const N = arg("n", 200), SHOTS = arg("shots", 800);
// --sd: the thumb's timing error (0.13 s with no ring, 0.085 s with one); --early / --late: the window (EYES_WINDOW). --types: only the last table.
const THUMB = { timeSd: arg("sd", 0.13), aimSd: 0.3, powSd: 0.1 }, WIN = process.argv.some((a) => a.startsWith("--early=")) ? { early: arg("early", 1), late: arg("late", 1) } : undefined;
const SHOOT = new Set(["one_on_one", "tight_angle", "long_range", "header", "volley"]);

function goes(sc: Scenario, seed: number, skill: number): boolean {
  const o: LabOptions = { skills: { power: skill, technique: skill }, scenario: sc };
  if (sc.kind === "header" || sc.kind === "volley") {
    const kind = sc.kind as AirKind; let st: AirStrikeOut | null = null;
    o.thumbFor = (s, r) => {
      const far = s.keeper.x < CX ? 1 : -1, side = r() < 0.75 ? far : -far, inset = 0.35 + r() * 0.6, targetX = side > 0 ? POST_R - inset : POST_L + inset;
      st = botStrike("eyes", kind, s.ball, targetX, skill, mulberry32((seed ^ 0x51ab) >>> 0), THUMB, WIN);
      return { aimErrDeg: 0, power: st.aim.power, contact: { cx: st.contact.cx, cy: st.contact.cy }, intent: "placed", targetX, aimX: s.ball.x + (st.aim.dir.x / -st.aim.dir.y) * s.ball.y };
    };
    o.afterLaunch = (ball, s) => { const c = st!.contact; applyAirborne(ball, s, { kind, lift: c.lift, cx: c.cx, cy: c.cy, tech: skill, aerial: skill }); };
  }
  return shoot(sc.kind, seed, o).goal;
}
const nameOf = (m: MadeChance) => (m.how === "real" ? `real ${m.sc.kind}` : ballOf(m.sc as never)?.id ?? `old ${m.sc.kind}`);

RMH.setRealMomentPool(RMH.buildRealMomentPool(JSON.parse(readFileSync("data/realmoments/tracked.json", "utf8")), JSON.parse(readFileSync("data/realmoments/tracks.json", "utf8"))));
const DIV: [string, number, number][] = [["National League", 55, 45], ["League Two", 60, 52], ["League One", 65, 58], ["Championship", 71, 66], ["Premier League", 79, 76]];
console.log(`${N} matches a division, a striker, the same seeds before and after`);
if (!process.argv.includes("--types")) DIV.forEach(([name, level, skill], column) => {
  for (const on of [false, true]) {
    const n: Record<string, number> = {}, per: number[] = []; let all = 0, still = 0, air = 0, airGoals = 0;
    const memory = new PictureMemory(`${name}${on}`, false);
    for (let m = 0; m < N; m++) {
      const seed = 1000 + m * 7919, rng = mulberry32(seed), pick = mulberry32((seed ^ 0x8ba11) >>> 0), st = HM.newMatch(rng), selection = newSelectionMemory();
      const sk = { pace: skill, power: skill, technique: skill, vision: skill };
      const inp = { teamStrength: level, oppStrength: level, playerSkill: skill, home: true, pace: skill, freeKick: skill, canTakeCorners: true, position: "ST", energy: 90, energyMode: "medium", impactSub: false, talisman: false, matchFlow: true, context: { playstyle: "balanced", teamRelationship: 60, fanRelationship: 60, skills: sk }, livePenalties: true, fergie: { from: 90, to: 93 } } as unknown as HM.HiddenMatchInputs;
      let g = 0, k = 0;
      for (;;) {
        const step = HM.advanceUntilInvolved(st, inp, rng, 93);
        if (!step.request) break;
        k++; all++;
        if (!step.request.dribble) {
          const s = (seed + k * 104729) >>> 0;
          const made = makeChance({ source: { from: "request", request: step.request, position: "ST" }, rng: mulberry32(s), memory, selection, strength: { keeper: level, team: 60, vision: skill }, ...(on ? { airBall: { column, u: pick() } } : {}) });
          if (made.sc.kind === "cutback") still++;
          if (SHOOT.has(made.sc.kind)) {
            const in_ = goes(made.sc, s, skill); if (in_) g++;
            if (made.sc.kind === "header" || made.sc.kind === "volley") { const id = nameOf(made); n[id] = (n[id] ?? 0) + 1; air++; if (in_) airGoals++; }
          }
        }
        HM.resolveScenario(st, rng() < 0.25 ? "goal" : "saved");
      }
      per.push(g);
    }
    const mean = per.reduce((a, b) => a + b, 0) / N, sd = Math.sqrt(per.reduce((a, b) => a + (b - mean) ** 2, 0) / N / N);
    console.log(`${name.padEnd(16)} ${on ? "after " : "before"} chances ${(all / N).toFixed(2)}  headers+first-time ${(air / N).toFixed(2)}  your shots in a match ${mean.toFixed(3)} (chance ±${(2 * sd).toFixed(2)})  of those from the air ${(airGoals / N).toFixed(3)}  still cut-backs ${still}  timed ${n.cutback ?? 0}  | ${Object.entries(n).sort((a, b) => b[1] - a[1]).map(([i, c]) => `${i} ${c}`).join(", ")}`);
  }
});

console.log(`\nIn 100 of each, how many go in: weak 30 / average 60 / strong 90 (${SHOTS} each)`);
const cell = (kind: "header" | "volley", id: string | null) => [30, 60, 90].map((skill) => {
  let g = 0, column = 4, u = 0;
  if (id) { const own = BALL_TYPES.filter((b) => b.kind === kind), sum = own.reduce((a, b) => a + BALL_MIX[b.id][column], 0); let x = 0; for (const b of own) { if (b.id === id) { u = (x + BALL_MIX[id][column] / 2) / sum; break; } x += BALL_MIX[b.id][column]; } }
  const memory = new PictureMemory(`c${id}${skill}`, false);
  for (let i = 1; i <= SHOTS; i++) { const seed = (i * 7919 + kind.length * 104729) >>> 0; if (goes(makeChance({ source: { from: "kind", kind }, rng: mulberry32(seed), memory, ...(id ? { airBall: { column, u } } : {}) }).sc, seed, skill)) g++; }
  return ((100 * g) / SHOTS).toFixed(0).padStart(3);
}).join(" /");
for (const kind of ["header", "volley"] as const) { console.log(`${kind} before`.padEnd(22), cell(kind, null)); for (const b of BALL_TYPES.filter((q) => q.kind === kind)) console.log(`  ${b.name}`.padEnd(22), cell(kind, b.id)); }

import { firstHalfStats, managerHalfTimeLine } from "../../lib/star/halfTime";
import { halfTimeSplit, line } from "../../lib/star/matchLog";
import { newMatch, stepInvolved, resolveScenario, type RadarTick, type HiddenMatchInputs } from "../../lib/star/hiddenMatch";
import { mulberry32 } from "../../lib/star/season";

/** The half-time card (M8): real numbers from the minutes played, nothing from after the break. */
let bad = 0;
const check = (ok: boolean, what: string) => { if (!ok) { bad++; console.error("FAIL " + what); } };
const inputs = { teamStrength: 78, oppStrength: 74, home: true, playerSkill: 75, pace: 75, freeKick: 75, position: "ST", matchFlow: true } as HiddenMatchInputs;

let shots = 0, theirs = 0, poss = 0; const N = 300, spread = new Set<number>();
for (let seed = 1; seed <= N; seed++) {
  const rng = mulberry32(seed), st = newMatch(rng), trace = new Map<number, RadarTick>();
  st.radarTrace = trace;
  let at45: string | null = null, goals = { user: 0, opponent: 0 };
  while (st.minute < 90) {
    const { request } = stepInvolved(st, inputs, rng, 90);
    if (request) resolveScenario(st, rng() < 0.3 ? "goal" : "saved");
    if (st.minute === 45 && !at45) { goals = { user: st.userScore, opponent: st.oppScore }; at45 = JSON.stringify(firstHalfStats(trace.values(), goals)); }
  }
  const s = firstHalfStats(trace.values(), goals);
  check(JSON.stringify(s) === at45, `seed ${seed}: second-half minutes leaked in`);
  check(s.shots.user >= goals.user && s.shots.opponent >= goals.opponent, "fewer shots than goals");
  check(s.possession.user + s.possession.opponent === 100, "possession adds up");
  shots += s.shots.user; theirs += s.shots.opponent; poss += s.possession.user; spread.add(s.possession.user);
}
console.log(`first half, ${N} matches: ${(shots / N).toFixed(1)} v ${(theirs / N).toFixed(1)} shots, ${(poss / N).toFixed(0)}% of the ball`);
check(shots / N > 2 && shots / N < 15 && spread.size > 10, "numbers a first half could have");
check(firstHalfStats([]).possession.user === 50, "nothing played yet");

const you = { goals: 0, assists: 0, passPct: 80, passes: 4, rating: 6.6 };
for (let seed = 0; seed < 4; seed++) for (const g of [0, 1, 2]) for (const as of [0, 1]) for (const [us, them] of [[0, 0], [1, 0], [3, 0], [0, 1], [0, 3]]) for (const energy of [80, 30]) for (const cans of [0, 2]) {
  const l = managerHalfTimeLine({ you: { ...you, goals: g, assists: as }, us, them, energy, cans, seed });
  check(l.length <= 130 && !/[—–]/.test(l), `line: ${l}`);
  check(/Drink/.test(l) === (energy < 50 && cans > 0), `the can: ${l}`);
}
console.log(managerHalfTimeLine({ you: { ...you, assists: 1 }, us: 1, them: 0, energy: 43, cans: 2, seed: 1 }));

// A skip stops at the break.
const q = [line("a", "play", 40), line("b", "play", 45), line("c", "play", 46), line("d", "play", 56)];
check(halfTimeSplit(q, false) === 2 && halfTimeSplit(q, true) === -1, "a skip stops at 45");
if (bad) process.exit(1);
console.log("PASS half time");

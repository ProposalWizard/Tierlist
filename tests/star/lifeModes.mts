/**
 * The four games the waiting stories needed (story world plan 5a, D1-D4; components/star/life/StoryModes.tsx).
 *  1. The four stories play now (not in WAITING_ARCS) and their talks open a mode the checker knows.
 *  2. The sprint (lib/star/life/sprint.ts): seeded; a faster man wins; a false start restarts; a tired
 *     man's bar is capped by his energy; holding the whole way beats saving it.
 *  3. The gym board (lib/star/life/gymBoard.ts): a steady thumb beats both records, a bad one beats neither.
 *  4. Keep-ups (lib/star/play3d/keepUps.ts): a steady thumb keeps it up to the hundred; the ball waits
 *     for your first tap, and untouched after it, it hits the grass at 0; her count is seeded and inside its range.
 *  5. The dice give each mode a result the story can read.
 *  6. Job D2's six (D5-D10): the duel, head tennis, the charity match and five-a-side round the engine's
 *     kicks (lib/star/life/storyGames.ts); karting (kart.ts) and the drive (drive.ts) played by their bots.
 */
import { ARCS, WAITING_ARCS } from "../../lib/star/life/arcBook.ts";
import { sprintStart, sprintStep, sprintResult, sprintBot, type SprintSetup } from "../../lib/star/life/sprint.ts";
import { BOARD_RECORD, beatsBoard, boardLiftFor } from "../../lib/star/life/gymBoard.ts";
import { startGame, stepGame, botHold } from "../../lib/star/gym/games.ts";
import { makeKeepUps, KID_COUNT, KEEP_UPS_MAX } from "../../lib/star/play3d/keepUps.ts";
import { diceActivity } from "../../lib/star/life/talk.ts";
import { buildTrack, kartStart, kartStep, kartResult, wantsThrottle } from "../../lib/star/life/kart.ts";
import { DRIVE, driveStart, driveStep, driveResult, driveBot, passengerLines } from "../../lib/star/life/drive.ts";
import { BED, callHeader, charityRest, charitySides, duelHisGo, fivesPicture, FIVES, headTennisOver } from "../../lib/star/life/storyGames.ts";
import { buildScenario, initDefenders } from "../../lib/star/canvasEngine.ts";
import { CX } from "../../lib/star/pitch.ts";
import { mulberry32 } from "../../lib/star/season.ts";
import type { LifeActivity } from "../../lib/star/life/types.ts";
import type { CareerState } from "../../lib/star/types.ts";

let fails = 0;
const check = (ok: boolean, msg: string) => { if (!ok) { fails++; console.error("FAIL:", msg); } else console.log("ok  ", msg); };

// 1. The stories
const STORIES: [string, string][] = [["arc-ten-minutes", "penalties"], ["arc-the-gym-board", "gym"], ["arc-keep-ups", "two-touch"], ["arc-the-race", "pace-sprint"],
  // job D2 (D5-D10)
  ["arc-legends-boots", "duel-1v1"], ["arc-head-tennis", "head-tennis"], ["arc-the-charity-match", "testimonial-match"],
  ["arc-the-karting", "karting"], ["arc-the-lift", "drive"], ["arc-wednesday-fives", "five-a-side"]];
check(WAITING_ARCS.length === 0, `no story waits for a game any more (${WAITING_ARCS.map((a) => a.id).join(", ") || "none"})`);
for (const [id, mode] of STORIES) {
  const arc = ARCS.find((a) => a.id === id);
  check(!!arc && !WAITING_ARCS.some((a) => a.id === id), `${id} plays now`);
  const modes = (arc?.beats ?? []).flatMap((b) => Object.values(b.event.talk?.nodes ?? {}).map((n) => n.activity?.mode).filter(Boolean));
  check(modes.includes(mode as LifeActivity["mode"]), `${id} opens "${mode}"`);
}

// 2. The sprint
const race = (setup: SprintSetup, plan: "smart" | "flat" = "flat") => {
  let s = sprintStart(setup);
  for (let i = 0; i < 3000 && s.phase !== "done"; i++) s = sprintStep(s, 1 / 60, sprintBot(s, plan), setup);
  return { s, r: sprintResult(s) };
};
const base: SprintSetup = { seed: 5, metres: 40, you: { pace: 60, energy: 100 }, him: { pace: 60 } };
const a = race(base), b = race(base);
check(a.r.yourTime === b.r.yourTime && a.r.hisTime === b.r.hisTime, "the same seed runs the same race");
check(a.r.yourTime! > 5 && a.r.yourTime! < 8, `40 m in a plausible time (${a.r.yourTime?.toFixed(2)} s)`);
check(race({ ...base, you: { pace: 80, energy: 100 } }).r.won, "pace 80 beats pace 60");
check(!race({ ...base, you: { pace: 40, energy: 100 } }).r.won, "pace 40 loses to pace 60");
const tired = sprintStart({ ...base, you: { pace: 60, energy: 50 } });
check(Math.abs(tired.you.legs.cap - 0.5) < 1e-9 && tired.you.legs.stamina.v <= 0.5, "at 50 energy the bar stops at half");
check(race({ ...base, you: { pace: 60, energy: 50 } }).r.yourTime! > a.r.yourTime!, "a tired man is slower");
check(race(base, "flat").r.yourTime! <= race(base, "smart").r.yourTime! + 1e-9, "holding the whole way is never slower than saving it");
{
  // press during "set": a false start, and the race starts again
  let s = sprintStart(base);
  while (s.phase !== "set") s = sprintStep(s, 1 / 60, false, base);
  s = sprintStep(s, 1 / 60, true, base);
  check(s.falseStarts === 1 && s.phase === "marks" && s.flash.what === "false-start", "a press before GO is a false start");
}

// 3. The gym board
check(boardLiftFor("bench") === "bench" && boardLiftFor("go") === "plank" && boardLiftFor(undefined) === "plank", "the reply picks the lift");
for (const lift of ["plank", "bench"] as const) {
  for (const [skill, want] of [[1, true], [0.3, false]] as const) {
    let g = startGame(lift, 1, 7);
    for (let i = 0; i < 60 * 60 && !(g as { done: boolean }).done; i++) g = stepGame(g, 1 / 60, botHold(g, skill));
    check(beatsBoard(lift, g) === want, `${lift}: a ${skill === 1 ? "steady" : "jumpy"} thumb ${want ? "beats" : "doesn't beat"} ${BOARD_RECORD[lift].words}`);
  }
}

// 4. Keep-ups
const you = { id: "you", name: "You", skills: { overall: 65, pace: 65, power: 65, technique: 60 } };
{
  const { world, state } = makeKeepUps({ seed: 3, you, autoYou: true });
  for (let i = 0; i < 60 * 160 && !state.over; i++) world.step(1 / 60);
  check(state.count === KEEP_UPS_MAX, `a steady thumb keeps it up to ${KEEP_UPS_MAX} (${state.count})`);
}
{
  const { world, state } = makeKeepUps({ seed: 3, you: { ...you, id: "y2" } });
  for (let i = 0; i < 60 * 5; i++) world.step(1 / 60);
  check(!state.over && !state.started && world.ball.z > 1, "before your first tap the ball waits in your hands");
  world.act({ kind: "tap" });
  for (let i = 0; i < 60 * 10 && !state.over; i++) world.step(1 / 60);
  check(state.started && state.over && state.count === 0, "one tap drops it; no touch after and it hits the grass at 0");
  const again = makeKeepUps({ seed: 3, you: { ...you, id: "y3" } }).state.kid;
  check(state.kid === again && state.kid >= KID_COUNT.min && state.kid <= KID_COUNT.max, `her count is seeded and in range (${state.kid})`);
}

// 6. Job D2's games (the logic round the engine's kicks; the kicks are the engine's own)
{
  // the duel: his goes are seeded, and a quick, strong defender stops more of them
  const goes = (pace: number) => Array.from({ length: 400 }, (_, i) => duelHisGo(mulberry32(i), 72, pace, pace).scored).filter(Boolean).length;
  check(goes(80) < goes(50), `the duel: a quicker defender lets in fewer (${goes(80)} v ${goes(50)} of 400)`);
  check(duelHisGo(mulberry32(4), 72, 60, 60).scored === duelHisGo(mulberry32(4), 72, 60, 60).scored, "the duel: his go is seeded");
}
{
  // head tennis: the calls
  check(callHeader(null, null) === "short" && callHeader(BED.h - 0.1, { x: CX, y: 0, z: 1 }) === "bed", "head tennis: short of the bed, and into it");
  check(callHeader(1.2, { x: CX + 1, y: 0, z: 1.5 }) === "in" && callHeader(1.2, { x: CX + 9, y: 0, z: 1.5 }) === "wide" && callHeader(1.2, { x: CX, y: 0, z: 4 }) === "ceiling", "head tennis: over and in, wide, off the ceiling");
  check(!headTennisOver(10, 10) && headTennisOver(11, 9) && headTennisOver(4, 11), "head tennis: first to eleven");
}
{
  // the charity match and five-a-side
  check(JSON.stringify(charitySides("locals v old pros")) === JSON.stringify(["Locals", "Old Pros"]), "charity match: the two sides from the story's words");
  const a = charityRest(77), b = charityRest(77);
  check(JSON.stringify(a) === JSON.stringify(b) && a.ours.every((m) => m > 0 && m < 40), `charity match: the rest of the game is seeded (${a.ours.length}-${a.theirs.length})`);
  let most = { d: 0, t: 0 };
  for (const kind of FIVES.kinds) for (let i = 0; i < 30; i++) {
    const rng = mulberry32(i * 7 + kind.length);
    const sc = buildScenario(kind, rng, 48, 60, 55);
    initDefenders(sc, rng);
    fivesPicture(sc);
    most = { d: Math.max(most.d, sc.defenders.length), t: Math.max(most.t, sc.teammates.length) };
  }
  check(most.d <= FIVES.outfield && most.t <= FIVES.outfield - 1, `five-a-side: never more than ${FIVES.outfield} of them or ${FIVES.outfield - 1} team-mates (${most.d}, ${most.t})`);
}
{
  // karting: seeded; lifting for the bends beats flat out; a clean lap about ten seconds
  const tr = buildTrack();
  const race = (pace: number | "flat", his = 65) => {
    let st = kartStart();
    const setup = { seed: 3, laps: 10, his };
    for (let i = 0; i < 60 * 600 && !st.done; i++) st = kartStep(st, tr, 1 / 60, pace === "flat" ? true : wantsThrottle(st.you, tr, pace), setup);
    return kartResult(st);
  };
  const good = race(1), flat = race("flat");
  check(good.won && good.spins === 0, `karting: on the limit wins with no spin (${good.yourTime?.toFixed(1)} s)`);
  check(!flat.won && flat.spins > 10, `karting: flat out spins (${flat.spins}) and loses`);
  check(good.yourTime! / 10 > 8 && good.yourTime! / 10 < 12, `karting: a clean lap about ten seconds (${(good.yourTime! / 10).toFixed(1)} s)`);
  check(JSON.stringify(race(0.97)) === JSON.stringify(race(0.97)), "karting: the same seed runs the same race");
}
{
  // the drive: the bot stops for red and goes round the van; flat out runs a red on some seeds; a slow drive hears him
  const lines = passengerLines("his mum, his digs, his finishing");
  check(lines.length >= 6 && lines[0].includes("Mum"), "the drive: his lines follow the story's topics");
  let clean = 0, heard = 0, flatReds = 0;
  for (let seed = 1; seed <= 12; seed++) {
    let st = driveStart(seed);
    while (!st.done) { const b = driveBot(st); st = driveStep(st, 1 / 60, b.go, b.steer, lines.length); }
    const r = driveResult(st);
    if (r.won) clean++;
    heard += r.lines;
    let f = driveStart(seed);
    while (!f.done) f = driveStep(f, 1 / 60, true, f.d > DRIVE.van.at - 20 && f.lane === 0 ? 1 : 0, lines.length);
    flatReds += driveResult(f).reds;
  }
  check(clean === 12, `the drive: a careful driver is on time with no red and no bump (${clean}/12)`);
  check(heard > 12, `the drive: he talks when you stop (${heard} lines over 12 drives)`);
  check(flatReds > 0, `the drive: never braking runs a red light (${flatReds} over 12 drives)`);
  let v = driveStart(1);
  while (!v.done) v = driveStep(v, 1 / 60, true, 0, lines.length);
  check(driveResult(v).bumps === 1 && !driveResult(v).won, "the drive: stay in your lane and you hit the van");
}

// 5. The dice
const c = { skills: { pace: 60, power: 60, technique: 60, vision: 60, freeKick: 60 } } as unknown as CareerState;
for (const [, mode] of STORIES) {
  const r = diceActivity(c, {} as never, { mode, name: "", dials: { shots: 1 }, score: "", canAbandon: true, fallback: null } as LifeActivity, mulberry32(9));
  check(r.byDice === true && Number.isFinite(r.score) && typeof r.won === "boolean", `the dice play "${mode}" (score ${r.score}, ${r.won ? "won" : "lost"})`);
}

console.log(fails ? `\n${fails} FAILED` : "\nlifeModes: all passed");
process.exit(fails ? 1 : 0);

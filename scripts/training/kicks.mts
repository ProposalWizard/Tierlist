/**
 * THE KICKING DRILLS, PLAYED BY A ROBOT in the match's own order (the shot lab's: tests/star/shotLab.ts): the men and
 * the keeper get set, he walks his line while you aim, the strike, his read of it, the flight at 1/180 s. One kick, and
 * the best kick a level has. Used by pass-rate.mts (how hard is each level) and by scripts/film/scenes/drills.mts.
 */
import { stageScene } from "../../lib/star/scenePicture";
import { DRILL_SCENE, buildStrikeFrom, type StrikeLevel, type StrikeSetup } from "../../components/star/TrainingMinigame";
import { levelConfig, levelSeedOf, easePowerLevel, type PowerLevel } from "../../lib/star/trainingLevelData";
import { skillForLevel } from "../../lib/star/trainingLevels";
import { gateCrossing, gateQuality, shotQuality } from "../../lib/star/trainingDrills";
import { markDrillFreeKick } from "../../lib/star/kindRules/freeKick";
import { setPieceSkills } from "../../lib/star/setPieces";
import { strikingPower } from "../../lib/star/strikePower";
import { initDefenders, launch, stepBall, stepDefenders, stepKeeper, stepReactions } from "../../lib/star/canvasEngine";
import { brainAim, brainSetup, brainStep, brainStrike } from "../../lib/star/keeperBrain";
import { stepKind, strikeKind } from "../../lib/star/kindRules";
import { mulberry32 } from "../../lib/star/season";
import { CX } from "../../lib/star/pitch";

export type StrikeKind = "power" | "technique" | "freeKick";
/** deg = turned from the line to the target (the goal's middle, or the gate), power 0..1, cx/cy = where on the ball (-1..1, right and down). */
export interface Kick { deg: number; power: number; cx: number; cy: number }

const DT = 1 / 180;
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

export function rowAndSeed(kind: StrikeKind, level: number, skill: number): { row: StrikeLevel; seed: number } {
  const row = kind === "power" ? (easePowerLevel(level, skill, (m) => levelConfig("power", m) as PowerLevel) as StrikeLevel) : (levelConfig(kind, level) as StrikeLevel);
  return { row, seed: levelSeedOf(kind, level, row as { seed?: number }) };
}

/** Where the ball goes for a kick: a unit vector on the pitch. */
export function kickDir(setup: StrikeSetup, k: Kick): { x: number; y: number } {
  const b = setup.scenario.ball;
  const to = setup.gate ? { x: setup.gate.centre.x - b.x, y: setup.gate.centre.y - b.y } : { x: CX - b.x, y: -b.y };
  const a = Math.atan2(to.y, to.x) + (k.deg * Math.PI) / 180;
  return { x: Math.cos(a), y: Math.sin(a) };
}

/** Your Power and Technique, when they are not the drill's own skill (a free kick is struck with all three). */
export interface Feet { power: number; technique: number }

/** One kick on a drill's picture: the drill's own score for it (0..1). */
export function scoreKick(kind: StrikeKind, setup: StrikeSetup, skill: number, k: Kick, salt: number, own: Feet = { power: skill, technique: skill }): number {
  const sc = kind === "freeKick" ? markDrillFreeKick(setup.scenario) : setup.scenario;
  const feet = setPieceSkills(own, skill, sc.kind), power = strikingPower(feet.power);
  const rng = mulberry32(salt), ks = sc.keeperStrength;
  initDefenders(sc, rng);
  // The drill's own picture (TrainingMinigame): no team-mates, and no keeper on an open goal or a gate.
  stageScene(sc, setup.openGoal ? { ...DRILL_SCENE.power, keeper: false } : DRILL_SCENE[kind]);
  brainSetup(sc, (salt ^ 0x4b7e) >>> 0, ks, { openPlay: 0.55 });
  for (let t = 0; t < 1.6; t += 1 / 60) { stepKeeper(sc, 1 / 60); brainAim(sc, 1 / 60); }
  const ball = launch(sc, kickDir(setup, k), k.power, { cx: k.cx, cy: k.cy }, { ...feet, power }, rng);
  brainStrike(sc, ball, (salt ^ 0x6b1e5) >>> 0);
  const rule = strikeKind(sc, ball, mulberry32((salt ^ 0x6b1d) >>> 0), { keeperStrength: ks, power, technique: feet.technique });
  let prev = { x: ball.pos.x, y: ball.pos.y, z: ball.z };
  for (let i = 0; i < 180 * 7; i++) {
    stepDefenders(sc, DT, ball.pos, false, ball);
    stepKeeper(sc, DT);
    stepReactions(sc, ball, DT, rng);
    stepKind(sc, ball, DT, rule);
    brainStep(sc, ball, DT);
    const res = stepBall(ball, sc, rng, DT);
    const now = { x: ball.pos.x, y: ball.pos.y, z: ball.z };
    if (setup.gate && setup.gateCfg) {
      const c = gateCrossing(prev, now, setup.gate.centre.y);
      if (c) return gateQuality(c, setup.gateCfg, setup.gate.centre.x);
      if (res) return 0;
    } else if (res) return shotQuality(res, ball.pos.x);
    prev = now;
  }
  return 0;
}

/** One kick at a training level. */
export function playKick(kind: StrikeKind, row: StrikeLevel, seed: number, skill: number, k: Kick, salt: number, own?: Feet): number {
  return scoreKick(kind, buildStrikeFrom(kind, row, mulberry32(seed)), skill, k, salt, own);
}

/**
 * The best kick a picture has: every direction, power and spot on the ball once, then the best few 60 times each with a
 * person's error (about 1 degree, 4% power, a little off on the ball). `rate` = how often that kick passes.
 */
export function bestKick(kind: StrikeKind, build: () => StrikeSetup, pass: number, skill: number, own?: Feet, salt = 1): { kick: Kick | null; rate: number; good: number; tried: number } {
  const found: { k: Kick; q: number }[] = []; let tried = 0;
  for (let deg = -26; deg <= 26; deg += 1.3) for (const power of [0.65, 0.8, 0.95]) for (const cx of [-0.8, -0.4, 0, 0.4, 0.8]) for (const cy of [-0.75, -0.4, 0, 0.35]) {
    const k = { deg, power, cx, cy }; tried++;
    const q = scoreKick(kind, build(), skill, k, 7, own);
    if (q >= pass) found.push({ k, q });
  }
  const rng = mulberry32(99 + salt);
  let rate = 0, kick: Kick | null = null;
  for (const { k } of found.sort((x, y) => y.q - x.q).filter((_, i, all) => i % Math.max(1, Math.floor(all.length / 14)) === 0).slice(0, 14)) {
    let ok = 0;
    for (let i = 0; i < 60; i++) {
      const q = scoreKick(kind, build(), skill, { deg: k.deg + gauss(rng), power: Math.min(1, k.power * (1 + 0.04 * gauss(rng))), cx: k.cx + 0.08 * gauss(rng), cy: k.cy + 0.08 * gauss(rng) }, i + 1, own);
      if (q >= pass) ok++;
    }
    if (ok / 60 > rate) { rate = ok / 60; kick = k; }
  }
  return { kick, rate, good: found.length, tried };
}

/** The best kick a training level has. */
export function findKick(kind: StrikeKind, level: number, skill = Math.round(skillForLevel(level)), own?: Feet): ReturnType<typeof bestKick> {
  const { row, seed } = rowAndSeed(kind, level, skill);
  return bestKick(kind, () => buildStrikeFrom(kind, row, mulberry32(seed)), row.pass, skill, own, level);
}

/**
 * The surest kick from a spot at an EMPTY goal that does something to the ball on its way (crosses at a spot, touches the
 * frame): the one whose nearest neighbours do it too. For the relationship games.
 */
export function kickThat(does: (b: { x: number; y: number; z: number }, before: { x: number; y: number; z: number }) => boolean, setup: StrikeSetup, own: Feet): Kick | null {
  const sc0 = JSON.stringify(setup.scenario), hits = new Set<string>(), key = (d: number, p: number, c: number) => `${Math.round(d * 2)}/${p}/${Math.round(c * 10)}`;
  for (let deg = -20; deg <= 20; deg += 0.5) for (const power of [0.6, 0.75, 0.9]) for (let cy = -0.8; cy <= 0.61; cy += 0.1) {
    const sc = JSON.parse(sc0) as typeof setup.scenario; stageScene(sc, { ...DRILL_SCENE.power, keeper: false });
    const ball = launch(sc, kickDir(setup, { deg, power, cx: 0, cy }), power, { cx: 0, cy }, { ...own, power: strikingPower(own.power) }, () => 0.5);
    let before = { x: ball.pos.x, y: ball.pos.y, z: ball.z };
    for (let i = 0; i < 180 * 4; i++) { const res = stepBall(ball, sc, () => 0.5, DT), now = { x: ball.pos.x, y: ball.pos.y, z: ball.z }; if (does(now, before)) { hits.add(key(deg, power, cy)); break; } before = now; if (res) break; }
  }
  let best: Kick | null = null, most = -1;
  for (const h of hits) { const [d, p, c] = h.split("/").map(Number); let n = 0; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) if (hits.has(`${d + a}/${p}/${c + b}`)) n++; if (n > most) { most = n; best = { deg: d / 2, power: p, cx: 0, cy: c / 10 }; } }
  return best;
}

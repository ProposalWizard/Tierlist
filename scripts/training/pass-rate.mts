/**
 * HOW HARD IS EACH TRAINING LEVEL? A robot plays the three kicking drills
 * (Power, Technique, Free kick) on the match's own ball physics.
 *
 *   npx tsx scripts/training/pass-rate.mts                 a spread of levels
 *   npx tsx scripts/training/pass-rate.mts power 28 30 31  one drill, these levels
 *   ... --old     play them with the skill the ladder gave before 25 Dec 2026
 *
 * It looks for the best kick there is (direction, power, where on the ball),
 * then kicks it 60 times with a person's error (about 1 degree, 4% power, a
 * little off on the ball) and prints how often the try passes. Three stars =
 * passes first time. Numbers to compare levels with, not a promise about a
 * real thumb.
 */
import { buildStrikeFrom, type StrikeLevel } from "../../components/star/TrainingMinigame";
import { levelConfig, levelSeedOf, easePowerLevel, type PowerLevel } from "../../lib/star/trainingLevelData";
import { LADDER_LEVELS, skillForLevel } from "../../lib/star/trainingLevels";
import { gateCrossing, gateQuality, shotQuality } from "../../lib/star/trainingDrills";
import { markDrillFreeKick } from "../../lib/star/kindRules/freeKick";
import { setPieceSkills } from "../../lib/star/setPieces";
import { strikingPower } from "../../lib/star/strikePower";
import { launch, stepBall, stepDefenders, stepKeeper, stepReactions } from "../../lib/star/canvasEngine";
import { mulberry32 } from "../../lib/star/season";
import { CX } from "../../lib/star/pitch";

type Kind = "power" | "technique" | "freeKick";
const args = process.argv.slice(2);
const old = args.includes("--old");
const kinds = (["power", "technique", "freeKick"] as Kind[]).filter((k) => args.includes(k));
const asked = args.map(Number).filter((n) => n >= 1 && n <= LADDER_LEVELS);
const levels = asked.length ? asked : [1, 5, 10, 15, 20, 25, 30, 31, 40, 50, 60, 61, 70, 80, 90];
const DT = 1 / 60;
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

interface Kick { deg: number; power: number; cx: number; cy: number }

function play(kind: Kind, row: StrikeLevel, seed: number, skill: number, k: Kick, salt: number): number {
  const setup = buildStrikeFrom(kind, row, mulberry32(seed));
  const sc = kind === "freeKick" ? markDrillFreeKick(setup.scenario) : setup.scenario;
  const to = setup.gate ? { x: setup.gate.centre.x - sc.ball.x, y: setup.gate.centre.y - sc.ball.y } : { x: CX - sc.ball.x, y: -sc.ball.y };
  const a = Math.atan2(to.y, to.x) + (k.deg * Math.PI) / 180;
  const base = { power: skill, technique: skill };
  const feet = setPieceSkills(base, skill, sc.kind);
  const rng = mulberry32(salt);
  const ball = launch(sc, { x: Math.cos(a), y: Math.sin(a) }, k.power, { cx: k.cx, cy: k.cy }, { ...feet, power: strikingPower(feet.power) }, rng);
  let prev = { x: ball.pos.x, y: ball.pos.y, z: ball.z };
  for (let i = 0; i < 420; i++) {
    stepDefenders(sc, DT, ball.pos, false, ball);
    stepKeeper(sc, DT);
    stepReactions(sc, ball, DT, rng);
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

for (const kind of kinds.length ? kinds : (["power", "technique", "freeKick"] as Kind[])) {
  console.log(`\n${kind}   level  skill   passes a try   three stars / any star`);
  for (const n of levels) {
    const skill = old ? Math.min(100, 40 + (n - 1) * 2) : Math.round(skillForLevel(n));
    const row = kind === "power" ? easePowerLevel(n, skill, (m) => levelConfig("power", m) as PowerLevel) : (levelConfig(kind, n) as StrikeLevel);
    const seed = levelSeedOf(kind, n, row as { seed?: number });
    const found: { k: Kick; q: number }[] = [];
    for (let deg = -26; deg <= 26; deg += 1.3) for (const power of [0.65, 0.8, 0.95]) for (const cx of [-0.8, -0.4, 0, 0.4, 0.8]) for (const cy of [-0.75, -0.4, 0, 0.35]) {
      const k = { deg, power, cx, cy };
      const q = play(kind, row, seed, skill, k, 7);
      if (q >= row.pass) found.push({ k, q });
    }
    // The best few, tried again with a person's error.
    const rng = mulberry32(99 + n);
    let best = 0;
    for (const { k } of found.sort((x, y) => y.q - x.q).filter((_, i, all) => i % Math.max(1, Math.floor(all.length / 14)) === 0).slice(0, 14)) {
      let ok = 0;
      for (let i = 0; i < 60; i++) {
        const q = play(kind, row, seed, skill, { deg: k.deg + gauss(rng), power: Math.min(1, k.power * (1 + 0.04 * gauss(rng))), cx: k.cx + 0.08 * gauss(rng), cy: k.cy + 0.08 * gauss(rng) }, i + 1);
        if (q >= row.pass) ok++;
      }
      best = Math.max(best, ok / 60);
    }
    const any = 1 - (1 - best) ** 3;
    console.log(`${kind.padEnd(10)}${String(n).padStart(5)}${String(skill).padStart(7)}${`${Math.round(best * 100)}%`.padStart(12)}${`${Math.round(best * 100)}% / ${Math.round(any * 100)}%`.padStart(22)}   (${found.length} good kicks of 2,460)`);
  }
}

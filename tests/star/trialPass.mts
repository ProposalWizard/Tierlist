/**
 * FIND THE PASS IN THE TRIAL (card G6): five of training's Pick the Pass
 * pictures (lib/star/trialPass.ts), easiest first, on Harry's own clock.
 *
 *  1. always five, all different, and in each the right man is a man you may
 *     pass to: training's own judge says so;
 *  2. they start easy: two men and nothing to fool you;
 *  3. the same trial shows the same five; the drill left half played and
 *     opened again shows five new ones, and never the last ones again.
 *  4. every man you may pick is whole on a phone's screen (28 Dec 2026: one
 *     picture in four had one cut off by the edge).
 *
 * Run: npx tsx tests/star/trialPass.mts
 */
import { readFileSync } from "node:fs";
import { judgeTap, passOf, setVisionChecks, setVisionMoments } from "../../lib/star/visionRound";
import { allOnScreen, trialPassPictures } from "../../lib/star/trialPass";
import { REPS } from "../../lib/star/trialStages";
import { startTrial } from "../../lib/star/trial";

let fails = 0;
const check = (ok: boolean, what: string) => { if (!ok && fails++ < 20) console.log(`FAIL ${what}`); };

const data = (f: string) => JSON.parse(readFileSync(new URL(`../../lib/star/data/${f}`, import.meta.url), "utf8"));
setVisionMoments(data("visionMoments.json"));
setVisionChecks(data("visionChecks.json"));

let leftmost = 0, pictures = 0;
for (let seed = 0; seed < 200; seed++) {
  let last: string[] = [];
  for (let reloads = 0; reloads <= 9; reloads++) {
    const trial = { ...startTrial(seed), reloads };
    const five = trialPassPictures(trial);
    const ids = five.map(passOf);
    const at = `seed ${seed}, opened ${reloads} times`;
    check(five.length === REPS.vision, `${at}: ${five.length} pictures`);
    check(new Set(ids).size === ids.length, `${at}: the same picture twice in one drill: ${ids.join(" ")}`);
    check(JSON.stringify(trialPassPictures(trial).map(p => p.id)) === JSON.stringify(five.map(p => p.id)), `${at}: not the same five`);
    if (reloads % 4) check(!ids.some(id => last.includes(id)), `${at}: a picture you just saw came back`);
    check(five[0].options.length === 2 && five[0].traps === 0, `${at}: the first go is not two men and no trap`);
    five.forEach((p, go) => {
      pictures++;
      if (p.best === 0) leftmost++;
      check(allOnScreen(p), `${at}, go ${go + 1}: a man you may pick is half off the screen (${p.id})`);
      check(judgeTap(p, p.best).ok, `${at}, go ${go + 1}: the right man is not right`);
      check(p.options.length >= 2 && p.options.length <= 3, `${at}, go ${go + 1}: ${p.options.length} men to pick from`);
      check(p.options.every((_, i) => i === p.best || !judgeTap(p, i).ok), `${at}, go ${go + 1}: two right answers`);
    });
    last = ids;
  }
}
// Always tapping the man on the left must not win the drill.
check(leftmost < pictures * 0.6, `the man on the left is right ${Math.round((leftmost / pictures) * 100)}% of the time`);

if (fails) { console.log(`${fails} failed`); process.exit(1); }
console.log(`PASS  five fair pictures, easiest first, new ones after a re-opening (${pictures} pictures, the man on the left is right in ${Math.round((leftmost / pictures) * 100)}%)`);

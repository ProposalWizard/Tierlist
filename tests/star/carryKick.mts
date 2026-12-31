/** A kick on the run, from the pull to the ball (lib/star/style3d/carryKick.ts): his legs never stop, the boot is there as the ball goes, and letting go is quick.  npx tsx tests/star/carryKick.mts */
import { CARRY_KICK as K, facesAim, placeLeft, pullBack, through, throughS } from "../../lib/star/style3d/carryKick";
let bad = 0;
const ok = (c: boolean, m: string) => { console.log(`  ${c ? "✓" : "✗"} ${m}`); if (!c) bad++; };
let still = 9, worst = 0, longest = 0, step = 0;
for (const p of [0, 0.3, 0.6, 1]) {
  let was = pullBack(0, p);
  for (let k = 1; k <= 45; k++) { const b = pullBack(k / 60, p); still = Math.min(still, was - b); was = b; }
  for (let k = 0; k <= 180; k++) {
    const back = pullBack(k / 60, p), total = throughS(back); longest = Math.max(longest, total);
    let at = back;
    for (let left = total - 1 / 60; ; left -= 1 / 60) { const n = through(back, left, total); step = Math.max(step, at - n); at = n; if (left <= 0) break; }
    worst = Math.max(worst, Math.abs(at));
  }
}
ok(still > 0.0018, `his legs move in every picture of a pull (at least ${(still * 60).toFixed(2)} s of the kick a second for the first 0.75 s)`);
ok(worst === 0, "the boot is on the ball in the last picture before it goes, however long or hard the pull was");
ok(longest <= 0.12, `letting go to the ball: ${longest.toFixed(3)} s at the longest`);
ok(step < 0.075, `the leg never jumps: at most ${(step * 1000).toFixed(0)} ms of the kick in one picture`);
ok(placeLeft(0) === 1 && placeLeft(K.place) === 0, `he is in his place behind the ball ${K.place} s into the pull`);
ok(facesAim(1, null) === 1 && Math.abs(facesAim(3, -3) - (3 + 2 * Math.PI - 6)) < 1e-9 && Math.abs(facesAim(0, 2.5)) <= K.most, "he comes round to the aim the short way, and never further than a man can turn on the run");
console.log(bad ? `${bad} wrong` : "all good"); process.exit(bad ? 1 : 0);

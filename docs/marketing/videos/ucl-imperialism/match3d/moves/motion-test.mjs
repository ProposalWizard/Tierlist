// The motion test (Harry, 17 Dec 2026: no teleporting, no "fast glitch/travel"): the test reel's nine moments plus N
// random ones (every kind, both feet, seeded), each run through checkMotion (top speed of every man under 9.5 m/s,
// no jump) and checkTrack (overlaps, contacts).   node motion-test.mjs [N=30] [seed]
import { makeMoment, trackOf } from "./generate.mjs";
import { checkMotion, checkTrack } from "./check.mjs";
import { rng } from "./lib.mjs";
import { TEST } from "./run.mjs";
const N = +(process.argv[2] ?? 30), R = rng(process.argv[3] ?? "motion");
const KINDS = {
  goal: ["placed", "power", "tap_in", "header", "diving_header", "volley", "half_volley", "chip", "finesse", "long_shot", "worldie_50y", "bicycle", "penalty", "panenka", "free_kick", "spill", "through_legs", "fumble_cross"],
  ownGoal: ["deflection", "back_pass_miss", "header_into_own_net", "keeper_palm_in"],
  save: ["fingertip_over", "low_dive", "point_blank", "one_on_one_spread", "double_save"],
  woodwork: ["post", "bar", "post_and_out_along_line", "bar_down_not_in"],
  offTheLine: ["slide_clear", "header_clear", "overhead_hook"],
  openGoalMiss: ["skied", "wide_from_2_yards", "fell_over"],
  red: ["two_footed_slide", "studs_up", "last_man_trip", "elbow", "second_yellow"],
  yellow: ["late_tackle", "trip", "shirt_pull"], var: ["goal_checked", "penalty_checked"], injury: ["knock", "collision"],
  shootout: ["scored", "saved"],
};
const BUILD = ["cross", "low_cross", "cutback", "through_ball", "lay_off", "cut_inside", "one_two", "counter"];
const CLUBS = ["Stuttgart", "PSV", "PSG", "Arsenal", "Real Madrid", "Bayern Munich", "Inter", "Liverpool"];
const specs = TEST.map((s) => ({ seed: "reel1", att: "Stuttgart", def: "PSV", ...s }));
const types = Object.keys(KINDS);
for (let i = 0; i < N; i++) {
  const type = types[Math.floor(R() * types.length)], finish = R.pick(KINDS[type]);
  const att = R.pick(CLUBS); let def = R.pick(CLUBS); if (def === att) def = CLUBS[(CLUBS.indexOf(att) + 1) % CLUBS.length];
  specs.push({ id: `r${i}-${type}-${finish}`, seed: `rand${i}`, att, def, type, finish, buildUp: R.pick(BUILD), passes: 2 + Math.floor(R() * 4), foot: R() < 0.3 ? "left" : undefined, saved: finish === "saved" });
}
let bad = 0;
const only = process.argv[4], dump = process.env.DUMP;
for (const s of specs) {
  if (only && !s.id.startsWith(only)) continue;
  let line;
  try {
    const tr = trackOf(makeMoment(s), 30);
    if (dump) { const fs = await import("node:fs"); fs.writeFileSync(`${dump}/${s.id}.json`, JSON.stringify(tr)); fs.writeFileSync(`${dump}/${s.id}.spec.json`, JSON.stringify(s)); }
    const mo = checkMotion(tr), ch = checkTrack(tr);
    const worst = mo.fails.flatMap((m) => m.fails.map((f) => ({ id: m.id, ...f }))).sort((a, b) => (b.v ?? b.a / 10) - (a.v ?? a.a / 10))[0];
    const ok = !mo.fails.length;
    if (!ok) bad++;
    line = `${ok ? "PASS" : "FAIL"} ${s.id.padEnd(36)} top ${mo.vmax.toFixed(1)} m/s, accel ${mo.amax.toFixed(0)}  overlaps ${ch.pairs.length}  contacts ${ch.contacts.map((c) => c.d).join(",")}${worst ? `  worst ${JSON.stringify(worst)}` : ""}`;
  } catch (e) { bad++; line = `ERROR ${s.id} ${String(e.stack).split("\n").slice(0, 3).join(" ")}`; }
  console.log(line);
}
console.log(`\n${specs.length - bad}/${specs.length} pass`);
process.exit(bad ? 1 : 0);

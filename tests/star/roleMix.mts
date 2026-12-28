/**
 * THE KIND OF CHANCE YOUR POSITION REALLY GETS (card M5, lib/star/roleMix.ts).
 * Plays real unseen matches (matchRadar) and counts what they hand you.
 */
import { startRadar, stepRadar, resolveHighlight, radarOver } from "../../lib/star/matchRadar";
import { kindsForZone, newMatch, stepInvolved, type HiddenMatchInputs, type Playstyle } from "../../lib/star/hiddenMatch";
import { ROLE_MIX, roleOf, roleWeights, placeFor } from "../../lib/star/roleMix";
import { EVEN_KINDS } from "../../lib/star/kindMix";
import { mulberry32 } from "../../lib/star/season";
import type { ScenarioKind } from "../../lib/star/canvasEngine";

let failed = 0;
const ok = (c: boolean, what: string) => { console.log(`${c ? "  ✓" : "  FAIL"} ${what}`); if (!c) failed++; };
const DEEP = ["midfield_pass", "buildup", "through_ball"], CLOSE = ["one_on_one", "tight_angle", "header", "volley"];

function play(position: string | undefined, style: Playstyle | undefined, matches = 250) {
  const n: Record<string, number> = {}; let open = 0, wrongArea = 0, twice = 0;
  for (let i = 0; i < matches; i++) {
    const r = mulberry32(0xabc + i * 31);
    const m = startRadar(7000 + i * 13, {
      teamStrength: 55 + Math.floor(r() * 35), oppStrength: 55 + Math.floor(r() * 35), home: i % 2 === 0, playerSkill: 70, pace: 60, freeKick: 60,
      position, context: style ? { playstyle: style } : undefined,
    } as HiddenMatchInputs);
    let last = "";
    for (let g = 0; g < 400 && !radarOver(m); g++) {
      if (!m.pending) { stepRadar(m); continue; }
      const q = m.pending.request!;
      if (!q.dribble && q.pattern !== "set_piece" && q.kinds.length > 1 && !q.lateCharge) {
        open++;
        const each = new Set(q.kinds);
        for (const k of each) n[k] = (n[k] ?? 0) + q.kinds.filter((x) => x === k).length / q.kinds.length;
        if (each.size === 1) {
          const k = q.kinds[0];
          if (!kindsForZone(q.zone, q.lane ?? "centre").includes(k)) wrongArea++;
          if (k === last) twice++;
          m.state.recentKinds = [k]; last = k;
        }
      }
      resolveHighlight(m, "bench-rate");
    }
  }
  const share = (ks: string[]) => (100 * ks.reduce((s, k) => s + (n[k] ?? 0), 0)) / open;
  return { share, open, wrongArea, twice };
}

const st = play("ST", "balanced");
console.log(`\nstriker, Balanced: deep ${st.share(DEEP).toFixed(0)}, close ${st.share(CLOSE).toFixed(0)}, one-on-one ${st.share(["one_on_one"]).toFixed(0)} in 100 of ${st.open}`);
ok(st.share(DEEP) >= 46 && st.share(DEEP) <= 62, "a striker's chances are about half deep");
ok(st.share(CLOSE) >= 8 && st.share(CLOSE) <= 24, "and one or two in ten close in");
ok(st.wrongArea === 0, `the area always fits the kind (${st.wrongArea} wrong)`);
ok(st.twice === 0, `never the same kind twice running (${st.twice})`);

const att = play("ST", "attacking"), def = play("ST", "defensive");
ok(att.share(CLOSE) > st.share(CLOSE) && st.share(CLOSE) > def.share(CLOSE), `close in: Attacking ${att.share(CLOSE).toFixed(0)} > Balanced ${st.share(CLOSE).toFixed(0)} > Defensive ${def.share(CLOSE).toFixed(0)}`);
ok(def.share(DEEP) > st.share(DEEP) && st.share(DEEP) > att.share(DEEP), `deep: Defensive ${def.share(DEEP).toFixed(0)} > Balanced ${st.share(DEEP).toFixed(0)} > Attacking ${att.share(DEEP).toFixed(0)}`);
ok(!roleWeights("striker", "attacking").some(([k]) => k === "byline_cross"), "Attacking: no byline cross in the mix");

const lw = play("LW", "balanced"), cam = play("CAM", "balanced");
ok(lw.share(["byline_cross", "cutback"]) > st.share(["byline_cross", "cutback"]) - 1, `a winger gets as many crosses and cutbacks as a striker or more (${lw.share(["byline_cross", "cutback"]).toFixed(0)} v ${st.share(["byline_cross", "cutback"]).toFixed(0)})`);
ok(cam.share(DEEP) > st.share(DEEP), `a midfielder gets it deeper than a striker (${cam.share(DEEP).toFixed(0)} v ${st.share(DEEP).toFixed(0)})`);

console.log("\nwhat it leaves alone");
ok(roleOf("CB") === null && roleOf(undefined) === null, "a defender, or no position: the old offer");
{
  // The same seed with and without the mix is the same match up to your first chance.
  let same = 0;
  for (let s = 1; s <= 60; s++) {
    const firstAt = (position: string, style?: Playstyle) => {
      const rng = mulberry32(s * 7), state = newMatch(rng);
      const inp = { teamStrength: 70, oppStrength: 70, playerSkill: 60, position, context: style ? { playstyle: style } : undefined } as HiddenMatchInputs;
      while (state.minute < 90) { const x = stepInvolved(state, inp, rng, 90); if (x.request) break; }
      return `${state.minute}|${state.userScore}|${state.oppScore}`;
    };
    if (firstAt("ST", "balanced") === firstAt("ST")) same++;
  }
  ok(same === 60, `minutes and scores up to your first chance are untouched (${same}/60)`);
}
ok(placeFor("midfield_pass", "box", "left", "left").zone === "middle", "a midfield pass from a move in the box finds you in midfield");
ok(placeFor("byline_cross", "attacking", "centre", "right").lane === "right", "a cross from a central move goes to your side");
ok(Object.values(ROLE_MIX).every((m) => (Object.keys(m) as ScenarioKind[]).every((k) => EVEN_KINDS.includes(k) || k === "header" || k === "volley")), "only open-play kinds in the mixes");
ok(ROLE_MIX.striker.header === 1 && ROLE_MIX.striker.volley === 1, "headers and volleys are in the striker's mix, for when they are switched on");

if (failed) { console.error(`\n${failed} FAILED`); process.exit(1); }
console.log("\nall passed");

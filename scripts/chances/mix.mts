// Which kinds of chance a match really hands you, and how alike they look.
//   npx tsx scripts/chances/mix.mts [matches] [styles] [positions] [--quick]
// Plays the real unseen match (matchRadar) and serves every chance through the
// real chance maker on the live path, one memory of pictures across the lot.
// Per style and position: each kind's share of open play, by where it is, and
// how many look like one of the last five of their kind (under 3 m).
import { startRadar, stepRadar, resolveHighlight, radarOver } from "../../lib/star/matchRadar";
import { noteServedKind, type HiddenMatchInputs } from "../../lib/star/hiddenMatch";
import { makeChance, PictureMemory, SAME_PICTURE_M } from "../../lib/star/chanceMaker";
import { newSelectionMemory } from "../../lib/star/scenarioSelect";
import { newChancesOn } from "../../lib/star/newChances";
import { mulberry32 } from "../../lib/star/season";
import { dealDribble, newDribbleDeal } from "../../lib/star/dribbleDeal";
import type { ScenarioKind } from "../../lib/star/canvasEngine";

const N = Number(process.argv[2] ?? 60);
const styles = (process.argv[3] ?? "attacking,balanced,defensive").split(",") as ("attacking" | "balanced" | "defensive")[];
const positions = (process.argv[4] ?? "ST").split(",");
const AREA: Record<string, string> = {
  midfield_pass: "deep", buildup: "deep", through_ball: "deep", long_range: "edge", cutback: "edge", byline_cross: "edge",
  tight_angle: "close", one_on_one: "close", header: "air", volley: "air",
};
console.log(`live path: ${newChancesOn() ? "New" : "Old"}; ${N} matches each`);
for (const position of positions) for (const style of styles) {
  const memory = new PictureMemory("mix", false);
  const count: Record<string, number> = {}, same: Record<string, number> = {}, area: Record<string, number> = {};
  let open = 0, all = 0, twice = 0;
  for (let mi = 0; mi < N; mi++) {
    const r = mulberry32(0xabc + mi * 31);
    const team = 55 + Math.floor(r() * 35), opp = 55 + Math.floor(r() * 35);
    const inputs: HiddenMatchInputs = {
      teamStrength: team, oppStrength: opp, home: mi % 2 === 0, playerSkill: 60 + Math.floor(r() * 30), pace: 70, freeKick: 70, position,
      context: { playstyle: style, teamRelationship: 60, fanRelationship: 50, skills: { pace: 70, power: 65, technique: 65, vision: 60 } },
    };
    const m = startRadar(7000 + mi * 13, inputs), rng = mulberry32((0xc4a7ce ^ (mi * 2654435761)) >>> 0);
    const selection = newSelectionMemory(), deal = newDribbleDeal(), dealRng = mulberry32((0xd21bb1e ^ (mi * 40503)) >>> 0);
    let last: ScenarioKind | null = null;
    for (let g = 0; g < 400 && !radarOver(m); g++) {
      if (!m.pending) { stepRadar(m); continue; }
      const raw = m.pending.request!;
      const req = dealDribble({ ...raw, deal: { ...(raw.deal ?? {}), style } }, "premier", deal, dealRng);
      if (!req.dribble) {
        const made = makeChance({ source: { from: "request", request: req, position }, rng, strength: { keeper: 62, team, vision: 60 }, memory, selection });
        noteServedKind(m.state, made.sc.kind); all++;
        const k = made.sc.kind;
        if (req.pattern !== "set_piece" && req.kinds.length > 1) {
          open++; count[k] = (count[k] ?? 0) + 1; area[AREA[k] ?? "?"] = (area[AREA[k] ?? "?"] ?? 0) + 1;
          if (made.nearestRecent < SAME_PICTURE_M) same[k] = (same[k] ?? 0) + 1;
          if (k === last) twice++;
          last = k;
        }
      }
      resolveHighlight(m, "bench-rate");
    }
  }
  const pc = (n: number) => (100 * n / Math.max(1, open)).toFixed(0);
  console.log(`\n${position} ${style}: ${(all / N).toFixed(1)} chances a match, ${open} open play; same kind twice running ${twice}`);
  console.log("  " + Object.entries(count).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${pc(n)}%`).join("  "));
  console.log("  " + ["deep", "edge", "close", "air"].map((a) => `${a} ${pc(area[a] ?? 0)}%`).join("  "));
  console.log("  look like one of the last five, in 100: " + Object.entries(count).map(([k, n]) => `${k} ${(100 * (same[k] ?? 0) / n).toFixed(0)}`).join("  "));
}

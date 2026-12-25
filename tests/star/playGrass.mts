import { DARK, GAIN, PLAY_TURF, lumaOf, playGrass, playPitch } from "../../lib/star/style3d/real/playGrass";
import { PACK_SPECS, packGrass } from "../../lib/star/style3d/real/packSpecs";
import { TODS, type TimeOfDay } from "../../lib/star/style3d/real/tod";

/**
 * The match's grass from its own low camera (25 Dec 2026): in every texture pack, by day, at golden hour and at night
 *  1. a dark mown band is never under DARK of the light one, and the two can still be told apart;
 *  2. both are green;
 *  3. the bare soil is brown, and never darker than the dark band beside it (it read as a black smear);
 *  4. the look's own stripe dial is used once, not twice, and nothing else of the look is lost.
 */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
let n = 0;

for (const tod of ["day", "golden", "night"] as TimeOfDay[]) {
  const [a, b] = TODS[tod].grass;
  const packs: [string, [string, string]][] = [["the default", [a, b]], ...Object.entries(PACK_SPECS).map(([id, s]) => [id, s.grass ? [packGrass(a, s.grass), packGrass(b, s.grass)] : [a, b]] as [string, [string, string]])];
  for (const [id, g] of packs) for (const stripes of [0.6, 1, 1.4, 2]) {
    n++;
    const out = playPitch(tod, { grass: g, wet: 0.1, blades: 2, stripes, frost: 0.2 }), [dark, light] = out.grass, where = `${id}, ${tod}, stripes ${stripes}`;
    const share = lumaOf(dark) / lumaOf(light);
    check(share >= DARK[tod] - 0.02, `${where}: the dark band is ${(100 * share).toFixed(0)}% of the light one (at least ${100 * DARK[tod]}%)`);
    if (stripes >= 1.4) check(share <= 0.95, `${where}: the two bands can still be told apart (${(100 * share).toFixed(0)}%)`);
    for (const c of [dark, light]) { const [r, gr, bl] = rgb(c); check(gr > r && gr > bl, `${where}: ${c} is green`); }
    const soil = rgb(out.turf.dirt);
    check(soil[0] > soil[1] && soil[1] > soil[2], `${where}: the soil ${out.turf.dirt} is brown`);
    if (id === "the default") check(lumaOf(out.turf.dirt) >= lumaOf(dark) * 0.75, `${where}: the soil is not a black smear beside the dark band`);
    check(out.stripes === 1 && out.wet === 0.1 && out.frost === 0.2, `${where}: the stripe dial is spent, the rest kept`);
  }
}
// the light band at a dial of 1 is the look's own green, times the gain
const plain = playGrass("#2d5c21", "#3d752c", 1, 0.5, 1);
check(plain[1] === "#3d752c" && plain[0] === "#2d5c21", `nothing asked, nothing changed (${plain})`);
for (const t of Object.keys(GAIN) as TimeOfDay[]) check(GAIN[t] > 0.5 && GAIN[t] <= 1.2 && PLAY_TURF[t].fade[0] < PLAY_TURF[t].fade[1], `${t}: sane dials`);

if (problems.length) { console.error("FAIL playGrass\n- " + Array.from(new Set(problems)).slice(0, 20).join("\n- ")); process.exit(1); }
console.log(`PASS playGrass (${n} pitches: dark bands lifted, green stays green, soil brown)`);

/**
 * A REAL PLAYER IS DRAWN AS HIMSELF (28 Dec 2026: Donnarumma, Raya and Gvardiol dark, Guéhi light, Dias blond on the
 * team sheet). lib/star/realLooks.ts: his own look from the table, on every head the game draws; a real man with no row
 * gets the neutral look, never a random one; invented players are picked from their id as before.
 */
import { realLookOf, realLooksReady, NEUTRAL_LOOK, lookName } from "../../lib/star/realLooks";
import { skinFor, hairFor } from "../../lib/star/figure3d";
import { playerLookFor } from "../../lib/star/playerLook";
import { skinToneHex, SKIN_TONES } from "../../lib/star/playerIdentity";
import { headshotLookFor } from "../../lib/star/headshot3d/look";

let bad = 0;
const ok = (c: boolean, m: string) => { console.log(`  ${c ? "✓" : "✗"} ${m}`); if (!c) bad++; };
ok(realLookOf("sf_230621") === NEUTRAL_LOOK, "before the table is in, a real man is neutral");
await realLooksReady();
const LIGHT = ["porcelain", "fair", "light", "tan"], DARK = ["brown", "deep", "dark"];
for (const [name, id, tones, blond] of [["Donnarumma", "230621", LIGHT, false], ["Raya", "220901", LIGHT, false], ["Gvardiol", "251517", LIGHT, false], ["Guéhi", "241159", DARK, false], ["Dias", "239818", LIGHT, false]] as const) {
  const l = realLookOf(`sf_${id}`)!;
  ok((tones as readonly string[]).includes(l.skinTone!) && /blond/.test(l.hairColour!) === blond, `${name}: ${l.skinTone} skin, ${l.hairColour} hair`);
  ok(skinFor(`sf_${id}`) === skinToneHex(l.skinTone) && skinFor(id) === skinFor(`sf_${id}`) && skinFor(`intl_${id}`) === skinFor(id), `${name}: the same skin from his club, league and country ids`);
  const a = playerLookFor({ id: `sf_${id}` }), b = headshotLookFor({ id: `sf_${id}`, kit: { shirt: "#ffffff", trim: "#000000" } });
  ok(a.skin.toLowerCase() === b.skin, `${name}: the 3D head and the headshot agree`);
}
ok(realLookOf("Manchester City|Rúben Dias")?.skinTone === realLookOf("239818")?.skinTone, "found by full name too (an awards card)");
ok(lookName("Martin Ødegaard") === "martin odegaard" && lookName("N'Golo Kanté") === "n golo kante", "names match without accents");
for (const id of ["opp_239818", "opp_intl_239818", "fw_sf_239818", "rv_sf_239818", "opp_intl_Portugal_Rúben Dias"]) ok(realLookOf(id)?.hairColour === realLookOf("239818")!.hairColour && realLookOf(id) !== NEUTRAL_LOOK, `${id}: still himself`);
ok(realLookOf("intl_England_Bukayo Saka") !== null && realLookOf("fw_12") === null && realLookOf("rv_12") === null && realLookOf("opp_gen_12") === null, "a national side's man is found by name; a place in a list is nobody");
ok(realLookOf("sf_999999999") === NEUTRAL_LOOK && skinFor("sf_999999999") === skinToneHex("tan") && !/d7b26a|b88a4a/.test(hairFor("sf_999999999").colour), "a real man with no row is neutral, not random");
ok(realLookOf("gen:Hull City:3") === null && realLookOf("mate0") === null && realLookOf("you") === null && realLookOf("intl_gen_4") === null && realLookOf("Hull City|Nobody Atall") === null, "invented players and match figures keep their own picked look");
ok(new Set(Array.from({ length: 40 }, (_, i) => skinFor(`gen:Hull City:${i}`))).size >= 5, "an invented squad is still a mixed one");
ok(SKIN_TONES.length === 8, "eight skin tones");
if (bad) process.exit(1);

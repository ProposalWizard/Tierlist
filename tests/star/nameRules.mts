/**
 * Which names the game refuses (card F1: slurs and hate only), and the flags kept in the game.
 *   npx tsx tests/star/nameRules.mts
 */
import { existsSync } from "node:fs";
import { hatefulName, refusedName, careerNameRefused } from "../../lib/star/nameRules";
import { ALL_NATIONALITIES, getFlagUrl } from "../../lib/nationalities";

let bad = 0;
const check = (ok: boolean, what: string) => { if (!ok) { bad++; console.log("  ✗", what); } };

for (const n of ["Big Bollocks", "Dick Turner", "Sam Carter", "Whitler", "Fagan", "Cooney", "Spicer", "Nigel", "Nigeria", "The Nigerian", "Scunthorpe", "Paolo Negro", "Wogan", "Hennig Gerber", "Vegas Gaylord", "Van Dyke", "Lee Black", "Zoë O'Brien", "José", "", "Arse", "Jamie Hatewell", "Dominig Gerard", "Nigg", "Niger Smith"]) {
  check(!hatefulName(n), `allowed: ${n}`);
}
for (const n of ["nigger", "N1gger", "n i g g e r", "Niiigggger", "Faggot", "f@ggot", "Paki", "Adolf Hitler", "Kill all Jews", "gas the jews", "White Power", "KKK", "Sieg Heil", "1488", "xNiggerx", "Nigger9", "N\u0131gger"]) {
  check(hatefulName(n), `refused: ${n}`);
}
check(refusedName({ first: "Nig", last: "Ger" }) === "last" && refusedName({ first: "Nigg", last: "er" }) === "last", "a word split over both boxes");
check(refusedName({ first: "Sam", last: "Carter", nickname: "Paki" }) === "nickname" && refusedName({ first: "Coon", last: "X" }) === "first", "it points at the right box");
check(careerNameRefused({ player: { firstName: "Adolf", lastName: "Hitler" } }) && !careerNameRefused({ player: { firstName: "Sam", lastName: "Carter" } }) && !careerNameRefused(null), "a shared career is checked again");

for (const n of ALL_NATIONALITIES) {
  const f = getFlagUrl(n);
  check(!!f && f.startsWith("/flags/") && existsSync(new URL(`../../public${f}`, import.meta.url)), `a flag in the game for ${n}: ${f}`);
}
check(getFlagUrl("SN") === "/flags/sn.webp" && getFlagUrl("Nowhere") === null, "country codes, and no flag for no country");

if (bad) { console.log(`nameRules: ${bad} failed`); process.exit(1); }
console.log(`nameRules: slurs refused, cheeky names fine, ${ALL_NATIONALITIES.length} flags in the game`);

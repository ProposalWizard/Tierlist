/**
 * A surname with a particle stays whole ("DIJK" on the farewell's team list, 28 Dec 2026).
 * One helper cuts every name (lib/surname.ts); no screen may take the last word by hand.
 */
import { execFileSync } from "node:child_process";
import { surnameOf } from "../../lib/surname";
import { shortNameOf } from "../../lib/star/realSquad";
import { surname } from "../../lib/star/media/grammar";
import { shortName } from "../../lib/draft/shortName";
import { popupName } from "../../lib/star/mikeyPopups";

let bad = 0;
const check = (ok: boolean, m: string) => { if (!ok) { bad++; console.error("FAIL: " + m); } };
const want: [string, string][] = [
  ["Virgil van Dijk", "van Dijk"], ["V. van Dijk", "van Dijk"], ["Kevin De Bruyne", "De Bruyne"], ["Matthijs de Ligt", "de Ligt"],
  ["Giovani dos Santos", "dos Santos"], ["Mounir El Haddadi", "El Haddadi"], ["Donny van de Beek", "van de Beek"], ["Marc-André ter Stegen", "ter Stegen"],
  ["Alexis Mac Allister", "Mac Allister"], ["A. Mac Allister", "Mac Allister"], ["Wissam Ben Yedder", "Ben Yedder"], ["Ben White", "White"], ["De Gea", "De Gea"],
  ["Mohamed Salah", "Salah"], ["Alisson", "Alisson"], ["", ""],
];
for (const [full, s] of want) {
  for (const [who, f] of Object.entries({ surnameOf, shortNameOf, surname, shortName })) check(f(full) === s, `${who}("${full}") is "${f(full)}", not "${s}"`);
}
check(popupName("Virgil van Dijk") === "van Dijk", "the goal pop-up keeps van Dijk whole");
// Nobody cuts a name by hand again (the Old look is frozen; graphics.ts keeps one for old goal videos' seeds).
let hits = "";
try { hits = execFileSync("git", ["grep", "-n", "-E", String.raw`[nN]ame\)?\??(\.trim\(\))?\.split\((" "|/\\s\+/)\)\.(slice\(-1\)|pop\(\)|at\(-1\))`, "--", "lib/star", "components/star", "app/star-dev", "app/draft", ":!*legacy*"], { encoding: "utf8" }); } catch { /* none */ }
check(!hits, "a surname cut by hand (use lib/surname.ts):\n" + hits);
if (bad) process.exit(1);
console.log(`surname: ${want.length} names whole in every helper`);

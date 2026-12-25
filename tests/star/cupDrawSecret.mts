/**
 * THE RESULTS SCREEN DOES NOT GIVE THE DRAW AWAY (Everything Left N2, 25 Dec 2026).
 * After a cup win the round's results come first and the next draw straight after: up to the last sixteen the line under
 * the results says a draw is next, never who you got. From the last sixteen on the bracket shows it, so the line may.
 */
import { makeInitialCareer, creditMatchResult } from "../../lib/star/careerFlow";
import { finaliseMatch } from "../../lib/star/matchStats";
import { nextFixtureFor } from "../../lib/star/competitions";
import { knockoutRoundupFor } from "../../lib/star/knockoutView";
import { lastSixteenIndex } from "../../lib/star/cups";
import { PREMIER_LEAGUE_CLUBS, NATIONAL_LEAGUE_CLUBS } from "../../lib/star/clubs";
import type { CareerDivision, CareerState, StarPlayer } from "../../lib/star/types";

const store = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: () => null, get length() { return store.size; },
} as Storage;
let bad = 0, before = 0, after = 0;
const check = (ok: boolean, what: string) => { if (!ok) { bad++; console.log("  ✗", what); } };
for (const [div, clubs, club] of [["premier", PREMIER_LEAGUE_CLUBS, "Arsenal"], ["national_league", NATIONAL_LEAGUE_CLUBS, "Carlisle United"]] as [CareerDivision, readonly string[], string][]) {
  const player = { firstName: "Sam", lastName: "Carter", age: 19, skinTone: "medium", club, clubBadge: null, position: "ST", nationality: "England", startYear: 2026 } as StarPlayer;
  let c: CareerState = makeInitialCareer(player, [...clubs], div);
  for (let i = 0; i < 90; i++) {
    const f = nextFixtureFor(c); if (!f) break;
    // Win every match 3-0, so every round of every cup is reached.
    c = creditMatchResult(c, f, finaliseMatch(6, 2, 1, 25, 90, 3, 0, c, [], null, [], f)).career;
    if (f.kind !== "cup") continue;
    const r = knockoutRoundupFor(c, f), st = c.cupState?.find((x) => x.competition === f.competition); if (!r || !st || st.winner) continue;
    const played = st.rounds.length - 2, r16 = lastSixteenIndex(st), secret = r16 < 0 || played < r16;
    if (secret) { before++; check(/^Next: the .+ draw$/.test(r.nextLine), `${club}, ${f.competition} ${f.round}: the line must not name your opponent (${r.nextLine})`); }
    else { after++; check(/home to|away at/.test(r.nextLine), `${club}, ${f.competition} ${f.round}: the bracket is out, so the line names them (${r.nextLine})`); }
  }
}
check(before >= 3 && after >= 3, `both kinds were seen (${before} draws, ${after} brackets)`);
console.log(bad ? `cupDrawSecret: ${bad} failed` : `cupDrawSecret: ok (${before} draws kept secret, ${after} brackets)`);
process.exit(bad ? 1 : 0);

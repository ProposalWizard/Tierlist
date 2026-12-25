/**
 * GETTING CAUGHT IS SAID OUT LOUD (O32, 25 Dec 2026). A banned pair bought anyway, or a paid-for FA vote, could cost you
 * a fine and two or three weeks out, and nothing said so: the match-day page even called it an injury.
 */
import { applyGettingCaught, consequenceFor, exposureRisk, blackMarketPrice } from "../../lib/star/corruption";
import { caughtNews } from "../../lib/star/breakingNews";
import { isBan, isRolledInjury } from "../../lib/star/injurySwitch";
import { selectionFor } from "../../lib/star/selection";
import { makeInitialCareer } from "../../lib/star/careerFlow";
import { BOOTS_ALL_LEVELS } from "../../lib/star/shopData";
import { PREMIER_LEAGUE_CLUBS } from "../../lib/star/clubs";

let failed = 0;
const ok = (name: string, yes: boolean, more = "") => { if (!yes) failed++; console.log(`${yes ? "  ok  " : "FAIL  "}${name}${more ? `  (${more})` : ""}`); };

const player = { firstName: "Test", lastName: "Player", age: 18, position: "ST", club: "Arsenal", nationality: "England", startYear: 2026, skinTone: "light", clubBadge: null };
const career = { ...makeInitialCareer(player as never, [...PREMIER_LEAGUE_CLUBS]), money: 1_000_000 };
const boot = BOOTS_ALL_LEVELS[0], price = blackMarketPrice(boot.price);
const cost = consequenceFor("blackMarket", price), news = caughtNews(career, "boots", cost);
const after = applyGettingCaught(career, "blackMarket", price, `Caught buying banned boots (${boot.name})`);

ok("the news says the fine you really paid", news.line.includes(cost.fine.toLocaleString("en-GB")) && career.money - after.money === cost.fine, news.line);
ok("and the weeks you are really out", news.line.includes("two weeks") && after.injury?.weeksRemaining === 2);
ok("he is banned, not injured", isBan(after.injury) && !isRolledInjury(after.injury));
ok("a hurt man is not called banned", !isBan({ note: "Injury — expected back in 3 weeks" }) && !isBan(null));
const pick = selectionFor(after);
ok("he is left out, with the reason", pick.status === "Injured" && /^Caught buying banned boots/.test(pick.reason), pick.reason);
ok("a paid vote has its own line", /FA vote/.test(caughtNews(career, "bribe", consequenceFor("bribery", 50_000)).line));
ok("a lawyer lowers the chance, never to nothing", exposureRisk("blackMarket", true) < exposureRisk("blackMarket", false) && exposureRisk("blackMarket", true) > 0);

console.log(failed ? `\n${failed} FAILED` : "\nall good");
process.exit(failed ? 1 : 0);

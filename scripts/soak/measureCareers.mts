/**
 * Money, stars, sackings, captaincy and call-ups over robot careers (Everything Left R4, V11, V21,
 * V6, N5, V28, P11, V4). One career a run, about 2-5 minutes for 20 seasons:
 *   npx tsx scripts/soak/measureCareers.mts <star|average|lower> <seed> [seasons] [nation]
 * Prints one line a season, then a "JSON " line. See robotCareer.mts for what the robot cannot show.
 */
import { robot, PROFILES, realSquads } from "./robotCareer.mts";

const [name = "star", seed = "1", seasons = "20", nation = "England"] = process.argv.slice(2);
const profile = PROFILES.find((p) => p.name === name)!;
const r = await robot(profile, Number(seed), Number(seasons), nation);
console.log(`${name} seed ${seed} ${nation}, ${realSquads ? "real" : "invented"} squads`);
for (const x of r.rows) console.log(`s${x.season} ${x.division} ${x.club} ${x.position}th wage ${x.wage} sponsor/wk ${x.sponsorWeekly} earned ${x.money} stars ${x.stars.toFixed(2)} ovr ${x.overall} apps ${x.apps} goals ${x.goals}${x.captain ? " captain" : ""}${x.sacked ? " SACKING" : ""} rel ${x.teamRel}/${x.bossRel} skills ${Object.values(x.skills).join("/")}`);
const { career: c, ...out } = r;
const rest = { ...out, achievements: c.achievements, items: c.ownedItems?.length ?? 0, fame: c.fame, internationalCaps: c.caps ?? 0 };
console.log("JSON " + JSON.stringify({ name, seed: Number(seed), nation, ...rest }));

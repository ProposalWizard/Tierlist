import { stillIn } from "../../lib/star/cups";
import { scoutedOfferForTrial, scoutedPlacement, finalPenScoredOf } from "../../lib/star/scoutedPlacement.ts";
import { clubsForDivision } from "../../lib/star/scoutOffers.ts";
import { makeIdentity, attachClub } from "../../lib/star/careerFlow.ts";
import { startTrial } from "../../lib/star/trial.ts";
import { mulberry32 } from "../../lib/star/season.ts";
import { LEAGUE_TWO_CLUBS, NATIONAL_LEAGUE_CLUBS, NATIONAL_LEAGUE_NORTH_CLUBS, NATIONAL_LEAGUE_SOUTH_CLUBS } from "../../lib/star/clubs.ts";
import { campaignFor, cleanPlayerName, CAMPAIGNS, NAME_MAX } from "../../lib/campaigns.ts";
import { campaignPlayer, campaignDivision, withPlayerName } from "../../lib/guest/campaignCareer.ts";
import { readFileSync } from "node:fs";
import { pickGuestPrompt, guestMoments, DAILY_GOAL_EVERY_DAYS } from "../../lib/guest/promptSchedule.ts";

/**
 * GUEST ACCOUNTS, the game side (Harry, 25 Oct 2026).
 *
 * 1. Custom start point: the league-two-striker ad's trial always offers a
 *    League Two club; every League Two club can come up; a reload lands at the
 *    same club; the career that follows is a real League Two season. Every
 *    trial WITHOUT a start point lands at exactly the club it did before.
 * 2. Names: the typed name is used, tidied; blank keeps the ad's name; a
 *    locked campaign keeps its own name.
 * 3. The "Save your career" card: the two moments before day 7, then once a
 *    day from day 7.
 */

let fail = 0;
const check = (ok: boolean, msg: string) => { if (!ok) { fail++; console.log("  ✗ " + msg); } };

// ── 1. Custom start point ─────────────────────────────────────────────────
const l2 = campaignFor("league-two-striker")!;
const wk = campaignFor("wonderkid")!;
check(l2.startLeague === "league_two" && campaignDivision(l2) === "league_two", "league-two-striker starts in League Two");
check(!wk.startLeague && campaignDivision(wk) === "premier", "wonderkid has no start point (normal roll)");

const l2Clubs = new Set(LEAGUE_TWO_CLUBS);
const seen = new Set<string>();
let allL2 = true;
for (let seed = 1; seed <= 3000; seed++) {
  const trial = { ...startTrial(seed), startDivision: l2.startLeague, finalPenScored: seed % 2 === 0 };
  const o = scoutedOfferForTrial(trial);
  if (o.division !== "league_two" || !l2Clubs.has(o.club)) allL2 = false;
  seen.add(o.club);
}
check(allL2, "every League Two ad trial is offered a League Two club (3,000 trials)");
check(seen.size === l2Clubs.size, `every League Two club can be offered (${seen.size}/${l2Clubs.size})`);
{
  const t = { ...startTrial(77), startDivision: l2.startLeague };
  const a = scoutedOfferForTrial(t), b = scoutedOfferForTrial(t);
  check(a.club === b.club && a.wage === b.wage && a.wage > 0, `a reload lands at the same League Two club (${a.club}, ★${a.wage}/wk)`);
}

// Without a start point: exactly the old roll, club for club.
const nonLeague = new Set([...NATIONAL_LEAGUE_CLUBS, ...NATIONAL_LEAGUE_NORTH_CLUBS, ...NATIONAL_LEAGUE_SOUTH_CLUBS]);
let same = true, inNonLeague = true;
for (let seed = 1; seed <= 3000; seed++) {
  const t = { seed, finalPenScored: seed % 3 === 0 };
  const o = scoutedOfferForTrial(t);
  const old = scoutedPlacement(finalPenScoredOf(t), mulberry32(seed ^ 0x5c0a7));
  if (o.club !== old.club || o.division !== old.division) same = false;
  if (!nonLeague.has(o.club)) inNonLeague = false;
}
check(same, "no start point = the same club as before, for 3,000 trials");
check(inNonLeague, "no start point = still National League / North / South");

// The career a League Two ad starts: the same steps the game takes
// (makeIdentity in the campaign's division, the trial's offer, attachClub).
{
  const player = campaignPlayer(l2);
  const trial = { ...startTrial(4242), startDivision: l2.startLeague };
  const offer = scoutedOfferForTrial(trial);
  const c = attachClub(makeIdentity({ ...player, club: offer.club }, campaignDivision(l2)), offer.club, clubsForDivision(offer.division), offer.division, offer.wage);
  const league = c.fixtures.filter(f => (f.kind ?? "league") === "league");
  check(c.division === "league_two" && c.player.club === offer.club, `first club ${offer.club}, in ${c.division}`);
  check(c.league.length === 24 && league.length === 46, `a real League Two season (${c.league.length} clubs, ${league.length} league games)`);
  const fa = c.cupState?.find(st => st.competition === "FA Cup");
  check(!!fa && stillIn(fa, c.player.club), "in the FA Cup");
}

// ── 2. Names ──────────────────────────────────────────────────────────────
check(JSON.stringify(cleanPlayerName("  Sam ", " de  Jong ")) === JSON.stringify({ firstName: "Sam", lastName: "de Jong" }), "a typed name is tidied");
check(cleanPlayerName("", "Jones") === null && cleanPlayerName("Sam", "   ") === null, "a blank half is refused");
check(cleanPlayerName("A".repeat(40), "B").firstName.length === NAME_MAX, `a long name is cut to ${NAME_MAX}`);
check(withPlayerName(l2, { firstName: "Sam", lastName: "Jones" }).player.lastName === "Jones", "the typed name is used");
check(withPlayerName(l2, { firstName: "", lastName: "" }).player.firstName === l2.player.firstName, "a blank name keeps the ad's name");
check(withPlayerName({ ...l2, lockName: true }, { firstName: "Sam", lastName: "Jones" }).player.lastName === l2.player.lastName, "a locked campaign keeps its name");
check(CAMPAIGNS.every(c => !c.lockName), "neither example campaign locks the name");
check(campaignPlayer(withPlayerName(l2, { firstName: "Sam", lastName: "Jones" })).firstName === "Sam", "the career's player carries the typed name");

// ── 3. When the card shows (Harry, 28 Dec 2026: "give the option without forcing it"; it replaces the daily card of 25 Oct) ──
const now = Date.parse("2026-11-10T12:00:00Z"), DAY = 86_400_000;
const base = { seen: [] as string[], lastDailyGoal: null as number | null, askedThisSession: false, now };
const h2h = (wins: number, losses = 3) => ({ headToHead: { Burnley: { wins, draws: 1, losses } } });
check(guestMoments(null, "2026-11-10").length === 0 && guestMoments({}, "2026-11-10").length === 0, "no match yet: no moment");
check(guestMoments(h2h(0), "2026-11-10").length === 0, "a defeat is not a moment to ask");
check(guestMoments(h2h(1), "2026-11-10").join() === "first-win", "the first win is");
check(guestMoments({ ...h2h(9), seasonHistory: [{}] as never }, "2026-11-10").join() === "first-season", "then the first season, never both");
check(guestMoments({ ...h2h(1), dailyGoalDay: "2026-11-10" }, "2026-11-10").includes("daily-goal") && !guestMoments({ dailyGoalDay: "2026-11-09" }, "2026-11-10").length, "Today's goal: only on the day it was scored");
check(pickGuestPrompt({ ...base, moments: [] }) === null, "no moment: nothing, however many days they have played");
check(pickGuestPrompt({ ...base, moments: ["first-win"] }) === "first-win", "after the first win");
check(pickGuestPrompt({ ...base, moments: ["first-win"], seen: ["first-win"] }) === null, "once ever");
check(pickGuestPrompt({ ...base, moments: ["first-season", "daily-goal"], askedThisSession: true }) === null, "never twice in a session, whatever happens");
check(pickGuestPrompt({ ...base, moments: ["first-win", "daily-goal"], seen: ["first-win"] }) === "daily-goal", "after Today's goal");
check(pickGuestPrompt({ ...base, moments: ["daily-goal"], lastDailyGoal: now - 6 * DAY }) === null && pickGuestPrompt({ ...base, moments: ["daily-goal"], lastDailyGoal: now - DAILY_GOAL_EVERY_DAYS * DAY }) === "daily-goal", "at most once a week");
check(pickGuestPrompt({ ...base, moments: ["daily-goal"], lastDailyGoal: now + DAY }) === null, "a clock turned back: it waits");
{
  const card = readFileSync(new URL("../../components/guest/GuestSavePrompt.tsx", import.meta.url), "utf8"), page = readFileSync(new URL("../../app/star-dev/page.tsx", import.meta.url), "utf8");
  check(/<GuestSavePrompt [^>]*home=\{onHomePage && up === null\} \/>/.test(page) && /\|\| !home\) return null/.test(card), "on Home only, with nothing else up: never in a match");
  check(/>Later<\/button>/.test(card), "always with Later");
}

if (fail) { console.log(`FAIL (${fail})`); process.exit(1); }
console.log("PASS — League Two ad starts at a League Two club (others unchanged), typed names, the sign-in card at good moments only");

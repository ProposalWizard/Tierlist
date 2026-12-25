/**
 * DEADLINE DAY LEADS WITH THE NEWS (Everything Left N3, 25 Dec 2026): your club's deals first, then the three dearest
 * deals between the others, and only deals with a club of your own division are counted.
 */
import { deadlineHeadlines } from "../../lib/star/deadlineDayView";
import { FREE_AGENTS_CLUB } from "../../lib/star/leagueSquads";
import type { CareerState } from "../../lib/star/types";

let bad = 0; const check = (ok: boolean, what: string) => { if (!ok) { bad++; console.log("  ✗", what); } };
const sale = (player: string, from: string, to: string, fee: number, overall = 75) => ({ player, from, to, fee, overall, unhappy: false, position: "ST" as const });
const loan = (player: string, parentClub: string, loanClub: string, overall = 70) => ({ player, playerId: player, parentClub, loanClub, overall, returnSeason: 1, position: "CM" as const });
const career = (news: object[], loans: object[] = []) => ({ player: { club: "Everton" }, league: ["Everton", "Leeds United", "Aston Villa", "Fulham FC"].map(name => ({ name })), leagueTransferNews: news, leagueLoanNews: loans }) as unknown as CareerState;

const busy = deadlineHeadlines(career([
  sale("Out Cheap", "Everton", "Fulham FC", 5), sale("In Man", "Leeds United", "Everton", 9), sale("Out Dear", "Everton", "Aston Villa", 50),
  sale("Second", "Leeds United", "Fulham FC", 20), sale("First", "Barcelona", "Leeds United", 90), sale("Third", "Aston Villa", "Real Betis", 10), sale("Fourth", "Fulham FC", "Leeds United", 8),
  sale("Far Away", "Real Madrid", "Barcelona", 500), sale("Nobody", FREE_AGENTS_CLUB, "Leeds United", 0),
], [loan("Kid", "Aston Villa", "Leeds United")]));
check(busy.yours.map(d => d.player).join() === "In Man,Out Dear,Out Cheap", `yours: signings first, then the dearest (${busy.yours.map(d => d.player)})`);
check(busy.top.map(d => d.player).join() === "First,Second,Third", `the three dearest between the others (${busy.top.map(d => d.player)})`);
check(busy.deals === 9 && busy.spend === 192, `a deal between two clubs abroad is not counted (${busy.deals} deals, ${busy.spend})`);

const quiet = deadlineHeadlines(career([sale("Only", "Leeds United", "Fulham FC", 4)], [loan("Kid", "Aston Villa", "Leeds United")]));
check(quiet.yours.length === 0 && quiet.top.map(d => d.player).join() === "Only,Kid", "a quiet window: nothing of yours, and a loan fills the list after the sales");
const none = deadlineHeadlines(career([]));
check(none.deals === 0 && none.top.length === 0 && none.spend === 0, "an empty window does not break");
console.log(bad ? `deadlineDayView: ${bad} failed` : "deadlineDayView: ok"); process.exit(bad ? 1 : 0);

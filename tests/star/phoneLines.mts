import { PHONE_LINES, mumText, agentText, gafferText, physioText, lastMatchOf } from "../../lib/star/phoneLines";
import type { CareerState, Fixture } from "../../lib/star/types";

/**
 * THE PHONE'S TEXTS (Everything Left O15): no two the same inside five weeks, each about what really happened,
 * and the same week always gives the same words (or a message you read would come back unread).
 */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

const all = Object.entries(PHONE_LINES).flatMap(([who, sets]) => Object.entries(sets as Record<string, string[]>).map(([set, lines]) => ({ name: `${who}.${set}`, lines })));
for (const { name, lines } of all) {
  check(lines.length >= 5, `${name}: only ${lines.length} lines, five or more keeps a month free of repeats`);
  check(new Set(lines).size === lines.length, `${name}: the same line twice`);
  for (const l of lines) {
    check(l.length <= 92, `${name}: too long for a text (${l.length}): ${l}`);
    check(!/[\u2013\u2014]/.test(l), `${name}: a dash: ${l}`);
  }
}
const words = all.flatMap((s) => s.lines);
check(new Set(words).size === words.length, "one line sits in two sets");

const match = (o: Partial<Fixture>): Fixture => ({ week: 5, opponent: "Leeds United", home: true, played: true, homeScore: 1, awayScore: 1, userRating: 7, ...o });
const c = (o: Partial<CareerState> = {}) => ({ player: { startYear: 2026, club: "Hull City" }, division: "championship", season: 2, week: 6, energy: 80, injury: null, fixtures: [match({})], contract: { club: "Hull City", wage: 420, goalBonus: 1, assistBonus: 1, seasonsRemaining: 3 }, ...o }) as CareerState;
const from = (set: string[], text: string) => set.includes(text);
const { mum, agent, gaffer, physio } = PHONE_LINES;

check(from(mum.quiet, mumText(c())), "a quiet draw: an everyday text");
check(from(mum.goal, mumText(c({ fixtures: [match({ homeScore: 2, userGoals: 1 })] }))), "you scored: she saw it");
check(from(mum.hatTrick, mumText(c({ fixtures: [match({ homeScore: 3, userGoals: 3 })] }))), "three goals: a hat-trick");
check(from(mum.more, mumText(c({ fixtures: [match({ homeScore: 5, userGoals: 4 })] }))), "four goals is not \"three\"");
check(from(mum.assist, mumText(c({ fixtures: [match({ homeScore: 2, userAssists: 1 })] }))), "an assist");
check(from(mum.missedOut, mumText(c({ fixtures: [match({ homeScore: 2, userRating: undefined })] }))), "you were not in the team");
check(from(mum.hammered, mumText(c({ fixtures: [match({ homeScore: 0, awayScore: 4 })] }))), "beaten by four");
check(from(mum.lost, mumText(c({ fixtures: [match({ home: false, homeScore: 2, awayScore: 1 })] }))), "a close defeat away");
check(from(mum.derbyWon, mumText(c({ fixtures: [match({ homeScore: 2, derby: true })] }))), "a derby win");
check(from(mum.finalWon, mumText(c({ fixtures: [match({ homeScore: 2, kind: "cup", round: "Final" })] }))), "you won a cup");
check(from(mum.cupWon, mumText(c({ fixtures: [match({ homeScore: 2, kind: "cup", round: "Semi-Final" })] }))), "a cup win, not the final");
check(from(mum.injured, mumText(c({ injury: { weeksRemaining: 2, note: "" }, fixtures: [match({ homeScore: 3, userGoals: 3 })] }))), "injured comes first");
check(lastMatchOf(c({ fixtures: [match({ week: 9, kind: "international", userGoals: 2 }), match({ week: 4, userGoals: 1 })] }))?.goals === 1, "an international is not your club's last match");
check(lastMatchOf(c({ fixtures: [match({ week: 10, kind: "cup", competition: "FA Cup", round: "Third Round", userGoals: 2 }), match({ week: 11, userGoals: 0 })] }))?.goals === 0, "the last match is the last by date, not the last in the list");
check(from(mum.quiet, mumText(c({ fixtures: [match({ played: false, homeScore: undefined, awayScore: undefined })] }))), "no match yet this season");

check(/£420 a week/.test(agentText(c())) || /★420 a week/.test(agentText(c())), `your agent names your real wage: ${agentText(c())}`);
check(agent.ending.some((l) => agentText(c({ contract: { ...c().contract, seasonsRemaining: 1 } })).startsWith(l.slice(0, 12).replace(/[{].*/, ""))), "the last season of your deal: he says so");
check(from(gaffer.derby.map((l) => l.replace("{opp}", "Leeds")), gafferText(c(), match({ derby: true }), "Leeds")), "a derby");
check(from(gaffer.europe.map((l) => l.replace("{opp}", "Porto")), gafferText(c(), match({ kind: "europe" }), "Porto")), "Europe is not \"knockout\"");
const says = (set: string[], f: Partial<Fixture>, opp: string) => from(set.map((l) => l.replace("{opp}", opp)), gafferText(c(), match(f), opp));
check(says(gaffer.country, { kind: "international" }, "Germany"), "picked for your country");
check(says(gaffer.leftOut, { kind: "international", watch: true }, "Germany"), "not picked: he never says good luck");
check(says(gaffer.playOff, { kind: "playoff", home: false }, "Leeds"), "the play-offs");
check(physio.low.concat(physio.empty).some((l) => physioText(c({ energy: 52 })) === l.replace("{energy}", "52")), "the physio names your real energy");
for (const text of [agentText(c()), gafferText(c(), match({}), "Leeds"), physioText(c({ energy: 20 })), mumText(c())]) check(!/[{}]|undefined|NaN/.test(text), `a gap in the words: ${text}`);
check(mumText(c()) === mumText(c()) && agentText(c()) === agentText(c()), "the same week gives the same words");

// A season of weeks: nobody says the same thing twice in five weeks, except a monthly text that simply has not changed.
for (const [name, say] of [["gaffer home", (w: number) => gafferText(c({ week: w }), match({}), "Leeds")], ["gaffer away", (w: number) => gafferText(c({ week: w }), match({ home: false }), "Leeds")],
  ["mum after goals", (w: number) => mumText(c({ week: w, fixtures: [match({ homeScore: 2, userGoals: 1 })] }))], ["mum after defeats", (w: number) => mumText(c({ week: w, fixtures: [match({ awayScore: 2 })] }))],
  ["physio", (w: number) => physioText(c({ week: w, energy: 50 }))]] as [string, (w: number) => string][]) {
  for (let w = 1; w <= 40; w++) for (let back = 1; back < 5; back++) check(say(w) !== say(w + back), `${name}: the same words in weeks ${w} and ${w + back}`);
}
const months = new Set(Array.from({ length: 40 }, (_, w) => agentText(c({ week: w }))));
check(months.size >= 7, `your agent has only ${months.size} different texts in a season`);

if (problems.length) { console.log("PROBLEMS\n" + problems.slice(0, 20).join("\n")); process.exit(1); }
console.log(`PASS: ${words.length} texts from four people, and none comes back inside five weeks`);

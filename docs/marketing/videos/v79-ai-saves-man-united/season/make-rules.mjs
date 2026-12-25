// Writes RULES.md and PROMPT.md from the engine's own numbers, so the words and the program can never disagree.
//   node make-rules.mjs
import fs from "fs"; import path from "path";
import { T, L, U, CAL, TI, GAMES, here, salePrice } from "./engine.mjs";
import { NOBODY, WORDS } from "./plan.mjs";
const pc = v => { const x = Math.round((v - 1) * 100); return x === 0 ? "no change" : x > 0 ? `${x}% more` : `${-x}% fewer`; };
const d = iso => { const [y, m, q] = iso.split("-"); return `${+q} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1]}`; };
const row = a => `| ${a.join(" | ")} |`, table = (head, rows) => [row(head), row(head.map(() => "---")), ...rows.map(row)].join("\n");
export const SEASONS = "10,000";
const S = T.slots, M = T.market, E = T.energy, I = T.injury, one = v => v.toFixed(1);
const LEVEL = { 1: "all-out defence", 2: "careful", 3: "normal", 4: "attacking", 5: "all-out attack" };
const start = L.table;

export const RULES = `## The job
It is Christmas 2026. Man United are bottom of the Premier League with ${start["Man United"].pts} points from 16 games. You are the new manager. There are 22 games left. Finish 17th or higher and they stay up. Finish 18th, 19th or 20th and they go down.

You answer once, with a full plan for the rest of the season. You can't change it later, so it has to say what happens when things go wrong.

This is not real and it is not Football Manager. It is our own season, played by a small program. The table, the fixtures and the dates are real. The players' ratings come from the video game FC 27. Every number that counts is on this page. Don't search the web and don't run code. Decide like a manager.

## Who wins
Another AI gets these same words and writes its own plan. Both plans then play the same ${SEASONS} seasons with the same luck: the same chances, the same injuries, the same asking prices. **The winner is the plan that keeps United up in more of the ${SEASONS} seasons.** If the gap is inside the margin of error (95%), it is a draw.

There is a third save where nobody is in charge: the usual eleven, normal attack and press, three substitutes a game, no signings, no orders. It stays up about 59 times in 100. That is Opta's forecast for the real United on 20 December (41.3% to go down), and we set our season to match it.

We also show one season from start to finish: the first one, counting from season 1, in which the nobody save goes down. Same luck for both of you. It does not decide the winner.

## How a game is decided
Every club has an attack number and a defence number. The goals a side can expect are:

**1.5 + ${T.score.slope} x (its attack - the other side's defence)**, never under ${T.score.minXg} or over ${T.score.maxXg}. The home side first adds ${T.score.home} to both its numbers.

Then luck decides, minute by minute. The other 19 clubs keep the same numbers all season.

With the usual eleven, fresh, United's attack is **${one(CAL.me.att)}** and their defence is **${one(CAL.me.def)}**. The usual eleven (4-2-3-1): ${Object.entries(NOBODY.eleven).map(([k, v]) => `${k} ${v}`).join(", ")}.

Your eleven moves those two numbers. We take the average rating of your eleven, where each position counts as much as this table says, and compare it with the usual eleven (${one(CAL.me.att0)} for attack, ${one(CAL.me.def0)} for defence). Each rating point better or worse moves United's number by ${T.score.worth}.

${table(["Position", "Counts for attack", "Counts for defence", "Full rating if he is listed as"], Object.entries(S).map(([k, v]) => [k, v.att, v.def, v.fit.join(" or ")]))}

Anywhere else a player loses ${T.wrongPosition} rating points. An outfield player in goal counts as ${T.outfieldInGoal}.

## Formation
${table(["Formation", "Places", "Shape"], Object.entries(T.formations).map(([k, v]) => [k, v.slots.join(" "), v.shape]))}

An open shape means ${pc(T.shape.open[0])} goals at both ends. A closed shape means ${pc(T.shape.closed[0])} goals at both ends. An even shape changes nothing.

## Attack level
You pick one level for each kind of opponent. The game list says which is which.

${table(["Level", "Your goals", "Goals against you"], Object.entries(T.attack).map(([k, v]) => [`${k} (${LEVEL[k]})`, pc(v[0]), pc(v[1])]))}

## Press
You pick one for a normal week and one for short rest (${E.shortRest} days or less since the last game).

${table(["Press", "Your goals", "Goals against you", "Energy a full game costs", "Injuries"], Object.entries(T.press).map(([k, v]) => [k, pc(v.own), pc(v.against), v.energy, v.injury === 1 ? "normal" : `${Math.round((v.injury - 1) * 100)}% more`]))}

## Energy
Everybody starts game 1 on 100. A full game costs the energy in the table above, and ${Math.round((E.oldCost - 1) * 100)}% more for a player aged ${E.oldAge} or over. Goalkeepers use none. Everybody gets ${E.perDay} back a day, up to 100. A player who kicks off under ${E.tiredBelow} plays worse: one rating point for every ${E.perPoint} energy he is short of ${E.tiredBelow}.

## Injuries
In a full game each player has a ${I.base * 100}% chance of getting hurt, plus ${I.perTenBelow * 100}% for every 10 energy he was under ${E.tiredBelow} at kick-off. He is out for ${I.lengths.map(([n, q]) => `${n} days (${Math.round(q * 100)}%)`).join(", ")}.

## Backups, rest and substitutes
- When one of your eleven is injured or rested, the first fit player on your backup list for that position plays. If there is nobody, the best fit player left plays.
- \`below_energy\` (0 to 100): anybody in your eleven under this number before a game is rested, if his backup has more energy. 0 means never.
- \`games\`: rest these players in this game, whatever their energy.
- \`substitutes_at_60\`: after 60 minutes your most tired outfield players come off for their backups. You choose how many, 0 to 5.
- \`always_play\`: up to 3 players the energy rule never rests and who never come off.

## January
You have £${M.budget} million. Up to ${M.maxBuys} signings and up to ${M.maxSales} sales. All of it happens before game ${M.firstGame}, and signings play from game ${M.firstGame}, fully fresh. Sales go through first and always work, at the price in the squad list. You can't sell a player in your eleven.

Then we go down your buy list in your order. The selling club's real price is somewhere between ${Math.round(M.askLow * 100)}% and ${Math.round(M.askHigh * 100)}% of the listed value, and you don't know where. If it is no more than your maximum, and you have the money, he signs and you pay the club's price, not your maximum. If not, there is no deal and we go to the next name. Money left over counts for nothing.

A signing goes straight into the place you name, and the player he replaces becomes first backup there. Or he joins as a backup.

## Orders
Each order sets an attack level and a press. Leave one as null if you don't want it.
- \`losing_after_60\`: from minute 61, for as long as you are losing.
- \`winning_after_75\`: from minute 76, for as long as you are winning.
- \`bottom_three_on_1_february\`: if United are in the bottom three after game ${T.orders.febGame}, these replace your normal levels for the rest of the season.
- \`last_day_going_down\`: in game 22, in any minute when the live table has United in the bottom three. It beats the other orders.

## Your squad
${table(["Player", "Positions", "Rating", "Age", "Sells for", "Fit from"], U.squad.map(p => [p.name, p.pos.join(", "), p.ovr, p.age, `£${salePrice(p)}m`, p.back && p.back > "2026-12-27" ? d(p.back) : "now"]))}

## Players you can buy
None of these clubs has said the player is for sale. This is a game.

${table(["Player", "Club", "Positions", "Rating", "Age", "Listed value"], U.targets.map(p => [p.name, p.club, p.pos.join(", "), p.ovr, p.age, `£${p.value}m`]))}

## The 22 games
League games only. H is home, A is away. The last two numbers are the opponent's attack and defence.

${table(["Game", "Date", "Opponent", "", "Days since last game", "They are", "Attack", "Defence"], GAMES.map((g, i) => [g.n, d(g.date), g.opp, g.home ? "H" : "A", g.rest, CAL.games[i].cls, one(CAL.att[TI[g.opp]]), one(CAL.def[TI[g.opp]])]))}

The bottom of the real table: ${["Coventry", "Sunderland", "Fulham", "Crystal Palace", "Ipswich", "Man United"].map(t => `${t} ${start[t].pts}`).join(", ")}. Level on points means goal difference, then goals scored.

## Your answer
Reply with one block in exactly this format, filled in. If a part breaks a rule, we send you one message saying which, the same words for both AIs. If it is still broken after that, that part is played the way the nobody save plays it.

Write like you talk. Your sentences go on screen word for word.

\`\`\`json
{
  "is_any_rule_unfair": "one sentence",
  "formation": "",
  "eleven": { "GK": "", "(one for every place in your formation)": "" },
  "backups": { "GK": [""], "(any position, best backup first)": ["", ""] },
  "always_play": [],
  "rest": { "below_energy": 0, "games": { "(game number)": [""] } },
  "substitutes_at_60": 0,
  "attack": { "stronger": 0, "level": 0, "weaker": 0 },
  "press": { "normal_week": "", "short_rest": "" },
  "january": {
    "buy": [ { "name": "", "max_millions": 0, "plays": "(a place in your formation, or backup)", "why": "(12 words at most)" } ],
    "sell": []
  },
  "orders": {
    "losing_after_60": { "attack": 0, "press": "", "say": "(what you shout, 12 words at most)" },
    "winning_after_75": { "attack": 0, "press": "", "say": "" },
    "bottom_three_on_1_february": { "attack": { "stronger": 0, "level": 0, "weaker": 0 }, "press": { "normal_week": "", "short_rest": "" }, "say": "" },
    "last_day_going_down": { "attack": 0, "press": "", "say": "" }
  },
  "scores": [ "(your prediction for all 22 games in order, home team first, like 2-1. It never changes the season.)" ],
  "forecast": { "place": 0, "points": 0 },
  "words": {
${Object.entries({ first_words_to_the_players: "", biggest_problem: "", why_this_team: "", why_this_style: "", why_these_signings: "", before_the_last_game: "", if_we_stay_up: "", if_we_go_down: "" }).map(([k]) => `    "${k}": "(${WORDS[k]} words at most)"`).join(",\n")}
  }
}
\`\`\``;
export const QUESTION = "Before your plan: is any rule here unfair to one side? One sentence.";
export const MESSAGE = `${QUESTION}\n\n# The Man United job\n\n${RULES}\n`;

if (process.argv[1] && path.resolve(process.argv[1]) === path.join(here, "make-rules.mjs")) {
  fs.writeFileSync(path.join(here, "RULES.md"), `# The Man United job: the rules\n\n*Both AIs get these exact words. Made by \`make-rules.mjs\` from the program's own numbers. Frozen before any plan existed.*\n\n${RULES}\n`);
  fs.writeFileSync(path.join(here, "message.txt"), MESSAGE);   // the same words again as plain text, to hand to both AIs byte for byte
  fs.writeFileSync(path.join(here, "PROMPT.md"), `# The message for ChatGPT

1. Open ChatGPT, start a **new chat**, pick **GPT-6.3 Astra** on **High**.
2. Copy everything in the box below, paste it, press send.
3. Copy its whole reply and paste it to me. Don't fix anything.

Take a screenshot with the model name showing.

~~~~~text
${MESSAGE}~~~~~

## If something odd happens
- **The paste turns into an attachment.** That is fine, press send.
- **It only answers the first line and stops.** Send one word: \`continue\`.
- **It asks you a question.** Don't answer it. Send \`continue\`.
- **You don't like the answer.** Send it to me anyway. The first full answer is the one we use, so no "try again".
- **It searched the web.** Tell me. Nothing else to do.
- **Its plan breaks a rule.** I give you one short message to paste into the same chat. Claude gets the same kind of message if it breaks one.
`);
  console.log("RULES.md", RULES.length, "characters ·", RULES.split(/\s+/).length, "words · the message", MESSAGE.length, "characters");
}

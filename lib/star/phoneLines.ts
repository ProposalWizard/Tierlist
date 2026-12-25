import type { CareerState, Fixture } from "./types";
import { byFixtureDate } from "./competitions";
import { formatMoney, MONEY_SIGN } from "./money";
import { MIN_ENERGY_TO_START } from "./selection";

/**
 * WHAT YOUR PEOPLE TEXT YOU (Everything Left O15, 25 Dec 2026).
 *
 * Your mum, your agent, the gaffer and the physio sent the same words every
 * week ("Proud of you. Eat something green."). Now each picks from lines that
 * fit what really happened: your last match, your deal, who is next, how tired
 * you are. Only true things: a line never promises something the game does not do.
 *
 * Pure: the same career in the same week always gives the same words, so a
 * message you have read stays read. Every set has at least five lines and they
 * go round in order, so the same one never comes back inside five weeks. With
 * nothing to talk about, your mum and your agent text about once a month, so the
 * red number on the phone still means something.
 *
 * Tests: tests/star/phoneLines.mts.
 */

export type LastMatch = { won: boolean; drew: boolean; by: number; goals: number; assists: number; played: boolean; derby: boolean; cup: boolean; final: boolean };

/** Your club's last match by its real date (a cup round can share a week number with a later league match), or null before the first one of a season. */
export function lastMatchOf(career: CareerState): LastMatch | null {
  const done = (career.fixtures ?? []).filter((f: Fixture) => f.played && f.kind !== "international" && f.homeScore !== undefined && f.awayScore !== undefined);
  const f = done.sort(byFixtureDate(career)).pop();
  if (!f) return null;
  const us = (f.home ? f.homeScore : f.awayScore) ?? 0, them = (f.home ? f.awayScore : f.homeScore) ?? 0;
  return {
    won: us > them, drew: us === them, by: Math.abs(us - them), goals: f.userGoals ?? 0, assists: f.userAssists ?? 0,
    played: f.userRating !== undefined, derby: !!f.derby, cup: f.kind === "cup" || f.kind === "europe", final: (f.kind === "cup" || f.kind === "europe") && /^final$/i.test(f.round ?? ""),
  };
}

const MUM = {
  injured: [
    "Rest means rest. I'm bringing soup.",
    "Let the physio do the job. No football in the garden.",
    "Ice on it, feet up, phone down. Well, after this one.",
    "You always did heal fast. Be patient.",
    "I've washed your blanket. The good one.",
  ],
  hatTrick: [
    "THREE! I had to sit down. Tell me you kept the ball.",
    "Three goals! The whole street knows. I made sure of it.",
    "A hat-trick! I've recorded it. Twice.",
    "Three! I screamed so loud the dog hid.",
    "Three goals and I bet your boots are still dirty in the bag.",
  ],
  more: [
    "How many?! I lost count and had to check.",
    "Leave some goals for the others, love.",
    "I've run out of tea to spill.",
    "They should give you two match balls for that.",
    "I've cut your name out of three newspapers already.",
  ],
  goal: [
    "I saw your goal! I jumped so high I spilled my tea.",
    "Lovely goal. I told the man next to me you're mine.",
    "That goal is my new phone background.",
    "You scored! Now ring your nan, she wants to talk about it.",
    "What a goal. I've watched it six times. Seven now.",
    "My heart can't take it when you shoot. Keep shooting.",
    "Your goal was on at the hairdresser's. Everyone clapped.",
  ],
  assist: [
    "That pass was as good as a goal. I explained it to everyone.",
    "You made that goal. I saw it, even if they show the other lad.",
    "Always were good at sharing. Lovely pass.",
    "I cheered your pass more than the goal.",
    "Setting up your mates. I raised you well.",
  ],
  missedOut: [
    "I looked for you all match. You'll be back in it soon.",
    "Not picked? Train well and show them. No sulking.",
    "I only watch for you, you know. Next time.",
    "Sitting out is hard. Keep your head up.",
    "Their loss. Get some sleep and go again.",
  ],
  hammered: [
    "I turned it off at the end. Are you all right?",
    "Bad days happen. Eat, sleep, start again.",
    "Don't read the comments. I read them so you don't have to.",
    "We won't talk about the score. I made your favourite.",
    "One match. That's all it was. Chin up.",
  ],
  lost: [
    "Unlucky today. You ran until the end, I saw.",
    "You can't win them all. Come round for dinner.",
    "Losing hurts because you care. That's a good thing.",
    "Head up. There's always the next one.",
    "I still think you were the best one out there.",
  ],
  derbyWon: [
    "You beat THEM! I'm wearing the scarf to the shops tomorrow.",
    "The neighbours are very quiet today. Wonder why.",
    "A derby win! I've put the flag in the window.",
    "Beat them again next time and I'll make two cakes.",
    "I've never been so proud to be loud.",
  ],
  won: [
    "A win! I'm in a good mood all week now.",
    "Three cheers from the sofa. Well done today.",
    "Good win. Did you eat after? What did you eat?",
    "I love a day like that. Proud of you.",
    "You won and you're in one piece. My favourite kind.",
    "Well played. Your room is still here if you want it.",
  ],
  cupWon: [
    "I love the cup. It makes me nervous for a week.",
    "Cup football is bad for my nails. Well done.",
    "A cup win! Get some sleep before the next one.",
    "You won, and I only hid behind the sofa twice.",
    "Your nan has started a cup scrapbook. You're on page one.",
  ],
  finalWon: [
    "YOU WON THE CUP! I'm crying in the kitchen.",
    "I've cleared a shelf for the medal. Bring it round.",
    "Lifting a cup! I took forty photos of the telly.",
    "A cup winner in the family. I'll be unbearable at work.",
    "You won it! Dance all night. Then sleep.",
  ],
  quiet: [
    "Have you eaten? Something green. The crisp packet doesn't count x",
    "Your cousin wants a signed shirt. And so does your cousin's teacher.",
    "Are you sleeping enough? You looked tired on the telly.",
    "I found your first boots in the loft. They're tiny.",
    "Save some of that money, please.",
    "Call me when you get a minute. No rush. Today is good.",
    "The kettle's on if you're passing.",
    "Wear a coat. I don't care how famous you are.",
  ],
};

const AGENT = {
  ending: [
    "This is the last season of your deal. Play well now and they pay more.",
    "Your deal runs out in the summer. Every good match helps me now.",
    "Last season on {wage} a week. Let's make the next one bigger.",
    "Your contract ends this season. Keep your star rating up and I'll do the talking.",
    "No deal after this season yet. Good form is the best argument I have.",
  ],
  deal: [
    "{seasons} left on your deal at {wage} a week.",
    "I checked your deal: {wage} a week, {seasons} to go.",
    "You're on {wage} a week. A better star rating gets you more next time.",
    "{seasons} to go at {wage} a week. No rush. Score goals.",
    "Quick reminder: {wage} a week, {seasons} left. The better you play, the more they offer.",
    "Quiet month on the contract front. {wage} a week, {seasons} left. Enjoy the football.",
    "Your deal, if anyone asks: {wage} a week, {seasons} left.",
  ],
};

const GAFFER = {
  derby: [
    "{opp} next. You know what that one means. Read the report.",
    "Derby week. {opp}. Cold heads, warm hearts. The report's in here.",
    "Nobody forgets a derby. Here's everything we know about {opp}.",
    "{opp}. The one the fans count down to. Read this twice.",
    "I don't need to give a speech for {opp}. Just read the report.",
  ],
  cup: [
    "{opp} in the cup. Read the report, then rest.",
    "Knockout football: {opp}. Here's what we know about them.",
    "Cup game next: {opp}. Anything can happen, so read this.",
    "It's {opp} in the cup. I want the trophy. Start with the report.",
    "The cup doesn't care who you are. {opp} next. Read up.",
  ],
  europe: [
    "{opp} in Europe. This is why we work. Read the report.",
    "European football: {opp}. Our scouts have watched them for weeks.",
    "{opp} next, and all of Europe is watching. Report's in here.",
    "Different football, this one. {opp}. Read it twice.",
    "{opp}. Big stage, same job. Read the report.",
  ],
  playOff: [
    "The play-offs: {opp}. A whole season comes down to this. Read the report.",
    "{opp} in the play-offs. Forget the table now. Read this.",
    "This is what we worked for. {opp}. Report's in here.",
    "{opp}. Win and we're a step closer to going up. Read this twice.",
    "Play-off football. {opp} want it too. Know them first.",
  ],
  country: [
    "Your country needs you: {opp} next. Here's what the scouts know.",
    "{opp} with your country. Make us proud, and come back in one piece.",
    "International football: {opp}. Read this on the way.",
    "The whole club is watching you against {opp}. Here's the report.",
    "{opp} next, in your country's shirt. Enjoy it. Report's in here.",
  ],
  leftOut: [
    "No call-up this time. Your country plays {opp} without you.",
    "Your country plays {opp} next. Not in the squad? Use the rest.",
    "A quiet week for you while your country plays {opp}. Rest those legs.",
    "They left you out against {opp}. Score more and make it hard for them.",
    "{opp} for your country, a rest for you. Come back sharp.",
  ],
  home: [
    "Scout report. {opp}. Read it. I'll be asking.",
    "{opp} are coming to our place. Here's how they play.",
    "{opp} at home. Two minutes with this report, then rest.",
    "Our fans, our grass. {opp} next. Read the report.",
    "The scouts have been to watch {opp}. Have a look.",
    "{opp} on our own pitch. No excuses. Report's in here.",
    "I want {opp} to hate every minute of it. Start with this report.",
  ],
  away: [
    "{opp} away. Here's what's waiting for us.",
    "The bus leaves early for {opp}. Read this on the way.",
    "Away at {opp}. It gets loud there. Read the report.",
    "{opp} away. Quiet their fans early. Report's in here.",
    "Pack a bag, we're off to {opp}. Scout report first.",
    "Their ground, their fans. {opp} next. Know them before we go.",
    "Not an easy place to go, {opp}. Read the report.",
  ],
};

const PHYSIO = {
  empty: [
    "Energy's at {energy}%. That's an injury waiting to happen. Rest.",
    "{energy}%. I'm serious: no training today.",
    "You're running on empty: {energy}%. Rest, or drink a can.",
    "{energy}% left in those legs. The gaffer won't start you like this.",
    "I can see it in your running. {energy}%. Take a day off.",
  ],
  low: [
    "You're at {energy}%. I've had better phones. Rest, or drink a can.",
    "{energy}%. A rest day would do you good.",
    "Legs feeling heavy? You're at {energy}%.",
    "You're on {energy}%. Go easy in training.",
    "{energy}% today. A can or an early night, your choice.",
    "Your numbers say {energy}%. I'd like them higher by matchday.",
  ],
};

/** All the words, for the test. */
export const PHONE_LINES = { mum: MUM, agent: AGENT, gaffer: GAFFER, physio: PHYSIO };

const turn = (career: Pick<CareerState, "season" | "week">) => career.season * 61 + career.week;
const pick = (lines: string[], n: number) => lines[((n % lines.length) + lines.length) % lines.length];
const seasonsText = (n: number) => `${n} season${n === 1 ? "" : "s"}`;

/** What your mum makes of it. After a match worth talking about, about that match; else a new line about once a month. */
export function mumText(career: CareerState): string {
  const n = turn(career);
  if (career.injury && career.injury.weeksRemaining > 0) return pick(MUM.injured, n);
  const m = lastMatchOf(career);
  if (m) {
    if (m.won && m.final) return pick(MUM.finalWon, n);
    if (m.goals > 3) return pick(MUM.more, n);
    if (m.goals === 3) return pick(MUM.hatTrick, n);
    if (m.goals > 0) return pick(MUM.goal, n);
    if (m.won && m.derby) return pick(MUM.derbyWon, n);
    if (m.assists > 0) return pick(MUM.assist, n);
    if (!m.played) return pick(MUM.missedOut, n);
    if (!m.won && !m.drew) return pick(m.by >= 3 ? MUM.hammered : MUM.lost, n);
    if (m.won) return pick(m.cup ? MUM.cupWon : MUM.won, n);
  }
  return pick(MUM.quiet, Math.floor(n / 4));
}

/** Your agent, on your deal: about once a month, every week once it is the last season. */
export function agentText(career: Pick<CareerState, "season" | "week" | "contract">): string {
  const n = turn(career), left = career.contract.seasonsRemaining;
  const line = left <= 1 ? pick(AGENT.ending, Math.floor(n / 2)) : pick(AGENT.deal, Math.floor(n / 4));
  const said = line.replace("{wage}", `${MONEY_SIGN}${formatMoney(career.contract.wage)}`).replace("{seasons}", seasonsText(left));
  return said.charAt(0).toUpperCase() + said.slice(1);
}

/** The gaffer, sending the scout report for the next match (`opp`: their short name). */
export function gafferText(career: Pick<CareerState, "season" | "week">, next: Pick<Fixture, "home" | "derby" | "kind" | "watch">, opp: string): string {
  const set = next.watch ? GAFFER.leftOut : next.kind === "international" ? GAFFER.country : next.kind === "playoff" ? GAFFER.playOff : next.derby ? GAFFER.derby : next.kind === "europe" ? GAFFER.europe : next.kind === "cup" ? GAFFER.cup : next.home ? GAFFER.home : GAFFER.away;
  return pick(set, turn(career)).replace("{opp}", opp);
}

/** The physio, when you are tired (under 60%). */
export function physioText(career: Pick<CareerState, "season" | "week" | "energy">): string {
  return pick(career.energy < MIN_ENERGY_TO_START ? PHYSIO.empty : PHYSIO.low, turn(career)).replace("{energy}", String(Math.round(career.energy)));
}

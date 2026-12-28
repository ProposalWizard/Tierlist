/**
 * ONE POP-UP AT A TIME ON HOME (J6, K24; lib/star/homeQueue.ts).
 * The order (people, rewards, new things, news), a card that is up is never
 * covered, one new thing a week, the first matches keep the story's order, and
 * achievement cards wait without losing one. Then a new career plays nine
 * matches and every pop-up it gets is written down.
 */
import { nextPop, earlyDays, newThingDue, markNewThing, addAchCards, POP_ORDER, EARLY_ORDER, type Turn, type Waiting } from "../../lib/star/homeQueue";
import { makeInitialCareer, creditMatchResult } from "../../lib/star/careerFlow";
import { finaliseMatch } from "../../lib/star/matchStats";
import { NATIONAL_LEAGUE_NORTH_CLUBS } from "../../lib/star/clubs";
import { nextFixtureFor } from "../../lib/star/competitions";
import { starsNow } from "../../lib/star/starPoints";
import { recordFirstMatch, recordDrill, markSeen } from "../../lib/star/unlocks";
import { storyBeat, ackBeat, recordTrainingDayDrill, TRAINING_DAY } from "../../lib/star/story";
import { mechanicGuideDue } from "../../lib/star/mechanics";
import { setPieceTalkDue, markSetPieceTold } from "../../lib/star/setPieceTalk";
import type { CareerState, StarPlayer } from "../../lib/star/types";

let fails = 0;
const check = (ok: boolean, what: string) => { if (!ok) { fails++; console.log("FAIL", what); } };

// ── The order ──
check(POP_ORDER.length === EARLY_ORDER.length && POP_ORDER.every((p) => EARLY_ORDER.includes(p)), "both orders hold every kind once");
{
  const w: Waiting = { news: "n", beat: "stats", earned: "a", achievement: "x", star: "20", dugout: "sacked", mechanic: "steer" };
  const got: string[] = [];
  for (let t = nextPop(w, false); t; t = nextPop(w, false)) { got.push(t.pop); w[t.pop] = null; }
  check(got.join() === "dugout,star,earned,achievement,beat,mechanic,news", `people, rewards, new things, news (${got})`);
}
// Harry's own case: a sacking and a first goal together. The office first, then the card.
check(nextPop({ dugout: "Five defeats", beat: "stats" }, true)?.pop === "dugout", "the office comes before 'Your first goal', in the first matches too");
// K24: an achievement earned while a story card is up waits for it.
{
  const up: Turn = { pop: "beat", id: "boots" };
  check(nextPop({ beat: "boots", achievement: "achievements" }, true, up)?.pop === "beat", "a card that is up stays up");
  check(nextPop({ beat: null, achievement: "achievements" }, true, up)?.pop === "achievement", "it closes: the achievement's turn");
  check(nextPop({ beat: "phone", achievement: "achievements" }, true, { pop: "beat", id: "can" })?.pop === "achievement", "the next card of the same kind takes its own turn");
  check(nextPop({ help: "help", beat: "boots" }, true, up)?.pop === "help", "the ? you tapped shows at once");
}
check(nextPop({ match: "match", dugout: "Five defeats", beat: "boots" }, false)?.pop === "match", "a match you left half way comes before everybody");
check(nextPop({ news: "Signed", beat: "boots", tour: "welcome" }, true)?.pop === "news", "first matches: your signing's news opens the career");
check(nextPop({}, false) === null, "nothing waiting, nothing shows");

// ── Achievement cards ──
{
  const a = addAchCards<number>(null, { items: [{ label: "A", description: "" }], star: { from: 1, to: 2 } });
  const b = addAchCards(a, { items: [{ label: "A", description: "" }, { label: "B", description: "" }], star: { from: 2, to: 5 } });
  check(b.items.map((i) => i.label).join() === "A,B" && b.star?.from === 1 && b.star?.to === 5, "two lots waiting become one, none lost, none twice");
}

// ── One new thing a week ──
const player = { firstName: "Queue", lastName: "Test", age: 17, skinTone: "light", club: NATIONAL_LEAGUE_NORTH_CLUBS[8], clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as StarPlayer;
let c: CareerState = makeInitialCareer(player, [...NATIONAL_LEAGUE_NORTH_CLUBS], "national_league_north");
{
  const late = { ...c, careerStats: { ...c.careerStats, appearances: 9 }, week: 9 };
  check(earlyDays(c) && !earlyDays(late) && !earlyDays({ ...late, unlocks: undefined }), "the first three matches are early; an old save never is");
  check(newThingDue(late), "week 9: something new may show");
  const told = markNewThing(late);
  check(!newThingDue(told) && !newThingDue(told, "stats"), "…and nothing else new that week");
  check(newThingDue(told, "phone"), "the opening matches' own cards never wait");
  check(newThingDue({ ...told, week: 10 }), "week 10: the next one");
  check(newThingDue(markNewThing(markNewThing(c))), "the first matches have no limit");
}

// ── Nine matches of a new career, written down ──
const visit = (label: string) => {
  const shown: string[] = [];
  let up: Turn | null = null, fresh = 0;
  const early = earlyDays(c);
  for (let i = 0; i < 20; i++) {
    const beat = storyBeat(c, starsNow(c)), mech = mechanicGuideDue(c), talk = setPieceTalkDue(c);
    up = nextPop({
      beat: beat && newThingDue(c, beat) && beat, mechanic: mech && newThingDue(c) && mech, setpiece: talk?.duties.join(),
    }, early, up);
    if (!up) break;
    shown.push(up.id);
    if (up.pop === "beat") {
      c = markNewThing(ackBeat(c, beat!)); fresh++;
      if (beat === "training") for (const s of TRAINING_DAY) c = recordTrainingDayDrill(recordDrill(c), s);
    } else if (up.pop === "mechanic") { c = markNewThing(markSeen(c, `mech-${mech}`)); fresh++; }
    else c = markSetPieceTold(c, talk!.duties);
  }
  console.log(`  ${label}: ${shown.join(" → ") || "nothing"}`);
  return { shown, fresh, early };
};
const start = visit("signing day");
check(start.shown.join() === "boots", `signing day: the old boots (${start.shown})`);
const all: string[] = [...start.shown];
for (let m = 1; m <= 9; m++) {
  const f = nextFixtureFor(c)!;
  const goals = m === 4 ? 1 : 0;
  c = recordFirstMatch(creditMatchResult(c, f, finaliseMatch(6 + goals, goals, 0, 25, 90, goals + 1, 0, c, [], null, [], f)).career);
  // From match 4 on a move opens in the same week as the first goal.
  if (m === 4) c = { ...c, skills: { ...c.skills, pace: 66 } };
  const v = visit(`after match ${m}${goals ? " (first goal)" : ""}`);
  all.push(...v.shown);
  if (!v.early) check(v.fresh <= 1, `after match ${m}: one new thing at most (${v.shown})`);
}
for (const b of ["training", "candeal", "can", "phone", "shop", "stats", "dribble"]) check(all.includes(b), `${b} still came`);
check(new Set(all).size === all.length, "nothing came twice");

console.log(fails ? `${fails} FAILED` : "PASS  one pop-up at a time on Home: people, rewards, new things (one a week), news");
process.exit(fails ? 1 : 0);

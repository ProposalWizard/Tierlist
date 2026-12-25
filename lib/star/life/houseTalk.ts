/**
 * WHAT A VISITOR SAYS WHEN YOU WALK UP TO HIM IN YOUR HOUSE (plan phase 2: visitors who come and go).
 * Two lines: one about what he is doing right now, one about the time of day. Seeded, so the same
 * moment says the same thing. The round menu (the real conversations) is a later phase; these are the
 * small lines on the tap card. Every line is written out here: no blanks, no names of pools.
 * Pure. Test: tests/star/houseRoutines.mts (every line filled in, none repeated within a set).
 */
import { seeded, hashId, type DayPhase } from "../world3d/routine";
import type { VisitKind } from "./houseRoutines";
import type { VisitorRole } from "./dayPlan";

/** What he is doing → what he says about it. */
export const DOING_LINES: Record<VisitorRole, Partial<Record<string, string[]>>> = {
  mate: {
    arrive: ["Alright. I was just passing. I live miles away.", "Is this all yours? Is that all yours as well?", "Don't get up. You've not got up. Fine."],
    invited: ["Got your text. What've you got in?", "I came straight here. I went to the shop, then straight here.", "I didn't bring anything. I did think about it."],
    sofa: ["Budge up. No, the other way.", "This lot can't defend a corner. Look. Look at that.", "Is this live? Don't tell me the score if it isn't."],
    fridge: ["I've had one of your cans. I've had two.", "There's only warm ones left. I moved the warm ones.", "Is any of this, like, food?"],
    coffee: ["How d'you work this? No, leave me. I've pressed it now.", "It's loud, this. Is it meant to be this loud?"],
    pool: ["Winner stays on. I'm winner.", "I'm stripes. I'm always stripes.", "Watch this. No, hang on. Watch this."],
    darts: ["Double top. Watch. That one was a practice.", "Nearest the bull goes first. That's not nearest."],
    arcade: ["I've nearly got your high score. Go away.", "Who's AAA? He's unbelievable."],
    lounger1: ["I could live here. I'm only saying I could.", "Shout me when there's food."],
    call: ["Two minutes, it's my mum. It won't be two minutes.", "Sorry, it's my agent. He's got a man with a thing.", "I'm telling the missus I'm nearly home."],
    meet: ["Your chef won't tell me what it is.", "I've asked what's for dinner. I've asked twice."],
    away: ["Back in a sec. Don't touch my drink."],
    leave: ["Right, I'm off. I said that an hour ago.", "My place next time. There's only the one chair, mind."],
  },
  chef: {
    arrive: ["Afternoon. Don't help. Please don't help.", "I've got everything. I've got my own knives."],
    cook: ["Chicken, rice, greens. Don't pull that face.", "Twenty minutes. Have you been at the crisps?", "It's not ready. No, you can't have a bit."],
    fridge: ["Who's put cans on my lettuce?", "There were six eggs in here. There's one egg."],
    clean: ["Leave the pans. You do them wrong.", "Nearly done. Mind, that's hot."],
    away: ["I'm only out the back."],
    leave: ["It's in the oven. Forty minutes at 180. Not two hundred.", "See you tomorrow. Eat the green bit."],
  },
  cleaner: {
    arrive: ["Morning. Only me.", "I'll start upstairs. Is it bad? I've brought the big gloves."],
    clean: ["Don't mind me. Feet.", "Who left the cans out? I'm not saying it was you.", "Shoes. Shoes. That's just been done."],
    away: ["I'm only getting the hoover."],
    leave: ["All done. I've not touched that drawer.", "That's me. There's a sock on the stairs. I've left it."],
  },
};

/** What he adds about the time of day. */
export const PHASE_LINES: Record<VisitorRole, Record<DayPhase, string[]>> = {
  mate: {
    night: ["I should get off, really. What's on?"],
    morning: ["Is that the time? Is it? It can't be."],
    midday: ["Have you eaten? I've eaten. I could eat."],
    afternoon: ["You thought about the weekend? I've not. I have a bit.", "The gaffer wants us in early tomorrow. He won't say why."],
    evening: ["I won't stop long. Have you got crisps?", "You watching the late one? I might as well stay for it."],
  },
  chef: {
    night: ["That's me, after this. The cat'll be going mad."],
    morning: ["Lunch is half one. Not twenty to two."],
    midday: ["Lunch is half one. That's not now."],
    afternoon: ["Dinner's at seven. Put that down."],
    evening: ["Dinner's at seven. Wash your hands."],
  },
  cleaner: {
    night: ["I'm just finishing. Don't walk on that."],
    morning: ["I'll be out by twelve."],
    midday: ["I'll be out by twelve. What time is it? Right."],
    afternoon: ["Nearly done. That's wet, that."],
    evening: ["Nearly done. What have you been doing in here?"],
  },
};

export const ROLE_LABEL: Record<VisitorRole, string> = { mate: "Team-mate", chef: "Your chef", cleaner: "Your cleaner" };

/** The tap card's two lines and his role. */
export function houseTalk(o: { who: VisitorRole; step: VisitKind; target?: string; phase: DayPhase; why?: string; seed: string }): { role: string; lines: string[] } {
  const r = seeded(hashId(o.seed));
  const book = DOING_LINES[o.who];
  const key = o.step === "use" ? (o.target ?? "sofa")
    : o.step === "arrive" && o.who === "mate" && o.why === "You texted him" ? "invited"
    : o.step === "go" ? "arrive" : o.step === "cook" ? "cook" : o.step;
  const set = book[key] ?? book.arrive ?? [];
  const tail = PHASE_LINES[o.who][o.phase];
  const lines = [set[Math.floor(r() * set.length)], tail[Math.floor(r() * tail.length)]].filter((x): x is string => !!x);
  return { role: ROLE_LABEL[o.who], lines };
}

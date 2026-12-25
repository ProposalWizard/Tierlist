/**
 * THE POINTER TOURS — what each pop-up says and what it points at.
 *
 * Harry, 1 Oct 2026 (P7, P9, P10, P42, P66-P68, P102, P104): small NSS-style
 * pop-ups with a hand that point AT real things, in order — "Home", "your
 * player", "star rating", "energy", then "Go to training" which you must
 * press. "So the tutorial doesn't drag on, drag on, drag on."
 *
 * v0.24 (Harry, 2 Oct 2026): every screen's tour opens BY ITSELF the first
 * time you visit it and explains that screen's top bar (P1-22, P1-33, P1-42);
 * the "?" replays it. Training gets its own tutorial (P2-56 to P2-65), the
 * first match explains energy (P2-81) and Post Match Reactions are explained
 * (P2-85). Plain English, short lines.
 *
 * `target` is a `data-tour` name on a real element (components/star/
 * PointerTour.tsx finds it). `press` = the player has to press the thing
 * itself.
 */
import type { CareerDivision } from "./calendar";

export interface TourStep {
  /** A `data-tour` name, "screen" (the whole page), or "css:<selector>" for a
   *  thing that carries no tour name (the match's energy strip). */
  target: string;
  text: string;
  press?: boolean;
  /** Swipe, not tap (Mikey's phone test, 17 Nov 2026: "the swipe should be the
   *  main one ... the one it directs you to do in the tutorial"). The hand
   *  slides across the page in this direction and the page underneath takes
   *  the swipe; a tap on the target still works too. */
  swipe?: "left" | "right";
}

// The lines that explain the top bar. Every screen's tour starts with the bars
// it shows (Harry, 2 Oct 2026, P1-22, P1-33: "the first time they go to that
// page, it needs to tell them … this is what this bar is").
const BAR = {
  rating: { target: "rating", text: "Your star rating. Training, matches and fame make it go up" },
  // Mikey's playtest, 24 Oct 2026: "capitalize ENERGY", and a can is a KIB can.
  energy: { target: "energy", text: "Your ENERGY. Drills and matches use it. Rest days give it back, and a KIB can tops it up" },
  money: { target: "money", text: "Your money. Matches pay you" },
  happiness: { target: "happiness", text: "Your happiness: how your boss, team and fans feel about you. Happier players get more energy back when they rest" },
  reputation: { target: "reputation", text: "Your reputation. It is how people in football see you" },
  help: { target: "css:[data-help-button]", text: "Tap ? on any screen to see this again" },
} satisfies Record<string, TourStep>;

/**
 * v0.25 (Harry and Mikey, live on their phones, 2 Oct 2026): "it doesn't have
 * to tell you about every single aspect on every page, maybe it should just be
 * the key things." Every tour is at most 3 short steps. Steps that only named
 * an obvious button are gone. The steps an unlock flow needs (a "press" step)
 * stay.
 */

/** Energy, at the very start (v0.25, point 37: "this should probably just be
 *  the start of the game"). It used to be explained at the first full time. */
const ENERGY_MODES: TourStep = { target: "energy", text: "In a match you pick Low, Medium or High. High: the ball comes to you more, but energy drops fast" };

/** A new career's first screen. v0.25 (game first): energy, then "You've got
 *  a game today". No Skip on the last step (P2-55). */
/** `daysToGame`: days until the next match, as Home's next-match card counts
 *  them (HomeHub `daysToNext`). The tip said "today" while the card said
 *  "2 days" (22 Oct 2026 playtest); it now says what the card says. */
export function welcomeTour(gameFirst: boolean, daysToGame = 0, story = false): TourStep[] {
  // The story: Low / Medium / High is told in your first match, beside the
  // bars, not here (Mikey's playtest, 24 Oct 2026).
  if (story) return [BAR.energy, { target: "nav-play", text: "Your first game is next. You're in the squad. Tap Play", press: true }];
  return [
    BAR.energy,
    ENERGY_MODES,
    story
      ? { target: "nav-play", text: "Your first game is next. You're in the squad. Tap Play", press: true }
      : gameFirst
      ? { target: "nav-play", text: `${gameWhen(daysToGame)}. Tap Play`, press: true }
      : { target: "nav-training", text: "Go to training", press: true },
  ];
}
/** "You've got a game today" only on the day; otherwise when it is. */
export function gameWhen(days: number): string {
  if (days <= 0) return "You've got a game today";
  if (days === 1) return "Your next game is tomorrow";
  return `Your next game is in ${days} days`;
}

/** The v0.24 order's welcome (kept for a save part-way through it). */
export const WELCOME_TOUR: TourStep[] = welcomeTour(false);

/** The first time on the Training page: what it is, then you must start Power. */
export const TRAINING_TOUR: TourStep[] = [
  { target: "sessions", text: "Drills make your skills better. You get two each week" },
  { target: "skill-power", text: "Start with Power. Tap it", press: true },
];

/** The level list, the first time: start at level 1. */
export const LEVEL_TOUR: TourStep[] = [
  { target: "level-1", text: "Each level gives you three tries. Score on the first try for three stars. Tap level 1", press: true },
];

/** Back on Training after the first drill (P2-63). The v0.24 order only:
 *  on the game-first order one drill is enough (v0.25.1). */
export const ONE_MORE_DRILL_TOUR: TourStep[] = [
  { target: "sessions", text: "One drill done. Do one more" },
];

/** Both drills done (v0.24 order): the League opens (P2-65, P2-66). */
export const LEAGUE_TOUR: TourStep[] = [
  { target: "sessions", text: "Training done for this week. Next: the match" },
  { target: "nav-league", text: "League unlocked", press: true },
];

/** Inside the League, once. */
export const LEAGUE_SCREEN_TOUR: TourStep[] = [
  { target: "screen", text: "Your league. Win matches to go up the table. The top teams go up a division" },
];
/** The League's pointer, in your own league's words (I6): nobody goes up from the
 *  Premier League, its top five reach the Champions League (qualification.ts rule 1).
 *  The same line on the first visit and from the "?". */
export function leagueTour(division: CareerDivision): TourStep[] {
  return division === "premier"
    ? [{ target: "screen", text: "Your league. Win matches to go up the table. The top five reach the Champions League" }]
    : LEAGUE_SCREEN_TOUR;
}

/** Back home before the first game (v0.24 order). */
export const FIRST_GAME_TOUR: TourStep[] = [
  { target: "nav-play", text: "To earn coins, play your first game", press: true },
];

/** After the first game: go and meet the boss (P2-86, P2-87). v0.25: the
 *  manager's talk is what opens Relations. */
export function bossTour(gameFirst: boolean): TourStep[] {
  // Relations left the bar (master plan 1, 22 Oct 2026): the manager's word
  // comes through the Phone, which opens his talk while it is due.
  return [{ target: "nav-phone", text: gameFirst ? "Your manager wants a word. Tap Phone" : "Time to meet your boss. Tap Phone", press: true }];
}
export const BOSS_TOUR: TourStep[] = bossTour(false);

/**
 * RELATIONS, EXPLAINED (v0.25.1, Harry, 3 Oct 2026: "once relations is
 * unlocked you're straight away re-routed to training, it should explain the
 * page and what relations do"). After the manager's talk you stay on
 * Relations and this runs. Every line is read off the real rules:
 *   - the bars: green at 70+, yellow at 40+, red below (RelationsPage.tsx);
 *     a match moves boss, team and fans up or down with your rating
 *     (matchStats.ts, careerFlow.ts creditMatchResult);
 *   - boss: 40% of whether you are picked; under 40 you are benched, under
 *     30 left out (selection.ts);
 *   - team: how well team-mates pass and finish in your chances, and how
 *     often the ball comes back to you (canvasEngine.ts, teamRelationship);
 *   - fans: fan mail (fanmail.ts), and some sponsor deals need 40-45 with the
 *     fans (sponsorDeals.ts);
 *   - the play button is a short game that costs one day of the week; a win
 *     lifts the bar, a loss drops it (relationshipGame.ts).
 * Two steps, then (on a new career) a pointer to Training.
 */
// One general line (Mikey's playtest, 24 Oct 2026: "way too specific … it
// should just have a general description of relationships").
const RELATIONS_EXPLAIN: TourStep[] = [
  { target: "screen", text: "This is how different people feel about you. It can matter a lot for your career" },
];

/** The Relations tour. `trainingNext`: training is the next first step, so the
 *  last step sends you there. */
export function relationsTour(trainingNext: boolean): TourStep[] {
  return trainingNext
    ? [...RELATIONS_EXPLAIN, { target: "nav-training", text: "Next: do a training drill. Tap Training", press: true }]
    : RELATIONS_EXPLAIN;
}

/** On Relations, while the boss meeting is the next first step. */
export const BOSS_MEETING_TOUR: TourStep[] = [
  { target: `css:button[aria-label^="The manager's penalties"]`, text: "Your manager wants to see your penalties. Tap here", press: true },
];

/** The phone step: the Shop, and the phone in it. v0.25: when you cannot pay
 *  for it yet, the tour says so (price, how much more) and asks for no tap. */
export function shopTour(line: string, canBuy: boolean): TourStep[] {
  return canBuy
    // The Shop hint is words now, not a button (Mikey, 23 Oct 2026): it says swipe.
    ? [{ target: "tab-2", text: `Swipe left to the Shop. ${line}: buy it there`, swipe: "left" }]
    : [{ target: "tab-2", text: `Your next step is a phone. ${line}` }];
}
export const SHOP_TOUR: TourStep[] = shopTour("Your first phone", true);

/** The phone was bought: open it. */
export const PHONE_TOUR: TourStep[] = [
  { target: "nav-phone", text: "Your phone is open. Tap it", press: true },
];

/** Achievements: the next first step's Go button, with that step's prompt. */
export const stepTour = (prompt: string): TourStep[] => [
  { target: "step-go", text: `${prompt}. Tap Go`, press: true },
];

/** Post Match Reactions, the first time (P2-85). */
export const REACTIONS_TOUR: TourStep[] = [
  { target: "reactions-feed", text: "After every match, fans, the press and clubs react. Good games make you more famous" },
];

/** Replayed from the "?" button, and shown by itself the first time you open
 *  each screen (P1-42: "you shouldn't have to tap the question mark,
 *  especially the first time"). Each one starts with that screen's top bar. */
export type HelpScreen = "home" | "stats" | "shop" | "training" | "relations" | "league" | "style" | "settings" | "achievements" | "phone" | "sponsors" | "cans" | "boots";

export const HELP_TOURS: Record<HelpScreen, TourStep[]> = {
  home: [BAR.rating, BAR.energy, BAR.money],
  stats: [{ target: "screen", text: "Your stats, your form and your records" }],
  shop: [{ target: "screen", text: "Cans give energy. Boots make your shots better. Style raises your fame" }],
  cans: [{ target: "screen", text: "A can gives you energy. Keep some for weeks with two matches" }],
  boots: [{ target: "screen", text: "Boots add power and technique for a number of matches" }],
  training: [
    { target: "sessions", text: "You get two drills each week" },
    { target: "screen", text: "Pick a drill. Stars on each level make the skill better" },
  ],
  relations: RELATIONS_EXPLAIN,
  league: [{ target: "screen", text: "Your league. Win matches to go up the table. The top teams go up a division" }],
  style: [{ target: "screen", text: "Buy things to raise your fame. More open as your star rating goes up" }],
  settings: [{ target: "screen", text: "Sound, the look of the game and your saves" }],
  achievements: [{ target: "screen", text: "Your first steps are at the top. Each one opens something new" }],
  phone: [{ target: "screen", text: "Your phone. Messages, fixtures, your squad and an App Store for more apps" }],
  sponsors: [{ target: "screen", text: "Sponsors pay you every week. Hit a deal's target and keep the brand happy" }],
};

/** The story's training day (lib/star/story.ts): one drill at a time. */
const DRILL_NAME: Record<string, string> = { power: "Power", technique: "Technique", pace: "Pace", vision: "Vision", freeKick: "Free Kick", aerial: "Aerial & Acrobatics" };
export function trainingDayTour(next: string, left: number, total: number): TourStep[] {
  const done = total - left;
  return [{ target: `skill-${next}`, text: done === 0
    ? `Training day: two drills, free. Start with ${DRILL_NAME[next] ?? next}. Tap it`
    : `${done} of ${total} done. Next: ${DRILL_NAME[next] ?? next}. Tap it`, press: true }];
}

/** The story's first Shop visit: the cans, then the boots. */
export const STORY_SHOP_TOUR: TourStep[] = [
  { target: "cat-cans", text: "Cans give you energy for matches" },
  { target: "shop-tab-boots", text: "Boots make your shots better. Tap Boots", press: true },
];

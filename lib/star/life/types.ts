/**
 * THE LIVING WORLD — phase 1 types (Harry, 20 Nov 2026; design:
 * docs/plans/living-world-design-2026-11-20.md).
 *
 * Two halves:
 *  - THE BOOK: events as data (book/events.json), in the design's schema
 *    (part 1.1). Nothing about an event lives in code.
 *  - THE SAVE: `career.life` (LifeState), small and additive. Every person you
 *    meet keeps respect / bond / grudge (0-100) and up to 6 memory lines.
 *
 * Off in the real career (flag.ts) until Harry says; played on /star-life-dev.
 */

// ═══════════════════════ THE BOOK ═══════════════════════

export type LifeSize = "small" | "medium" | "big";
/** The 4 phase-1 templates (design 1.4). talk-scene is a still in phase 1. */
export type LifeTemplate = "phone-call" | "text-thread" | "feed-post" | "talk-scene";
/** When the director looks for an event. */
export type LifeMoment =
  | "after-match" | "arrive:training" | "home:evening" | "driving"
  | "walkout" | "season-end" | "leave:casino"
  | "followUp" | "social:drive" | "social:races";

export const LIFE_MOMENTS: LifeMoment[] = [
  "after-match", "arrive:training", "home:evening", "driving", "walkout", "season-end", "leave:casino",
  "followUp", "social:drive", "social:races",
];

/** A cast slot and the rule that fills it (cast.ts). */
export interface CastSlot {
  slot: string;
  /** "squad" (a team-mate, filtered by `where`, ordered by `order`), a role
   *  ("manager", "agent", "dad", "mum", "brother", "physio", "kitman",
   *  "tabloid", "broadsheet"), "stranger" (a one-off, never stored),
   *  "social" (the team-mate a social action is with), "memory" (whoever
   *  holds one of `tags`), "carried" (handed over by the event that set up
   *  this follow-up). */
  pick: "squad" | "manager" | "agent" | "dad" | "mum" | "brother" | "physio" | "kitman" | "tabloid" | "broadsheet" | "stranger" | "social" | "memory" | "carried"
    // Story arcs (Events v2 batch 1): people around the club and your life, each one id per career (people.ts).
    | "groundsman" | "canteen" | "chairman" | "coach" | "partner" | "sister" | "pal" | "fan" | "kidfan" | "reporter" | "neighbour" | "rival" | "legend" | "sponsor" | "referee"
    // Job W (anchor flavours): whoever is closest to you of `from` (spine.ts companionOf).
    | "companion";
  /** companion (job W): where to look, closest (highest bond) first: "first-club-mate" (a team-mate
   *  from your first club, even after you left), "partner", "pal", "squad" (a team-mate now). */
  from?: ("first-club-mate" | "partner" | "pal" | "squad")[];
  /** companion: the least bond that counts (default 35); nobody that close = the slot stays empty. */
  minBond?: number;
  /** Person conditions (cond.ts), all must hold. */
  where?: string[];
  order?: "bond-desc" | "bond-asc" | "grudge-desc" | "random" | "youngest" | "best";
  tags?: string[];
  /** The event still fires without this slot (the hit piece's source). */
  optional?: boolean;
  /** A club person (legend, kit man …) at THIS club, not yours: a club slug (unlocks.ts clubSlug).
   *  The other side's legend on a European night (`"pick": "legend", "club": "real-madrid"`). Job C2,
   *  28 Nov 2026. "first" = your first club's person, wherever you are now. Optional; a slot without
   *  it is cast exactly as before. */
  club?: string;
}

export interface LifeCost {
  /** Weeks of your own wage (money.ts reads the same income). */
  moneyWeeks?: number;
  /** One of the week's actions (week.ts). */
  weekAction?: number;
  energy?: number;
}

export interface LifeEffects {
  boss?: number; team?: number; fans?: number; fame?: number; reputation?: number;
  /** + paid to you, − taken: weeks of your own wage. */
  moneyWeeks?: number;
  energy?: number;
  matchFitness?: number;
  /** Marks the season as not clean (dilemmas.ts applyEffects). */
  scandal?: boolean;
  /** "car" takes your best car for good (Harry: "u'd lose whatever u wager"). */
  take?: "car";
  kibCans?: { basic?: number; premium?: number; elite?: number };
  /** A life flag (LifeState.flags) the book itself reads later, e.g. "duel:shirt". */
  flag?: string;
}

export interface NpcDelta { slot: string; respect?: number; bond?: number; grudge?: number }
export interface Remember { slot: string; tag: string; strength: 1 | 2 | 3;
  /** "X will remember that." (marks.ts): false hides it, true shows it for a strength-1 memory too. */
  mark?: boolean }
export interface FollowUp { event: string; afterWeeks: [number, number]; if?: string }

export interface LifeOutcome {
  /** Share of the time this outcome happens; the chances of a choice add up to 1. */
  chance?: number;
  /** Or a condition (cond.ts); the first true one wins, a plain one is the fallback. */
  if?: string;
  text: string;
  effects?: LifeEffects;
  npc?: NpcDelta[];
  remember?: Remember[];
  followUp?: FollowUp;
}

/** A phase-1 minigame, resolved on the spot (no new art): a skill check
 *  against a number, or your own horse in a race. */
export type LifeMinigame =
  | { kind: "skill-check"; stat: "pace" | "power" | "technique" | "vision" | "freeKick"; target: number }
  | { kind: "horse-race" };

/** How an answer sounds (decision screens, Harry 20 Nov 2026 15:35). The
 *  tone dial reads only humble / calm / confident / fiery; the Telltale lines
 *  may use any of them as their tag. */
export type LifeTone = "humble" | "calm" | "confident" | "fiery" | "honest" | "lie" | "kind" | "cold" | "brave" | "reckless";
/** Which screen asks the question: Telltale (the other person or the world
 *  forces the moment: slow-mo, a clock, silence is an answer), the football
 *  tone dial (press, mixed zone, training talks, dilemmas) or the plain card. */
export type LifeScreen = "telltale" | "dial" | "card";

export interface LifeChoice {
  id: string;
  label: string;
  /** The tone tag shown on the answer (Telltale) or its place on the dial. */
  tone?: LifeTone;
  /** "… Say nothing" / "… No comment": a real answer, and the one the clock
   *  picks when it runs out. At most one per event. */
  silent?: boolean;
  requires?: string[];
  cost?: LifeCost;
  minigame?: LifeMinigame;
  outcomes: LifeOutcome[];
  /** Job W (rule 2): what this answer tells the story, kept for good (told.ts): `told(tag)`, `{told:<arc>}`. */
  told?: string;
}

export interface LifeCallback {
  /** "slot:tag": whoever holds the tag. */
  ifMemory: string;
  /** "event:any" (any later event he is in), "event:<id>", "social:chat",
   *  "social:any", or a later phase's hook ("match:…", "negotiation", …) which
   *  is stored and shown on the People page but not played yet. */
  where: string;
  line: string;
}

export interface LifeEvent {
  id: string;
  title: string;
  category: string;
  place: string;
  size: LifeSize;
  rarity: "common" | "uncommon" | "rare" | "follow-up" | "social-action" | "callback";
  template: LifeTemplate;
  /** Which decision screen asks it (decision.ts screenFor; default "card"). */
  screen?: LifeScreen;
  /** The cast slot whose line it is (the one who stays in colour; default the first). */
  speaker?: string;
  /** Telltale only: seconds on the clock at Normal (default 8). */
  clockSeconds?: number;
  trigger: {
    when: LifeMoment[];
    requires?: string[];
    cooldownWeeks?: number;
    group?: string;
    once?: boolean;
    maxPerCareer?: number;
  };
  /** Paid once when the event opens (a social outing's ticket). */
  cost?: LifeCost;
  cast: CastSlot[];
  setup: string[];
  choices: LifeChoice[];
  callbacks: LifeCallback[];
}

export interface LifeChat {
  id: string;
  /** Person conditions (cond.ts) on the team-mate. */
  where?: string[];
  /** Career conditions. */
  when?: string[];
  lines: string[];
}

// ═══════════════════════ THE SAVE ═══════════════════════

/** One memory line: [tag, life week, strength 1-3]. */
export type LifeMemory = [string, number, 1 | 2 | 3];

/** One person: respect, bond, grudge (0-100) and up to 6 memories. */
export interface LifePerson {
  r: number; b: number; g: number;
  m: LifeMemory[];
  /** Life week he was first met (a new signing is one met lately). */
  s: number;
  /** A fall-out is counted against the team bar (people.ts); cleared on repair. */
  f?: 1;
  /** A team-mate's name, kept so a man who has left can still come back. */
  n?: string;
  /** Job W (rule 4): story beats you have shared with him (counted in a tiered book only). Read as `<slot>.met`. */
  t?: number;
}

export interface LifePending {
  event: string;
  due: number;
  cast: Record<string, string>;
  if?: string;
}

export interface LifeLogRow { w: number; e: string; c: string; t: string }

export interface LifeState {
  /** 1 = phase 1; 2 = the v2 fields below may be present (migrate.ts). */
  v: 1 | 2;
  people: Record<string, LifePerson>;
  /** Things the whole dressing room saw. */
  squad: LifeMemory[];
  /** Things about you (paid off a photo). */
  self: LifeMemory[];
  /** Event id → the life weeks it fired. */
  fired: Record<string, number[]>;
  pending: LifePending[];
  groups: Record<string, number>;
  cats: Record<string, number>;
  /** This week's budget: [life week, events, medium-or-big events]. */
  wk: [number, number, number];
  lastBig: number;
  /** Social actions this week: [life week, {person: count}]. */
  soc: [number, Record<string, number>];
  flags: string[];
  /** Kept fraction of the team bar's moves from one person (a fifth each). */
  teamCarry: number;
  /** The last 12 things that happened (the People page's "Lately"). */
  log: LifeLogRow[];
  /** When each team-mate joined (life week; 0 = there when the life block
   *  started), so "a new signing" means new to the club, not new to you. */
  roster?: Record<string, number>;
  /** Your voice this season (decision screens): [season, humble, calm, confident, fiery, said nothing]. */
  voice?: [number, number, number, number, number, number];
  /** A role's person pinned for this career (pool.ts): role → pool id. Only set when a save
   *  must keep someone the seed would not pick (an old save's Den). */
  pool?: Record<string, string>;
  // ── Events v2 (arcs, promises, objectives; lib/star/life/arcs.ts). All optional. ──
  /** Stories in progress (and finished ones not packed yet), by arc id. */
  arcs?: Record<string, ArcRun>;
  /** Finished stories, packed small (arcPack.ts): one short word each, joined by spaces, e.g.
   *  "k3f9q11b.7" = story code, ending code, start week, beats played. Read them with arcsOf. */
  fin?: string;
  /** Promises and debts: up to 6 open, the last 20 kept or broken. */
  promises?: PromiseRun[];
  /** Match objectives a talk set (at most 2). */
  objs?: ObjectiveRun[];
  /** Things a story gave you ("item:dens-ball-bag", "garden:hundred-balls-corner"). */
  got?: string[];
  /** Places on the driving map (./mapMissions.ts): the ones a story built for good, each with its town, and the
   *  temporary ones (missions). At most 24. */
  mp?: MapRec[];
  /** Notices waiting to be shown once (a promise kept or broken, a reminder text). */
  notes?: ArcNotice[];
  /** Club people (people.ts, 28 Nov 2026): the club whose people have the plain ids (your first club,
   *  set at the first story moment of a tiered book), and another club's person pinned when a story
   *  first met him: "kitman@ab12" → pool id. */
  home?: string;
  cpool?: Record<string, string>;
  /** The tactics board (job H): [your position before, club matches left]; after the last one
   *  career.playAs goes back ("" = your real position). */
  pa?: [string, number];
  /** The team sheet (job H): ["start" | "bench", club matches left] (selection.ts). */
  pick?: ["start" | "bench", number];
  // ── The story world (job B, 28 Nov 2026; docs/plans/STORY_WORLD_PLAN.md parts 1, 2c, 4). All optional:
  //    an old save has none of them and loads byte for byte. ──
  /** Unlocks (unlocks.ts): 3-letter codes joined by spaces, never trimmed. Read with unlocksOf / has(). */
  ul?: string;
  /** KEY ITEMS (job S, keyItems.ts): when and where each key item came, who gave it, and whether it has
   *  opened its thing: "code~week~club slug~giver id~u|-" joined by spaces. Never trimmed (3 keys: ~0.1 KB). */
  ki?: string;
  /** The scrapbook (scrapbook.ts): what the world remembers about you, "code.week.strength" joined by
   *  spaces, 48 lines at most. Read with book('tag') / since('tag'). */
  sb?: string;
  /** The milestone snapshot (milestones.ts): [age, star level, call-ups, trophies, seasons in the
   *  history, club code]. Written at each story moment of a tiered book. */
  ms?: [number, number, number, number, number, string];
  /** Milestone → the life week it happened (only the last JUST_WEEKS are kept). Read with just(...). */
  msw?: Record<string, number>;
  /** Echoes: a line due seasons later from someone in a story: [due week, person id, scrapbook tag's
   *  4-letter code, story code]. 6 at most. */
  ech?: [number, string, string, string][];
  // ── Job W (28 Nov 2026). All optional; an old save has none of them. ──
  /** What you told each story (told.ts): "code:tag" joined by spaces, 40 at most, kept after packing. */
  tl?: string;
  /** The spine record (spine.ts): never trimmed, under 0.4 KB. "1m3" = act 1 began in season 3 on its
   *  milestone (d = on its deadline); "tag.5" = a spine tag written in season 5. Joined by spaces. */
  sp?: string;
  /** Pinned people (spine.ts): never forgotten by the people cap, and not counted in it. */
  pin?: string[];
  /** Simple mode is on (pause.ts): the life week the stories were left. Gone once they are picked up again. */
  off?: number;
}

export const PERSON_MEMORY_CAP = 6;
export const PEOPLE_CAP = 60;

// ═══════════════════════ EVENTS V2 (docs/plans/living-world-events-v2-2026-11-20.md) ═══════════════════════

/** A value an arc keeps between beats (who won, your best, the path you took). */
export type ArcVar = number | string;

/** One reply in a talk. Goes to another node, or ends the talk. */
export interface TalkReply {
  id: string;
  label: string;
  tone?: LifeTone;
  silent?: boolean;
  requires?: string[];
  goto?: string;
  end?: string;
  /** The talk's running mood: how he is taking you. */
  mood?: number;
  /** How you say it, if the story wants to choose (talkFeel.ts); else it is worked out from the tone and the words. */
  feel?: import("./talkFeel").FeelNote;
  /** A note for later in this same talk ("snapped"). */
  set?: string[];
  /** Values the arc keeps. */
  var?: Record<string, ArcVar>;
  /** Makes this promise (an id in the arc's promises). */
  promise?: string;
  /** Job W (rule 2): what this answer tells the story, kept for good (told.ts). */
  told?: string;
  cost?: LifeCost;
  /** A short cut scene this answer leads to (lib/star/cutscene/storySceneIds.ts), played after the
   *  reply and before what comes next. An outcome's own `cutscene` wins over it. */
  cutscene?: string;
}

/** A value that depends on the arc: {"if": cond, "then": a, "else": b}. */
export interface IfValue { if: string; then: string; else: string }

/** A reply that opens a real game mode (activity.ts). */
export interface LifeActivity {
  /** "challenge": a list of rounds from the round library (drill.ts), any story; "strike-drill" is
   *  Den's hundred (the same screen with his six rounds). */
  mode: "strike-drill" | "crossbar" | "feed-drill" | "challenge"
    /** Story world D1-D4 (components/star/life/StoryModes.tsx): one penalty on the match engine;
     *  the gym board (plank or bench against a record); keep-ups in 3D; a sprint race on your legs. */
    | "penalties" | "gym" | "two-touch" | "pace-sprint"
    /** Story world D5-D10 (components/star/life/StoryModes2.tsx): a 1v1 duel, head tennis, the charity
     *  match and five-a-side on the match engine; the drive as a small one-thumb game. Karting is job N's 3D race (KartRace.tsx, lib/star/karting). */
    | "duel-1v1" | "head-tennis" | "testimonial-match" | "karting" | "drive" | "five-a-side";
  name: string;
  intro?: string;
  dials: {
    balls?: number; shots?: number; from?: string | IfValue; keeper?: boolean;
    /** two-touch: the bet (keep-ups). pace-sprint: the distance (m). penalties: words only. */
    target?: number; metres?: number; choice?: string;
    /** penalties: when this holds, the player means to miss (the dice then aim wide: 9 in 10 miss).
     *  On the pitch the player aims it himself; this only tells the dice what he meant. */
    missIf?: string;
    /** duel-1v1: first to this many. karting: laps. testimonial-match, five-a-side: minutes (words). */
    goals?: number; laps?: number; minutes?: number;
    /** Words a story writes for its game (who watches, the sides, the route): shown, never rules. */
    watchers?: string; teams?: string; you?: string; route?: string; talk?: string;
    side?: number; team?: string; against?: string;
    /** drive: who is in the passenger seat (a cast slot). */
    passenger?: { slot: string };
    targets?: ("bottom-left" | "bottom-right" | "bar")[]; light?: string; feed?: string;
    opponent?: { slot: string; else?: string }; shooter?: { slot: string };
    /** challenge: the rounds, in order (drill.ts RoundSpec: kind, balls, name, line, calls). */
    rounds?: { kind: string; balls?: number; name?: string; line?: string; calls?: string[]; voices?: (string | null)[] }[];
    /** challenge: who goes in goal for a keeper or double round (a cast slot; default the caller). */
    keeperSlot?: string;
    /** challenge: the story's own reaction lines (drill.ts ReactionLines: "hit", "saved",
     *  "keeper:saved", "streak3", "double:miss"…; {name} = who is in goal, {age} = the caller's age). */
    lines?: Record<string, string>;
  };
  score: string;
  /** Show the arc's best during it (an arc var name). */
  showBest?: string;
  /** Ten out of ten (the door). */
  target?: number;
  caller?: { slot: string; lines?: string[]; useLinesOf?: string };
  cost?: LifeCost;
  canAbandon: boolean;
  /** For a device that cannot run the mode: a skill check, shown as a roll. */
  fallback: { kind: "skill-check"; stat: "pace" | "power" | "technique" | "vision" | "freeKick"; target: number } | null;
}

export interface TalkNode {
  who?: string;
  /** This node on a different screen (the speech at Den's night: the dial). */
  screen?: LifeScreen;
  say?: string[];
  /** How he says it, if the story wants to choose (talkFeel.ts); else it is worked out from the words. */
  feel?: import("./talkFeel").FeelNote;
  replies?: TalkReply[];
  activity?: LifeActivity;
  /** [condition, node]: the first that holds; "" is the fallback. */
  result?: [string, string][];
}

/** A v2 outcome: a v1 outcome plus what it does to the story. */
export interface ArcOutcome extends LifeOutcome {
  arc?: {
    set?: Record<string, ArcVar>;
    add?: Record<string, number>;
    next?: string;
    /** Weeks until `next` is due (default 0). */
    afterWeeks?: [number, number];
    end?: string;
    retry?: string;
    reopen?: string;
    check?: string;
  };
  promise?: string;
  promiseBroken?: string[];
  objective?: { id: string; text: string; window: { matches: number }; met: string; onMet: string; onMiss: string; /** Who set it and why, for the card (default: the kit man arc's words). */ why?: string };
  give?: string;
  /** Job W (rule 3): this outcome hurts (an injury, a career ended, a limb, a scandal, a loss). It must
   *  follow a decision with a safe way out, and `clue` names where it was hinted first: an earlier beat
   *  of this story, this beat (said before you chose), or a story that fed this one (an arc id). */
  harm?: { kind: "injury" | "career" | "limb" | "scandal" | "loss"; clue: string };
  /** Job W (rule 7): a spine tag this outcome writes into the spine record (life.sp), read by spine('tag'). */
  spine?: string;
  /** What a `give` is called and does, for the card ([name, line]); the kit man's bag has its own. */
  giveWords?: [string, string];
  unlock?: string;
  /** KEY ITEMS (job S): use a key item from your pocket here: it opens its thing (keyItems.ts KEY_ITEMS
   *  `opens`) and is marked used. The story must read has(<key>) or keyReady(<key>) to get here. */
  useKey?: string;
  /** The scrapbook (job B): a line about you the whole world remembers, read later by book('tag') and
   *  since('tag'). A tag (strength 3, kept for good), or with a strength and an echo: a text from
   *  someone in the story, due a few seasons on. The tag must be in book/scrapbook.json. */
  book?: string | BookWrite;
  noteSquad?: string;
  train?: Partial<Record<"pace" | "power" | "technique" | "vision", number>>;
  startArc?: { id: string; with: Record<string, string> };
  /** The tactics board (job H): you play here for the next `matches` club matches (career.playAs),
   *  then back where you were. */
  playAs?: { pos: "GK" | "CB" | "LB" | "RB" | "CDM" | "CM" | "CAM" | "LW" | "RW" | "ST"; matches: number };
  /** The team sheet (job H): the gaffer starts you, or leaves you on the bench, for the next
   *  `matches` club matches (selection.ts reads life.pick). */
  pick?: { as: "start" | "bench"; matches: number };
  /** The contract sheet (job H): career.contract changes. `years` sets the seasons left; `wagePct`
   *  moves the wage by that share (-25 = a quarter less). */
  contract?: { years?: number; wagePct?: number };
  /** A short cut scene this outcome plays after the choice and before its text (job I, 28 Nov 2026:
   *  "sometimes the options you pick will lead to different cut scenes"). An id from
   *  lib/star/cutscene/storySceneIds.ts; the checker fails an unknown one. Nothing goes in the save. */
  cutscene?: string;
  /** This ending turns that cast slot down (an invite, an offer, a visit): a memory the first
   *  time, a bigger cost the second time across any story (snubs.ts). */
  snub?: string;
  /** Their line when it is the second time (default in snubs.ts). */
  snubTwice?: string;
}

export interface LifeTalk {
  start: string | IfValue;
  nodes: Record<string, TalkNode>;
  ends: Record<string, ArcOutcome[]>;
}

export interface ArcEntry {
  /** offer: a gold bubble on his round menu, gone when the week turns.
   *  standing: a bubble while the beat is open. invite: a text with three answers. */
  kind: "offer" | "standing" | "invite";
  on?: string;
  from?: string;
  bubble?: string;
  icon?: string;
  hint?: string;
  lastsDays?: number;
  /** The ending played if the offer runs out. */
  ifIgnored?: string | null;
  text?: string;
  /** invite: the three answers' labels. */
  labels?: Record<string, string>;
  choices?: string[];
  cost?: LifeCost;
  clash?: { if: string; cost: LifeCost; line: string };
}

/** A beat's event: a LifeEvent with a talk (or plain choices for a card). */
export interface ArcEvent extends Omit<LifeEvent, "choices"> {
  choices: (Omit<LifeChoice, "outcomes"> & { outcomes: ArcOutcome[] })[];
  talk?: LifeTalk;
  entry?: ArcEntry;
  variants?: { if: string; template?: LifeTemplate; place?: string; setupSwap?: string }[];
}

/** How a beat is shown (job H, Harry 28 Nov 2026: "every convo (or a lot of them) should be in 3D with
 *  a real person"): "3d" face to face with the real person in a 3D place; "phone" a text thread, a
 *  call or a post you find while scrolling (it can lead into a 3D meeting); "screen" a game screen
 *  (`gameScreen`). Optional: a beat without one plays as before. Counts: scripts/life/stage-tags.mjs. */
export type TalkStage = "3d" | "phone" | "screen";
export const TALK_STAGES: TalkStage[] = ["3d", "phone", "screen"];
/** The game screens a "screen" beat can use (components/star/life/GameScreens.tsx): the tactics
 *  board, the team sheet and the contract sheet (each with a real effect an ending can carry:
 *  `playAs`, `pick`, `contract`), a game (the beat opens an activity) and a moment in a match
 *  (shown over the match's scoreboard). */
export type GameScreenKind = "tactics" | "team-sheet" | "contract" | "game" | "match";
export const GAME_SCREENS: GameScreenKind[] = ["tactics", "team-sheet", "contract", "game", "match"];

export interface ArcBeat {
  id: string;
  title: string;
  /** How it is shown (TalkStage). */
  stage?: TalkStage;
  /** A "screen" beat's game screen. */
  gameScreen?: GameScreenKind;
  /** The quest log's line for this beat while it is the next thing (BotW's quest log). */
  hint: string;
  after?: { beat?: string; weeks?: [number, number]; seasons?: [number, number]; objective?: string; clock?: string };
  requires?: string[];
  repeat?: { everyWeeks: number; max: number };
  /** The card's picture: a chip, a big emoji or number, a paper note. */
  look?: { chip?: string; art?: string; big?: string; bigSub?: string; note?: { line: number; sign?: string; foot?: string } };
  /** Its number on the main line ("Beat 3 of 7"); none for a side beat. */
  n?: number;
  /** A short cut scene played as the beat opens, before its talk (an id from storySceneIds.ts). */
  cutscene?: string;
  /** A PLACE ON THE MAP for this beat (3 Dec 2026; ./mapMissions.ts): while the beat is waiting to be played the
   *  place stands on the driving map as a temporary mission; drive there and get out to play the beat. */
  map?: BeatMap;
  event: ArcEvent;
}

/**
 * A beat's place on the driving map (a temporary mission).
 *  - `place`: a definition id from lib/star/drive3d/placeDefs.ts ("tv-studio", "hotel" …), or the story's own.
 *  - `name`: what THIS story calls it ("Pike Lane Studios"). An invented name: no real brands.
 *  - `until`: when it leaves the map. `promise`: while that promise of this story is open (kept by this beat):
 *    not turning up breaks the promise, with its cost. `weeks`: that many weeks after the beat can first play;
 *    then `missed` (one of the beat's endings) plays: what not turning up does.
 *  - `town`: "here" (default): it is added to whichever town you live in now. "start": the town you lived in when
 *    the story began (a story about an old town's place).
 */
export interface BeatMap {
  place: string | import("../drive3d/placeDefs").InlinePlaceDef;
  name?: string;
  /** One plain line for the map's card. */
  line?: string;
  until: { promise: string } | { weeks: number; missed: string };
  town?: "here" | "start";
}

/**
 * A place on the map, in the save (`life.mp`; ./mapMissions.ts). Every record carries its TOWN (the club's slug
 * it was built at), so a career with several towns keeps each town's places.
 */
export interface MapRec {
  /** Its key on the map. */
  k: string;
  /** Its definition: an id from lib/star/drive3d/placeDefs.ts, or a story's own. */
  p: string | import("../drive3d/placeDefs").InlinePlaceDef;
  /** The town it stands in (a club's slug). */
  t: string;
  /** The life week it was put on the map. */
  w: number;
  /** It has been shown rising on the map. */
  s?: 1;
  /** A temporary place: the last life week it is there. */
  u?: number;
  /** Its mission is over; it is shown sinking the next time the map opens, then the record goes. */
  x?: 1;
  /** Its own name, its card's line, its "be there by" words. */
  n?: string; l?: string; b?: string;
  /** The story beat it belongs to: "<arc id>|<beat id>". */
  a?: string;
  /** What opens when you get out (a mission with no story). */
  o?: import("../drive3d/placeDefs").PlaceOpens;
}

export interface ArcPromiseDef {
  id: string;
  to: string;
  text: string;
  /** weeks: due that many weeks after it is made. beat: due when that beat plays. */
  due: { weeks?: [number, number]; beat?: string };
  /** What keeps it: that beat played (reached its game) or ended one of these ways. */
  keptBy: { beat: string; played?: boolean; ends?: string[] };
  /** Said in the phone list: when it is due, in words. */
  dueText: string;
  /** A text a week before a week-based deadline. */
  remind?: string;
  kept?: ArcOutcome;
  broken?: ArcOutcome;
}

/** How rare a story is: common (most careers) down to legendary (about 1 career in 30 to 50). */
export type StoryTier = "common" | "uncommon" | "rare" | "very-rare" | "legendary";
/** Where in a career a story belongs (the map's columns). */
export type StoryStage = "first-seasons" | "breaking-through" | "established" | "peak" | "veteran" | "last-seasons" | "any";

export interface LifeArc {
  id: string;
  /** Its short code in the save (arcPack.ts), 4 letters or digits. Leave it out: the code is made
   *  from the id. Set it only when the checker says two stories' codes clash; never change it later. */
  code?: string;
  title: string;
  owner: string;
  summary: string;
  /** small (one talk + a callback), medium (3-4 beats, a promise), big (5-7 beats across seasons, a game). */
  size?: LifeSize;
  /** Who it is about and how it feels (the writers' spread; the quest log does not read it). */
  about?: { who: string[]; tone: string[] };
  /** How often it starts when its first beat could (0-1, a seeded roll). No `start` = always (none in the book since 28 Nov; the kit man rolls too). */
  start?: {
    chance: number;
    /** Share of careers that ever meet this story (0-1), rolled once per career from the player's
     *  name (story batch 2). The save keeps every finished story, so one career cannot meet all of
     *  them; this spreads the book across careers. No `careers` = every career can. */
    careers?: number;
    /** How rare the story is (28 Nov 2026; the checker holds `careers` inside the tier's band,
     *  STORY_TIERS in validateArcs.ts). A book with tiers also starts its stories in a fair draw
     *  (arcs.ts), not first-come in file order. */
    tier?: StoryTier;
    /** The career stage it belongs to, in words for the map (docs/plans/STORY_BOOK_MAP.md). */
    stage?: StoryStage;
    /** Conditions checked only when the story would start (its stage window: age, season, level,
     *  a story it follows). Once started, the story plays on wherever the career goes. */
    when?: string[];
  };
  /** How the story is SHAPED (job L, 28 Nov 2026; lib/star/life/shapes.ts, README "Story shapes"): how
   *  it opens, where its cut scenes fall, what unlocks its big moment. Every story in the book has one;
   *  an old book's story has none and plays exactly as before. */
  shape?: StoryShape;
  /** A game mode this story needs that the activity host cannot mount yet. Such a story is
   *  checked but never plays (arcBook.ts WAITING_ARCS) until the mode is built. */
  needsActivity?: string;
  /** Job W (rule 7): a spine story (an anchor that always happens). spine.ts; README "The spine". */
  spine?: SpineDef;
  /** Job W (anchor flavours): story values set the moment it starts, from facts. Each value is the first
   *  row whose condition holds ("" always holds), e.g. "car": [["carTier>=4","fast"],["","old"]]. */
  flavour?: Record<string, [string, string][]>;
  cast: CastSlot[];
  vars: Record<string, ArcVar>;
  clocks: { id: string; label: string; segments: number; tick: { on: "season-end"; by: number }[]; startsAt: string; onFull: string }[];
  ends: { id: string; title: string; text: string }[];
  promises: Record<string, ArcPromiseDef>;
  beats: ArcBeat[];
}

/** A spine story (job W, rule 7). Harry writes what each act is; this is only when it may start. */
export interface SpineDef {
  /** Its act (1 = first). Act N waits until act N-1 has begun. */
  act: number;
  /** The earliest season it can start (1 = the first). Negative = counted from the last season
   *  (CAREER_SEASONS): -1 is the last, -2 the one before. */
  floor: number;
  /** Any one of these opens it once past the floor (cond.ts words). */
  milestone?: string[];
  /** The latest season: it starts anyway now, in its deadline flavour (arc.how == 'deadline').
   *  Negative = counted from the last season, as `floor`. */
  deadline: number;
  /** The finale: tied to the final season, never an age (floor and deadline must be negative). */
  finale?: boolean;
  /** DRAFT: kept out of real careers (only the test page and the soak load it). */
  draft?: boolean;
}

/** The story shapes (job L, 28 Nov 2026; lib/star/life/shapes.ts SHAPES has the words and an example of each). */
export type StoryShapeKind = "after-match" | "phone" | "mid-scene" | "slow-burn" | "earned" | "sequel" | "big-day" | "walk-up";

/** An earned gate: the beat (and its cut scenes) waits until you have earned it with a person. */
export interface ShapeGate {
  /** The beat it holds back (usually the big moment). */
  beat: string;
  /** Conditions read from the people memory (cond.ts): `known(slot)>=3`, `slot.bond>=60`, `slot.respect>=50`,
   *  `mem(slot,'tag')`, `kept(p-id)`. All must hold. */
  needs: string[];
  /** How many seasons it waits once the beat is due. Then `else` plays and the story closes. */
  waitSeasons: number;
  /** What happens when you never earned it (one new line; it must end the story and change something). */
  else: ArcOutcome;
}

export interface StoryShape {
  kind: StoryShapeKind;
  /** phone: what letting it ring does. "gone": the story never happens (a turn-down). "back-worse": it rings
   *  again in a few weeks and they are colder; let it ring twice and it is gone for good. */
  ignored?: "gone" | "back-worse";
  /** mid-scene: how far into the first beat's cut scene you are dropped (0-1 of its length). */
  from?: number;
  /** earned: the gate on the big moment. */
  gate?: ShapeGate;
}

/** One story in the save (small on purpose: ids, weeks, a few values). */
export interface ArcRun {
  /** Life week it started. */
  at: number;
  /** The club you were at when it started. */
  club: string;
  cast: Record<string, string>;
  v: Record<string, ArcVar>;
  /** Clock id → segments filled. */
  k: Record<string, number>;
  /** Beat id → life weeks it played. */
  f: Record<string, number[]>;
  /** Beat id → the life week it is due (set by an ending's `next`, an objective). */
  s: Record<string, number>;
  /** An open offer: [beat, person id, life week it goes]. */
  o?: [string, string, number];
  /** How it ended (an arc end id); a later beat can still change it. */
  done?: string;
  /** The last beat that played. */
  last?: string;
  /** A phone-shaped story (shapes.ts): how many times you let its first call ring. */
  rg?: number;
}

export interface PromiseRun {
  id: string;
  arc: string;
  to: string;
  /** What your phone shows, filled in when made. */
  text: string;
  made: number;
  /** Life week it is due by, or -1 when it is due at a beat. */
  due: number;
  st: "open" | "kept" | "broken";
  end?: number;
  /** A reminder was sent. */
  r?: 1;
}

/** A scrapbook write (ArcOutcome.book). */
export interface BookWrite {
  tag: string;
  /** 1 ≈ a season, 2 ≈ three seasons, 3 for good (default 3). */
  strength?: 1 | 2 | 3;
  /** A text from `who` (a cast slot), due `seasons` [from, to] seasons later; dropped if he is forgotten. */
  echo?: { seasons: [number, number]; who: string; line: string };
}

export interface ObjectiveRun { id: string; arc: string; text: string; left: number; met: string; onMet: string; onMiss: string; made: number }

export interface ArcNotice { kind: "kept" | "broken" | "remind" | "ignored" | "objective" | "echo"; arc: string; title: string; text: string; who?: string; w: number; changes?: { kind: "bar" | "money" | "energy" | "person" | "memory" | "item" | "team-rule" | "later"; label: string; delta?: number }[] }

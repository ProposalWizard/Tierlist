/**
 * THE TUNING REGISTRY.
 *
 * Requested directly: "an area where I can customize every single thing
 * that is done using numbers... without having to just keep asking you" —
 * prices, contract increments, sponsorship values, star/overall rating
 * increments, training gains, energy costs. This file is the list itself:
 * every number here has a real effect somewhere in the star career game,
 * named and described so the editor (components/star/TuningEditor.tsx, at
 * /star-tuning-dev) can show a real label instead of a bare key.
 *
 * Each entry's `default` is the exact value the game already shipped with
 * — nothing here changes any existing balance by itself. `lib/star/
 * tuningStore.ts` layers a localStorage override on top of a `default`;
 * `getTuning(key)` is override-or-default, and every file that used to
 * hardcode one of these numbers now reads it from there instead. Most
 * reads happen once, at module load, the same way the original hardcoded
 * `const` did — so an edit here takes effect the next time the app loads,
 * not instantly mid-session; the editor says as much.
 *
 * Deliberately NOT exhaustive. Left out: the per-drill timing/scoring
 * curves inside the training minigames themselves (components/star/
 * TrainingMinigame.tsx) and the deepest internal coefficients of the
 * transfer-matching algorithm (lib/star/leagueTransfers.ts's positionNeed/
 * squadSizeFactor/rivalrySellChance curves, and the small randomness
 * terms in its scoring formulas) — those are simulation feel-tuning, not
 * the kind of "price of an item" or "how much X costs" lever this was
 * actually asked for, and exposing every last one would make the editor
 * itself unusable. Everything that IS a genuine price, fee, increment, or
 * gain is here. More can be added the same way if something specific is
 * still missing.
 */

export interface TunableDef {
  key: string;
  category: string;
  label: string;
  description: string;
  default: number;
  min: number;
  max: number;
  step: number;
}

export const TUNABLES: TunableDef[] = [
  // ── Keepers (Leo, 5 Oct 2026) ────────────────────────────────────────
  // lib/star/keeperBrain.ts KEEPER_HUMAN and lib/star/penaltyKeeper.ts. Only
  // used while Settings → Gameplay → Keepers is New.
  {
    key: "keepers.topCutWeak", category: "Keepers (new)", label: "Top-corner reach lost — weak keeper (40)",
    description: "Share of his reach a 40-rated keeper loses on a shot high and wide of him. 0 = none.",
    default: 0.32, min: 0, max: 0.7, step: 0.01,
  },
  {
    key: "keepers.topCutStrong", category: "Keepers (new)", label: "Top-corner reach lost — top keeper (95)",
    description: "Share of his reach a 95-rated keeper loses on a shot high and wide of him.",
    default: 0.22, min: 0, max: 0.7, step: 0.01,
  },
  {
    key: "keepers.visionLate", category: "Keepers (new)", label: "Vision — later reaction (s)",
    description: "Seconds added to his reaction when his view is fully blocked by bodies.",
    default: 0.10, min: 0, max: 0.4, step: 0.01,
  },
  {
    key: "keepers.visionDiveLate", category: "Keepers (new)", label: "Vision — later dive (s)",
    description: "Seconds later he leaves his feet when fully blocked.",
    default: 0.06, min: 0, max: 0.3, step: 0.01,
  },
  {
    key: "keepers.visionReadErr", category: "Keepers (new)", label: "Vision — worse first read (×)",
    description: "How much bigger his first reads' error is when fully blocked (0.8 = 80% bigger).",
    default: 0.8, min: 0, max: 3, step: 0.05,
  },
  {
    key: "keepers.visionWrongWay", category: "Keepers (new)", label: "Vision — wrong-way chance",
    description: "Chance his first read is the wrong way when fully blocked.",
    default: 0.2, min: 0, max: 0.8, step: 0.01,
  },
  {
    key: "keepers.trialPenReachLow", category: "Keepers (new)", label: "Trial penalty — reach, weak keeper",
    description: "Share of his reach a weak (45) trial keeper keeps when he dives the right way. 1 = the old keeper.",
    default: 0.9, min: 0.5, max: 1, step: 0.01,
  },
  {
    key: "keepers.trialPenReachHigh", category: "Keepers (new)", label: "Trial penalty — reach, strong keeper",
    description: "Share of his reach a strong (88) trial keeper keeps when he dives the right way.",
    default: 0.78, min: 0.5, max: 1, step: 0.01,
  },
  // ── Dribble passes (Leo, 5 Oct 2026) ─────────────────────────────────
  // lib/star/firstPersonDribble.ts. Only used while Settings → Gameplay →
  // Dribble runs is New.
  {
    key: "dribble.mates", category: "Dribble (new)", label: "Team-mates to pass to",
    description: "How many team-mates run ahead in a match dribble (0-3). 0 = no passing.",
    default: 3, min: 0, max: 3, step: 1,
  },
  {
    key: "dribble.passBest", category: "Dribble (new)", label: "Pass success — easiest ball",
    description: "Chance the easiest possible pass arrives. Harder passes fall from here.",
    default: 0.97, min: 0.5, max: 1, step: 0.01,
  },
  {
    key: "dribble.passVision", category: "Dribble (new)", label: "Pass success — vision effect",
    description: "How much your vision stat moves the odds (0.2 = ±10 points between 5 and 100 vision).",
    default: 0.2, min: 0, max: 0.6, step: 0.01,
  },
  // ── Starting skills ──────────────────────────────────────────────────
  // What a brand-new career's five attributes start at (makeInitialCareer,
  // careerFlow.ts) — every one 0-100, the same range training caps them at
  // and every skill-reading formula in canvasEngine.ts/liveAttack.ts
  // (strength, curve, pull distance, etc.) assumes.
  {
    key: "startingSkills.pace", category: "Starting Skills", label: "Starting Pace",
    description: "How fast a brand-new career starts, 0-100.",
    default: 40, min: 0, max: 100, step: 1,
  },
  {
    key: "startingSkills.power", category: "Starting Skills", label: "Starting Power",
    description: "Shot/tackle strength a brand-new career starts with, 0-100.",
    default: 40, min: 0, max: 100, step: 1,
  },
  {
    key: "startingSkills.technique", category: "Starting Skills", label: "Starting Technique",
    description: "Ball control/finishing a brand-new career starts with, 0-100.",
    default: 40, min: 0, max: 100, step: 1,
  },
  {
    key: "startingSkills.vision", category: "Starting Skills", label: "Starting Vision",
    description: "Passing/reading-the-game a brand-new career starts with, 0-100.",
    default: 40, min: 0, max: 100, step: 1,
  },
  {
    key: "startingSkills.freeKick", category: "Starting Skills", label: "Starting Free Kick",
    description: "Set-piece ability a brand-new career starts with, 0-100. 40 like the other four (Mikey, 25 Sep 2026): every skill climbs the same 30-level training ladder from 40.",
    default: 40, min: 0, max: 100, step: 1,
  },
  {
    key: "startingSkills.aerial", category: "Starting Skills", label: "Starting Aerial & Acrobatics",
    description: "Headers and volleys a brand-new career starts with, 0-100. 40 like the other five (Harry, Q7, 21 Oct 2026).",
    default: 40, min: 0, max: 100, step: 1,
  },

  // ── Attribute decay ──────────────────────────────────────────────────
  {
    key: "attributes.decayCheckWeeks", category: "Attribute Decay", label: "Weeks before a skill is overdue",
    description: "A skill that hasn't been trained (the minigame, not passing match performance) in this many weeks becomes eligible to decay — \"every few months\".",
    default: 18, min: 4, max: 52, step: 1,
  },
  {
    key: "attributes.decayChance", category: "Attribute Decay", label: "Chance to decay, once overdue",
    description: "Odds an overdue skill actually drops, checked once per match played while it stays overdue.",
    default: 0.12, min: 0, max: 1, step: 0.01,
  },
  {
    key: "attributes.decayMin", category: "Attribute Decay", label: "Points lost — minimum",
    description: "Smallest drop a successful decay roll costs a skill.",
    default: 1, min: 0, max: 10, step: 1,
  },
  {
    key: "attributes.decayMax", category: "Attribute Decay", label: "Points lost — maximum",
    description: "Largest drop a successful decay roll costs a skill.",
    default: 2, min: 0, max: 10, step: 1,
  },
  {
    key: "attributes.decayFloor", category: "Attribute Decay", label: "Never decays below this",
    description: "A skill stops decaying once it reaches this floor, however long it's neglected.",
    default: 20, min: 0, max: 99, step: 1,
  },

  // ── Energy ────────────────────────────────────────────────────────────
  {
    key: "energy.weekActions", category: "Energy", label: "Actions per week",
    description: "How many of train/relationship/rest you get between matches.",
    default: 3, min: 1, max: 7, step: 1,
  },
  {
    key: "energy.restHappiness", category: "Energy", label: "Rest — happiness gained",
    description: "NOT USED since 5 Oct 2026: happiness is now the average of boss, team and fans, and Rest no longer lifts it. Kept so old saved tunings still load.",
    default: 6, min: 0, max: 30, step: 1,
  },
  {
    key: "energy.restEnergy", category: "Energy", label: "Rest — energy gained",
    description: "Energy restored by choosing Rest. (Unused actions are no longer credited automatically — rest days replace that.)",
    default: 10, min: 0, max: 100, step: 1,
  },
  {
    key: "energy.matchCost", category: "Energy", label: "Energy cost of a full match",
    description: "Legacy fallback only — used for a match with no live energy reading (dev tools). Real matches drain per minute by mode; see the Full match rows below.",
    default: 60, min: 0, max: 100, step: 1,
  },
  {
    key: "energy.minToStart", category: "Energy", label: "Minimum energy to start",
    description: "Below this, a player who'd otherwise start is demoted to substitute.",
    default: 65, min: 0, max: 100, step: 1,
  },
  {
    key: "energy.minToSub", category: "Energy", label: "Minimum energy to be a substitute",
    description: "Below this, a substitute is left out of the squad entirely.",
    default: 40, min: 0, max: 100, step: 1,
  },
  {
    key: "energy.hookLegsFloor", category: "Energy", label: "Tired-legs risk threshold",
    description: "Live in-match energy below which a tired-legs substitution risk starts rolling.",
    default: 25, min: 0, max: 100, step: 1,
  },
  {
    key: "energy.missedWeekEnergy", category: "Energy", label: "Energy gained sitting a week out",
    description: "Legacy fallback only — missed weeks now recover by rest days like any other gap.",
    default: 15, min: 0, max: 100, step: 1,
  },
  {
    key: "energy.trainingCost", category: "Energy", label: "Training minigame — energy cost",
    description: "Energy spent per training session (also gates whether the Train button is enabled).",
    default: 30, min: 0, max: 100, step: 1,
  },
  {
    key: "energy.fullMatchMedium", category: "Energy", label: "Full match on Medium (Premier League)",
    description: "Energy a full 90 minutes costs on Medium in the Premier League. Other competitions scale from this (National League x0.78 ... Champions League x1.11).",
    default: 60, min: 0, max: 200, step: 1,
  },
  {
    key: "energy.fullMatchHigh", category: "Energy", label: "Full match on High (Premier League)",
    description: "Energy a full 90 minutes costs on High in the Premier League. Was 95; 120 from v0.26 (Harry: High should cost much more, in return for its extra chances).",
    default: 120, min: 0, max: 200, step: 1,
  },
  {
    key: "energy.fullMatchLow", category: "Energy", label: "Full match on Low (Premier League)",
    description: "Energy a full 90 minutes costs on Low in the Premier League. Was 30; 25 from v0.26.",
    default: 25, min: 0, max: 200, step: 1,
  },
  {
    key: "energy.highModeChances", category: "Energy", label: "High mode — chance multiplier",
    description: "On High, how much bigger a share of your side's chances comes to you. With 'extra chances made' below, High measures about 35% more chances than Medium (1,500+ simulated matches per position).",
    default: 1.45, min: 1, max: 3, step: 0.05,
  },
  {
    key: "energy.highModeExtraChances", category: "Energy", label: "High mode — extra chances made",
    description: "On High, while your side has the ball, extra chances are made that only come to you (1.35 = 35% more on top of your side's normal rate). Your team-mates get none of them.",
    default: 1.35, min: 1, max: 3, step: 0.05,
  },
  {
    key: "energy.lowModeChances", category: "Energy", label: "Low mode — chance multiplier",
    description: "On Low, how much of your side's chances still come to you. 0.25 measures about 35% fewer chances than Medium: you still go and find the ball after a long quiet spell, which is why it isn't lower.",
    default: 0.25, min: 0, max: 1, step: 0.05,
  },
  {
    key: "energy.restDayEnergy", category: "Energy", label: "Energy per rest day",
    description: "Energy back for every day between matches (Sat to Sat = 6 days, Sat to Wed = 3). The one way rest works: nothing to press, no bed to go to (Harry, 24 Dec 2026). Was 8 plus a once-a-gap 10 in bed.",
    default: 10, min: 0, max: 50, step: 0.5,
  },
  {
    key: "energy.propertyDayEnergy", category: "Energy", label: "Owning a property — per rest day",
    description: "Extra energy per rest day while you own a working property.",
    default: 0.5, min: 0, max: 10, step: 0.1,
  },
  {
    key: "energy.trainingGroundTier2Day", category: "Energy", label: "Training ground tier 2 — per rest day",
    description: "Extra energy per rest day at a club with a tier 2 training ground.",
    default: 0.3, min: 0, max: 10, step: 0.1,
  },
  {
    key: "energy.trainingGroundTier3Day", category: "Energy", label: "Training ground tier 3 — per rest day",
    description: "Extra energy per rest day at a club with a tier 3 training ground.",
    default: 0.6, min: 0, max: 10, step: 0.1,
  },
  {
    key: "energy.tiredSkillCut", category: "Energy", label: "Most power/curve lost when exhausted",
    description: "At 0 energy your power, technique and free-kick rating are this much weaker (0.40 = 40%). Nothing is lost above 'Full strength above'; below it the cut grows smoothly (v0.26: was a straight line from 100, max 0.30).",
    default: 0.4, min: 0, max: 1, step: 0.05,
  },
  {
    key: "energy.fatigueFreshAbove", category: "Energy", label: "Full strength above",
    description: "Live energy at or above this is full strength — no power or technique lost (v0.26: 80 energy is about full strength, 19 is clearly weaker).",
    default: 85, min: 1, max: 100, step: 1,
  },

  // ── Match context (v0.26) ───────────────────────────────────────────
  {
    key: "context.gapRegain", category: "Match Context", label: "Strength gap — winning the ball back",
    description: "How much harder the ball is to win back per unit of strength gap (a 40-point gap is 1 unit). Bigger = a much better opponent keeps it from you longer, so fewer chances.",
    default: 0.14, min: 0, max: 0.5, step: 0.01,
  },
  {
    key: "context.teamRelInvolve", category: "Match Context", label: "Team-mates — share of the ball per point",
    description: "How much more often team-mates find you per relationship point above 60 (and less below). 0.007 = +28% at 100, -28% at 20 (capped at x0.6 / x1.3).",
    default: 0.007, min: 0, max: 0.02, step: 0.001,
  },
  {
    key: "context.defensiveConcede", category: "Match Context", label: "Defensive — opponent chance rate",
    description: "On Defensive, the opponent's chances are multiplied by this (0.76 = 24% fewer).",
    default: 0.76, min: 0.5, max: 1, step: 0.01,
  },
  {
    key: "context.attackingConcede", category: "Match Context", label: "Attacking — opponent chance rate",
    description: "On Attacking, the opponent's chances are multiplied by this (1.35 = 35% more).",
    default: 1.35, min: 1, max: 1.5, step: 0.01,
  },
  {
    key: "context.defensiveForward", category: "Match Context", label: "Defensive — your side's own finishing",
    description: "On Defensive, the goals your team-mates score without you are multiplied by this (fewer men forward).",
    default: 0.65, min: 0.4, max: 1, step: 0.01,
  },
  {
    key: "context.attackingForward", category: "Match Context", label: "Attacking — your side's own finishing",
    description: "On Attacking, the goals your team-mates score without you are multiplied by this (more men forward).",
    default: 1.2, min: 1, max: 1.8, step: 0.01,
  },
  {
    key: "context.defensiveDropRate", category: "Match Context", label: "Defensive — dropping deep for the ball",
    description: "On Defensive, per minute your side has the ball in midfield or its own half, the chance you are the one on it (a build-up chance). Grows against a stronger side.",
    default: 0.04, min: 0, max: 0.2, step: 0.005,
  },
  {
    key: "energy.injuryFloor", category: "Energy", label: "Extra injury risk below",
    description: "End-of-match energy below which injury risk starts rising.",
    default: 30, min: 0, max: 100, step: 1,
  },

  // ── Wonderkids (High Potential) ──────────────────────────────────────
  {
    key: "wonderkids.ageCeiling", category: "Wonderkids", label: "Growth stops at this age",
    description: "A High Potential player younger than this can still grow each season rollover; at or past it, he's presumed to have peaked.",
    default: 24, min: 16, max: 40, step: 1,
  },
  {
    key: "wonderkids.growthChance", category: "Wonderkids", label: "Chance to grow, per season",
    description: "Odds a High Potential player under the age ceiling gains overall at any given season rollover.",
    default: 0.6, min: 0, max: 1, step: 0.05,
  },
  {
    key: "wonderkids.growthMin", category: "Wonderkids", label: "Overall gained — minimum",
    description: "Smallest overall bump a successful growth roll gives a High Potential player.",
    default: 1, min: 0, max: 10, step: 1,
  },
  {
    key: "wonderkids.growthMax", category: "Wonderkids", label: "Overall gained — maximum",
    description: "Largest overall bump a successful growth roll gives a High Potential player.",
    default: 3, min: 0, max: 15, step: 1,
  },
  {
    key: "wonderkids.growthCap", category: "Wonderkids", label: "High Potential ceiling",
    description: "The typical ceiling growth stops at for a High Potential player — but see Breakout chance below: a real minority of them are secretly capable of reaching the higher World Class ceiling instead.",
    default: 92, min: 1, max: 99, step: 1,
  },
  {
    key: "wonderkids.worldClassGrowthCap", category: "Wonderkids", label: "World Class ceiling",
    description: "The typical ceiling growth stops at for a World Class Potential player — genuinely higher than the ordinary High Potential ceiling. See Underachieve chance below: a real minority of them only ever reach the lower High Potential ceiling instead.",
    default: 97, min: 1, max: 99, step: 1,
  },
  {
    key: "wonderkids.breakoutChance", category: "Wonderkids", label: "Breakout chance (High Potential)",
    description: "Requested directly: a High Potential player can occasionally go above and beyond and reach the higher World Class ceiling instead of his own — a real, if uncommon, breakout. Fixed per player (his own hidden destiny), not re-rolled every season.",
    default: 0.12, min: 0, max: 1, step: 0.01,
  },
  {
    key: "wonderkids.underachieveChance", category: "Wonderkids", label: "Underachieve chance (World Class)",
    description: "Requested directly: a World Class player doesn't always hit the very highest tier — sometimes he only reaches the lower High Potential ceiling. Fixed per player (his own hidden destiny), not re-rolled every season.",
    default: 0.25, min: 0, max: 1, step: 0.01,
  },
  {
    key: "wonderkids.feeMultiplier", category: "Wonderkids", label: "Transfer fee premium",
    description: "A High Potential player's transfer fee is multiplied by this on top of the ordinary overall-based fee — clubs pay for the upside, not just the current rating.",
    default: 1.6, min: 1, max: 5, step: 0.1,
  },
  {
    key: "wonderkids.feeAgeCeiling", category: "Wonderkids", label: "Fee premium stops at this age",
    description: "The transfer-fee premium only applies below this age — an older High Potential player is judged on what he's already become, not what he might.",
    default: 26, min: 16, max: 40, step: 1,
  },
  {
    key: "wonderkids.bigClubReachBonus", category: "Wonderkids", label: "Big-club reach bonus",
    description: "Added to how far above its own strength a buying club can reach when the player being chased is High Potential — the upside is the whole reason a bigger side takes a punt on him.",
    default: 6, min: 0, max: 30, step: 1,
  },
  {
    key: "wonderkids.mediaChance", category: "Wonderkids", label: "Media hype chance, per week",
    description: "Odds the England tab features one High Potential player from the rest of the division in any given week — \"these players get talked about in the media quite a bit.\"",
    default: 0.22, min: 0, max: 1, step: 0.01,
  },
  {
    key: "wonderkids.worldClassMultiplier", category: "Wonderkids", label: "World Class multiplier",
    description: "World Class Potential is the stronger tier above High Potential — this multiplies growth chance, growth gain, the transfer-fee premium, and the big-club reach bonus for a World Class player on top of what High Potential alone already gives him.",
    default: 1.5, min: 1, max: 5, step: 0.1,
  },
  {
    key: "wonderkids.eliteDampingStart", category: "Wonderkids", label: "Overall past which growth slows down hard",
    description: "Reported directly: a whole batch of 94-97 rated players had turned up after only five seasons — going from an 82 to an 89-91 in that time is fine (\"a good player to a great and world-class one\"), but 91 up to 97 has to be dramatically harder than that, since each further point there is the gap between \"world-class\" and \"one of the best of all time.\" Below this overall, growth is completely unaffected by the damping below — only points EARNED past it are slowed.",
    default: 91, min: 70, max: 99, step: 1,
  },
  {
    key: "wonderkids.eliteDampingRate", category: "Wonderkids", label: "How much harder each point past the start gets",
    description: "The fraction of a normal season's growth that actually lands, for the Nth point earned past eliteDampingStart — compounding, so 91->92 is noticeably harder than 89->90, 92->93 harder again, and so on. A single big season's raw gain is walked up one point at a time against this rate (not just checked at the season's starting overall), so a large jump still has to pay the elite-tier cost for every point it crosses, not skip past the hard zone in one go.",
    default: 0.55, min: 0.1, max: 1, step: 0.05,
  },

  // ── Training gains ───────────────────────────────────────────────────
  {
    key: "training.matchPoolRating8", category: "Training", label: "Match skill pool — rating 8+",
    description: "Skill-gain pool for a man-of-the-match-calibre performance (rating 8 or above).",
    default: 3, min: 0, max: 20, step: 0.1,
  },
  {
    key: "training.matchPoolRating7", category: "Training", label: "Match skill pool — rating 7+",
    description: "Skill-gain pool for a good performance (rating 7 to 7.9).",
    default: 1.2, min: 0, max: 20, step: 0.1,
  },
  {
    key: "training.matchPoolRating6", category: "Training", label: "Match skill pool — rating 6+",
    description: "Skill-gain pool for an average performance (rating 6 to 6.9).",
    default: 0.4, min: 0, max: 20, step: 0.1,
  },
  {
    key: "training.matchGainDivisor", category: "Training", label: "Match skill pool ÷ this many skills",
    description: "The match-performance skill pool is spread evenly across this many attributes.",
    default: 5, min: 1, max: 10, step: 1,
  },
  {
    key: "training.minigameBaseXp", category: "Training", label: "Training minigame — base XP",
    description: "The minimum XP a training session always awards, however it goes.",
    default: 3, min: 0, max: 50, step: 1,
  },
  {
    key: "training.minigameMaxXp", category: "Training", label: "Training minigame — max XP (hard cap)",
    description: "XP can never exceed this, however well a session goes — the actual perfect-session score is base + scale, a point or two under this on purpose.",
    default: 40, min: 1, max: 200, step: 1,
  },
  {
    key: "training.minigameScale", category: "Training", label: "Training minigame — XP from quality",
    description: "How much XP a perfect average per-rep quality (1.0) adds on top of the base.",
    default: 36, min: 0, max: 200, step: 1,
  },
  {
    key: "training.minigameXpDivisor", category: "Training", label: "Training minigame — XP ÷ this = skill gain",
    description: "Earned XP is divided by this (then age-scaled) to get the actual skill-point gain.",
    default: 5, min: 1, max: 20, step: 1,
  },

  // ── Star rating / overall rating ─────────────────────────────────────
  {
    key: "rating.weightPace", category: "Rating", label: "Overall weight — Pace",
    description: "How much Pace counts toward your attribute overall (the five weights should add to 1).",
    default: 0.20, min: 0, max: 1, step: 0.01,
  },
  {
    key: "rating.weightPower", category: "Rating", label: "Overall weight — Power",
    description: "How much Power counts toward your attribute overall.",
    default: 0.20, min: 0, max: 1, step: 0.01,
  },
  {
    key: "rating.weightTechnique", category: "Rating", label: "Overall weight — Technique",
    description: "How much Technique counts toward your attribute overall.",
    default: 0.26, min: 0, max: 1, step: 0.01,
  },
  {
    key: "rating.weightVision", category: "Rating", label: "Overall weight — Vision",
    description: "How much Vision counts toward your attribute overall.",
    default: 0.22, min: 0, max: 1, step: 0.01,
  },
  {
    key: "rating.weightFreeKick", category: "Rating", label: "Overall weight — Free Kick",
    description: "How much Free Kick counts toward your attribute overall.",
    default: 0.12, min: 0, max: 1, step: 0.01,
  },
  {
    key: "rating.honourCap", category: "Rating", label: "Honours — max reputation points",
    description: "What trophies/achievements/records/career stats climb towards but never quite reach (out of the ÷20 total).",
    default: 14, min: 0, max: 100, step: 1,
  },
  {
    key: "rating.honourHalf", category: "Rating", label: "Honours — points that are worth half of that",
    description: "A career with this many honour points gets half the maximum above. Higher = honours lift you more slowly.",
    default: 28, min: 1, max: 200, step: 1,
  },
  {
    key: "rating.trophyFameScale", category: "Rating", label: "Honours — trophy fame scale",
    description: "Each trophy's fame value (Premier League, FA Cup, etc.) is multiplied by this before counting toward honours.",
    default: 0.1, min: 0, max: 2, step: 0.01,
  },
  {
    key: "rating.unlistedTrophyFame", category: "Rating", label: "Honours — unlisted trophy fame",
    description: "Fame value used for a trophy not in the named list.",
    default: 6, min: 0, max: 50, step: 1,
  },
  {
    key: "rating.ballonDorPoints", category: "Rating", label: "Honours — points per Golden Ball",
    description: "Reputation points added per Golden Ball win.",
    default: 3, min: 0, max: 20, step: 0.5,
  },
  {
    key: "rating.achievementPoints", category: "Rating", label: "Honours — points per achievement",
    description: "Reputation points added per unlocked achievement.",
    default: 0.15, min: 0, max: 5, step: 0.01,
  },
  {
    key: "rating.recordPoints", category: "Rating", label: "Honours — points per real record beaten",
    description: "Reputation points added per Premier League record you've beaten.",
    default: 3, min: 0, max: 20, step: 0.5,
  },
  {
    key: "rating.goalsWeight", category: "Rating", label: "Honours — career goals weight",
    description: "Weight on √(career goals) in the honours body-of-work term.",
    default: 0.3, min: 0, max: 2, step: 0.01,
  },
  {
    key: "rating.assistsWeight", category: "Rating", label: "Honours — career assists weight",
    description: "Weight on √(career assists) in the honours body-of-work term.",
    default: 0.2, min: 0, max: 2, step: 0.01,
  },
  {
    key: "rating.appearancesWeight", category: "Rating", label: "Honours — career appearances weight",
    description: "Weight on √(career appearances) in the honours body-of-work term.",
    default: 0.1, min: 0, max: 2, step: 0.01,
  },
  {
    key: "rating.offset", category: "Rating", label: "Star rating — taken off first",
    description: "Taken off (overall + honours) before dividing. 0 since 30 Sep 2026: this number is now ABILITY only (shown as Overall); the star rating players see starts at 1.0 on its own scale (starPoints.ts).",
    default: 0, min: 0, max: 60, step: 1,
  },
  {
    key: "rating.divisor", category: "Rating", label: "Star rating — total ÷ this",
    description: "(Attribute overall + honour points − the offset above), divided by this, gives your ability out of 5 (what selection, wages and set pieces read).",
    default: 20, min: 1, max: 100, step: 1,
  },
  {
    key: "rating.floor", category: "Rating", label: "Star rating — floor",
    description: "The lowest the ability rating can ever read.",
    default: 0.5, min: 0, max: 5, step: 0.1,
  },
  {
    key: "rating.displayBase", category: "Rating", label: "Display overall — base",
    description: "The overall (out of 100) shown for a 0-star rating.",
    default: 30, min: 0, max: 100, step: 1,
  },
  {
    key: "rating.displayScale", category: "Rating", label: "Display overall — per star",
    description: "How many overall points each star of rating is worth on screen.",
    default: 14, min: 0, max: 30, step: 0.5,
  },
  {
    key: "rating.growthUnder20", category: "Rating", label: "Growth multiplier — age 19 and under",
    description: "Skill-gain multiplier for a teenage player.",
    default: 1.4, min: 0, max: 5, step: 0.05,
  },
  {
    key: "rating.growthUnder24", category: "Rating", label: "Growth multiplier — age 20 to 23",
    description: "Skill-gain multiplier for a young player.",
    default: 1.15, min: 0, max: 5, step: 0.05,
  },
  {
    key: "rating.growthUnder29", category: "Rating", label: "Growth multiplier — age 24 to 28",
    description: "Skill-gain multiplier for a player in their prime.",
    default: 1.0, min: 0, max: 5, step: 0.05,
  },
  {
    key: "rating.growthUnder32", category: "Rating", label: "Growth multiplier — age 29 to 31",
    description: "Skill-gain multiplier for a veteran player.",
    default: 0.7, min: 0, max: 5, step: 0.05,
  },
  {
    key: "rating.growthOver31", category: "Rating", label: "Growth multiplier — age 32+",
    description: "Skill-gain multiplier for a player in the twilight of their career.",
    default: 0.4, min: 0, max: 5, step: 0.05,
  },

  // ── Sponsorships ─────────────────────────────────────────────────────
  {
    key: "sponsors.feeWageWeeksPerUnit", category: "Sponsorships", label: "Fee & bonus — weeks of YOUR wage per point",
    description: "SPONSOR_REQUIREMENTS' baseFee (sponsors.ts) and every objective difficulty/bonus formula are deliberately still small numbers (6-34) — that's what objectiveDifficultyPerFee scales against, and inflating baseFee itself would blow up every objective's difficulty alongside its pay. This converts those points into real money once, at the very end, as weeks of the player's OWN weekly wage: at 0.05 a raw 10 pays half a week and a raw 60 pays three. Replaces the flat ×2000 of 14 Sep 2026, which paid 17-100 weeks of Premier League income PER DEAL PER SEASON and made sponsorship worth more than football. Renamed rather than re-defaulted so a stale ×2000 override saved in somebody's browser is ignored rather than applied to a wage.",
    default: 0.05, min: 0.001, max: 2, step: 0.005,
  },
  {
    key: "sponsors.fameDivisor", category: "Sponsorships", label: "Fee — fame ÷ this, added to base",
    description: "Your fame divided by this is added to a sponsor's base fee before the ambition multiplier.",
    default: 6, min: 1, max: 50, step: 1,
  },
  {
    key: "sponsors.ambitionTitle", category: "Sponsorships", label: "Ambition multiplier — Title push",
    description: "Fee multiplier when your club's ambition is a title challenge.",
    default: 1.4, min: 0, max: 3, step: 0.05,
  },
  {
    key: "sponsors.ambitionEurope", category: "Sponsorships", label: "Ambition multiplier — Europe push",
    description: "Fee multiplier when your club's ambition is a European push.",
    default: 1.2, min: 0, max: 3, step: 0.05,
  },
  {
    key: "sponsors.ambitionMidTable", category: "Sponsorships", label: "Ambition multiplier — Mid-table",
    description: "Fee multiplier for a mid-table club.",
    default: 1.0, min: 0, max: 3, step: 0.05,
  },
  {
    key: "sponsors.ambitionSurvival", category: "Sponsorships", label: "Ambition multiplier — Survival",
    description: "Fee multiplier for a relegation-threatened club.",
    default: 0.85, min: 0, max: 3, step: 0.05,
  },
  {
    key: "sponsors.lapsedStandingHit", category: "Sponsorships", label: "Standing lost per lapsed deal",
    description: "Sponsor standing penalty for each deal left unfulfilled at season end.",
    default: 6, min: 0, max: 50, step: 1,
  },

  // ── Sponsorship objectives ───────────────────────────────────────────
  {
    key: "sponsors.objectiveDifficultyPerFee", category: "Sponsorships", label: "Objective difficulty — × base fee",
    description: "How much harder an objective gets per £ of the category's own base fee — a cheap deal asks something easy, an expensive one asks something hard.",
    default: 0.06, min: 0, max: 1, step: 0.01,
  },
  {
    key: "sponsors.objectiveGoalsBase", category: "Sponsorships", label: "Objective — goals (base)",
    description: "Base target for a 'score N goals' objective, before star rating/seasons/difficulty scaling.",
    default: 8, min: 1, max: 100, step: 1,
  },
  {
    key: "sponsors.objectiveAssistsBase", category: "Sponsorships", label: "Objective — assists (base)",
    description: "Base target for a 'register N assists' objective.",
    default: 5, min: 1, max: 100, step: 1,
  },
  {
    key: "sponsors.objectiveAppearancesBase", category: "Sponsorships", label: "Objective — appearances (base)",
    description: "Base target for a 'play N matches' objective.",
    default: 14, min: 1, max: 100, step: 1,
  },
  {
    key: "sponsors.objectiveStarManBase", category: "Sponsorships", label: "Objective — Star Man awards (base)",
    description: "Base target for a 'win N Star Man awards' objective.",
    default: 3, min: 1, max: 50, step: 1,
  },
  {
    key: "sponsors.objectiveRatingBase", category: "Sponsorships", label: "Objective — average rating (base ×10)",
    description: "Base target for an 'average rating' objective, stored ×10 (70 = a 7.0 average).",
    default: 70, min: 40, max: 95, step: 1,
  },
  {
    key: "sponsors.objectiveRatingSpread", category: "Sponsorships", label: "Objective — average rating (random spread ×10)",
    description: "Random amount added on top of the base rating target, stored ×10.",
    default: 8, min: 0, max: 30, step: 1,
  },
  {
    key: "sponsors.objectiveGoalStreakBase", category: "Sponsorships", label: "Objective — goal streak (base games)",
    description: "Base target for a 'score in N consecutive appearances' objective.",
    default: 4, min: 2, max: 30, step: 1,
  },
  {
    key: "sponsors.objectiveStartStreakBase", category: "Sponsorships", label: "Objective — start streak (base games)",
    description: "Base target for a 'start N matches in a row' objective.",
    default: 10, min: 2, max: 40, step: 1,
  },
  {
    key: "sponsors.objectiveCleanSheetsBase", category: "Sponsorships", label: "Objective — clean sheets (base)",
    description: "Base target for a 'keep N clean sheets while you play' objective.",
    default: 6, min: 1, max: 40, step: 1,
  },
  {
    key: "sponsors.objectiveBonusBase", category: "Sponsorships", label: "Objective bonus — base",
    description: "Base £ bonus for completing an objective, before the per-deal index, star rating, seasons and difficulty scaling.",
    default: 6, min: 0, max: 100, step: 1,
  },
  {
    key: "sponsors.objectiveBonusPerIndex", category: "Sponsorships", label: "Objective bonus — × deal index",
    description: "Extra £ bonus added per position in your sponsor list — a later, bigger deal pays a bigger bonus for the same difficulty.",
    default: 2, min: 0, max: 20, step: 0.5,
  },
  {
    key: "sponsors.objectiveSeasonsMin", category: "Sponsorships", label: "Objective term — minimum seasons",
    description: "The shortest an objective's deadline can be.",
    default: 1, min: 1, max: 5, step: 1,
  },
  {
    key: "sponsors.objectiveSeasonsMax", category: "Sponsorships", label: "Objective term — maximum seasons",
    description: "The longest an objective's deadline can be.",
    default: 2, min: 1, max: 5, step: 1,
  },
  {
    key: "sponsors.upgradeFeeMultiplier", category: "Sponsorships", label: "Upgrade — fee gain per completed objective",
    description: "Completing an objective doesn't just pay its bonus — it permanently raises this deal's season fee by this fraction, compounding with every objective completed since (capped at Upgrade — max level).",
    default: 0.15, min: 0, max: 2, step: 0.01,
  },
  {
    key: "sponsors.upgradeMaxLevel", category: "Sponsorships", label: "Upgrade — max level",
    description: "The most times a single deal's fee can be upgraded by completing its objectives.",
    default: 5, min: 1, max: 20, step: 1,
  },
  {
    key: "sponsors.startThresholdMinutes", category: "Sponsorships", label: "Minutes counted as 'started'",
    description: "A start-streak or clean-sheet objective needs at least this many minutes played to count the match as a start, not a substitute cameo.",
    default: 60, min: 1, max: 90, step: 1,
  },

  // ── Contracts ────────────────────────────────────────────────────────
  {
    key: "contracts.appearanceFeePct", category: "Contracts", label: "Appearance fee — % of wage",
    description: "An offered appearance fee is roughly this fraction of your wage, per match played.",
    default: 0.18, min: 0, max: 2, step: 0.01,
  },
  {
    key: "contracts.appearanceFeeChance", category: "Contracts", label: "Appearance fee — offer chance",
    description: "Chance an appearance fee is offered at all, for a player not yet a big enough star to guarantee one.",
    default: 0.3, min: 0, max: 1, step: 0.01,
  },
  {
    key: "contracts.loyaltyBonusPct", category: "Contracts", label: "Loyalty bonus — × wage",
    description: "A loyalty bonus, if offered, is roughly your wage times this.",
    default: 2.2, min: 0, max: 10, step: 0.1,
  },
  {
    key: "contracts.loyaltyBonusChance", category: "Contracts", label: "Loyalty bonus — offer chance",
    description: "Chance a loyalty bonus is offered to a good enough player.",
    default: 0.7, min: 0, max: 1, step: 0.01,
  },
  {
    key: "contracts.releaseClauseChance", category: "Contracts", label: "Release clause — offer chance",
    description: "Chance a release clause is offered at all.",
    default: 0.65, min: 0, max: 1, step: 0.01,
  },
  {
    key: "contracts.releaseClauseBase", category: "Contracts", label: "Release clause — base multiple",
    description: "Base multiple of wage a release clause starts from, before star rating and randomness.",
    default: 14, min: 0, max: 100, step: 1,
  },
  {
    key: "contracts.releaseClauseStarMult", category: "Contracts", label: "Release clause — × star rating",
    description: "How much each star of rating adds to the release-clause multiple.",
    default: 6, min: 0, max: 30, step: 0.5,
  },
  {
    key: "contracts.buyerMeansBase", category: "Contracts", label: "Buyer's means — base multiple",
    description: "Base multiple of wage a buying club can raise to trigger a release clause.",
    default: 8, min: 0, max: 50, step: 1,
  },
  {
    key: "contracts.buyerMeansStrengthMult", category: "Contracts", label: "Buyer's means — strength scale",
    description: "How much a buying club's strength (out of 100) adds to their means to trigger a clause.",
    default: 55, min: 0, max: 200, step: 1,
  },

  // ── Transfers ────────────────────────────────────────────────────────
  {
    key: "transfers.squadTarget", category: "Transfers", label: "Full squad size",
    description: "The squad size (11 starters + 9 subs) every club's transfer activity targets.",
    default: 20, min: 11, max: 40, step: 1,
  },
  {
    key: "transfers.minSquadSize", category: "Transfers", label: "Minimum squad size",
    description: "Absolute floor — a club is never sellable from at or below this many players.",
    default: 15, min: 11, max: 30, step: 1,
  },
  {
    key: "transfers.feeBase", category: "Transfers", label: "Transfer fee — base (£)",
    description: "The transfer fee for a 60-overall player (the formula's floor) — rescaled 14 Sep 2026 to real money alongside marketValue.scale/investments.ts's own transferFee. The label used to read \"£m\" as pure flavour text (the number was never actually treated as millions anywhere) — it's a real amount now.",
    default: 300000, min: 0, max: 5000000, step: 5000,
  },
  {
    key: "transfers.feeQuadratic", category: "Transfers", label: "Transfer fee — quadratic scale",
    description: "How steeply the fee rises per overall point above 60 (squared, so this matters a lot). Fitted 14 Sep 2026 against the same real anchor points marketValue's own exponent was (a 70-rated around low millions, 85 around £55-65m) — a QUADRATIC shape genuinely cannot match the same points a steep exponential curve does at both ends at once (it undershoots the truly elite, ~£120m at 95-rated against a real ~£180m benchmark), so this is calibrated for accuracy in the ordinary-to-very-good range most of this game's simulated AI transfer business actually falls in, not the rare elite outlier — the same honestly-stated approximation this file already uses elsewhere (see investments.ts's own REAL_CLUB_PRESTIGE note on tiered confidence).",
    default: 100000, min: 0, max: 500000, step: 1000,
  },
  {
    key: "transfers.summerUnhappyOdds", category: "Transfers", label: "Summer — unhappy departure odds",
    description: "Chance, per eligible player per summer window, of an unhappy departure from an otherwise-settled squad.",
    default: 0.05, min: 0, max: 1, step: 0.01,
  },
  {
    key: "transfers.januaryUnhappyOdds", category: "Transfers", label: "January — unhappy departure odds",
    description: "Chance, per eligible player per January window, of an unhappy departure.",
    default: 0.015, min: 0, max: 1, step: 0.005,
  },
  {
    key: "transfers.starterListingOdds", category: "Transfers", label: "Summer — starter listing odds",
    description: "Base chance a first-team starter at a non-elite, overstocked club is listed, in summer.",
    default: 0.10, min: 0, max: 1, step: 0.01,
  },
  {
    key: "transfers.benchListingOdds", category: "Transfers", label: "Summer — squad player listing odds",
    description: "Base chance a squad/bench player is listed, in summer.",
    default: 0.16, min: 0, max: 1, step: 0.01,
  },

  // ── Betting ───────────────────────────────────────────────────────────
  {
    key: "betting.strengthExponent", category: "Betting", label: "League/Europe odds — strength exponent",
    description: "Reported directly a second time: even after the first steepening, the weakest team in the division still only priced around 137/1 — nowhere near a real Leicester-City-style 4000-5000/1 rank outsider. Raised again, and paired this time with a much higher betting.maxOdds so the formula's own output can actually reach that range instead of being clipped short of it.",
    default: 4.5, min: 1, max: 8, step: 0.1,
  },
  {
    key: "betting.topLeagueStrengthExponent", category: "Betting", label: "Premier League/Championship odds — strength exponent",
    description: "How much shorter the best sides' price is than the rest in the top two divisions. Set from 178 played-out seasons (25 Dec 2026): at 4.5 the favourite paid back about £2.80 for every £1 staked.",
    default: 12, min: 1, max: 20, step: 0.5,
  },
  {
    key: "betting.strengthBaseline", category: "Betting", label: "Competition odds — strength baseline",
    description: "Strength at or below this is treated as having no real chance of winning at all — the zero point the exponent above measures every club's real gap from.",
    default: 50, min: 0, max: 70, step: 1,
  },
  {
    key: "betting.overround", category: "Betting", label: "Competition odds — bookmaker's overround",
    description: "The house edge folded into every competition-betting price — a real book never sums to even money.",
    default: 1.25, min: 1, max: 2, step: 0.01,
  },
  {
    key: "betting.maxOdds", category: "Betting", label: "League/Europe odds — longest price offered",
    description: "Reported directly, twice now: real long-shot title odds go into the thousands (Leicester City's real 5000/1) and the weakest team in the division — a fluke-promoted side with a genuinely low-rated, barely-strengthened squad — should be able to reach that. Raised well past the first pass's 1000 cap so the steepened exponent above isn't clipped short of where it would otherwise land.",
    default: 4000, min: 100, max: 10000, step: 50,
  },
  {
    key: "betting.cupStrengthExponent", category: "Betting", label: "FA Cup/League Cup odds — strength exponent",
    description: "Reported directly: winning the FA Cup or League Cup only takes 6-7 straight knockout wins, a real, much shorter and more upset-prone ask than winning a 38-game league season needing ~28+ wins — so a weaker side's real chance of lifting a domestic cup is genuinely much better than its chance of winning the league, and the odds should say so. A flatter exponent than the league's keeps the same favourite on top while giving every underdog a noticeably shorter, more realistic price.",
    default: 7, min: 1, max: 12, step: 0.1,
  },
  {
    key: "betting.cupMaxOdds", category: "Betting", label: "FA Cup/League Cup odds — longest price offered",
    description: "The domestic cups' own, much lower ceiling — a real cup upset (a lower-league or bottom-of-the-table side going all the way) realistically prices in the hundreds, not the thousands the league title's rank outsider commands.",
    default: 400, min: 50, max: 2000, step: 25,
  },
  {
    key: "horseRacing.raceNoise", category: "Betting", label: "Horse race — random variance",
    description: "Reported directly: the best horse/rating was winning far too often, with barely any risk. This is how much real randomness gets added on top of a horse's own rating for one race — raising it makes the field far less predictable without erasing the favourite's real edge.",
    default: 50, min: 10, max: 100, step: 1,
  },

  // ── Horse Racing — owning one, not betting on it ─────────────────────
  //
  // Requested directly: racing your OWN horse should never be a bet — no
  // stake, no odds — it should pay a real fixed purse for finishing 1st,
  // 2nd or 3rd, and owning the horse at all should cost real recurring
  // upkeep whether it races that week or not. See lib/star/horse.ts.
  {
    key: "horseRacing.winPrizeBase", category: "Horse Racing", label: "Win purse — base",
    description: "The flat part of what 1st place pays, before the horse's own rating adds anything on top.",
    default: 1500, min: 0, max: 5000, step: 50,
  },
  {
    key: "horseRacing.winPrizePerRating", category: "Horse Racing", label: "Win purse — per rating point",
    description: "How much extra the win purse is worth per point of the horse's own rating above 50 (average of speed/stamina) — a better horse races for a bigger purse.",
    default: 150, min: 0, max: 500, step: 5,
  },
  {
    key: "horseRacing.placeShare", category: "Horse Racing", label: "2nd place — share of the win purse",
    description: "What finishing 2nd pays, as a fraction of the win purse.",
    default: 0.4, min: 0, max: 1, step: 0.01,
  },
  {
    key: "horseRacing.showShare", category: "Horse Racing", label: "3rd place — share of the win purse",
    description: "What finishing 3rd pays, as a fraction of the win purse.",
    default: 0.15, min: 0, max: 1, step: 0.01,
  },
  {
    key: "horseRacing.upkeepBase", category: "Horse Racing", label: "Weekly upkeep — base",
    description: "Feed, stabling and routine vet costs, charged every week the horse is owned whether it races or not — the flat part, before rating adds anything on top.",
    default: 150, min: 0, max: 2000, step: 10,
  },
  {
    key: "horseRacing.upkeepPerRating", category: "Horse Racing", label: "Weekly upkeep — per rating point",
    description: "A better horse costs more to keep, same idea as the win purse scaling with rating.",
    default: 5, min: 0, max: 50, step: 1,
  },

  // ── Market Value ─────────────────────────────────────────────────────
  {
    key: "marketValue.ratingFloor", category: "Market Value", label: "Rating — floor before value climbs",
    description: "Overall at or below this is worth almost nothing on the open market — the zero point the rating curve below measures every player's value from.",
    default: 55, min: 30, max: 70, step: 1,
  },
  {
    key: "marketValue.ratingExponent", category: "Market Value", label: "Rating — value curve steepness",
    description: "How much faster value climbs near the very top of the rating scale than in the middle. History: 4.0 (14 Sep, real-money rescale) -> 3.8 (eased, a batch of 96-97s had come out £478-631m) -> 3.95 (this pass). Reported directly, with real named examples, that the 3.8 pass had overcorrected the OTHER way: a 91-rated Kylian Mbappe (prime age, proven best player in the world) was worth LESS (£74m) than an 88-rated João Neves (£92m) purely because Neves carried the stronger potential tag — \"he is not the best player in the world yet,\" so a proven three-point rating edge should outweigh unrealized potential. Re-fit by grid search against four real named anchors at once (Mbappe ~£177m, Neves ~£150m and genuinely below Mbappe, Haaland ~£100m, a 32-year-old Bruno Fernandes ~£72m) while keeping an ordinary 85-rated player under £100m and a 95-97 rated one under roughly £260-320m — the exact target figures aren't all jointly reachable without inflating ordinary players too, so this is the closest fit that keeps every one of those the right side of its bound, not a perfect hit on each number.",
    default: 3.95, min: 1, max: 6, step: 0.05,
  },
  {
    key: "marketValue.scale", category: "Market Value", label: "Overall value scale",
    description: "The single dial that sets how much money a market value actually comes out to. History: 70 -> 74 -> 90 (this pass, grid-searched alongside ratingExponent/highPotentialPeak/worldClassPeak against the same four real named anchors — see ratingExponent's own note).",
    default: 90, min: 0.5, max: 60000, step: 5,
  },
  {
    key: "marketValue.floor", category: "Market Value", label: "Minimum market value",
    description: "No player, however poor, is worth less than this — a real floor for a squad-filler transfer, rescaled to a real nominal compensation figure for the lowest-rated professional (14 Sep 2026 economy rescale).",
    default: 50000, min: 0, max: 5000000, step: 5000,
  },
  {
    key: "marketValue.youthPremiumPerYear", category: "Market Value", label: "Youth premium per year under 22",
    description: "A real footballer's resale value rises the younger he already is at a given rating — this much extra value per year under 22.",
    default: 0.08, min: 0, max: 0.3, step: 0.01,
  },
  {
    key: "marketValue.declinePerYear", category: "Market Value", label: "Value decline per year past 28",
    description: "How much value falls away per year once a player is past his prime (28) — real transfer value falls off a cliff past 30-32.",
    default: 0.09, min: 0, max: 0.3, step: 0.01,
  },
  {
    key: "marketValue.ageFloor", category: "Market Value", label: "Minimum age-decline multiplier",
    description: "Even a genuine veteran keeps some real value — this is the floor the age decline above never falls past.",
    default: 0.15, min: 0.05, max: 0.6, step: 0.05,
  },
  {
    key: "marketValue.highPotentialPeak", category: "Market Value", label: "High Potential — peak value multiplier",
    description: "How much more a High Potential player is worth than an identical player with no tag, at its strongest (the youngest a potential tag can matter). History: 1.5 -> 1.4 -> 1.2 (this pass). Eased further so a proven, higher-rated CURRENT star (Mbappe) reliably outvalues a lower-rated but potential-tagged prospect (Neves) — see ratingExponent's own note for the full worked example this was grid-searched against.",
    default: 1.2, min: 1, max: 3, step: 0.05,
  },
  {
    key: "marketValue.worldClassPeak", category: "Market Value", label: "World Class Potential — peak value multiplier",
    description: "The same premium as High Potential, but stronger — World Class Potential is meant to be the stronger tier directly above it. History: 2.2 -> 1.85 -> 1.35 (this pass). Eased further for the same real reason as highPotentialPeak — reported directly that an 88-rated World Class prospect (João Neves) still outvalued a 91-rated proven best-in-world player (Mbappe) even after the previous round's cut, which is backwards: \"he is not the best player in the world yet.\" See ratingExponent's own note for the full grid-search this and every other Market Value constant here were re-fit against together.",
    default: 1.35, min: 1, max: 4, step: 0.05,
  },
  {
    key: "marketValue.potentialYouthWindow", category: "Market Value", label: "Potential tag — years before it stops mattering",
    description: "\"The potential is closer to already realized or not\" the older a tagged player gets — this many years past 23, the tag's premium has almost entirely tapered away.",
    default: 6, min: 2, max: 12, step: 1,
  },

  // ── Clearances (Mikey, 7 Oct 2026) ───────────────────────────────────
  {
    key: "clearance.speedMin", category: "Clearances", label: "Clean boot — slowest (m/s)",
    description: "How hard a defender boots a clean clearance, slowest. Was 18 before 7 Oct 2026.",
    default: 24, min: 10, max: 40, step: 1,
  },
  {
    key: "clearance.speedMax", category: "Clearances", label: "Clean boot — fastest (m/s)",
    description: "How hard a defender boots a clean clearance, fastest. Was 26.",
    default: 34, min: 10, max: 45, step: 1,
  },
  {
    key: "clearance.maxAngle", category: "Clearances", label: "Widest clearance angle (degrees)",
    description: "How far either side of straight away from his goal a clearance can go. Was about 22. Wider sends some off the sides of the screen.",
    default: 60, min: 10, max: 85, step: 5,
  },
  {
    key: "clearance.miscueWeak", category: "Clearances", label: "Miscue chance — weak defender (50 or below)",
    description: "New clearances only. Out of 1: how often a defender rated 50 or below gets his clearance wrong (short, skied or sliced).",
    default: 0.30, min: 0, max: 0.8, step: 0.01,
  },
  {
    key: "clearance.miscueStrong", category: "Clearances", label: "Miscue chance — strong defender (90 or above)",
    description: "New clearances only. Out of 1: the same for a defender rated 90 or above. In between is a straight line.",
    default: 0.10, min: 0, max: 0.8, step: 0.01,
  },
  {
    key: "clearance.bodyLen", category: "Clearances", label: "Body-hit check length (m)",
    description: "New clearances only. A clean boot hits any player standing in its first this-many metres.",
    default: 6, min: 0, max: 15, step: 0.5,
  },
  {
    key: "clearance.bodyWidth", category: "Clearances", label: "Body-hit check width (m)",
    description: "New clearances only. How close to the boot's path a player has to be to get hit.",
    default: 0.5, min: 0, max: 2, step: 0.1,
  },
  {
    key: "clearance.secondBalls", category: "Clearances", label: "Live second balls per chance",
    description: "New clearances only. How many miscues or body hits one chance can have. After that every clearance is clean.",
    default: 1, min: 0, max: 3, step: 1,
  },
  {
    key: "clearance.handOverAfterStop", category: "Clearances", label: "Hand over after the ball stops (s)",
    description: "A cleared ball that stops on the screen instead of leaving it: go back to the commentary this long after it stops.",
    default: 1.5, min: 0.3, max: 4, step: 0.1,
  },
  {
    key: "clearance.handOverMax", category: "Clearances", label: "Longest wait for the boot (s)",
    description: "Never watch a cleared ball for longer than this before going back to the commentary.",
    default: 4, min: 1, max: 8, step: 0.5,
  },

  // ── Match Rating ─────────────────────────────────────────────────────
  {
    key: "rating.wastePenaltyPerChance", category: "Match Rating", label: "Rating penalty per wasted chance",
    description: "Reported directly, from a real deliberate test: kicking the ball out on purpose at every single chance still rated around a 6.4, because nothing measured waste at all. This is how much rating is lost per chance that produced neither a goal nor an assist.",
    default: 0.35, min: 0, max: 1, step: 0.05,
  },
  {
    key: "rating.maxWastePenalty", category: "Match Rating", label: "Maximum rating penalty from wasted chances",
    description: "A cap on how far wasted chances alone can drag a rating down — genuinely terrible finishing should read as a genuinely bad mark, not an impossible one.",
    default: 4, min: 1, max: 8, step: 0.5,
  },
  {
    key: "rating.goalPenalty", category: "Match Rating", label: "Goal from a penalty",
    description: "Ratings revamp (Mikey, 6 Oct 2026). Rating for scoring a penalty.",
    default: 0.72, min: 0, max: 2, step: 0.01,
  },
  {
    key: "rating.goalTapIn", category: "Match Rating", label: "Goal from inside the six-yard box",
    description: "Ratings revamp (Mikey, 6 Oct 2026). A tap-in: struck from inside the six-yard box. Easier than a goal elsewhere in the box.",
    default: 0.85, min: 0, max: 2, step: 0.01,
  },
  {
    key: "rating.goalBox", category: "Match Rating", label: "Goal from the rest of the box",
    description: "Ratings revamp (Mikey, 6 Oct 2026). Struck from inside the penalty area but outside the six-yard box.",
    default: 1.0, min: 0, max: 2, step: 0.01,
  },
  {
    key: "rating.goalOutside", category: "Match Rating", label: "Goal from outside the box",
    description: "Ratings revamp (Mikey, 6 Oct 2026). Struck from outside the penalty area.",
    default: 1.25, min: 0, max: 2, step: 0.01,
  },
  {
    key: "rating.passSafe", category: "Match Rating", label: "Completed pass: safe",
    description: "Ratings revamp (Mikey, 6 Oct 2026). A pass that reached its man and was not forward or brave (how brave reads the match's own pass ambition, 0-1).",
    default: 0.1, min: 0, max: 1, step: 0.01,
  },
  {
    key: "rating.passMedium", category: "Match Rating", label: "Completed pass: medium",
    description: "Ratings revamp (Mikey, 6 Oct 2026). A completed pass between safe and ambitious. Also any pass the match can't grade.",
    default: 0.15, min: 0, max: 1, step: 0.01,
  },
  {
    key: "rating.passAmbitious", category: "Match Rating", label: "Completed pass: ambitious",
    description: "Ratings revamp (Mikey, 6 Oct 2026). A completed pass to the furthest-forward man on offer, or a long ball forward.",
    default: 0.25, min: 0, max: 1, step: 0.01,
  },
  {
    key: "rating.passSafeBelow", category: "Match Rating", label: "Pass counts as safe below this ambition",
    description: "Ratings revamp (Mikey, 6 Oct 2026). Pass ambition is 0-1. Below this the pass is safe.",
    default: 0.34, min: 0, max: 1, step: 0.01,
  },
  {
    key: "rating.passAmbitiousFrom", category: "Match Rating", label: "Pass counts as ambitious from this ambition",
    description: "Ratings revamp (Mikey, 6 Oct 2026). Pass ambition is 0-1. At or above this the pass is ambitious.",
    default: 0.67, min: 0, max: 1, step: 0.01,
  },
  {
    key: "rating.missOnTarget", category: "Match Rating", label: "Shot saved, blocked or off the frame",
    description: "Ratings revamp (Mikey, 6 Oct 2026). Rating lost when your shot is saved, caught, tipped over, blocked or hits the post or bar.",
    default: 0.2, min: 0, max: 2, step: 0.01,
  },
  {
    key: "rating.missOffTarget", category: "Match Rating", label: "Shot off target",
    description: "Ratings revamp (Mikey, 6 Oct 2026). Rating lost when your shot goes wide, over or out.",
    default: 0.35, min: 0, max: 2, step: 0.01,
  },
  {
    key: "rating.miss1v1", category: "Match Rating", label: "One-on-one not scored",
    description: "Ratings revamp (Mikey, 6 Oct 2026). Rating lost when you don't score a one-on-one, however it misses.",
    default: 0.75, min: 0, max: 2, step: 0.01,
  },
  {
    key: "rating.missPenalty", category: "Match Rating", label: "Penalty missed",
    description: "Ratings revamp (Mikey, 6 Oct 2026). Rating lost when you miss or have a penalty saved.",
    default: 0.72, min: 0, max: 2, step: 0.01,
  },
  {
    key: "rating.lostBall", category: "Match Rating", label: "Ball lost",
    description: "Ratings revamp (Mikey, 6 Oct 2026). Rating lost when you are tackled, a pass is cut out, the ball goes out or you are offside.",
    default: 0.3, min: 0, max: 2, step: 0.01,
  },

  {
    key: "transfers.reachUp", category: "Transfers", label: "How far above a signing's own level a buyer can reach",
    description: "Reported directly: the league's single strongest club, once one of its own starters left unhappy, had no way to replace him at anything like his own level — this cap (a flat 5 originally) blocked buying anyone rated more than 5 points below the buyer's own strength unless the signing was a wonderkid, and by definition nobody else in the division is within 5 of the outright best club. Raised again on a second pass, past this file's own old max of 25 — a real gap between an established Premier League side and a Championship one, especially a few seasons into a save where the top club has kept developing, is genuinely bigger than 20-25 points, and the whole point of this being a real tunable now is that it can be pushed further here without another code change if a save still shows the strongest club unable to replace what it loses.",
    default: 20, min: 5, max: 40, step: 1,
  },

  // ── League Simulation ────────────────────────────────────────────────
  {
    key: "leagueSim.baseXg", category: "League Simulation", label: "Base expected goals",
    description: "Expected goals for two perfectly even sides, before the rating gap or home advantage are applied — the same base Draft mode's own (praised) simulation uses.",
    default: 1.5, min: 0.5, max: 3, step: 0.1,
  },
  {
    key: "leagueSim.strengthSlope", category: "League Simulation", label: "Strength gap — expected-goals slope",
    description: "Reported directly: the old ratio-based formula let team quality barely matter (a real 25-point gap only swung expected goals ~1.4x, so big teams could plausibly get relegated). This is how much expected goals move per point of rating gap — matches Draft mode's own value, which was praised for feeling like a real season.",
    default: 0.065, min: 0.01, max: 0.2, step: 0.005,
  },
  {
    key: "leagueSim.homeAdvantage", category: "League Simulation", label: "Home advantage (rating points)",
    description: "A flat rating bonus for playing at home, folded into the strength gap above — kept small on purpose so it nudges a result rather than competing with a real quality gap.",
    default: 3, min: 0, max: 10, step: 1,
  },
  {
    key: "leagueSim.minXg", category: "League Simulation", label: "Minimum expected goals",
    description: "Even the most outclassed side isn't expected to score literally zero — a real floor on expected goals.",
    default: 0.4, min: 0.1, max: 1, step: 0.05,
  },
  {
    key: "leagueSim.maxXg", category: "League Simulation", label: "Maximum expected goals",
    description: "Even the most dominant side has a ceiling on expected goals for one match — keeps blowouts realistic rather than absurd.",
    default: 3.5, min: 2, max: 6, step: 0.5,
  },

  // ── Negotiation ──────────────────────────────────────────────────────
  {
    key: "negotiation.sellerAnchorMin", category: "Negotiation", label: "Seller's opening ask — minimum over market value",
    description: "A seller never opens at exactly market value — this is the least they anchor above it (as a fraction, so 0.15 = 15% over).",
    default: 0.15, min: 0, max: 1, step: 0.05,
  },
  {
    key: "negotiation.sellerAnchorMax", category: "Negotiation", label: "Seller's opening ask — maximum over market value",
    description: "The most a seller anchors above market value on their opening ask.",
    default: 0.4, min: 0, max: 1.5, step: 0.05,
  },
  {
    key: "negotiation.buyerAnchorMin", category: "Negotiation", label: "Buyer's opening offer — minimum under market value",
    description: "A buyer never opens at exactly market value either — this is the least they lowball it by (as a fraction under).",
    default: 0.15, min: 0, max: 1, step: 0.05,
  },
  {
    key: "negotiation.buyerAnchorMax", category: "Negotiation", label: "Buyer's opening offer — maximum under market value",
    description: "The most a buyer lowballs their opening offer under market value.",
    default: 0.35, min: 0, max: 1, step: 0.05,
  },
  {
    key: "negotiation.maxRounds", category: "Negotiation", label: "Maximum negotiation rounds",
    description: "A negotiation can't drag on forever — after this many offers, it's forced to a final resolution one way or the other.",
    default: 5, min: 2, max: 10, step: 1,
  },
  {
    key: "negotiation.concessionRate", category: "Negotiation", label: "How much the counterpart concedes per round",
    description: "On average, how much of the gap they give up when they counter. Each counter is random around this (from under half to over double), scaled by mood, and never past their hidden limit.",
    default: 0.35, min: 0.05, max: 0.9, step: 0.05,
  },
  {
    key: "negotiation.acceptTolerance", category: "Negotiation", label: "How close counts as a deal",
    description: "Once your offer is within this fraction of their current position, they accept outright rather than countering again.",
    default: 0.04, min: 0, max: 0.2, step: 0.01,
  },
  {
    key: "negotiation.limitMargin", category: "Negotiation", label: "Their hidden limit — how far past value they'll go",
    description: "Every counterpart has a hidden limit they never cross: a buyer pays at most this much over value, a seller takes at least this much under it (0.1 = 10%). Asks past the limit get them standing firm, not meeting you halfway.",
    default: 0.1, min: 0, max: 0.5, step: 0.05,
  },
  {
    key: "negotiation.outrageousMultiple", category: "Negotiation", label: "How far past their limit counts as an insult",
    description: "Asking this many times their limit (or offering their limit divided by this when buying) insults them: they walk out, or give one final take-it-or-leave-it offer.",
    default: 2, min: 1.2, max: 5, step: 0.1,
  },
  {
    key: "negotiation.fairRisk", category: "Negotiation", label: "Chance a fair counter goes wrong",
    description: "Countering within their limit is never a sure thing: this is the chance they hold their price as a final offer, drop to their worst price, or leave (more often when they're annoyed).",
    default: 0.08, min: 0, max: 0.5, step: 0.01,
  },
  {
    key: "negotiation.cheekyRisk", category: "Negotiation", label: "Chance a cheeky counter goes wrong",
    description: "Asking past their hidden limit (but short of an insult): the chance they hold firm, drop to their worst price as a final offer, or walk. Otherwise they come up a random amount, never past the limit.",
    default: 0.4, min: 0, max: 0.9, step: 0.05,
  },
  {
    key: "negotiation.insultCounterChance", category: "Negotiation", label: "Chance an insult still gets a counter",
    description: "Even after an insulting demand they sometimes just counter as normal (up to their limit). The rest of the time it goes wrong.",
    default: 0.1, min: 0, max: 0.5, step: 0.05,
  },
  {
    key: "negotiation.insultWalkChance", category: "Negotiation", label: "When an insult goes wrong: chance they walk out",
    description: "Of the insults that go wrong, the share where they leave at once. Most of the rest drop to their worst price, take it or leave it.",
    default: 0.45, min: 0, max: 1, step: 0.05,
  },
  {
    key: "negotiation.finalOfferCut", category: "Negotiation", label: "How much worse their worst offer is",
    description: "When talks go wrong they can drop to their worst price as a final offer: this much worse for you than their opening offer (0.25 = a quarter worse).",
    default: 0.25, min: 0, max: 0.6, step: 0.05,
  },
];

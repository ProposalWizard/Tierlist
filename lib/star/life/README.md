# The living world (`lib/star/life/`)

Events (one-off moments), arcs (stories over weeks and seasons), the people in them, and the
games a story can open. Screens are in `components/star/life/`; the test page is `/star-life-dev`.

## How to add a story

A story is one JSON file in `book/arcs/`, listed in `book/arcs/index.ts`. Copy
`hundred-balls.json` (the kit man) for the shape: `cast`, `vars`, `clocks`, `promises`,
`beats` (each an event with a `talk` or `choices`), `ends`.

Then run, and keep green:

```bash
npx tsx tests/star/lifeArcs.mts     # the checker, every story played by the dice, the people pool
npx tsx tests/star/lifeEvents.mts
npx tsx scripts/soak/lifeSoak.mts   # every beat and ending reached across 200 careers
npx tsx tests/star/lifeSaveFixture.mts  # old saves still load and play the same
npx tsx scripts/life/ending-effects-check.mts  # every ending changes something (must print 0)
```

Every outcome that ends a story (`arc.end`) must change something in the game: a bar
(`effects`), a person (`npc`), a memory (`remember`), an item (`give` / `unlock`) or a flag.
The ending check fails otherwise (Harry, 28 Nov 2026: "endings need to have effects").

### 0. Who meets it: `start`

```json
"start": { "chance": 0.22, "careers": 0.18 }
```

- `chance` (above 0, at most 1): each time its first beat could play, the odds it begins then.
  A seeded roll, the career's own, so careers do not all meet it in the same week.
- `careers` (optional, above 0, at most 1): the share of careers that ever meet it, rolled once
  per career from the player's name. 0.18 = about 1 career in 5. Leave it out and every career
  can meet it (batch 1's 60 stories). Use it for stories that should feel rare, and to spread a
  big book across careers: no single career should meet all of them.
- No `start` at all = the story always starts when its first beat can. No story in the book does that
  now: the kit man has a start roll too (Harry, 28 Nov: "a chance up until 21 with a hard stop at
  21"): chance 0.05 at each bad game (rating under 6.6) at training while you are 20 or under, and
  never from 21. A career already in his story plays on unchanged.
- Pacing on top (`arcs.ts`): at most one new story per moment, three weeks apart
  (`START_GAP_WEEKS`), at most 12 open at once (`MAX_OPEN_ARCS`).

### 0a. Stage, rarity and chains (28 Nov 2026; the map: `docs/plans/STORY_BOOK_MAP.md`)

```json
"start": { "chance": 0.0076, "careers": 0.22, "tier": "rare", "stage": "veteran", "when": ["age>=29"] }
```

- `tier` (every story has one): `common` (every career can meet it), `uncommon` (0.45 of careers),
  `rare` (0.22), `very-rare` (0.08), `legendary` (0.025, about 1 career in 40). The checker holds
  `careers` inside the tier's band (`STORY_TIERS`, `validateArcs.ts`).
- `stage` (words for the map) and `when` (the window, checked only when the story would start):
  first seasons `age<=20, season<=3` · breaking through `age 19-23` · established `age 22-29` ·
  peak `age 24-31` at the top two levels or famous · veteran `age>=29` · last seasons `age>=32` ·
  any. Add a level (`divisionLevel>=3`), a situation (`injured`, `europe`, `caps>=1`, `captain`, a
  new club `clubApps<=10`) when the story needs it. Once started, a story plays on wherever the
  career goes.
- `chance` is set from the window: about 2.5 tries' worth over the window's weeks (1.5 for `any`),
  more when the first beat needs something that only holds some weeks (a defeat, a partner, an
  injury). The soak shows whether it worked.
- A tiered book starts its stories in a fair draw each moment (a seeded shuffle, not file order)
  and never opens a second big story while one is open. A book with no tiers (an old save's
  replay) plays exactly as before.
- **Chains.** A story that follows another waits on how it ended: `"when": ["ended(arc-the-van:his-name-on-the-van)"]`
  (any ending: `ended(arc-the-van)`; two stories colliding: two `ended(...)`). The ending is kept in
  the save for good (`life.fin`), unlike the story's own values, flags (only the last 12) or
  memories (6 a person). The same role is the same person, so the reporter in the sequel is the one
  from the first story. The checker fails if the parent is not in the book, has no such ending,
  never ends that way, waits for an unbuilt game, or waits on the child; and if a chain reads a
  flag nothing sets or a memory nothing writes.
- The soak's reach pass (`scripts/soak/lifeSoak.mts`) plays extra careers whose names put a rare
  story and its whole chain in, so every ending is still seen in real play.

### 0a2. Story shapes: how it opens, where its cut scenes fall, what unlocks its big moment (job L, 28 Nov 2026)

Harry, 28 Nov: *"Some stories might happen right after a game, some might start from accepting a text, some
might never have a cut scene until the ending, some may start mid cut scene, some might only prompt cut scenes
if you get to the right point in conversations with people over x amount of years. Differentiation, depth and
logic need to be at the forefront of this."*

Every story has a `shape` (next to `start`). The checker fails a story with no shape, a shape its story does
not fit, a gate that reads something nothing writes, and any shape on more than about a third of the book.
`npx tsx scripts/life/shape-report.mts` prints the counts; `scripts/life/story-shapes.py` is the record of
which story got which shape and applies them. Code: `lib/star/life/shapes.ts`.

| shape | what it means | the rule the checker holds | one example |
|---|---|---|---|
| `after-match` · Straight off the pitch | opens the moment the whistle goes, because of the game | first beat only at `after-match`, or reads the game (`lastLost`, `lastWon`, `lastGoals`, `lastRating`) | You lost four-nil and a man in a home shirt is waiting by your car (`the-car-park`). |
| `phone` · Pick up or it never happens | opens on a call or a text you can let ring | first beat a `phone-call` or `text-thread`, and `"ignored": "gone"` or `"back-worse"` | Your brother rings at ten at night, which he never does; let it ring and he rings back in a fortnight, colder (`brothers-trial`). |
| `mid-scene` · Dropped in the middle | opens part-way through a cut scene already playing; the talk picks up mid-moment | first beat has a `cutscene`, and `"from"` (0 to 0.8, how far in) | Three-nil down at half time: you walk in as the tea hits the wall (`the-hairdryer`). |
| `slow-burn` · Nothing big until the end | small talks over seasons, no cut scene at all until an ending | 3+ beats, one a season on; no cut scene on a beat, a reply or an outcome that does not end the story; at least one ending has one | A letter from your grandad's old team-mate, the funeral, then years on one scene at the end (`grandads-teammate`). |
| `earned` · Years in the making | the big beat and its cut scenes wait until you have known a person long enough and they rate you; if you never earn it, the story closes quietly | a `gate` on a beat (not the first): reads `<slot>.known>=2` or more and `<slot>.bond` or `.respect`; `waitSeasons` 1-6; an `else` that ends the story one of its own ways and changes something | Den only hands you the ball bag after three seasons and a real bond, or if you kept your Thursdays (`hundred-balls`). |
| `sequel` · Because of what you did | opens only because another story ended a certain way, or the world still remembers something | `start.when` reads `ended(...)`, `book(...)` or `since(...)` | The café and the van, because you put his name on the van (`the-cafe-and-the-van`). |
| `big-day` · On the day | opens on a football day: the walk-out, the season's end, derby week, a trophy, a call-up | first beat at `walkout` or `season-end`, or `start.when` reads `derby`, `opponent:<club>` (a European tie), `inTournament` or `just(...)` | Derby week, and your mural has been painted over in their colours (`derby-week`). |
| `walk-up` · Someone comes to find you | a person walks up at training, turns up at your door, or finds you on the kerb outside | first beat a talk scene at `arrive:training`, `home:evening` or `leave:casino` | The groundsman's old dog is lying in the centre circle with the match ball (`the-groundsmans-dog`). |

```json
"shape": { "kind": "phone", "ignored": "back-worse" }
"shape": { "kind": "mid-scene", "from": 0.5 }          (and "cutscene": "cs-dressing-room" on the first beat)
"shape": { "kind": "earned", "gate": {
  "beat": "b7-your-turn",
  "needs": ["kitman.known>=3", "kitman.bond>=60 || kept(p-thursday)"],
  "waitSeasons": 2,
  "else": { "text": "{kitman.short} gave the ball bag to the academy coach in the end. He says he meant to ask you.",
            "npc": [{ "slot": "kitman", "bond": -3 }], "remember": [{ "slot": "kitman", "tag": "never-got-close", "strength": 1 }],
            "arc": { "end": "the-bag-moves-on" } } } }
```

**The words a gate reads** (they work in every condition, not only gates):
- `<slot>.known>=3`: whole seasons since you first met that person (the people memory, `LifePerson.s`).
- `<slot>.memories>=2`: how many memory lines they keep about you.
- `<slot>.bond`, `<slot>.respect`, `<slot>.grudge`, `mem(<slot>,'tag')`: as before.
- `kept(<promise id>)` / `broke(<promise id>)`: a promise from any story, kept or broken (the last 20).

**What each shape does in play:**
- `phone`: the first beat rings (`RingScreen.tsx`): **Answer** opens the talk. **Let it ring**: `gone` ends the
  story the `let-it-ring` way at once (added to its endings; a turn-down, so a second one with the same person
  costs more, `snubs.ts`); `back-worse` rings again 2-4 weeks on with them colder (bond down, a `let-it-ring`
  memory, the talk starts on a low mood, "You let it ring last time"), and a second ignore is `gone`.
- `mid-scene`: the first beat's cut scene starts `from` of the way in (`StoryCutscene` `startAt`), then the talk.
- `earned`: the gated beat waits; its cut scenes wait with it. Once due, it waits `waitSeasons` more; still not
  earned, `else` plays (a notice: "It never got that far") and the story ends. A story that already has its
  ending just drops the unearned beat. Write the `else` ending as the one that means "you never got that close",
  never one that contradicts a choice the player made: the else is only reached when the bond is low.
- the other four are about when and why the story opens; the checker holds the trigger to it.

When you write a new story, pick its shape first; it decides the first beat. No shape may pass a third of the book.

### 0b. How a story is kept in the save (`arcPack.ts`)

- While it is open: a full record in `life.arcs[id]` (people, values, clocks, the weeks each
  beat played), about 0.3 to 0.5 KB. At most 12 are open.
- One moment after it ends it is shrunk (values, clocks, club wiped; only its owner kept), and
  at the next moment packed into ONE short word in `life.fin`, about 12 bytes:
  story code (4) + ending code (3) + start week + `.` + beats played on the main line
  (+ `.` + the owner's id, only for a team-mate). `arcsOf(c)` reads open and packed stories
  alike; a packed one reads exactly as its shrunk record did.
- So a finished story can only be read later for: its ending, its owner and which main-line
  beats you played. Anything another story or event must know later goes in a memory
  (`remember`), a squad memory, a flag, `give` / `unlock`, or a promise, never in `vars`.
- Never rename a story's `id` or an ending's `id`, and never renumber a beat's `n`, once the story
  is in the game: old saves name them. New endings and beats are fine anywhere.
- The checker fails if two stories' codes clash (set `"code": "ab12"`, 4 letters or digits, on the
  NEW story; never change a code later) or two endings of one story clash (rename the new one).
- Old saves load as they were (`migrate.ts` keeps every story) and are packed at their first
  story moment. `tests/star/lifeSaveFixture.mts` holds two real saves made before packing: it
  checks they load and play on exactly as they did. Never regenerate that fixture.
- That exact replay runs on the book as it was on 27 Nov 2026 (`fixtures/lifeBook-2026-11-27.json.gz`,
  swapped in by the test), so new stories and deeper old ones never break it. Today's book is checked
  there too: every story in the old saves keeps its ending, people and beats, and 30 weeks play on.
- To make an old story deeper: add beats with new ids (a side beat with no `n`, or the next `n`), keep
  every old ending reachable, and schedule a later beat from an old ending with `next` + `afterWeeks`
  (the story counts as over for pacing, and the later beat can still end it a new way).

### 0c. Tone words (28 Nov 2026)

A reply's or a card choice's `tone` must be one the screens can draw: `humble`, `calm`, `confident`,
`fiery`, `honest`, `lie`, `kind`, `cold`, `brave`, `reckless` (`decision.ts TONE_LOOK`). Any other
word ("curious", "warm", "funny") crashed the beat with "Something went wrong"; the checker
(`validateArcs.ts KNOWN_TONES`) fails it now. The story's `about.tone` is only words for the map and
can say anything.

### 1. People: name a ROLE, never a person

`cast: [{ "slot": "kitman", "pick": "kitman" }]`. The career picks one person for the role and
keeps them for good (`pool.ts`, `people.ts`). Never write a name ("Den") into a story: the test
fails if a pool name appears.

**Club people (28 Nov 2026).** The kit man, groundsman, physio, canteen, coach, chairman and legend
belong to a CLUB (`CLUB_ROLES`). Your first club keeps the plain ids; another club's person is
`staff:kitman@<club code>`, picked by the career and the club, pinned in `life.cpool` when a story
first meets him, never one the career has at another club while the pool allows. A story keeps the
person it cast, so after a move your old kit man still rings you (`fromOldClub`). Write a club
story so it reads at any club; a line for "you've moved" goes behind `sameClub`.

Roles (`pick`): `kitman`, `groundsman`, `physio`, `reporter`, `legend`, `manager`, `agent`,
`dad`, `mum`, `brother`, `sister`, `partner`, `pal`, `canteen`, `chairman`, `coach`, `fan`,
`kidfan`, `neighbour`, `rival`, `sponsor`, `referee`, `tabloid`, `broadsheet`, and `squad`
(a team-mate, with `where` and `order`).

**Roles with a pool** (several people, one per career; each has a name, age, where he is
from, manner, look preset and sign-off): `kitman` (Den, Ray, Sol, Mick), `groundsman`,
`physio`, `reporter`, `legend`. Add a person: one line in `POOL` (`pool.ts`). Add a pooled
role: a list in `POOL`, and the role in `people.ts`.

### 2. Slots in lines

`{slot.short}`, `{slot.name}`, `{slot.age}`, `{slot.from}` (where he is from),
`{slot.initial}` (the note's signature), `{slot.signoff}` (how he signs a text: Den "D",
Ray "Ray", Sol "God bless. S"), `{slot.outlet}` (a reporter's paper), `{slot.club}`.
You: `{you.short}`, `{you.name}`, `{you.club}`, `{you.number}`, `{you.age}`.
The story: `{arc.<var>}`; after a game `{activity.score}`, `{activity.tens}`.
`{if slot}…{/if}`, `{if !slot}…{/if}` and `{if <condition>}…{/if}`.

Titles, clock labels, bubbles, items and endings are filled too.

### 3. Games a story can open (`talk.nodes.<id>.activity`)

| mode | what it is |
|---|---|
| `challenge` | **Any rounds from the round library**, on the real match engine. Use this. |
| `strike-drill` | Den's hundred (the same screen with his six rounds). |
| `crossbar` | Five at the bar against someone's rolled five. |
| `feed-drill` | You pass through cones; a team-mate's shot is rolled. |
| `penalties` | Penalties on the real match engine, a keeper (`dials.shots`, default 1). Won = at least half in. `dials.missIf` (a condition) tells the dice he means to miss. |
| `gym` | The gym board: the plank (or the bench press after a reply with id `bench`) against a record (`gymBoard.ts`). Score 1 = beat it. |
| `two-touch` | Keep-ups in 3D (`play3d/keepUps.ts`), one go up to 100; `dials.opponent` is who goes after you (her count rolled, `oppScore`). Won = beat it. |
| `pace-sprint` | A sprint race on your legs (`sprint.ts`, `dials.metres`, `dials.opponent`). Won = first over the line. |
| `duel-1v1` | First to `dials.goals` (3) against `dials.opponent`: your goes are one-on-ones on the match engine with him as the one defender; his goes are rolled against your pace and power (`storyGames.ts`). Score = your goals, `oppScore` = his. |
| `head-tennis` | First to 11 over a physio bed (the match engine's header, no keeper or goal); he heads it back by his rating (`storyGames.ts`). Score = your points. |
| `testimonial-match` | Four of your chances on the match engine at the ground, the rest rolled; `dials.teams` "A v B" names the sides. Score = your side's goals. |
| `five-a-side` | The five-a-side profile (`storyGames.ts` FIVES): two halves of three chances on the match engine, each picture trimmed to five a side, no box. The goal is still full size (a smaller one needs a new engine dial). Score = your side's goals. |
| `drive` | About a minute's drive (`drive.ts`): hold to drive, stop for red, ◀ ▶ round the parked van; `dials.passenger` talks only when you are stopped or slow (`dials.talk` picks his topics). Won = on time, no red, no bump; score = his lines. |
| `karting` | Three laps against the squad (`lib/star/karting`, `components/star/life/KartRace.tsx`, full screen; `dials.laps`). The caller's slot is the squad's fastest. Won = first over the line; `activity.oppScore` = your place. |

Every game with a ball is the real match engine (`EngineFeature` → `CanvasMatch`; one-engine skill), except keep-ups on the 3D engine (the 3D exception, RUL-3D-001); the gym board, the sprint and the drive have no ball and are small one-thumb games (`components/star/life/StoryModes.tsx`, `StoryModes2.tsx`); karting is job N's 3D race. Every game fills the phone (`ModeFrame.tsx`: on the pitch, Stop and the story's line above the picture and the score below it, never on it; in the others, laid over the picture). A
result row reads `activity.score` (balls that counted), `activity.tens` (×10, the last ball
double), `activity.won`, `activity.abandoned`; the checker wants a stop row, a fallback row
and a doing-well row.

### 4. A challenge

```json
"activity": {
  "mode": "challenge", "name": "{groundsman.short}'s penalties",
  "dials": {
    "rounds": [
      { "kind": "corners", "balls": 2 },
      { "kind": "keeper", "balls": 3, "line": "I was a keeper once, son." },
      { "kind": "lights-out" },
      { "kind": "double" }
    ],
    "keeperSlot": "groundsman",
    "lines": { "keeper:saved": "\"Ha! Not past {name}.\"", "hit": "\"Good strike.\"" }
  },
  "caller": { "slot": "groundsman", "lines": ["\"Ten.\"", "\"Twenty.\"", "…"] },
  "score": "balls that count (0-10)", "canAbandon": true, "fallback": null
}
```

Rounds (`drill.ts` `ROUND_LIBRARY`); each round can set `balls`, `name`, `line`
(its card) and `calls` (his words before each ball):

| kind | balls | what you do |
|---|---|---|
| `call-it` | 2 | he shouts a corner; hit that one, low |
| `crossbar` | 1 | hit the bar |
| `props` | 2 | through the tyre hung from the bar, then knock the bucket over |
| `keeper` | 2 | beat the person in goal (`keeperSlot`, else the caller): the match's own keeper, slow and short |
| `lights-out` | 2 | the light goes; he shouts the corner in the dark |
| `double` | 1 | last round only: someone in goal; twenty, or ten off |
| `corners` | 2 | low in a corner |
| `far` | 1 | from twenty yards, low |

Rules the checker holds: ten balls at most (each counts ten), `double` only last, a
`caller`, `keeperSlot` a slot of the story. Not rounds yet: weak foot and first time (the
engine has no switch a feature can ask for).

**Reaction lines** (`dials.lines`), looked up before the defaults: `"<kind>:<end>"` then
`"<end>"`. Ends: `hit`, `post`, `wide`, `over`, `central`, `saved`, `high`, `wrong` (the
other corner), `under-bar`, `missed-it` (the tyre or bucket). Also `streak3`, `streak4`,
`broken` (a miss after three), `double:hit`, `double:miss`. `{name}` = who is in goal,
`{age}` = the caller's age, plus every slot above. His counts after a hit are the caller's
`lines` (ten of them: "Ten." … "And a hundred.").

### 4b. Who is remembered (the 60-person cap)

`people.ts` `tidy`, run once a week and whenever a story's ending pushes past `PEOPLE_CAP` (60):
a team-mate who has left is forgotten unless he is in a story that is still open, is owed an
open promise, or left a strong feeling (bond 50+ or grudge 40+) with a memory of strength 2+.
Over the cap the weakest go first, never someone in an open story or owed a promise. So a
minor person is forgotten once his story closes; write a strength-3 memory only for something
he should carry for good.

### 4b2. Follow-through: promises and turn-downs (Harry, 28 Nov 2026)

"'I'll see you Thursday' and then not coming and seeing him when offered should do something."

- **You say you will do something later** ("I'll be there", "See you Thursday", "Home by eleven"):
  make it a promise (`promises` + `"promise"` on the reply), with a way to keep it (a later beat,
  `keptBy`), a `kept` reward and a `broken` cost that is felt: a short line from that person, their
  numbers down, a memory of strength 2+. A later beat can read that memory (`{if mem(slot,'tag')}`).
- **You turn someone down** (an invite's `@send-apologies` / `@ignore`, an offer's `ifIgnored`, a
  "no" when they ask you round, a promise broken by not turning up): add `"snub": "<slot>"` to the
  outcome. `snubs.ts` gives them a `turned-me-down` memory the first time; the second time, with the
  same person in any story, bond and respect drop, a grudge, a `turned-me-down-twice` memory
  (strength 3) and their line (`"snubTwice"`, else a plain one). Stories can read both memories.
- `npx tsx scripts/life/follow-through-check.mts` lists every reply that commits to something with
  no follow-up, every turn-down with no `snub`, and every promise whose keeping gives nothing or
  whose breaking is not felt. Keep it at 0. A reply that needs nothing (done on the spot, a figure
  of speech) goes in `scripts/life/follow-through-left.json` with the reason.

### 4b3. "Den will remember that." and it comes back around (job V, 29 Nov 2026)

Harry: "a good feature, will love it if it can come back around." Code: `marks.ts`; words: `book/memoryWords.json`.

- **The mark.** A story answer that writes a memory shows a small line that fades in and out: "Den will
  remember that." Only when the tag has words in `memoryWords.json` and the strength is 2 or 3. Add
  `"mark": false` to a `remember` to hide it (a man who has died, a private regret); `"mark": true` shows it
  for a strength-1 memory. Small v1 events never show it (they have their own "↻ remembers" lines).
- **The payoff.** When a later beat reads that memory and something changes because of it (a
  `{if mem(...)}` line that shows, a reply only there because of it, an outcome picked by it, a beat that
  only opens because of it, a second turn-down), the line "Den remembered: your chair stayed empty at his
  night." fades in as it plays. The words after the colon are the tag's line in the table: lower case, no
  full stop, starts "you …" where it can.
- **Never an empty promise.** The checker fails a tag in the table that nothing reads, and a memory a
  story writes at strength 2+ and a story reads, with no words. So to give a memory a mark, write its
  payoff first (best: another story with the same person, seasons later), then its words.
- Report: `npx tsx scripts/life/memory-marks-report.mts` (marks a season, share paid off, seasons later,
  share in another story). Pictures: `scripts/life/memory-marks-shots.mjs` (test page `__shot.remember`).

### 4b4. A place on the driving map: `"map"` on a beat (3 Dec 2026; `mapMissions.ts`)

When a story tells you to GO somewhere ("Sunday, seven, at the studio"), the beat that happens there can
put that place on the driving map for a while. Worked example: `the-pundit-offer.json`, beat `po-2-studio`.

```json
"map": {
  "place": "tv-studio",
  "name": "Pike Lane Studios",
  "line": "The Saturday night programme's studio. The screen test is here.",
  "until": { "promise": "p-studio" }
}
```

- `place`: an id from the place list (`lib/star/drive3d/placeDefs.ts`: `tv-studio`, `office-block`,
  `restaurant`, `hospital`, `hotel`, `park` …), or the story's own `{ "id", "name", "icon", "site" }`.
- `name`: what this story calls it. Invented, 28 letters or fewer. No real people or brands.
- `until`, one of two:
  - `{ "promise": "<id>" }`: it stays while that promise is open. The promise must be KEPT by this beat,
    and its `broken` must cost something. Not turning up breaks it (`promiseClock`, as before).
  - `{ "weeks": n, "missed": "<an ending of this beat>" }`: it stays n weeks after the beat can first
    play; then `missed` plays (you never went).
- `town`: `"here"` (default: the town you live in now; a story never skips because this town has no
  such place, it adds one) or `"start"` (the town the story began in: a story about an old town).
- Only while free driving is on (`MomentOpts.mapOn`). Off (every real career today): the beat plays
  exactly where it always did. The first beat of a story can never have `map`.
- Checked by `validateArcBook` (`beatMapProblems`). Tests: `tests/star/mapMissions.mts`.
- Without a story: `dropMission(career, { place, weeks, name?, by?, opens? })` puts a temporary place on
  the map (for random street missions later); `endMission` takes it off.

### 4c. A game that does not exist yet

Mark the story `"needsActivity": "<mode>"` and write the talk with that mode. It is checked
(`validateArcBook`) but never plays (`WAITING_ARCS` in `arcBook.ts`) until the mode is built.

### 5. Voice and pictures

- Voice: `voice.ts` plays recorded clips whose words are on screen. A pool person's clips
  (manifest `speaker` = his pool id) play only when he is the one in the story; his folder is
  `public/star/life/voice/<folder>/manifest.json` (`POOL[...].voice`). No clips = silent text.
  Never regenerate Den's clips.
- Pictures: a pool person's drawn stills (`POOL[...].stills`) show only for him; anyone else
  gets the empty backdrop and the drawn head.

### 6. How and where a talk is shown (job H, 28 Nov 2026; plan: `docs/plans/TALK_3D_PLAN.md`)

- Every beat has `"stage"`: `3d` (face to face), `phone` (a call, a text, a post, a letter) or `screen` with
  `"gameScreen"`: `tactics`, `team-sheet`, `contract`, `game` (it opens an activity), `match` (mid-match).
  Made by `scripts/life/stage-tags.mjs`; the checker knows the words. Give a new beat one.
- An ending on a board, sheet or contract screen can carry a real effect: `playAs: { pos, matches }`
  (career.playAs, then back), `pick: { as: "start" | "bench", matches }` (selection.ts), `contract:
  { years, wagePct }` (career.contract). Screens: `components/star/life/GameScreens.tsx`.
- The place word picks the real 3D area (`places.ts`): a cut-scene set, Office3D, your house (Home3D),
  the compound's grounds / canteen / reception / gym, or your car (Drive3D). Never a flat drawn scene:
  `tests/star/lifePlaces.mts` fails on one, and on a place word with no row. A new place word needs a row.
- A cut scene can follow a 3D talk in the same scene: `talk3d.ts withCutScene` (job I writes the cut scenes).
- **Phone beats play on the 3D phone in your hand** (job P, Harry 28 Nov: "Why is the phone stuff a
  screen?"). `phoneScene.ts` reads each beat's template, stage and words: `text` (the messages app,
  bubbles one by one, reply bubbles, "Leave it on read" = say nothing), `call` (it rings, Answer, the
  phone goes to your ear, a transcript on screen; "Let it ring" = say nothing), `video` (FaceTime: his
  live 3D picture on the glass), `feed` (a post, then a message under it), `radio`, or none (a letter, a
  parcel, someone in the room: the 3D place shows it; the list is in `NOT_PHONE`). Drawn by
  `components/star/life/StoryPhone.tsx` over you alone in your 3D place (`whereYouAre`); the hand and
  glass are the house phone's (`phone3dGlass.ts`), pushed in so message text reads at 18-20px.
  The phone's name and face is whoever the words say rings or texts. Words are never changed:
  `tests/star/lifePhone.mts` fails if a phone beat could reach a flat card or a word is lost.
  Stills: `scripts/life/phone/phone-shots.mjs` → `docs/plans/story-world-shots/P-*.webp`.
### 6. The story world's words (job B, 28 Nov 2026; `docs/plans/STORY_WORLD_PLAN.md` parts 1-4)

Every word below works in `start.when`, a beat's `requires`, a reply's `requires`, an outcome's
`if`, a result row and `{if …}` inside a line. The checker fails an unknown club, unlock,
competition, milestone or scrapbook tag. Tests: `tests/star/lifeWorld.mts`.

**Club words.** A club is its slug: its name in `lib/star/clubs.ts`, lower case, accents and `&`
dropped, spaces as dashes (`Manchester United` → `manchester-united`, `Brighton & Hove Albion` →
`brighton-hove-albion`, `FC Bayern München` → `fc-bayern-munchen`; `unlocks.ts clubSlug`).

| word | example | true when |
|---|---|---|
| `club:<slug>` | `club:chelsea` | you play for them now |
| `everClub:<slug>` | `everClub:leeds-united` | you have played for them, any season (or now) |
| `opponent:<slug>` | `europe && opponent:real-madrid` | your last or next match is against them |
| `derby` | `derby && club:everton` | your last or next match is a derby |
| `lastDerby` | `lastDerby && lastWon` | the match you have just played was a derby ("you've just beaten them") |
| `nextDerby` | `nextDerby` | your next match is a derby (derby week, tickets, "Saturday") |
| `clubTop26` | `clubTop26 && clubApps<=10` | you are at one of the 26 hook clubs (`unlocks.ts TOP26`) |
| `seasonsAtClub` | `seasonsAtClub>=3` | this is your Nth season in a row at the club (1 = your first) |

**Caps, trophies, awards.**

| word | example | reads |
|---|---|---|
| `callUps` | `callUps>=1` | international call-ups |
| `intlGoals` | `intlGoals>=5` | international goals |
| `inTournament` | `inTournament` | in this summer's tournament squad |
| `won(<comp>)` | `won(champions-league)`, `won(fa-cup)>=2` | trophies won, counted |
| `wonAt(<comp>,<slug>)` | `wonAt(league,sunderland)` | a trophy won at that club |
| `ballonDor` | `ballonDor>=1` | Ballon d'Or wins |

Competitions: `league` (any division title), `premier-league`, `championship`, `league-one`,
`league-two`, `national-league(-north/-south)`, `fa-cup`, `league-cup`, `lower-league-trophy`,
`champions-league`, `europa-league`, `conference-league`, `community-shield`, `super-cup`,
`world-cup`, `european-championship`, `nations-league`.

**Milestones: `just(<milestone>)`**, true for 3 weeks after it happened (`milestones.ts`):
`birthday`, `star-level` (crossed 10, 25, 50, 75 or 100), `new-club`, `first-call-up`, `call-up`
(a later one), `trophy`, `trophy:<comp>`, `promoted`, `relegated`. Example:
`"when": ["just(birthday)", "age==30"]`, or `just(new-club) && club:manchester-united`.
`starLevel>=50` and `age==30` still work as before (true for a whole season).

**Unlocks: `"unlock": "<id>"` and `has(<id>)`.** Every id is in `lib/star/life/unlocks.ts` (43:
places, cut scenes, skills, items, game modes). An outcome:

```json
{ "text": "He walks you to the door.", "unlock": "legends-lounge" }
```

The ending card shows "Unlocked · The legends lounge" and its one line. Items are given with
`"give": "item-stopped-watch"` (only `kind: item` ids; card words in `ITEM_WORDS`, or the story's own
`giveWords`). Two at once: `"unlock": "hundred-balls-corner+den-visits"`. Read it back anywhere:
`has(heritage-room)`. Saved in `life.ul`, never trimmed. The old words (`item:dens-ball-bag`,
`garden:…`, `trophy:…`) fail the checker now; old saves that hold them still read as the new ids.

**The scrapbook: `"book"`, `book('tag')`, `since('tag')`.** What the whole world remembers about
you, for a story seasons later. Add the tag to `book/scrapbook.json` first (a 4-letter code and one
plain line), then write it from an outcome:

```json
{ "text": "The minute on the watch. He just nods.", "book": "watch-minute" }
{ "text": "…", "book": { "tag": "watch-minute", "strength": 3,
  "echo": { "seasons": [2, 4], "who": "legend", "line": "\"Still got the watch going, son? {legend.signoff}\"" } } }
```

- `book('watch-minute')` (or `book('a'|'b')`): it is in the scrapbook. `since('watch-minute')>=3`:
  three whole seasons or more since it was written. Example chain start:
  `"when": ["since('watch-minute')>=3", "club:manchester-united"]`.
- Strength 3 (the default) is kept for good, 2 fades after about three seasons, 1 after one; 48
  lines at most.
- An `echo` books one text from that person (`who` is a cast slot; the line may name only him and
  you), due `seasons` [from, to] later. If he has been forgotten by then (the 60-person cap), it is
  dropped. Six at most.
- The checker fails a tag not in `scrapbook.json`, and a tag a story reads that no story writes.
- A big moment should be both: a strength-3 memory on the person (`remember`) and a scrapbook line.

**The 26 legends** (`clubLegends.ts`): at a club you MOVE to among the 26, `{legend.…}` is that
club's fixed invented legend (the same man in every career). Your first club keeps its pool legend,
and a legend already met at a club stays. Never write their names into a story.

**Another club's person: `"club"` on a cast slot** (job C2, 28 Nov 2026). The six European legends
work at clubs you can never join, so a European-night story casts the other side's legend by naming
the club: `{ "slot": "host", "pick": "legend", "club": "real-madrid" }` (`people.ts clubRoleIdAt`).
`"club": "first"` is your first club's person wherever you are now (the kit man who started it all).
Only a club's people (legend, kit man, physio …) and a slug from `clubs.ts`; the checker fails
anything else. Pinned in `life.cpool` like any other club's person. A slot without `club` is cast
exactly as before.

**A late story in the soak.** The game's last season is played at 35 (`retirement.ts`, 20 seasons
from 16). The soak's careers start at 17 to 20 and play 15 seasons, so the reach pass gives a career
holding a `last-seasons` story one more season (to 35). A club in Europe in the soak meets two of the
six European clubs (weeks 8/26 and 14/32), so `europe && opponent:<club>` can start there too.

## The story player: `/star-stories-dev` (job Q, 28 Nov 2026)

Harry: "Make it SUPER EASY. We need to be able to play through every story and see every option."
A grid of every story; one tap plays it start to finish on the real story screens (`StoryScreen`),
with the story's map under it (`StoryTree`): every element a node, every answer a line, lit as you play.

- `storyPlay.ts`: the test career a story needs (`setupFor` reads its start window and first beat:
  age, league, club, season, Europe, captain, caps, partner, injury, a derby or an opponent; the story
  it follows is played first by the dice), what comes next (`nextSteps`: the world's conditions forced,
  the story's own kept: its values, promises, memories, the scrapbook), and time passing at once
  (`jumpTo`: season ends tick the clocks, promises come due, no other story starts).
- `storyMap.ts`: one story → nodes (beat, 3D talk, phone, game screen, mini-game, cut scene, card,
  invitation, offer, objective, result, ending with its effects as chips) and lines (answers, game
  results, time). A new kind of element needs a node kind here and a look in `StoryTree.tsx`.
- `tests/star/storyPlayer.mts`: every playable story reaches an ending by the dice (first and last
  answers) and its map has an ending. Keep it green when you add a story.
- `scripts/life/story-play-all.mjs`: the same in a headless browser, on the real screens, 3D on;
  `scripts/life/story-play-report.mjs` writes `docs/plans/story-play-report.md`.
- The page never imports the book (Harry, 28 Nov 2026: the Vercel build ran out of memory). The grid reads
  `public/star/stories/index.json` (`node scripts/life/story-index.mjs`, re-run after stories change; the
  test fails when it is stale); the player (`app/star-stories-dev/Player.tsx`: engine, book, 3D) loads only
  when a story is tapped (`next/dynamic`, client only). Keep it that way: never import `arcBook` (or anything
  that does: `arcs.ts`, `talk.ts`, `StoryPlayer.tsx`) into a page file directly.
- What the page saves: only on the device (endings and parts seen, stories that broke). Nothing in a career.
- Story shapes (job L) on the player: a phone story's first call rings first (map node "It rings": Pick up /
  Let it ring; "back-worse" rings again colder), and an earned beat sits behind a gate (map node "Earned
  it?": the player asks Earned it / Never earned it; never plays the gate's `else`, `storyPlay.ts unearned`).

### 6b. The season's shape: season-long stories (job J, 28 Nov 2026; `seasonShape.ts`)

Harry, 28 Nov: *"there could also be season long arcs."* A story can wait for a part of the season and read the
real table, so the same story plays differently top or bottom. Read only, from the real calendar
(`calendar.ts fixtureDate`) and the real table (`career.league`, sorted like the League screen). Nothing is saved.
Tests: `tests/star/lifeSeason.mts`. The 12 season stories are written in `scripts/life/season-stories.py`
(edit there, run it, it writes the JSON, the scrapbook tags and `index.ts`).

**Phases: `phase:<name>`** (a condition word: `start.when`, a beat's `requires`, an outcome's `if`, `{if …}`):

| word | true when | Premier League 2026/27 |
|---|---|---|
| `phase:pre-season` | week 1, before your first league game | round 1, before kick-off |
| `phase:opening-day` | the first league round | round 1 |
| `phase:autumn` | round 2 to the end of November | rounds 2-13 |
| `phase:christmas` | 13 December to 2 January (Boxing Day, New Year) | rounds 16-19 |
| `phase:january` | 3 to 31 January (the window) | rounds 20-25 |
| `phase:run-in` | the last 8 league rounds, the last day included | rounds 31-38 |
| `phase:last-day` | the last league round | round 38 |
| `phase:over` | the league is done (cup finals, play-offs, summer) | 39 on |

A career with no start year reads the season by fraction instead. More than one phase can hold (round 1 is
pre-season and opening day; the last day is in the run-in).

**The table and the run** (numbers and flags, like `age`):
`position` (1 = top; 0 = no table) · `teams` · `points` · `gamesLeft` · `gapTop` (points behind the leader, 0 when top) ·
`lead` (points clear when top) · `gapSafety` (points needed to get out of the drop, 0 when out of it) · `clearOfDrop`
(points clear of the drop, 0 when in it) · `gapPlayoffs` (points behind the last play-off place) · `form` (points from the
last 5 league games, 0-15) · `seasonGoals` (your goals this season) · flags `topOfLeague`, `inDropZone`, `inPlayOffs`,
`inPromotion` (the automatic places). Play-off places: none in the Premier League, 2nd-7th in North/South, else the 4
after the automatic ones (`playoffs.ts autoPromotionPlaces`).

**`thisSeason`**: the story started this season. Put it on every middle beat (`"requires": ["thisSeason", "phase:christmas"]`)
so a beat that missed its window never plays a year late.

**In a line: `{season.<key>}`**: `position` ("3rd"), `pos` ("3"), `points`, `gapTop`, `lead`, `gapSafety`, `clearOfDrop`,
`gapPlayoffs`, `gamesLeft`, `form`, `formLine` ("WWDLW"), `goals`, `teams`, `leader`, `played`. The checker fails any other key.

```json
{ "id": "kmj-3-tree", "after": { "beat": "kmj-1-pegs", "weeks": [3, 5] }, "requires": ["thisSeason", "phase:christmas"],
  "event": { "setup": ["Christmas week. {if inDropZone}There's a box under the tree. It's full of his mugs.{/if}{if !inDropZone}He's in a paper hat. \"{season.position}! I'll take it.\"{/if}"] } }
```

**How a season story is built** (the 12 in the book follow it):
- `start.when` holds `phase:pre-season || phase:opening-day || phase:autumn` (it must begin before Christmas).
- Middle beats: `after` the first beat, `requires` `thisSeason` + their phase. A missed one is skipped, never late.
- The ending beat fires at `season-end` (no `thisSeason`, so it always comes), and its outcomes read the final table
  (`inDropZone`, `topOfLeague`, `inPromotion` …). Every ending also schedules a short "a season on" beat (`next` +
  `afterWeeks` [5, 8]: the next pre-season) that reads how it ended with `ended(arc-…:…)`.
- The soak (`scripts/soak/lifeSoak.mts`) keeps a real table now: your result from its own dice, the others on their own
  seeds, fresh each season, so phases and positions read a real season.
- The `season-end` moment must fire before the career rolls on to the next season (the table is still the final one).

## Places and things a story builds (job N, 28 Nov 2026)

- **Story places.** A beat's `place` word picks a walk-around 3D place when this job built one
  (`lib/star/world3d/storyPlaces/plan.ts` `PLACE_WORDS`): the kit / boot room, the physio room, the café,
  the team hotel, the team coach, a park pitch (the rec), an away tunnel, and the built places below. The
  story's people stand at the place's spots (`ROLE_SPOT`); a talk is held there line by line, and a small
  cut scene (`lib/star/world3d/storyStage.ts` `MOMENTS`, one line at most) can play there.
- **Story-built things** (`builds.ts`): when a story leads somewhere the game does not have, it OFFERS it.
  You pay with `career.money`; it becomes an unlock (`unlocks.ts`, 4 bytes in `life.ul`) and exists for
  good. The offer is worked out from what the story already keeps (a beat played, an ending), so old saves
  need nothing new. First four: your kart track (£1,000,000, after the-karting's team day), the
  hundred-balls corner (given by its ending, free), the cage pitch (£250,000, legends-boots), your mural
  (£40,000, the-wall's mural ending). To add one: an unlock in `unlocks.ts`, a row in `BUILDS`, and a place.
- Test page: /star-life-dev, "Story places and builds".
- **On the driving map** (3 Dec 2026). A built place that is a place to go (`placeDefs.ts` `unlock`: kart
  track, cage pitch, the rec, your mural, your statue) rises on the map the first time it is seen, stays for
  the career in the town it was built in, and getting out opens the real thing (the kart race, the 3D place).

## Key items (job S, 28 Nov 2026)

Harry, 28 Nov: *"the club legend gives you a key to the club room that unlocks a year later, and you still had it
as a 'key item', a bit like Ocarina of Time."* Code: `keyItems.ts`. Test: `tests/star/lifeKeys.mts`.

- **A key item is an unlock of kind `key`** (`unlocks.ts`). Give it with `"give"` like any item. It goes in your
  POCKET for good: its code in `life.ul` (never trimmed) and a stamp in `life.ki` (`code~week~club~giver~u|-`:
  when it came, the club it came at, who gave it, used yet; about 40 bytes a key).
- **It opens something later, only when its condition is met** (`KEY_ITEMS`, `needs`): whole `seasons` since it
  came, `atClub` (only at the club it came at), `giver` (only while the one who gave it is still in your life, not
  forgotten by the people cap), `unlock` (another unlock first). Until then it waits in the pocket.
- **Three ways it opens** (`by`):
  - `story`: a story waits on `keyReady(<key>)` in its `start.when`, offers a reply that `requires`
    `has(<key>)` ("Show him the key"), and its outcome says `"useKey": "<key>"`: the key's `opens` unlock is
    granted and the key is marked used (the ending card says "Unlocked · …").
  - `place`: a thing in a 3D story place takes it (Den's ball bag in his garden corner: tap the bag).
  - `pocket`: the pocket's own button when it is ready; a story moment plays in 3D (`storyStage.ts MOMENTS`).
- **Words:** `has(<key>)` (you hold it), `keyReady(<key>)` (held, not used, its condition met).
- **The checker fails** (`validateArcs.ts keyItemProblems`): a key with no `KEY_ITEMS` row (every key must open
  something), a key no story gives, a story opener that never reads `has(<key>)`/`keyReady(<key>)` or never
  uses it, a `useKey` on something that is not a key or in a story that never checks it, `unlock` of a key (give
  it), and a place or pocket opener whose place or moment does not exist.
- **The pocket** (`components/star/life/KeyItemsPocket.tsx`, on the People page: 🗝 Key items): the chosen key
  turns in 3D (`lib/star/world3d/keyItems3d.ts`, code-built, real size), its name, a hint of what it might be
  for (never the answer), and where it stands.

| Key | Given by | Waits for | Opens |
|---|---|---|---|
| `item-brass-key` An old brass key | On commentary, his last day (`his-last-commentary`, `he-changed-his-tune`) | a season, the same club, the legend remembered | the story *The old club room* → `old-club-room`, a walk-in 3D room (`storyPlaces/legendsRoom.ts`) |
| `item-dens-ball-bag` The kit man's ball bag | A hundred balls in the dark (`took-the-bag…`) | the garden corner (`hundred-balls-corner`) | tap the bag in the corner → his hundred as a drill on the real match engine (`drill-dens-hundred`) |
| `item-stopped-watch` The stopped watch | The stopped watch (`the-watch`; that ending no longer opens the lounge by itself) | a season, the same club, the legend remembered | the pocket: "Wear it to the match" → the moment at the lounge door → `legends-lounge` |

Test page: /star-life-dev, "Key items" (`?keys=fresh|ready|used`, `&pocket=<key>`, `&keyplace=<room>`,
`&keystory=1`, `?keymoment=key|watch`). Stills: `scripts/life/key-items-shots.mjs` → `docs/plans/story-world-shots/S-*.webp`.

## Job W (28 Nov 2026): the research applied to the fundamentals

Harry approved rules 2-7 from `docs/plans/STORY_SYSTEMS_RESEARCH.md` and `STORY_SPINE_MECHANICS.md` (rule 1, "X will
remember that", is job V's). The report for the whole book: `npx tsx scripts/life/story-rules-check.mts`. A quick
check of a few stories: `npx tsx scripts/life/check-stories.mts <ids>`. Rules: `storyRules.ts`. Test: `tests/star/lifeSpine.mts`.

**2. Remind, don't branch (`told.ts`).** A reply or a card choice carries `"told": "<tag>"`. Picking it is kept for
good in `life.tl` ("code:tag", 40 at most, kept after the story is packed). Read it anywhere: `told(tag)` (this
story), `told(arc-x:tag)` (another), in a line `{if told(arc-dads-notes:ninth-one)}"You said the ninth note was
good."{/if}`. `{told:arc-x}` prints the words of the last reply you picked there (only use it when that label is
spoken words, and only one set of tags in that story). The checker fails a `told(...)` nothing writes.

**3. Nobody gets hurt by a blind choice.** An outcome that injures, ends a career, costs a limb, a scandal or a loss
carries `"harm": { "kind": "injury|career|limb|scandal|loss", "clue": "<beat id | arc id>" }`. The clue is an earlier
beat, this beat (said before you choose), or a story this one waits on. Every way to it must pass a choice with a
safe way out (a game's result or a dice roll alone is not a choice). The checker finds hurts by the mark, a scandal,
a lost car, or the words (`HARM_WORDS`) and fails any that break the rule.

**4. Bond before stakes** (a warning list). Whoever carries a big moment (a hurt, or a story-ending cut scene with a
strength-3 memory) must have been met twice: two earlier beats, a role you always see (family, your pal, your agent, the legend,
the gaffer, the club's people), the team-mate you are closest to (`"order": "bond-desc"`), a feeder story with the same role, a companion, or a start that
asks for it. New person number: `<slot>.met` = story beats you have shared (`LifePerson.t`, tiered book only).

**5. A bad outcome opens a door.** An ending reached by a hurt, a turn-down or a clear loss (bars down 4+, the owner's
bond down 5+ or grudge up 10+) must lead somewhere: a memory a story reads, a scrapbook line a story reads, an echo
(the person texts seasons on), an item, a later beat, a promise, a story that waits on it, or the spine. Failed.

**6. The path tree** (`careerPath.ts`, `components/star/life/CareerPathTree.tsx`). At the very end only:
FinalWhistle's "🌳 Your story path" (hidden when the career met no stories, so hidden while stories are off). Every
story by season, the ending you got (gold), the endings you never saw (grey), your answers (blue) with the ones you
did not give struck through, "led to", and who remembers. Nodes carry story, beat and ending ids, the same ids as
job Q's story map, so its per-story tree can open from a node later. Test page: `/star-life-dev?path=1&seasons=20`.

**7. The spine plumbing (`spine.ts`; engineering only, no spine story).** `"spine": { act, floor, milestone,
deadline, finale, draft }` on a story:
- It always happens: from its `floor` season, on any `milestone` condition, and on its `deadline` season whatever
  happened (`arc.how` = 'milestone' or 'deadline', so lines can read the flavour). Act N waits for act N-1; two
  spine starts at least `SPINE_GAP_SEASONS` (2) apart unless a deadline forces it. The finale counts back from the
  last season (negative floor and deadline, `CAREER_SEASONS`), never an age.
- The spine lane (arcs.ts): spine stories are tried first and skip the side stories' pacing (one start a moment, the
  three-week gap, 12 open, one big story at a time).
- The spine record `life.sp` ("2m5" act 2 by milestone in season 5; "tag.7"), never trimmed, ≤0.4 KB (16 tags).
  An outcome writes a tag with `"spine": "<tag>"`; read with `spine('tag')` and `spineAct>=2`.
- Pins (`life.pin`): a spine story's people are never forgotten by the 60-person cap and not counted in it.
- The checker: the first beat may only wait on age/season (the deadline flavour must play in every career), a
  moment every career has, no start chance below 1, `how` in its vars, a finale counted from the end, every
  `spine('tag')` written somewhere.
- Soak: `npx tsx scripts/soak/spineSoak.mts` (placeholder acts through wonderkid, late bloomer, journeyman, injury,
  one-club, every summer, forced move, forgotten person).

**Anchor flavours.** `"flavour": { "car": [["carTier>=5","fast"],["carTier>=1","old"],["","borrowed"]] }` sets story
values from facts when the story starts. A `companion` cast slot (`"pick": "companion", "from": ["first-club-mate",
"partner", "pal", "squad"], "minBond": 45`) is whoever is closest to you (a team-mate from your first club counts even
after you left); nobody that close = empty. Severity comes from your decisions (outcome `if` on what you told it).
**DRAFT** example: `spine/drafts/the-long-drive.json` (a night drive home; the scene changes with your car and your
passenger; nobody is hurt unless you push on after two warnings, and "foot down" is worse than "push on"). Drafts
are never in the real book: only `/star-life-dev?draft=1&car=5&pass=80&story=arc-draft-the-long-drive` and the tests
load them (`arcBook.ts loadDraftArcs`). Harry has the final say on spine content.

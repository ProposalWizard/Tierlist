# Brief 1: story mechanics (24 Dec 2026)

**For:** a fresh chat on branch `Harry`. **From:** the story analysis of 24 Dec 2026.
Harry is not a coder: plain English, short, pictures, no code words in replies. Never push to `main` unless he says "push".

## Read first
1. `CLAUDE.md`, then grep `brain/_index*.md` for "story".
2. `lib/star/life/README.md`, then `arcs.ts`, `director.ts`, `cond.ts`.
3. `scripts/soak/lifeSoak.mts` (plays many careers with dice, no screen).

## What must not change
- Stories stay OFF in real careers: `LIFE_IN_CAREER = false` in `lib/star/life/flag.ts`, until Harry says so.
- The spine story is Harry's to write. Build no spine content.
- Old saves must read the same: `tests/star/lifeSaveFixture.mts`.
- Save size: 15 KB average, 18.4 KB largest today. Do not go over 20 KB.
- No new database table. Never edit `scripts/one-engine-guard.mjs`.

## The baseline (measured, 200 dice careers x 15 seasons, `REACH=0`)
| What | Today |
|---|---|
| Stories in a career | 72 |
| Small events per season, season 1 to 15 | 24.7, 28.5, 19.0, 12.6, 9.3, 5.3, 3.8, 2.1, 2.1, 2.3, 2.4, 2.0, 1.6, 1.0, 0.5 |
| New stories a season, start to end | 7 falling to 3 |
| Longest quiet spell for a veteran | median 16 weeks, worst 50 |
| Stories of each tier in a career | common 32.2, uncommon 32.2, rare 7.4 |
| Careers that see a legendary / very rare story | 6% / 26% |
| "X will remember that" shown, then paid off | 1,061 shown, 184 paid off (17%, 60 careers) |
| Stories never started in 200 careers | 15 |
| Weeks with 0 / 1 / 2 / 3+ story scenes (24 careers) | 67.6 / 26.2 / 5.2 / 1.0% |
| Weeks when one team-mate is in two open stories (24 careers) | 15.4% |

## Jobs, in this order. One commit each. Re-run the soak after each and show before beside after.

### 1. Events must not run dry
**Why:** there are 80 small events. By default each plays once (`director.ts` `freshOk`: `maxPerCareer ?? 1`), so season 8 on has about 2 a season.
**Do:** let events that make sense twice come back after a long gap (2+ seasons) with a different person. List them for Harry first: some must stay once. Then say how many NEW late-career events are needed; the writing is brief 2.
**Target:** no season under 8 events; no quiet spell over 8 weeks at the median.

### 2. Stories must know you win things
**Why:** the words `won(`, `wonAt(`, `just(`, `ballonDor`, `inTournament`, `starLevel` and `callUps` exist (`cond.ts`) and no story uses them. You can win the league and nobody mentions it.
**Do:** check each word works in a real career state, with a test for each. Add a small "it just happened" lane: for 2 weeks after a trophy, a relegation, a Ballon d'Or or a first cap, stories that ask for it go to the front of the queue. Brief 2 writes the lines.

### 3. "They will remember that" must be true
**Why:** 5 in 6 times nothing comes of it. One mark ("you turned me down") is 682 of the 1,061.
**Do:** show the message only when something later can really read that memory, and show the turn-down mark at most once per person per season. Keep saving the memory silently. Files: `marks.ts`, `snubs.ts`.
**Target:** at least half of the marks shown pay off in the career.

### 4. Added scenes need conditions
**Why:** 63 `-deep` and 67 `-cs-seen` scenes were added later. None has a `requires`, so they can play on a path where they make no sense. Brief 2 has the confirmed list.
The readers' biggest finding is wider than those scenes: **the ending text describes one path, and players on other paths get it too** (`2b-story-findings.md`).
**Do:** a checker, `scripts/life/path-check.mts`: for every scene that hangs off a choice with different results, warn when it neither asks which way you went nor changes its lines, and for every ending that can be reached from both answers of an earlier choice but uses one fixed text. Start as a warning list; a hard fail only once brief 2 has cleaned the book. It cannot judge meaning: a person still reads the warnings.

### 5. Rarity words must mean something
**Why:** a career has as many "uncommon" stories as "common".
**Do:** pick the tier first, then a story inside it. Bring Harry two or three options as pictures of a career; do not pick for him.

### 6. The 15 stories that never start, and the dead chains
**Do:** run the soak with the reach pass on, list which can never start and which are only rare, and say why for each. Near zero: her-charity-game 0, his-dads-ticket 0, her-coaching-badge 2, grass-at-the-rec 4 (of 200 careers).

### 7. Small, only if cheap
- Stories pick team-mates with a fixed dice value (`rng: () => 0.5` in `castFor` and `startRun`). In practice the people are spread fairly well (16 different team-mates in 23 slots; the busiest man has 3 to 6). Worth fixing only so one man is not in two open stories at once: skip a man who is already in one when somebody else fits.
- In a small event, a callback line can come from any person with that memory, not the person named (`director.ts` `callbacksFor`). Reasoned from the code, not seen happening.
- The scenes-a-week cap covers events, not stories. Three or more in a week is 1% of weeks. Leave it unless Harry sees it.

### 8. Last: into the real career (needs Harry's go)
`app/star-dev/page.tsx` does not call the story moments yet. Do not start until he asks. That page is shared by all three developers: smallest possible change.

## Checks
```bash
npx tsx -e 1        # once, alone, before running several at the same time
npm run -s test:star life story
REACH=0 npx tsx scripts/soak/lifeSoak.mts 200 15
NODE_OPTIONS=--max-old-space-size=3000 npx tsc --noEmit -p tsconfig.json
```
- `lifeArcs` did not finish in 25 minutes on 24 Dec (16 dice careers for each of 276 stories; no failure printed before it was stopped). First job of the day: make it quicker or split it, without dropping checks. `ARC=<id>` runs one story, `SEEDS=2` runs fewer careers. A light run (`SEEDS=1`, 6 careers a story) finished in 7 minutes with 120 failures: 117 rare endings and 2 beats never reached (too few careers to prove anything), and 1 checker test that uses `arc-head-tennis` as an unbuilt game although it is now built (looks out of date). Re-run those stories with full seeds before calling any of them broken.
- With `REACH=0` the soak ends with "not reached" lines and exit 1. That is expected: rare stories were not rolled.
- Then play three stories you touched on `/star-stories-dev` at phone size and look at them.

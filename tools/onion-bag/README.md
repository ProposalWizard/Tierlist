# Onion Bag: where its players and grids come from

Three steps. Each writes files the next one reads.

| Step | Command | Time | What it does |
|---|---|---|---|
| 1 | `python3 -I tools/onion-bag/fetch.py RAW` | about 40 min | Downloads the raw facts into a folder outside the project. Can be stopped and started again |
| 2 | `python3 -I tools/onion-bag/build.py RAW` | 7 s | Writes `public/onion-bag/players.txt` (the 16,500 best known), `deep.txt` (34,000 more) and `lib/onionBag/conditions.json` (the labels) |
| 3 | `npx tsx tools/onion-bag/schedule.mts 400 500` | 40 s | Picks the bags: 400 daily, 500 extra, all different → `public/onion-bag/grids.txt` |

Then `npx tsx tests/onionBag.mts` checks the facts, that every bag can be filled, the rules, the search and the links.

**Raw data of the first build:** downloaded 25 December 2026. Page views from 11 Feb, 13 May, 19 Aug and 4 Nov 2026.

## Changing it

- **A wrong fact** ("he never played for them"): put the right one on Wikipedia or Wikidata and rebuild, or fix it in `build.py` where the other hand fixes are.
- **A name that is far too rare or too common**: `fame_fixes.json`.
- **A new club or country**: `titles.py` (its Wikipedia page) and `teams.py` (its code, name and colours).
- **Daily bags past day 400**: run step 3 with a bigger first number. **Never re-pick days that have been played**: people compare scores on them.

## How "played for" is decided

Wikipedia's own list of a club's players decides. A man who is only on Wikidata needs five games there. Somebody who was on a club's books without a game (6,584 cases) still counts if you type him, but the game never shows him as an answer.

## How rare a name is

Nobody has played yet, so it is an estimate: how often people look him up on Wikipedia (the 2nd and 3rd busiest of four ordinary days, so one night in the news does not count), times how strongly he belongs to the two labels (games for a club, caps for a country). `lib/onionBag/rules.ts` turns that into the five kinds of goal. The game never shows a percentage, because we have none. When real answers are counted, they should replace this.

## Credits

Wikidata (CC0), English Wikipedia (CC BY-SA 4.0), Wikimedia page views (CC0). Shown on the game's "How to play" page.

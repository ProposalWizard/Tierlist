# Unsaveable: where its players and grids come from

Three steps. Each writes files the next one reads.

| Step | Command | Time | What it does |
|---|---|---|---|
| 1 | `python3 -I tools/unsaveable/fetch.py RAW` | about 40 min | Downloads the raw facts into a folder outside the project. Can be stopped and started again |
| 2 | `python3 -I tools/unsaveable/build.py RAW` | 7 s | Writes `public/unsaveable/players.txt` (the 16,500 best known), `deep.txt` (34,000 more) and `lib/unsaveable/conditions.json` (the labels) |
| 3 | `npx tsx tools/unsaveable/schedule.mts 400 500` | 40 s | Picks the grids: 400 daily, 500 extra, all different → `public/unsaveable/grids.txt` |

| 4 | `python3 -u -I tools/unsaveable/fetch_more.py RAW` | about 45 min | Before step 2: Wikipedia's page for every final and award list behind the newer questions. Can be stopped and started again |
| 5 | `npx tsx tools/unsaveable/ladder.mts` | 15 s | After step 2: the 180 boards of "Play on" → `public/unsaveable/ladder.txt`. Never touches the daily grids |

Order for a full rebuild: 1, 4, 2, 3, 5. **Leave out 3 unless you mean to change the daily grids.**

Then `npx tsx tests/unsaveable.mts` checks the facts, that every grid can be filled, the rules, the search and the links.

**Raw data of the first build:** downloaded 25 December 2026. Page views from 11 Feb, 13 May, 19 Aug and 4 Nov 2026.

## Changing it

- **A wrong fact** ("he never played for them"): put the right one on Wikipedia or Wikidata and rebuild, or fix it in `build.py` where the other hand fixes are.
- **A name that is far too rare or too common**: `fame_fixes.json`.
- **A new club or country**: `titles.py` (its Wikipedia page) and `teams.py` (its code, name and colours).
- **Daily grids past day 400**: run step 3 with a bigger first number. **Never re-pick days that have been played**: people compare scores on them.

## Our own tic-tac-toe boards

`ttt/boards.json` holds all 17 boards from the site (153 squares) with the team's own answers. `classics.py` matches every answer to our players and writes `public/unsaveable/classics.json`. The team's list always counts. Where we hold the facts for both halves of a square, everybody else who fits counts too, so a right answer is never called wrong. `WRONG` in that file lists the few answers left out because they are not true; `SPELT` fixes misspelt names. Rules that move with time were fixed to a year ("this season" = 2025/26, "last 7 seasons" = since 2020).

`more.py` holds the 19 questions made from those boards (finals, scorers in finals, awards, 100 Premier League goals and so on). Each comes from a full list; the build stops if a final's page does not give 22 starters. They sit after the first 256 questions, so old boards keep their numbers.

## How "played for" is decided

Wikipedia's own list of a club's players decides. A man who is only on Wikidata needs five games there. Somebody who was on a club's books without a game (6,584 cases) still counts if you type him, but the game never shows him as an answer.

## How rare a name is

Nobody has played yet, so it is an estimate: how often people look him up on Wikipedia (the 2nd and 3rd busiest of four ordinary days, so one night in the news does not count), times how strongly he belongs to the two labels (games for a club, caps for a country). `lib/unsaveable/rules.ts` turns that into the five kinds of goal. The game never shows a percentage, because we have none. When real answers are counted, they should replace this.

## The pictures

Every picture is our own Blender render: nothing bought, nothing generated. The scripts are in `look/`. They need Python with `bpy` 5, numpy and Pillow. The keeper is the project's own footballer (`tools/blender-footballer/footballer.blend`).

| Script | Makes | Command |
|---|---|---|
| `goal.py` | the floodlit goal, then the net on its own | `goal.py OUT night 2 96 plate`, then `goal.py OUT night 2 96 net` |
| `keeper.py` | the keeper's seven saves, see-through behind | `keeper.py OUT/k2 560 32 rd,rt,rm,rb,ct,cm,cb noball` |
| `hero.py`, `grade.py` | the home picture, then its colours | `hero.py OUT 2 96`, then `grade.py in.png out.png` |
| `pack.py` | the small files the game loads (0.4 MB in all) | `pack.py OUT public/unsaveable/img` |

`kit.py` and `stands.py` are shared parts: grass, ball, net, goal frame, crowd, floodlights.

## Credits

Wikidata (CC0), English Wikipedia (CC BY-SA 4.0), Wikimedia page views (CC0). Shown on the game's "How to play" page.

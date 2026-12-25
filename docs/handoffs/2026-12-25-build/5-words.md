# Brief 5: put real talk into every story (25 Dec 2026)

Read first, in full: `0-ground-rules.md` (this folder) and **`docs/life/HOW_PEOPLE_TALK.md`** (the way Harry approved; your whole job is to make 276 stories sound like it). You are one of six writers. Your stories are the ids in `docs/handoffs/2026-12-25-build/words/part-<your number>.txt`. Only touch those files.

You are a comedy-drama writer with a good ear, not a copy editor. Tidying the old line is a fail. If the scene is people explaining themselves, throw the lines away and write what they would say instead. The wiring (who goes where, what it costs) mostly stays; the words are yours.

## Where and how
- Work in `/home/user/wt/words` (shared by the six writers, so stay inside your own story files). `cd` there in every command. No site, no browser, no 3D. Light work only, `nice -n 10`.
- The tool: `node scripts/life/words.mjs`
  - `show <id>` prints a story as a script. Every line has a key.
  - `apply <file.json>` puts new words in: `{ "<id>": { "<key>": "new words" } }`. It refuses anything that would break the story (a changed `{if …}`, a lost number, a reply over 60 letters, a long dash, a curly quote). Keep your JSON files in `/home/user/wt/words-scratch/part-<n>/`.
  - `check <id>…` counts the everyday words and finds stock phrases.
  - `cut <id> <beatId>` takes a scene out.
- To change the wiring (gate a scene, split an ending, add a line, take a reply out), edit the story file with a small python script: `json.load`, change, `json.dump(..., ensure_ascii=False, indent=1)`. Shapes: `requires` on a beat is a list of conditions (`"arc.path=='lift'"`, `"told(half-seven)"`); an ending is a list, first match wins, each with an optional `if`, the last one with none; text can hold `{if arc.x=='y'}…{/if}`. Read `lib/star/life/README.md` for the rest. Never rename an id. Never touch `flag.ts`.

## Work in batches of 6 to 8 stories
1. `show` the batch. Look up each story's name in `docs/handoffs/2026-12-24-analysis/2b-story-findings.md` (`grep -n -i "<short name>"`). Those faults are likely but not certain: check each against the file, then fix it.
2. **Make it true first.** In this order: cut the scene, make it ask (`requires` or an `if`), reword it so it is true on every path, and only then add a line or an ending. No path may stop dead. Never state a result the match did not give you.
3. **Then rewrite every line**: what people say, your answers, what happens around them, the endings, the titles and hints that give the game away. Follow the page. Give each person in the scene something they want and something they won't say.
4. **Make the choice cost.** If one answer is plainly best, give the kind one a price you can see (time, money, your place, another friend) or give the cold one a real gain. Small number changes are fine: a bar moves at most 3 in a small scene, 8 in a medium one, 12 in a big one.
5. **Read every path from start to end as the player would**, out loud in your head. Anything you would feel daft saying: change it. Then ask: could I swap these two people's lines? If yes, they have no voices yet.
6. Check and save:
   ```bash
   cd /home/user/wt/words && node scripts/life/words.mjs check <ids>
   ARC=<id,id,…> SEEDS=12 nice -n 10 npx tsx tests/star/lifeArcs.mts | tail -5     # ids without arc-
   git add lib/star/life/book/arcs/<your files> && git commit -q -m "Stories: real talk, batch <n> of part <p>" …
   ```
   (End the commit message with the two lines from the ground rules. If git says the index is locked, another writer is saving: wait five seconds and try again.)

## Your best work first
If any of these are in your part, do them first and take the most care: hundred-balls, kid-in-digs, the-chairmans-secret, ten-minutes, the-watch, the-coin, number-nine, long-way-back, the-contract-year, kit-mans-job, gaffers-last-season, the-wages, the-lift (use the approved scene word for word in its first talk, then make the rest of that story match it).

Already sharp, change lightly: the-gaffers-word, her-job, the-walkout, the-watch, kit-row, long-read, chairmans-son.

`hundred-balls` has recorded voices tied to its exact words: a changed line plays silent. Words come first; just list which lines changed.

## The habits to break (they are all over the book)
- "A season on…" opens about 240 scenes, then a photo or a parcel arrives. Where the wait is not the point, bring it back to weeks later (`after: {"beat": "x", "weeks": [2, 5]}`) or end the story in one sitting. If it must be a year later, open on something happening, not on "A season on".
- The gruff old man with a feeling and a flask. Frames, notebooks, tea towels, flasks, napkins. Pick another object, or none.
- The ending that is one flat statement and one short twist.
- Everybody forgiving you. Let some people not.
- Two stories may not share a title.

## Your report
How many stories, faults fixed, scenes cut, stories you think should go altogether (id and one line why), any story you could not make true. Then **your three best scenes, before and after, as plain script**, so Harry can read them. Keep it under a page.

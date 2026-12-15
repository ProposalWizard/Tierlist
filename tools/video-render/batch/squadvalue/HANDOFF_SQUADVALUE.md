# HANDOFF: "Squad value" (two starting XIs, side by side)

Give this whole file to an AI and say: "Make the Squad value video for <CLUB A> v <CLUB B>." It must come back with the same video we made on 15 Dec 2026 (Man City v Chelsea, 12.09 s), with only the clubs and the 11 pairs of players (names, values, portraits) changed. Mikey checked it and said it is perfect. Do not "improve" the look, the timing, the music or the animation. There is only ONE example (Man City v Chelsea), so that video is the whole definition: copy it exactly.

Mikey is not a coder. Talk to him in plain English. Report honestly what you saw, measured or reasoned. Never claim you watched or listened to a video you did not.

## What is LOCKED and what you may change
LOCKED (never change, never "improve"; if the stills do not look like the screenshots, you broke it):
- 1080x1920, 30 fps. Light green background with a faint white grid drifting diagonally. Crest discs and title top centre, the tug-of-war header bar, "Starting XI", 11 rows, two total boxes, KNOWITBALL at the bottom.
- Rows: the empty pale bar with both names grey in the middle; a dark block at each end holding the value; a fill grows from each end towards the split; the split sits where the two values share the bar. When a row completes, the LOSER's name fades and the WINNER's name slides out beside its value block. Values count up from €0M and pop when the row lands. Heads sit on the outer edge of each row and bounce on each beat.
- The build is a DOMINO from the bottom row (goalkeepers) up to the top row (strikers): the bottom row starts at frame 1, then one row every 2 beats, each row fills in 1.6 s. Total = 20 beats + 1.6 s + 1.4 s = 12.09 s.
- The header bar is a tug of war: it splits by the running totals (50/50 at the start, limited to 30-70%).
- The winner's total box glows gold when the last row lands.
- Sound: our own 132 bpm house track from its drop (v53 music), a soft tick as each row starts, the stamp sound when the totals land, fade out, normalised to -14 LUFS. Nothing else. No voice-over.
- Font Anton for numbers and club names, Inter for the small names. Sizes and positions as in build.py.
- HEAD SIZE (added 15 Dec 2026, Mikey: "make the faces a similar size"): every head is drawn at the same scale (`headNorm: true` in the list file). Never leave it off for a new video: without it narrow cut-outs come out about 60% bigger than wide ones. Check in the stills that no head looks clearly bigger or smaller than its neighbours; one slightly off is fine.
- Row order: top row = strikers, then wingers and midfield, defence, bottom row = goalkeepers (as the XI lines up). Left = club A (the light/home colour), right = club B.

VARIABLE (the only things that change, all in `lists/<name>.json`):
- `home` / `away`: club name (top bar text), `espn` (ESPN team id, the crest), `fill` (bar colour), `block` (darker end-block colour), `ink` (name and total text colour on that side). Keep the same recipe as the example: the left side a light fill with dark ink, the right side a mid-dark fill with white ink, both blocks dark so the white values stay readable. If a club's colours do not suit, pick the nearest that keep the contrast and tell Mikey.
- `rows`: 11 rows, each with the two players' names, the two values in EUR millions, and the two sofifa ids (for the portraits).
- `headNorm` (true for every NEW list; leave it out only to reproduce the Man City v Chelsea example bit for bit): gives every head the same scale, so a narrow cut-out is not blown up. Without it, a narrow portrait (Barcola, Silva, Petrović) comes out about 60% bigger than a wide one. Mikey asked for this on 15 Dec 2026 ("make the faces a similar size"); a small difference between players is fine.
- Optional: `sub` (default "Starting XI", e.g. "Today's XI"), `title`, `hook` (the two cover lines) and `bg` (default the green). Change `bg` only if Mikey asks.

If Mikey asks for a change to a LOCKED thing, say so in one line, make it as a new version, and do not overwrite this handoff until he confirms it is the new perfect version.

## The list file
`lists/mancity_chelsea.json` is the example (the perfect video). Copy the NEWEST list, `lists/liverpool_bournemouth.json` (it has `headNorm: true`), to `lists/<club a>_<club b>.json` and change only what is VARIABLE. (`mancity_chelsea.json` is kept only to reproduce the first video bit for bit; it does not have `headNorm`.) It has 11 rows; the builder stops if there are not exactly 11.

## Steps for a new pair
1. Get from Mikey (or decide and say so): the two clubs and the two XIs. Rows are paired by line-up place, so a striker faces a striker, a keeper faces a keeper. For a real match use each club's actual starting XI (ESPN lineup) and say which match it is. If Mikey gives his own values, use his and do not "correct" them (the 15 Dec video used Mikey's values). If you have to find values, use Transfermarkt market values, say the date, and say they are estimates. Never invent a value.
2. sofifa ids: look each player up in the `sofifa_players` table (Supabase, public read) or on sofifa.com. The portrait is the game's own cut-out, `tierlist-images/player-portraits/<sofifa id>.png` in the public bucket. build.py downloads it by itself into `.recordings/squadvalue/faces/`. A player with no portrait there needs a cut-out (rembg birefnet-general, one image at a time) saved as `.recordings/squadvalue/faces/<id>.png`; tell Mikey.
3. Crests: `espn` is the ESPN team id (the same crest source as every other Knowitball video; find it with `https://site.api.espn.com/apis/site/v2/sports/soccer/<league>/teams?limit=100`). build.py fetches and caches it.
4. Stills first: `python3 build.py lists/<name>.json --still 0.3 4.6 9.2 12.0`. They land in `.recordings/squadvalue/`. LOOK at every one: crests right, head sizes similar, names fit, no row where a name overlaps a value block, heads all the same style, colours readable. Compare with the screenshots below.
5. Render: `python3 build.py lists/<name>.json` (about 5 minutes, one heavy job at a time: `flock /tmp/heavy.lock`). Output `.recordings/squadvalue/<name>.mp4`. Optional cover: add `--cover` (totals hidden as €???M, hook title "WHICH XI IS WORTH MORE?").
6. Send it to Mikey (SendUserFile) and say what you checked by eye and what you did not (you cannot hear it).

## Hard rules
- Same look, timing, music and animation as the screenshots. Only the list changes.
- Portraits, crests and videos stay in git-ignored folders (`.recordings/`), never in git. Do not commit videos.
- No invented numbers about real people. A value Mikey did not give you and you could not source is labelled as a placeholder.
- Music is our own house track (docs/marketing/videos/v53-every-city-chelsea/music.py makes it if `.recordings/v53-every-city-chelsea/track.wav` is missing). Never use someone else's audio.
- Heavy jobs one at a time. Foreground sleep is blocked.

## Known limits
- Long names shrink to fit; a very long name (Trent Alexander-Arnold) may need a shorter form (Alexander-Arnold). Check the stills.
- A tie in a row counts as a home win for the name slide.
- A value that is not a whole number (e.g. 0.7 for €700,000) is shown with one decimal (€0.7M) on that row; the totals are rounded. Whole-number rows look exactly as in the example.
- Second example: `lists/liverpool_bournemouth.json` (made 15 Dec 2026 from Mikey's list; Liverpool red on the left, Bournemouth charcoal on the right because both clubs' main colour is red).
- The layout is built for 11 rows. A 5-a-side or a 7-row version is a new design, not this one.
- Where the 15 Dec video's data came from: Mikey's own values for the two XIs (City at Barcelona 8 Dec; Chelsea v Liverpool 5 Dec lineups, Harry's check). Mikey's version swapped in Lavia and Chavarria for the lineup's other names; the list file is exactly what he approved.

## Where things are (branch ccr-e4ceba58-g6sz6t, folder tools/video-render/batch/squadvalue/)
- build.py: the one builder (copy of Harry's v56 `mikey_v4.py`, now reading the list file). Checked on 15 Dec 2026: frames at seven times (0 s to 12 s) and the audio are bit-for-bit the same as the original script's.
- lists/mancity_chelsea.json: the example.
- Old attempts (do not use): tally/squad.html, squad2.html, batch/sv/ (my first two versions, rejected), docs/marketing/videos/v55-squad-value-city-chelsea/ (Harry's first rebuild, rejected).

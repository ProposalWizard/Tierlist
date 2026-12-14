---
name: football-statics
description: Knowitball football STATICS - single designed pictures (or carousels) for Facebook, Instagram and YouTube community posts - Combined XI, head-to-head, table with up/down arrows, fixtures, result card, draw, poll, golden boot. Load WHENEVER someone asks for "a static", "statics for today", "photo post", "standings/table graphic", "combined XI", "result card", "FA Cup draw graphic", "a poll post", or the statics schedule. Read praise-log.md first. NOT a video cover (short-cover) and NOT a YouTube thumbnail.
---

# Football statics

**Why (Harry, 7 Dec 2026):** *"i want 5 statics for today each with their own input to schedule"* and *"scrap that and make the best statics possible - i'm not sure any of these look like winners"*.

**Read first:** `praise-log.md` (here). Then:
- `docs/marketing/statics/SCHEDULE.md` (every static by date and time, with its script and caption)
- `docs/marketing/research/statics-deep-research-2026-12-12.md` (what earns: Combined XI, Team of the Week, result card in 30 min, then-vs-now, bought/won/sold)
- `docs/marketing/research/photo-pages-2026-12.md` (FotMob and Football Tracker, 200 posts each)

Reference builds: `docs/marketing/statics/kit2.py` (the UCL-style look Harry liked: `pl_table`, `golden_boot`, `head`, `glass`, `brand`), `statics/combined_xi.py`, `statics/fa_cup_draw2.py`, `statics/inputs/*.json` (one input file per static), `photo-posts/pl_table_v2.py`, `photo-posts/pl_round_v2.py`, `photo-posts/match_statics.py`, `photo-posts/yt_poll.py`.

## The original references
- FotMob's Facebook page (Harry, 6 Dec: *"you can see fotmob have loads"*) and Football Tracker (`photo-pages-2026-12.md`).
- Score90 on Threads (carousels, big green number boxes, green/red arrows) in the 12 Dec research.
- Harry's two Facebook page links of 6 Dec (*"this guy almost has thumbnails ... analyse all his photos and give me a couple we can do today in our own unique style"*).

## The method, step by step
1. **Pick from the 8 templates that earn** (research §1): Combined XI before a big game, Team of the Week, one huge number, result card, then-vs-now, bought/won/sold, table with arrows, fixtures.
2. **One input file per static** in `statics/inputs/` (or `photo-posts/examples/`). Never hard-code a one-off.
3. **Build in the UCL look** from `kit2.py`: the competition's own colours and stars in the background, real player cut-outs that pop, the Knowitball logo (RUL-KIB-012, `kit2.brand_big`) clearly placed.
4. **Live numbers.** A table or result card uses tonight's real scores: the feed AND a second source (ESPN + BBC). Up/down arrows on every table.
5. **Check at phone size.** Contrast, faces whole, nothing under the platform's top or bottom bars.
6. **Caption:** one shock word in capitals, one number, a "..." pause, a real question. No "comment YES if" (Meta marks that as bait).
7. **Schedule.** Add a row to `SCHEDULE.md` (UK time, file, script, status) and upload to Frame.io `Upload Schedule/<date>` with `frameio_kib.py sched` and the caption as a `CAPTION:` comment.

## The game-night table (14 Dec 2026: Hull v Spurs)
`photo-posts/pl_table_v2.py --split` now takes: `--game "Hull 2-0 Spurs"` (the game the post is about: arrows compare with the table just BEFORE it; added to ESPN's table while live, add `--final` once ESPN counts it), `--highlight "Hull,Spurs"` (yellow outline on the two rows), `--players "<left cut>,<right cut>"` (settings per cut-out in `PCFG`), `--extra` for results football-data.co.uk has not added yet (use our short club names: Forest, Palace, Spurs), each checked on BBC. The subtitle pill carries the score ("HULL CITY 2-0 TOTTENHAM · FULL TIME").
Photos for a mood ("annoyed", "distraught"): Wikimedia Commons has no such expressions of 2026 players (and its API rate-limits this network), so the source is a YouTube thumbnail frame (`yt-dlp --flat-playlist ytsearchN:` then `i.ytimg.com/vi/<id>/maxresdefault.jpg`; the video files themselves are blocked here). Look at contact sheets, crop out burned-in text BEFORE `rembg` (birefnet-general, one image per process, it runs out of memory otherwise), then check the face at phone size. Confirm the man is in the club's ESPN roster (`.../teams/<id>/roster`). Third-party: stays in `.recordings/`, never git.

## Hard rules (each from Harry)
1. **Contrast first.** Harry, 8 Dec: *"could we make the players pop a bit more on the pitch, I feel like the text, colours isn't contrasting enough, contrasting colours is super important"*.
2. **The logo is seen.** Harry, 8 Dec: *"let's make the knowitball logo more proficient somewhere"*. Always option D (RUL-KIB-012).
3. **Competition look.** Harry, 7 Dec: *"let's make it ucl style with the grpahics in the background and text"*; *"use the champions league colours/graphics stars"*.
4. **Tables have arrows.** Harry, 8 Dec: *"remember from the last one I want up and down arrows"*.
5. **Real, current numbers.** Harry, 8 Dec: *"use live scores of tonights games to update this to be accurate to current scores"*.
6. **Fresh pictures per static.** Harry, 7 Dec: *"you don't have to keep using the cunha image"*.
7. **Make it dynamic, not a list.** Harry, 7 Dec: *"give me another more dynamic attempt at the fa cup draw"*; *"we could still have the chelsea/united players with some sort of blurred players in there"*.
8. **Every picture is ours.** Our data, our layout (Meta cuts reach for reposts). Third-party photos stay in `.recordings/`, never git.

## Before sending
- Look at it at 360 px wide. Every face whole, every number checked twice.
- The SCHEDULE.md row and the Frame.io copy exist.

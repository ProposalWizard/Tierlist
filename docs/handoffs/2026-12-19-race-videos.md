# Handoff: the "race" video (bars climb, clubs swap places)

**For:** Mikey's next chat (or anyone making the same kind of video for a new topic).

## The goal in one line
Mikey: "we have got this video perfect and I'd like to recreate it with other stuff." The video is the Champions League wins race (two versions, board cards "Most Champions League wins…"), built the same way as the English top-flight points video.

## What the video is (all seen in stills; nobody can hear audio)
- 1080x1920, about 38 s. Title, big season label, one row per club (bar + number + badge). Knowitball logo at the bottom.
- One ball flies into a club's tile for every win. Bars grow smoothly, no season-by-season steps.
- Rows are sorted by total at every moment. When a club passes another, the two rows glide past each other.
- Seasons where no club has a win go past about 10x faster. The last 3 seasons slow down and show "+N" beside each club.
- Ends on a WINNER crown for the top club, with a 1.2 s ending.

## Decisions already made (Mikey, Dec 2026)
- Logo at the bottom, not the word KNOWITBALL (the logo is `tools/video-render/batch/ucl/brand.png`).
- Continuous climb like the points video, not one number per season.
- Clubs MUST change places as totals cross. His words: "the order … from top to bottom at that point."
- Faster through empty seasons; slow with "+N" for the last 3 seasons.
- Numbers come as counted; small gaps against Wikipedia's all-time table were reported to him (RM 321 v 317, BAY 255 v 257, BAR 223 v 224, MU 165 v 163). Not fixed.

## How to make a new one (any topic with a number per club per season)
1. Put per-season numbers in `tools/video-render/batch/<topic>/data.json` shaped like `clwins/wins_by_season.json`: `{"1955": {"RM": 5, ...}, ...}` (the key is the season's start year).
2. Copy `tools/video-render/batch/clwins.py` to a new name. Change: the data file, `ALL` (code, name, colour, crest file in `transfers/v3/crests/`), `SETS` (title and which clubs), the `source` text.
3. Run `python3 <name>.py A` (add `1,10,14` to get only still pictures at those seconds). Look at the stills before the full render.
4. Full render takes about 1 minute per video. Use `flock /tmp/heavy.lock` and set `OUTDIR` to a scratch folder.
5. Send the file to Mikey with SendUserFile. Board: see below.

## Settings that matter (in `clwins.py`, all go to `tally/flow.html`)
- `fastRun=30`: seconds for the fast part. `slowPer=1.8`: seconds per slow season. `slowFrom=len(steps)-3`: where the slow part starts.
- `emptyW=.1`: empty seasons run at 10% of normal time.
- `ballPts=1`: one ball per 1 unit. For big numbers (points) use a bigger value (points video used 1 ball per point with a smaller ball). `ballSize=34`.
- `rankEase=.25`: how fast rows glide to a new place (seconds). Only the engine setting that makes swaps clean. Without it the old points-gap blend breaks on small numbers (the cause of the stuck, misplaced rows). `tieB` and `rankW` only matter if `rankEase` is missing.
- `barMax` is computed from the totals.

## Getting season data from Wikipedia (what was done here)
- `clwins/fetch_wikipedia.py` downloads season pages slowly (10 s apart, waits 4 min on a 429). Never fake a browser User-Agent. Run it inside a folder holding `wp/`. `clwins/parse_wikipedia.py` counts wins (group tables, two-leg tables, finals; shootouts are draws).
- Known miss: single-leg knockout ties in 2019-20 (Bayern lost 2 wins).
- Always compare the totals with the clubs' own Wikipedia page and say honestly where they differ.

## Board (Video Board artifact, slug 1869511e-142c-4ce1-af00-4e6d7b4f1ad9)
- Add the card to `idea-board/ideas.json` (`made`, tag "Race"), make a 540 px clip + thumbnail, upload full files with `upload_r2.py` (remove old keys from `r2_manifest.json` first if replacing), `python3 build_board.py`, then `publish_files` with the latest `base_version`. Keep clips under 32 MiB.

## Thumbnail style (Mikey, 19 Dec 2026: the first thumbnails "looked nothing like" the series)
Never invent a new look. Copy the earlier ones on the board, then run `python3 batch/thumbs_new.py <outdir>`.
- Race videos (points, CL wins): purple stripes, 2 title lines (white, then gold), 2x3 white rounded crest tiles, gold "EVERY SEASON / years", white KNOWITBALL pill. Code: `thumbs.py pts_thumb`, copied in `thumbs_new.py race()`.
- Transfer rumours: dark grid, "TRANSFER / RUMOURS", 2x2 player cards with spotlight and names, "HOW LIKELY IS EACH MOVE?". Template: `transfers/v3/thumb_transfers12.html`.
- Trophies: `managers/top5_thumb.py`. Before making any thumbnail, look at the older cards of the SAME kind on the board and match them.

## Watch out for
- Media (videos, stills, badges) never goes in git. Only source files.
- The engine `tally/flow.html` is shared with the points video. New settings default to the old behaviour, so that video is unchanged.
- Mikey checks by eye, so show stills of the swap moments for any new topic.

## Where things are
Branch `ccr-e4ceba58-g6sz6t`. Files: `batch/clwins.py`, `batch/clwins/`, `batch/points.py` (the original), `tally/flow.html`, `tally/flow_sfx.py`. Latest outputs: `.recordings/b-cl-wins-A.mp4`, `-B.mp4`.

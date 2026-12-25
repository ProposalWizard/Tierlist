---
name: thumbnail-lab
description: The YouTube THUMBNAIL LAB for Knowitball long videos (16:9, 1280 x 720) - research the niche first, then many genuinely different options (including pixel-faithful copies of proven thumbnails and our own Cunha thumbnail), tested at phone size in a real feed and a real search page, top 3 to Frame.io, then the real click rate logged. Load WHENEVER someone says thumbnail, thumb, thumbnail lab, thumbnail test, A/B thumbnail, Test & Compare, "click rate is low", "change the thumb", or starts a new long video's packaging. Read praise-log.md and results.md first. NOT a short's cover (that is `short-cover`) and NOT the title words alone (that is `youtube-upload-copy`).
---

# Thumbnail lab

## Why (Harry, 14 Dec 2026)
*"again for mbappe - we have a video very similar with our thumbnail type - how comes ur never remmeber our best protocol on the thumbnail lab- make an agent and skill based on the original video and whenever i have praised the output and we can update it"*.
*"now do the same for mbappe and bellingham, too narrow on those - I want the same level always"* (the level of the v42 Ronaldo tab).
New chats kept freestyling: two fixed neighbours, no research, no copies, our own 6.2% thumbnail forgotten.

## Read first
1. `praise-log.md` (this folder): what Harry praised and hated. Every CRITICISM row is a mistake not to repeat.
2. `results.md` (this folder): every video's real click rate and which thumbnail was used.
3. `docs/marketing/videos/_shared/THUMBNAIL_RESEARCH.md`: the research checklist (steps 1-11).
4. The best full runs: `docs/marketing/videos/v42-born-ronaldo/thumbnail-research.md` (the required depth) and `docs/marketing/videos/v56-mbappe-chop/thumbs/` (Cunha family + copies of niche winners).
5. Brain: RUL-KIB-013 (Cunha formula), RUL-KIB-012 (logo), PRO-KIB-004 (skill + praise log for every workstream), PRO-KIB-005 (this skill).

## The original
- The method: a creator's TikTok (`.recordings/tt-thumb-helper2`, https://vm.tiktok.com/ZN8Cqsa9k/), 6.0% click rate on 1.3M impressions. Round 0 = "what already works" (research), then dated rounds, each named for the one thing it tests, then titles, then a YouTube A/B test. "Test, test, test... It's the thumbnail that gets the views."
- Our proof: the Cunha thumbnail, `.recordings/v31long/thumb_C.jpg`. Plain near-black, THE CUNHA / SLIP in white, a green EXPLAINED box, the real player cut out on the right. 6.2% click rate, 226K views. Harry, 8 Dec: *"it's so simplistic"*. Every new explainer starts with a copy of it.
- The level of finish: v54 R5 remakes (`.recordings/v54-live/thumbs-r5/sheet.jpg`). Harry, 12 Dec: *"see this is the level I want from the thumbnail tests"*.

## The method, step by step
1. **Title from the script.** Take the script's title (fact-checked). Harry, 11 Dec: *"First thijgs first is finalise title based on script"*.
2. **Niche research, real data, every time.** Follow THUMBNAIL_RESEARCH.md steps 1-5: 20-30 searches in `<video>/niche-queries.json`, `_shared/yt_niche.py` (Apify, about 400-450 videos, `APIFY_TOKEN`, never printed), `groups.json`, contact sheets with `yt_niche_sheet.py`, look at every sheet. Include faceless and AI channels of the same niche. Include OUR closest past video and its click rate from `results.md`. Then group it with `_shared/thumb_niche_groups.py` (niche / format / outliers; it keeps other keys in groups.json). If Apify refuses ("Monthly usage hard limit exceeded"), borrow another video's results for shared searches with its `borrow` option and say so in the findings. A second round on the same video uses NEW searches (`--refresh`): never the same two neighbours again.
3. **Count the patterns.** By hand, "N of M": who is shown, real photo or drawing, face size, word count, rings and arrows, question or claim, dark or bright ground. Give the median views a day and views per subscriber for each pattern. Write the counts to the tab's findings.
4. **Write the parameters (the brief).** 5-8 rules that follow from the counts. Each later round names the one parameter it changes.
5. **Make a tonne of genuinely different options (20-30).** In rounds, oldest first:
   - R0: whatever was made before (with a verdict).
   - R1: the Cunha family: a pixel copy of `thumb_C.jpg` with this video's player and words, then variants (photo, face size).
   - R2: pixel-faithful copies of the niche winners (same layout, crop, word place, colours), our player and words. Original and ours side by side.
   - R3: the words, tried on the best layout.
   - One CONTROL that drops the thing you think works.
6. **Quality: real photo or Blender.** Real press or Commons photos, cut out clean with BiRefNet (`_shared/thumb_feed_make.py`), the face sharp and whole. Our own 3D frames from the video are fine as scenes. Blender for depth when a scene needs it. Higgsfield or Nano Banana only after asking Harry.
7. **Feed test + search test at phone size.** `_shared/thumb_feed_lab.py` niche mode: every option's row gets 4 DIFFERENT real niche videos (seeded random from the top 30 + 15), and the tab shows the real search page for the main search with ours at number 2-3. Look at every option at 360 px and full size yourself.
8. **Top 3,** each with the evidence (which count), the honest weakness, and the fix. Different from each other, so a YouTube Test & Compare learns something.
9. **Publish the lab.** One artifact, one tab per video (https://claude.ai/artifact/UMNDKLVagucvTpmci5RRiA). Re-read the live page first and replace only your video's tab. Never touch another video's tab.
10. **Frame.io.** Upload the top 3 PNGs (`.recordings/thumbs/<slug>/recommended/`) to `YouTube Long Form/Yet to upload/<NNN Name>/Thumbnails`:
    `~/.local/share/uv/tools/frameio-mcp/bin/python docs/marketing/videos/_shared/frameio_kib.py put <file> "<folder>"`. Each thumbnail carries one `TITLE: ...` comment (`docs/marketing/team-system.md`).
11. **After Harry picks:** attach the chosen thumbnail to the video's top version on Frame.io as a comment `THUMBNAIL USED: <title>` (`attach(fr, file_id, path, text)` in `frameio_kib.py`). Add a row to `results.md`. Never before he picks.
12. **After posting:** log the real click rate in `results.md` at about 1,000 impressions and again after a week. Below 4% after 1,000 impressions: start a new round from step 2.

## Hard rules (each from Harry)
- **Always the lab artifact, never "3 options" in chat.** 12 Dec: *"not 3 options - always run the thumbnail artifact"*.
- **Research before making.** 11 Dec: *"are you using our thumbnails/ctr findings to create these thumbnails or just freestylying"*; 14 Dec: *"u used the same two thumbnails for research every time and never changed ur paremeters - terrible thumbnail planning"*.
- **The same depth on every video.** 14 Dec: *"too narrow on those - I want the same level always"*. Required: 400+ niche videos, counts, contact sheets, rotating neighbours, a search page.
- **Many different options, and exact copies.** 12 Dec: *"a tonne of different options ... perfectly copy some of the thumbs pixel by pixel"*.
- **Show every round and why.** 11 Dec: *"I want to see every iteration. I want to see why you're making them."*
- **Ask before Higgsfield.** 11 Dec: *"make amazing in blender with depth and THEN finish in higgs and ALWAYS ask before using"*.
- **No white sticker outline.** 9 Dec: *"I don't like the thick white outlines"*; 12 Dec: *"the quality of the manager, the outline"*. (The Cunha original had one: keep it only in the one faithful copy, marked.)
- **Real face, real kit.** 11 Dec: *"needs to be a real city top"*. Never an AI-made or AI-altered real face in a thumbnail without his yes.
- **Not a screenshot.** 9 Dec: *"nah not just screenshots - create a thumbnail like we usuall ydo"*.
- **Reads top left to bottom right, simple.** 9 Dec: *"remember simple rules, people read from top left to bottom right"*.
- **Name in the title only if the face is in the thumbnail.** 8 Dec: *"does mentioning Mbappe acc the best, if he's not in the thumb"*.
- **Our 3D drawings are tests, not top picks.** 12 Dec: *"no 3d models in thumb"*.
- **Logo:** option D only (RUL-KIB-012), and only where the reference has one.
- **Every long video has a Thumbnails folder** on Frame.io. 11 Dec.

## Where things live
- Builders: `_shared/thumb_feed_make.py` (render from JSON), `_shared/thumb_feed_lab.py` (the lab page), `<video>/thumbs/build.py` (a video's own rounds when it needs extras: rings, underlines, outline copy).
- Several tabs at once: build the new ones as their own lab, then `_shared/thumb_lab_merge.py <out> <the live lab, rebuilt> <new lab> ...`. The live tabs keep
  their pictures; each new tab comes as one file, `packs/<tab>.json`, so a whole round goes up in a handful of files (25 Dec 2026: nine tabs, 12 files).
- Data and images: `.recordings/thumbs/<slug>/` (never in git). Config: `<video>/thumb-feed.json`, `<video>/niche-queries.json`.
- Update rule: when Harry praises or criticises a thumbnail, add a row to `praise-log.md` in the same commit. If the method changes, change this file in that commit too.

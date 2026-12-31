---
name: match-analysis-video
description: The fast match-analysis video for Knowitball - a long YouTube analysis (5-10 min, Harry's facecam + voice, our 3D rebuilds of the key moments) plus a vertical short, out 30-60 min after full time. Load WHENEVER someone says "match analysis", "analysis video after the game", "track the game", "do City v Chelsea", "post-match video", or starts any game-day long video. Method from v54 City 3-3 Chelsea (12 Dec 2026). Read praise-log.md first. NOT the 3D troll meme (viral-ai-short) and NOT a static result card (football-statics).
---

# Match analysis video

**Why (Harry, 12 Dec 2026):** *"during/after the city/chelsea game later i want to upload an anlysis video after 30 mins - 1 hour - pure speed to try and get views but I've seen other people do this soon after games well"*.

**Read first:** `praise-log.md` (here), then `docs/marketing/videos/v54-city-chelsea-live/RUNBOOK.md` (the full runbook: timings, the files Harry sends, the title table by result).
Reference build: `docs/marketing/videos/v54-city-chelsea-live/` (`live.py`, `play3d.py`, `build.py`, `build_short.py`, `telestrate.py`, `buzz.py`, `find_clip.py`, `match.json`).
Tactics look: `v54-city-chelsea-live/research/tactics-visual-style.md`.

## The original videos (what we copy)
Harry, 12 Dec: *"i think those 3 videos are the template - can use blender if needed but real photo's with added on anlysis - I really like the how psg systematically broke down city one aswell"*.
- Football Made Simple, the Alonso video (218k views): `.recordings/ref-fms-alonso/index.md`. Question in the first 8 s, first idea at 0:24. Copy this shape.
- CBS, Barcelona analysis: `.recordings/ref-cbs-barca/index.md` ("pay attention to the left back"; back half on blame).
- Sky Sports, Madrid analysis: `.recordings/ref-sky-madrid/index.md`.
- Never copy the 3D channel at 150 views (`.recordings/ref-tf3d-alonso/`): logo, stats, line-ups, first idea at 1:45.

## The method, step by step
1. **Before kick-off.** Research 10+ single-match analysis videos (title, thumbnail, views, how soon after the game). Plot a title per result (city win / away win / draw / one player decides it) from the RUNBOOK table. Sync line-ups and kits (`live.py --sync`).
2. **During the game.** Run `live.py --watch` in the background. Log every big moment as `moments/mN.json`. Harry sends the minute + one line + a screenshot. Track the buzz on X (`buzz.py`) and find each big moment's clip (`find_clip.py`) for REFERENCE only.
3. **At half time.** Render the moments so far. Draft the first half of the script.
4. **Late in the game.** Bet on the likely result and write the full script and flow then. Update at full time.
5. **Title first, then thumbnails, then script fit.** The title leads with the MANAGER (12 of 12 winners did). Thumbnails go through the thumbnail lab (another skill), never 3 options in chat.
6. **Short first.** Harry records the short's facecam. Short layout: Harry in the top 30-40%, our 3D filling the bottom, vertical.
7. **Long next.** Cold open = a QUESTION on the 3D, then Harry to camera by about 0:07, then moment 1, then the numbers (keep this section long enough), then the rest, verdict (hero + villain), end on a question.
8. **Feedback loop on Frame.io.** Upload each version ON TOP of the last (a version stack). Read comments as they come in. Change only what each comment asks. Write the list of changes per version.
9. **Upload copy** (`youtube-upload-copy` skill) and file it as a Frame.io comment.

## Hard rules (each one was a note Harry had to give)
1. **Never real match footage in the video.** Harry, 12 Dec: *"the facecam build CANT USE REAL FOOTAGE, WE CAN NEVER USE REAL FOOTAGE - USE THE 3D MOEL AND MAKE IT FILL VERTICALLY"*. Stills only, a few seconds, credited. Clips from X are reference for the 3D.
2. **No musical stings or fake transitions.** Harry, 12 Dec (Frame.io, v54 long v3): *"your obssesed with these werid music filled horrible on screen random transitions innit - stop this"*.
3. **Never rebuild the whole video for a note.** Harry, 12 Dec: *"NOOO WHY ARE U REBUILDING THE WHOLE VIDEO THE WHOEL TIME THE HELL"*; *"make sure yo utake all shots into account when changing things (doesn't mean rebuild full concept)"*.
4. **A fixed mistake stays fixed.** Harry, 12 Dec: *"I can't believe you've added back in mistakes from previous edits"*. Keep a fix list; check every old fix before each render.
5. **Every version must show its changes.** Harry, 12 Dec: *"what changes does v4 even have - V5 better be way better"*.
6. **Music from 0:00, with energy.** Harry, 12 Dec: *"add music from the start it's way too quiet"*; *"the music is so chill and boring too, make it more interesting and action like"*.
7. **The hook must not sound written by AI.** Harry, 12 Dec: *"I odn't like the hook - it sounds so AI and isn't that intriguing"*. Run the de-ai check on the script.
8. **A title people click.** Harry, 12 Dec: *"I think your fundamentally missig what make's an ineresting title ... Marseca fixed it at half time is not something people would click on"*. Manager-led, a clash, no score.
9. **The opening must be interesting.** Harry, 12 Dec: *"from 30 seconds on is looking good with the 3d models but im not sure the beginning is interesting enough"*. No line-ups, no logo intro, no score recap.
10. **Stats long enough.** Harry, 12 Dec: *"we need to extend the stats section it's soooo short"*.
11. **Captions checked line by line.** Harry, 12 Dec: *"Serious caption checkover needed over the whole video too"*. Check against what he said, not the script (`caption-check.md`).
12. **Take his full sentences.** Harry, 12 Dec: *"try to take the full sentences before I move onto the next"*.
13. **Kits right, first time.** Check each club's kit on the day from a real picture (`v54-sky` index: Chelsea wore black).
14. **3D men clean, no heavy glow.** Harry, 2 Dec (match-day 3D recreation): *"the post processing, lighting and bloom was way too much"*; *"why is the ref a gaffer, make sure the clothing is right and make sure the backline is right. Also the speed is too slow."*

## Checks before sending
- Stills at 6-8 named seconds, looked at. Captions read against his words.
- The fix list from every earlier version is still fixed.
- Kit colours, score and every number: the feed + a second source.

## The full-time story film (Harry, 31 Dec 2026): the default for every big game
Kit: `docs/marketing/videos/_shared/fulltime/` (`ft.py` explains itself). One story per game from the season's data, voiced and built BEFORE kick-off in "before today" words, with an opening line ready for each result and a gap for the match.
1. Before: research every game of the season (`season_scan.py`), how each goal was scored, managers' words, what is getting views. `games/<g>.json` = words, `games/<g>.py` = shots, `vo.py <g>` = Harry's clone.
2. **Every 3D goal comes from the match report**: `G(..., "R BOX BR")` = right foot, centre of the box, bottom right. Read the report first (own goal? penalty? open play after a free-kick?). Then `FT=<g> python3 ft.py goals` (ball on the penalty spot, boot at the ball) and LOOK at `goalcheck.py`'s sheet.
3. At full time: `games/<g>.today.json` + `games/<g>_today.py`, `bash make.sh <g> <home|away|draw>`, thumbnail (`thumb.py`), Harry's yes, post. Never speech marks round words nobody said.

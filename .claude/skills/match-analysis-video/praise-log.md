# Match analysis praise log

**Update rule.** Harry, 14 Dec 2026: *"make an agent and skill based on the original video and whenever i have praised the output and we can update it - we shld do this for all things we are working on"*.
Whenever Harry praises or criticises a match-analysis video (long, short, or a match-day 3D recap), append it here, newest first, in the SAME commit as the work. If the method changes, change `SKILL.md` in that commit too.
Format: date · PRAISE / CRITICISM / RESULT · his exact words · which output · file or link.

**The original videos:** Football Made Simple's Alonso video (`.recordings/ref-fms-alonso/`), CBS Barcelona (`.recordings/ref-cbs-barca/`), Sky Madrid (`.recordings/ref-sky-madrid/`). Harry, 12 Dec: "i think those 3 videos are the template".

**Status:** one video made (v54 City 3-3 Chelsea, code 007). Result: 700 views, 2.5% click rate. Partly proven: the 3D middle and the fast Frame.io loop were praised; the first version of the opening, music and title were not.

## Entries (newest first)

| Date | Kind | Harry's exact words | Output | File / link |
|---|---|---|---|---|
| 31 Dec | CRITICISM | "tbh the rashy one was missing 3d animations like the tactics and goals more so I think too" | Every goal, assist or big chance the voice names gets a 3D rebuild from the match report, and every tactical claim gets a 3D pitch move. Photos and cut-outs are for the people, not for the football. To add shots to an approved film: `seg87.py` + joins measured in the film, rejoined by frame count, never by time. | `docs/marketing/videos/v87-rashford-756/long/` |
| 31 Dec | PRAISE | "rashford vid confirmed" | Version 2: the pundits speak, cut-outs, a background per person. | same |
| 31 Dec | CRITICISM | "voice glitch at 9" · "audio glitch again" · "weird aidio glitch on amorim" · "captions don’t start until they should" · "re check captions, missing words" | The voice tool's own word times are wrong by up to a second, so cuts clipped words and captions ran early. `_shared/align.py` measures the real times; run its `check`, and compare the captions with the words said. | `docs/marketing/videos/v87-rashford-756/long/` |
| 31 Dec | CRITICISM | "the cuts seem a bit flatter on this vid, not as many cutouts relevant, same backgrounds consistently, feels rushed" | `look2.py`: a different background per person and club, the man being talked about cut out over it, both moving, 54 shots in 4:24. | `docs/marketing/videos/v87-rashford-756/long/` |
| 31 Dec | CRITICISM | "when mentioning the celebs try and recreate their voice (not perfectly) we also need to add roy keanes rant and turnaround on him" | Real quotes, word for word, read by STOCK voices with the right accent, never a copy of the real man, labelled "His real words, read by an AI voice". | `docs/marketing/videos/v87-rashford-756/long/` |
| 31 Dec | CRITICISM | "also think the verdict should have some question marks maybe on the top bar" | Chapter is "THE VERDICT???" | `docs/marketing/videos/v87-rashford-756/long/` |
| 31 Dec | CRITICISM | "nice just double check on the goals/3d recreations when making sometimes smth like the ball not veing on the pen spot happened" | The six full-time films (long 031 to 036). Every goal is now placed from the official match report (foot, zone, corner), measured with `ft.py goals` and looked at with `goalcheck.py` (strike, flight, net). The check also found an own goal drawn as a normal goal and a free-kick that was open play. | `docs/marketing/videos/_shared/fulltime/` |
| 31 Dec | RULE | "from now on I want to do vids like the poch one today for every prem game/ big game internationally too ... getting a vid like this out at full time ensures that we get views" · "remember to do research like you did for poch for each and take into account previous performers" | A story film per big game, built before kick-off with a gap for the match | same |
| 13 Dec | RESULT | "Xabi video has 700 views but only 2.5% ctr again consistently this is happening (same ctr as dele and Haaland)" | v54 long | `v54-city-chelsea-live/` |
| 12 Dec | CRITICISM | "the music is so chill and boring too, make it more interesting and action like" | v54 long v5 | `v54-city-chelsea-live/build.py` |
| 12 Dec | CRITICISM | "I can't believe you've added back in mistakes from previous edits" | v54 long v5 | `v54-city-chelsea-live/build.py` |
| 12 Dec | CRITICISM | "add music from the start it's way too quiet if it's there" | v54 long | `v54-city-chelsea-live/build.py` |
| 12 Dec | CRITICISM | "what changes does v4 even have - V5 better be way better" | v54 long v4 | Frame.io stack |
| 12 Dec | PRAISE | "we are moving way faster btw! leaving comments again" | the Frame.io comment loop | `_shared/frameio_kib.py` |
| 12 Dec | CRITICISM | "Serious caption checkover needed over the whole video too howveer u did it was wrong alot" | v54 long | `v54-city-chelsea-live/caption-check.md` |
| 12 Dec | CRITICISM | "make sure yo utake all shots into account when changing things (doesn't mean rebuild full concept)" | v54 long | RUNBOOK |
| 12 Dec | CRITICISM | "NOOO WHY ARE U REBUILDING THE WHOLE VIDEO THE WHOEL TIME THE HELL" | v54 long | RUNBOOK |
| 12 Dec | CRITICISM (Frame.io) | "your obssesed with these werid music filled horrible on screen random transitions innit - stop this" | v54 long v3 | RUNBOOK HARD RULE |
| 12 Dec | CRITICISM | "we need to extend the stats section it's soooo short" | v54 long | `v54-city-chelsea-live/script-v6.md` |
| 12 Dec | CRITICISM | "I odn't like the hook - it sounds so AI and isn't that intriguing" | v54 long script | `v54-city-chelsea-live/script-v5.md` |
| 12 Dec | CRITICISM | "the facecam build CANT USE REAL FOOTAGE, WE CAN NEVER USE REAL FOOTAGE - USE THE 3D MOEL AND MAKE IT FILL VERTICALLY" | v54 short | `v54-city-chelsea-live/build_short.py` |
| 12 Dec | PRAISE | "Okay we have the title" | v54 title | `v54-city-chelsea-live/RUNBOOK.md` |
| 12 Dec | CRITICISM | "I think your fundamentally missig what make's an ineresting title ... Marseca fixed it at half time is not something people would click on" | v54 title ideas | RUNBOOK title table |
| 12 Dec | PRAISE (reference) | "i think those 3 videos are the template - can use blender if needed but real photo's with added on anlysis - I really like the how psg systematically broke down city one aswell" | reference set | `.recordings/ref-fms-alonso/` |
| 12 Dec | PRAISE + CRITICISM | "from 30 seconds on is looking good with the 3d models but im not sure the beginning is interesting enough" | v54 template draft | `v54-city-chelsea-live/play3d.py` |
| 12 Dec | CRITICISM | "you've definitely pasted the wrong video for city chelsea long its 57 seconds this is a 5-10 min vid" | v54 long draft | RUNBOOK "Length" |
| 8 Dec | CRITICISM | "what is this generator type noise? remove it" | v40 Bayern v Slavia recap | `v40-bayern-slavia/` |
| 8 Dec | RESULT | "that one only did 9k" (asked what else the template could do) | v40 Bayern v Slavia | `v40-bayern-slavia/` |
| 2 Dec | CRITICISM | "why is the ref a gaffer, make sure the clothing is right and make sure the backline is right. Also the speed is too slow." | United v Newcastle 3D goals | `matchday-2026-12-02/` |
| 2 Dec | CRITICISM | "the post processing, lighting and bloom was way too much on the 3d recreation one" / "lines/outlines still a bit weird and not perfectly fitting" | United v Newcastle 3D goals | `matchday-2026-12-02/` |

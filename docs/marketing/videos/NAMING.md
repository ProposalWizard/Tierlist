# Video codes, file names and folders (Harry, 9 and 14 Dec 2026) - READ BEFORE NAMING OR FILING ANY VIDEO

## Since 25 Dec 2026 the content hub hands out the numbers
https://hub.knowitball.workers.dev holds every video with its number, and it is the one place that gives a new one (shorts, long videos
and statics each count for themselves).
- **Your chat has the hub's tools** (`today`, `find`, `save_video`, `upload` ...): make a new video there first, and use the number it gives.
  Put the finished file there too: `upload` gives you the command.
- **Your chat doesn't have them:** take the next free number as before, and tell Harry or Mikey in one line that the video still has to go
  into the hub under that number.
- What was in the lists on 25 Dec is in the hub already: shorts 001 to 217, long videos 001 to 026. A series is a field of its own there,
  so long 022, 023 and 024 (three series of shorts) are not used for videos.

## The rules (14 Dec 2026, they replace anything below that disagrees)
1. **Every single video gets its own 3-digit code, in the order it was made.** Even videos of the same idea or series (every last-to-win
   video has its own code). Harry: "EVERY single video gets its own code - in chronological order of creation".
2. **Shorts and long form count separately.** Shorts: `docs/marketing/videos/short-codes.json` (001 = The Haaland Paradox short ...).
   Long form: the register at the bottom of this file. The folder says which one it is.
3. **A new video takes the next free number. A new version never takes a number:** it keeps the code, its v goes up, and it goes ON TOP of
   the old file in Frame.io (a version stack) - never a new file beside it, never a new folder.
4. **File name: `<code> - <Title> - v<n>.<ext>`**, e.g. `024 - Premier League Winner - v1.mp4`. Plain title, no "Short"/"Long", no "9x16",
   no hook names, no build folder names (v56...), no FINAL/READY/POSTED, no times. Harry: "the naming convention sucks ... too confusing".
5. **Platform only when it is platform-specific:** `... - v1 - FB.mp4` (FB, IG, TT, YT). Most go everywhere; add it only when Harry says.
6. **Covers live in the video's comments** (a "COVER" comment with the image attached: `frameio_kib.py` `attach()`), never as a file beside it.
   The caption is a "CAPTION:" comment.
7. **Folders, Short Form:** `Short Form/Bank/<series>/` = made, not live; `Short Form/Archive/<series>/` = live. A series keeps its own
   sub-folders when it moves (Last To Win/<Competition>/). Series, not one folder per video: "Roblox AI Animations" (The Keeper Town +
   The Match Never Ends), "Last To Win" (per competition inside), "Races", "Secretly The Best", "Squad Value", "The Maze". No "Not used".
8. **Upload Schedule:** one, top-level. `Upload Schedule/Monday 14th December 2026/{Long Form (YouTube), Short Form, Statics}/`;
   if a type has several posts that day: `Slot 1 - Morning`, `Slot 2 - Afternoon`, `Slot 3 - Evening` inside it. Only the FINAL version
   goes in the schedule (a copy of the video, same name).

## Older notes (9 Dec)

Harry: "instead of calling it Haaland Short B, just call it what the video is named. And then the clock hook is a type of hook. So we need to have a naming convention across everything ... give each video a code ... three digit codes ... 001."

## The code
- Every video (one idea) gets a 3-digit code, from 001, in the order we start them. The short and the long of one idea share the code.
- The register below is the one home for codes. Take the next free number; never reuse one.
- The old build folders (v42, v43 ...) stay as they are; the register maps code to folder.

## The file name (Frame.io, uploads, every render)
`<code> - <video title> - <Short|Long> - <hook type> - v<n> - <ratio>`
e.g. `001 - The Haaland Paradox - Short - Clock hook - v3 - 9x16.mp4`
- Hook types: **Clock hook** ("... explained in N seconds" with a countdown), **Question hook** (a curiosity question). New hook types get a name here first.
- A long video with no hook test leaves the hook part out: `002 - What If You Were Born as Cristiano Ronaldo - Long - v1 - 16x9.mp4`.
- Frame.io folders: `<week folder>/<code> <short title>/Short|Long`.
- **v<n> = the edit number of THAT video** (Harry, 14 Dec 2026): a new edit goes on top of the old file in Frame.io as a new version
  (a version stack), never a new folder or a new file beside it.
- **Platform-made versions** (Harry, 14 Dec: "each engagement one has to be modified by platform so have that in the naming
  convention"): the platform goes after Short/Long: `<code> - <title> - Short - <IG|FB|TT|YT> - v<n> - 9x16.mp4`, e.g.
  `006 - Our Followers - The Last To Stay Wins - Short - IG - v1 - 9x16.mp4`. A video that is the same everywhere has no platform part.
- **Short Form on Frame.io:** `Short Form/Bank/<series>/` = made, not live yet; `Short Form/Archive/<series>/` = gone live (the same
  series folder it came from). Series, not one folder per video: e.g. "Roblox AI Animations" (The match never ends + The keeper
  town), "Last To Win" (every last-to-stay video, code 006). Each video's cover is attached to a "COVER" comment on the video; the
  caption is a "CAPTION:" comment. No "Not used" folder.

## Register
| Code | Video title | Build folder | Short | Long |
|---|---|---|---|---|
| 001 | The Haaland Paradox (was "Why Haaland Barely Touches the Ball", renamed by Harry 9 Dec) | v43-haaland-touches | yes | yes |
| 002 | What If You Were Born as Cristiano Ronaldo | v42-born-ronaldo | not yet | yes |
| 003 | Champions League All-Time Top Scorers Race | v44-ucl-scorers-race | yes | no |
| 005 | Dele Alli 2016-17 | v50-dele | yes | yes |
| 006 | Last To Win series (was "PL Last To Stay"): every "the last to stay ..." video, any competition or stake | v51-last-to-stay-pl, v57-last-to-stay-relegated, docs/marketing/last-to-win | yes | no |
| 007 | City 3-3 Chelsea | v54-city-chelsea-live | yes | yes |
| 008 | The Slip Part 2 (Why Is Bellingham Always On The Floor?) | v55-slip-part2 | not yet | yes |
| 009 | The Mbappe Chop | v56-mbappe-chop | not yet | yes |
| 010 | Raphinha Top Goalscorer In Europe | v32-raphinha-explainer | yes | yes |
| 011 | Secretly The Best (Gyokeres) (was 002 on its file, a clash; renamed 14 Dec) | v48-secretly-best | yes | no |
| 012 | The Keeper Town (Roblox AI Animations series; was 003 on its file) | v46-keeper-town | yes | no |
| 013 | The Match Never Ends (Roblox AI Animations series; was 004 on its file) | v47-match-never-ends | yes | no |
| 014 | Champions League Imperialism | ucl-imperialism | not yet | yes |
| 015 | Premier League Past & Present Imperialism | pl-past-present-imperialism | not yet | yes |
| 016 | ChatGPT vs Claude Make Football Manager 27 | v77-gpt-vs-claude-fm27 | not yet | yes |
| 017 | I Made ChatGPT Play Football Against Claude | v78-ai-trains-football | not yet | yes |
| 018 | I Gave Claude and ChatGPT the Man United Job | v79-ai-saves-man-united | not yet | yes |
| 019 | ChatGPT vs Claude: Who Makes the Better Football Advert? | v80-ai-football-ad | not yet | yes |
| 020 | One on ones with Mikey (working name until it is filmed) | v64 | not yet | yes |
| 021 | I'm Making My Own Football Game (I Can't Code) | v66-series-ep0-trailer | not yet | yes |
| 022 | How We Made The Game series (devlog shorts, one bug each) | v81-devlog-shorts | yes | no |
| 023 | 3D Shorts series: every short in the 240 list (true stories, why and how, what if, block world, could they, no words), all with this code and their own title | tools/shorts3d | yes | no |
| 024 | Our weekly football cartoon (442oons style, no name yet): every episode, each with its own title | v84-gaffers-arms, tools/shorts3d/episodes/t0* | yes | no |
| 025 | How Does A Saudi Takeover Fix Man United? (out since 7 Dec, had no code) | v33-utd-saudi | no | yes |
| 026 | Why Does Cunha Fall When He Shoots? (out since 7 Dec, had no code) | v31-cunha-slip | no | yes |


Codes 005-010 written down 14 Dec 2026 from the names already on Frame.io. 004 is not in this register: check before reusing it (a short-form file uses 004).
Frame.io folders, from 14 Dec 2026: `YouTube Long Form/<Yet to upload|Archive (uploaded)>/<code> <title>/Long|Short|Thumbnails`. vN is only the edit version inside a file name; a new version goes on top of the old file (version stack), never into a new folder.

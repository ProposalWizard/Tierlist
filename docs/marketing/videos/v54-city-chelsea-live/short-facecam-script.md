> **Build it (from the repo root).** Guide voice now: `python3 docs/marketing/videos/v54-city-chelsea-live/build_short.py`.
> With Harry's recording: `python3 docs/marketing/videos/v54-city-chelsea-live/build_short.py --face /path/to/harry.mp4`.
> That one command transcribes his audio (faster_whisper), matches his words to the 9 lines below and re-times every beat, caption, goal and score change.
> Output: `.recordings/v54-live/short/v54_facecam_short.mp4` + `_sheet.jpg`. Media stays in `.recordings/` and never goes in git.

# v54 short: facecam highlights (Harry on top, the match underneath)
Layout: 1080x1920. Harry's facecam fills the top 35% (0-672 px). Underneath are the real clips with a score bug and captions. Credit line: "Broadcast footage, for analysis".
About 150 words, about 55 s at Harry's pace.

| # | Harry says | Bottom panel | Clip |
|---|---|---|---|
| 1 | City had sixty-eight per cent of the ball tonight, and they still drew 3-3 with Chelsea. Here's how. | big "68%" then "3-3" over a pitch still | still |
| 2 | Twenty minutes in, Palmer stands on Donnarumma at a free kick, the keeper can't get to it, and Colwill sweeps in the second ball. 0-1. | Colwill goal, Palmer ringed | m1 source clip |
| 3 | At half time Maresca brings on Ndiaye. Seven minutes later Doku beats Palestra, Colwill's watching the ball, and Haaland scores. 1-1. | Haaland goal | clip1 |
| 4 | Ten minutes after that, the sub scores. Ndiaye at the back post. 2-1. | Ndiaye goal | clip6 |
| 5 | Then Chelsea go fifty-four minutes without a shot on target, and score twice in four minutes. Rogers at the near post from a corner. | Rogers goal | clip7 |
| 6 | Then Palmer, out of a pile of bodies, and VAR takes forever to give it. 2-3. | Palmer goal + "VAR CHECK" card | clip8 |
| 7 | Six minutes later a ball across the box comes off Martínez, then off Colwill, and into his own net. 3-3. | own goal | clip9 / clip10 |
| 8 | And in the hundredth minute Haaland has the winner on his left foot, and puts it wide. | the miss, behind the goal | clip12 (clip11 for the build-up) |
| 9 | Chelsea had three shots on target all night, and all three went in. Full breakdown on my channel. | "3 SHOTS. 3 GOALS." end card | still |

Martínez's 90+5' save is left out until we have the clip. To add it, put this line before row 8: "Martínez keeps it level with a save down to his left."

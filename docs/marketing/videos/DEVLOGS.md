> **FRAMING REPLACED 25 Dec 2026 (RUL-KIB-022).** Do not film or post from this. Facts and builds still hold; the plan is `docs/marketing/videos/DEVLOG-SERIES.md`.

# Devlogs: how Knowitball makes them

**Harry, 25 Dec 2026:** *"Devlogs need full videos too - but shorts are good too - we need to manufacture in cohesion with the full knowitball repo and patch notes to make versions of the game to put into devlogs with patch notes too - this should be last after all other tasks"*

So a devlog is made from three real things, never from memory:

1. **The patch notes** (`lib/patchNotesData.ts`, `patch-notes/pages/`): what was broken, why, what we changed, and the number.
2. **The old version of the game**, run again from the project's history and filmed. Every version is still saved.
3. **The game today**, filmed at the same moment, so the viewer sees before and after side by side.

## Two sizes
| | Full video | Short |
|---|---|---|
| Length | 6 to 9 minutes, 16:9 | About 40 seconds, 9:16 |
| Built on | 3 or 4 patch notes that tell one story | One patch note |
| Harry | Talks to camera, reads, plays one match live | Reads nine lines |
| First one | Episode 1, `v66-series-ep0-trailer/`, Tue 12 Jan | `v81-devlog-shorts/`, from Sat 26 Dec |
| Next | Planned when every other video on the list is done | Eleven more written: `v81-devlog-shorts/next-ten.md` |

## What already works
- Running an old version and filming it frame by frame: `v66-series-ep0-trailer/old-builds.md` and `scripts/marketing/old-builds/`. Done for 21 March, 30 June, 22 July and 24 July.
- Putting ONE old bug back into a copy of today's game, marked ILLUSTRATION on screen: `v81-devlog-shorts/build/film/README.md`.
- Dropping Harry's voice into a finished picture: `v81-devlog-shorts/build/take.py`.

## Rules
- Never say a fix is live unless it is switched on for players (RUL-KIB-004).
- An old version that runs is shown as itself. A bug we had to put back by hand carries ILLUSTRATION.
- **An old date only ever goes on the real old version.** Harry, 25 Dec 2026, on the first three shorts: *"those devlog shorts look nothing like the game - is that definetely what it looked like right? I wasn't on the first few days"*. They were today's graphics with the old bug put back, tagged with a September or October date. Today's sprites came in on 3 October, the 3D awards room on 22 October, the other players in Goalie Mode on 22 September. Check the LOOK of the date, not only the fault. If a shot has to be made in today's game, its tag says "TODAY'S GAME, old bug switched on" and carries no old date.
- **Harry was not there for the first versions**, so Harry never says "I" about building them. Say "we", or let Mikey tell it (Mikey's account merged every change from 22 July to the end of August).
- Show enough of the screen that a player knows it is our game before pushing in.
- No club badges or player photos in the shorts (RUL-KIB-003).
- Open on the game, not on the story, and show then and now inside 30 seconds (from the GAFFER devlogs Harry sent).

## To build, when it is this job's turn (last on the list, Harry's order)
1. One command: give it a patch note number or a date, it finds that version, runs it and films it.
2. The list of full episodes, each on 3 or 4 patch notes, with the before and after shot for each.
3. Episode 2, built all the way, starting from the worst thing Harry finds in Episode 1's live match.
4. Shorts cut from the same footage.

# How the game was filmed

The real game was never changed. All of this ran in a throwaway copy in `/dev/shm/v81`, deleted afterwards.

1. Copy the repo (without `node_modules`, `.next`, `.git`, `docs`) and link `node_modules`.
2. In the copy only: apply `copy-changes.diff`, and save `v81-page.tsx.txt` as `app/v81/page.tsx`.
3. Start the dev server once on port 3182, open `/v81?scene=mate`, `goalie` and `night` so all three get built, save the page and `/_next/static` into `static/`, then stop it. It needs about 3 GB of memory. `serve.py` serves the saved page with about 30 MB.
4. `film_all.sh` films every clip and puts them in the footage folder. The page's clock is stepped by hand, so each picture is exact however slow the machine is: 30 pictures a second while aiming, 60 after the kick.
5. Short 2 is the game's 3D awards room (`film3d.mjs`, `a_night3d.mjs`). It needs `saved-page-patches.py` run once on the saved page, because each picture takes 1 to 5 seconds to draw here, and `saves.py` for the two saves. The night's own clock is set by hand, one picture at a time, so it still plays smoothly.

## What the copy changes, and why
| File | Change | Why |
|---|---|---|
| `lib/star/canvasEngine.ts` | The rule that moves a team-mate out of your shot returns early | **Old bug, note 0.3.** Only with `?bug=1` |
| `components/star/GoalieMode.tsx` | The grass starts 5 cm from the camera again | **Old bug, note 0.2.** Only with `?bug=1` |
| `lib/star/leagueSquads.ts` | A spare man takes the slot's name again | **Old bug, note 0.37.** Only used by the season test |
| `GoalieMode.tsx`, `CanvasMatch.tsx` | Draws up to 8 times sharper | The game stops at 2. Same picture, more dots |
| `GoalieMode.tsx` | Fixed shot order; the picture is 9:16 and the pills on top are hidden | So before and now get the same three shots |
| `SeasonAwardsNight.tsx` | No club badges, no faces: the game's own grey silhouette | RUL-KIB-003 |
| Awards room, saved page only | Waits longer before giving up on 3D; draws at full video sharpness; draws only the pictures we keep; its clock can be set by hand | So a slow machine can film it. Same room, same walk, same camera |
| Awards room, style only | The two skip buttons, the season label and the dots are hidden | They sit under the app's own buttons |

## How the "before" clips were set up
- **Short 1.** Today's chance builder never puts him in the way, so in the before clips he was put back in the lane by hand (`mx`, `my`) with the moving rule off. The aim, power, strike point and seed are the same in both main clips. That is why they carry **ILLUSTRATION, old bug put back**.
- **Short 3.** One number was put back. Both clips are the same shots, picture for picture (checked: the strike and the save fall on the same frame numbers in both).
- **Short 2.** The 24-goal season could not be made to happen again. With the old label rule back on, he scored 1 to 5 goals in 25 simulated seasons and never won. So the winner on that screen was typed in from the patch note, and it carries **ILLUSTRATION**. The "now" result (Igor Thiago, 22) is a real simulated season with today's game (`sim.mts.txt`, seed 7).
- **Short 2, the two men's looks.** The game gives every winner from another club a random skin and hair (`lib/star/awardsNight3d.ts`, the `dressPerson3d` call for other clubs). Our first take had a blond Igor Thiago. The look depends on the save's start year and season, so both clips use a save that starts in 2026, season 4, where the game itself draws both men about right (`looks.py` lists others, `saves.py` writes the saves). That is why the season label is hidden: the season we played was season 1.
- **Short 2, the list.** The nominees are the game's own screen from the same night, 1.85 seconds before he stands up, with the words at the bottom hidden (`NOWORDS=1`): his name is not on them yet.

Today's game also calls a ball that hits a team-mate a pass, not a block. The picture is the same: the shot never gets there.

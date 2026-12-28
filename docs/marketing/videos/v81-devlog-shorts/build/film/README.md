# How the game was filmed

## The real old versions (25 Dec, the way it is done now)
Harry: *"those devlog shorts look nothing like the game"*. The first cuts put an old bug back into today's graphics. Now every BEFORE shot is **the game exactly as it was saved on that day, started again and filmed**. Its tag is BEFORE, the true date, and "that version, run again".

| Short | Version | Why that one | What is on film |
|---|---|---|---|
| 1 | `15fd6a297`, 21 Sep 2026 11:27 UTC | the last one before team-mates were moved out of a long shot (note 0.3) | Three long shots that version dealt itself, each stopped by his own man. The old game flashes PASS over it |
| 2 | `b08c900ef`, 8 Oct 2026 02:44 UTC | the last one before the Golden Boot fix (note 0.37, commit `187ceb6f7`) | Its season awards screen, after a season it played by itself. Khusanov really wins it, on 24 |
| 3 | `4f3ce12de`, 21 Sep 2026 20:12 UTC | the last one before the goalkeeper mode got its grass (note 0.2) | The whole goalkeeper mode, start button included |
| NOW, 1 and 3 | today, 25 Dec 2026 | | A long shot from about the same place that goes in, and the very same shot at the goalkeeper |

`film_real.sh` has every clip with the settings used. Each version runs from a throwaway copy in `/dev/shm/old`, never the live game, one at a time. (The commands were each run on their own on 25 Dec; the whole file has not been run in one go.)

`old_film.sh` writes the clip to the footage folder as soon as it is filmed. It is finished when the clip's `.txt` is there. What the game dealt is in that `.txt`, the frame numbers are in its `.json`. If a clip is filmed again under the same name, delete its folder in `/dev/shm/v81r` first, or the short keeps the old pictures.

**What the copies change:** listed at the top of `old_copy.py`. Nothing in them moves a player, a ball or a rule. In today's game the filmer asks for the kind of chance (a long shot, picture number 937); today's own chance maker then places everybody.

**Short 1.** MEASURED: that version puts a team-mate in the line in 34.3% of its long shots (137 of 400), the note says 34.4%. In the chances its own match dealt it was 59.7%. Today: 0 of 1,499. Nobody was placed by hand.

**Short 2.** `real_squads.mts.txt` fetches the squads from that version's own server, `real_season.mts.txt` plays whole careers with that version's own code. Run both inside the copy. MEASURED: Khusanov, for Man City, won the Golden Boot in 63 of 2,098 seasons, never in the first four. The one on film is career 66, season 6, my club Hull City: picked by us because he has exactly 24, the number in our note. At least seven of the 63 were on 24; this is the one that came earliest in a career. My own player's results in it are made up by the script, everybody else's are the game's. **We took the faces out.** That version put its own invented faces on this screen. They look like photos, so "That's Khusanov" sat beside a stranger. Every man now has the game's own grey silhouette. Nothing else on that screen was changed.
```
npx tsx real_season.mts 0 66 1 out.json 6
```

**Short 3.** MEASURED: the first shot is the same in both games: aimed 1.62 m left and 10 cm up, struck on frame 130, saved on frame 168.

**The caption check.** `python3 ../make.py s1 check` looks at every other picture: is our caption, day chip or tag on the game's own words, or a tag on a player? It also runs on every render and says so in the last line. It does not know goalkeepers.

## Today's awards night, short 2
Still the first way, below: today's 3D room, filmed picture by picture. No old bug is in it.

---

## The first way (cuts v1). Kept only for today's awards night and as a record
The before clips made this way (`s1-before`, `s2-before`, `s2-list`, `s3-before`) are **not used any more**. Never put an old date on them.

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

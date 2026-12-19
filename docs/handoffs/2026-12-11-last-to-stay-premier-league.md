# Handoff: "The last to stay wins the Premier League" (v51), a copy of the UCL video

## For
Harry's next chat (marketing, branch Harry).

## The goal in one line
Harry, 11 Dec 2026: *"make the champions league last to win vid exactly but with premier league"*.
The video to copy is v35 "The last to stay wins the Champions League", in its LAST state, with Premier League clubs.

## Where it stands
| What | State |
|---|---|
| v35 UCL build (`docs/marketing/videos/v35-last-to-stay-ucl/build.py`) | Done, on branch Harry. Read `script.md` there: every update is Harry's note + what changed |
| v25 "last to stay wins the Premier League" (5 Dec) | Exists, OLD engine: kit-colour balls, no badges, a spinning goal. NOT the one to copy |
| v51 Premier League version | Not started |

## The v35 final state to copy exactly (all from v35 `script.md`, last updates)
- One fixed 32° gap, never widening. HARD sides: a badge only leaves through the gap (`check_phase.py` = 0 overlaps).
- 112 px badges, ring radius 495, line 14 px, start on a seeded hex grid, gravity 800, top speed capped.
- Sound: NO music. Sound effects from `mix_sfx` only (marimba note per club, wood ticks, pop + rising bell per exit, thump + chord on the last two, bell run for the winner, the cheer + confetti). About -15.8 LUFS.
- Winner card holds 2.8 s ("the last 5 seconds is too long"); everything on it is in by 1.5 s.
- Big clubs cast in the top 6 (same run, badges moved only). Caption must not say or imply it is random.
- Fair: set the rules first, try seeds in order, take the first in the 30-38 s range. Never pick the winner.
- Knowitball logo as on v35 (commit 76997d26e).

## What changes for the Premier League
1. **Clubs:** the 20 in `PREMIER_LEAGUE_CLUBS` (`lib/star/clubs.ts:18`), short names from `CLUB_SHORT_NAMES` ("Man United", "Spurs", "Forest").
2. **Badges:** v35 reads `.recordings/v35/badges/<ESPN id>.png` (ESPN public logo images). Fetch the 20 PL ids the same way into `.recordings/v51/badges/`. Coventry, Ipswich and Hull may be missing: check all 20 load.
3. **Look:** v35's final look is the Champions League one (blue, starball, stars). The PL needs its own: purple lit behind the ring into near-black, the PL colours on the text (white titles, cyan/green accent, pink-red OUT). The reference reel was the PL one with a purple background (v35 `script.md`, first section). No PL lion logo; text only, or our own mark.
4. **Trophy:** v35 uses `.recordings/v35/trophy.png`. Find a Premier League trophy image the same way (background removed), keep it in `.recordings/v51/` only.
5. **Text:** "THE LAST TO STAY / WINS THE PREMIER LEAGUE", "N CLUBS LEFT", "WIN THE PREMIER LEAGUE!".
6. **Big six to cast:** Arsenal, Liverpool, Man City, Man United, Chelsea, Spurs (order = seeded shuffle).

## Open questions (recommended answer)
- 20 clubs instead of 36: keep 112 px badges (the ring looks emptier) or go bigger? **Recommend: keep the size and test both seeds' length**; the reference had 20 clubs at ~100 px (doubled).
- Same 30-38 s range? With 20 clubs the run is shorter. **Recommend 28-36 s**, and ask Harry before locking.

## Next steps
1. `cp -r docs/marketing/videos/v35-last-to-stay-ucl docs/marketing/videos/v51-last-to-stay-pl`; change `WK` to `.recordings/v51`.
2. Swap `CLUBS`, `BIG`, the text and the look; fetch the 20 badges and the trophy.
3. `python3 build.py --scan 1 40`, take the first seed in range; `--seed N --cast`.
4. `python3 check_phase.py N` (0 overlaps), then stills at 0 s, 10 s, the last 3, the winner card.
5. Render, check -15 to -14 LUFS, cover (`cover.py`), upload to Frame.io, send Harry the file + title, caption, pinned comment (copy v35's).
6. Board card in `marketing/board.json` (skill `video-board`). Commit code only, never the mp4.

## Thumbnail (Mikey, 19 Dec 2026: thumbnails must match the earlier ones of the same kind)
- Squad value: the cover from `mikey_v3.py --cover` with the 22 value boxes blurred by `tools/video-render/batch/squadvalue/blur_thumb.py <cover.png> <out.jpg>` (Mikey: "always do it like the previous one where the numbers are blurred"). Look at the older Squad value cards on the board first.
- Last to stay / last to win: the thumbnail script in the newest video folder (`docs/marketing/videos/v58-last-to-stay-relegated/thumb.py`; older folders have `cover.py`). Copy it, change only the text.
- Never design a new look. Race, transfer and trophy styles are in `docs/handoffs/2026-12-19-race-videos.md`.

## Watch out for
- No patch notes or extra tests unless asked. Media and badges stay in `.recordings/`, never git.
- Disk is tight (about 1.7 GB free): delete frames after render.
- Before every commit: `git checkout -- tsconfig.json lib/star/three3d/assetVersions.ts lib/teamRoom/brainBundle.json`.
- Never tell Harry to git pull; paste or link.

## Still running
Nothing.

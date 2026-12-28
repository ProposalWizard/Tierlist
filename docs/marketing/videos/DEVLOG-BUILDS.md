# Devlog builds: which old version to film for each episode

Checked 25 Dec 2026, for the plan in `DEVLOG-SERIES.md` (episodes 3, 5, 6, 7, 8, 9).
All six builds start and run. Nothing filmed yet. Each was played by a script on a
phone-size screen (390 x 844) with a made-up player, Jack Miles, 19, striker, Brentford.

Sheet of every still: `.recordings/devlog-series/builds/ALL-BUILDS-SHEET.jpg` (not in git).

| Ep | Commit | Date | Starts | Played, start to finish | Broken or odd | Real player photos |
|---|---|---|---|---|---|---|
| 3 | `54cdbe01d` | 19 Sep 2026 | Yes | Two full matches and back to Home; flat garden (3 pages); boss meeting card game; new-career set-up | One match said 0-1 at full time, then 1-1 on the stats page (once in two) | Yes, team sheets and garden bench |
| 5 | `a70178116` | 28 Sep 2026 | Yes | One full match from the bench (on at 53'); training screen with 30 levels; one trial penalty with run-up, saved | Open SCORES drawer covers the FULL TIME button. "DEV: SKIP" bar shows in the trial | Yes, team sheets |
| 6 | `25f5c45fd` | 5 Oct 2026 | Yes | One full match; 3D signing to "Welcome to"; walked the 3D garden; opened the 3D shop from the career | Picture gap on the manager's shirt edge. About 7 pictures a second here (this machine has no graphics card) | Not proven: picture requests were blocked, assume yes |
| 7 | `b9916b0b7` | 7 Oct 2026 | Yes | Two full matches; a one-on-one saved with the full-length keeper dive | None seen. Looks nearly the same as episode 6 | Yes, in the feed (Player of the Month card) |
| 8 | `c2247410e` | 19 Oct 2026 | Yes | One full match, 2 goals; highlights post in the feed; goal replay; England call-up; first part of Croatia v England (1-1, one assist) | International not played to full time: the script stuck on one aim, not proven to be a game fault | Code says off; not checked on screen |
| 9 | `70063d2d7` | 21 Nov 2026 | Yes | One full match; diving header (saved); bicycle kick; free kick over a wall (deflected); phone; own flat | None seen. Coach pop-ups hold back Training, Phone and house until drills are done | Code says off, but the game still asked for 50 pictures; check before filming |

## Notes for filming

- **Photos.** I blocked player photos in every still. Block them again when filming 3, 5, 6 and 7.
- **Club badges.** 3, 5 and 6 show the real badges. 7, 8 and 9 show our drawn ones.
- **Episode 7 looks like 6.** What is new is the keeper. Film close on his dives.
- **Episode 8 has a 3D match view.** The "2D" button at the top of the match switches it. It looks unlike every other build.
- **Test pages.** 6: signing and garden stills. 9: header, bicycle kick and free kick. The rest is from the career itself.
- **Faked for speed.** Player skills, money and, in 8, the weeks before the call-up and the England manager's 95 rating. Do not present these as earned.
- **Headers in a match (9).** The header was forced on `/star-aerials-dev`; none came up in the one match played.

## Test pages used

- 6: `/star-3d-area-dev/signing`, `/star-garden3d-dev`, `/star-shop3d-dev`
- 8: `/star-goal-clips-dev` (replays from four styles), `/star-intl-dev`
- 9: `/star-aerials-dev`, `/star-goal-clips-dev` (free kick), `/star-home3d-dev`

## Run one again

Scripts: `.recordings/devlog-series/tools/` (not in git). Copy them to `/dev/shm/devlog`, then
`./up.sh <commit>` starts that version on port 3191 with the save loaded, and `./down.sh` stops
and removes it. One at a time. A blank "Loading career" on first load goes after a reload.

## Not checked

Sound. Whole seasons. The trial to the end. The manager talk in 3. All leagues in 8.

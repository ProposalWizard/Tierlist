# City v Chelsea fast analysis: match-day runbook (12 Dec 2026, KO 17:30 UK)

Goal (Harry): "upload an analysis video after 30 mins - 1 hour - pure speed". Short first (~FT+20), long at ~FT+45.

## What Harry sends (drop in chat, any format)
| When | What | Saved as |
|---|---|---|
| During the game | Each big moment: the minute + one line ("38' Haaland free at back post, Colwill lost him") + a TV screenshot | `still_m1.jpg`, `still_m2.jpg`, ... |
| Full time | Your reaction to camera, 15-40 s (score + verdict in one line) | `open.mp4` |
| Full time | One voice note per moment, 15-30 s each | `vo_m1`, `vo_m2`, `vo_m3` |
| Full time | Player of the match, 5-15 s (video or audio) | `end` |
| Full time | The short's voice, 15-25 s, the best moment | `vo_short` |
Everything lives in `.recordings/v54-live/` (never in git).

## What Claude does
1. 16:30: `python3 live.py --sync` (line-ups into match.json), fix kits if either side wears away/third.
2. 17:30: `python3 live.py --watch` in the background. Each goal or big chance becomes `moments/mN.json` (copy `example.json`), built from the feed + Harry's line + screenshot, checked by eye (`play3d.py moments/mN.json --still t,cam`).
3. Half time: render the moments so far (`play3d.py moments/mN.json`), check sheets.
4. Full time: set score, `motm`, titles, `short_moment`, `short_hook`, `thumb` in match.json (score from the feed + BBC).
5. `python3 build.py short` (about 20 s) -> check -> send. `python3 build.py long` (about 1 min per minute of video) -> check -> send. `python3 thumb.py`.
6. Upload copy below, then Frame.io (`frameio_kib.py up ...` + `note` with the copy).

## Titles by result (pick at FT, fill the blanks)
| Result | Long title | Thumbnail text | Short hook |
|---|---|---|---|
| City win | City v Chelsea: the 3 moments that decided it | `[HERO]` / `BROKE CHELSEA` | HOW WAS [PLAYER] THIS FREE? |
| Draw | City v Chelsea: why nobody won it | `HOW DID` / `THIS END LEVEL?` | THE MOMENT CITY LOST 2 POINTS |
| Chelsea win | How Chelsea finally beat City (first PL win since May 2021) | `CHELSEA` / `ENDED THE CURSE` | HOW CHELSEA BROKE CITY |
"First PL win since May 2021" is checked (docs/marketing/photo-posts/examples/city_chelsea_h2h_pl.json: Chelsea's last PL win over City, 8 May 2021, 3 sources).

## Rules
- No match video, ever. Screenshots only, a few seconds, credited (`credit` in match.json).
- Every 3D moment is marked ILLUSTRATION (play3d does it).
- Every number on screen from the feed AND a second source.
- Harry's voice only (no AI voice where he recorded).

## Upload copy template
```
[TITLE]

[Score line]. The 3 moments that decided it, rebuilt in 3D: [moment 1], [moment 2], [moment 3].
Player of the match: [name]. Rate him out of 10 in the comments.

0:00 Full-time reaction
[0:xx] [moment 1]
[0:xx] [moment 2]
[0:xx] [moment 3]
[0:xx] Player of the match

Images: [credit]. 3D recreations are illustrations made by Knowitball.
#ManCity #Chelsea #PremierLeague #MCICHE
```

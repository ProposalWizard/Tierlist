# At full time (practised 31 Dec 2026 on Leeds with a made-up result: worked)

0. `df -m /` first: under 100 MB free, clear space before anything else (a full disk cut files short on 31 Dec).
1. Goals from ESPN's report (`facts.py` has the address): minute, foot, where from, which corner. Never from memory.
2. `games/<g>.today.json`: `[["T1","THE GAME","words"], ...]` (2 to 4 lines). Check every ready line still fits the result (Calvert-Lewin did not play? change it).
3. `games/<g>_today.py`: `TODAY = [("T1", G("grey","leeds1","kgreen",(LEE,0,"EVERTON",0),0,"word","R BOX BL",minute="58'",foe="everton")), ...]`. Second goal in one line: add `"word", -.1` after the scene. Headers from a cross: `HD(...)`. Penalties: `R PEN TL`.
4. `python3 vo.py <g>` (7 s), then `bash make.sh <g> <home|away|draw|...>` (about 11 min for 2 min of film, alone on the machine).
5. Look: `FT=<g> python3 ft.py sheet - .9`, `ft.py goals` (ball on the spot, boot near the ball), then the finished film.
6. Thumbnail and title from that night's search (faces left, board and word right), upload, Harry's yes, post.

A restart wipes /dev/shm: photos, cut-outs and voices are on disk in `.recordings`, films are in the hub.

## A fresh machine (31 Dec 2026: the old one was lost, and Leeds would have failed on five missing things)
- `pip install --break-system-packages soundfile opencv-python-headless rembg onnxruntime`
- `.recordings/fonts`: Anton-Regular, Poppins (Bold, SemiBoldItalic, ExtraBold, ...) from google/fonts; Montserrat-Light and -ExtraBold from JulietaUla/Montserrat `fonts/ttf`.
- `python3 fetch.py`, `python3 cutout.py <g>` (alone on the machine), `python3 vo.py <g>`. Sounds and music are in `sounds/` (git): our own files, music = the game's 02-working-it-out. The old Cunha bed is gone.
- Then `FT=<g> python3 ft.py sheet - .9`: every line must say ok. Do this the day BEFORE the game.

## The vertical short (made with the long film, posted after full time only)
`games/<g>_short.py`: SHORT = the long film's lines it re-uses (no new voice), SHOTS = its pictures. Same commands with `FT_TALL=1`; it lives in `/dev/shm/ft/<g>-short`. The match lines and `<g>_today.py` goals go into both by themselves. `FT_TALL=1 bash make.sh <g> <result>` makes it.

## Empty screens (1 Jan 2027)
A number, tiles or versus scene shows only its background until its word is spoken. On the Mainoo film that left 5 blank seconds on the hook, and no test caught it. Give the first thing on such a scene `.1`, or put a photo before it. Look at the finished film every 2.5 s: `ffmpeg -i film.mp4 -vf "fps=1/2.5,scale=320:-1,tile=8x9" -frames:v 1 all.jpg`.

## Follow push and backgrounds (Harry, 1 Jan 2027)
"We also need to push to follow." Every long film asks three times: `FO(scene)` lays the follow button over a good moment in the first chapter (nothing said), one spoken line with `follow_()` just before the answer ("follow Knowitball. Now here's how he fixed it"), and the last line with a reason.
"Also where these red screens in the two previous vids?" Number screens: no more than one or two in the club's colour. `"stad"` in `looks.json` `bg` gives the stadium, as in the Pochettino film; mix it with blue and grey.

## Lessons, 2 Jan 2027 (Harry, on the Pochettino film)
- "opening is holding shots for too long, look back on Mainoo": no shot over 3 s in the first 20 s; change picture inside the first line (`cuts(...)` in games/thr.py). The voice starts at once.
- "it's not too much JUST reaction of the game, it's a wider view of poch ball with a magnifying glass on this game": match goals go in where they prove a point, not as a match report.
- Music sits 19.5 dB under the voice. Sub line: small share of watchers are subbed, special video at 10k.
- To fix only part of a film: `ft.py part 0 <keyframe>`, `caps.py ... 0 <keyframe>`, then join to the old film at that keyframe with the new mix.wav (about 5 minutes instead of 20).

# v63 · Man United's 2017 Europa League winners: where are they now?

Asked: Harry, 17 Dec 2026: "we already made a version of this but considering united and arsenal play this
week let's choose their teams and do this with them". United play Arsenal this week.
Reference: Score 90's "Monaco shocked everyone in 2016/17 ... But where are they now?" (Facebook reel
1245567764665662, 718K views), saved in `.recordings/monaco-ref/` (`video2.mp4` is the 1080x1920 copy).

## What the reference does (watched frame by frame, 17 Dec)
- 9.5 s, 30 fps, 1080x1920. One team photo, framed CLOSE (about two players across the screen), slow pan
  left to right. No hook text on screen, only the "SCORE 90" logo at the bottom.
- Each player in turn: his SHIRT is swapped (AI-made) to his current club's kit, with the club badge on his chest.
- Retired: the player goes grey, with a grey shield showing a pair of boots.
- No club (free agent): grey, with a grey shield showing a red no-entry sign.
- Our build uses the v45 method as briefed (badge pop and grey flash, no kit swap), plus the new "free" shield.
  The kit swap would need an AI image edit per player (Higgsfield). That is Harry's call, with the credit
  cost, before any call (RUL-3D-002).

## The squad: the final XI v Ajax, 24 May 2017, Friends Arena, Stockholm (2-0)
Romero; Valencia, Smalling, Blind, Darmian; Herrera, Pogba, Fellaini; Mata, Mkhitaryan, Rashford.
The pan order (left to right) is set from the photo, once it is found.

## Current clubs, checked 17 Dec 2026
Source 1 = ESPN athlete record (`site.web.api.espn.com/apis/common/v3/sports/soccer/all/athletes/<id>`) plus
the team in his latest ESPN game (`.../gamelog`). Source 2 = the club's ESPN squad list
(`site.api.espn.com/apis/site/v2/sports/soccer/<league>/teams/<id>/roster`) or English Wikipedia
(infobox `current_club` + lead, revision date given).

| Player | ESPN id | Shown as | Source 1 (ESPN) | Source 2 |
|---|---|---|---|---|
| Sergio Romero | 125298 | RETIRED | Argentinos Juniors, last game 11 Nov 2025 | not on Argentinos' squad; Wikipedia (rev 4 Dec 2026) "Argentine former professional footballer" |
| Antonio Valencia | 65629 | RETIRED | inactive, last game 9 May 2021 (Querétaro) | inactive flag on ESPN; retired 2021 (from memory, Wikipedia not reached) |
| Chris Smalling | 123605 | FC Porto (437) | Porto, played 13 Dec 2026 v Estrela | game log |
| Daley Blind | 126489 | Ajax (139) | Ajax, played 29 Nov 2026 v Feyenoord | on Ajax's squad list |
| Matteo Darmian | 91873 | Bologna (107) | Bologna, played 12 Dec 2026 v Como | game log |
| Ander Herrera | 131481 | Real Zaragoza (91) | Zaragoza, no 2026-27 game logged | Wikipedia (rev 13 Dec 2026): "plays for Zaragoza" |
| Paul Pogba | 138860 | FREE (no club) | Monaco, last game 10 May 2026 | NOT on Monaco's 2026-27 squad list; Wikipedia (rev 11 Dec 2026) infobox has no current club |
| Marouane Fellaini | 84535 | RETIRED | inactive, last game 29 Oct 2023 (Shandong) | inactive flag on ESPN |
| Juan Mata | 103025 | PENDING (free?) | Melbourne Victory, last game 2 May 2026 | NOT on Victory's 2026-27 squad list; Wikipedia pending |
| Henrikh Mkhitaryan | 147625 | Inter (110) | Inter, played 13 Dec 2026 v Torino | game log |
| Marcus Rashford | 230945 | Man United (360) | United, played 13 Dec 2026 v Crystal Palace | on United's squad list |

Subs who came on (not in the XI photo): Lingard (Corinthians, played 29 Nov 2026), Martial (ESPN says
Monterrey but he is not on their squad; Wikipedia rev 10 Dec 2026 has no current club: free agent),
Rooney (retired; Derby, inactive).

Badges: `.recordings/where-now-badges/<club>.png`, from `https://a.espncdn.com/i/teamlogos/soccer/500/<id>.png`.

## Build (17 Dec, v2: one command per step, for all four videos)
Photo -> `.recordings/where-now-photos/united.jpg`. Then `python3 prepare.py <video folder>` (finds the faces,
writes `players.draft.json` and a numbered `.recordings/<video>/faces.jpg`; fill `order` in `video.json`, run
again, save as `players.json`), then `python3 render.py <video folder>` (video, cover, sheet; adds headroom above
the team when a head would sit under the hook). Tested end to end on a stand-in picture, 17 Dec.

The long form (what render.py runs):
```
python3 docs/marketing/videos/v67-united-where-now/where_now.py --photo <team photo> \
  --players docs/marketing/videos/v67-united-where-now/players.json \
  --out .recordings/v67-united-where-now/v67-united-where-now.mp4 \
  --hook "MAN UNITED'S 2017|EUROPA LEAGUE WINNERS" --sub "WHERE ARE THEY NOW?" \
  --question "WHO HAD THE BEST CAREER?" --sheet .recordings/v67-united-where-now/sheet.jpg
python3 docs/marketing/videos/v67-united-where-now/cover.py --photo <team photo> \
  --out .recordings/v67-united-where-now/cover.jpg --line1 "MAN UNITED 2017"
```
- `where_now.py` runs the v45 builder unchanged in method (pan, grey flash, badge pops, its own music on the
  badge notes) and adds: the hook at the top of the safe area, the logo (kit2.brand_big), and the question
  in a gold pill once the last badge has landed, with the last frame held 1.5 s. 18.5 s in total.
- Sound: only the v45 builder's own music (no reference audio, no added effects; RUL-KIB-010).
- `players.json` needs, per player in pan order: `badge` (a png, "retired" or "free"), `chest` [x, y],
  `size`, `box`, `row`, and a hand-drawn `poly` around the whole body (v45 v4 masks).
  Check the masks first: `--mask-check` writes a tinted picture.
- The crop must leave room above the back row's heads: the hook covers y 0 to about 560 of the screen.

## Status (17 Dec 2026)
NOT RENDERED: no team photo yet. This session could not search the web for one (search engines were
blocked by the session's permission mode; Wikimedia was rate-limited; ESPN's photo archive has only
action shots). Needed: the line-up photo of the XI before the final (Getty / AFP / club site).

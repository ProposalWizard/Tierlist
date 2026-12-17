# v66 · Ajax's 2019 Champions League semi-finalists: where are they now? (FIRST of the set)

Asked: Harry, 17 Dec 2026: "Yes, Ajax 2019 and benfica 2016 are good ones, start with Ajax".
Method, reference and wrapper: as `../v67-united-where-now/notes.md` (v45 builder + `where_now.py`, `cover.py`).

## The squad: CL semi-final XI v Spurs (second leg, 8 May 2019, Johan Cruijff ArenA, 2-3)
Onana; Mazraoui, De Ligt, Blind, Tagliafico; Schöne, Frenkie de Jong; Ziyech, Van de Beek, Neres; Tadić.
(Use whoever is in the photo; Veltman, Dolberg, Huntelaar and Sinkgraven are checked too.)

## Current clubs, checked 17 Dec 2026
Source 1 = ESPN athlete record + the team in his latest ESPN game. Source 2 = that club's current ESPN squad list
(`site.api.espn.com/apis/site/v2/sports/soccer/<league>/teams/<id>/roster`).

| Player | ESPN id | Badge | Source 1 (latest game) | Source 2 (squad list) |
|---|---|---|---|---|
| André Onana | 215340 | Trabzonspor (997) | 13 Dec 2026 v Fenerbahçe | on Trabzonspor's 2026-27 squad |
| Noussair Mazraoui | 239350 | Man United (360) | 13 Dec 2026 v Crystal Palace | on United's squad |
| Matthijs de Ligt | 239349 | Man United (360) | 5 Dec 2026 v Coventry | on United's squad |
| Daley Blind | 126489 | Ajax (139) | 29 Nov 2026 v Feyenoord | on Ajax's squad |
| Nicolás Tagliafico | 145190 | Lyon (167) | 13 Dec 2026 v Marseille | on Lyon's squad |
| Lasse Schöne | 125165 | RETIRED | ESPN inactive; last game 22 May 2025 (NEC v Twente) | not on NEC's squad. Wikipedia not reachable (rate-limited); "retired" rests on ESPN's inactive flag + the squad list |
| Frenkie de Jong | 219022 | Barcelona (83) | 29 Nov 2026 v Deportivo | on Barcelona's squad |
| Donny van de Beek | 215717 | Girona (9812) | 6 Dec 2026 v Real Valladolid (LaLiga 2) | on Girona's squad |
| Hakim Ziyech | 176733 | Botafogo (6086) | 3 Dec 2026 v Santos | on Botafogo's squad |
| Dušan Tadić | 122575 | NEC Nijmegen (147) | 13 Dec 2026 v AZ | on NEC's squad |
| David Neres | 245637 | Napoli (114) | 5 Dec 2026 v Lecce | on Napoli's squad |
| Joël Veltman | 170597 | West Ham (371) | 12 Dec 2026 v Bristol City (Championship) | on West Ham's squad |
| Kasper Dolberg | 219284 | Ajax (139) | 19 Sep 2026 v Excelsior | on Ajax's squad |
| Klaas-Jan Huntelaar | 23164 | RETIRED | ESPN inactive since 2021 | — |
| Daley Sinkgraven | 190986 | Fortuna Sittard (143) | 12 Dec 2026 v Utrecht | game log |

Comment bait: De Ligt and Mazraoui are now at United (and Onana was), the week United play Arsenal.

## Render (as soon as the photo lands)
1. Photo -> `.recordings/where-now-photos/ajax.jpg` (press photo: note the source here).
2. `python3 docs/marketing/videos/v67-united-where-now/prepare.py docs/marketing/videos/v66-ajax-where-now`
   then look at `.recordings/v66-ajax-where-now/faces.jpg`, fill `order` in `video.json` (names left to right),
   run prepare again, check `players.draft.json`, save as `players.json`.
3. `python3 docs/marketing/videos/v67-united-where-now/render.py docs/marketing/videos/v66-ajax-where-now`
   -> `.recordings/v66-ajax-where-now/v66-ajax-where-now.mp4` (18.5 s), `cover.jpg`, `sheet.jpg`.
4. Look at the sheet: no badge over a face, grey only on the right man.

# v65 · Benfica's 2015/16 talent factory: where are they now?

Asked: Harry, 17 Dec 2026: "maybe even a team like monaco that had a bunch of wonderkids too", then
"not monaco, a club like monaco that was a talent heaven, maybe like a benfica team or smth like that."
Main chat's pick: Benfica 2015/16 (league champions; Champions League quarter-final v Bayern).
Method, reference and build: exactly as `../v67-united-where-now/notes.md` (same `where_now.py` and `cover.py`).

## The squad
Use whoever is in the line-up photo. Best candidates: the Champions League quarter-final v Bayern
(first leg 5 Apr 2016, Munich; second leg 13 Apr 2016, Lisbon), or a late-season league line-up.
The player list is fixed once the photo is in.

## Current clubs, checked 17 Dec 2026 (ESPN athlete record + latest ESPN game)
| Player | ESPN id | Shown as | ESPN | Second check |
|---|---|---|---|---|
| Ederson | 176948 | Fenerbahçe (436) | played 13 Dec 2026 v Trabzonspor | game log |
| Nélson Semedo | 222670 | Fenerbahçe (436) | played 13 Dec 2026 v Trabzonspor | game log |
| Victor Lindelöf | 204679 | Aston Villa (362) | played 13 Dec 2026 v Coventry | game log |
| Gonçalo Guedes | 213141 | Real Sociedad (89) | played 13 Dec 2026 v Getafe | game log |
| Alejandro Grimaldo | 166396 | Atlético Madrid (1068) | played 13 Dec 2026 v Valencia | game log |
| Nicolás Gaitán | 149621 | Aldosivi (9739) | played 5 Nov 2026 v River Plate | game log |
| Talisca | 201625 | Al Jazira (8364) | played 9 Dec 2026 (AFC CL Two) | game log |
| Raúl Jiménez | 167060 | Wolves (380)? | last game 13 Sep 2026 v Sheffield United (Championship) | PENDING: check before use |
| Eduardo Salvio | 124364 | Lanús (12)? | last game 27 Feb 2026 | PENDING |
| Renato Sanches | 227217 | ? | ESPN still says PSG, last game 3 Jun 2023 (stale) | PENDING: Wikipedia |
| Ljubomir Fejsa | 102403 | RETIRED | inactive, last game 25 Aug 2022 | inactive flag |
| Kostas Mitroglou | 108333 | RETIRED | inactive, last game 9 May 2021 | inactive flag |
| Andreas Samaris | 145182 | RETIRED | inactive, last game 26 Nov 2023 | inactive flag |
| Jardel | 150977 | RETIRED | inactive (União Leiria) | inactive flag |
| Luisão, Eliseu, Pizzi, Jonas, Júlio César, André Almeida | – | ? | ESPN search finds only other players with these names | PENDING: Wikipedia (Luisão, Jonas and Júlio César retired, from memory: CHECK) |

## Status (17 Dec 2026)
NOT RENDERED: no team photo yet (see v63 notes).

## 17 Dec 2026 build (short code 072), no AI
- Photo: Bayern v Benfica, Champions League QF first leg, 5 Apr 2016 (ESPN 446399), Irish Mirror gallery, 1840x1227.
- Who is who: front row by shorts numbers (10 Gaitán, 85 Renato, 19 Eliseu, 17 Jonas, 21 Pizzi), back-left 11
  Mitroglou, keeper Ederson; Harry named Lindelöf (D, second from right). The other three back-row men (Jardel, Fejsa,
  André Almeida) are all retired, so their order does not change the video (labels in players.json: _A/_B/_C).
- Clubs: Ederson Fenerbahçe, Lindelöf Aston Villa, Gaitán Aldosivi (ESPN squads). Renato Sanches free since 1 Sep 2026
  (Transfermarkt via Google). Retired: Pizzi (May 2026), Jonas (2019), Eliseu, Jardel, André Almeida, Fejsa, Mitroglou.
- 8 of 11 are grey: honest, but this XI is the veterans, not the "talent factory" (Semedo, Guedes, Grimaldo were not in it).
- Kits by `_shared/kitpaint.py` (kit.json), builder v70 kitswap.py, music `wn_music.py --grey 2,3,4,5,6,7,8,10`.

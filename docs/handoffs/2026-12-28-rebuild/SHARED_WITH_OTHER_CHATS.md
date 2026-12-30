# 3D people: one plan for every chat (28 Dec 2026)

For "Game fixes A to M", "Game fixes N to Z", "Golden Ball playtest fixes" and any chat that draws a 3D person.
Owner of 3D people, camera, look and movement: the chat "Story world + 3D animations".

Harry, 28 Dec 2026: "make sure your also working in combination with fixes N to z - game fixes a - m and golden ball
playtest to make sure everywhere get's the new models and is up to date", then "I actually really like our current models
so don't do a complete rebuild just fixing sizing and making cut scenes/faces/ clothes and logic more steady".

## What stays
- The current bodies and heads. No new body, no swap (RUL-3D-021). Free or home-made only (RUL-3D-020).

## How a fix reaches every screen
- Build people with `makePerson3d` / `loadPeople3d` (`lib/star/people3d.ts`). Read from the code on 28 Dec: the match, drills,
  shop, gardens, homes, casino, barber, street, drive, karting, signing, office, awards night, Golden Ball night, ovation,
  farewell, crowds and card pictures all do. A fix to the shared body, face or clothes reaches all of them.
- Do not add a new body file, a one-off head or a scale on one screen. `/star/shop3d/character.glb` is only the fallback.

## Already on the Harry branch
- Smaller matt ball, the rebuilt kick and standing pose, 17 refitted skill clips, the trail starting at the boot.

## Being changed now: please do not edit these without asking
| Piece | Files | State |
|---|---|---|
| Match camera, further back (RUL-3D-019) | `lib/star/style3d/{gameCam,camZoom,kickView,match2dCam}.ts` | building |
| Match look, light, rain in 3D | `lib/star/style3d/real/*`, `texturePack.ts` | building |
| Run, kicks, skill moves | `lib/star/style3d/{kickPlay,kickStance,moveFeel}.ts`, `lib/star/three3d/gait.ts`, `tools/mocap3d` | building |
| Player heights in the 3D match | `lib/star/style3d/engineView.ts` (`makeBody`), `size3d.ts` | pictures first, then Harry's yes |
| Faces, hair, collars, clothes | `lib/star/style3d/toon/*`, `lib/star/people/*` | next |

## Sizes (measured 28 Dec)
3D match men stand about 1.95 m and the keeper 2.23 m; every other place is 1.83 to 1.97 m. The match is what will change
(to about 1.81 m and 1.93 m) if Harry says yes. Celebrations built at the match's height will need one check after that.

## If you need a change here
Write it under "Asks" below, with your chat's name, and push. The 3D chat reads this file at each check.

## Asks
(none waiting)

## Agreed with the other chats (28 Dec 2026)
- The 3D chat takes: glasses that clip three heads (X44), new hair and heads in the pool (T25), and the thin white line on dark
  shirts when both arms go up.
- "Game fixes N to Z" holds the other 15 celebrations until Harry decides the match height. After any size change the 3D chat
  checks Long slide and Big landing. Known weak spot: on the biggest bodies, hugging arms press up to 2 cm into team-mates.
- "Golden Ball playtest": nothing open in 3D. It did not check a later-league match or the Golden Ball night: the 3D chat will.
- 28 Dec, later: matches keep the original bodies and heads (RUL-3D-024), only 7% shorter (about 1.81 m), no black outline.

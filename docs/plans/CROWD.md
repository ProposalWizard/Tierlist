# The crowd kit (`lib/star/crowd3d/`, Dec 2026)

One kit draws the crowd for five scenes:

- farewell
- ovation
- Ballon d'Or night
- season awards night
- karting

Each crowd has two tiers:

- **Tier A: real people.** These are Style A people (`makeCrowdPerson`, `people.ts`). Each plays a crowd clip (clap, cheer, idle, sit, sitclap) at its own phase and rate, so nobody claps on the same beat.
- **Tier B: cards.** Pictures of the same people are baked once per scene into one atlas (`cards.ts`). One InstancedMesh draws every card:
  - a cylindrical billboard
  - the picture for the angle it is seen from
  - a new frame as the mood moves
  - an ink edge to match Style A

## Files

| File | What it does |
|---|---|
| `lib/star/crowd3d/cast.ts` | The pure sums: `CROWD_BUDGET` per tier, `castCrowd` (a seed gives the same crowd), `variantKinds`, `nearSpots`, `atlasLayout`/`atlasBytes`, `cardAngles`/`angleIndex` |
| `lib/star/crowd3d/people.ts` | The looks (fan / smart / rear) and `makeCrowdPerson`, `poseAt`, `clapMoments` |
| `lib/star/crowd3d/cards.ts` | `bakeCards` (a 4x MSAA bake, then a despeckle pass into a target with mipmaps) and `makeCards` (the instanced shader) |
| `lib/star/crowd3d/index.ts` | `buildCrowd(T, renderer, opts)` returns `{ root, update, setMood, hide, hideNear, stats, dispose }` |
| `lib/star/crowd3d/switch.ts` | `crowdKitOn()`: `?crowd=0` in the URL brings back each scene's old crowd. It is only for before stills, not a Settings row. |
| `tests/star/crowd3d.mts` | The test suite for the pure sums |
| `scripts/crowd3d/shots.mjs` | The stills and costs at 390x844@2x. Run `node scripts/crowd3d/shots.mjs <tag> <shots>`. Set `CROWD_TIER=low` for Low. `CROWD_PROBE` and `CROWD_PRE` take page expressions. |
| `scripts/crowd3d/harness.ts` | The light page that the shots script drives |

## Options (`buildCrowd`)

- **Where people go:**
  - `spots`: each is x, y, z, yaw, an optional `group` and an optional `pose: "sit"`.
  - `groups`: shirt colours, one per group (club colours, away end).
  - `dress`: `fan` or `smart`.
  - `side`: which way the baked pictures face.
    - `front` (5 angles): stands seen from the pitch.
    - `back` (5): seen from behind.
    - `rear` (3): straight behind only.
    - `full` (8).
- **Who is real:**
  - `near`: the number of real people.
  - `focus`: the point the nearest spots are measured from.
  - `pick`: an explicit list of spots, best first.
  - `skipNear`: spots that must never be real.
  - `nearMenOnly`: real people are men only.
- **The bake:**
  - `cell`: the cell size in pixels.
  - `variants`: the number of looks.
  - `newHeads`: how many new head textures; each costs ~5.3 MB.
  - `heads`: reuse heads the scene already has.
- **Lighting:** `light` and `tint` set how the card is lit. `ink` sets the edge strength.
- **Hiding:**
  - `nearCut`: cards closer to the lens than this are not drawn.
  - `hide(set)`: hides any spot (person, card and chair). Use it when a guest stands in front of the lens.
- **Seats:** `chairs` (`{ colour, back }`) puts a chair under every seated spot. A seated card sits at the body's seat depth.

## Per scene

| Scene | Spots | Real (L/M/H) | Bake | Notes |
|---|---|---|---|---|
| Farewell | The bowl (`houseLook/bowl.ts` `bowlSpots`): 5 terraces x 2 rows and 9 upper-tier rows (Low: 1 row a terrace at 0.7 m, 5 upper rows at 0.75 m), the back a half circle | 4/6/8 men, lower tier only | front, clap | Club colours; the away fans in the right-hand corner (x > 6.5, both tiers). The real people are near the tunnel. |
| Ovation | The bowl, rounded corners (r 10 m): 6 terraces x 2 rows and 9 upper-tier rows, 0.62 m apart, corners full (Low as the farewell) | 4/6/8, lower tier only | front, clap | The away end (back stand and its right corner, x > 6, both tiers) is group 1 |
| Ballon d'Or | 10 rows of red theatre seats behind the camera (9 on Low), aisle in the middle, risers as one InstancedMesh | 3/6/10 | rear, cell 64/96/96, 4-5 looks, 0-1 new head | Idle, then cheer for 6 s at the reveal, then clap |
| Awards | One per guest at the round tables, sitting | 4/7/10, chosen by a walk through every camera shot | back, cell 64/80/80, 4 looks, 0 new heads | Guests within 2.3 m of the lens are hidden |
| Karting | Start straight ±34 m, behind the tyres. 2 rows on the garage side, 1 on the infield, 18% gaps. | 0/2/3 | front, cheer, the drivers' heads reused | 4 bright colour groups. The drivers were already real seated people in helmets; `style3d/fit` is untouched. |

## Cost (measured: one still at 390x844@2x, software GL; calls / triangles / texture MB)

| Shot | High before | High after | Low before | Low after |
|---|---|---|---|---|
| farewell | 55 / 385k / 52.2 | 62 / 369k / 57.5 | 40 / 150k / 41.2 | 43 / 146k / 43.9 |
| farewell-wide | 56 / 385k / 52.2 | 62 / 369k / 57.5 | 41 / 150k / 41.2 | 43 / 146k / 43.9 |
| ovation | 58 / 566k / 46.9 | 58 / 530k / 52.2 | 32 / 166k / 30.6 | 32 / 152k / 33.3 |
| ovation-wide | 74 / 566k / 46.9 | 74 / 531k / 52.2 | 48 / 166k / 30.6 | 48 / 152k / 33.3 |
| ballondor | 41 / 238k / 27.3 | 42 / 108k / 32.6 | 38 / 114k / 21.3 | 39 / 63k / 23.9 |
| ballondor-reveal | 51 / 272k / 27.3 | 52 / 141k / 32.6 | 47 / 133k / 21.3 | 48 / 82k / 23.9 |
| ballondor-wide | 47 / 184k / 27.3 | 55 / 104k / 32.6 | 46 / 89k / 21.3 | 50 / 43k / 23.9 |
| awards | 27 / 58k / 35.6 | 29 / 73k / 40.9 | 26 / 38k / 29.6 | 27 / 30k / 32.3 |
| awards-late | 27 / 59k / 35.6 | 27 / 44k / 40.9 | 26 / 38k / 29.6 | 26 / 29k / 32.3 |
| karting | 67 / 372k / 53.3 | 68 / 372k / 58.6 | 67 / 262k / 29.1 | 68 / 262k / 31.7 |
| karting-wide | 81 / 374k / 53.3 | 85 / 380k / 58.6 | 75 / 263k / 29.1 | 76 / 222k / 31.7 |

The raw numbers are in `docs/plans/crowd/_cost-{before,after}-{high,low}.json`.

What the crowd adds:

- **Draw calls:** +0 to +8. The most is +8 on the Ballon d'Or wide shot (High), from the risers, the chairs and the real people.
- **Triangles:** the same or fewer in every shot but one. Ballon d'Or halves. Awards on High is +14k on the first shot.
- **Texture memory:**
  - +2.6 to +5.3 MB per scene: one atlas, at most 1024², with mipmaps.
  - On High, Ballon d'Or and awards also add a share of a head texture.
- **Bake time:** 1.4–4.6 s in software GL, behind the scene's loading. A real GPU should be much faster (reasoned, not measured).

## The bowl (Dec 2026)

Both stadium scenes now stand in one bowl (`lib/star/houseLook/stadiumNight.ts`), with fans in the upper tier.
Costs before and after, and the stills: `docs/plans/stadium/` (`_cost-{before,after}-{high,low}.json`).

## Weak points

- **Ballon d'Or close shots are soft.** The cards are magnified 3–4x. A real GPU at High is no sharper, because the cell is the limit.
- **Few hair styles.** Many heads in the far crowd read as bald or tan. The looks come from 4–8 variants and the heads the scene already has.
- **Seated women behind a chair back.** On Low, a short woman's card can show only her head over the chair back. The chair back is now 0.3, and the card sits at seat depth.
- **Karting helmets** look egg-shaped from behind. That comes from `style3d/fit`, which is not touched here.
- **Ballon d'Or wide:** the lower screen is still dark floor, and there is a black band above the back wall. Both are the room's design, not the crowd.
- **`/star/late/nation-*.json` 404s** on the light page were there before this work.

## Rules kept

- RUL-3D-006: sizes come from the people as they are; no person is scaled.
- RUL-3D-005: seats are 0.6 m apart, so shoulders never touch. Real people sit on chairs at the seat height.
- RUL-3D-007: the kit's one GLTFLoader (`index.ts`) calls withMeshopt.
- No real names or brands.
- `scripts/look-guard.mjs` has a new OWN_LOOK entry for `lib/star/crowd3d/cards.ts`. The bake's lights light a picture in a render target, not the scene, the same as casino `games3d`.

# 3D audit: where the 3D stands (Dec 2026)

Asked by Harry: "the general 3d needs work". Audit only. No game code was changed.

**Key point:** no area is broken, but none is finished. The walk-around places (shop, garden, street, casino, barber) sit at 6 to 6.3 out of 10. The ceremonies (Ballon d'Or, awards night, farewell) and the map sit at 3.6 to 4.5. They are the worst because their crowds are boxes and balls, and half of each screen is black.

**Key number:** 3 of the 5 worst problems hurt 8 or more areas each. Fix those 3 first (one each: contact shadows on Low, the people's stiff pose, empty places); every area then gains.

**The overview sheet:** `docs/plans/3d-audit/_overview.webp` (the worst 8 shots). One sheet per area: `docs/plans/3d-audit/<area>.webp`. Every still: `docs/plans/3d-audit/raw/`.

## How this was done

- 101 stills, phone size 390 x 844 at 2x: 60 on High, 41 on Low, through the real scene code.
  - Shop, casino, office, signing, crossbar, drills, gym, compound, farewell, ovation: the light page (`node scripts/look-moves.mjs high light <names>`, `LOOK_TIER=low` for Low). Two face shots added to its list (`shop-face`, `casino-face`).
  - Karting: `node scripts/scenery-shots.mjs high light karting,karting-wide`.
  - Everything else: the test pages on a dev server, `node scripts/audit3d/shots.mjs <port> [names]` (new, `AUDIT_TIER=low` for Low). It waits until the place draws, presses "No thanks" on the cookie card, and moves the camera with the place's own `debugCamera` for the wide and face shots.
  - Sheets: `python3 scripts/audit3d/sheets.py` reads `docs/plans/3d-audit/sheets.json`.
- I looked at every still (in strips of 5 to 8) and graded from them.
- The test machine has no graphics chip. Frame rates here mean nothing (1 to 20 fps). Draw calls and triangles are real.
- No player-data key on the machine: club squads and badges are made up. This does not change light, people or textures.
- Tags: **seen** (in a still), **measured** (a number from the frame meter or the light page), **reasoned** (from code, not seen).

## Grades, worst first

Six things, each 1 to 10: People (faces, bodies, clipping, pose), Surfaces (textures), Light (light and grade), Camera (composition), Life (props, other people, movement), Low (how Low looks next to High). Score = the average.

| # | Area | People | Surfaces | Light | Camera | Life | Low | **Score** | Worst problem in one line |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Drive map (table-top) | n/a | 3 | 5 | 6 | 2 | 2 | **3.6** | Grey boxes on a grey board; on Low the grey buildings vanish |
| 2 | Transition clips (off in the career) | 4 | 4 | 3 | 4 | 3 | n/a | **3.6** | He stands inside the car door; the front door is a cardboard wall |
| 3 | Ballon d'Or night | 3 | 3 | 5 | 3 | 4 | 4 | **3.7** | Three tiny men, half the screen black, a crowd of faceless heads |
| 4 | Season awards night | 3 | 4 | 4 | 4 | 5 | 4 | **4.0** | Guests are grey balls; the screen's cards cover most of the room |
| 5 | Your house | 5 | 4 | 4 | 5 | 3 | 5 | **4.3** | Washed-out beige walls with nothing on them |
| 6 | Farewell: guard of honour | 6 | 3 | 5 | 5 | 5 | 3 | **4.5** | The stand is a wall of coloured boxes under a black sky |
| 7 | Farewell: standing ovation | 6 | 3 | 5 | 5 | 5 | 3 | **4.5** | Same crowd of boxes; on Low every man floats |
| 8 | Training compound (test page only) | 5 | 4 | 5 | 5 | 4 | 4 | **4.5** | Plain tarmac and nobody else there |
| 9 | Gym (test page only) | 5 | 4 | 5 | 5 | 4 | 5 | **4.7** | A grey box room; mats float on the floor |
| 10 | Free drive and towns | 5 | 4 | 6 | 6 | 4 | 4 | **4.8** | Plain road and box houses; white haze where the world ends |
| 11 | Crossbar Challenge | 6 | 6 | 6 | 5 | 3 | 4 | **5.0** | You alone on an empty pitch |
| 12 | Karting | 3 | 5 | 6 | 6 | 5 | 5 | **5.0** | Drivers are helmet blobs on box karts |
| 13 | Manager's office and signing | 5 | 6 | 7 | 4 | 4 | 6 | **5.3** | A black desk slab fills the bottom 40% of the screen |
| 14 | 3D drills | 6 | 6 | 7 | 5 | 4 | 5 | **5.5** | In Free Roam you are half off the left edge |
| 15 | Barber's | 7 | 6 | 5 | 6 | 6 | 6 | **6.0** | Flat light: no finishing pass in the room |
| 16 | Casino | 6 | 7 | 6 | 6 | 5 | 6 | **6.0** | The race screen is a flat green box |
| 17 | Shop | 6 | 7 | 7 | 6 | 4 | 7 | **6.2** | No staff and no shoppers |
| 18 | Cut scenes | 6 | 6 | 6 | 7 | 6 | 6 | **6.2** | The Icon's face is pale grey; grey tower blocks behind the stadium |
| 19 | Garden | 6 | 7 | 7 | 6 | 6 | 6 | **6.3** | Trees block the wide view; no shadow under him on Low |
| 20 | High street | 6 | 6 | 7 | 6 | 7 | 6 | **6.3** | Roofs are flat white from above; Low is soft (pixel ratio 1) |
| 21 | Home screen player | 7 | 7 | 8 | 7 | 4 | 6 | **6.5** | Fine; a still figure on a painted backdrop |

Not graded (could not reach, see the end): the 3D view of the real match, the podium, the story places and key items, the 3D phone.

## Each area: the 3 biggest visible problems

**1. Drive map** (`map.webp`)
- Every building is the same grey box on a grey board; it reads as a plan, not a town. *Seen.*
- On Low the grey buildings are not there: a green patch, a few roofs, the lines. *Seen once.* `lib/star/drive3d/map3d.ts` has no quality code, so the cause is elsewhere (load time or the drive's map data). *Reasoned; check again.*
- Nothing moves on it but the marker. *Seen.*

**2. Transition clips** (`transitions.webp`; off in the career)
- Garden to car: he stands inside the open car door. *Seen.* (A body passing into a prop: RUL-3D-005 asks this never happens to bodies.)
- Front door: the brick wall is a thin card with nothing round it, and a white oval glare sits over the room. *Seen.*
- Over-bright: walls and floor are near white. *Seen.*

**3. Ballon d'Or night** (`ballondor.webp`)
- The three finalists fill about 1/8 of the screen height; the top half is black. *Seen.*
- The audience is a capsule body and a ball head each, with no face (`lib/star/ballonDor3d.ts` line 151-154). From the stage camera they read as brown balls. *Seen, and read in the code.*
- The gold ring and light beams are the only set; no stage, no backdrop. *Seen.*

**4. Season awards night** (`awards.webp`)
- Guests are grey and brown balls on dark bodies, no faces. *Seen.*
- The nominee board and three cards cover about 70% of the screen. *Seen.*
- The room is dark brown on dark brown; the winner is the only lit thing. *Seen.*

**5. Your house** (`house.webp`)
- The villa hallway is pale beige on pale beige, washed out; walls are bare. *Seen.*
- The room behind him (face shot) is empty apart from a yellow sign on a stand. *Seen.* The starter flat is better dressed (bed, cabinet, rug). *Seen.*
- No other person, nothing moving. *Seen.*

**6-7. Farewell: guard of honour and standing ovation** (`farewell.webp`, `ovation.webp`)
- The crowd is boxes (`lib/star/farewell3d.ts`: "a head-and-shoulders block", `BoxGeometry(0.5, 0.62, 0.4)`, 2,600 on High, 1,100 on Low). It reads as a bar code. *Seen, and read in the code.*
- The top 40% of the screen is a black sky with a few stars. *Seen.*
- On Low there are no shadows, so every man floats on the grass. *Seen.* The tunnel is a plain black box. *Seen.*

**8. Training compound** (`compound.webp`)
- Plain tarmac and a fence: tidy but bare. *Seen.*
- Nobody else on arrival. *Seen.*
- Low: the shadow under him goes. *Seen.*

**9. Gym** (`gym.webp`)
- The plain room is a grey box with a black ceiling. *Seen.*
- Mats look like they float (no contact shade). *Seen.*
- The bench demo is better dressed (racks, a team-mate). *Seen.*

**10. Free drive and towns** (`drive.webp`)
- The road, kerbs and pavements are flat colour; houses are boxes with window pictures. *Seen.*
- The world ends in white haze down the road. *Seen.*
- On Low: no shadow under the car, so it floats. *Seen.* A street moment (`?moment=kickabout`) was not in view at the shot. *Seen.*

**11. Crossbar Challenge** (`crossbar.webp`)
- You alone; in the wide view nobody at all. *Seen.*
- On Low the trees change from leafy cards to low-poly blobs: a different art style. *Seen.*
- No shadow under him on Low. *Seen.*

**12. Karting** (`karting.webp`)
- Drivers are a white helmet ball on a box body; no faces, no arms worth the name. *Seen.*
- The karts are a few boxes. *Seen.*
- Track, sky and trees are fine. *Seen.*

**13. Manager's office and signing** (`office-signing.webp`)
- A black desk or chair slab fills the bottom 40% of the office shot; the back of a grey head fills the left in the reply shot. *Seen.*
- A red patch under the manager's chin in every shot: the shirt collar or tie shows through the neck. *Seen.*
- Hands are mittens round the pen. *Seen.* (The painted stadium window is the best backdrop in the game. *Seen.*)

**14. 3D drills** (`drills.webp`)
- Free Roam frames you half off the left edge. *Seen.*
- The wide view is an empty pitch. *Seen.*
- The Look H stadium (`/star-3d-bench-dev/scene?scene=play3d`) is the best outdoor picture in the game: real ads, stands, broadcast grade. *Seen.* The training pitch has none of it.

**15. Barber's** (`barber.webp`)
- The room has flat light: no finishing pass (0 post passes, *measured*). *Seen.*
- The chequer floor is louder than anything else in the room. *Seen.*
- The face in the chair is the best face in the game (fade, beard, eyes). Keep it. *Seen.*

**16. Casino** (`casino.webp`)
- The horse-race screen is a flat green box with one dot. *Seen.*
- Arms hang straight down in the face shot. *Seen.*
- The far tables are empty of people. *Seen.*

**17. Shop** (`shop.webp`)
- No staff, no shoppers: the wide shot is an empty floor. *Seen.*
- Arms in an A-pose, mitten hands (face shot). *Seen.*
- Low costs the same draw calls as High (89 against 89, *measured*): Low saves only triangles here.

**18. Cut scenes** (`cutscenes.webp`)
- The Icon's face is pale grey, washed out, on High and Low. *Seen.*
- Grey tower blocks with no detail stand behind the stadium in the goal scene. *Seen.*
- The signing scene's camera looks down on the top of his head; his hand covers the contract. *Seen.* (Goal, trophy, walk-out and farewell read well. *Seen.*)

**19. Garden** (`garden.webp`)
- Trees fill the wide view. *Seen.*
- The sunglasses' arm sticks out past the cap. *Seen.*
- On Low no shadow under him. *Seen.* The hoodie's hood is a big flat grey pillow on his back. *Seen.*

**20. High street** (`street.webp`)
- From above the roofs are flat white. *Seen.*
- On Low the pixel ratio drops to 1.0 (*measured*) and the picture goes soft. *Seen.*
- No shadow under the walkers on Low. *Seen.*

**21. Home screen player** (`home-player.webp`)
- A clean figure on a painted sunset stadium. Nothing wrong; nothing moving around him. *Seen.*

## Problems shared across areas, ranked by how many areas they hurt

| # | Problem | Areas it hurts | Count | Tag |
|---|---|---|---|---|
| 1 | **People float on Low.** Low has no shadow map (`quality.ts` `TIER_PROFILES.low.shadows: false`) and no area puts a soft dark patch under people's feet. Only the house rooms, karting and the scenery's `blob()` have one. | farewell, ovation, crossbar, drills, garden, house, street, drive, compound, gym, cut scenes, casino, shop | 13 | seen in 9; reasoned for the rest |
| 2 | **Stiff people.** The Style A body stands with arms straight down or in an A-pose, with mitten hands. | garden, house, street, shop, casino, compound, office, signing, world lounge | 9 | seen |
| 3 | **Empty places.** You are the only person, or nearly. | shop, casino (far tables), crossbar, drills, house, compound, gym, drive, map | 9 | seen |
| 4 | **Flat, bare surfaces.** Plain walls, floors and roads with no detail. | house, gym, compound, drive, map, transitions, street roofs | 7 | seen |
| 5 | **Crowds without faces.** Boxes (farewell, ovation), capsule-and-ball guests (Ballon d'Or, awards), a pixel crowd texture (cut-scene stands is fine). | farewell, ovation, Ballon d'Or, awards, karting drivers | 5 | seen and read in code |
| 6 | **Bad framing.** The subject at the edge, tiny, or behind a black slab or the screen's own cards. | drills (Free Roam), office, Ballon d'Or, awards, signing cut scene | 5 | seen |
| 7 | **Black night sky.** The top 40 to 50% of the screen is black. | farewell, ovation, Ballon d'Or | 3 | seen |
| 8 | **Clipping.** A collar through a neck, a body inside a car door, glasses through a cap. | office, signing, transitions, garden | 4 | seen |
| 9 | **Over-bright, washed indoor light.** | house, transitions, the Icon cut scene | 3 | seen |
| 10 | **Low changes the art style, not just the cost.** Leafy trees become low-poly blobs. | crossbar, drills, karting | 3 | seen |

Checked and **not** found: skin going yellow on Low. Every Low face here kept the High skin colour (garden, house, street, barber, shop, casino, office). *Seen.*

## Frame cost per area (measured, build machine)

Draws / triangles. Light page = the main pass only. Frame meter (`?fps=1`, `window.__frame3d`) = every pass, with shadow draws, skinned (animated) draws and finishing passes. fps here is not meaningful.

| Area | High | Low | From |
|---|---|---|---|
| Garden | 103 / 84k, 11 post | 94 / 78k, 0 post | meter |
| Garden, wide | 130 / 116k | - | meter |
| House (villa) | 47 / 69k, 11 post | 35 / 52k | meter |
| High street | 118 / 182k, 14 shadow, 14 skinned | 80 / 66k | meter |
| Barber's | 44 / 124k (room 74 / 234k) | 38 / 71k | meter |
| Free drive | 79 / 169k, 23 shadow | 40 / 24k | meter |
| Drive map | 41 / 6k | 42 / 22k | meter |
| Compound (arrival) | 55 / 81k | 40 / 26k | meter |
| Gym (bench) | 62 / 172k, 16 skinned | 21 / 50k | meter |
| Drills stadium (Look H) | 71 / 168k | 48 / 137k | meter |
| Ballon d'Or night | 55 / 289k | 48 / 133k | meter |
| Awards night | 30 / 66k | 26 / 38k | meter |
| Cut scene: press | 203 / 466k, 43 skinned | 80 / 260k | meter |
| Cut scene: farewell | 171 / 552k, 57 skinned | - | meter |
| Cut scene: goal | 110 / 231k | 68 / 140k | meter |
| Home player | 5 / 30k | 5 / 30k | meter |
| Shop | 89 / 97k | 89 / 77k | light page |
| Casino | 73 / 124k | 63 / 52k | light page |
| Office | 66 / 59k | 64 / 30k | light page |
| Signing | 45 / 58k | 43 / 30k | light page |
| Crossbar | 38 / 95k | 28 / 45k | light page |
| Drills (Free Roam) | 48 / 161k | 35 / 75k | light page |
| Gym (plain) | 19 / 85k | 15 / 49k | light page |
| Compound | 45 / 69k | 37 / 33k | light page |
| Farewell | 55 / 385k | 40 / 150k | light page |
| Ovation | 58 / 566k | 32 / 166k | light page |
| Karting | 65 / 302k | 59 / 217k | light page |

What stands out (measured):
- The heaviest are the farewell cut scene (552k triangles, 57 animated draws), the ovation (566k main pass) and the press cut scene (466k). The crowd and the extra men are the cost.
- The shop and the office save almost no draw calls on Low (89 to 89, 66 to 64).
- The garden, street and house run 11 finishing passes on High. Low runs none.
- Full numbers: `docs/plans/3d-audit/raw/_cost-high.json`, `_cost-low.json`, `_cost-light.json`.

## Proposed fix order

Cross-cutting first (every area gains), then the worst areas.

| # | Fix | Hurts | Size |
|---|---|---|---|
| 1 | **A soft shadow under every person and car on Low** (one shared helper, the scenery's `blob()` made per person, follows the feet). | 13 areas | S |
| 2 | **One crowd kit**: an instanced seated and standing fan with a shirt colour, a skin tone and a simple face card, two levels of detail. Used by farewell, ovation, Ballon d'Or and awards. | 4 areas + karting drivers | M |
| 3 | **A living idle for Style A people**: arms off the body, a weight shift, relaxed hands (from the Quaternius clips already in the game). | 9 areas | M |
| 4 | **Fill the empty places with the world kit's people** (`lib/star/world3d` routines): staff in the shop and casino, a team-mate or coach at the crossbar and drills, a neighbour on the drive. Under the governor's live-character cap. | 9 areas | M |
| 5 | **Framing rules**: keep the player inside the middle 80% (Free Roam), never a foreground slab over 20% (office), finalists at least 1/4 of the screen height (Ballon d'Or), cards never over 50% of the 3D (awards). | 5 areas | S each |
| 6 | **A night sky and stadium roof line** for the floodlit ceremonies (the house scenery's `sky()` for "floodlit" plus a roof silhouette). | 3 areas | S |
| 7 | **Clipping pass**: the manager's collar, the transition car door, the sunglasses arm. | 4 areas | S |
| 8 | **Surfaces from the house materials** (`lib/star/houseLook/materials.ts`) on the house walls, gym, compound tarmac and the drive road; one wall picture or prop per bare wall. | 7 areas | M |
| 9 | **Low keeps the art style**: the same tree cards on Low, fewer of them. | 3 areas | S |
| 10 | Then the worst areas: **Ballon d'Or night** (a stage, a backdrop, the camera closer; uses 2, 5, 6) | 1 | M |
| 11 | **Awards night** (room light, the cards smaller; uses 2, 5) | 1 | S |
| 12 | **Drive map** (find why the buildings vanish on Low; colour and roofs by kind of building) | 1 | M |
| 13 | **Your house** (grade down the brightness, dress the bare rooms) | 1 | M |
| 14 | **Farewell and ovation** (after 1, 2 and 6, a stand with a roof and a tunnel mouth) | 2 | M |

Sizes: S = under a day, M = one to three days, L = longer. All reasoned, not measured.

## What I could not reach

- **The 3D view of the real match** (`Match3DLayer`, `/star-3d-bench-dev/scene` → "Real game"): needs a match in progress; not shot. The drills stadium shares its Look H, so its look is partly covered.
- **Star Pass podium** (`Podium3D.tsx`): only on `/admin/star-pass` and the career's Star Pass; not shot.
- **Story places, key items and story talks** (`/star-talk3d-dev` never drew a full scene; stories are off in the game).
- **The training test page** (`/star-training3d-dev` opens on a menu): the same drills and crossbar were shot through the light page instead.
- **The 3D phone** and the **garden levels' horse riding**: not shot (one garden level 3 still only).
- **A street moment in the drive** (`?moment=kickabout`): not in view at the time of the shot.
- **Medium**: not shot. Only High and Low.
- No phone was used. Frame rates on a phone are not known.

## Fixes done (4 Dec 2026)

Stills: `docs/plans/audit-fixes/` (sheets `contact-low.webp`, `contact-high.webp`, `framing.webp`, `night.webp`, `clipping.webp`, `trees-low.webp`; raw stills in `raw/`, the befores are this audit's `3d-audit/raw/`). Remake them: `python3 scripts/audit3d/sheets.py docs/plans/audit-fixes`.

| Fix (from the order above) | What changed | Seen / measured |
|---|---|---|
| 1. Shadow under every person and car | `lib/star/three3d/contactShadows.ts`: one instanced draw per scene, a soft patch along the feet, fades with height and distance; strong with no shadow map, faint (0.26) where there is one. In `startArea3d` (crossbar, drills, shop, casino, farewell, ovation, gym, karting, story places) and called directly in the garden, house, street, compound and casino. The old single blobs under the player are hidden so nothing doubles. | Seen on Low (farewell, crossbar); High shows no double shadow (garden, street, casino). Farewell 9 patches, ovation 10 (measured). |
| 5. Framing | Office: the camera rises (1.42 to 1.68 m) so the chair back is a corner, not 40% of the screen. Free Roam: the play camera's side offset is capped at 9% of its distance (`practiceCam.ts` `PLAY_SIDE_K`), so he stays in frame. Ballon d'Or: on a tall phone the fitted half-width shrinks 0.72x (never under 2 m), the men are larger; the crowd is not touched. Awards: the screen is framed lower and wider, the nominee cards are smaller (110 px, faces 46). | Seen. Ballon d'Or men about 17% to 21% of the screen height (eyeballed, not measured). |
| 6. Night sky and roof line | `lib/star/houseLook/stadiumNight.ts`: an upper tier of seats in the home colour, a back wall, a roof and a strip of lights, 3 draws, in the farewell and ovation. The floodlit sky is a touch lighter. | Seen. |
| 7. Clipping | The manager's red neck patch: the toon shader's suit knot now only paints a thin tie strip (`toon/shader.ts`). The car door: triangles are clipped along the door's box instead of sorted whole (`cutscene/carProp.ts`), so the saw teeth round the opening are gone. The sunglasses arm: **not fixed** (its angle is in `style3d/fit/rigid.ts`, out of bounds for this round). | Seen. Body into car 0 cm before and after (measured by `scripts/transitions/stills.mjs`). |
| 9. Low keeps the art style | Low uses the same leaf-card trees as High, two kinds (oak, pine), so fewer draws. | Seen. |

Cost, light page draws (High / Low), before to after (measured): crossbar 38/28 to 39/29; farewell 55/40 to 59/44; ovation 58/32 to 62/36; ovation wide 74/48 to 78/52; drills 48/35 to 49/36; gym 19/15 to 19/15; compound 45/37 to 45/37; shop 89/89 to 89/89; casino 73/63 to 73/63; office 66/64 to 66/64. Dev pages, High: garden 103 to 103, house 47 to 47, street 118 to 116. Triangles grow by under 1% (the stadium roofs, about 250 on farewell). Frame rates on the build machine mean nothing (1 to 6 fps on a software GPU).

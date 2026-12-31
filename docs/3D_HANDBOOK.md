# The 3D handbook

The one front door to the 3D side of Knowitball. Written 9 Oct 2026 from the
code on branch `Harry`. If a path here is wrong, the code wins: fix this page.

Who this is for: Leo and Mikey, and their Claude sessions. You work on your own
branch. This page says where everything is and how to add to it.

> **Start here**
> 1. Merge `main` into your branch: `git fetch origin main && git merge origin/main` (section 6).
> 2. Read the Map (section 1) and find your place.
> 3. Then pick one: **add an animation** (section 3) or **add a model** (section 4).

Section 6 takes two minutes and saves a day.

---

## 1. Map: every 3D place

Each row: what it is, the screen, the scene file, a page you can open to see it,
and the switch it had. Most Look rows and the Version picker left Settings on 12 Oct 2026
(each settled look is now just the game; its switch file is still there for test pages). The few
rows left are in `lib/star/lookRows.ts` (`LOOK_ROWS`).

| Place | Screen | Scene / engine | Test page | Look switch |
|---|---|---|---|---|
| The real career match in 3D | `components/star/Match3DLayer.tsx` | `lib/star/style3d/engineView.ts` (draws what the 2D match hands over) | `/star-3d-bench-dev/scene` → "Real game" (`components/star/RealGame3D.tsx`) | Match view 3D: On / Off (`lib/star/matchView3d.ts`); 3D camera and 3D player light (`lib/star/style3d/realGameLook.ts`) |
| Dribble run in 3D (NOT in the match) | `components/star/Dribble3D.tsx` (no screen opens it; a dribble in a match is the 2D one, 12 Oct 2026, and the 3D match draws that same run: skill moves below) | `lib/star/play3d/dribbleRun.ts` on the play3d World, drawn by `lib/star/style3d/gameplay.ts` | none | none (the row is gone) |
| 3D drills (Two Touch, Free Roam, Wembley, Pace Sprint; Headers & Volleys is built but hidden from the list, `status: "hidden"`) | `components/star/Play3D.tsx`, opened from `components/star/Training3D.tsx` | `lib/star/play3d/scene.ts` (picture) and `lib/star/play3d/world.ts` (rules, own physics). Drill list: `lib/star/play3d/drills.ts` | `/star-training3d-dev`; Free Roam also at `/star-3d-bench-dev/scene?scene=play3d` | 3D look: H / Old (`lib/star/look3dStyle.ts`) |
| Secret Free Roam (for video v82, never for players): Free Roam that changes while it is played | `components/star/Play3D.tsx` on `app/star-free-roam-dev/page.tsx` | `lib/star/play3d/tricks.ts` (the changes, RUL-3D-013), applied in `lib/star/play3d/world.ts` and `lib/star/play3d/scene.ts` | `/star-free-roam-dev` | none |
| Crossbar Challenge | `components/star/Training3D.tsx` | `lib/star/training3d/scene.ts` (your shot is the 2D engine; the 3D pitch draws it) | `/star-training3d-dev` | none |
| Real-goal recreations (matchday highlights, 2 Dec 2026) | `components/star/GoalRecreate3Dv2.tsx` (test page only, not in the career) | a goal from `scripts/matchday/goals.mjs` → `lib/star/goalRecreate/plan.ts` (every man, act and the ball as functions of t) drawn by `lib/star/play3d/scene.ts` + look H (`play3dH`); the World is never simulated | `/star-goal-recreate2-dev?goal=0&take=main|replay` (`&play=1`, `&at=S`, `&g=<base64 goals.json>`); film: `scripts/matchday/highlights2.sh <espnEventId>` | none |
| Garden (in a career: the phone's Garden app; Home has no Garden button) | `components/star/Garden3D.tsx` (no 3D: the drawn garden, with plain buttons to the same places) | `lib/star/garden3d/scene.ts` (old: `lib/star/garden3d/sceneOld.ts`, frozen) | `/star-garden3d-dev` | 3D garden: New / Old (`lib/star/garden3d/look.ts`) |
| Garden levels (levels 2-5: west gate, stable and paddock, riding field with a jump course, race track, fast-travel signposts; ride your horse) | `components/star/Garden3D.tsx` (inside the garden) | `lib/star/garden3d/levelZones.ts` (plan `levelLayout.ts`, horse and rider `rideHorse.ts`, riding maths `riding.ts`; XP `lib/star/gardenLevels.ts`) | `/star-garden-levels-dev` (`?level=1..5`) | none: one device setting, off (`lib/star/garden3d/levelsFlag.ts`); riding's training effect `riding.ts` RIDE_CAREER_EFFECT, off |
| Your house (rooms you walk through: wardrobe and mirror, trophy cabinet, cars out of the window) | `components/star/Home3D.tsx` | `lib/star/home3d/scene.ts` (one room at a time: `roomBuild.ts`; which rooms and their doors `rooms.ts`; room presets `homes.ts`, outfits `outfits.ts`, the body `wear.ts`, trophies `trophies.ts`, textures `textures.ts`) | `/star-home3d-dev` (`?tier=starter\|flat\|penthouse\|house\|villa\|estate`, `?house=new\|old`, `?look=h\|old`, `?trophies=0`) | none (a new place; its two ways in in a career are one switch, `lib/star/home3d/flag.ts`) |
| The world kit, phase 1 (people who use things: sofa, TV, fridge, a bench, a visitor at the gate, tap to talk) | `components/star/World3D.tsx` | `lib/star/world3d/` (`smartObject.ts`, `routine.ts`, `npc.ts`, `interact.ts`, `budget.ts`; the test places `testScene.ts`, the lounge from `lib/star/home3d/roomBuild.ts`) | `/star-world3d-dev` (`?place=house\|garden`, `?demo=sofa\|fridge\|visitor\|talk` for filming) | none (these two test rooms are not in the game; the kit runs the living houses, the gym and the compound) |
| The training compound, phase 1: the grounds (car park, gate, crest board, security hut, the building's front with its three doors: gym, reception and canteen rooms, three pitches, a stand; the coach, the kit man and team-mates on routines) | `components/star/World3D.tsx`; in a career `components/star/DriveToTraining.tsx` (phase `drive-3d`), only while the drive setting is on (off for players) | `lib/star/world3d/compoundPlace.ts` (the 3D), `compoundPlan.ts` (the plan, pure: solids, doors, spots, routines, zones, budget, measured numbers), `farBodies.ts` (far people draw coarse triangles), run by `testScene.ts` | `/star-world3d-dev?place=compound` (`?sky=day\|sunset\|night`, `?demo=arrive\|compound`); stills `scripts/world3d/compound-shots.mjs`, speed `scripts/world3d/compound-measure.mjs` | the drive setting, off (`lib/star/drive3d/careerFlag.ts`) |
| Shop | `components/star/Shop3D.tsx` | `lib/star/shop3d/scene.ts`, items in `lib/star/shop3d/catalogue.ts` | `/star-shop3d-dev` | 3D shop player (`lib/star/signing3d.ts`); 3D look H |
| Shopping street, phase 1 (a high street out of the garden's gate: the 3D shop, KIB MOTORS, THE DRIP, the barber, its door open) | `components/star/Street3D.tsx` (phase `street-3d`) | `lib/star/street3d/scene.ts` (plan, doors and windows: `plan.ts`; pictures: `textures.ts`) | `/star-street-dev` (`?bare=1`, `?arrive=gate\|shop\|cars\|drip\|barber`, `?walkers=0..6`) | none (a new place) |
| Hall of Fame museum (one of three looks waiting for a pick, 30 Dec 2026; the game keeps its own Hall while `HALL_LOOK` is null) | `components/star/hall/Museum.tsx` (stills first, live after) | `lib/star/hall/museum3d.ts` (one painted bay repeated, one live man; sizes `lib/star/hall/museum.ts`, painted name plates `lib/star/hall/museumPaint.ts`); sources `tools/hall/` | `/star-hall-dev` | none (`lib/star/hall/look.ts`) |
| The barber's (through the street's BARBER door: the chair, a style list on your own head that swivels, pay, a cut, the mirror, back out) | `components/star/Barber3D.tsx` (phase `barber-3d`) | `lib/star/barber3d/scene.ts` (plan, shots, walk: `plan.ts`; rules, prices, growth, the save: `lib/star/barber.ts`) | `/star-street-dev?barber=1` (`&seated=1`, `&skin=`, `&head=`, `&cut=`); stills `node scripts/barber3d/shots.mjs OUTDIR deep h1 coily` | none (a new place) |
| Casino | `components/star/Casino3D.tsx`, tables in `components/star/Casino3DTable.tsx` | `lib/star/casino3d/scene.ts` | `/star-garden3d-dev` (has a Casino tab) | Casino: 3D / Classic (`lib/star/casino3d/look.ts`); Casino look: New / Old (`lib/star/casino3d/roomLook.ts`) |
| Signing scene | `components/star/SigningScene3D.tsx`, in a career via `components/star/SigningScene3DCareer.tsx` | `lib/star/signing3dScene.ts` (people: `lib/star/signing3dRig.ts`) | `/star-3d-area-dev/signing` | Signing scene: 3D / drawn (`lib/star/signing3d.ts`) |
| Manager's office | `components/star/Office3D.tsx` | `lib/star/signing3dScene.ts` with stage "office" | `/star-3d-area-dev/office` | Talk to your manager: 3D / Old (`lib/star/look3d.ts`) |
| Farewell: guard of honour, standing ovation | `components/star/Farewell.tsx` (the farewell screens) | `lib/star/farewell3d.ts` (guard of honour, plan in `lib/star/guardOfHonour.ts`), `lib/star/ovation3d.ts` | `/star-retirement-dev` | Standing ovation (`lib/star/ovationLook.ts`); Ovation greetings (`lib/star/ovationMoves.ts`) |
| Ballon d'Or night (host, the final three on podiums, the golden ball) | `components/star/BallonDorNight.tsx` (drawn stage inside it for a phone that can't run 3D) | `lib/star/ballonDor3d.ts` (timing: `lib/star/ballonDorNight.ts`) | `/star-retirement-dev` → "The Ballon d'Or night" | Ballon d'Or night: New / Old (`lib/star/ballonDorNightLook.ts`) |
| Season awards night (a small function room: host at one lectern, five awards, each winner walks up from his table and lifts the trophy) | `components/star/SeasonAwardsNight.tsx` (drawn room inside it for a phone that can't run 3D; then `SeasonAwardsScreen`) | `lib/star/awardsNight3d.ts` (timing: `lib/star/awardsNight.ts`; the screen's words `lib/star/awardsNightScreen.ts`) | `/star-awards-night-dev` | none |
| Cut scenes (the director) | `components/star/CutsceneDirector.tsx` | `lib/star/cutscene/director.ts` (read `lib/star/cutscene/README.md`) | watch and edit: `/star-scene-editor-dev` → Cut-scene Director (`?scene=<id>`; the scene list is `lib/star/cutscene/sceneList.ts`, shared with `/star-3d-area-dev` → Cut scenes); a bare still: `/star-3d-bench-dev/scene?scene=director&fixture=signing&clean=1` | Cut-scene people: New / Old (`lib/star/cutscene/look.ts`) |
| Key items and the rooms they open (job S: the pocket's turning key, ball bag and watch; the old club room and the legends' lounge, walk-in) | `components/star/life/KeyItemsPocket.tsx`, `components/star/life/StoryPlace3D.tsx` | `lib/star/world3d/keyItems3d.ts` (the items, code-built, real size); rooms `lib/star/world3d/storyPlaces/legendsRoom.ts` (plan `storyPlaces/plan.ts` OLD_ROOM, LOUNGE; moments `lib/star/world3d/storyStage.ts`) | `/star-life-dev` → Key items (`?keys=used&keyplace=old-club-room`, `?keymoment=key`) | none (stories are off in the game) |
| Story talks in 3D (you and the person face to face in the story's place, he walks up to you; a cut scene can follow in the same scene) | `components/star/life/TalkWorld3D.tsx` (the manager's office: `components/star/Office3D.tsx`) | `lib/star/life/talk3d.ts` (a talk script on the cut-scene director; `withCutScene` the hand-over; places `lib/star/life/places.ts`) | `/star-talk3d-dev` | none (stories are off in the game) |
| Story mode, the places outside (the Rec, the cage, the car wash, the bus stop, your street and the garages, City's training ground, the far car park; the van, the cars, the bus, the dog) | none of their own: the cut-scene director | marks, wide shots and extra shots `lib/star/cutscene/presets/storyLocationsOut.ts`; the places `lib/star/cutscene/storySetsOut.ts`, `storyOutCage.ts`, `storyOutStreet.ts`, `storyOutGrounds.ts` (same folder); shared parts `storyOutKit.ts`, `storyOutTown.ts`, `storyOutStage.ts`; vehicles `storyVehicles.ts`. Lights, vehicles and extras are switches worked live with `outsideControls()` | pictures without the website: `scripts/story-mode/setbench/shoot.mjs` | none |
| Story mode's inside places and hand-held things (kitchen, cabin office, dressing room, front room, The Feathers, press room, tunnel, canteen) | `lib/star/cutscene/storyIn/` (one file a room; `scenes.ts` says which day each scene is on), marks and cameras in `lib/star/cutscene/presets/storyLocationsIn.ts` | things: `lib/star/cutscene/storyProps.ts`; pictures without the website: `scripts/story-mode/setbench/album.mjs`, and `peek/peek.mjs` with no browser at all |
| Story mode's film stage (who stands where, the camera, clothes, a scene's direction, the score cards, the waits) | `components/star/storyMode/ScenePlayer.tsx` | `lib/star/storyMode/shots.ts` (every shot; `tidy` keeps the eyes high and the sky small on a tall phone), `stage.ts`, `cast.ts`, `notes.ts` (a scene's own direction). See it without the site: `node scripts/story-mode/film.mjs` (a picture a line), `through.mjs` (every frame of a run), `cards.mjs`, `places.mjs` (all the stills), `rehearse.mts` (drawn figures, all 77 scenes in a minute) |
| Cut-scene people bench (faces, hands, props) | page only | `lib/star/cutscene/peopleAdapter.ts` | `/star-people-dev` | same |
| Transition clips (garden → your car, your bay → out of the car, garden → your front door: tiny cut scenes while the next place loads) | `components/star/TransitionClip.tsx` (over the drive, the compound arrival, the house) | `lib/star/transitions/plan.ts` (one builder, per-clip data) on `lib/star/cutscene/director.ts`; your car and its door `lib/star/cutscene/carProp.ts`; sets `lib/star/cutscene/transitionSets.ts` | `/star-transitions-dev` (`?kind=garden-car\|bay-out\|front-door&career=a\|b&play=1&t=`) | Settings → "Transition clips" (`lib/star/transitions/flag.ts`, off in the career) |
| Goal celebrations, stage 1 (25 Dec 2026: The Long Slide and The Big Landing; a test page only, not in the match) | `components/star/CelebrationScene.tsx` (gets ready hidden, plays, a tap skips) | `lib/star/cutscene/celebrations/` (a scene each: script `index.ts`, every man's travel `<id>.json`) on `lib/star/cutscene/director.ts`; the corner of the ground `lib/star/cutscene/cornerSet.ts`; the moves `tools/celebrations3d/build.py` → `public/star/anims3d/celeb-<id>.glb`; the plan `docs/celebrations/PLAN.md` | `/star-celebrations-dev` (`?move=long-slide\|big-landing`, `?match=1..4\|mine`, `?light=day\|golden\|night`, `?fans=home\|away`, `?play=1`, `?t=2.2`, `?clean=1`) | none |
| Style test (five art looks, goal / signing / walk-out cut scenes, Free Roam, Real game). Its admin page `/star-style-dev` was deleted 21 Oct 2026; it lives on as the 3D bench's bare scene shot for stills and filming | `components/star/StyleTest3D.tsx` | `lib/star/style3d/` (`styles.ts`, `kit.ts`, `post.ts`, `cutscenes.ts`, `gameplay.ts`) | `/star-3d-bench-dev/scene` (query: `style`, `scene`, `tod`, `tilt`, `view`, `seed`, `kinds`, `cam`, `plight`, `demo`, `clean=1`) | none (test page only) |
| Stadium Royale, the club builder (your club on a 44 x 44 map from above: stadium, buildings, fans, trees, day and night) | `components/club/` | `components/club/view/` (what the game may ask of it: `lib/club/view-api.ts`); every model by script in `tools/club/` (read its README) | the club page | none |
| Star Pass podium | `components/star/Podium3D.tsx` | spins a GLB from `tools/star-pass-art/export_live3d.py`; every reward's model (`GLB=1 tools/star-pass-art/render_pass_rewards_more.py`, which card uses which: `lib/star/starPassArt.ts`) | the Star Pass: tap a reward (the road itself shows stills only) | none |
| Style A people (every 3D person under Player style: New) | Settings → Your look (`components/star/YourLookPanel.tsx`); Home and title (`components/star/ToonHomePlayer.tsx` via `HomePlayerFigure`) | `lib/star/style3d/toon/` (shader, heads, builds, switch) through `lib/star/people3d.ts` | `/star-look-dev` (`?head=h1..h6`, `?body=c1..c3`, `?pstyle=old`) | Player style: New / Old (`lib/star/style3d/toon/look.ts`) |
| 3D animations (every match move looping, match camera and size, a frame slider each) | page only | `lib/star/style3d/animGrid3d.ts` (one WebGL canvas, a tile each by scissor) | `/star-anim3d-dev` | none |
| The test area index | page only | `lib/star/area3d.ts`, `lib/star/assets3dManifest.ts` | `/star-3d-area-dev` | none |
| 3D Scene Editor (camera and light for the director, signing, office, shop, garden, house; Approve; Commit to game) | page only | each scene's optional `edit` hook (`lib/star/signing3dScene.ts`, `lib/star/shop3d/scene.ts`, `lib/star/garden3d/scene.ts`, `lib/star/home3d/scene.ts`, `lib/star/cutscene/director.ts`); walk places `lib/star/sceneEdits/walkEdit.ts` | `/star-scene-editor-dev` (`?place=shop\|garden\|house\|signing\|office\|director`) | none (an edit reaches the game only once APPROVED: `lib/star/sceneEdits/`) |
| Scene generator (a game moment → a cut scene, its recipe, Good/Bad, keep it, "When does this play?") | page only (Studio tab) | `lib/star/cutscene/generate.ts`; marks/kept `lib/star/sceneEdits/kept.ts`; the When list `lib/star/sceneEdits/whenPlays.ts` | `/admin/scene-generator` | none |
| The 3D bench (the same ten shots, frame numbers, before/after) | page only | `lib/star/bench3d.ts` (shots), `scripts/bench3d/` (stills, skin, framing) | `/star-3d-bench-dev` (`/home`, `/face`, `/faces`, `/headshots`, `/skin`) | none |
| Card headshots (Player of the Month, season awards, Ballon d'Or: each face a still shot from the Style A model) | `components/star/Headshot3D.tsx` | `lib/star/headshot3d/` (`look.ts` who and the fixed shot, `maker.ts` one offscreen renderer, `store.ts` kept per device) | `/star-3d-bench-dev/headshots`; the cards on `/star-dev/media-lab` (Player of the Month) and `/star-retirement-dev` (Season awards, Ballon d'Or) | none |
| One of every mode in 3D skin | page only | `lib/star/figureSkin.ts`, `lib/star/figure3d.ts` | `/star-3d-dev` | Drawn-player style |
| Your player on the main menu, from behind, live (a still of him first) | `components/star/menu/career/YouStanding.tsx` (in `CareerMenu.tsx`) | `lib/star/menu/career/you3d.ts`: the save's own man from `youPicture/look.ts`, breathing, shifting, turning his head, shirt and loose hair in the wind, the Golden Ball lifted at the last step; lit and graded per place in the shader (`YOU_LIGHT`); 30 a second at most, freed with the menu. `youStill.ts`: his still, kept per look (`MENU_YOU_VERSION` goes up when the pose, light or frame changes). Places without a man: `public/star/menu/place/`, made by `tools/menu-you/` | `/star-menu-dev` (`&you=live` in a browser with no graphics card, `window.__menuYou.hold` = a second) | none (Low 3D quality or reduced motion: the still) |
| Your player on a career card (a kept picture, no live 3D): the careers page, the two versions message, anywhere else with `<YouPicture career={career} />` | `components/star/YouPicture.tsx` | `lib/star/youPicture/`: `look.ts` who he is in that save, `make.ts` one hidden renderer draws him once and is dropped after 8 s (`YOU_PICTURE_VERSION` goes up when the pose, light or frame changes), `store.ts` IndexedDB; grounds `public/star/grounds/` from `tools/grounds/clean.py`; no 3D: the painted player from behind | `/star-careers-dev` | none (each ground sets his light, `make.ts` LIGHT) |

Notes.
- The 3D shop opens from the garden's shop doors, and its front doors lead back. The casino is also a door in the garden.
- Settings → Look → "3D quality" (`components/star/Quality3dRow.tsx`) is the phone-wide quality tier. See section 2.
- "3D people" (`lib/star/look3d.ts`) and "3D body: Human / Before" (`lib/star/human3d/look.ts`) pick which body every scene uses.
- A new place needs: a screen, a scene file, a test page and a line in `lib/adminGuides.ts` for the page guide.

---

## 2. Shared building blocks

Use these. Do not make a second copy.

### The body and the people

- `lib/star/people3d.ts` — loads and dresses a person (`loadPeople3d`, `makePerson3d`, `dressPerson3d`, `PersonLook`). One skeleton, 24 joints plus fingers on the "one body". Every clip plays on every body.
- `lib/star/human3d/human.ts` — the parametric human (`makeHuman`, `HumanSpec`): height, build, hair, outfit. Built from MakeHuman by `tools/human3d/build_human.py`. `makePerson3d` calls it when "3D people" is New and "3D body" is Human.
- `lib/star/human3d/npc.ts` — seeded people (managers, fans). `lib/star/human3d/boots.ts` — real boots on the human.
- A player's face on a 2D card: `components/star/Headshot3D.tsx` (`<Headshot3D id kit size />`; `frame="card"` for the FIFA player card's head-to-waist portrait). Never a new renderer per card: it asks `lib/star/headshot3d/maker.ts`, which shoots a head-and-shoulders still of his Style A person (his look: `playerLookFor` by id; you: Settings → Your look) with ONE offscreen renderer, the same lens, pose, smile and studio light every time, and keeps it on the device (`store.ts`, IndexedDB). The drawn head shows until it lands and stays if WebGL is missing. Change the shot or the light: bump `HEADSHOT_VERSION` (look.ts) so every kept face is made again.
- Crowds: `lib/star/crowd3d/` (`buildCrowd`). It draws the nearest few as real Style A people on crowd clips and everyone else as instanced cards baked from the same people. Used by farewell, ovation, Ballon d'Or night, awards night and karting. Never hand-place capsule or box crowds again. Options, cost and weak points: `docs/plans/CROWD.md`. Stills and costs: `scripts/crowd3d/shots.mjs`. Test: `tests/star/crowd3d.mts`.
- `public/star/human3d/human.glb`, `public/star/onebody/` (the plain one bodies), `public/star/people3d/` (old bodies + `anims.glb`).

### Style A: how to dress a person

Every 3D person goes through `makePerson3d` (`lib/star/people3d.ts`). Under
Settings → Look → "Player style: New" it builds a Style A person; under Old,
exactly today's bodies. You never pick a file yourself:

- `makePerson3d(T, SK, loadedPlayer, anims, { who: "<stable id>" })`: a seeded
  head (face + haircut, `toon-p1..p6`), build (Slim / Strong / Tall, a scale,
  `TOON_BUILD_SCALE`), and you pass `skin`/`hair` to `dressPerson3d` from
  `toonSkinFor(id)` / `toonHairFor(id)` (`lib/star/style3d/toon/bodies.ts`).
  The same id is the same man every time.
- `{ you: true }`: your own look from Settings → Your look (`CareerState.player.head3d`,
  `body3d`, `skinTone`, `hairColour`; the page calls `setToonYou`).
- Managers, staff, presenters: `{ suit: true }` (or role "manager", or a
  cut-scene outfit that is not a kit) → a suit head (`toon-mgr`; the two suit heads are retired to `tools/heads3d/retired`),
  greyer hair (`toonGreyHairFor`).
- Kit: `dressPerson3d(..., { kit: { shirt, trim, shorts?, socks? }, number, badge })`.
  `toonKitColours` maps it onto the textured kit (base, trim on collar/cuffs/sock
  tops, number on the back, badge, socks, boots). Settle clashes first with
  `kitsFor` (`lib/star/kits.ts`); Style A paints what it is given.
- Shirt lettering and cloth (9 Oct 2026): the number sits between the shoulder
  blades, your name (`setToonYou({ name })`, or `look.name`) arched above it,
  a small number on his right chest by the badge. Placed from each head's own
  shoulder joint and collar (`toonShirtLayout`, `lib/star/style3d/toon/shader.ts`),
  so every head and build is right. The cloth is drawn in the shader, no
  texture or draw call added: a fine weave, stitched seams (sides, shoulders,
  sleeves, hem, waistband), a ring collar, cuff band and line, a shorts side
  stripe. Stripes, hoops, halves and contrast sleeves come from the club
  sheets (`lib/star/style3d/toon/kitPattern.ts`, found from the kit's colours;
  pass `kit.pattern` to set one, `null` for plain). `TOON_HEM_FIX` (bodies.ts)
  corrects the Quiff's and Fringe's hem line (they painted the shorts top as shirt).
- Hands: the standing idles get relaxed arms baked per person
  (`relaxIdleArms` in `lib/star/three3d/runPosture.ts`, the same file as the
  running arms' wrist step `relaxWrist`), and the fingers rest curled
  (`RELAXED_FINGERS_DEG`; `relaxHands` uses it for Style A). Hands are scaled
  0.88 (`TOON_LOOK_DEFAULT.hands`).
- A scene that keeps spare bodies bins them by `p.toonHead` and sets the build
  with `setToonBuild(p, body)` (see `engineView.ts`).
- Only one person on screen (Home, title)? `loadToonHead(loader, head)` fetches
  one head file instead of all eight.
- People presets (20 Nov 2026, not wired into scenes yet): `personLook(id, role, { club, known })`
  in `lib/star/people/presets.ts` picks one of 60 staff/press/fan and 72 player presets by the
  id's hash, with small per-person touches. Each preset has a heritage that sets skin range, hair
  texture and colours; a style only goes on a texture it suits (`styleTextures`: no quiff, bun or
  fringe on coily hair; waves and cornrows, painted on the close crops h3/m2, only on coily hair); `castScene([...])` keeps five people in one shot
  from sharing a head and coat. Its `.dress` goes straight into `dressPerson3d`, with
  `toonHead`/`toonBody` into `makePerson3d`. Two new optional looks do it: `suit` (coat,
  trousers, shirt, tie, shoes: also a tracksuit or casual set on a kit head) and `hairCut`
  (scalp → skin for bald/shaved on the close-cut heads h3, h6, m2; beard off; stubble on; waves or
  cornrows; shader uniform `uHairCut`). The face's soft hair edge is crisp now (grey beards on dark
  skin left pale smudges) and the skin round the eyes is never hair (m2's mask). Contact sheet: `/star-3d-bench-dev/people`
  (`node scripts/bench3d/people-sheet.mjs OUTDIR`). The suit heads' shirt V is now always shirt
  (their masks call it skin). Test: `tests/star/peoplePresets.mts`.
- Modelled hair and new head shapes (20 Nov 2026, presets only, not in the game's seeded pools): 15 hairstyles
  (locs short / shoulder / tied up, short afro, high-top, twists, braids, curly top, crew cut, slick back, tied
  back, man bun, mullet, thinning, receding) worn on the close-cut heads, skinned on the wearer's own skeleton:
  `lib/star/style3d/toon/hairStyles.ts` (list, hair textures, which head wears which set) and
  `lib/star/style3d/toon/hair.ts` (`wearToonHair(T, loader, person, hair)` after `makePerson3d`; it takes the
  body's hair colour and cel light). Four re-shaped heads: h7 Broad jaw, h8 Long face, h9 Round face, m3 Older,
  lined (`TOON_SHAPE_HEADS`; `TOON_ALL_HEADS` is every head file). Built by `tools/hair3d/` (read its README:
  Blender `build_hair.py`, `reshape_heads.mjs`, the 0-crossing check). Files: `public/star/people3d/hair/`.
  Loose hair swings: call `hair.update(dt)` every frame (one spring per head of hair, `TOON_HAIR_SWING`; film with
  `node scripts/bench3d/hair-swing.mjs OUTDIR`). Face types, first pass (to be rebuilt after the face research):
  `lib/star/style3d/toon/faceShape.ts` + `faceShapeApply.ts` (`applyToonFaceShape` before `addToonFace`).
  Light skin on a toon preset is painted a touch darker and warmer (`toonSkinHex`, presets.ts), fair or grey brows darker (`browDark`).
  Sheets: `/star-3d-bench-dev/people?set=hair`, `?set=heads`, `?set=faces`, `?set=swing`.
- WOMEN (job M, 28 Nov 2026; test page `/star-people-women-dev`, not in the game yet): three women's bodies, the team's own
  Buzz & beard body re-shaped by `tools/women3d/build_women.mjs` (read `tools/women3d/README.md`): `w1` woman 1.67 m, `w2` fuller and
  older 1.64 m, `w3` girl 1.51 m (the men 1.83: RUL-3D-006). SAME skeleton and clip names, so every clip plays on her. Files
  `public/star/women3d/` (own budget line "women" in `lib/star/places/placeBudgets.json`). Her look: `lib/star/people/women.ts`
  (`womanLook(id, role, { age, club })`, roles mum, nan, partner, sister, physio, canteen, reporter, broadsheet, kidfan, neighbour, fan,
  doctor; heritage rules as the presets); build her: `lib/star/people/women3d.ts` `makeWoman3d(T, SK, loader, anims, look)` (body,
  cloth, drawn face, moving face, her hair from 11 styles built on her own scalp, a tabard or scarf from `womenWear.ts`). Casting:
  `womenCasting.ts`. The one-line hooks for the cut scenes and story talks (not made): `docs/plans/story-world-shots/M-hooks.md`.
  Test: `tests/star/women.mts`; stills `node tools/women3d/shots.mjs <base> <dir>`. Rebuilt 3 Dec 2026 from MakeHuman's female
  measures, a woman's cut of the clothes, three new hairstyles: `docs/plans/WOMEN_REBUILD.md`; the side-by-side of the options
  `node scripts/people-options.mjs women <A|B|C>` then `wsheet "A,B,C,D"`.
- KIDS (3 Dec 2026): a boy `k1` 1.525 m and a teen lad `k2` 1.749 m on their own bodies (the girl is `w3`), made as women v2
  (read `tools/kids3d/README.md`), files `public/star/kids3d/` (budget line "kids"). Look: `lib/star/people/kids.ts`
  (`kidLook`, `castKids`: a seeded mix); built by `women3d.ts` `makeOwnBody3d`. Cast in the street moments, the cage pitch
  and a cut scene's `look: { kid: true }`. Stills `/star-people-women-dev?shot=kids`.
- ARMS ON HER OWN BODY (3 Dec 2026, RUL-3D-005): each own body (w1-w3, k1-k2) carries its own baked arm turns per clip
  (`lib/star/people/armFix.ts`, data `armFixData.json`), made by `tools/motionref/arm_clearance.mts --bake` and put on her own
  copy of the clip when it loads (`women3d.ts`, `footballAnims.ts` `CLIP_HOOKS`). Before picture: `?armfix=0` on the test page.
- YOUR hair (the barber, 28 Nov 2026): `lib/star/barber.ts` (pure: growth, prices, the save) gives `hairLook3d` (the head,
  the modelled style, the scalp/beard cut); the page puts it on `setToonYou({ hairLook })` (`lib/star/style3d/toon/bodies.ts`),
  so `toonYou().head` is the close-cut head a modelled style is worn on (h3, or h7/h8/h9 nearest your own face). Every
  place that builds you (`makePerson3d` with `you: true`) puts the modelled style on by itself (`style3d/toon/yourHair.ts`),
  and `dressPerson3d` paints the scalp and beard step on you when the scene names no haircut. A cap (accessories.ts) presses
  modelled hair in under its crown now and when the hair loads later (`capPress`); long hair comes out from under its edge.
  Mark a pressed geometry on the object, never in `userData` (three's `clone()` shares userData with the file's geometry).
  Sheet: `/star-3d-bench-dev/hair` (`node scripts/bench3d/hair-sheet.mjs OUTDIR "name::cuts=afro:0,crew:2&head=h1"`).
  Second pass (28 Nov 2026): the straight styles were rebuilt so each reads at phone size (`tools/hair3d/build_hair.py`
  crew: sides clipped above the ears over a faded scalp, a textured top; slick back: a tall combed front, deep comb
  lines, a side parting; tied back: a knot and a band you see from the side, the tail to the collar). Your beard off is
  `hairCut.beard` 2: the shader fades the sideburns to the temple (no block by the ear). The cap sits 3 cm higher (eyes
  and brows clear in every view). A change of look shows at once on a body already built (`yourHair.ts registerYou`):
  the house's bathroom mirror has Shave / Trim beard / Tidy hair (`Home3D` `onHair`; stills `scripts/barber3d/mirror-shots.mjs`).
- **The face system (20 Nov 2026, Harry: "straight-to-the-face build"; bench only, not in the game yet).** Each person's own face is a
  FaceId (`lib/star/style3d/toon/faceId.ts`: about fifty numbers and three colours from his id, `personLook(...).faceId`; the same id, the
  same face): eye shape (round, almond, hooded, narrow, deep-set, downturned, upturned, single lid), size, spacing and a real eye colour,
  brows, lips, freckles, age lines, a mole, facial hair, and the mould (`faceBuild`: most players lean and athletic; jaw, chin, cheeks, nose,
  face length). Features come from his heritage's pools, every number inside `FACE_LIMITS` (RUL-3D-010). `applyToonFaceId(T, person, faceId,
  { detail })` (`faceIdApply.ts`; after `dressPerson3d`, before `addToonFace`) moves his own copy of the mesh and switches on the drawn face in
  the body shader (`faceIdShader.ts`, `#define TOON_FACEID`): the head's painted eyes, brows, lips and beard are painted out, the skin evened,
  and his own drawn on the surface. Everyone without a FaceId runs the old shader (one shared change: a measured iris keeps its own paint).
  Emotions: `FACE_EMOTIONS` (neutral, happy, proud, angry, sad, worried, smug, shocked) = 14 numbers, `blendEmotions({ happy: 0.6, smug: 0.4 })`
  into `face.set({ face, blink, gaze })`; blinks and glances as before (`blinkAt`, `wanderGaze`). Detail: 1 a computer or a close-up, 0.5 a
  phone (`FACE_DETAIL`); fine detail also fades by itself as the face gets small; give a FaceId only to people seen up close.
  Round 2 (20 Nov): beards are one soft shape that follows the jaw (a shield round the mouth, a feathered cheek line, toon-hair light and
  shade, lips toned back; `BEARD_STYLES`); players no longer wear the boyish heads h1, h4, h5 (`presets.ts PLAYER_VARIANTS`), and
  `HEAD_LEAN` starts a lean build from a grown man's lower face on h1/h2/h4/h5 and the suit heads; sad and worried read apart.
  Bench: `?beards=6,9` `?eyes=9,2` `?allheads=9` `?perf=22` (ms a frame with and without the drawn face). Measured on the software
  renderer only (640x360, noisy): about +25 to +40% of a frame for one face filling the screen, +18 to +35% for 22 people.
  Sheets: `/star-3d-bench-dev/people?set=faceids` (`&faceid=0` before, `&zoom=1`, `&emotions=9`, `&sliders=9`), `?set=faceplay`; film:
  `node scripts/bench3d/face-film.mjs OUTDIR`. Tests: `tests/star/peoplePresets.mts`. Not done: mouth shapes from sound.
- A new head: concept picture → Higgsfield image-to-3D (Tripo H3.1, face limit
  15000) → `tools/modeltest/fit.py` → `scripts/people3d/build_toon_bodies.py <dir>
  tag:dir/fit.glb[:suit]` → `node scripts/people3d/toon-hands.mjs star/people3d/toon-<tag>.glb` (the one made hand,
  with a thumb that works; add the body to its `BODIES` table) → a POLICY line + `node scripts/perf3d/shrink-models.mjs` → `TOON_FILES` and
  `TOON_HEADS` in `bodies.ts` → `node scripts/assets3d-manifest.mjs`.
  Inputs live in `tools/modeltest/` (one folder per tag).
- A head a player can choose (`TOON_PLAYER_HEADS`) needs its picture: `node scripts/people3d/head-pictures.mjs`, look at
  its `--sheet`, then `node scripts/perf3d/asset-versions.mjs` (`tests/star/headPictures.mts` fails without one).

### The loading screen (27 Nov 2026)

Every 3D place shows the ONE loading screen while it builds: `<LoadingCurtain section="garden" loading={status === "loading"} />` (`components/star/loading/LoadingCurtain.tsx`; `box` covers only the parent, e.g. a drill's pitch box). Harry: "loading screens must match the section you're going into, with several options per section"; "a plain moving bar … that's dead". The section picks the screen (`lib/star/loading/pick.ts`: keepie-uppies over a real still of the place, the matchday programme or the tunnel for a match, the drill board for training, the gala for the award nights), never the same one twice in a row. It runs no 3D and no JS loop (CSS transforms only, `curtain.css`), so it does not slow the build; it lifts the moment `loading` is false. A new place: add a section and its variants in `pick.ts`, shoot its backdrop (`node scripts/loading-stills/shoot.mjs`, people hidden), and pass the curtain. A lazy screen gets the same screen from the tap: `lazyScreen(load, { fallback: loadingCover("garden") })` in `app/star-dev/page.tsx`. All screens: `/star-loading-dev`.

### Without 3D (30 Dec 2026, FACT-UI-070, FACT-UI-071)

A phone with no 3D gets ready-made pictures of the 3D, never a drawn man: `<StillPlayer ask={stillOf(career, "home")} />`, `StillPlace` for a place,
`StageStill` for the big nights, `GymLight` for the gym. A new 3D screen asks `lightMode()` (`lib/star/three3d/webglProbe.ts`) first and shows one of these.
A new or changed head, body, kit cut or light: bake its pictures again (`scripts/still3d/README.md`).

### Kits

- `lib/star/kits.ts` — `kitsOf(club)` gives a club's real colours.
- `PersonLook.kit` (`lib/star/people3d.ts`) paints shirt, shorts and socks on the white kit of a people3d body.
- `dressInKit` (`lib/star/shop3d/scene.ts`) does the same for the old shop and garden footballer (`public/star/shop3d/character.glb`).
- Shirt numbers: `lib/star/signing3dTextures.ts`. Faces: `lib/star/three3d/faceFromUrl.ts`, `lib/star/faceFit.ts`.

### The look: light, post, grade

- **The house look (3 Dec 2026, PRO-3D-002): a new 3D area starts from `startArea3d`** (`lib/star/houseLook/startArea3d.ts`). It gives the shared renderer, the tone curve and exposure, the sky light and sun for a named lighting (day, goldenHour, evening, night, indoorWarm, indoorCool, floodlit), haze, reflections, shadows, Look H's finishing pass (off on Low) and the governor. The numbers are in `lib/star/houseLook/baseline.ts`, each copied from the garden, the house or the stadium. Draw with `area.render(scene, camera)`, never `renderer.render`. A different look on purpose: `own: { ..., reason: "..." }`. `npm run look:guard` (`scripts/look-guard.mjs`) lists every file that still sets its look by hand and fails on a new one. On it today: karting, the story places. Plan and order for the rest: `docs/plans/LOOK_FOUNDATION.md`. Stills: `node scripts/look-shots.mjs <tag> <port>`. Also: `bake: "shop" | "casino"` (the set's baked light), `msaa`, `renderer` (bring your own surface), `govern:false` + `area.setPass` (an area with its own governor). On it since 3 Dec 2026 (round 4): the shop and casino interiors. The signing room and office keep their own look (faces; see the plan's section 12).
- **House materials (3 Dec 2026): grass, tarmac, tile, walls and floors come from `lib/star/houseLook/materials.ts`** (`loadHouseMaterials`). 14 named surfaces, each with a real size in metres per repeat; the surface is built in metres (`groundGeometry`, `stripedGround`, `wallGeometry`, `boxGeometryM`), tinted by colour, shared between areas, colour picture only on Low. `npm run materials:guard` (`scripts/materials-guard.mjs`) counts who is on them (report only). On them today: karting ground and track, the story places. List, how to use, order for the rest: `docs/plans/HOUSE_MATERIALS.md`. Stills without a dev server: `node scripts/material-shots.mjs <tag> light`.
- **House scenery (3 Dec 2026): the sky, the trees and what is past the play area come from `lib/star/houseLook/scenery.ts`** (`houseScenery(THREE, scene, { area, tier, look, sun, mats })`, nothing downloaded). `sky()` paints the lighting's sky (clouds, the sun where the light is; numbers in `baseline.ts` `HOUSE_SKY`) and draws it through the tone curve, so Low and High agree. `trees(spots)` are the garden's low-poly trees (`garden3d/lowPolyTrees.ts`, five kinds, 6 to 12 m, one InstancedMesh a kind; `ringSpots`, `rowSpots`, `clumpSpots` place them). `backdrop({ kind: "country" | "town", inner })` is the far ground, tree line and rooftops, so the ground never ends in a line. Also `bushes`, `hedge`, `tufts`, `fence`, and `blob` (a soft shadow patch where there is no shadow map). Place the sun before calling `sky()`. `npm run materials:guard` now also counts who is on it. On it today: karting, the four outdoor story places. Plain English and stills: `docs/plans/LOOK_FOUNDATION.md` section 10; stills: `node scripts/scenery-shots.mjs <tag> light`.
- **Contact shadows and the stadium at night (4 Dec 2026, 3D audit fixes).** Every person, car and kart gets a soft dark patch under its feet from `lib/star/three3d/contactShadows.ts` (`installContactShadows(THREE, scene)`: one instanced draw, finds the skinned people itself, follows the feet bones, fades with height; strong where there is no shadow map, faint where there is). `startArea3d` installs it (`area.contact`; `contactShadows: false` to opt out, `userData.noContactShadow` on one person). The garden, house, street, compound, casino and shop call it directly. The floodlit ceremonies (farewell, ovation) stand in a whole bowl from `lib/star/houseLook/stadiumNight.ts` (`stadiumNight(THREE, scene, { mats, shape, terraces, seat, boards })`, Dec 2026): one cross-section swept round the pitch with rounded corners (the sums: `lib/star/houseLook/bowl.ts`, `bowlPath`/`bowlDims`/`bowlSpots`), so the stands wrap round; lower terraces, an upper tier, a roof with a lit strip, floodlights on the roof's edge with a glow worked out in a shader (no lights, no picture), and the boards on the same line. 7 draws for the whole ground. The crowd kit fills both tiers from `bowlSpots`. Test: `tests/star/stadiumBowl.mts`. Before/after stills and costs: `docs/plans/stadium/`.
- Look H ("Console Realism") is one call: `lib/star/style3d/real/look.ts`. Parts: sky and light `real/tod.ts` (day / golden / night), pitch `real/pitch.ts`, stadium `real/arena.ts`, ball `real/ball.ts`, the broadcast pass `real/post.ts`, files `real/assets.ts` (`public/star/h3d`).
- **Broadcast-matte (17 Dec 2026, Harry: "the pitch is flat and shiny … the players a bit too shiny").** The grass keeps a fifth of its mirror light (`pitch.ts` `PITCH_SPEC`), is rough everywhere, and grows a finer blade layer near the camera; worn goalmouths go yellow then to soil. People: one roughness and sky reflection for every man (`tod.ts` `PERSON_ROUGH` 0.86, `PERSON_ENV` 0.55, set in `dressPeople`), kit cloth 0.8 / shorts 0.74 / boots 0.38. The rim light is about half, bloom only on the lamps (higher thresholds). Night: the sky at 0.06 (its photo's town glow read as dusk), the crowd at 0.42. Stills: `.recordings/look-pitch/` (git-ignored).
- Scenes that build their own world (garden, shop) get look H from `lib/star/style3d/real/enhance.ts`. Drills get it from `lib/star/style3d/real/play3dH.ts`.
- **Vivid look (17 Dec 2026, Harry: "colours are dull").** A named look, off by default: `vivid` on `createRealLook` (`real/look.ts`: more colour, firmer contrast, darks held down, little bloom or vignette) and the crowd in club colours (`real/arena.ts` `setVivid`). The UCL video uses it. In the game only on a test page: `?look=vivid` on any `/star-*-dev` page that uses `play3dH` (e.g. `/star-goal-recreate2-dev?look=vivid`); never on `/star-dev` (`play3dH.ts` `vividFromUrl`). Turning it on in the game is Harry's call.
- The dials: `lib/star/look/params.ts`. The tuned values: `lib/star/look/tuned.ts` (written by `scripts/look-tuner`, not by hand; read its README).
- Baked light (shade, sun, bounce, worked out once in Blender): `lib/star/look/bakedLight.ts`, made by `tools/bake3d` (read its README), files in `public/star/bake`.
- The colour grade is a 3D LUT: `tools/look/build_lut.py`, `tools/look/derive_lut.py`, files in `public/star/look`.
- The five art styles for the style test are data: `lib/star/style3d/styles.ts`, put on a scene by `lib/star/style3d/kit.ts`, post pass `lib/star/style3d/post.ts`.
- `lib/star/style3d/realGameLook.ts` holds the real game's New | Old camera and player light.
- Stylised bodies (cel / toon look) are being added by another builder. The inputs for the three test bodies are in `tools/modeltest`.

### Quality, the governor and the frame meter

- Quality tiers: `lib/star/three3d/quality.ts`. `TIER_PROFILES` has low / medium / high (pixel caps, antialias, shadows, fps cap, outlines, how many live characters). Auto picks from the device. Pick the tier BEFORE you make the renderer.
- One renderer for all scenes, warm-up, cached loads, dynamic resolution, frame gate: `lib/star/three3d/perf.ts` (`acquireRenderer`, `warmUp`, `loadGltfCached`, `DynamicResolution`, `FrameGate`). Its header lists the steps to adopt.
- The governor: `lib/star/three3d/governor.ts` (the rule: steps down if the middle frame is over ~22 ms for 2.5 s, but only to rung 2; rungs 3–4 need under 30 fps for 5 s; back up after 8 s; one-off long frames and the 1 s after `hush()` — a chance start or camera cut — are not judged) and `lib/star/three3d/governThree.ts` (what a rung does: pixel ratio, shadows, post). A phone opens on Medium and stays there while it keeps up. Call `governScene(...)` once and `g.frame(now)` each drawn frame. Add `?gov=0` to any page to switch stepping off while you measure one tier.
- The frame meter: `lib/star/three3d/frameMeter.ts`. Shows fps, worst frame, draw calls, triangles, shadow and skinned draws, post passes, JS ms, tier and rung. Add `?fps=1` to any page (`?fps=0` hides it; admins and testers see it anyway). The numbers are also on `window.__frame3d`.
- **3D quality look (12 Oct 2026):** Medium and Low buy High's look back cheaply instead of switching it off.  Round 2: Low runs High's own grade per place and time of day in the tone map (`real/toneGrade.ts`). Settings → Look → "3D quality look: New | Old" (`lib/star/three3d/tierLook.ts`, row `tierLook3d`; `?tierlook=old|new` on any page). What each tier gets and what it costs: "3D quality look: Medium and Low" below.
- **Android phones (27 Nov 2026, Mikey's Galaxy S20 lag):** `lib/star/three3d/quality.ts` `gpuClass` / `deviceCaps` — phone GPUs are never "high" (the S20's Mali-G77 and Adreno 650 are "android-mid"); on Android and other non-Apple phones the one renderer is capped at 1.5 pixels per point (1.75 on 2022+ chips, fewer on a big screen), whatever a place asks for (`perf.ts` `applyPixelCap`). Then `lib/star/three3d/resScale.ts` lowers the resolution first (down in ~1.2 s of slow frames, up after 6 s at full rate, never under 1 pixel per point), and only then the governor drops shadows and post (on Android its ordinary rule may go to rung 4). Apple and desktop: unchanged. `?pxcap=0` on any page = as before (no cap, no scaler). Tests: `tests/star/recover3d.mts`.
- **A place closed mid-load can't take the renderer** (27 Nov 2026): `acquireRenderer` throws `AbandonedScene3d` for a box that is no longer on the page (the 3D phone's house still loading when you went to a match took the match's 3D canvas: a blank pitch). A screen's catch should stay quiet when it is already closed. Never call `renderer.setAnimationLoop(null)` from a place that is not the owner (`isOwner()`): it stops the next place's loop. `components/star/Reload3d.tsx` is the "Tap to reload 3D" every fallback shows.
- **3D heals itself** (27 Nov 2026, Harry: "it just shows like a frozen screen … we should never have a feature where we have to press tap to reload"): when the phone takes a 3D picture away (WebGL context lost) or a build fails, the place rebuilds on a fresh renderer silently, twice a minute at most (`lib/star/three3d/autoHeal.ts` `afterLoss`); only then its fallback ("Tap to reload 3D", the drawn garden, "3D ↻"). The Home player (`ToonHomePlayer.tsx`, its own context, kept between visits) used to keep a dead canvas and put it back on every return to Home: a blank box, then Chrome's grey sad-face box. Now it is rebuilt. Garden and house: two silent rebuilds (was one); the match: two automatic rebuilds before "3D ↻". Test: `tests/star/recover3d.mts` part 7.
- The frame meter's last two lines show the GPU name, its class, the pixel cap and the automatic resolution. `?fps=1` once keeps it on for that phone (`?fps=0` turns it off).
- The speed recorder (27 Nov 2026, FACT-3D-003): for team accounts and `?fps=1` phones, one sample every 5 s (screen, 3D place, recent taps, fps, worst frame, draws, pixel ratio, rung, GPU, device) goes to Supabase `star_perf_samples` and PostHog `perf_sample`; a red dot top-right and "● recording" on the meter while it runs. Read playtests with `npx tsx scripts/perf-report.mts --since 24h --device S20`. A loading screen can name itself with `data-perf-loading="garden"` (or `perfLoading()` in `lib/star/perfRecorder.ts`).
- **Lag and loading plan (28 Nov 2026, `docs/plans/LAG_AND_LOADING_PLAN_2026-11-28.md`):**
  - Each phone remembers the rung each place last ended on, across days (`governor.ts` `placeRung`, localStorage `kib-gov-place-v1`, forgotten after 21 days or on another chip); a place opens there. Pass the place's name to `sessionStartTier(tier, "garden")` and to the `Governor`. A phone new to a place reads `lib/star/three3d/startRungs.ts` (GPU family x place, made from real phones by `npx tsx scripts/perf-start-rungs.mts --write` once `star_perf_samples` has samples; empty until then). Test: `tests/star/govPlaceMemory.mts`.
  - Home preloads only the places this career can enter, plus the one next place once it is close (`lib/star/places/placeList.ts` `homePreloadList`). Add a new place there.
  - One parse per model file per session (built, OFF by default): with `?modelcache=1`, `loadGltfCached` keeps the first parse (`lib/star/three3d/modelCache.ts`) and hands each caller its own copy (objects, geometries, materials, textures sharing the decoded picture, clips), so a place may change or dispose its copy freely. Phones keep at most 48 MB, computers 160 MB. Measured here it saved nothing beyond run-to-run noise (a revisit's time is building the place and its shaders), so it stays off until a phone shows a gain (`MODEL_CACHE_DEFAULT`). Test: `tests/star/modelCache.mts`.
  - Computers load plain models, phones and tablets the packed KTX2 twins (`ktx2.ts` `packedModelsForThisDevice`): a twin is 66% bigger to download but a quarter of the graphics memory. 35 pairs: 10.5 MB less for a computer. `?ktx2desktop=1` = as before.
  - `prewarm(place)` (`lib/star/places/prewarm.ts`): files downloaded and models parsed into that cache before you enter. For the transition clips: call it when a clip towards a place starts. One place at a time; not on Save-Data or 2G; never shaders (the place's own `warmUp` builds them).
  - The size guard (`scripts/size-guard.mjs`, inside `npm run build`): each place's files against its byte budget, and the first load of /star-dev, in `lib/star/places/placeBudgets.json`. A new folder of 3D files for a place goes into that file. Ceilings only go down.
- The build machine has NO graphics chip. Frame times here are 10 to 100 times a phone's. Read percentages, never milliseconds. A phone is the only true judge.
- `scripts/perf3d` measures a scene without Next (read its README).
- **Speed pass 2 (9 Oct 2026): same picture, less work.** Each saving has a switch so a before/after still can be taken:
  - Shadow cache: `lib/star/three3d/shadowCache.ts`. Still things go into the shadow map once; only movers are drawn on top each frame. People cast from a lighter "shadow body". Off: `?shadowcache=0`, `?shadowbody=0`.
  - Lights only where they reach: `lib/star/three3d/lightReach.ts`. A dark light leaves the shader; far materials skip the lamp loop. Off: `?lightreach=0`.
  - Off-screen people are not drawn: `lib/star/three3d/cullPeople.ts` (`cullSkinned`). Off: `?cullpeople=0`.
  - Packed pictures: `lib/star/three3d/ktx2.ts` (`loadPicture3d`) tries a `.ktx2` beside the WebP and falls back on any failure. Make them with `scripts/perf3d/ktx2-textures.mjs`. Transcoder: `public/star/three/basis`. Off: `?ktx2=0`.
  - Baked light: `lib/star/look/bakedLight.ts`, sets in `tools/bake3d/sets` (stadium, garden, shop, casino). Off: `?bake=0`. **Patch it at build time with `bakedLightNow`** (lag pass 3): its pictures arrive later and switch it on by a uniform. Patching when they arrived built every lit shader twice, the second time mid-play.
  - Proof: `node scripts/perf3d/proof.mjs <garden|shop|casino|career|cut> '{...}' --split --out=DIR` gives a before and after still and the counters.

### Files must be packed small: meshopt

- Every GLB the game loads is packed with meshopt by `scripts/perf3d/shrink-models.mjs`. **Every GLTFLoader must call `withMeshopt(loader)`** (`lib/star/three3d/meshopt.ts`) before loading. A loader without it fails.
- Every GLB needs a `POLICY` line in `scripts/perf3d/shrink-models.mjs`. The policy says which vertex data may be made small, because some code reads raw vertices (`people3d.ts`, `dressInKit`, the garden's pieces).
- Props, boots and cars stay Draco where Draco is smaller.
- **Loading (speed job B, 9 Oct 2026).** `withMeshopt` also hooks every three.js loader to ask for `/star/x?v=<hash>` (`lib/star/three3d/assetUrl.ts`); `next.config.mjs` serves those as immutable and regenerates the hash list (`lib/star/three3d/assetVersions.ts`, by `scripts/perf3d/asset-versions.mjs`) at every build. A new or changed file needs nothing else; `tests/star/assetLoading.mts` fails if the committed list is stale.
- **Look H scenes compile with `hEnh.compile(scene, camera)`** (`lib/star/style3d/real/enhance.ts`), never `renderer.compileAsync` alone: look H draws into its pass's picture, whose shaders differ from the screen's, so a screen compile is wasted and the first frame builds everything again (the garden's and casino's 9–11 s first frame here).
- The 3D shop's generated items have KTX2 twins (`*-hf.ktx2.glb`, `tools/shop3d/ktx2_items.mjs`): pictures stay packed on the chip. After changing a `*-hf.glb`, re-run that tool.

### Cameras

- `lib/star/three3d/followCam.ts` — camera D, the walking camera of every walkable 3D area (house, garden New, 3D shop, casino New; 20 Nov 2026): 4.0 m behind, centred, 2.75 m up (zoomed out on 28 Nov 2026; was 2.5 m and 2.2 m); pinch / wheel zooms out to 5.4 m (was 4.4 m) (remembered per device). Walls: the boom eases in along its own line and back out (`FollowBoom`, `capOnLine`), never nearer his head than 1.25 m (`riseForMin`), he fades a little only if a ceiling stops the rise (`followFade`); his steps go straight into the camera (`FollowCarry`); walking straight at it, it backs off instead of swinging over him. Test: `tests/star/followCam.mts`. Film: `scripts/film/scenes/follow-cam-d.mjs`.
- `lib/star/three3d/viewCam.ts` — first person | third person for every walk-around 3D place (28 Nov 2026): the eye button (`components/star/ViewToggle3D.tsx`) switches; each scene places camera D as before, then `ViewCam.place()` blends it to his eyes (0.4 s, up and over his head), hides him while the camera is in his head, and steps back out to third person while he uses something. Remembered per device (`kib-3d-view`). Test: `tests/star/viewCam.mts`.
- `lib/star/three3d/orbitCam.ts` — the look-around camera for the garden and shop (drag turns, eased, tilt held, never under the floor). Test: `tests/star/orbitCam.mts`.
- `lib/star/three3d/proClubsCam.ts` — the Pro Clubs camera (EA FC "be the player"): 7 m behind and 3.3 m up ONE man, heading to the goal he attacks turned 35% with his run (never more than 70° off), the look point leaning to a ball within 30 m. Pure (pitch metres in, camera out); `toThree` for a play3d scene. First used by the goal recreations; not in the career yet.
- `lib/star/three3d/practiceCam.ts` — the 3D drills' camera: behind your shoulder, turns on its own towards what it frames, never turned by your stick, ball-track for crosses, peek, and PLAY mode for Free Roam (frames the play: tight with the ball, turns to the ball and pulls back when it's away, slides ahead of your run). Test: `tests/star/practiceCam.mts`.
- `lib/star/three3d/drillView.ts` — the drills' camera choice (3 Dec 2026, Harry: "some drills fully first person, over the shoulder, wider"): First person | Over the shoulder | Wide. A drill declares the views it allows and its default (`views` on a Play3D `DrillSession`); the round camera button (`components/star/DrillViewButton.tsx`, `useDrillView`) cycles them and the choice is kept per drill on the device (`?view=first|shoulder|wide` on a test page). `drillViewPose` only moves the camera: the heading the stick and the swipe use, every size and every rule stay the drill's own. First person hides your own body. Wired into every Play3D drill (Two Touch, Keep-ups, Free Roam and Wembley: shoulder and wide only, the ball at your feet is out of sight from your eyes on an upright phone) and the crossbar challenge (`lib/star/training3d/scene.ts`).
- The real match's 3D camera is `lib/star/style3d/gameCam.ts` (25 Dec 2026): behind and above the ball, looking the way you attack; a finger is matched to the grass under it, never pixel to pixel. See "The match camera, the crowd and the feel" at the end.

### Movement and animation helpers

- `lib/star/three3d/gait.ts` — stick push to speed, walk / jog / run / sprint choice, loop speed from ground speed (no foot slide), same-foot crossfade, stamina, pace to speeds.
- `lib/star/three3d/gaitBlend.ts` — the garden's and shop's legs (`GaitBlend`).
- `lib/star/three3d/runPosture.ts` — load-time fixes on the run loops: upright neck, lowered shoulders, running arms.
- `lib/star/three3d/footballAnims.ts` — load and play clips (`loadAnims3d`, `addClips`, `ClipPlayer`, `clipInfo`, `plantedAt`).
- `lib/star/three3d/animBlend.ts` — clean blending for every mode (9 Oct 2026). `FadeWeights`: a clip change fades from the pose he is in now, however many changes come inside one fade (no pop). `locoWeights` + `LocoPhase`: walk / jog / run / sprint mixed by real speed on one stride clock (no flicker, no foot slide, same foot down). `smoothYaw` / `turnTo`: turns ease in and out. `ClipPlayer.loco(speed)` and `GaitBlend` both run on it. Never write a new crossfade or gait picker: use these. Test: `tests/star/animSmooth.mts` (pops, foot slide, turns; `ANIM_OLD=1` measures the old code if its copies are put back).
- `lib/star/three3d/hipFit.ts` — every person's hip joints are fitted to the clip skeleton's hip width when he is made (`fitHipJoints`, called by `makePerson3d`), so a clip's feet land where the capture's did. Test: `tests/star/gaitWidth.mts` (see "People overhaul" at the end). `?hipfit=0` shows the old legs.
- `lib/star/three3d/stride.ts` (28 Nov 2026) — the walks and runs fitted to our bodies when a person is made (`fitStride`, from `makePerson3d` and `addClips`; cached per head, so nothing per frame). The capture's step width (walk 47% of the hip joints, jog crossing over) is a slim man's: our fuller legs and boots went 3 to 4 cm into each other. Each foot planted nearer the middle than `STRIDE_SHARE` (walk 96%, runs 64 to 68%) is moved out on every frame by leg IK, the stride, timing and knee lift kept. It also measures each clip's real ground speed on that body (`groundSpeedOf`): `ClipPlayer.loco` and the cut scenes (`clipsAt`'s `ground`) run the stride clock off it, so a flat foot slides 1 to 3 cm a step (the cut scenes' old fixed 1.35 m/s: 8 to 11 cm). `?stride=0` (tests: `STRIDE=0`) shows the old walk. Measure everything: `npx tsx scripts/walk3d/measure.mts --strips --out=DIR` (feet spacing, legs through each other, shorts, foot slide, shake, arms; strips front/back/side per build). `walk_confident` is a standing pose in its file: dealt to nobody (people/life.ts).
- Lighter walks (28 Nov 2026, Harry: "seems a bit heavy for some"): `stride.ts` `CARRIAGE` also stands the two Quaternius walks up (back 11° → 4°, neck 41° → 14° in front of upright, face level; `walk_formal`'s hands swing 7 → 16 cm, forward and back only). `?carriage=0` (tests: `CARRIAGE=0`) shows the old carriage. Steps a second and the rest: `npx tsx scripts/walk3d/gait.mts` (a fit young man: 1.8 to 2.0 at 1.3 to 1.5 m/s) and `scripts/walk3d/cadence.mts` (each man of the 22-man walk-out).
- Group walks keep their room (28 Nov 2026, Harry: "players walking through each other on the cut scene"): `cutscene/timeline.ts` `crowdOf` walks every group walk once, ahead of time, at 60 steps a second, from the script alone (seek(t) is unchanged): 0.85 m behind the man ahead (breathing ±0.12 m), a step aside of at most 0.22 m when held up, 0.55 m side by side, 0.75 m standing in a line, and never nearer than 0.7 m front to back on any frame. Legs follow the ground he really covers. Runs and sprints are left alone. `?spacing=0` (node: `SPACING=0`) shows the old walk. Test: `tests/star/walkSpacing.mts`; the frame-by-frame sheet: `scripts/walk3d/spacing.mts` + `spacing_sheet.py`.
- `lib/star/three3d/locomotion.ts` — `footMark`: each loop's left-foot moment, measured off the motion (the capture's own plant marks put the sprint on the wrong foot).
- `lib/star/motionLook.ts` — Settings → Look → Motion: Mocap / Old.
- Walking in every walk-around place: a tap, the stick and the keys (3 Dec 2026, Harry: "you can't even click to move anymore"). `lib/star/tapWalk.ts` `tapFloorPoint` + `walkToTap`: a tap ALWAYS walks you that way. A tap on a wall, the sky, a roof or far away used to do nothing in every place; now you walk as far towards it as the floor goes. `TAP_HOLD_MS`: a press held up to 2.5 s is still a tap in the world kit's places (was 0.6 s). `lib/star/world3d/stickWalk.ts` `makeStickWalk`: the on-screen stick (`Stick` from `components/star/Shop3D.tsx`) and W A S D / the arrows for the world kit's places and the story places, which had only the tap (controller `setStick(x, y)`); it walks you on the same legs and round the same walls as a tap. Any new walk-around place must have all three.
- Measure it: `node scripts/star-sandbox/tap-to-move.mjs` (dev server on 3147) opens every walk-around place at phone size, enters it as a player does, and checks one floor tap, eight taps all over the picture, a slow press, the keys and the stick. `--only`, `--exact`, `--shots DIR`, `--json`. The compound chain as the career wires it (the drive, the gym door and back, reception, canteen): `/star-drive3d-dev?career=1`.

### engineFrame: the 2D game decides, 3D only draws

`lib/star/engineFrame.ts` is the record of one frame of the real 2D match: every man where the 2D picture put him, the keeper and his dive, the ball with height, the aim arrow, the camera. `CanvasMatch` fills it when a screen wraps the match in `EngineFrameContext`. `lib/star/style3d/engineView.ts` draws it. **3D reads; it never simulates and never writes back.** The 2D canvas keeps running underneath, invisible, and takes every touch. Test: `tests/star/engineFrameKeeper.mts`.

Pitch units: x across 0 to 68 (goal centre 34), y out from the goal line, z up. In three.js: X = x - 34, Y = z, Z = y.

### Filming

- `lib/star/frameStep.ts` — the contract `window.__frameStep = { duration, seek(t), timeline? }`.
- `lib/star/virtualClock.ts` — `?clock=virtual` freezes the page clock.
- `scripts/film/frames3d.mjs` — see section 3, step 7.

---

## 3. Animations, step by step

### Where the clips come from

| Set | Made by | Output |
|---|---|---|
| Real motion capture (CMU Graphics Lab database, free for all uses) | `tools/mocap3d` (read its README) | `public/star/anims3d/mocap.glb` (the people) and `mocap-ual.glb` (the old shop / garden footballer) |
| Hand-made clips (kicks, drills, keeper, casino) | `tools/anims3d/build.py` with clips in `tools/anims3d/clips.py`, rigs in `tools/anims3d/rig.py` | `public/star/anims3d/football.glb`, `casino.glb` and the `-ual` copies |
| Garden extras (Quaternius UAL clips) | `tools/garden3d/build_anims.py` | `public/star/garden3d/anims.glb` |
| Ovation hugs, dap-ups, claps (both men posed together in Blender) | `tools/ovation3d/author_greetings.py` | `public/star/ovation3d/greetings.glb` |
| Keyed by hand (keeper dives, tackles, knee slide: no free capture exists) | `tools/mocap3d/keyed.py` | inside `mocap.glb` |

Settings → Look → Motion: Mocap plays the capture clips over the hand-made ones BY NAME. Old plays the hand-made ones as before.

### How a capture becomes a clip (`tools/mocap3d/retarget.py`)

1. Read the CMU skeleton and motion (`cmu.py`).
2. Give each of our bones the actor's world turn.
3. Shins and forearms swing only (hinges).
4. The hips go where the actor's pelvis went, scaled by leg length.
5. Each ankle is put where the actor's ankle went (two-bone IK) and pinned while planted.
6. Loops: find the cycle, take the travel out (the game moves the man), close the seam.
7. Resample to 30 fps. Measure the moments the game needs (contact, ball spot, root motion, touches, foot plants) and write them into the file as `clips[name]`.

The retarget is driven by a bone-name table, so a new skeleton is config, not code. See "A new body" in `tools/mocap3d/README.md`.

### Load-time fixes

When `lib/star/three3d/footballAnims.ts` loads the mocap file it fixes it once: `levelMocapHeads` takes the sideways head tilt out of the standing and moving loops, and `uprightRunPosture` (`lib/star/three3d/runPosture.ts`) brings the neck up, lowers the shoulders and sets the running arms. Test: `tests/star/runPosture.mts`.

### Add a clip, step by step

1. **Pick the capture.** Browse mocap.cs.cmu.edu by subject. A trial is `SS_TT` (subject, trial). Note the seconds you want.
2. **Add an entry** to `CLIPS` in `tools/mocap3d/clipdefs.py`. Fields are listed at the top of `tools/mocap3d/make.py` (`trial`, `cut`, `loop`, `mirror`, `moments`, `end`, `inplace`, `hold`, `src_edit`, `adapted`). If the capture needs a small change, write a `src_edit` helper there (`arms_up` is a good model) and set `adapted="what you changed"`.
3. **Fetch and build.** `python3 tools/mocap3d/fetch.py --out /tmp/cmu` then `python3 tools/mocap3d/build.py --cmu /tmp/cmu`. Python 3 and numpy only. It writes both GLBs and packs them. It prints FOOT SLIDE per clip.
4. **Look at it.** `python3 tools/mocap3d/look.py ...` (command in the README) renders the clip on the real body.
5. **Credit it.** Add the trial to `public/star/anims3d/LICENSE-mocap.txt` and the list in `tools/mocap3d/README.md`.
6. **Play it** (next sections).
7. **Check it** frame by frame (below).

For a clip with no capture, key it by hand in `tools/mocap3d/keyed.py` (keeper dives are the model) or in `tools/anims3d/clips.py` for the old set. Keyed clips pass through `steady()` there (no knee/elbow flips); `tests/star/animSmooth.mts` checks no bone turns over 60° in one 60 fps frame.

### Play a clip in a scene

- People3d bodies: `const g = await loadAnims3d(loader, "football")`, then `addClips(T, person, g)`, then `new ClipPlayer(T, person.mixer, person.actions).play("name", { once: true, onEnd })`. `clipInfo(g, "name")` gives `contact`, `ball`, `end`, `plants`. The big comment at the top of `lib/star/three3d/footballAnims.ts` lists every football clip and its timings.
- The 3D drills pick moves in `lib/star/play3d/scene.ts` (search for `celebrate_fist`).
- Gait (idle / walk / jog / run / sprint on a stick): `lib/star/three3d/gait.ts` and `lib/star/three3d/gaitBlend.ts`. Motion: Old skips all of it (check `motionLook()`).
- Cut scenes ask for a clip by a short name; `lib/star/cutscene/presets/clips.ts` (`CLIP_ALIASES`) maps the name to the real clip, with stand-ins in order. The first clip the body has wins.
- Every clip you add must also work on the old footballer (`mocap-ual.glb`) or the scene must fall back.

### Check it frame by frame

The build machine draws 1 to 5 seconds a frame, so a real-time clip stutters. Freeze the clock instead:

```bash
node scripts/film/frames3d.mjs "http://localhost:PORT/star-3d-bench-dev/scene?style=mix&scene=play3d&demo=dribble-shoot&clean=1" --out /abs/frames/play
python3 scripts/film/frames3d_encode.py /abs/frames/play /abs/out/play.mp4 --every 6
```

The tool calls `window.__frameStep.seek(t)`, screenshots, steps 1/30 s. It is resumable. Open the contact sheet before you trust the video. `scripts/film/README.md` has every option and the scripted-input format. For people on the bench page use `window.__people.hold(t)`.

### Worked example: add a celebration clip

Goal: a knee-slide-free "arms wide, spin" celebration called `celebrate_spin`.

1. Find a CMU trial of someone turning with arms out. Say it is `16_02`, seconds 0.5 to 3.0.
2. In `tools/mocap3d/clipdefs.py`, next to `celebrate_airplane`, add:
   `"celebrate_spin": dict(trial="16_02", cut=(0.5, 3.0), inplace=True, hold=0.3),`
   If the arms are low, add `src_edit=arms_wide(0.3, 0.6, 2.0, 2.6)` and `adapted="a real turn with the arms held out"`.
3. `python3 tools/mocap3d/fetch.py --out /tmp/cmu && python3 tools/mocap3d/build.py --cmu /tmp/cmu`. Read the FOOT SLIDE line. Under a few cm is good.
4. Add the trial to `public/star/anims3d/LICENSE-mocap.txt`.
5. Make cut scenes able to ask for it. In `lib/star/cutscene/presets/clips.ts` add
   `"celebrate-spin": [{ clip: "celebrate_spin" }, { clip: "celebrate_fist" }, { clip: "celebrate" }],`
   so a body without the clip still celebrates.
6. For a 3D drill, return it from the `celebrate` case in `lib/star/play3d/scene.ts`, and add its length to the one-shot handling beside `celebrate_fist`.
7. Run `node scripts/run-star-tests.mjs cutscene play3d runPosture` and `npx tsc --noEmit`.
8. Film it: `frames3d.mjs` on `/star-3d-bench-dev/scene?scene=director&fixture=goal&clean=1`, encode, look at the sheet.
9. If your new clip is a run or walk loop, add its name to `RUN_POSTURE_CLIPS` in `lib/star/three3d/runPosture.ts`.

---

## 4. Models, step by step

### The Higgsfield route (picture to 3D)

Every generated shop item (6 cars, bike, jet, 9 homes, watches, jewellery, 7 boots, KIB can) and the three new test bodies were made this way.

1. **Picture.** Higgsfield `generate_image` with the model `gpt_image_2_5`. Ask for a plain, unbranded, centred subject on a clean background. For a body: a neutral standing pose. **No real brands, logos, badges, plates or real faces.**
2. **3D.** Higgsfield `generate_3d` with `image_to_3d` (Tripo H3.1; run `models_explore(type:'3d')` for the current id). Use `get_cost:true` first. A model costs about 9 to 12 credits.
3. **Whose account?** One shared account: Harry's Higgsfield, connected in Leo's and Mikey's claude.ai too. So credits are shared.
   - Check the balance first (Higgsfield `balance` tool). **Keep a floor of about 60 credits.** Below that, stop and ask Harry.
   - Rule of thumb: about 9 to 12 credits per 3D model, about 0.5 per concept picture. Use `get_cost:true` to preflight.
   - Put the cost in the commit message, e.g. `Higgsfield: 9.25 credits`.
   - Log each model in the folder's `LICENSE.txt` as Higgsfield-generated (step 6).
   - Do not pay twice for the same picture: keep the picture and the raw GLB (see `tools/models3d/examples/hf-car`).
4. **Prep.** `tools/models3d/prep.mjs raw.glb out.glb 24000` welds, simplifies to the triangle limit and shrinks textures to 1024 px. Cars also go through `tools/models3d/deplate.mjs` (paints out invented number plates). `info.mjs` shows the result. Read `tools/models3d/README.md`.
5. **Pack.** Add a `POLICY` line in `scripts/perf3d/shrink-models.mjs` (shop items copy the existing `{ q: /.*/, webp: true }`), then run it: `node scripts/perf3d/shrink-models.mjs star/shop3d/items/your-file.glb`.
6. **Licence.** Add the file to the folder's `LICENSE.txt` (see the Higgsfield lines in `public/star/shop3d/LICENSE.txt`): what made it, no brands.
7. **Wire it in.** Shop: add the display and item in `lib/star/shop3d/catalogue.ts`, place it in `lib/star/shop3d/scene.ts`, and check it with `tests/star/shop3d.mts`. Garden: a piece in `lib/star/garden3d/scene.ts`. Load with `loadGltfCached` and `withMeshopt`.

### Limits

- At most 25,000 triangles per model. Cars and boots land near 22 to 24k. People are lighter.
- Textures at most 1024 px.
- About 400 KB a file after packing. Check with `ls -l`.
- Shop look H rule: a showpiece must not add draw calls. See "lighter showpieces" in recent changes.
- `tests/star/assets3d.mts` and `lib/star/assets3dManifest.ts` list the 3D files; keep them in step.

### A new body (a person, not a prop)

The body must be fitted to the game skeleton or the clips will not play on it. `tools/modeltest/fit.py` does this (read its README): scale to the MakeHuman crotch height, find the joints in the mesh, weight, bend into the MakeHuman rest pose, move the bone heads onto his joints, export. `tools/modeltest/addclips.mjs` copies the mocap clips on by bone name. The three test bodies c1, c2, c3 and everything they came from are in `tools/modeltest`.

---

## 5. Rules that bite

- **Measure every change to a person** (RUL-3D-036): before and after through `scripts/lookcheck/lookcheck.py` (read its README), then look.

1. **Decide, don't toggle (RUL-UI-001, 12 Oct 2026).** A new look replaces the old one; no new New | Old row. The few rows left are in `lib/star/lookRows.ts`. Never restyle `sceneOld.ts` or `components/star/legacy/`. Never delete an old option unasked.
2. **ONE ENGINE.** Every screen that plays 2D football runs the real match through `EnginePlay` (`components/star/EnginePlay.tsx`). Read `.claude/skills/one-engine/SKILL.md`. `scripts/one-engine-guard.mjs` runs inside `npm run build` and blocks the deploy. Never add to `KNOWN_COPIES`, raise `CEILING`, touch the canary, or remove the guard.
3. **The 3D exception.** Fully 3D games (move around, touch, keep-ups, headers, volleys, Free Roam, the dribble run) have their OWN physics and rules in `lib/star/play3d`. They never import from or change `lib/star/canvasEngine.ts`. Shared basics (ball size, gravity, how skills scale a kick) come from the one shared file `lib/star/play3d/constants.ts`. The 3D view of the real match is not an exception: it only draws (section 2, engineFrame).
4. **Speed.** Do not add realtime lights or extra shadow-casting lights. Use the governor and the quality tiers. Draw nothing twice. Check one scene once, with the frame meter, and judge feel on a phone. Do not spend hours on software-GL timing.
5. **No real brands.** No real logos, badges, number plates, boot stripes or club crests in generated models, textures, LED boards or signs. Invented brands only. Say so in the LICENSE line.
6. **Playtest.** After any change to `lib/star/**`, `components/star/**` or `app/star-dev/**`, run the `star-playtest` agent (`.claude/agents/star-playtest.md`).
7. **Shared collision files.** `app/star-dev/page.tsx` (the phase machine), `lib/star/types.ts`, `lib/star/tuning.ts`, `lib/star/lookRows.ts`, `lib/adminGuides.ts`, `scripts/perf3d/shrink-models.mjs` and `CLAUDE.md` are edited by everyone. Keep edits there small and additive: one new phase, one new row, one new POLICY line. Never refactor them alone.
8. **Never tell Harry to `git pull` or `git checkout` locally.** Give a link or paste the file.
9. **Changes to the match engine file** `lib/star/canvasEngine.ts` fire a warning hook. Say so in your reply, run `node scripts/run-star-tests.mjs finishing keeper aiming outcomes`, and playtest.
10. **Admin pages** carry a page guide. If you change a button or a save on one, load `.claude/skills/admin-page-guide/SKILL.md`.
11. **Sizes are absolute; the camera only moves.** Every man, the keeper, the ball and the goal are real size (`SIZE3D` in `lib/star/style3d/size3d.ts`, all 1) on every 3D screen. A man's own build (playerLook height) sits on his model, never on his root. Never size anything from the screen, the camera's distance, pixels per metre, the field of view, the framing or the chance. `tests/star/size3d.mts` fails if you do.
12. **Every 3D area is full screen; only the camera angle changes** (Harry, 3 Dec 2026). Never a 3D view in a box on a page: the place fills the phone and the words and buttons sit over it. Drills may offer First person | Over the shoulder | Wide (`lib/star/three3d/drillView.ts`). Every walk-around place has a tap, the stick and the keys. Details: `docs/plans/MOVEMENT_AND_FULLSCREEN.md`.

---

## 6. Staying up to date

Harry deploys to `main` at every major update. Your branch (Leo or Mikey) must start from it.

Before you start, every time:

```bash
git fetch origin main
git merge origin/main
```

If it conflicts in a shared file (section 5, rule 7), keep both sides' additions.

Then:

1. Read "Recent changes" below.
2. Run the 3D tests for what you will touch:

```bash
node scripts/run-star-tests.mjs perf3d play3d orbitCam practiceCam runPosture shop3d cutscene gameVersions assets3d
npx tsc --noEmit
```

   `node scripts/run-star-tests.mjs <words>` runs only test files whose name contains any word. Without words it runs all of `tests/star` four at a time.
3. Open the test page for your area (section 1) and look at it before you change it.
4. Check the paths in this page still exist: `node scripts/check-handbook-paths.mjs`.

Your session is a cloud container that clones the repo. **Anything only in your scratch folder is lost.** Commit sources (scripts, concept pictures, raw GLBs) under `tools/<area>/` with a README. Keep intermediate renders and logs out.

---

## 7. Recent changes (9 Oct 2026)

What landed today on Harry, newest first, one line each.

- Every Star Pass prize is a real thing, in 3D too (25 Dec 2026, list items O37 and V9). What each card gives you: `lib/star/passThings.ts` (`PASS_THINGS`, `passItem`, `handOver`). What it stands as: a ball `lib/star/ballDesign.ts` (match, garden and house read it); a car in your garden, garage and drive `lib/star/three3d/parkedCar.ts`, repainted by `lib/star/three3d/repaint.ts` (give it the paint AFTER `carPaint()`: `clone()` drops `onBeforeCompile`); the Golden Set and the plaques in your trophy room `lib/star/home3d/roomBuild.ts` (model: `tools/home3d/make_golden_set.mjs`); the night suit `lib/star/style3d/toon/clothes/casual.ts`. The tap-to-spin models lost Blender's by-position paint in the export: `tools/star-pass-art/paint_live3d.mjs` puts it back. Test: `tests/star/passThings.mts`.
- How people stand (25 Dec 2026): `lib/star/three3d/standing.ts` puts every person on their own two feet as the body is made: knee over foot, soles flat, feet still from idle to talk to wave. Three stances (weight left, right, even) shared out by id, yours is even; men at a desk sit with knees over feet (`smartSeat`). Measure with `scripts/people3d/kneeLine.mts`; test `standKnees`; `?stand=0` shows the old pose.
- Skill moves in the 3D match (25 Dec 2026): thirteen hand-made moves with the ball, either foot, and four clips for the man in front. Numbers in `tools/skillmoves/moves/`, one command builds and checks them all (`tools/skillmoves/README.md`) into `public/star/anims3d/skills.glb`. Which flick shows which move, by Technique: `lib/star/skillMoves.ts` (a look, never an odds). Played by `lib/star/style3d/skillPlay.ts`, called from `engineView.ts`. Test: `tests/star/skillMoves.mts`.
- UCL moves, Harry's eight notes (17 Dec 2026): no teleporting (men run at real speeds; `moves/check.mjs` `checkMotion`, fail over 9.5 m/s or a jump; `node moves/motion-test.mjs`), the vivid look (above), the net see-through on cameras in or behind it, a brighter ball with a glow and a trail, full-stretch saves, new cameras (GoPro in the top corner, ref cam, save cam, VAR monitor), VAR / injury / yellow moments, names and numbers on the backs and a FIFA-style name tag. Code: `docs/marketing/videos/ucl-imperialism/match3d/` (`director.mjs`, `moves/`); how the game's goal replays can take the cameras: `README-director.md`.

- Two new keyed clips in the shared set (17 Dec 2026, from the UCL imperialism video's move library): `bicycle_kick` and `show_card` in `tools/mocap3d/keyed_moves.py`, built into `public/star/anims3d/mocap.glb` and `mocap-ual.glb` (merged, shrunk, settled). The library itself (22 men + referee, every finish, saves, red cards, hugs, the overlap check) is `docs/marketing/videos/ucl-imperialism/match3d/moves/` (README); its planning code is pure Node so a game can import it later.
- Shop bloom, real-size jewellery, the casino dressed (4 Dec 2026, Harry: "casino needs alot of work texturally and to look interesting, that shop also has crazy bloom on the cars and the jewellery is massive"): the shop's picture-made vehicles drop their metal/rough maps for a showroom paint, a rough base under a soft clearcoat (High and Medium; `shop3d/scene.ts` `showroomPaint`, `isVehicleH`), the turntable spot is 75 (was 150) and the yellow, orange and white paints darker (`HF_TONE`); the watches are fitted to 8 cm and the necklaces to 30 cm (`SHOWPIECE_M`), each in a lit glass case on the counter (`CASE_X`, `CASE_SIZE`), the wall niches hold closed presentation boxes, and the card camera comes in over the case. The casino (Look New) is built from five new house materials (casinoCarpet, panelling, marble, felt, damask: `houseLook/roomCanvases.ts`, `docs/plans/HOUSE_MATERIALS.md`) and dressed by `casino3d/dressing.ts` (marble pillars with antique mirrors, slot banks at the doors, a cashier cage with its sign on top of the header, velvet ropes, light pools in one draw, felt wear). Stills and numbers: `docs/plans/LOOK_FOUNDATION.md` section 13, `docs/plans/look-moves/r5-*`.
- Jewellery that reads, a casino carpet laid in pieces, mirrors that reflect (4 Dec 2026, round 6): the counter card is a jeweller's counter shot (`shop3d/jewelDisplay.ts` `closeShot`, a 26 degree lens fitted to the piece's real size; the piece never grows), with soft glints on its bright metal (`makeSparkle`, one Points draw, under the glow threshold); every wall niche holds real-size velvet dressing (`dressNiches`: a ring tray, a bust with a necklace, a watch stand, a back board with five hanging necklaces and earrings; four shared materials, joined by freezeStatic). The casino floor is cut into lays of the same carpet (`casino3d/carpet.ts`: table rugs turned 45 degrees and 1.3x, the field left and right a quarter turn apart), every seam under a navy-and-gold border band or a runner (`tests/star/casinoCarpet.mts`); the pillar mirrors are smoked bronze glass reflecting a painted casino (`dressing.ts` `reflectCanvas`, a fake reflection map, no real-time reflection on any tier); the three neon signs share one picture and the slot cabinets one material. Stills and numbers: `docs/plans/LOOK_FOUNDATION.md` section 13 (round 6), `docs/plans/look-moves/r6-*`.

- Towns v2 (3 Dec 2026, Harry: "the area starts improving if your club becomes richer"; "a randomised layout and a re-skin"): the drive's streets have 4 upkeep steps (`lib/star/drive3d/upkeep.ts` `UPKEEP`, `dressStreets`, `lampPost`: potholes and boarded houses at 0, heritage lamps, benches, planters and dark tarmac at 3; boxes and house-look decals only), and each town has its own main road (`route.ts` `routeForTown`, roundabout arms in `Route.arms`, seeded sides in `mapPlaces.ts`). Test page `/star-drive3d-dev?career=1&upkeep=0..4&club=<club>&q=medium`. Tests `townRoads.mts`, `upkeep.mts`. Plan: `docs/plans/FREE_DRIVE_AND_MAP.md` section 12.
- Mini Soccer Star kick feel and celebration finish (4 Dec 2026, Mikey): `mss/impact.ts` (a synthesised low thump when match sound is on, a 0.16 s shake up to 9 cm), `EngineFrameObserver.hitStop` (CanvasMatch scales the clock to 6% for the first 0.07 s of a flight), a visible ball spin, `ShotCam.roll` (the flight camera leans up to 0.12 rad into a curl), a slow breath on the aim camera, `CelebCam` crowd cut (low on the touchline for the last 1.1 s of a celebration; `EngineFrame.celebLeft`), and MAN OF THE MATCH on a won three-chance match. Switches: Kick feel, Camera lean and breath, Celebration finish; all off in the game. Tests: `mssImpact.mts`, extra cases in `mssShotCam.mts`, `mssCelebCam.mts`. Not seen as a picture: a headless run took six shots, none scored, so the crowd cut and MOTM were not seen live.
- Mini Soccer Star test-area extras (4 Dec 2026, Mikey: ideas 1, 2, 3, 4, 6, 7, 9 of the playthrough review; not 8; 5 not built): `mss/hud.ts` (a tiny store the 3D view writes, the page reads), `app/star-mss-dev/MssOverlay.tsx` (coach hint bubble and pointing hand for the first three chances, the Win/Draw target bar over three chances, Rewind after a miss, two a match, Share/Save of a goal picture), `engineView.ts` `mssAimHud` (power % and a dotted fan on the aim), `fx.ts` weather (rain streaks, snow; follows the camera), `shotKind.ts` words by kind (Header!, Volley!, praise words). The goal picture is a still of the 3D canvas, not a video. Not built: the keeper-dive chance (needs the real engine). Not seen on a phone.
- Mini Soccer Star aim camera and 3D ball (3 Dec 2026, Mikey: "no zoom, lower, behind your head, slightly up; an actual ball model"): with the `yawOnly` switch the aim camera is rebuilt in `engineView.ts` (after `placeCamera`): 5.6 m behind the ball and 2.5 m up, looking 9 m ahead, fixed 62 degrees, turned round the ball by the swipe (`orbit.deg`); no tilt, pinch or wheel (checked headless: the wheel changes zoom with the switch off, not on). The kick screen draws the real ball model (`mssKickBall.ball3d`, set by `ContactBall` for a still ball; its picture stays as an invisible tap zone). Not verified: the sideways swipe itself (a headless mouse never started a turn, with the switch on or off).
- Mini Soccer Star ball and keeper (3 Dec 2026, Mikey: "the speed of the ball in the air, the curve and the weight"; four more clips): `mss/flightShape.ts` draws a shot bending 2.2x and arcing 1.45x as far as the engine's ball, easing back onto the engine's path over the last 7 m so every save and goal is the same (the trail follows the drawn ball); `keeperFx` makes the dive lunge 1.9x quicker and throws every dive off the ground (was high dives only). Switches "Ball arc and bend", "Keeper dive" on `/star-mss-dev`, off in the game. Tests: `mssFlightShape.mts`. "Defender closes in (slow)" (`EngineFrameObserver.pressSlow`, CanvasMatch calls `stepCommitted(dt * 0.28)` on the kick screen; the page sets pressure "full") and slow flight now 85% (was 55%: Mikey, "the ball moves too slowly"). Not seen as a picture. Players already face the ball (engineView `want = yawOf(...)`).
- Mini Soccer Star flow, rebuilt (3 Dec 2026, Mikey: "I want basically just have that mini soccer star system, but on our models"): the kick screen ("where do you strike it") is see-through (`ContactBall` `see3d`, `EngineFrameObserver.strike3d`) and `engineView.ts` draws the 3D pitch from the ball looking down your aim; the flight camera (`mss/shotCam.ts`) stays on the kicker's side, behind and above the shot, following the ball forward (no cut round to the goal); the flight can play slower (`flightRate`, CanvasMatch scales dt in `flight`; same physics steps); the trail is 110 soft dots over 1.2 s. All behind switches on `/star-mss-dev`, off in the game. Seen in a headless browser: the kick screen and the follow camera with its trail. Earlier notes below describe the first, smaller try.
- Mini Soccer Star look, phases A and B (3 Dec 2026, Mikey: "build an alternative version … with these exact features"; test page `/star-mss-dev` only, not in the game): `lib/star/style3d/mss/` — `flags.ts` (the switches, ALL OFF until a test page sets them), `fx.ts` (a faint swerve trail behind a fast ball, and a goal moment: glowing posts, a word on the net, confetti; looks only, read from `EngineFrame`), `shotKind.ts` (the word from the ball's own path: Curve Goal, Lob, Screamer, Tap-in, GOAL). One hook in `engineView.ts` that builds nothing while both switches are off. Already in the game, so not rebuilt: the ball's ground shadow, the net that bulges where the ball hits (`real/arena.ts`), the keeper staying down after a dive. Phase D, the shot camera (3 Dec 2026): `mss/shotCam.ts` is the plan (pure; a hard shot at the goal mouth in the attacking third: a close-up cut behind the ball for 0.45 s, a chase camera while the ball is 15+ m out, then a low camera behind the goal; it hands back when the ball stops or comes back out, 1.6 s after the result, or at once on a new chance; never longer than 5 s). `engineView.ts` applies it after `placeCamera(f)` only when its switch is on, lifts the stadium clips while it shows, and leaves a dev marker `window.__mssShot`. Looks only: the 2D match still decides and takes the touches. A free kick (`kind: "free_kick"`) gets a short close-up, then `wall`: a camera 3 m behind the taker, low, so the ball rises over the wall in view, then the goal-end camera. One shot, one film (`spent`): a rebound in the same flight does not start another. The celebration close-up (`mss/celebCam.ts`, own switch): after your goal the match camera moves in on your head along its own line of sight (3.4 m, 34° lens), eases in over 0.5 s, holds while `f.celebrating`, eases out; not while the shot camera shows. Dev markers: `window.__mssShot`, `window.__mssCeleb`. Tests: `mssShotCam.mts`, `mssCelebCam.mts`. Not seen on a real goal: the celebration and free-kick cameras (unit-tested only). Not built yet: slow motion on replays, rain. Tests: `tests/star/mssEffects.mts` (the flight camera `shotCam.ts` and its test went on 25 Dec 2026: the match camera follows the shot now). Seen: the film starts on real engine frames (a one-on-one: close-up then goal-end, no script errors). Not seen as a picture: the build machine drew 5 fps.
- The living houses (20 Nov 2026, Harry: "we need 3D FOR ALL OF them"): every home tier gets its own rooms (`lib/star/home3d/homes.ts` `LIVING_ROOMS`: starter studio; flat nook, lounge, bedroom, bathroom; penthouse open-plan lounge with kitchen island, bedroom, bathroom, terrace; house hallway, lounge, kitchen, bedroom, bathroom, trophy, garage; villa + dressing, gym, games, pool terrace; estate + cinema, garden terrace), built in `lib/star/home3d/livingRooms.ts` (doors `rooms.ts` `DOOR_LIVING`). Furniture is the Kenney Furniture Kit (CC0) packed into `public/star/home3d/furniture.glb` (`tools/home3d/make_furniture.py`, sources in `tools/home3d/kenney-furniture/`), placed by `lib/star/home3d/furniture.ts` (front = -z, tints by material name, joined into the room's still draws). Each room lists what can be used (`BuiltRoom.things`: sofa + TV, stocked fridge, bed, bathroom mirror, shower, coffee machine, treadmill, mat, pool table, loungers, cinema seats, trophy bench), its fx (TV picture, fridge door, shower water) and where team-mates sit (`guests`). `lib/star/world3d/houseLife.ts` runs it inside the real house (`scene.ts` `opts.living`): tap a thing, walk up, card, use (your body handed to a world-kit `Npc` for the clip, a can / cup / remote in the hand), team-mates cast from the people presets (1 starter … 4 estate, `GUESTS_BY_TIER`), tap to talk. A tier reaches the game when it is in `LIVING_TIERS`; every tier is on `/star-world3d-dev?place=house&tier=<tier>`. Shaded corners (`aoCorners`), art (`artPiece`), lamps that glow, filled shelves.
- The world kit, phase 1 (20 Nov 2026, Harry: every 3D area needs "characters interact with the world. Are they walking around?"; docs/research/world-3d-2026-11-20.md): `lib/star/world3d/`. Smart objects say how they are used (slots, facing, enter/loop/exit clips, card words); `SlotBook` stops two people taking one seat. People (`npc.ts` `Npc`, you included) walk on `tapWalk.ts`, play clips through `ClipPlayer` (no foot slide), never walk through each other (slow, step aside, hard push-out, re-route). Sitting is ONE capture (`sit_down`: held at 1.55 s to stay sat, played backwards to stand) because `sit_idle`/`stand_up` are cut 0.28 m off its feet; each body measures the underside of its seat and thighs (`measureSit` profile) and each seat says where its front edge is (`seatObject` `front`: hips 0.2 m behind it so the shins hang clear); seated hands rest on the thighs. The test page's debug `seats[].pierceCm` counts skin inside a seat (bench and sofa: 0). Team-mates are cast from `lib/star/people/presets.ts` `castScene` (head, build, hair, the drawn face). Routines on a `DayClock` (`routine.ts`, test `tests/star/routine.mts`); budget per tier (`budget.ts`: phone 4 moving / 8 present). Drink and look are added over the clip (look on the neck only: the toon neck is scaled, a turned head shears). Test page `/star-world3d-dev`; the game's house and garden are unchanged. The house now starts you far enough in for camera D's whole boom (`followCam.ts` `settledArrival`).
- Toon hair and head shapes (20 Nov 2026, Harry: "still more hairstyles, dreads are common in football, try and model new head shapes and hair"): 15 modelled hairstyles and 4 re-shaped heads for the people presets (section 2 "Modelled hair and new head shapes"; `tools/hair3d/README.md`). Presets grew to 72 player and 60 staff looks; locs, afro, high-top, twists and braids only on coily hair (`tests/star/peoplePresets.mts`). Nobody in the game changes yet.
- The 3D phone, live (20 Nov 2026, Harry, RUL-UI-008; in the game wherever 3D runs: `components/star/HousePhone.tsx`; test page `/star-phone3d-dev`): the house can open in his eyes (`Home3D` `pov`, `chrome={false}`, `onReady`; `startHome` option `pov`). `HomeController.setPov(k)` puts the camera on the straight line from his eyes (k 1, he is hidden) to the normal camera (k 0; he fades in once the camera is 0.75 m clear of his head), `null` = off; `hold(true)` draws one frame and stops the loop (the house behind the phone), `renderOnce()` draws one frame (filming). In pov he starts up to 1.4 m further into the room so the camera he pulls back to frames him. Absent, the house is exactly as before. The real phone (`PhoneHome` `fill`, `onPhoneHome`) sits on the glass with a CSS matrix3d. Videos are made frame by frame on `?film=1` (`window.__phone3dStep(ms)`).
- The 3D phone in the game (21 Nov 2026, Harry: "why does the phone transition to 3D not work?"; RUL-UI-008): `components/star/HousePhone.tsx` is the house and the phone as ONE screen in `app/star-dev/page.tsx` (phase `media` = phone up, phase `home-3d` = in the house; same element, so the house never reloads between them). Phone tab → eye-opening B in 0.6 s (a tap skips it) → the real `PhoneHome` on the glass (`lib/star/phone3dGlass.ts`, shared with the test page). The house behind loads after the phone has been up 2.5 s (a blurred room picture until then) or at once on BACK. BACK → hand lowers 0.3 s, camera eases out of his eyes 0.7 s (`HomeController.easePov`, on the wall clock, inside the house's own loop) → the house; its "📱 Phone" pill (and the garden's) → into his eyes 0.3 s + raise 0.3 s. HOME → Home at once. Kickabout brings the glass flat to the face (its canvas reads taps by its box). In pov he is hidden outright (`root.visible`), as the toon body ignores opacity. Flat phone (as before) when `phone3dCan()` is false: no WebGL, 3D quality Low, reduced motion; also on the first visit while the phone tour is due. The answer is kept while the house/phone screen is open. Preload: the hand and room pictures first in the game's idle preload list.
- The 3D phone's apps work inside the phone (27 Nov 2026, Harry: "each app has to work natively inside the phone, not just taking you to a screen"): `PhoneHome` `apps` (the game passes it only on the glass) opens Sponsors, Shop, Store, Casino, Owner, Garden, Your house and Settings on the glass (`components/star/PhoneApps.tsx`, one line per app at its top: what works inside, what is a summary with "Open full screen ↗"). They call the page's own handlers (sponsorActions, handleBuyKib, handleUseCan, the Store's `careerStoreBuy`) and the same data functions; Settings is `DeviceSettings` `QuickSwitches` without the full-screen row. Text 14 px, buttons 44 px (the glass is drawn at ~0.6 size). Plain DOM: no 3D draws added. The eye-opening is 0.9 s (was 0.6 s; Harry: "an in-between. The slower blink was good"). The flat phone is unchanged (its apps leave as before).
- First person | third person, and camera D zoomed out (28 Nov 2026, Harry: "we had a glitch where it went first person for a minute in 3D and it was cool looking — we need to zoom out the camera a bit and add a toggle for first person"): the eye button (`components/star/ViewToggle3D.tsx`, top right under the top bar; gold = in his eyes) in the house, the garden (New), the 3D shop, the casino (New) and the world kit's lounge, garden and gym. One helper for all of them: `lib/star/three3d/viewCam.ts` `ViewCam` (each scene works out camera D as before, then `view.place()` blends it to his eyes over 0.4 s, up and over his head; he is not drawn while the camera is in his head; a drag turns and tilts the eyes; first person has its own wider lens via `camera.zoom`). Using something (a card's close-up, a seat, a can, the bench press, the night's sleep, a game table, talking) steps back out to third person for it and back in after. Remembered per device (`kib-3d-view`). The glitch Harry saw: the 3D phone put down while the house was still loading left the house at his eyes (fixed in 62e5792ab). Test: `tests/star/viewCam.mts`.
- Visitors leave through the door, the chef cooks at a hob (28 Nov 2026, people plan polish): every doorway of a room opens onto a short lit lobby (`lib/star/home3d/rooms.ts` `lobbyOf`/`lobbyPoint`, drawn in `roomBuild.ts` `shellOf`: floor, side walls, a lid, the next room's wall; the front door's is a stone porch with the garden past it). A visitor walks to the door, through it on a straight line (`Npc.walkLine(..., { free: true })`, off the floor grid), to one side of the lobby, and is hidden only once the camera cannot see him (`houseLife.ts` `seen`: the line to his body through the doorway, both faces of the wall) or, at the front door, once its door has shut behind him. The front door is a real door (`houseLife.ts` `buildLeaf`): it swings out onto the porch for a visitor going through, or when you are within 1.6 m of it inside. Arrivals are the same, backwards. The villa's and estate's kitchens have a range built in each house's style (`livingRooms.ts` `rangeCooker`: steel at the villa, cream and brass at the estate; a pan and a pot; fx "hob": the ring glows, steam rises). The chef (and you) cook with `gesture: "cook"` (`npc.ts` `cook`: the right hand stirs over the pan, a toss every 7 s, the left holds the handle; a spoon from the hand into the pan, `houseLife.ts` `stepSpoon`). A visitor at the fridge opens its door for 2.6 s. Test page: `/star-world3d-dev?place=house&tier=villa&visit=door|chef`; stills and film `scripts/world3d/people-polish-shots.mjs`.
- The gym, phase 2 (28 Nov 2026, Harry: "hands actually attach to the bars, we're not phasing through"): ten more exercises on `/star-world3d-dev?place=gym` (pull-ups, back squat in the rack, push-ups, plank, Nordic curls, Copenhagen plank, box jumps, agility ladder, landing balance, mobility flow), each a pure mini-game (`lib/star/gym/games2.ts`, meter `lib/star/gym/hudView.ts`) and a pose with no new clip: `lib/star/world3d/gymPoses2.ts` `Exercise2` lays the body out (upright, prone, side, kneeling) and moves each hand and foot until its own skin is on the bar, mat, box or floor (body and cloth points sorted by bone once; a grip is the bench's closed hand moved onto the bar's line). Every go records `contact` and `pierce` in cm (`__world3d.debug().gym.ex2`). The team-mate plays the same kit on a bot thumb (`testScene.ts` `mateGymFrame`). The body follows the gym's own points a window late (`lib/star/gym/body.ts`, on the build scale: up to +4.5% across, height never changes). Ball drills are NOT here: they must run the real match (one-engine rule).
- The Copenhagen plank, posed right (28 Nov 2026): a side plank on the forearm, the top leg's inner ankle on the plyo box (the bench), the bottom leg hanging free beside the box (a box is solid to the floor, so the foot hangs past its side, never under it), body straight, both sides. `gymPoses2.ts` `copen` places the body from two measured joints (the top ankle on the box top, the low shoulder an upright upper arm over the mat) and turns the stood body onto that line; the game's hip height hinges it at the hips (sag down, pike up), a breath every 3.6 s and a tremor that grows through each side keep it moving. Measured: ankle on the box 0.05-0.07 cm, forearm on the mat 0.4-0.8 cm, nothing in the box, floor or mat over 0.8 cm; the bottom foot 10-17 cm off the floor. One shot either side, mirrored across the body (`shot2`; the old right-side shot had the team-mate in front of it). Stills: `DPR=1 node scripts/gym/stills.mjs <base> <out> copenhagen@9,24`.
- The follow camera, camera D (20 Nov 2026, Harry: "D is good and should be the base for all 3D areas"): `lib/star/three3d/followCam.ts` holds D's numbers (`FOLLOW_CAM_D`: 2.5 m behind, centred, 2.2 m up looking a little down, smooth follow, small swing off walls), the zoom range out to about the old house camera (`FOLLOW_CAM_FAR`, `zoomedFollowCam(z)`), and pinch / wheel input remembered per device (`FollowZoom`, `attachFollowZoom`, key `kib-3d-follow-zoom`). The house uses it only with `startHome` option `houseCam: "D"` (`Home3D` `houseCam`; the 3D phone test page passes D; `?cam=A|B|C` there compares the others, `HOUSE_CAMS` in home3d/scene.ts). Absent, the house camera in the game is unchanged (A). Not wired into the other 3D areas yet.
- Camera D in the real game (20 Nov 2026, Harry: "should camera D go into the real game?" "yes"): the house's default camera is D (`HomeOptions.houseCam` absent = D; A/B/C stay for `/star-phone3d-dev?cam=`), and the garden (New; `sceneOld.ts` untouched), the 3D shop and the casino (Casino look New; Old untouched) walk with D and its zoom too. Their own shots (cards, the house's opening shots, casino close-ups, the garden's gazebo/fountain/wall rules) are kept. The doorway jam is fixed: you arrive up to 3.2 m inside a door (D's whole boom, where the floor is clear; was 1.5 m) and the boom eases off walls along its own line (see Cameras above).
- Goal celebrations in the 3D match view (22 Oct 2026, Leo, chat 1 "After you score"): after YOUR goal the 2D match runs you to the nearer corner and plays the celebration equipped in the shop (`lib/star/celebration.ts`: `CELEB_SPECS` maps each move to its `anims3d/mocap.glb` clip — celebrate_safe, celebrate_airplane, knee_slide, celebrate_pump, celebrate_jump, celebrate_roar, celebrate_fist). The frame carries it as `EngineFrameFigure.celeb` (clip + seconds in); `engineView.ts` plays exactly that frame of it with the hips pinned (state `celeb:<clip>`); the 2D moves him along the grass (a knee slide, the hands-up jog). The six 2D sprite clips are atlas 2 (`tools/sprites/new/bake-new.mjs celebs`). Test: `tests/star/celebration.mts`.
- Your 3D footballer on the FIFA player card (23 Oct 2026, Harry: "add the 3d model to the fifa card"): the card (`components/star/PlayerCard.tsx`) shows your own Style A man (Settings → Your look, your club's home kit) head to waist, a still from the same headshot maker (`<Headshot3D frame="card" />`; `CARD_SHOT` in `lib/star/headshot3d/look.ts`: 320 px, the same lens, pose, smile and light, the camera stood back until crown and waistband fit, measured off his head and hips bones; kept under its own key, bump `CARD_SHOT_VERSION` to re-make). Transparent, so the tier colour shows behind; the card's soft-edge mask fades the waist. "Save image" draws the same still (`playerCardImage.ts`). No WebGL or a failed load: the drawn head stays as before.

- Shoulders down, arms off the body, fluid cut-scene arms (20 Oct 2026, B5c, Harry: "why is the shoulders always so awkwardly high … even when standing stationary"; "the arms are hitting into the body and through the body"; "I don't like how robotic the arms can end up being"). Every people-skeleton clip file (`people3d/anims.glb`, `anims3d/mocap.glb`, `football.glb`, `casino.glb`) is baked by `tools/motionref/settle_clips.mts` (`lib/star/three3d/shoulderSet.ts`): collarbones level unless an arm goes up (the capture lifted them 13–25° in idle, handshake, applause, wave, celebrations), soft elbows, and the arm turned about the shoulder just enough to keep forearm and hand out of the torso, measured on the body's own skin. **Re-run it after rebuilding any of those files or changing a body** (`tools/mocap3d`, `tools/anims3d`); check with `npx tsx tools/motionref/arm_clearance.mts <bodies>`; `tests/star/shoulderSet.mts` fails if a file was rebuilt without it. Cut-scene arms copy real people's arm paths from reference videos (`lib/star/cutscene/refMotion.ts`, `fluid.ts`, "ref-…" holds; `?fluid=old` on the director page shows the old arms). The same bake sets the standing posture (Harry: "whyyyy is the posture so weird"): hips back over the feet, head and chest over the hips, arms by the thighs, on the standing and walking clips only (`POSTURE`/`POSTURE_CLIPS` in `shoulderSet.ts`; measure with `tools/motionref/sagittal.mts` and `posture.py`; `tools/motionref/clip_check.mts` checks a baked file's keys). Numbers and pictures: `docs/handoffs/2026-10-20-builds/b5c/README.md`.
- Bodies at real proportions, being judged (20 Oct 2026, B5b; Harry rejected bone-scaled proportions, liked the MakeHuman shape, then B "getting closer"): the bench's Body page (`/star-3d-bench-dev/body`, `lib/star/bodyGuide.ts` a real 1.83 m footballer's outline and measures, `lib/star/bodyMeasure.ts`; `?file=` any Style A body file, `?pose=walk&follow=1`, `?hs/ns/ks` head/neck/hand scale). New body files are made by `tools/bodies/` (read its README: A = MakeHuman body + Style A head `graft.py`/`paint_atlas.py`; B = a new Higgsfield body `q1/`; B1–B3 = B leaner and upright via `reshape.py`; C = today's body re-shaped) and built with `TOON_REAL=1` (the file keeps its own head/neck/hand size, `meta.look`; kit lines at the cloth's own edges). See them in any scene with `?bodies=a|b|b1|b2|b3|c` on a test page (`TOON_BODY_SETS`, `toonFileFor` in `toon/bodies.ts`; only the Curls head h1 is swapped; the real game never sees it). A judged file's face: `faces.mjs --files=… --write` → `toon/faceFileLandmarks.ts`. Not in the game yet. Sheets: `docs/handoffs/2026-10-20-builds/b5b/`.
- Card headshots from the 3D model (20 Oct 2026, B15, Harry: "the drawn heads look unprofessional — they should be headshots shot from our 3D model"): the Player of the Month cards (shortlist, winner, the "You won it" pop-up), the season awards (each award, the Team of the Season) and the Ballon d'Or cards (result page, top ten, winner and runner-up cards) show a head-and-shoulders still of his Style A person in his club kit (`components/star/Headshot3D.tsx`, `lib/star/headshot3d/`). One offscreen renderer (256 px, ACES, a warm key, a sky fill, the toon rim for that draw only: `withToonRim`), one man per head file re-dressed per picture, the face aimed at the lens by measurement (`aimFace`), a small smile; asked for as a card nears the screen, one at a time, kept in IndexedDB (newest 400), the renderer dropped after 20 s idle. This machine, no graphics chip: renderer + clips 1.3–3.3 s once, each head file 0.1–0.35 s once, each picture 0.06–0.5 s (median ~0.25 s; the first of a visit 0.6–1.0 s, its shaders are built), a second visit makes none (13 faces shown in 0.7 s, all from the device). No WebGL: the drawn head stays. The team sheets (`VersusScreen`) still use the drawn head. Sheet: `/star-3d-bench-dev/headshots`; stills, each face and the timings: `node scripts/bench3d/headshots.mjs DIR`. Test: `tests/star/headshot3d.mts`.
- 3D keepers save about 1 in 3 (20 Oct 2026, B16, Harry: "Keepers in the 3D minigames are overpowered"): the shared play3d keeper (`lib/star/play3d/keeper.ts`) is a beat later, reads worse, reaches less far, and his stretch varies dive to dive. A decent player's on-target shots saved 70% → 33% (Free Roam), 52% → 31% (Headers & Volleys), 69% → 33% (Wembley, keeper 70 → 66). `tests/star/play3dSaveRate.mts` measures every game with decent / good / careless bot shooters; change a keeper dial and run it. Headers & Volleys' win bar 6 → 8 points (the average bot went 5.5 → 7.9). Wembley sessions of 4 AI men 146 s → 83 s.

- Scene editor 3b + Approve + Commit to game (20 Oct 2026, B6, Harry's answers 3D-3/3D-4/3D-5/GEN-1/31): the 3D Shop, Garden and House are live places in `/star-scene-editor-dev` (per view turn / rise / distance / lens on top of the camera the scene works out, key light, exposure; `WalkSceneEdit`, `lib/star/sceneEdits/walkEdit.ts`; none = as before). Every place has ✓ APPROVE with Where (career / test page) and When (always, or the place's own moment: first contract / a move, door / page, day / sunset / night, one home, one event). The game reads ONLY approved edits (`useApprovedEdit`, `lib/star/sceneEdits/useApproved.ts`: the committed file `lib/star/data/sceneEdits.json` and the shared `star_cutscene_edits` rows via `?approved=1`, the newer approval wins) in `SigningScene3DCareer`, `Office3D`, `Shop3D`, `Garden3D`, `Home3D` and the Cut-scene Director test page. COMMIT TO GAME writes approved edits into that file on main (`/api/star/cutscene-edits/commit`, GITHUB_TOKEN). The Scene generator is its own Studio page; generated scenes still play on test pages only (`whenPlays.ts`, kept honest by `tests/star/sceneEdits.mts`). A page that builds a 3D place on the shared renderer must wait for the last build before starting the next (React runs effects twice in dev; a disposed late build stops the live loop): see `WalkPlaceEditor.tsx`.

- Texture packs 4 → 12 (14 Oct 2026, Harry: "go to like 8, 9, 10, 11, 12"): Soft, Broadcast, Sunset, Floodlights, Rain, Winter, Retro 90s, Pastel. Each is data in `lib/star/style3d/real/packSpecs.ts` for look H's own dials (grass, wet, frost, light, bake, sky, fog, stadium tint, grade); the first four keep their code in `look.ts`. New: the pitch's `uFrost` (Winter) and the grade's `grain` (Retro). A new pack = a spec + a name and line in `texturePack.ts` + a preview still (`scripts/cam3d/stills.mjs ... --q=pack=<id>`, crop 0,30,372,260 → 288×201 WebP). Test: `tests/star/texturePacks.mts`.

- Season awards night (22 Oct 2026, Leo's branch `leo-season-end`, part 13a "a smaller hall, the same system"): the Ballon d'Or night's system in a different, smaller room — a low red-carpet stage with steps, one lectern, a screen on the back wall naming the award, round tables with lamps and seated guests, strings of bulbs (glowing shapes, the same four lights). Per award (~8 s, ~44 s for five): the host calls it, the three nominees (faces in the captions, names on the screen), "And the winner is…", he walks from his table up the steps in his club kit (you in yours) and lifts a gold cup (IK, hands round its foot). Tap = next award, Skip all. A guest within 2.3 m of the lens is left out of that shot. Not a director script: like the Ballon d'Or night it is a timed plan + its own stage. Test: `tests/star/awardsNight.mts`.
- Season awards night, lighter room (25 Oct 2026, Leo's branch): the still room merged to one draw per material, the seven lamps as three instanced sets, off-screen host/winner not drawn (`cullSkinned`), the governor hushed on each cut. Same picture on every tier; draws 38–58 → 26–31 (frame meter). Off: `?awardslite=0`. Software-GL numbers and stills: `docs/handoffs/2026-10-25-leo-overnight/chat6/fps/fps.md`.
- Ballon d'Or night polish (11 Oct 2026, Leo's branch): the golden ball is a trophy (panelled gold ball, cup, slim neck, black-banded foot; metal lit by a RoomEnvironment map, not a light; none on Low), each finalist's club crest on his chest (the badge ClubBadge would show; `lib/star/crestTexture.ts` turns a crest picture into a chest texture — a 2D canvas must stay out of the scene files, the one-engine guard reads it as a game loop), an instanced seated audience that shifts and turns and bounces at the reveal with camera flashes, and the winner's arms up and held (IK over the celebrate clip). The drawn stage got the crest, raised arms and a row of heads too.

- Ballon d'Or night (11 Oct 2026, Leo's branch): a 3D stage at the end of every season — a generic host at a lectern, the final three walk onto podiums that stay level until the winner is named, the golden ball floats over him, see-through beams (no new lights), under the governor. Same people and clap as the guard of honour. Settings → Look → Ballon d'Or night: New | Old.
- Clean animations in every mode: no pops when moves change fast, walk/jog/run/sprint mixed by speed on one stride clock (Free Roam, Two Touch, Headers & Volleys, garden, shop, house, casino), eased turns, a twin for a move restarted while it still shows, the Style A sprint no longer hunches (20° → 15° lean). `lib/star/three3d/animBlend.ts`.
- Cut-scene camera + music: a film pass over every cut scene (wide first, weak moves hidden, always moving), a farewell in the stadium, five music beds; Settings → Look → Cut-scene camera (handover below).

- 3D drill controls round 3: Free Roam play camera, Call for it (phone button, PC F), Two Touch's stick moved to a small corner nudge stick on phones.


- Your house in 3D: one parametric room in six presets from the home you own (starter flat → estate), a wardrobe with a full-length mirror (casual sets, home/away kit, boots; saved as `CareerState.outfit`; the garden and shop show the casual set, training always the kit), a trophy cabinet from your real trophies and awards ("Win it to fill this"), your cars on the drive (light copies in `public/star/home3d`, `tools/home3d/make_lods.mjs`). Ways in: the garden's house door and the phone's "Your house" app.
- Merge: running arms. Elbows bent 80 to 100 degrees, back hand beside the hip, front hand up to the chest, relaxed hands.
- 3D drill cameras: the practice-arena camera, phone and PC control schemes, the Two Touch skill.
- 3D pace: speeds scale with the pace stat (sprint 5.6 to 8.2 m/s), stamina from fitness, a Pace Sprint drill, an upright running neck, a Back pill.
- Shop look H: every shop item is a generated model (cars, bike, jet, 9 homes, watches, jewellery, 7 boots, KIB can) with sharp price tags; lighter showpieces so the shop draws no more triangles; no invented number plates.
- 3D governor in every scene; frame meter gains shadow, skinned, post and JS counts.
- Casino look New: golden-hour room, shadows, crystal chandeliers, camera limit.
- Dribble runs 3D: the Free Roam look for a dribble run, same waves and result as the duel. (Taken out of the match on 12 Oct 2026: a dribble there is the 2D one.)
- Match view 3D: the career match drawn in 3D (Golden hour). On in Preview, Off in Standard and Classic. New 3D camera and player light behind New | Old toggles.
- 3D walk, jog, run, sprint on the stick; Free Roam stamina bar; loops at their feet's speed on the same foot.
- Free Roam keeper no longer unstoppable (real dive speed, reach and read).
- Look H: baked light for stadium, garden and shop; a broadcast colour grade (3D LUT); the look-tuner; Day and Night brought up to Golden hour's quality.
- Human body: repainted face skin, clean seams, real football boots, the fitted shape offsets kept (`tools/human3d/fit_a.npz`).
- Mocap: keyed keeper dives, tackles and knee slide (`tools/mocap3d/keyed.py`), new clip defs, keeper dive grows from his set position, one-shot celebrations.
- Cut-scene system: film rules, close-ups, real grass plates, the people layer (`lib/star/cutscene`), The Icon speaks.
- Real game in 3D on the Style Testing page: "same brain, new camera" (`lib/star/engineFrame.ts`, `lib/star/style3d/engineView.ts`).
- Rescued into the repo: `tools/styletest` (look test for cel / Spider-Verse / stylised PBR), `tools/modeltest` (three generated stylised bodies, concept pictures, raw and fitted GLBs), `tools/models3d` (picture to game-ready GLB tools), this handbook and `.claude/skills/3d-building`.

## Handover (9 Oct) → Leo

### Home + title screen

Harry's three asks (9 Oct 2026, New UI Home and title):
1. "I think we just need the players to look really fun and good."
2. "remove the goal or make it actually be facing the right way (goals in the middle of the pitch)."
3. "make the rep/fame + goals and assists and the cans more prominent."

Done (behind Settings → Look → "Home screen: New | Old", default New; Old is exactly the screens as they were; `lib/star/homeLook.ts`, row `homeScreen` in `lib/star/gameVersions.ts`):
- Home, New: four big tiles under Next match (Rep, Fame, Goals, Assists this season), each with a 3D icon and a big number (`StatTiles` in `components/star/HomeHub.tsx`).
- The goal behind him is gone (ask 2: removed, it read better than turning it). The stadium picture still lines up on the same marker, so the set does not move.
- He stands centre stage, taller (up to 360 px, was 290), in a club-coloured glow with a pool of light and a gentle bob.
- Cans: bigger ×N counts and names (`CanTile` `bold` prop).
- Title, New: the same hook, with the glow, light pool and bob. Little else changes there.
- Checked at 390×844 signed out: no page errors, no sideways scroll. tsc, the one-engine guard and `gameVersions.mts` pass.

Left:
- Ask 1 is only half done: he is the same figure, just lit and moving. The fun look needs the Style A body.
- Not checked on a short phone (360×640). The height maths has a floor, but nobody has looked.
- No star-playtest run.

The player-render hook: `HomePlayerFigure` in `components/star/HomePlayer.tsx`. Both screens give it a box (width × height, boots on the bottom edge) and never draw him themselves. Put the Style A render in that one function and keep the same box; neither screen's layout changes. Old look does not use it.

### Drill cameras / Free Roam

Harry, after playing it on his phone: "Free Roam camera is still bad, Headers & Volleys is amazing, make it more dynamic, ask for the ball, the joystick gets in the way in Two Touch".

**Done (built, tested headless, seen in stills at 390×844; not yet judged on a real phone):**

- **Free Roam camera = PLAY mode** (`lib/star/three3d/practiceCam.ts`, `PLAY` constants; turned on by Free Roam's `frame` returning `play` in `lib/star/play3d/drills.ts`; passed through `lib/star/play3d/scene.ts`).
  - With the ball: tight behind your shoulder (1.9 m up, 3.7 m back), swings fully to goal.
  - Ball away (pass, loose ball, shot): turns towards the ball, aiming between ball and goal when both fit, never more than 70° off the goal; pulls back and rises with distance (up to 6 m up, 9 m back at 30 m).
  - Leads your run by sliding ahead (0.5 s of your run, max 3.2 m), never by turning, so the stick still never turns it.
  - All blends eased and rate-capped (`PLAY_EASE`, `PLAY_RATE`); turn still capped at 60°/s.
  - Measured (bot playing Free Roam, 6 × 60 s, phone frustum): ball in frame 61% → 83%; ball in frame while away from you 50% → 82%; goal in frame 97% → 58% overall, 97% → 93% once you have had the ball 1.5 s.
- **Call for it** (`World.callForBall` in `lib/star/play3d/world.ts`, action `{ kind: "call" }`; support brain in `brains.ts` reads `mind.callUntil`).
  - Phone: round CALL button top-right of the picture. PC: F (E is peek, Space is tap). In the hints.
  - The mate on the ball (or the one a pass is going to, or the first to a loose ball) plays you a pass weighted to your run (`World.passBall`) if the lane is open and you are within 36 m. Else ✗ with a reason ("No lane", "Too far", "Keeper's ball", "Their ball") and he shakes his head (`scene.ts`, head bone).
  - Bubble "HERE! ✓/✗" over you, ✓/✗ + reason over him. Cooldown 2.5 s, drawn on the button.
  - Not in Two Touch: there he always sends it back on his second touch, so a call changes nothing.
- **Two Touch stick** (`components/star/Play3D.tsx`, session `stick: "corner"`): on a phone no stick appears under the thumb. Whole screen = tap/swipe. A small nudge stick (60% size, 40% opacity) sits bottom-left only (`CORNER_STICK`). A tap within 70 px of the ball is always the touch (`BALL_GUARD_PX`, uses the new `ballScreen()` on the scene controller); a quick tap on the corner stick is also a touch.
- Tests: `tests/star/practiceCam.mts` sections 11 (Free Roam framing, before vs after) and 12 (call: open lane 30/30 yes and passed; keeper in the lane = "No lane" and he keeps it; cooldown).

**Half-done / not checked:**

- Look and feel on a phone: this machine draws at 0–1 fps, so the stills could not catch the camera mid-turn to a team-mate or a shot in flight (still 2 shows the ball still off to the left). Harry has to judge it on his phone.
- Goal in frame drops while the ball is away (58% overall). That is the trade for following the ball; tune `PLAY.ballTurn`, `PLAY.bothFit`, `PLAY.maxDev` in `lib/star/three3d/practiceCam.ts` if he wants more goal.
- The call answer label over an off-screen mate is clamped to the edge and can sit next to "HERE!" (`Play3D.tsx`, call bubbles).

**Next 3 steps, in order:**

1. Harry plays Free Roam on his phone; tune the `PLAY` numbers from what he says (re-run `node scripts/run-star-tests.mjs practiceCam` for the before/after numbers).
2. If he likes it, give Wembley's chase camera the same play mode (`camera: "practice"` + `play` in its `frame`), or keep its chase camera.
3. Two Touch: if the corner nudge stick is never used, drop it (set `stick` to a new "none" option in `Play3D.tsx`).

Stills from this round: the session scratchpad `r3fr/` (sheet.jpg).


---


### Your house (the 3D home)

Harry's idea, in his words: *"imagine you actually had your current house with all your stuff and that's where you change clothes."*

**The rooms in the game today are the LIVING houses** (`LIVING_ROOMS` in `homes.ts`; every tier is in `LIVING_TIERS`). Starter: studio. Flat: nook, lounge, bedroom, bathroom. Penthouse: lounge, bedroom, bathroom, terrace. House: hallway, lounge, kitchen, bedroom, bathroom, trophy room, garage. Villa: those + dressing room, gym, games room, pool terrace. Estate: those + cinema, garden terrace. What follows (`TIER_ROOMS`) is the 9 Oct set, now only a fallback for a tier without a living house.

**Rooms (Harry, 9 Oct 2026: "the house being 1 room is a bit dead, the bigger the house the bigger the space/rooms etc.").** Settings → Look → "House: New | Old" (`lib/star/home3d/look.ts`, row `house` in `gameVersions.ts`; Old = the one room below, exactly as it was).
- Which rooms: `TIER_ROOMS` / `roomsFor` in `homes.ts`. Starter and flat: the one room. Penthouse: lounge (keeps the cabinet), dressing room, glass terrace. House: hallway (front door to the garden), lounge (sofa, TV, your framed shirts, a fridge of KIB cans, a shelf of watches and cans, your art, the drive window), dressing room (wardrobe, mirror, boots, a glass island of watches and jewellery, your suit on a stand), trophy room (the full cabinet, both kits framed, the Ballon d'Or plinth). Villa adds garage and games room; estate adds cinema, gym, garden terrace.
- Plans: `lib/star/home3d/rooms.ts` (pure): each room's size, its doorways (`DOOR_AT`, `LINKS`; every door has a door back), its spots, `homeStuffOf` (what you own; unowned = an empty plinth or stand), `roomFiles` (the models a room loads).
- One room at a time: `lib/star/home3d/roomBuild.ts` `buildRoom(env, input, id)` builds a room under its own group and `dispose()` frees all of it (shapes, materials, pictures, the mirror's picture). "main" is the old room, ported unchanged. `scene.ts` keeps the renderer, lights, you, the camera and walking; walk through a doorway → 0.2 s fade out, old room freed, next built (50–180 ms here), you stand 1.5 m inside the matching door, 0.2 s fade in. A room's models start loading when you are within 2.6 m of its door (one cached load per file, cloned into each room). Room chip and dots (tap to jump) in `Home3D.tsx`.
- Measured headless (`tests/star/home3d.mts`, room only, no player, before cars/props load): house hallway 29 draws / 1.4k triangles, lounge 45 / 5.1k, dressing room 39 / 2.5k, trophy room 33 / 9.6k; villa garage 20 / 3.8k, games room 26 / 4.9k; estate cinema 21 / 8.7k, gym 25 / 5.0k, garden terrace 23 / 3.1k; penthouse terrace 27 / 4.6k; flat nook 20 / 1.5k; at most 2 new 1024 pictures a room; the mirror only in the dressing room (none on Low). Budget 50 draws, 45k triangles. New rooms join every glow into one draw per picture and every doorway sign into one picture.
- Filled (9 Oct 2026, `roomBuild.ts` `buildGarage`, `buildGames`, `buildCinema`, `buildGym`, `buildGardenTerrace`, `buildPenthouseTerrace`, `buildNook`). One hero each; anything not bought is an empty plinth.
  - Villa garage: four bays, your cars as their light models facing out (an empty turntable plinth per empty bay), polished floor (`ROOM_LOOK.garage.rough`), a closed roller door, a workbench and pegboard of tools, your club colours round the walls, the motorbike (`public/star/home3d/bike-lod.glb`) or its plinth.
  - Villa games room (now 8.6 × 7.4 m at house size): the pool table under its lamp, a pool (still water in a stone surround), loungers, a cue rack, a shelf of your watches and cans.
  - Estate cinema: a screen with your club's badge (`HomeData.badge`, the drawn badge SVG, painted onto a 1024 picture), two rows of recliners, a starry ceiling, a snack bar of cans. Estate gym: a power rack with plates in your colours, bench, treadmill, dumbbells, a mirror wall (dark glass, not live), a fridge of cans. Estate garden terrace: open on three sides over a balustrade (`shellOf(..., { open, parapet })`), a built fountain, the garden's own hedges, lanterns, plants, loungers and paddock fence (`public/star/home3d/terrace-props.glb`, `tools/home3d/make_terrace_props.mjs`), your jet (`jet-lod.glb`) on its pad and your horse by his paddock (or their empty stands).
  - Penthouse terrace: glass balustrade, the skyline all round, an outdoor sofa, planters, string lights; through the glass behind you, your best car in a lit gallery.
  - The flat now has a hallway nook by its front door (`TIER_ROOMS.flat = ["nook", "main"]`): a boot bench with your boots, your kits on hooks, a key table. The one room's door then reads HALLWAY; Old look unchanged.
  - Pieces: `painter()` joins many coloured shapes into one draw (vertex colours, kept out of `freezeStatic`); `roundedBox()` for cushions. The lounge sofa now has a base on legs, rounded arms, loose seat and back cushions.
- Second pass (Harry, 9 Oct 2026): car paint is a glossy paint now, not foil (`carPaint`, `CAR_PAINT` in `roomBuild.ts`: metalness at most 0.18, roughness 0.3, colour kept; the drive too). The garage loads the shop's full car models for the best cars while they fit 50k triangles (`garageCars`, `CAR_HF` in `rooms.ts`; light copies for the rest). A room can set an opening shot (`BuiltRoom.intro`, held until you move): garage from the doorway end along the row, games room over the table to the pool, cinema from the back over the seats to the screen, penthouse terrace onto the car behind the glass, the flat's nook onto the bench and kits. No chandelier in the cinema or the gym (strip lights, stars, sconces). The penthouse skyline sits so its towers rise from just under the glass rail; its string lights hang above the camera. The nook's light is flush to the ceiling.
- Room camera (Harry, 9 Oct 2026: it sat jammed behind his head): `ROOM_CAM` in `scene.ts`, 4.4 m back and 2.9 m up (was 3.3 / 2.35). Near a wall the boom shortens along its own line (`roomCamBoom`, never through the wall) and the camera rises; backed onto a wall it swings up to ~70° round him to where there is room behind AND room ahead to look into (`openCamYaw`, used on arrival and while walking).

**Done.**
- The room: `lib/star/home3d/scene.ts`, one parametric room (now `roomBuild.ts` "main"). Six presets in `lib/star/home3d/homes.ts`, picked by the best home you own in the shop (`homeTierOf`): starter flat (nothing bought), flat, penthouse, house, villa, estate. Size, floor, panelling, metal trim, chandelier, plants, cabinet size, drive size and the window view grow with the tier.
- The wardrobe and mirror: rails of casual sets (hoodie and joggers, tee and jeans, shirt and chinos, club tracksuit, smart coat), your home and away kits, plain or your own boots. Tap it, pick, he changes and you see him in a live full-length mirror (a `Reflector` on its own layer, on only near the wardrobe; off on Low). Saved as `CareerState.outfit` (`lib/star/types.ts`, optional). `wornAt` (`lib/star/home3d/outfits.ts`) says what to wear where: the garden and the 3D shop show the casual set, training always the kit.
- The trophy cabinet: `lib/star/home3d/trophies.ts` reads `trophies`, `awards` and `ballonDorWins`, counts each win once, and fills the empty spots with the big targets ("Win it to fill this"). Trophies are stylised shapes made in code, no real ones. The shapes live in `lib/star/home3d/trophyGeo.ts` (28 Nov 2026: shared with the main menu's held trophy, a cut-scene prop with `PropSpec.design`, and its flat plinth drawings `components/star/menu/OurTrophy.tsx`; the cup and jug handles now bulge outward, they were turned into the bowl). Harry: always our own trophies, never real-life ones.
- The drive window: your cars (best first, as many as the preset's drive holds) from light copies of the shop's generated models (`public/star/home3d/*-lod.glb`, made by `tools/home3d/make_lods.mjs`, packed by `scripts/perf3d/shrink-models.mjs`). No Higgsfield credits spent.
- Ways in: the garden's house door on the east boundary (`lib/star/garden3d/scene.ts`, `HOUSE`), the phone's "Your house" app (on the phone from day one, `STARTER_APPS`), phase `home-3d` in `app/star-dev/page.tsx`. Both are behind one switch, `lib/star/home3d/flag.ts` (`HOME3D_IN_CAREER`, now true).
- Speed at Medium on this machine: 37 to 63 draws, 30k to 92k triangles (limit 120 draws, 150k). No baked light file for the room yet (`enhanceH(..., { bake: null })`): one hemisphere and one sun, as the shop has, no extra lights; the sun's shadow is redrawn only when something moves.
- Tests: `tests/star/home3d.mts` (tier to preset, rooms per tier, doorway pairs, Old = one room, trophy slots, each room built headless within budget, a walk path to every door and spot, everything freed after a loop through all rooms, trophies from a career, outfit saving, the drive).

**Half-done or not seen.**
- Style A (Player style New, 9 Oct, later): casual outfits now use your own toon head and body too (`lib/star/home3d/wear.ts` `paintCasualToon`: the toon shader's long-sleeve "suit" paint, coloured from the set). Seen in the mirror (hoodie, coat) and the garden (`/star-garden3d-dev?outfit=tracksuit`). Rough edges fixed (9 Oct, later): forearms now shade like the top, no skin at the elbows or knees, and the model's own red shirt no longer shows as a line at the collar or hem. Player style Old keeps the human outfits.
- The Style A hook: `setWearerBody(fn)` in `lib/star/home3d/wear.ts`. Style A's bodies drop in there and only there. The casual clothes are the human body's own outfits (`lib/star/human3d/human.ts`); a Style A body needs the same outfit parts or paints its clothes from each set's `colours`.
- Seen on the test page (390×844, software GL): the house room, the wardrobe card, the coat and the tee in the mirror, the full cabinet, the drive window. Not seen: the starter, villa and estate rooms and the empty cabinet on screen (stills were cut short; `tests/star/home3d.mts` checks their presets); the house opened from a real career; a phone; the casual set in the garden and shop on screen.

**Next 3 steps, in order.**
1. Play a career to the garden, walk through the house door, change into the coat, walk back out: check the garden and the shop show the coat and the save keeps it.
2. Judge it on a phone: the mirror's frame rate and the wardrobe camera (`shotOf` in `scene.ts`).
3. When Style A lands, register its body with `setWearerBody` and refit the casual sets.

**How to see it.** `/star-home3d-dev?tier=villa` (buttons switch the tier and empty/full cabinet; `?fps=1` for the meter, `?look=old` without Look H). In a career: Garden → the door at the right-hand boundary, or the phone's "Your house".

### 3D speed pass 2 (lag pass 2)

Harry's rule: "I don't want our solution to bad lag to just be make the game look worse, let's be more innovative than that." Same picture, less work. A still frame must look the same or better.

His phone (before this pass): career 3D 43 fps, worst 516–586 ms, ~280 draws, 743–831k triangles (about 460k of them the players again in the shadow map), px 1.5, Medium. Cut scenes 160 shadow draws a frame. Garden 40 fps, 104 draws, 231k triangles, px 2.0. Shop 25 fps at px 2.0. Later on the same day: the governor fell to rung 4 at 60 fps because of one-off 500–730 ms stalls at each chance start.

Measured here (SwiftShader, 390×844, Medium, before → after, `scripts/perf3d/proof.mjs --split`):

| Place | Draws | Triangles | Shadow draws | Shadow triangles a frame | GPU picture MB |
|---|---|---|---|---|---|
| Career 3D | 98 → 80 | 946k → 512k | 17 → 11 | 232k → 46k | 56 → 58 |
| Cut scene (trophy) | 117 → 81 | 288k → 182k | 43 → 7 | 127k → 22k | – |
| Garden | 145 → 145 | 192k → 198k | 0 → 0 | – | 86 → 74 |
| Shop | 70 → 78 | 56k → 55k | 0.8 → 3 | – | 292 → 288 |
| Casino | 58 → 58 | 86k → 86k | 0 → 0 | – | 71 → 72 |

Governor, a simulated 3-minute match with Harry's stall pattern: before rung 1 → 2 → 3 → 4 → back; after 1 → 2 → 1 (`tests/star/perf3d.mts` keeps it).

Done:
- Shadow cache with shadow bodies (all places through `governScene` and the real game). Test: a still frame never redraws the kept map (`tests/star/shadowCache.mts`).
- Lights only where they reach (`lib/star/three3d/lightReach.ts`).
- Off-screen men culled in the real game, the garden bench (both paths) and the training pitch.
- KTX2 for 13 big colour maps, with WebP fallback.
- Baked shade in the casino (`public/star/bake/casino`); the garden and shop already had theirs.
- Governor: stalls and the 1 s after a chance start or cut are ignored; never below rung 2 from a stall; climbs after 8 s; re-climbs a minute after a bounce. `engineView.ts` calls `gov.hush()` on every chance cut.

Half-done:
- The shop got WORSE on draws (70 → 78) and shadow draws (0.8 → 3): the shop already drew its shadows only when something moved (`carSpot.shadow.autoUpdate = false`), and the cache's copy-back + mover overlay runs on those frames. Fix in `lib/star/three3d/shadowCache.ts`, `sm.render`: for a light with `shadow.autoUpdate === false`, skip the cache (pass straight to three) — or leave the shop out of `installShadowCache`.
- KTX2 downloads are bigger than the WebPs (2.0 MB vs 1.1 MB for the 13 files; ETC1S quality 255). The career set showed no GPU saving on SwiftShader (it transcodes to plain RGBA there). Check on an iPhone with `?fps=1`; if no gain, lower `QUALITY` in `scripts/perf3d/ktx2-textures.mjs` or drop the skies from `KTX2_FILES` in `lib/star/three3d/ktx2.ts`.
- The chance-start stalls themselves are hidden from the governor, not removed. Time them with `M.switchChance()` in `scripts/perf3d/entry.ts` (`window.__M.vf` holds ms per `frame()` call). Suspects: a new 256×256 number texture per new man (`numberTex` in `engineView.ts`, uploaded on first draw), `h.dressPeople` on new bodies, the shadow cache redrawing the stadium when the shadow box moves at a cut.

Not done:
- Far-tree impostors in the garden. Measured: the 82 far trees are 29k triangles in 14 draws, and they stand 23–32 m out, a few hundred pixels tall on a phone. A picture card that size would look softer, which breaks Harry's rule. Left out on purpose.
- Dropping decorative realtime lights: none was dropped. The lamps light real things; `lightReach.ts` already removes their cost on far materials (garden: 72 of 121 lit materials skip them).

Next 3 steps, in order:
1. Fix the shop regression (above) and re-run `proof.mjs shop --split`.
2. Kill the chance-start stall: cache number textures per shirt number and `renderer.initTexture` them while the chance plays; pre-dress the next chance's spares.
3. Check KTX2 on an iPhone (GPU memory and load time); keep or trim the list.

How to measure: `?fps=1` on any page shows the frame meter (fps, worst frame, draws, triangles, shadow draws, rung); the numbers are on `window.__frame3d`. `?gov=0` stops the governor stepping so one tier can be measured. Off switches for each saving are listed under "Quality, the governor and the frame meter".

### 3D lag pass 3 (9 Oct, late)

Harry: "pleaseee try and bug fix all lag issues otherwise we can't even test." Same rule: same picture, less work.

Measured on this machine (SwiftShader, 390×844, Medium; percentages only). Harness: `scripts/perf3d` (`M.switchChance(kind)` now reuses CanvasMatch's own names, "mate0", "def3"…, and turns the camera for corners; `M.switchChance(kind, true)` is the old all-new-men worst case).

| What | Before | After |
|---|---|---|
| Career 3D GPU memory, px 1.5 (textures + render buffers) | 149 MB (107 MB when look H loads before the first frame) | 72 MB |
| Shaders built by the career 3D view | 45, 10 of them after 20 s of play | 35, all in the first 17 s |
| Shaders built at the first chance start | 3 | 1 |

Done:
- **The baked light is patched when the place is built** (`bakedLightNow`, `lib/star/look/bakedLight.ts`; used by look H and `enhanceH`). Before, it patched every lit material when its pictures arrived, 3–20 s in: every shader in the stadium (or garden, shop, casino) was built a second time in the middle of play. Now it is built once, and the pictures switch it on by a uniform. A new man gets the bake in `dressPeople`, before his first draw.
- **Style A's colour map at match size** (`matchSizedMap`, `engineView.ts`). Each head's 1024² map is 5.6 MB on the GPU; six heads = 34 MB. A man on the match camera is at most ~120 px tall, so the GPU only reads the 128 px level: a 512 copy draws the same picture. The loaded file is untouched (the garden, shop and close-ups share it). The match loads the six player heads only, not the suits.
- **The kit's post pictures freed under look H** (`StylePost.release`, `kit.setActive(false)`). The kit draws the few seconds before look H arrives, and its full-screen 4× MSAA picture and depth (34 MB at px 1.5) stayed all match.
- **One number texture per shirt number**, uploaded at load (`numberTex`). Each man used to paint and upload his own when he first appeared, often several at a chance start.
- **Spare bodies for the heads the match will really ask for** (`LIKELY_SIDS`, `engineView.ts`). Spares were dealt round the six heads in turn, so a chance whose new men shared a head built the rest on the spot. Now they are built for "you", "keeper", "follower", def0–9, mate0–9, run0… in order.
- **Freed on leaving a match**: the sun's two kept shadow maps (`installShadowCache(...).forget(light)`, from look H's `dispose`) and the spares, which never reached the scene. The match renderer is shared, so these waited for the browser's own clean-up.
- No garbage each frame: `?bcam`/`?shadowcache` read once, not per man per frame; scratch vectors for the ball, the camera, the shop and house cameras.
- Test: `tests/star/bakedLightNow.mts` (patched at once, off until the pictures arrive, a missing set stays off, `forget` frees both maps).

Not done / still lags:
- **The 3D shop holds ~377 MB of pictures on this machine** (45 Higgsfield models, three 1024² maps each, all WebP, so uncompressed on the GPU). This is the biggest memory risk left on an iPhone. Fix without a softer picture: pack them as KTX2 inside the GLBs (`scripts/perf3d/ktx2-textures.mjs` only does loose pictures today), or load each model's maps only when its shelf is on screen.
- **The real game's chance start was not timed on this machine** past one run: the browser was killed by the machine's own memory limit (other sessions' servers), not by the page. One run that finished showed a 3.1 s long task at the first chance after a kick (SwiftShader). The profile of it is the next step: `/star-3d-bench-dev/scene?scene=real`, play two chances, profile the switch.
- One shader still builds at the first corner (the corner flag / canopy material, double-sided). `warmUp(..., { includeHidden: true })` fixes it but builds 70 more unused shaders at load: not worth it.

Next 3 steps, in order:
1. Harry: a career match on the iPhone with `?fps=1`, Player style New. Look at "worst" across 10 chances and whether the 3D still drops to 2D.
2. Pack the shop's 45 models' maps as KTX2 (same picture; ~4× less GPU memory on iPhone).
3. Profile a real-game chance start on a quiet machine (CanvasMatch's `loadScenario` + the first 3D frame) and fix what the profile names.

### 3D loading (speed job B)

Harry: "I want loading times eradicated … there has to be ways." Same picture, less work.

Measured with `scripts/perf3d/load.mjs` (the real scenes, 390×844, Chrome's Fast 4G, page thread slowed 4×, SwiftShader: no graphics chip). "first" = ms from open to the first frame handed over (CPU side, shader builds included). Trips = requests that reached the server (downloads and "still the same?" checks). The machine was shared by six builders; times moved ±20% run to run, so trust the trips, KB and shader counts more than the ms. The "after" also holds lag pass 3 from main.

| Place | Cold first (s) | Warm first (s) / trips | Revisit first (s) | Home preload, then open (s) |
|---|---|---|---|---|
| Casino | 9.6 → 7.3 | 7.1 → 8.1 / 12 → 3 | 3.8 → 4.5 | 6.2 |
| Garden | 19.5 → 17.8 | 11.7 → 10.9 / 37 → 20 (now 2: bake files fixed later) | 12.0 → 5.8–8.0 | 12.0 |
| 3D shop | 14.5 → 12.6 | 11.6 → 7.4 / 25 → 9 | 3.6 → 4.9 | 7.1 |
| House | 5.5 → 4.7 | 3.8 → 2.8 / 3 → 0 | 1.3 → 1.3 | 2.7 |
| Home/title Style A player | 2.3 → 2.4 | 1.5 → 1.2 / 3 → 0 | 0.3 → 0.3 | 0.6 |
| 3D drill (Free Roam) | 9.5 → 9.5 | 5.5 → 5.4 / 21 → 7 | 2.5 → 2.7 | – |
| Office (signing scene) | 4.2 → 4.8 | 3.5 → 2.8 / 6 → 0 | 1.3 → 1.3 | – |
| Career match 3D | 10.7 → 12.0 | 3.9 → 3.9 / 21 → 8 | 5.0–6.0 → 7.7–7.9 | – |
| Cut scene (trophy) | 7.0 → 6.6 | 4.4 → 4.6 / 12 → 0 | 1.0 → 0.8 | – |

Shader programs built AFTER the loading cover came down (each one a page-thread stall on the first frames; `scripts/perf3d/newprog.mjs`): garden 57 → 22, house 14 → 6, shop 8 → 4, casino 6 → 3; casino builds 52 → 29 in all. Unthrottled, the casino opened in 20.3 s → 7.2 s and the garden 19.1 s → 12.3 s (`scripts/perf3d/prof.mjs`). 3D shop picture memory on the chip: 288 → 103 MB (`proof.mjs shop --split --beforeq=&ktx2=0`).

Done:
- `hEnh.compile` (look H scenes): shaders built once, for the pass's picture target (`lib/star/style3d/real/enhance.ts`, `post.ts` `sceneTarget`). Casino: the room's reflection bake reuses them.
- Versioned addresses + immutable cache: `lib/star/three3d/assetUrl.ts`, `lib/star/three3d/assetVersions.ts` (regenerated by `next.config.mjs` at every build), the header in `next.config.mjs`. The baked light's own fetches too (`lib/star/look/bakedLight.ts`).
- Home's early download (`preloadScene`, `lib/star/three3d/perf.ts`): one file at a time (a place that opens jumps the queue), the people files the current Settings really use (`people3dFiles`), then unpacked once (`warmPeople3d`, `lib/star/people3d.ts`); each place's real file list is learned after its first visit (`noteSceneFiles`); the house added.
- 3D shop: KTX2 twins of the 30 generated items (`tools/shop3d/ktx2_items.mjs`, ETC1S; files 8.6 → 14.5 MB, memory a quarter); the car stand and the homes table keep the last two models and free older ones.
- Home/title Style A player: the kept picture of him (or a grey shape) while he loads, never the old figure (`components/star/ToonHomePlayer.tsx`).
- Showroom shop: the small render under the big still until it arrives (`components/star/shop2d/ShowroomShop.tsx`).
- 2D pictures: 20 big PNGs as WebP, 20.6 → 1.4 MB (`scripts/perf3d/pictures-webp.mjs`; the PNGs are kept). Face scanner: a photo it can't read is remembered, so its 15 MB is not fetched again (`lib/star/faceScan.ts`).

Not done:
- Scenes still load all 8 Style A heads (1.7 MB, ~54 MB on the chip) when they show 1–4 people. Pass the heads up front.
- KTX2 for the people and heads (toon heads 6.7 MB each on the chip, `star-pass/3d/reward-glasses.glb` 51 MB, `human3d/human.glb` 50 MB): check first that nothing reads their pixels.
- Load the shop's items only near/in view: the room is 12 × 16 m, everything is in view from the door, so it saves little; not built.
- Career 3D (engineView, job A's file) and cut scenes (the cut-scene builder's) were measured, not changed.
- Not seen on a phone. The look of the KTX2 shop items was checked on one still pair only (near-identical; the smart-watch band a shade lighter).

Tools: `scripts/perf3d/load.mjs` (`--files` lists every trip), `prof.mjs` (top costs and who calls them), `newprog.mjs` (shaders built after ready), `png-refs.mjs` (which PNGs the code uses), `serve.mjs --cache=vercel` (the live site's cache headers).

### 3D lag pass 4 (9 Oct, night)

Harry: "I want loading times eradicated, I want animations clean in every mode." Same picture, less work. Measured on this machine (SwiftShader, 390×844, page thread slowed 4×; it has NO parallel shader compile, so a shader built "in the background" here is still paid on first use; count shaders, trust the phone).

| Item | Before | After |
|---|---|---|
| 1. Style A heads fetched | drill 8, cut scene 8, garden 8 | drill 3, cut scene 4, garden 5 (−0.9 to −1.1 MB; drill ready 6.5 → 5.2 s, cut 5.7 → 4.4 s) |
| 2. KTX2 (one bodies, human) | one body 11 MB, human ~50 MB on the chip | ~2.8 MB / ~13 MB (still pairs: mean pixel change 0.9 / 0.4 of 255) |
| 3. Career 3D revisit (first frame) | 5.7 s (43 shaders rebuilt on frame 1) | 2.8–3.7 s (0 screen shaders; look H's own built before ready) |
| 4. Bench "GET OUT THERE" freeze | 418 + 344 ms long tasks | built, NOT re-measured (needs a fresh `next build`) |
| 5. Garden: shaders built after the cover | 22 | ~5 (the cars that arrive late, one lamp variant) |

Done:
- `toonHeadsFor(people)` (`lib/star/people3d.ts`): the heads makePerson3d will pick for these ids. Garden, drills (play3d), ovation, farewell, cut-scene people pass it to `loadPeople3d`. Files are cached per URL, so scenes share them.
- KTX2 twins `*.ktx2.glb` for `onebody/*.glb` and `human3d/human.glb` (`scripts/perf3d/ktx2-models.mjs`, `KTX2_MODELS` + `loadModel3d` in `lib/star/three3d/ktx2.ts`, POLICY skip lines). Files grow (one body 0.5 → 1.4 MB, the UASTC normal map). The preload asks for the twins.
- Career revisit: `RealLook.compile` (`real/look.ts`) builds shaders for look H's own picture target; `createEngineView` waits up to `H_WAIT_MS` for H so it opens straight in it (the kit's first frames had built 43 screen shaders, then H built its own). The spares are built a slice at a time while H loads, the drawing buffer is sized while loading. `relaxIdleArms` reads matrixWorld instead of re-walking the chain: same numbers bit for bit, 42% faster.
- Bench: the two freezes were the chance space built on the first chance (`generateSpace`, 373k crossings) and each kit's sprite atlas coloured in one go. `warmChanceSpace()` (`chanceFormula.ts`) and `warmSpriteKits()` (`sprites.ts`) do both in slices from CanvasMatch's mount, while the commentary runs.
- Garden: the bench and car pictures (`makeImpostor`) are drawn into their own target with their own lights and no fog; their first bake built every shader on frame 1 (~2.4 s here). `prime()` builds them during loading.

Not done:
- Style A heads stay WebP: ETC1S tinted the skin a shade grey-blue (the toon shader reads skin and hair off the map); UASTC kept it but a head went 220 → 920 KB. Try: UASTC with sRGB flag + stronger RDO, or a 512 colour map.
- `star-pass/3d/reward-glasses.glb`: twin not shipped (no still of it checked; Podium3D already calls `loadModel3d`, so adding it to both lists is all it needs after a still).
- Item 4 after-numbers; and on this machine the garden's ready→first gap did not shrink (no parallel compile here). Check both on a phone.

Tools: `scripts/perf3d/prof2.mjs` (profile the Nth open in one page: `THROTTLE=4`, `STAY=ms`), `progcache.mjs` (which shaders survive leaving and coming back), `newprog.mjs --visit=2`, `scripts/perf2d/bench-prof.mjs` (profile from GET OUT THERE to the first aim, worst long tasks), harness scene `H.person` (one person under the page's Settings). Note: with `M.finish=false` a long stay piles GPU work up and the next first frame "waits" 25 s; that is the harness, not the game.

### 2D shop

- **What:** a new 2D shop (Cans · Boots · Style) and a new Shop page. Settings → Look → "Shop: New | Old" (`lib/star/shopLook.ts`, row `shop2d` in `gameVersions.ts`), default New. Old = `components/star/Shop.tsx` + `ShopPage.tsx`, untouched.
- **Where:** `components/star/shop2d/` — `StoreShop.tsx` (the three tabs, item sheets with the level ladder, confirm sheet, purchase moment), `StoreLanding.tsx` (Home's Shop page), `parts.tsx` (hero, tabs, framed card, ladder, badges, sheets). Wired in `app/star-dev/page.tsx` (shop phases + the Shop swipe page).
- **Art:** Higgsfield UI dressing only (Harry: "I meant higgs for the UI"), 17 credits, in `public/star/shop2d/` (credits in its `LICENSE.txt`; packer `tools/shop2d/pack.py`). Item pictures are the existing `/shop/*.webp`, KIB can art and drawings — no new item art.
- **Kept:** every buy handler and price, boot sponsor 25%, banned boots via the black market (lawyers option in the confirm sheet), unlock chain locks, phone flash + `phone-tile` tour target, worn-out repair, "Sold out" per visit, focus from the 3D shop. New: Use a can from the Cans tab, "View in 3D shop" on items the 3D shop has (opens the 3D shop; it does not jump to the item).
- **Judge it:** `/star-dev/media-lab?shop=kib|boots|lifestyle|landing` (+ `&look=old`), buying works on a sample career.
- **Open:** Harry approved Cans and Boots; Style had one more pass (2-up cards, chunky group tabs, fame banner) — not yet re-judged. The basket stays off (`BASKET_ON`), so the new shop has no basket.

### 2D shop (Showroom + Feed)

- **What:** the New option of Settings → Look → "Shop: New | Old" is now the Showroom + Feed shop (Harry, 9 Oct: "showroom swipe + feed is definitely something"). One item fills the screen. Swipe left/right = items in a category (dots, tap a dot to jump); swipe up/down = the next category (Cans → Boots → Drip → Gadgets → Cars → Homes → Holiday; the rail at the top jumps). Back chip top-left; balance + fame chip top-right (tap it: the fame banner). Buy/Upgrade pinned at the bottom; tap the item for its sheet (level ladder, what you gain, View in 3D). PC: mouse drag, wheel/trackpad, arrow keys, side arrows.
- **Where:** `components/star/shop2d/ShowroomShop.tsx`, wired in `app/star-dev/page.tsx` (shop phases). Old is still `components/star/Shop.tsx`. The earlier card store (`StoreShop.tsx`) is only on the media-lab bench now (`&look=grid`).
- **Pictures:** `public/star/shop2d/items/*.webp` — 1440x1080 renders of the same Blender models as `/shop/*.webp`, no shadow floor (the page draws a soft contact shadow). Made by `tools/shop2d/render_big.py` (it sets `SHOP_RES`/`SHOP_NO_FLOOR` in `tools/blender-shop/scripts/studio.py`), about 40 s a picture on this machine. Not the Higgsfield GLBs: those are one model per family, so every level would show the same thing ("Rusty Moped" as a superbike). Missing still → the small picture. Test: `tests/star/showroomShop.mts`.
- **Pictures from the 3D models (Harry, 12 Oct 2026: the 2D pictures were "a really bad version of the model"):** Settings → Look → "Shop pictures: New | Old" (`lib/star/shopPicsLook.ts`, row `shopPics`). New = `public/star/shop2d/items3d/`, rendered from the 3D shop's own `*-hf.glb` by `tools/shop2d/render_from_3d/` (read its README). Cars and the motorbike are repainted per level (worn → blue → red → black → gold); the SUV, jet, homes, watches, jewellery and boots show one picture for every level, as the 3D shop does. Items with no 3D model (suit, art, phone, console, headphones, music, tablet, TV, gaming PC) keep the drawings.
- **Kept:** every buy handler, price, sponsor 25%, black market + lawyers, Style locks, worn-out repair, sold out per visit, focus from the 3D shop, Use a can.
- **Judge it:** `/star-dev/media-lab?shop=kib|boots|lifestyle&cat=cars` (`&look=grid` = the card store, `&look=old` = the old shop).
- **No front page (9 Oct, Harry: the framed grid was "horrendous"):** Home's Shop swipe/tab opens the Showroom directly (`page.tsx` SwipePages `onIndex`; last category remembered in `lastShowroom`). `StoreLanding.tsx` is now only the shop window you see mid-swipe. Sponsors / Casino / Store / 3D shop are `links` at the end of the rail. The dev bench passes `guideCorner` so the page-guide eye never covers Buy.
- **Boot pictures (9 Oct):** `public/star/shop2d/items/boot-*-L1..L5.webp` are now Higgsfield (nano_banana_2) product shots made FROM each level's Blender render (same colours, graphic, collar, gold sole, wear), on flat grey, keyed to transparent locally (corner-fit background + edge flood fill). 35 pictures, ~53 credits. The old flat renders are still in `/shop/boot-*.webp` (small fallback).
- **Not built:** the live GLB turntable on the showing item (the GLBs don't change per level, and a second WebGL scene costs frames on phones).

### Career 3D camera + size

**Harry's feedback** (4 iPhone screenshots, Chelsea v Brentford, Match view 3D On): "have you even applied the camera and sizing changes to 3d? The animations are a bit wild and rough, dragging is having to be done off the pitch alot and players too big, angle too low etc. … also we need a 3d/2d toggle in game and a setting cog whilst match commentary is on."
What the shots showed: one chance drawn straight top-down with dot men (a side-on chance copying the 2D camera); you at the very bottom edge so the drag ran off the pitch; one camera close and low with three huge men and half the frame empty grass.

**Target rules**
- One angle for every chance kind: asked for 35–45°, then Harry after the 8% still: "the players and goalie could be even smaller and the camera a little bit higher still" → **48° (50° when it cuts empty stand)**. Never top-down, never at the grass. Corners and side-on chances use the same angle, turned.
- The ball (while you aim) at 55–65% of the height, so ≥ 25% of the canvas below it is pitch to drag on.
- Frame only the action: ball, you, the 2 nearest team-mates you can pass to (within 11 m across), the 2 nearest defenders, the keeper and goal when in range.
- A man at the ball a set share of the canvas height (measured through the camera), not a fixed 1.6×. Asked for ~10%; Harry chose 8%, then **6%** (players and keeper) after seeing it.
- Smooth: glide between chances, hold still while you aim, crossfaded clips, no walk/jog flicker, turns capped.

**Done** (all under Settings → Look → "3D camera: New"; Old is untouched)
- `lib/star/style3d/broadcastCam.ts`: the camera, pure (no three.js). `solveBroadcast`, `actionPoints`, `BROADCAST` numbers.
- `lib/star/style3d/engineView.ts`: `placeBroadcast` uses it for every facing; glide (~0.4 s), held while a finger is down / the arrow is up / the strike screen shows. Smooth playback: crossfades ≥ 0.24 s, a gait kept ≥ 0.35 s, turns ≤ 540°/s, steadier speed reading, a man who appears starts in the right pose. Ball drawn at the men's scale, capped 2×.
- `tests/star/broadcastCam.mts`: 13 kinds × 20 seeds at 390×844. Angle 48–50°; room below the ball 40–45%; at the 6% default the man is 6.0–6.2% of the height in all 260 (8% gave 8.0–8.3%, median 1.45× life size; 10% gave 9.4–10.5%, median 1.8×). The crossbar sits 7 / 13 / 34% down the screen (p10 / median / p90): close chances still show a band of stand above the goal. Seen in one still (one-on-one: 6.1%, 1.55× life size, 48°).
- In the match's stats bar, by the speaker: a **3D | 2D** switch (instant, the chance carries on; writes "Match view 3D") and a **⚙** that opens this phone's Settings over the match, the match held while open (`components/star/Match3DLayer.tsx`; `EngineFrameObserver.hold` / `.chrome` in `lib/star/engineFrame.ts`; CanvasMatch reads them, additive).
- Test page: `/star-3d-bench-dev/scene?scene=real&cam=new&man=0.08|0.10|0.12` (size candidates), `&bcam=0` (the New camera as it was before, for before stills).

**Half-done**
- The size is 6% and the angle 48–50° (`BROADCAST.manShare`, `elevDeg`, `elevMaxDeg` in `lib/star/style3d/broadcastCam.ts`). The full 8 / 10 / 12% sheet over 4 chances was not finished (stopped at Harry's request): only one-on-one stills exist (today, 8%, 6%), in the round's scratch folder, not the repo.
- At 10% about 1 chance in 9 reached the 3.2× cap (`BROADCAST.kMax`); at 6% none does. Not yet judged on a phone.
- A small white dot sits on the grass just ahead of you in the one-on-one stills (before and after, so not from this change). Not traced.
- Close chances (ball 8–12 m out) keep up to a third of the screen as stand above the goal: with the ball held at 60% for the drag there is no room to bring the goal higher without making the men bigger than 10%.
- Not seen on a phone. Stills came from the Style Testing page's Real game (same engine view), not a career match.
- Smooth playback lives in `engineView.ts` behind `smooth()`; root motion was already pinned to the 2D record (no change); `ClipPlayer` (`lib/star/three3d/footballAnims.ts`) still drops the older clip if a new change arrives mid-fade.

**Next 3 steps**
1. Harry judges 6% / 48° on his phone (`/star-3d-bench-dev/scene?scene=real&cam=new&man=0.08` to compare); set `manShare`, and drop `kMax` to ~2.2 if he goes bigger.
2. Play a career match on a phone with "3D camera: New": check corners and byline crosses (turned 30° behind the attack), the drag room, and the glide between chances; then make New the default in Standard (`lib/star/gameVersions.ts`).
3. Make `ClipPlayer` blend from the current mix on an interrupted fade (no pop), and play the 3D/2D button and ⚙ with the `star-playtest` agent.

### Style A (cel-shaded people for every 3D person)

Harry: "Style A becomes the Knowitball standard look for EVERY 3D person". He
picked **Stylised** on the heads sheet, asked "what is happening with those
arms/hands?", and gave ~200 Higgsfield credits for better models.

**Done** (behind Settings → Look → "Player style: New | Old", default New, in
`PREVIEW_ROWS`; Old = exactly the old bodies and materials):
- Eight new generated people: six player heads (`public/star/people3d/toon-p1.glb` … `toon-p6.glb`:
  curls, quiff, buzz & beard, bun, fringe, ginger crop & beard) and two in suits
  (`toon-mgr.glb` grey & stubble, `toon-mgr2.glb` fade & beard; retired 28 Dec 2026, now in `tools/heads3d/retired/`). ~14.5k triangles
  each (old body 20.9k), 206–235 KB packed. The old C1–C3 files are gone from
  `public/` (sources stay in `tools/modeltest/c1`–`c3`).
- Builds are a scale now, not a file: Slim / Strong / Tall on any head.
- Hands: fingers are really skinned now (`weight_fingers` in
  `scripts/people3d/build_toon_bodies.py`; before, every hand vertex followed
  the hand bone only, so no finger pose ever showed). Hands 0.88 size; relaxed
  curl; idle arms baked (wrist 22° → 8°, elbow 27° → 13°, palms to the thighs
  0.68 → 0.96; `tests/star/runPosture.mts`). A light fingertip by the white
  shorts no longer reads as kit (hand zone kept out of the kit mask).
- Seeded picks: head, build, skin, hair per id (`toonPickFor`); a squad of 25
  uses 5–6 heads (`tests/star/toonPeople.mts`). Your look: Settings → Your look
  (head, build, skin, hair colour), saved as `player.head3d` / `body3d`.
- Wired places (through `makePerson3d`): career 3D match and Real game
  (`engineView.ts`), drills (`play3d/scene.ts`, `training3d/scene.ts`), dribble
  3D (`style3d/gameplay.ts`), shop, garden, casino, signing scene, farewell and
  ovation, cut scenes (`cutscene/people.ts`). Home and title: `ToonHomePlayer`
  inside `HomePlayerFigure` (one head file, 30 fps cap, drag to turn on Home,
  the old figure until it loads).

**Fixed after the first round:** glowing white squares on every lit Style A
person (shop, garden, cut scenes). Cause: the cel band's full-strength light
also fed the GGX highlight, which divides by the light angle, so silhouette
pixels blew up under the bloom. The highlight now uses the real falloff
(`patchToonBody`, `lib/star/style3d/toon/shader.ts`). Old saves get a seeded
head and build (`yourToonHead`); scenes load only their heads
(`loadPeople3d(..., heads)`); the house wardrobe in a kit is your Style A player.

**Not done (next):**
- 2D match players: DONE as an option (Harry: "remake the 2D frames but have
  it as an option in settings with the current 2D as the priority"). Settings →
  Look → "2D players: Current | Style A" (`lib/star/sprites2dLook.ts`), Current in
  every preset. Style A reads `public/star/sprites/index-a.json` + `atlas-0a.webp`,
  `atlas-1a.webp` and their masks, made by `node tools/sprites/new/bake-new.mjs styleA`:
  own cell sizes, the same clips, frame counts, fps, facings and strike frames, a
  standing man 45.3 px as today (`tests/star/spritesStyleA.mts`). The current
  files are untouched. Sprint, kick and the keeper's dives are posed from the
  nearest capture (`public/star/anims3d/mocap.glb`): their old clip files were
  never committed. Next: judge those three on a phone.
- Kit decals on the Style A shirt: the back number sits low (`uNumBox` comes
  from the kit lines; place it between the shoulder blades per head) and the
  shirt is flat colour (add the textured kit: weave, seams, collar trim).
- 2D match sprites. `node tools/sprites/new/bake-new.mjs reskin` re-bakes every
  cell on a Style A body into the same rects and anchors, but it is not
  shippable yet: atlas-0's sprint, kick and keeper dives came from GLB clips
  that were never committed, and the Old cells are cropped tight to the Old
  silhouette, so the Style A body overflows them (shrinking to fit gave scales
  down to 0.3). Needs a decision: re-bake with a fresh index (new rects,
  same frame counts and timings) or keep 2D Old.
- (Done 9 Oct: the back number between the shoulder blades, name, front number, cloth and patterns.)
- Garden's casual sets still use the human body.

**Half-done / not seen:**
- Stills were taken on the stand-alone harness only (`tools/styletest/heads.ts`,
  stills in the session scratchpad `r3styleA/stylised-hands.jpg`). The Old/New
  per-place sheet (`r3styleA/sheet.jpg`) was NOT made this round; the earlier
  WIP stills in `r3styleA/*-new.jpg` show the old C1 body.
- Home/title Style A player: built, type-checked, never seen on screen.
- Every scene loads all eight heads (~1.8 MB) when it makes its first person;
  fine on Wi-Fi, heavy on a first match on mobile data.
- Managers: the seeded suit head + grey hair works; no per-club manager face
  yet; the house wardrobe (`setWearerBody`, Harry branch) does not know Style A.
- Hair colour recolours the modelled cut; there is no ginger in `HAIR_COLOURS`,
  so the ginger head is shown in the seeded colour.

**Next 3 steps, in order:**
1. Open each place with Player style New and Old on a phone and make the
   Old/New sheet (`/star-look-dev`, `/star-shop3d-dev`, `/star-garden3d-dev`,
   `/star-3d-bench-dev/scene?scene=play3d`, the Real game tab, `/star-3d-area-dev/signing`,
   Home and title in `/star-dev` signed out). Fix what looks wrong there.
2. Loading: let scenes ask only for the heads they will use (pass the ids up
   front, or start with `loadToonHead` and fetch the rest after first paint).
3. Managers/staff: more suit heads (one Higgsfield image-to-3D is 18 credits),
   a per-club manager pick, and the house wardrobe's casual sets on Style A.

**Harry's decisions that apply:** Stylised for everyone; hands ~0.88, relaxed
curl, wrists ≤10°, elbows ~10–15°; Higgsfield up to ~200 credits, never below
a 60 balance (this round: 74 for heads 1–3 and the first suit, then 90 for heads 4–6 and the second suit = 164 credits; balance now 168.25);
same or fewer triangles per person than Old (14.5k vs 20.9k, 3 draws each with
outline and shadow, as Old); every new look behind New | Old.

**See it:** `/star-look-dev?head=h4&body=c2` (your player, a mate, a manager;
`?pstyle=old` for Old). Stand-alone stills without Next.js:
`tools/styletest/heads.ts` (`?head=h1..h6|m1|m2&view=front|34&clip=idle|run|kick_r&inset=hand`).

### Match Lab vs the real game: why the 3D looked worse (12 Oct 2026)

Harry: "how come in game the 3D doesn't look like this at all?" (a Match Lab still).
Then: "for cut scenes the Style A is good and in game the realistic players is good".

The Match Lab (`/star-3d-bench-dev/scene?scene=real`, `RealGame3D.tsx`) and the career
match (`Match3DLayer.tsx`) call `createEngineView` with the SAME options. Every
difference comes from the device and its Settings, not the mount:

| What | Match Lab still | Career on an iPhone (before) |
|---|---|---|
| Quality tier | High (a desktop browser) | Medium (Auto on every iPhone) |
| Post pass | MSAA 4×, sharpen, depth blur, 5 bloom levels | FXAA, no sharpen, no depth blur, 3 bloom levels |
| Pixel ratio / shadow map | 2.0 / 2048 | 1.5 / 1024 |
| 3D camera | New (page forced `?cam=new`) | Old (Standard default): wide, half the screen empty grass |
| Grass/crowd filtering | 4× | 4× |

Same chance, 390×844: `scratchpad/look3d/` stills of the round. The camera (Old
vs New) was the biggest visible difference on a phone; the tier second.

**Done:**
- Settings → Look → "Players in a 3D match: Realistic | Old" (`lib/star/style3d/toon/matchLook.ts`,
  row `matchPlayers3d`). Realistic (default) = every 3D football scene loads the
  non-Style-A bodies: `engineView.ts`, `play3d/scene.ts`, `training3d/scene.ts`,
  `style3d/gameplay.ts` pass `matchPlayerStyle()` as `loadPeople3d`'s new 5th
  argument. Old = follows "Player style" exactly as before. Cut scenes, garden,
  shop, house and Home keep "Player style" (Style A). Classic phones take Old once.
  The Home preload fetches the realistic body too when both are in use.
- "3D camera" New is now the default (`realGameLook.ts`, Standard preset).
- Camera New also asks look H for `crisp` (`real/look.ts`): grass, crowd and
  boards at up to 8× anisotropy. No draw, no MSAA, no triangle added.

**Not done:** MSAA 2× on Medium (the iPhone memory / context-loss risk, needs a
phone check); KTX2 grass/crowd are ETC1S (lossy) — compare `?ktx2=0` on a
phone before keeping them; the governor already keeps shadows and look H
until rung 3, so it was left alone.

### 3D match: one size, no teleports, the foot on the ball (12 Oct 2026)

Harry: "players are kicking and jumping/ half teleporting with the ball. The goalie and players are changing scale based on where the camera is whereas that should never be the case."

| Measured | Before | After |
|---|---|---|
| Men's and keeper's size (Match Lab stream, 919 frames, 3 chances) | 1.0–3.2 × life, variance 0.46, one frame jumped 2.2 | 1.35 every frame, variance 0 |
| Size over 260 chances (`broadcastCam.mts`) | 1.0–2.2 | 1.35 in all; man 6% in the median chance, 3.4% in the widest |
| A 2D jump of up to 4 m, drawn | one step | steps ≤ 0.5 m, caught up in ≤ 19 frames (`animSmoothMatch.mts`) |

- **Size**: `BROADCAST.fig` (`lib/star/style3d/broadcastCam.ts`) is the one size. The camera's distance does the framing (before: the figure scale `k` did). The Old TV camera is fixed at `TV_FIG_FIXED` 1.6 (`engineView.ts`).
- **Teleports**: `lib/star/style3d/figureFollow.ts` (`followStep`): the drawn man follows the 2D spot at ≤ 12 m/s, ≤ 3.5 m behind; over 4 m is a cut. His gait is read from the drawn move, so a 2D jump no longer flashes the sprint clip.
- **Half teleport in a one-shot**: a pass, shot, tackle or celebration started at its contact frame, where the clip's hips are already ~1 m forward, then walked back at the end. Now the hips are held over his spot (`pinHips`) through every one-shot and 0.4 s after. Keeper dives are not held.
- **Foot on the ball**: you stood a fixed 0.55 m / 0.42 m off the ball whatever way you faced. Now `calibrateFeet` poses each strike clip at contact once, and you stand so that foot meets the ball. Once the kick starts you are never dragged after the ball.
- `?animfix=0` (test pages only) draws it the old way, for before stills. `window.__ev3dDiag = {}` turns on measuring (`maxStep`, `scales`, `footBall` at contact).
- Test area: `/star-anim3d-dev`.

**Not done:** foot-to-ball at contact is reasoned, not measured on a screen (the old spot put the foot ~1 m × size past the ball); before/after stills and clips of the real match; a kick clip picked at the strike (`kickStyleFor`) that differs from the aimed one still uses the aimed clip's foot spot; keeper dives still add their own sideways travel on top of the 2D lunge.
### 3D match camera: the 2D's own frame (12 Oct 2026)

> History since 25 Dec 2026: the match has one new camera, see "The match camera, the crowd and the feel" at the end. The sizes in here still hold.

Harry (iPhone, Medium): "the framing is not exactly the same on 3d and 2d … on 2d it might be able to be a shot but on 3d it seems like a build up." One corner still had the camera inside the near stand, its roof over two thirds of the screen.

**The rule: the 3D camera shows the patch of grass the 2D shows, nothing cut, as little extra as the angle allows.** Settings → Look → "3D camera: New" (`lib/star/style3d/match2dCam.ts`, `placeMatch2D` in `engineView.ts`). Old is untouched; the broadcast camera (New before) is `?cam2d=0` on test pages.
- `visibleQuad`: the 2D's view box (`cam.viewport`), turned by `facing`, through the canvas tilt (`screenToCanvas`): 4 pitch points, exactly what the phone shows.
- `solveMatch2D`: the 2D's own facing (never turned), 50/55/60° down × lens 26/32/38°, each fitted so the quad's corners, a man's head on its far edge and a goal's bar touch the screen's edges; the one with the least extra grass wins (a small cost off 55°). Angle and lens are held for a chance; the position follows the 2D's box every frame (the 2D glides, so the 3D does).
- Stands: the near clip sits at 0.8 × the nearest framed spot, and every stadium material (`h-arena`) is clipped by a plane at the 2D view's bottom edge + 1.5 m, so nothing between the camera and the pitch is drawn. Shadows keep the whole stadium (`clipShadows` off).
- Men: sized against the screen ONCE per chance (a man in the action = `MATCH2D.manShare` 6% of the height, 1.5–3.0 × life) and held for the whole chance (PR #710: never resized as the camera moves). They lean back from the camera by (angle − 40°), picture only, so a man at 60° down still reads full height. Measured over 78 chances: 5.3–8.1% of the height, median 6.0%.
- A 2D view that runs off the pitch on the camera's side is cut 3 m past the line (`apron`) and sat on the screen's bottom edge: no dark band of stand base under the corner taker.
- Measured (`tests/star/match2dCam.mts`, 78 chances, all 13 kinds, phone box 372×704): people and posts the 2D shows that are on the 3D screen, 81.9% → 100% (whole chances 18/78 → 78/78); ball's distance from its 2D spot, median 172 → 33 px; extra grass, median 13%, p90 29% (side-on chances: the 2D looks straight down there, the 3D at 60°).
- Stills: `scripts/cam3d/frames.mts` (real chances, framed as CanvasMatch does) → `scripts/cam3d/stills.mjs` (perf3d harness `H.chance`) → `scripts/cam3d/sheet.mjs`.
- 3D quality: also in the in-match ⚙ and Settings → Match; a change rebuilds the 3D view when you tap "Back to the match" (`Match3DLayer.tsx`).

### 3D quality look: Medium and Low (12 Oct 2026)

Harry: "we need a way for say medium/low to not look terrible using every percent of optimisation we can". Every iPhone opens on Medium; weaker phones on Low. Rule: buy the look cheaply, never switch it off; keep or beat the frame time. Settings → Look → "3D quality look: New | Old" (`lib/star/three3d/tierLook.ts`, row `tierLook3d`, New in Standard). Old = each tier exactly as before.

What New does (all in `lib/star/style3d/real/post.ts`, `real/look.ts`, plus one blob in `garden3d/scene.ts`; look H scenes only: the career match, drills, garden, shop, casino):

| Tier | Added | Why it is cheap |
|---|---|---|
| Medium | Far-stand soft focus (`dof` 0.6, `dofOnce`) | The half-size copy it reads was drawn and thrown away before; read once on the centre, not inside each FXAA read |
| Medium | The bloom added once on the centre (`dofOnce`), not inside each of FXAA's 5–9 reads | Pays for the soft focus: fewer reads than before |
| Medium | Light sharpen after FXAA (`fxSharp` 0.45) | Uses the four corner samples FXAA already read: no extra reads. Wins back most of the 1.5 vs 2 pixel softness |
| Medium, Low | Pitch, crowd, boards at 8× / 4× anisotropy | A texture setting, no draw; sharp stripes and lines at a slant instead of more pixels |
| Low (and every tier's emergency rung "off") | The broadcast grade inside the tone map: three's ACES, then S-curve, split tone, saturation, a touch of warmth (`gradeToneMapping`, three's `CustomToneMapping`) | No pass, no target: a few ALU ops in the tone map every lit material already runs. Fixed numbers (no colour cube, no vignette: those need a texture / the screen size) |
| Low (and lite/off rungs) | A long soft shadow from every man along the sun, beside his contact shadow | Same instanced draw as the contact shadows (`CS_MAX` 40 → 80) |
| Low, garden | The same sun shadow under you | One small blob mesh |

Not done, and why:
- Baked/cached shadows for the stadium: already there (`bakedLight` stadium set on every tier; `shadowCache.ts` keeps the static map). Low keeps no live map at all.
- A 5-level bloom chain on Medium: tried, +4 small passes for a slightly wider glow; measured as a cost, dropped.
- SMAA: a 3-pass method; FXAA + sharpen is one pass and looked close enough on the stills. Low keeps the canvas's own MSAA (no pass at all), which already has clean lines.
- Render at 1.25–1.5 then sharpen: that is what Medium now does (1.5 + sharpen). Low stays 1.25 with MSAA.
- Light probes / toon ramp on Low, crowd impostors, player LOD: not measured this round. The crowd is already a few merged textured meshes.
- The governor already drops the moving picture's pixels (rung 2) before any look (rungs 3–4); left as it is. Its emergency rungs now keep the grade (above).

Measure: `node scripts/perf3d/tiers.mjs <career|garden> <high|medium|low> <new|old> --out=DIR` (one still + draws, triangles, posts, ms a frame; runs the harness with `?gov=0&tierlook=…`). Test: `tests/star/tierLook.mts`.

Measured here (SwiftShader, no graphics chip, harness career chance and garden, `?gov=0`). Draws and triangles are the frame meter's; ms is the gap between frames at dpr 1 over 20 s; this shared machine moved ±40% run to run, so the ms only says "no clear change".

| Tier | Draws | Triangles | Post passes | ms a frame, before → after |
|---|---|---|---|---|
| Career High | 84 | 285k (shadow frame) | 11 | 1207 (reference) |
| Career Medium | 80 → 80 | 285k → 285k | 7 → 7 | old 373–809, new 360–738, paired runs −1% to +7%: within noise |
| Career Low | 46 → 46 | 208k → 208k | 0 → 0 | 792 → 802 (two pairs; noise) |
| Garden Medium | 145 → 148 | 166k → 168k | 7 → 7 (was 11 with the dropped 5-level bloom) | not measurable (1–3 frames a window) |
| Garden Low | 133 → 134 | 139k → 139k | 0 → 0 | 813 → 807 |

Final pass reads per pixel on Medium (reasoned from the shader, not measured): before ~10 on a plain pixel (5 FXAA reads × colour + bloom), after ~7 (5 × colour, + bloom once, + depth once; + the soft copy only where the far stands are). Low: no pass added; the grade is ~15 ALU ops inside the tone map. On a phone (estimated, not seen): Medium the same or a little cheaper; Low under 1% more.

Stills (390×844 at 3×, the same chance, High | Medium before | Medium after | Low before | Low after): made by `tiers.mjs` then a contact sheet; not committed (scratch). The garden stills are not the same moment (the walk-in runs per frame, and each tier draws a different number of frames).

**Round 2 (12 Oct 2026, Harry: "put full focus on the medium/low look").** Still behind the same New | Old setting.

| Tier | Change | Cost |
|---|---|---|
| Low | High's own colour chain in the tone map (`lib/star/style3d/real/toneGrade.ts`): the pass's ACES (not three's), tint, lift, S-curve, split tone, saturation and the broadcast LUT as a 10-term colour polynomial fitted to `public/star/look/lut-*.png` (weighted mean error 0.066 day, 0.041 golden and night, of full scale; weighted extra to dark colours). Per place (stadium / garden-shop-casino) and time of day: 7 slots. | No pass, no texture: about 45 ALU ops a lit pixel instead of round 1's ~15 (estimated from the shader). |
| Low | Which slot: the tone map's only per-frame number is the exposure, so the pass writes `exposure + 16 × slot` (`gradeExposure`) and the shader splits it. Slot 0 = round 1's fixed grade (anything without a slot). | Nothing. |
| Low | High's vignette as a ring mesh multiplied over the edges (`makeVignette`, post.ts); the middle where it would darken under 3% is left out (`vignetteCells`: 128 of 144 cells drawn at 0.3). | +1 draw, ~600 triangles, a one-multiply fill on the ring. No texture read. |
| Low | The sky gets the tone map and colour space (`H_SKY_GRADE`, only when New; no-ops inside the pass's picture). | Nothing measurable. |
| Low | Men's sun shadow: own draw at 0.3 opacity, 0.7–1.5 m long (round 1: shared draw at full strength, up to 4.2 m: dark streaks). Garden: the same under you. | +1 draw; about a third of round 1's shadow pixels. |
| Low | Pitch colour scaled (`GRASS_LOW_RGB`) and mown stripes ×1.25: no sun shadow map makes Low's pitch brighter and flatter than High's under the same grade. | Colour numbers only. |
| Medium | Crowd and LED boards sample with a −0.5 mip bias (`crowdMipBias`, arena.ts); anisotropy is now set before the stadium is built, so the boards (copies taken then) get 8× too (round 1's never reached them). | Same one read a pixel; a few more texture-cache misses on two materials. |
| Medium | Grade, LUT and vignette: already High's (the same final pass); unchanged. | — |

Not done in round 2: SMAA (not tried; FXAA + sharpen kept), a pre-sharpened crowd texture, crowd impostors, player LOD, light probes, cel shading on Low, the goal net and lines as geometry, player rim light on Low. Stills: `tiers.mjs … --tod=day|golden|night` (new flag; the garden takes `sky`).

**Round 3 (12 Oct 2026, Harry: "keep fixing").** Same New | Old setting. Draws and triangles per tier unchanged (Low 50/51, Medium 80–82 with a shadow frame).

| Tier | Change | Cost |
|---|---|---|
| Medium | Goal net: the mesh fades (at most 70%) to a faint flat haze where a cell is under ~7 px (`netFade`, `NET_FADE`, `NET_FADE_MAX`, `NET_FAR_ALPHA` in `real/arena.ts`); the net texture's anisotropy drops to 1. Before: the mesh aliased into horizontal bands (moiré). | Two derivatives and a mix on the net's pixels only; no read. |
| Low | The stands' baked sun shadow raised to a power (`shadePow`, a new `BakeStrength` field in `look/bakedLight.ts`), so the stand and roof shadow bands across the pitch read like High's live map. Golden 2.6; day and night 1 (day's box is already near black, night's shade is 0.2). | One `pow` in the shader; no read, no draw, no shadow map. |
| Low | Pitch colour and mown stripes per time of day (`LOW_PITCH` in `real/look.ts`, replaces round 2's one scale for Low). Day grass now matches High's green (99 vs 98 on the stills; was 83). | Colour numbers only. |

Measured on the pitch (blurred, the same chance; mean colour, then spread of brightness 10th→90th %): day High (58,98,56) 106 · Low before (60,83,49) 87 → after (67,99,56) 94. Golden High (58,87,35) 56 · Low (66,86,40) 42 → (61,87,39) 48. Night High (32,82,40) 65 · Low (42,84,50) 50 → (40,82,49) 57. `tiers.mjs` now takes `--q=` (extra page query) and `--tag=` and prints the broadcast camera's man size (`tv`).

Not done in round 3: Low's day red is still ~9 higher than High's (it comes from the grade, not the grass colour); Low's day penalty box under the stand's baked shadow reads near black (High's is dark green); soft contact shadows on Low were already there (round 1–2), not changed. Men's size: measured, not changed (the camera has a new owner): the harness chance draws a man 4.96% of the canvas height now (fig 1.35) against 6.14% before #710 (k 1.708), the same on High, Medium and Low.

### Cut-scene camera + music (9 Oct 2026)

Harry: "do a pass of camera angles in the cut scenes, hide bad animations with
good zooms and angles, wide angles, music."

**What it is:** Settings → Look → "Cut-scene camera: New | Old" (`lib/star/cutscene/look.ts`,
row `cutsceneCamera` in `lib/star/gameVersions.ts`, default New). New runs the
film pass (`filmPass` in `lib/star/cutscene/cinema.ts`) over every script before
`director.ts` plays it, hand-made or generated. Old plays the script as written.
The pass, in order: opens on a wide of the place; a plain medium in a two-person
talk becomes an over-the-shoulder; no close shot on a journalist (his stand-in
head smears); a wide never stays on a weak move longer than 1 s (`WEAK_WIDE_MAX`):
it cuts to the prop (pen, trophy, shirt), the face or the other person's
reaction, 1.2–2.4 s each; a walk is covered from behind into the light or a
head-and-shoulders from the front; no face ever fills the frame (close-ups
become head and shoulders: the face texture goes soft and orange that close);
an insert of hands on the desk or the handshake becomes an over-the-shoulder
(floating hands); every shot moves a little; cuts snap onto the start of a
move; no fade up from black; an over-the-shoulder behind a seated man looks
over his chair. With New the director also softens the bloom (×0.35) and the
close-up rim light (1.8 → 0.5): they drew a red-orange halo round every body.

**Move quality tags:** `CLIP_QUALITY`, `POSE_QUALITY`, `GAIT_QUALITY` in
`lib/star/cutscene/presets/clips.ts` (good / ok / weak). `weakWindows(script)`
reads them plus the pen, handshake and prop grabs. Tag a new clip there when you
add it; a clip that improves goes from weak to ok and the camera stops hiding it.

**Farewell:** `retired` has its own story now (stadium, `farewell-walk` beat:
guard of honour, last walk, salute) and a hand-made fixture `farewell`. Before,
it had no story and fell back to another scene's room.

**Music:** `lib/star/cutscene/music.ts`: five beds (signing, trophy, walkout,
press, farewell) in `public/sfx/cut-music-*.mp3`, 20–24 s loops, 240–280 KB,
made from code by `tools/cutscene-music/make_beds.py` (no samples; licence in
`public/sfx/CUTSCENE-MUSIC-LICENSE.txt`). Fades in and out, drops to a third
under talk, silent when Sound effects is off. On the Sound Board under
"Cut-scene music", so a better take can replace any of them. Higgsfield's audio
tool makes speech only and refuses music, so no credits were spent.
Only the director page plays cut scenes today; a host plays music with
`createCutsceneMusic(script, sfxUrl(musicCue(musicBedFor(script))), sfxOn)`.

**See it:** `/star-3d-bench-dev/scene?scene=director&fixture=farewell&clean=1` (`&cam=old` for Old).
**Tests:** `tests/star/cutscene.mts` (film pass on every fixture and event; music bed and ducking).

**Next:** shallow depth of field is not done (the cel style has no depth pass);
nobody has listened to the music yet (levels measured only); the real game does
not play these cut scenes yet.

### Style A men in the 3D match, like the Home player (12 Oct 2026)

Harry: "I want it in style A but I don't want that blocky minecraft look. I want exactly what the model looks like in the home screen".
Settings → Look → "Players in a 3D match: Style A | Real | Old" (`lib/star/style3d/toon/matchLook.ts`, row `matchPlayers3d`). Style A is the new default (stored key moved to `…-style2`, so every phone takes it once; a phone on Old keeps Old). Real = the realistic bodies. Old = follows Player style, exactly as before.

Why the men looked blocky, measured on one man at the same on-screen height (`scripts/perf3d/styleA.mjs` + the harness `homeman` scene; stills in the session scratchpad `styleA/`):
- Light: the stadium sun, rim, floodlights and grade washed the kit pale (shirt red read pink) and the skin yellow. Home lights him with its own soft rig.
- Edges: Medium draws at px 1.5 then FXAA + the light sharpen (`fxSharp`, post.ts). That sharpen gives the crunchy, stepped edges; Old tier look is soft, High (px 2, MSAA) is clean. Not changed here (post.ts belongs to the look work): the next fix to try.
- No outline on Medium (`prof.outlines` is High only); Home has one.
- The pale glow round the legs of the man on the ball is the ball's additive light ring (`real/ball.ts`), not a halo on him.
- Size: from 48° above a Slim man at ~6% of the screen reads thin and small-headed.

What Style A does now (only in the 3D match and the animation grid):
- `HOME_LIGHT` (`toon/shader.ts`, uniform `uHome`): the body shader lights the man with Home's own rig (hemisphere 1.2, warm sun 2.6 from the camera's upper right, cel bands, warm rim) whatever the stadium does, adds an ink line on the silhouette (no extra draw), and caps brightness under the bloom.
- `HOME_MATCH_BUILD`: head 1.32, neck 1.4, full-size hands, ×1.14 across.
- The ball's light ring is off (`setHBallLightRing`, back on when the match view closes).
- Each man his own look: `lib/star/playerLook.ts` (`playerLookFor({ id, position?, skin? })`, no three.js, for the 2D re-bake later): head, build and height by role (GK/CB taller, CDM stockier, wingers slighter), flair heads (Bun, Quiff) and bleached hair more often up front, seeded skin, boot colour. The match frame has no positions yet, so only the keeper is placed by role.
Cost (harness career chance, Medium, same frame): Realistic 82 draws / 326k triangles → Style A 82 / 267k (the same 11 skinned draws). The look adds no draw and no texture.

Animation grid: the harness `animgrid` scene + `scripts/perf3d/animgrid.mjs` + `animsheet.py` make a contact sheet of every match clip (35 tiles, none missing) at 0/25/50/75%.

Not done: Medium's edge crunch (post.ts sharpen), positions into the frame for `playerLookFor`, long hair / mohawk / braids heads, clip work (foot slide, blending) beyond checking each clip plays on Style A.


### One fixed size, the set-piece camera, the taker's run-up, clean men on Medium (12 Oct 2026)

Harry on the penalty still: "are you drawing from scratch? We should be using the penalty animations, why is he just stood next to the ball … can you also see how off the scale of the goal is?" Then: "no changes in size for any player or goalie or goal should ever occur", and "the goalie's head is out the damn goal".

**RULE: one fixed size, always.** Men, keeper and goal each have ONE scale (× real life), the same in every chance and every frame. Never size anything per chance, and never let a size follow the camera: the camera's distance does the framing. `MATCH_SCALES` / `MATCH_SCALE_PICK` in `lib/star/style3d/match2dCam.ts` (default **A = real life**: man 1, keeper 1, goal 1, no lean). B (men 2×, goal 2.5×) and C (halfway) exist only for comparison stills (`?mscale=B|C|current` on test pages). The goal scale reaches the stadium through `setArenaGoalScale` (`real/arena.ts`, 3D camera New only). Tests: `tests/star/match2dCam.mts` (one scale in every chance; the keeper's height on the screen 0.71–0.74 of the bar's, real 0.74).

Measured (`npx tsx scripts/cam3d/scale.mts`, 78 real chances, phone box 372×704): before, men 1.5–3.0× chosen per chance, a man 1.94× the bar's height on the screen (real 0.74; the 2D view 0.76). A: man 0.65 of the bar, the keeper 0.73; a man in the action 2.1% of the screen height (median), 0.9% on a wide corner.

**Set-piece camera.** Every kind is framed as the 2D (wide) EXCEPT a penalty and a direct free kick: `solveSetPieceCam` (`match2dCam.ts`, `SET_PIECE_CAM`) keeps the ball, the taker, the keeper, the whole goal and the wall on screen and puts the taker at ~5.5% of the screen height, by camera distance only. Worked out when the chance starts (ball spot while aiming) and held. Touch is unchanged: the 3D view maps a finger through the grass under it (`groundAt` → `to2dClient`), so the drag lands where the 2D expects it (test: the ball's spot on the glass maps back to the ball).

**The man on the ball** (`lib/star/style3d/setPiece3d.ts`, engineView `takerSpot`, `moveMocap`):
- Penalty / free kick: the 2D already stands him a few steps back (`standBackFor`) and walks him in over `runS`. The frame now carries `runup: { t, runS }` (CanvasMatch → `EngineFrame.runup`). The 3D plays the real run-up-and-strike capture `kick_r` / `kick_l` (CMU 11_01) for the last ≤1.2 s, timed so it reaches its held backswing exactly when the 2D's strike screen opens, then swings through on the tap. He is drawn onto the spot where that clip's foot meets the ball over the same stretch.
- Corner / open play: a stance behind the ball on the line of the shot (corner 2.6 m / 35°, open play 1.3 m / 12°, the kick-foot's side), facing the ball; when the strike screen opens he takes the last steps in on the same clip (1.0 s / 0.45 s).
- The keeper is set and on his toes from the moment a penalty taker stands over the ball.
- Test: `tests/star/setPiece3d.mts`.

**Medium: clean Style A men** (`real/post.ts` `menClean`, `toon/shader.ts`): the match men write 0.5 into the picture's alpha; Medium's final pass skips FXAA inside a man and never sharpens him; his outline on the grass is still smoothed. No extra texture read (the alphas come from FXAA's own reads), so the frame cost is the same or lower. Only with "3D quality look: New"; Old unchanged. `?menclean=0` shows before. Harry: "defo an improvement".

**Stills:** `npx tsx scripts/cam3d/frames.mts DIR --phases` (real chances from `buildScenario`, with CanvasMatch's own penalty/free-kick stance, plus run-up and strike-screen frames) → `node scripts/cam3d/stills.mjs DIR new stylea [--q=mscale=B] [--tag=x]`; `node scripts/cam3d/cleanStill.mjs DIR NAME` draws one moment with and without `menClean`.

**Not done:** none of this seen in a real career match (`/star-dev`) yet, only the harness; the open-play step-in at the strike screen not caught on a still (the harness draws a frame every 1–5 s); a free kick's wall has no set "arms in" pose (no clip); box markings are never scaled (they sit under the ball).

### Sizes are absolute; the camera only moves (12 Oct 2026)

Harry: "Why can't the players just have a measurement on their own? Why is it 4% of the screen? … why aren't they just a set size?"

| Size path (before) | What it did | Now |
|---|---|---|
| New camera (2D's frame) | men, keeper, goal 1.0 (MATCH_SCALES A) | SIZE3D 1.0 |
| Broadcast camera (`?cam2d=0`) | 1.35 (BROADCAST.fig); `?animfix=0`: 6% of the screen, 1.24–2.05 by chance | deleted |
| Old camera, goal up | men 1.6 (TV_FIG_FIXED), keeper 1.36; `?animfix=0`: from pixels per metre (TARGET_PX 46), 1.99–2.22 | deleted |
| Old camera, side-on / exact | men 1.3 (figScale / ENGINE_VIEW_FIG_SCALE), keeper 1.105 (× 0.85) | deleted |
| `?fig=` / `?man=` / `?mscale=` | test flags picking a size | removed |
| Ball | New: min(2, man size); Old: the style's 1.7–2.0 × 0.85 | SIZE3D.ball 1.0 |
| Style page Free Roam (`gameplay.ts`) | men 2.0 (look H 1.45), ball the style's 1.7–2.0 | 1.0 |
| Anim test page (`animGrid3d.ts`) | 1.35 | 1.0 (its camera moved closer instead) |
| Drills / Free Roam (`play3d`) | 1.0 already | unchanged |

- `lib/star/style3d/size3d.ts` is the one place. `engineView.ts`'s `figNow()` and `keeperFig()` return it; nothing else.
- One 3D match camera: `placeCamera` = `placeMatch2D`. Old cameras are in the repo's history, not in Settings.
- `matchScale()` always returns A; MATCH_SCALES B / C / current are paper numbers for `scripts/cam3d/scale.mts` only.
- Left on purpose: the 2D-frame camera still keeps head room for a 5.4 m man at the top of its frame (`MATCH2D.figMax`) and returns a framing number `k`. Camera only; it never sizes anyone.
- Test: `tests/star/size3d.mts`.

### Small men read cleanly (12 Oct 2026)

Harry, on a Medium crop: "I just don't like how pixely the players look … compared to [the Home player] it doesn't seem the same." Sizes stay real; only the drawing changed (`lib/star/style3d/smallMen.ts`):
- Medium draws at pixel ratio 2.5 (was 1.5). Harry: "pixel ratio 2.5 already looks better". Needs a phone check for frame time.
- A 2.2 px screen-space ink line round every man (`outlinePx` in `people3d.ts`, `setPeople3dOutlineRes`), on every tier. Harry chose 2.2 over 2.8.
- Flat 2-tone cel and no rim (`uSmall.x` in `toon/shader.ts`), no kit weave or seam, skin/hair map mip bias 1.5 (`uSmall.y`).
- Measured here at px 2.5 (one penalty frame, frame meter): about 48 draws and 78k triangles with the ink line, against about 46 draws and 49k triangles without it (the line redraws each man's body). The meter's numbers swing ±10 between frames.

### Camera: corners, zoom, penalty (12 Oct 2026)

> History since 25 Dec 2026: the match has one new camera, see "The match camera, the crowd and the feel" at the end. The sizes in here still hold.

Only the camera moves; sizes never change.
- **Corners** (`CORNER_CAM` in `match2dCam.ts`, `pick: "glide"`): the corner starts wide on view B (lower, turned 35°) or C (taker, ball, box, keeper and goal), seeded per corner while Harry sees both. From the kick it eases to view A (the box) in 0.42 s, following the landing spot. A, B and C can each be held with `pick`.
- **Byline crosses** take the corner's camera and glide (`CORNER_CAM_KINDS`). 3D only.
- **Cutbacks and tight angles** (`KIND_CAM`, `solveKindCam`, 3D only, Harry 12 Oct 2026): a cutback is side-on from the ball's touchline, framed on the action (men ~30–38 px, was ~15 px at 85 m). A tight angle is FIFA-style: low (30°) behind the taker, turned 14° over his shoulder so his body never hides the ball, the ball 70% down, the goal and keeper ahead. Both keep the drag room. (The code left on 25 Dec 2026: every chance uses `gameCam.ts` now.)
- **Camera swipe** (`ORBIT`, `orbitCamera`): a one-finger sideways drag that starts on open grass while aiming turns the view round the ball, ±45°; it eases back when the chance ends. The press is held back from the 2D game until it shows what it is, so a swipe never reaches it (no kick, no order). A press on the ball or a team-mate works as before.
- **Far, small men** (`SMALL_INK` in `smallMen.ts`): under 70 drawing px tall the ink thins, the light/shade step gets a soft edge and the face/hair map's mip bias fades. Above it, nothing changes.
- **Zoom** (`camZoom.ts`): two-finger pinch in the match, Settings → "3D match zoom", and the mouse wheel. -1 is closest, 0 the default, 1 the whole scenario the 2D draws. It keeps between chances. A second finger lifts the first touch where it started (a zero-length drag, so no kick).
- **"3D camera height (test)"**: degrees added to the camera's angle down. Testing only; 0 in the game.
- **Penalty**: `SET_PIECE_CAM.penaltyShare` 0.04 (a man ~4% of the height; free kicks stay 5.5%).

### B5: the 3D bench, natural skin, phone cameras, moving faces, the Home player (20 Oct 2026)

Harry liked the 3D audit plan (steps 1–5): "Fixing skin and light is very big."

- **The bench** (`/star-3d-bench-dev`, `lib/star/bench3d.ts`): the same ten shots at 390 × 844 (Home player, signing close-up, office, press, trophy lift, walk-out, garden, Free Roam, two generated cut scenes), each with the frame meter's numbers. "Before (19 Oct)" adds `?skinfix=0&framing=old&face=old`. Stills and skin numbers: `npx tsx scripts/bench3d/shots.mts --out=DIR --tag=after` (`--old` for the before). Cut-scene framing at phone size: `node scripts/bench3d/framing.mjs [--old] [--at=audit|shots]`. Home stills: `node scripts/bench3d/home.mjs PREFIX 3 8.6 20` (`window.__homeT` holds a moment).
- **Skin** (`TOON_SKIN` in `lib/star/style3d/toon/shader.ts`). Cause: per-colour ACES tops out red first, so bright warm-lit skin went lemon yellow; the warm grade added more. Fix, no new light or draw: (1) skin keeps half of a lamp's colour (white balance on skin only, `whiteBalance` 0.5); (2) while a post pass draws the scene into its picture, bare skin writes alpha 0.75 (`setToonSkinMark`), and both posts (`style3d/post.ts` for cut scenes, `style3d/real/post.ts` for look H places) tone-map those pixels by brightness only (`acesHue`, the hue kept) and spare them 80% of the tint/split tone/LUT; (3) drawn straight to the screen through three's ACES (Home, signing, office, Low), the shader hands skin over pre-solved so ACES gives the same curve (`TN_ACES_SCREEN`, ACES's own matrices backwards). The probe (`window.__toonSkin.probe(true)`) paints bare skin magenta for measuring. `?skinfix=0` = old skin.
- **A soft rim on Style A people** (`setToonRim`, `TOON_RIM`): a back light drawn in the body shader from a spot fixed behind him in the camera's frame. One setting per page; off by default. Home uses it (warm white, 0.75).
- **Phone cut-scene cameras** (`PHONE_FRAMING`, `phoneMinWidth` in `lib/star/cutscene/presets/camera.ts`): on a tall screen every person shot shows at least a set width at the subject (close 0.68 m, medium 0.85 m …), his head in the top part with a little room above it. Wide screens are unchanged. Inserts frame the whole prop (its real box, measured in `director.ts` anchorOf). `director.ts` `clearOfPeople` backs the camera out of anyone's head, body or arms (`PERSONAL_SPACE`) or a prop's box. On the phone `clearShot` checks a still camera at the phone's own framing through its whole shot (5 moments, chest and head height, anyone within 1.3 m of the lens, the second subject too unless it is a two-shot) and swings it round if anyone crosses the lens: the wider phone camera had put the mentor's face across the screen in "Watches him go". The shots are measured again when the screen changes shape (they used to be measured before the first resize, at a square screen). Tests: `tests/star/cutscene.mts` "a tall phone". `?framing=old` = the old cameras. Probe: `framing.mjs --at=dense` (3 moments a shot, plus "blocked": someone else's face over the subject's or across the screen).
- **Moving faces** (`lib/star/style3d/toon/face.ts`, GLSL `TOON_FACE` in `toon/shader.ts`): each Style A head's eyes, irises, brows, nose, mouth and paint colours are measured off its own picture (`/star-3d-bench-dev/faces`, `toon/faceMeasure.ts` → `toon/faceLandmarks.ts` via `scripts/bench3d/faces.mjs --write`). `addToonFace(T, person)` gives that person the cut-scene face's six shapes (smile, frown, brows up/in, press; the jaw shape is left at 0) and the shader's eye and mouth paint: the painted iris slides where he looks (each pixel reads the head's own picture from where the iris came from), the lids blink and narrow with a lash line, the lower lid lifts in a smile, the mouth opens over the lips with the upper teeth. Cut scenes: `peopleStub.ts` adds it to every Style A actor; the director gives natural blinks (`blinkAt`) and small glances (`wanderGaze`); expressions come from the beats' face tracks (`toonFaceFor`, `TOON_EXPRESSIONS`); the lips follow speak tracks. No photo faces. `?face=old` = still faces. Close-up check: `/star-3d-bench-dev/face` (an 8 s loop: blink, talk, glances, smile, sad, frown).
- **Home player alive** (`components/star/ToonHomePlayer.tsx`, `lib/star/homeIdle.ts`, `lib/star/homeSet3d.ts`): a 33 s round from the existing clips — idle, keepy-uppies (football.glb `juggle`, his own ball on the clip's measured touches), idle, a few words (mocap `talk`, the lips moving), idle, a quad stretch (football.glb `stretch`) — blended 0.45 s. On the idle: feet a little apart, arms loose (`relaxToonArms`), his weight shifting (`homeSway`). He stands a quarter turned, the camera a touch under his eyes, a soft blob shadow under his boots and the ball, the sun more from the side, the rim from behind. The face blinks, glances and talks. Test: `tests/star/homeIdle.mts`.
- **Measured on the bench (20 Oct 2026, this machine, no graphics chip).** Skin hue, median (the picked tones are 23–31°): signing 42.7° → 27.1°, press 45.2° → 28.1°, walk-out 38.2° → 27.1°, made-up trophy 40.0° → 28.4°, made-up goal 31.2° → 27.3°, trophy lift 20.5° (sat 0.99) → 24.2° (sat 0.68), office 32.6° → 25.0°, Home 27.2° → 26.4°. Yellow skin pixels (hue over 36°) in the four worst: 61–94% → 0–0.2%. Phone framing (`framing.mjs`): the audit's seconds 11 of 23 bad → 0; every camera shot of the 8 fixtures and 2 made-up scenes 27 of 65 bad → 0; at 3 moments a shot (`--at=dense`) 82 of 195 bad (29 of 65 shots) → 0. Stills and two clips: `docs/handoffs/2026-10-20-builds/b5/`.
- Not done here (the plan's later steps): props held by hands and the rooms (step 6), one stadium for cut scenes (7), the 90th-minute winner → celebration → trophy cut scene.
- **B5d: cartoon bodies for our cartoon faces (20 Oct 2026, options only).** Today's Style A bodies re-shaped in Blender (`tools/bodies/reshape.py` with `RS_RIGIDHEAD=1`: the head and face are today's, moved and scaled as one piece; one mesh, so no neck seam), three ways: `?bodies=d1` (today's body grown up, ~6.0 heads), `d2` (slim athlete, ~6.5), `d3` (hero V, ~6.3), on the Curls and Buzz heads. Test pages only; the game keeps today's files. Faces carried, not re-measured: `tools/bodies/carry_face.py`. Read `tools/bodies/README.md` "B5d".

### Admin 3D clean-up: one cut-scene list, Art styles page gone (21 Oct 2026)

- The cut scenes the admin shows come from ONE list, `lib/star/cutscene/sceneList.ts`: the 3D Scene Editor's scene buttons and `/star-3d-area-dev` → Cut scenes both read it (hand-made scenes, then every kept one). A new hand-made scene: a line in `FIXTURE_LIST`, a `CUT_STILL_AT` time, then `node scripts/admin3d/stills.mjs --only=cuts <id>`.
- `/star-style-dev` (Art styles + Cut-scene Director) is deleted. Watch and edit cut scenes in the Scene Editor. The bare scene the 3D bench, filming tools and the Lag test need is `/star-3d-bench-dev/scene` (same query as before).
- The 3D Area's place stills, cut-scene stills and the 3D places group previews are made by `scripts/admin3d/stills.mjs` (re-run after a look change).

### One even skin colour on every Style A man (23 Oct 2026)

Harry: "we have got to fix this skin colour issue on the 3d guys" (the FIFA card: an orange face over tan arms; a dark face with a red mouth and a white rim under the chin). Measured first on the skin sheet (`/star-3d-bench-dev/skin`, `scripts/bench3d/skin.mjs`, `skin-garden.mjs`, `skin_sheet.py`: each region found by the probe, `setToonSkinProbe(2)`).
- **Causes.** (1) The 3D garden (and every place lit by a sun from one side): the face got the lit band (`faceLift`) and the neck, arms and hands the shade band: face vs forearm 13–28 ΔE, the arms 17–26 ΔE off the picked tone. (2) Skin was the file's own colour × (tone ÷ the file's skin average) per colour channel: each head's painted cheeks, ears and chin hue went onto every tone, and the per-channel cap at 1 turned light tones yellow-orange (h3 at Porcelain 32–36 ΔE off). (3) The mask leaves the lips and the line under the lip unpainted (the file's light peach on a dark face), and calls a few texels round the jaw kit (the shirt's colour: a white or red rim under the chin). (4) The card's soft-edge mask (16% each side, from 62% down) let the card's own colour through his arms: pale on silver, purple on a special card.
- **Fix** (`lib/star/style3d/toon/shader.ts`, all Style A people share it): `tnSkinOf` paints skin as the picked tone × the file's own light and dark (`TOON_SKIN_PAINT`: ^0.85, 0.35–1.3, 20% of the file's hue kept), brought down as one when too bright; the face's lift on all bare skin; skin-coloured unmasked texels on the head and kit texels on the head or under the jaw become skin; the rim on skin takes the skin's colour. `people3d.ts` passes `uSkinTone`/`uSkinAvg`. The card's mask is now 5% each side, from 82% down (`FACE_FADE`). `HEADSHOT_VERSION` 2 re-makes every kept face. `?skinpaint=0` on any 3D page shows the old skin.
- **Measured after** (all 8 tones): garden face vs forearm 0–2.4 ΔE (was 13–28), arms 6–17 ΔE off the tone (was 17–26; the rest is the garden's warm daylight); card face vs forearm 0.6–2.3; patchiness inside a region (p90) 16–22 → 2–12. Not changed: the realistic human body (`human3d`, Player style Old) and the old people3d bodies ("3D people: Old").
- **Cut scenes too (25 Oct 2026).** The signing (and office, walk-out, farewell, award nights) still handed `dressPerson3d` your portrait or the default fake face, and it was pasted over the drawn head at the photo's own colour: at Fair a pink-cheeked face over the even paint, a pale rim round its oval at the jaw and a pale streak over one eyebrow. `dressPerson3d` now drops `look.face` while `PHOTO_FACES` is off (FACT-UI-015), and the career wrappers no longer wait for the picture. Signing reply shot, `/star-3d-area-dev/signing?bare=1&face=0`, all 8 tones: face p90 7–18 → 3–9, Fair face vs neck 5.9 → 1.0 ΔE; card and garden unchanged.

### The 7 cut scenes fixed: the camera-clear rule, preset casts, ground contact (20 Nov 2026)

A filming pass graded the hand-made scenes C/D (camera inside a plant, a chair, people; the cup on his head; the press room open to the sky with capsule reporters; The Icon a plain lad in black). System fixes, all in the director, so every scene gets them:
- **Camera-clear rule** (`director.ts` `CAMERA_CLEAR`, `clearShot`): a still camera is never inside or within 0.3 m of a set solid or a resting prop (every set mesh but the floor, glass and the stadium), must see its subject's head and chest past them, and (new) no one may stand on the line to the subject's chest anywhere between (the walk-out lost you behind the other team). Blocked → it swings round (near angles first), then rises; else the least blocked view.
- **Casting from the people presets** (`casting.ts` `castAll`, `peopleStub.ts`): everyone but you gets a preset from `lib/star/people/presets.ts` (head, build, modelled hair, drawn face via `applyToonFaceId`, clothes); same id, same look; no two share a preset in a scene. Manager = an older suit preset; The Icon = `LEGEND_PRESETS` (grey, thinning or receding, 60+); reporters = journalist presets plus smart and casual looks, faces at half detail (`look.detail`). "you" is always your player, also when a scene casts him as the captain.
- **Ground contact** (`director.ts` `groundContact`, `GROUND`): no knee or toe goes through the floor; on his knees (kneel, knee slide) the knees rest on it. **Contact shadows**: a soft patch under everyone (`placeBlobs`).
- **Overlap check** (RUL-3D-005): sets list their solids (`presets/locations.ts` `solids`); `tests/star/cutscene.mts` walks every scene's people past them and each other. The tunnel's touchline ad board now has a gap for the teams (`locations3d.ts` `gapBoard`).
- **Sets**: the press room is a room (walls, ceiling panels, a branded backdrop on a frame, the club's desk skirt, name cards, 21 chairs, reporters cast and seated); the tunnel has light under every other strip, a fill and daylight from the mouth.
- **Walking and light** (Harry: "he isn't even walking", "the lighting and contrast is a bit much"): anyone who travels plays a gait clip whose feet keep up (the test fails a man moving over 0.3 m/s with no gait, or faster than 1.75x his gait's speed; `GAIT_SPEED` now knows "dribble"); the walk-out walks at ~1.4 m/s. Every cut scene's light is softened the same way (`director.ts` `CUT_LIGHT`: key 0.82, fill 1.3, rim 0.6, flatter grade, lifted shadows, exposure 0.93).
- **Sound**: the press question and answer are recorded (`scripts/cutscene/voice.py <model dir> press-question press-answer`; only the named lines are re-recorded), cues at t = 0 now play (the tunnel's crowd), crowd ambience under the goal, walk-out, trophy and farewell; a goal plays the walk-out's tension bed, not the trophy's.

### People overhaul: hips, sitting, suits, the ball at his feet (20 Nov 2026)

Harry on the re-filmed cut scenes: "why the legs like squeezing past each other", "his legs are scrunched up when he sits down", "his skin colour is bleeding into his suit", "the ball doesn't really actually go where his feet are". Fixed in the shared people system, so every scene gets it.
- **The tightrope walk was the rig, not the clips.** Every clip is solved on one skeleton with hip joints 19.7 cm apart. The Style A heads were rigged one by one and some got theirs 9.7 to 11.4 cm apart (Curls, Buzz & beard); the first suit head 30 cm. A clip only turns bones, so Curls stood with his ankles 13.8 cm apart (the capture: 20.7) and walked with them 0.5 to 2.2 cm apart (the capture: 8 to 10). `hipFit.ts` moves each hip joint over that leg's own knee, within 3% of the clip skeleton's width, and binds the thigh again: skin, size and proportions unchanged (RUL-3D-006), nothing per frame. After: standing 22.5 cm, walking 9.3 to 11.1 cm, on all 12 heads and 3 builds. `tests/star/gaitWidth.mts` plays each clip on the clip file's own skeleton (the source) and on every head, and fails a body whose feet are not where the source's are (10%), whose ankles cross, or whose legs touch. Table: `ROWS_ONLY=1 npx tsx tests/star/gaitWidth.mts`; the old numbers: `HIPFIT=0`.
- **Sitting** (`director.ts` `SITS`, `seatedFeet`): the motion-capture sits were missing from the seated list, so a seated man was pulled down until his feet met the floor. Now a seated man keeps his seat and each foot is laid flat on the floor, the shin down, whatever the chair's height.
- **Suits** (`toon/shader.ts`, `toon/faceIdShader.ts`): a suit head's shirt collar, tie knot and coat collar are cloth whatever its mask says; nothing unpainted shows on a coat; the suit's own painted smudges are toned to 40%; the drawn face never paints over clothes. A cut-scene tracksuit on a kit head is the whole set, trousers too (`peopleStub.ts`).
- **The ball at his feet** (`director.ts`, prop action `dribble`): the ball is touched on by whichever foot swings through each step (measured from his own pose before the first frame) and is against the striking foot at the contact; `beats.ts` `STRIKE_CONTACT` is the motion-capture shot's own contact time. The ball is real size.
- **Close-up stills**: `node scripts/bench3d/closeups.mjs "<director url>" OUTDIR shots.json` (one actor from any side or above, 780x1688, `"hide": ["#grid"]` draws a 10 cm floor grid). Leg numbers: `npx tsx scripts/people3d/legGap.mts`.
- Not done: the older suit head's face (still odd close up), the jagged edge of a suit head's collar (the mask is coarse there), new clips from other libraries (the capture site was refused by the network; the Quaternius set is already in the repo).

### Clothes as cloth (20 Nov 2026)

Harry: "The kits look not like fabric but painted on with blobs of differing paint." Research and proofs:
`docs/research/clothes-and-necks-2026-11-20.md`. Code: `lib/star/style3d/toon/clothes/`.
- **What it is.** A garment is the Style A body's own surface cut along landmark lines of its rest pose (neck ring,
  collar line, shoulder seam, sleeve end, wrist, waist, hem, shorts end, sock top, ankle), pushed a few mm off the
  skin, with a lip at every open edge, skinned to the same skeleton with the body's own weights (every clip fits).
  The body under it is cut away (1.5 cm inside each edge), so no skin shows through and no painted kit is left.
  Collars (crew, shirt, polo), lapels, the hood and the tie are their own pieces swept along the neck loop.
  Trouser legs are one straight slim tube hip → ankle (4-7% over the leg; no thigh bump from the old shorts).
- **Call.** `dressCloth(T, p, kind, who)` after `dressPerson3d` (and before `applyToonFaceId`). It reads the colours
  `dressPerson3d` already set (kit, pattern, crest, number, suit colours), so club kits, `nationKits.ts` and the
  people presets drive it unchanged. Kinds (`outfits.ts`): kit, tracksuit, press, suit, polo, fan, hoodie.
- **Cost (measured, software GPU, so read the change, not the ms).** Built once per head file + proportions + kind
  (75-314 ms on this machine), then shared; each person gets one small material. 4 draws per person (body, body
  ink, cloth, cloth ink; 2 before). Press scene: 86 → 112 draws, 261k → 343k triangles, frame time within noise
  (11 vs 12 frames in 20 s). Walk-out: 69 → 89 draws, 223k → 288k triangles, about +6% frame time (17 vs 16 frames
  in 20 s). Textures +4 MB (crest, lanyard, detail canvases, cached by colour). Far people (over `CLOTH_INK_FAR`,
  7 m) drop the cloth's ink line.
- **Where it is on.** Cut scenes (`lib/star/cutscene/peopleStub.ts` `clothKindFor`): manager, chairman, agent and
  The Icon in suits; press in shirt, trousers and lanyard; tracksuits for you at the press desk and the staff; kit
  on the pitch. Fans and family keep the painted clothes for now. Not on yet: the match, the house, the garden.
- **A body it cannot dress** keeps the painted clothes and is listed in `CLOTH_FALLBACKS` (console line
  `[clothes] … keeps painted clothes`). `?cloth=0` on any 3D page shows the painted clothes, to compare.
- **Sheets.** `tools/clothes3d/wardrobe-page.tsx` (copy to `app/star-3d-bench-dev/clothes/page.tsx`; `?shot=wardrobe`
  each outfit next to today's kit player, `?shot=silhouettes` in black, `?shot=moving` 3 heads × 3 builds jogging,
  seated and waving), stills with `node tools/clothes3d/shoot.mjs OUTDIR <shot>` (BASE = the dev server).
- **Rules learnt.** Never inflate: types differ by cut and detail (jacket length, collar, hem, lapels), not by
  making him wider. A hidden layer sits on the skin and the outer one a few mm out; an outer garment's shaped torso
  never goes inside the body (`torso.hold`). Never shape sleeves to a straight shoulder → wrist line: a bent arm
  then pokes through.

### People round 2: a clean head under the drawn face, life for everyone (21 Nov 2026)

Harry: "His face looks really odd … like the new face changes are just kind of morphing over previous stuff", "no variations - 22 players walking at the same pace", "the ball doesn't really actually go where his feet are".
- **A clean head** (`lib/star/style3d/toon/faceClean.ts`, called by `applyToonFaceId`): before a drawn face goes on, the head file's picture and mask are swapped for a copy whose whole face (under the jaw to the forehead, round to the ears; scalp hair, ears and clothes kept) is one even skin colour, built once per head file and shared (no per-frame cost, no draw call). Age comes only from the drawn system. `?faceclean=0` shows the old way; `?facecleandbg=1` paints what is cleaned (green) and why the rest is kept. Eyes sit in the head: warmer whites, a heavier lid shadow, a soft lid rim (`faceIdShader.ts`).
- **Own motion for every person** (`lib/star/people/life.ts` `ownMotion`: phase, idle rate, which walk, arms, carriage, restlessness, pace ±8%). Cut scenes read it as before; the world's walkers (`world3d/npc.ts`) now walk at their own pace (the stride clock follows the ground: no slide), a third on `walk_confident`, and blink and glance if they have a moving face (`toonFaceOf(p)`, face.ts).
- **The odd lean**: `walk_confident` is captured leaning back 6-9°; the director holds every standing or walking back between 3° back and 8° forward.
- **The dribble**: the ball against the toe at each touch, rolling at his pace (0.38 m ahead of his hips, was up to 0.61).
- Not done: new clips from other libraries (UAL 1 is on this machine; UAL 2 and KayKit were not reachable; `retarget.py` reads only CMU, a glTF reader is the next step); shop and casino staff do not get the face life yet.
- Bench: `/star-3d-bench-dev/people?set=faceids&allheads=9&views=front,34,side&heads=m3,m2`.

### People round 3: suit necks, shirt collars, sleeves, fans, casino faces (21 Nov 2026)

Harry on the mentor: "his skin color is bleeding into his suit … His face looks really odd"; on clothes: "you're struggling a lot with necks".
- **Suit heads (m1-m3) under the cloth suit** (`toon/faceClean.ts`): the head file's painted suit, collar and tie round the neck are cleaned to even skin from under the jaw to 10 cm below the collar line, inside the shoulders, front and back (the nape's hair kept). The cloth suit covers the rest. Was: a pink ring, a jagged painted collar and a dark band under the chin.
- **The suit's shirt** sits 6 mm off the skin (it sat on it and fought the neck: the "shards"). Its collar is a clean stand laid **round the neck by angle** (`build.ts addCollar`, shirt and polo kinds): a lumpy head's neck edge is several pieces, and the old walk made the collar in strips. The collar has its own normals and is a shade under the shirt. Kit crew collars are unchanged.
- **Sleeves** (`GarmentSpec.armSmooth`, suit coat and shirt): the arm's surface under the sleeve is smoothed outwards only, still skinned to the same bones (not a rigid tube, which poked through a bent arm).
- **Fans and family** in cut scenes wear the wardrobe (`peopleStub.ts clothKindFor`): replica shirt and jeans or a hoodie; family also a polo. Never shorts and boots.
- **Casino staff and punters** read `people/life.ts` (start phase, idle pace) and blink and glance (`casino3d/scene.ts`). The 3D shop has no staff people.
- Clothes decals give a blank picture without a browser, so `tests/star/propHold.mts` runs under node again.
- Close-ups of one preset: `?castpreset=<actor id>:<preset id>` on `/star-3d-bench-dev/scene?scene=director&fixture=…`.
- Not done: the untucked hem notch at the trouser top, the training jacket's rib hem when jogging, the Quaternius UAL 1 clips (the pack is on this machine as one FBX, CC0; `retarget.py` still reads CMU only).

### People round 4: walks and idles from the Quaternius library (21 Nov 2026)

Harry: "instead of using aim of rough cm why not try and find walking animations and match them to our style/bodies, same goes for standing", and "no variations - 22 players walking at the same pace in the same time".
- **Ten clips from Quaternius Universal Animation Library 1 (CC0)** in `mocap.glb` / `mocap-ual.glb`: `walk_relaxed`, `walk_formal`, `jog_easy`, `idle_relaxed`, `idle_relaxed_m` (mirrored), `idle_talk`, `seated_idle`, `seated_talk`, `sit_down_ual`, `stand_up_ual`. Licence: `public/star/anims3d/LICENSE-ual.txt`.
- **How**: `tools/mocap3d/read_ual.py` (Blender, once) dumps the FBX to `tools/mocap3d/ual/ual1.json.gz`; `ual.py` gives it the CMU shape so `retarget.py` solves it like a capture (feet pinned, hips by leg length, the library's own step width). Added to the shipped files with `merge_clips.mjs` (no CMU rebuild). Steps: `tools/mocap3d/README.md`, UAL section.
- **Who plays what** (`lib/star/people/life.ts`): every person but you gets one of four walks (walk 34%, walk_relaxed 30%, walk_confident 20%, walk_formal 16%) and one of three standing idles (idle 40%, idle_relaxed 30%, its mirror 30%), seeded by id; `WALK_SPEED` keeps the stride clock on the ground. Cut scenes (`timeline.ts`) and world walkers (`world3d/npc.ts`) read it. Press desk: the speaker plays `seated_talk` ("sit-talk"), the reporters `seated_idle` ("sit-listen").
- **Checks**: `tests/star/gaitWidth.mts` holds every head and build to the library rig's own step width (`clips[name].srcFeet`); `bodyOverlap.mts` includes the new clips.
- **Test scenes** (`lib/star/cutscene/testScenes.ts`, not in any list): `?scene=director&fixture=walkers&cam=old` (eight men crossing a pitch), `solo-walk_relaxed`, `solo-idle_relaxed`. `cam=old` because the film pass cuts away from any walk.
- Not done: `jog_easy` is a stylised, bouncy run (5.6 m/s in place) and is not picked by anyone yet; UAL 2 (arms folded, phone) is not on this machine.
### Shop boots and wearables on your player (28 Nov 2026)

Harry: "buying boots/accessories needs to translate onto your guy (on the home screen for boots; in your wardrobe / wearable for the rest)".
- **What maps to what** (pure, `lib/star/wearables.ts`, test `tests/star/wearables.mts`): every boot family × level → a colourway (upper, sole, studs, heel from L2, flash from L3, gold from L5); every wearable Style item (Smartwatch, Gold Watch, Diamond Rolex on the wrist; Silver Chain, Diamond Necklace, Headphones at the neck; the Designer Suit on the Clothes rail) × level → colours, stones and shine. Sunglasses (`shades`, Face row) and a cap (`cap`, Head row) are sold since 28 Nov 2026 (Harry: "yes add caps and sunglasses to the shop"): Drip group, 5 levels each, the cap priced between the Music Player and the Tablet (★30 → ★5,825), the sunglasses tied with the Smartwatch (★650 → ★135k); shop pictures are drawings (`StylePicture` CapPic/ShadesPic, `DRAWN_ONLY` until a render exists). Test pages can still force any wearable on with `?extras=`.
- **Boots**: painted by the toon shader below the boot line (`uBoot2/3/4`, `uBootK`; uniforms only). `dressPerson3d` gives YOU your boots (`toonYou().boots`, set by the page from `career.currentBoot`) wherever a scene dresses you in a kit without naming boots (training, drills); the Home player and the 3D match pass them.
- **Accessories**: `wearAccessories(T, p, looks)` (`lib/star/style3d/toon/accessories.ts`) after `dressCloth`: ONE skinned mesh, one draw, fitted to the body and cloth by measuring them in the bind pose; each vertex mapped into the geometry space through its own skin weights (a Style A head's bones carry a scale). A cap presses the hair in (`squashBody`: his own copy of the mesh, paint kept with TOON_AREST, the ink copy pressed deeper because the outline is drawn 1.5 cm nearer the camera). Worn in the house, garden and shop (`wornAt` Worn.extras; never at training or in matches). Wardrobe → Extras tab; a slot never picked wears the best you own.
- Bench: `/star-3d-bench-dev/wearables` (`views=hfront,h34,hside,hback,htop`: the head from every side).
- **Accessories v2, the game way** (3 Dec 2026, `docs/plans/ACCESSORY_FIT.md` "v2"): every worn item (kart helmet, cap, beanie, sunglasses, watch, headphones) is ONE modelled shape in `lib/star/style3d/fit/rigid.ts`, placed by one scale + offset from the fit table, never moulded per point. A covering item presses the hair under it (`lib/star/style3d/fit/cover.ts`). Rule: a new worn item is modelled once and placed, then `npx tsx tests/star/accessoryFit.mts` must pass (inside, poke incl. loose hair, same shape on every head) on all 15 bench bodies.
- **Accessory photo study** (3 Dec 2026, `docs/plans/ACCESSORY_FIT.md` "Photo study"): real photos (cap, beanie, glasses, headphones, helmet) measured in face heights with mediapipe + CLIPSeg, and our renders measured by the same code (`tools/accessory-study/`, README there). The cap and beanie numbers in `rigid.ts` (`frontUpFH`, `skullK`, the peak) come from it. Photos stay in the scratchpad; only numbers, scripts and our own renders are committed.
- **Cap and sunglasses look pass** (28 Nov 2026, from the board's "flat and weak" / "dashes from the side"): the cap sits ON the head (on the brow, just over the ears, down on the back of the skull), its crown has upright sides and a round top, six seams, a 7.4 cm peak pointing forward with a 4.5 mm rim. The sunglasses have a 2.8 mm frame, a 4.2 mm deep rim, flat 4.2 × 2 mm arms on hinge blocks; the arm follows the side of the head with a window that widens until it finds the head (an empty window put the arm's middle inside the head: the dashes).

### Cloth clothes in the houses and the garden (21 Nov 2026)

Harry, after the re-filmed press conference and walk-out: "yes the clothes films are better, put them in houses".
- **Who wears what** (`lib/star/style3d/toon/clothes/casual.ts`, picked from the person's id, so always the same):
  you = your saved home set on the cloth (hoodie & joggers → `hoodie`, tee & jeans → `tee`, shirt & chinos →
  `shirt`, club tracksuit → `tracksuit`, smart coat → `suit` open, no tie), its colours kept; team-mates in the
  house and on the gazebo bench = a quarter in club training wear, the rest a tee, hoodie, shirt or club polo in muted
  colours, never the match kit, never a number; the garden kick-about = club training tracksuits. A body the cloth
  cannot dress keeps the painted kit, without a number. No saved choice yet = casual off the pitch (`DEFAULT_OUTFIT`
  was the kit); training and the match always the kit. The shop's "you" uses the same `buildWearer`, so he matches.
- **New kinds** `tee` (the fan's cut, plain) and `shirt` (the press shirt, no lanyard); `dressCloth(..., { colours,
  whiteBalance })`: colours by garment (top, inner, trousers, shoes); `HOME_WB` 0.6 takes most of a warm lamp's colour
  off the cloth (a grey hoodie turned khaki in the estate). Cut scenes pass nothing and are unchanged.
- **Seats**: `npc.ts measureSit` reads the cloth under his seat and thighs (+3 cm), so 0 cm goes through the sofa
  (the seat check in `lifeDebug().seats` now has `clothCm`); the garden bench scan reads the trousers too.
- **Cost** (software GPU, quality high, `?cloth=0` vs cloth, the guests' lounge): +2 draws and about +9.5k triangles a
  person. Worst room, estate lounge (you + 2 team-mates): 68 → 74 draws, 96k → 122k triangles (budget 120 / 150k).
  Garden arrival 132 → 133 draws (already over 120 before this).
- **Film**: `node scripts/film/scenes/estate-cloth-walk.mjs 3000 OUT [cloth=0]` (10 s, 30 fps, 780x1688).
- Not done: the untucked hem notch on the tee (trousers show at the front corners, as on the fan shirt); the hood is a
  simple lump at the back; no family or partner people exist in the houses yet.


### Garden trees made cheap, and "don't draw what the camera can't see" (28 Nov 2026)

Harry: "this damn tree feature, I hate it … low polygon trees and leaves", and "wherever the camera isn't looking unloads". Galaxy S20 lag in the garden.
- **Trees**: the scanned-leaf look stays (Harry, on a low-poly try: "nah the textured trees so much better"). `lib/star/garden3d/cardTrees.ts` builds the same trees as `realNature.ts` makeTree (bark trunk and branches, a crown of leaf sprays lit from its middle, the foliage light), but with ONE picture for leaves, fir sprays and bark (`public/star/garden3d/h/trees-atlas.webp` + `-nrm`, made by `tools/garden3d/tree_atlas.py`), cut-out leaves (alpha test, never blended), and fewer, larger sprays: 200 / 90 / 40 a broadleaf (468 / 210 / 88 triangles; the old tree was 340 sprays, 788 triangles, at every distance), 120 / 60 / 26 a fir. 200 was the lowest count whose close-up still matched the old 340 at phone size. Medium draws near / middle / far by distance (`CARD_LOD_DIST`), Low always the far one. Bushes are small mounds of the same sprays (they were plain green balls). No baked light on them (`userData.noBake`): the old instanced trees never really got it, and with it they read darker. Each tree keeps the size of the Kenney tree it stands in for (RUL-3D-006). The 3D drills' backdrop trees use them too (`lib/star/training3d/scene.ts`: 18 draws → 1). The low-poly builder (`lib/star/garden3d/lowPolyTrees.ts`) stays only as an option: `?trees=facet|clump|leafy`, and the fallback if the tree picture fails to load.
- **Zones**: `lib/star/garden3d/plantZones.ts` joins the trees and bushes into 16 zones (four quarters of the garden, twelve slices of the ring outside), one draw each. A zone draws only the part of its buffer its distance asks for (`LOD_DIST` per tier); shadows always use the middle detail. Zones wholly behind the shop or casino are skipped (`hiddenBehind`; `?plantcull=0` off).
- **Tight culling**: `lib/star/three3d/tightCull.ts`. three tests a ball round each mesh; the garden's joined still pieces (freezeStatic) and instanced sets had balls so big that things behind the camera still "touched" the view. Each still mesh now keeps its real box and is skipped while three sorts the picture, then put back before the shadow pass and after the frame (no unloading, no hitches, the shadow cache never sees a flicker). Off: `?tightcull=0`. Stats: `window.__tightCull`.
- **Garden shadow while walking**: the sun's shadow now goes through the shadow cache (`sun.shadow.autoUpdate = true`; `?gardenshadowcache=0` off): the still things' shadows are kept, only the movers drawn on top. Walking was 122 shadow draws / 58k triangles a frame, now ~9 / 6k.
- Also: the bench team-mates' bodies are not posed while off screen; paths and the boundary wall share one material each (repeat in the UVs) so they join into one draw; the topiary balls are 320 triangles, not 1,280.
- **Numbers** (Medium, 412×915 at 2.625, S20 browser name, scripts/perf3d harness): gate 129 → 86 draws, 110k → 51k triangles; shop view 108 → 47, 106k → 41k; walking at the gate 241 → 82 draws, 168k → 56k. The textured trees cost about the same as the low-poly try did (86 draws / 49k at the gate). All views, tiers and the budget: `lib/star/garden3d/gardenBudget.ts`, checked by `tests/star/gardenPlants.mts`. Trees side by side: `H.cardtrees({...})` (old vs any spray count) and `H.trees({...})` (low-poly) in `scripts/perf3d/entry.ts`.
- Houses were already one room at a time (`home3d/scene.ts` builds only the room you are in; a doorway shows the next room's door, not its contents): nothing to change there.
- **The garden from outside (garden levels, 28 Nov 2026)**: out past x -25 (the yard, paddock, field) the garden's still pieces draw from a merged low-detail copy, `lib/star/garden3d/farGarden.ts` (each piece's colour and a small picture's average colour baked into its corners, joined into plain / metal / glow / one per cut-out picture: 9 draws; the field's coarser copy, 6), switched in `levelZones.ts behindWall` (±1 m so it does not flicker; only the garden's own camera decides). The real garden stays in the scene for shadows, taps and the camera's blockers (the copy has no raycast and casts no shadow); trees, people, cars, water, signs stay real. Medium, before → after: paddock 86 → 63 draws, field 99 → 80, yard 120 → 74, lane 119 → 69, walking in 89-163 → 65-77; triangles 73-80k. Measure: `node scripts/perf3d/garden-outside.mjs <out>` (`--q=gardenfar=0` for the old way). Off: `?gardenfar=0`.

### The shopping street, phase 1 (28 Nov 2026)

Harry: "driving, horse riding, garden levels, shopping, fixing any problems between 3d places". Row 7 of `docs/research/gym-compound-driving-2026-11-27.md`.
- **Where**: the garden's gate (walk out of it, or the gate's "High Street ›" card) → phase `street-3d` → `components/star/Street3D.tsx` → `lib/star/street3d/scene.ts`. Back and the lane at the bottom of the street lead to the garden's gate.
- **Doors** (`lib/star/street3d/plan.ts` `doorRoute`): KNOWITBALL → the 3D shop (`shop-3d`; its front doors lead back to the street when you came from it, `shopFromStreet` in page.tsx); KIB MOTORS → MenuShop's Cars aisle; THE DRIP → the Drip aisle (both remembered with `pushFrom`, so Back comes out of that door); BARBER → the barber's (`components/star/Barber3D.tsx`, phase `barber-3d`), and back out at its door. The clock and "Go to the match" (`ClockPill.tsx`) are on the street, in the barber's and in the casino too (24 Dec 2026).
- **Windows use the shop's own data**: the showroom turns the cheapest car family you do not own on a plinth with its level-1 shop price; the boutique's tags are the next two drip families (`showroomCar`, `boutiqueWindow`).
- **People**: the world kit's `Npc` (`world3d/npc.ts`), cast from the people presets, in off-pitch cloth; they keep to the pavements and cross only on the zebra (`walkerFree`); nobody walks through anybody (the world kit's spacing, and you are pushed round them). Medium 2, High 4, Low 1 (`?walkers=`).
- **Same you**: `buildWearer` with `wornAt(career, "shop")`, camera D, the eye button, the stick and tap-to-walk; the kerb lowers you 12 cm onto the road.
- **Built cheap**: every wall, window, sign (one atlas) and piece of furniture joined by material (`freezeStatic`), the trees are the garden's textured trees in zones, the cars the house drive's light copies (3.9k triangles each), people culled off screen.
- **The one canvas**: the shared heal rule (`autoHeal.ts`: two silent rebuilds a minute, the first at Low, then "Tap to reload 3D"), `isDead` checked after every await, `awaitSmoothFrame` with `isOwner`; its own loading section `street` (`public/star/loading/street.webp`, shot by `scripts/loading-stills/shoot.mjs street`).
- **Proof**: `node scripts/street3d/stills.mjs --base=http://localhost:3113 --out=DIR` (phone-size stills, the draw numbers at each, and a 10 s film). Test: `tests/star/street3d.mts`.
- Later: the public gym and the drive here (`docs/plans/DRIVING_PLAN.md`), events (a fan, a paparazzo).

### The training compound, phase 1: the grounds (28 Nov 2026)

Harry: training compounds "based on the GTA 6 gym" world, "change the shop area to the training compound", driving to training (the plan: `docs/research/gym-compound-driving-2026-11-27.md`). Phase 1 was the grounds, on `/star-world3d-dev?place=compound`; since phase 2 (below) the career opens it too while the drive setting is on (off for players).
- **The plan is data** (`lib/star/world3d/compoundPlan.ts`, pure): the car park and its bays, the parked cars, the fence and the gate, the crest board, the security hut, the building and its three doors (where each leads), the pitches, the stand, every lamp, cone, pole and mannequin, the people (the coach with his clipboard, Den the kit man, four team-mates), their routines, the culling zones, the speed budget and the measured numbers. `tests/star/compound.mts` walks it.
- **The 3D** (`compoundPlace.ts`): code-built in the houses' and garden's look, no new models. Parked cars are the game's own car models (the light copies the house's drive window shows, `home3d/outfits.ts` CAR_LOD, ~3.9k triangles each), one instanced draw per model, tinted for variety; yours is the yellow sports car (`addParkedCars`). Far rolling hills all round (the garden's skyline idea, one draw) and a tree line across the road close the view back from your car. Trees and bushes are the garden's own textured trees (`garden3d/cardTrees.ts` on its leaf atlas, through `plantZones.ts` zones; Harry rejected the low-poly ones on 28 Nov), with textured bushes along the hedges behind the pitches. The sky is the garden's: a dome, the sun, clouds, stars at night (kept round the camera), day / sunset / night colours and hills.
- **Speed**: every still piece sits in one of eight zones; each zone's plain colours are joined into ONE vertex-coloured draw (`compoundPlace.ts` PAINT), the rest by material (`freezeStatic`); the door and hut plates share one picture and `three3d/tightCull.ts` skips the zones outside the view; zones wholly behind the building are skipped too. Repeats are instanced. The sun's shadow box follows you in 6 m steps.
- **People cost most** (a body is 15-21k triangles; seven of them were 138k of a 144k frame). `world3d/farBodies.ts` gives each body a coarse set of triangles in the same buffer (vertex clustering by main bone and texture island: no new vertices, nothing welded across limbs or seams), drawn past 13 m on Medium (9 Low, 22 High); off-screen bodies are skipped (`three3d/cullPeople.ts`). Everyone wears the painted training kit here (the gym's real cloth is 6-13k more triangles a man).
- **Doors**: world-kit cards. Every door fades to black and opens its own place: the gym, reception, the canteen (28 Nov 2026, below; until then reception and the canteen showed "coming soon"). The loading screen has a compound section (keepie-uppies over `public/star/loading/compound-*.webp`).
- **Measure**: `node scripts/world3d/compound-measure.mjs` (S20 screen 412×915 at 2.625, S20 browser name, CPU 4×; every viewpoint, 8 ways round, standing and walking) → paste its line into `COMPOUND_MEASURED`. Stills: `node scripts/world3d/compound-shots.mjs --out DIR`. Film: `scripts/film/frames3d.mjs` on `?place=compound&demo=arrive&bare=1&clean=1`.

### The drive, phase 2: arriving at the real compound (28 Nov 2026)

The drive (`/star-drive3d-dev`: `components/star/Drive3D.tsx`, `lib/star/drive3d/`) no longer ends at a stand-in. The drive in fades out on the compound road (`drive.ts` `handover`, `HANDOVER_AT` m before the gate, past a club road sign) and the REAL compound opens with its own arrival (`lib/star/drive3d/arrival.ts`, drawn by `lib/star/world3d/testScene.ts` `opts.arrive`).
- **The arrival is data in the compound's plan**: the route (road at z 50 → left in under the car park's barrier → the aisle → right into bay 8), the same simple car as the drive (`car.ts`), the barrier's lift, the two shots, the two team-mates' turn, the door moment. `tests/star/driveArrival.mts` walks it (never hits a parked car, the post or the hedge; parks on the bay's middle; the arm is up before the nose; Skip).
- **The car you drove is parked in your bay**: `compoundPlace.ts addParkedCars(..., { omitYours })` leaves the parked copy out and `testScene.ts` loads your cut-wheel car (`drive3d/rig.ts`). Medium and High also load its light copy: it is drawn in the barrier shot and whenever the camera is over 11 m away.
- **The barrier arm moves** only in the arrival (`buildCompound({ arrival: true })` → `barrier.lift(k)`); otherwise it stays lifted and joined as before.
- **Budget** (arrival shots, 390×844): Medium worst 50k triangles (barrier) and 46k (bay), Low 31k and 15k. The other two team-mates are not drawn until you get out. Stills and numbers: `node scripts/drive3d/arrival-shots.mjs --out DIR --q medium|low`. Film: `?place=compound&arrive=sports&demo=drive`.
- **Events on the road** (`lib/star/drive3d/events.ts`, run by `drive.ts`, drawn by `scene.ts buildEventSet`): at most one a drive besides a call, seeded by the day: a fan at a zebra crossing (a code-built figure, no people model), a speed camera, a team-mate's car to race (the sports car's light copy in the club's colour; a race day has no other traffic on the lane), a broken-down car, or rain (streaks round the camera, a grey sky). A card never covers the call's. Effects go through `dilemmas.ts applyEffects` (`onDone` hands them up as `effects`). Stills: `node scripts/drive3d/event-shots.mjs --out DIR`; test `tests/star/driveEvents.mts`.
- **In the career, behind a setting OFF by default** (`lib/star/drive3d/careerFlag.ts`, like the garden levels flag; switched on from `/star-drive3d-dev` → "In my career: On", or `?drive=1`): the garden's training gate opens phase `drive-3d` (`components/star/DriveToTraining.tsx`): the drive in → the compound with its arrival → the gym door opens `gym-3d` (its Back returns you to your car), "Drills ›" opens the 3D training drills (`training-3d`, Back to the compound) → "‹ Drive home" is the drive back → the fork: Home (the garden), Casino (`casino-3d`), Shop (`shop-3d`). If the 3D cannot open, the drive and the compound show Back and "Tap to reload 3D" (`No3dCard`, `components/star/Reload3d.tsx`). Your car is your best owned car (the Hatchback when you own none). An event's effect is saved on the career. Check it end to end: `node scripts/drive3d/career-check.mjs --out DIR`.
- **Your car up close** (`drive3d/rig.ts`, 28 Nov): on load the paint's baked light and shade is evened out (a shader where the picture is the car's paint colour), the paint is relaxed (Taubin smoothing, welded, the paint only: glass, lamps and trim stay), normals are rebuilt at a 45° crease, wheels keep only the triangles round their hub, and dangling shards under the arches are dropped, with a dark arch liner over each wheel. The bay shot is framed from further back (the car about a third of the frame). The fan at the crossing is a real person (`drive3d/fan.ts`: a fan preset in a hoodie in the club's colour and a scarf) standing on the crossing; the car stops 7 m short and waits while he walks off. "Pull over and help" stops you behind the broken-down car for 2 s before the outcome.
- **The drive's sound** (`lib/star/drive3d/sound.ts`, 28 Nov): every sound is made in code (Web Audio), 0 KB of new files. The engine's pitch and loudness follow the speed, the gear and the Hold, with its own engine per car (`CAR_ENGINES`: a four in the hatch, a six in the SUV and sports car, a V8 in the supercar); the road and a tyre scrub on bends; the indicator on a lane change; a town hum on the street, wind and birds on the lane and at the compound, rain on the roof; the honk and the fan's cheer, the camera's flash click (only when it fines you), the race's rev and his engine beside you, your hazards when you pull over; the phone's UK double ring on the dash; at the compound (`testScene.ts` `opts.arrive`) the barrier's motor, the engine off, the door open and shut at the door moment, three steps. One bus with a limiter (no clipping); Settings → Sound effects (`sfx.ts sfxOn`) turns it off; silent until a tap (`unlockDriveSound`, or the page already tapped). The game music plays the "drive" scene under it (`gameMusic.ts DRIVE_VOLUME`). Test `tests/star/driveSound.mts`; a recording with sound and its levels: `node scripts/drive3d/sound-proof.mjs --out DIR` (Playwright's video has no sound: it taps the speakers with MediaRecorder).

### Home gyms by house level, and the compound's gym door (28 Nov 2026)

Every house level has a gym, sized by the house (`lib/star/gym/homeGym.ts` `HOME_GYMS`): starter and flat a workout corner (two mats, a dumbbell rack, a towel and a water bottle: push-ups, plank and the mobility flow = 3; the mobility flow is Resilience, so the week's ring of three exercises of two kinds closes at every level), penthouse a small room (+ bench press, treadmill = 5; the brief's "bike" is the treadmill: there is no bike game or pose), house a garage gym (+ squat rack, pull-ups = 7; rubber floor, a shut roller door), villa a full room with a mirror wall (+ heavy bag, box jumps = 9), estate a private gym with all 13: a wood-slat feature wall on the east side with a wall TV, a towel rail and shelf, a water cooler, a warm cove light round the ceiling and a warmer light, and a cedar sauna door in the slats (a model only, nothing to tap).
- **Arrival shot**: a home gym opens on a held shot from high on the south wall over you to the kit (`homeGymIntro`, `testScene.ts introShot`); it lets go when you tap or move and camera D eases from it (the small rooms' follow camera sat on his head). The doorway shows a lit hall (side walls, a ceiling, a lamp glow), never black.
- **The 3D**: the club gym's own room builder with `home` set (`world3d/gymPlace.ts` `buildGymRoom(env.home)`, `HomeGymLook`): every machine keeps its club spot (so every pose, grip and contact is the club gym's), only the level's machines are built, and the walls stand at the level's box round them, in the house's floor, paint, trim and window view (`homes.ts roomPreset`; the villa's and estate's take their house gym room's boards and paint, the garage the house garage's paint: `HomeGymPlan.look`). No team-mate. A machine not in the level is not drawn and not solid. A shot that would sit outside the smaller walls is pulled in along its own line (`testScene.ts insideBox`). The bag still hangs at the club height (a drop rod to a higher ceiling).
- **Way in**: a thing in the living house with "Start a workout" (`home3d/livingRooms.ts` `homeGymCorner`, `gymWayIn`): the studio's mat (starter), the bedroom's mat (flat, penthouse), a mat by the garage workbench (house), the gym room's treadmill and mat (villa, estate). Each corner carries the home gym's own kit (28 Nov 2026), one draw, off the mat, one little solid: starter and flat a two-shelf dumbbell stand with the folded towel in your club colours on top and a water bottle (the flat + a kettlebell); penthouse and house a three-shelf rack (two pairs a shelf), towel and bottle on top, a kettlebell in your colours (the penthouse + a foam roller); the villa and estate gym rooms (which have their own rack and kettlebells) a towel, bottle and foam roller behind the mat (+1 draw). It goes Home3D `onGym(tier)` → page phase `gym-3d` with `gymHome` → `Gym3D home=<tier>` (fades in), whose "‹ House" goes back to `home-3d`, into the room you left (`home3d/houseBack.ts setGymReturnRoom`), with the house's Back still saying Garden if you came from there (`HOUSE_FROM_GARDEN_KEEPS` holds `gym-3d`).
- **Save and limits**: one `career.gym` for both gyms (`homeGymExercise` = `gymExercise`, same ring, caps, window, effect flag OFF). Each home exercise costs game minutes on the career clock (`life/houseActs.ts GYM_MINS`, 10-30, never past time to leave); the club gym costs none.
- **Measured** (`scripts/world3d/home-gym-shots.mjs`, Medium, 390×844 at 1×, room + you): starter 12 draws / 23k triangles, flat 12 / 23k, penthouse 13 / 24k, house 14 / 26k, villa 29 / 55k (the live mirror redraws the room), estate 30 / 58k (most of any view). The house's own budget is 120 draws, 150k. The way-in corner in the house is one more draw (`home-gym-house-shots.mjs`); its kit adds none in the small homes (still one draw) and one in the villa and estate gym rooms (18 → 19 at the corner).
- **The compound's gym door** (`/star-world3d-dev?place=compound`): Go in fades to black, the gym opens on black and fades in (`WorldOptions.fadeIn`; the fade now steps in every place, not only the compound), a step in from its door, and you keep the compound's painted training kit (`WorldOptions.compoundKit`: no gym cloth, so the same long socks and boots either side of the door; the compound's people stay painted for its 90k budget); its "‹ Compound" (`World3D onBack`) opens the compound with you on the forecourt 2.4 m out from the gym door, facing away from it (one step out, camera D sat in the wall) (`WorldOptions.startAt: "gym-door"`; renamed from `arrive` in the merge with the drive, whose `arrive` is the car arrival). Back routes are one pure table: `homeGym.ts gymBack`.
- **Test**: `tests/star/homeGym.mts` (level → exercises, every machine inside its walls, shared limits, effect off, the minutes, back routes).

### The compound's reception and canteen (28 Nov 2026)

The compound's other two doors open their own rooms (places `reception` and `canteen` in `lib/star/world3d/testScene.ts`; `/star-world3d-dev?place=reception|canteen`, or through the doors). The plan is pure data in `lib/star/world3d/roomsPlan.ts` (sizes, solids, chairs, who sits where, `roomInfo(career)`: what the rooms say), the 3D is `lib/star/world3d/roomsPlace.ts` (code-built in the compound's look: the building's timber and crest, the interior pictures that stood behind its glass; the gym's painter, so the still room is a few draws).
- **Reception**: the receptionist Callum behind a white desk with a band of your colour (a staff preset), the crest wall (timber, the drawn crest, the club's name), the trophy cabinet (a gold cup per career trophy, signed balls and a framed shirt on the rest, a plaque), a dark sofa and two armchairs in your colour, the fixture screen (`roomInfo` screen: the next match, its date and kick-off, its competition). Tap him (or the desk): you walk to the desk's front and he says the next match and when you leave, from the career clock (`life/clock.ts nextMatchInfo`).
- **Canteen**: tables and pulled-out chairs, the serving counter (trays of food under a glass guard, plates, trays), the menu board with the hall's own words (`life/lunch.ts hallOf`), a window onto the pitches. The three team-mates eating are `lunchMates`' three, sat on their chairs (`MATE_SEATS`), one with a drink. The club's size sets the look as the lunch card's words: a chef in whites and a tall hat (Premier League), a cook (Championship), a tea urn, cups and sandwiches with nobody behind the counter (League One and below); pendant lamps in your colour at the top, strip lights at the bottom.
- **Lunch is the lunch card's**: walk to the counter and `World3D` shows `components/star/LunchCard.tsx` itself (`focus="plates"`); sit beside a team-mate (tap him or the chair) and it shows his row only (`focus="table"`, `mate`). Its rules stay in `life/lunch.ts`; the 3D only says where you are (`WorldCallbacks.onLunch`). Done / Stand up closes it.
- **In and out**: a door fades to black, the room fades in (`fadeIn`) two steps inside; "‹ Compound" opens the compound with you just outside that door (`compoundPlan.ts outOfDoor`, `WorldOptions.startAt: "reception-door" | "canteen-door"`, also after the drive's arrival). In the career (behind the drive flag) `components/star/DriveToTraining.tsx` runs both rooms itself: no page phase.
- **Second pass (28 Nov, review: "the canteen feels empty", "bare ceilings", "blocky sofa")**: the canteen has eight tables in rows (all in the one joined draw), trays, plates, cups and condiments on the empty ones, a drinks fridge, a water station with a fruit bowl, three plants, the club photos (one drawn picture, one draw for both walls); a tile-grid ceiling with recessed light panels and a bulkhead over the counter with its lit line. Reception has a plaster ceiling with a lit cove round the edge, a timber-slat raft over the desk (in the lit painter: from below it read as a black slab), recessed downlights; the sofa and armchairs are bevelled (three's RoundedBoxGeometry, passed in as `RoomEnv.RoundedBox`) on short wooden legs; the plaque is at eye height on the wall beside the cabinet; a welcome rug; the club's name runs across the top of the crest wall and Callum stands east of the crest, so both read. A ceiling glows faintly with its own picture (emissive): lit only from below, it was a grey slab.
- **Seats**: chairs a body's width apart (0.9 m closest), the knees clear the tables, the seat check 0 cm for you and all three (`CHAIR_FRONT`, `hipsOn`).
- **Budget**: each room inside the club gym's own frame (Medium, 390×844 at 1×: gym 38 draws, 98k triangles). Measured (second pass): reception 13–14 draws / 43k, canteen 22–26 / 93k (the people are most of it), the tea-urn canteen 16–22 / 74k (`ROOMS_MEASURED`).
- **Stills and numbers**: `node scripts/world3d/compound-rooms-shots.mjs --out DIR`. Films: `?demo=canteendoor` (to the door and in), `?demo=canteen` (faded in, up to the counter), `?demo=reception`. Test: `tests/star/compoundRooms.mts`.

### Loading screens without the flash, the opening intro, and the transition clips (28 Nov 2026)

Harry, 11:40: "the loading screens … sometimes they flash up quickly, I think tiny cut scenes directly for those specific loading screen transitions would be good"; 11:55: "the opening intro needs to be better and have a set time past the loading time".
- **No flash** (`lib/star/loading/noFlash.ts`, run by `components/star/loading/LoadingCurtain.tsx`): a place ready within 0.4 s shows no loading screen; once up, it stays at least 1.2 s, then fades out over 0.3 s (`.lc-out`). Tips stay held through the fade. Under a transition clip it stays down (`state.ts transitionUp`). Test: `tests/star/loadingScreens.mts`.
- **The opening intro** (`lib/star/loading/intro.ts`, Boot in `app/star-dev/page.tsx`, `BootScreen.tsx`, `.lc-intro-*` in `curtain.css`): every first-load opening plays an intro over it (from black, the crest drops in and the ball rolls into it, the title rises with a gold sweep), holds at least 2.8 s, keeps moving while the game still loads, then its last beat (a gold flash, 0.6 s) and one 0.45 s fade. A tap skips it after 1 s. Shortest possible on the phone: 2.05 s (a skip at 1 s).
- **Transition clips** (`lib/star/transitions/plan.ts`; Settings → "Transition clips", OFF in the career, ON on `/star-transitions-dev`): tiny cut scenes on the one cut-scene system. One builder (`transitionScript`) turns per-clip DATA (`TRANSITION_DATA`: set, steps, shots) into a script the director plays. Garden → your car (`garden-car`, before the drive, `DriveToTraining clip`), your bay → out of the car (`bay-out`, at the compound arrival's door moment), garden → your front door (`front-door`, over the house while it loads). Played by `components/star/TransitionClip.tsx`: its own WebGL renderer (`DirectorOptions.ownRenderer`: the place loading under it takes the shared one), Skip from the first frame, hands over only once the place under it is ready (`state.ts placeLoading`); the drive's clock waits under it (`drive3d/scene.ts sim`).
- **Native**: you are built by the places' own wearer (`DirectorOptions.youWear` → `peopleStub.ts` → `home3d/wear.ts buildWearer`): `wornAt` for that place (the casual set or the kit, boots, watch, chain, cap, shades), the barber's cut through `toonYou`, cloth in the garden and house, the compound's painted kit at the bay. Your car is the drive's car (`carFromShop`, `drive3d/cars.ts carFile`, rigged by `drive3d/rig.ts`); your front door and hallway come from your house's tier (`FRONT_DOORS`, `roomPreset`).
- **Your car's door** (`lib/star/cutscene/carProp.ts`): the car file's driver's-door triangles (inside `CAR_FIT`'s door box, the outer third of the half-width) moved into their own mesh whose origin is the hinge; the director swings it with a plain prop `place` (yaw). A trim panel inside the door, a dark cabin (floor, seats, dash) behind the hole. `CAR_FIT` is measured off the files (`node scripts/transitions/measure-cars.mjs`): skin line, roof over the seat, axle, wheel. Sets: `lib/star/cutscene/transitionSets.ts` (~40-60 draws, 32-59k triangles a frame, Medium).
- **Contacts**: `tests/star/transitions.mts` checks the plan (the body never in the car outside the door's gap, never in the swinging door or the front wall, the handle within reach while it grips, 2-4 s, lint, native from the career). `node scripts/transitions/stills.mjs --out DIR [--film=garden-car:a]` measures the real meshes: the gripping palm to the handle, and every bone line against the car's triangles.
- **Fix round (28 Nov 2026, after Harry saw the sheets)**: the open door reads as a door (its inside a door card in the car's own paint, darker, an armrest, the window's glass, and a dark rubber seal band round its edge and round the body's opening, hiding the cut's ragged ends; `carProp.ts`). Low cars duck in (`duck` step: lean-in) and the seated moments are filmed from the car's far side (`TRANSITION_DATA.lowShots`), so nobody is SEEN going into anything: `scripts/transitions/stills.mjs` now also prints how much of an overlap the camera can see (0 cm on all six clips after the fix). The driveway set is your house's front as the drive draws it (brick, windows, door, slate roof), the garden's gravel, hedges, lawn and textured trees, a warm sky dome. **Surroundings slot**: `transitionSets.ts setTransitionSurroundings(fn)` plugs the shared neighbourhood module (another builder's) into every clip set.
- **The opening is the trophy lift** (Harry, 12:47: "match the vibe of the app icon … the lifting of the trophy, celebrations and a cheer"): two stills of our own 3D lift (`testScenes.ts` "intro-trophy": you, the gold cup, the crowd; `node scripts/loading-stills/intro-trophy.mjs` → `public/star/loading/intro-trophy-1|2.webp`, 49 / 55 KB), warmed to golden hour in CSS, pushing in and crossing over, confetti, flashes in the stands, the title over the bottom third (`BootScreen.tsx`, `.lc-tr-*` in `curtain.css`). The crowd cheer (`public/sfx/crowd-cheer-stadium.mp3`) swells under it only when sound is on and the page has been tapped (`lib/star/loading/introCheer.ts`). Marketing cut, 9:16: `/star-loading-dev?bare=1&section=first-load&v=boot-trophy-lift&film=1` (tap: again with the cheer).
- **Known limits**: the sports car's and the supercar's roofs are lower than our seated man (1.47 m feet to crown), so his seat goes 0.13 / 0.34 m under the road inside the body, and in the supercar his chest meets the car's own modelled seat while he turns (~25 cm); the cut door's edge is ragged where the file's triangles cross the line; the supercar's low handle is reached with a bend (hand ~6 cm off).

### The neighbourhood: one world map from real English streets (28 Nov 2026)

Harry, 12:47: "it can't just be an open field around, use google maps/street data to build roads"; 12:50: "think of it like a GTA/Zelda map … the only thing that changes is what club you are at … 5–10 'areas'". Plan for the rest: `docs/plans/WORLD_MAP_PLAN_2026-11-28.md`.
- **Source**: OpenStreetMap (Google's terms forbid copying), © OpenStreetMap contributors, ODbL: credited in `lib/star/dataCredits.ts` (`openstreetmap`) and `public/star/neighbourhood/LICENSE.txt`. Overpass is blocked from the cloud sessions; the baker uses the OSM API's `/map` call, one box each.
- **Baker (offline)**: `tools/neighbourhood/` (read its README): four boxes (a Midlands suburb of semis, a market town, its farmland, a leafy commuter village) → seven chunks in `public/star/neighbourhood/*.json` (4 to 104 KB; budget 150 KB). Each chunk is turned so its ANCHOR road runs along +z.
- **Area types** (`lib/star/neighbourhood/areaTypes.ts`): six planned, three built (lower-league market town, big-city suburb, leafy PL suburb), picked by the club's size and division (`forCareer.ts mapForCareer`; the seed is the club's name). Each says which chunk each district is cut from and its colours.
- **The map** (`worldMap.ts`): your street (HOME) → the roundabout → the high street (CENTRE: shop, barber, showroom, boutique) → the lane (COUNTRY) → the compound; the stadium and casino are placed on the roundabout's other two roads (not drawn yet). Each chunk is laid on the drive's own road and cut round it: nothing on the road or your street's front row (the drive's own houses stay), the high street's first row drawn up to the kerb. Always laid along the drive IN; the drive back moves it into its own frame (`legFrame`), so it passes the same houses.
- **Drawn** (`build.ts`): houses raised from the footprints with gable or hip roofs along the street (flat on odd shapes and big blocks), one wall atlas (brick/render, windows, doors, shopfronts; `textures.ts`), the garden's slate, hedge and textured trees, lamp posts, roads and pavements, greens and fields. Per district at most 5 draws (ground, walls with the props, roofs, hedges, trees); districts past the fog hidden.
- **In the drive** (`drive3d/scene.ts`, on by default; `?nb=0` the old fields, `?area=`, `?mapseed=` on `/star-drive3d-dev`; the career's drive passes its club's area): the meadow sits under the map's greens (polygon offset), a front-row house steps aside where a map road comes in, no lane hedges or trees in the high street, no "behind the houses" trees (the map has gardens).
- **In the clips**: `TransitionClip.tsx` installs `surroundings.ts installClipSurroundings` through `transitionSets.ts setTransitionSurroundings`: the driveway and front-door sets get the street beyond, the neighbours either side, in the career's area; the set waits for it (`ready`).
- **Budget** (measured, 390×844 at 1×): the map's own share Medium worst 15 draws / 27.7k triangles (test, all districts in range), whole drive scene Medium 54 draws / 61k (was 47 / 42k), Low 29 / 21k (was 25 / 12k; the drive's Low target 37 / 35k). Loads only with the drive or a clip (never the first load): about 100 to 230 KB of JSON for an area, cached.
- **Stills and film**: `node scripts/drive3d/neighbourhood-shots.mjs --out DIR [--areas …] [--q low] [--leg back] [--clip 1] [--film 15]`. Test: `tests/star/neighbourhood.mts`.


### Free driving and the mini-map (3 Dec 2026)

Harry, 3 Dec: "you're just forced to drive in a certain way … There's no map in the top right like a GTA or a Zelda." For Harry: `docs/plans/FREE_DRIVE_AND_MAP.md`.

- **On when `DriveSceneOptions.free` is set** (`drive3d/scene.ts`; the scene is always the drive IN's). The career's drive (`DriveToTraining.tsx`) uses it unless `careerFlag.ts freeDriveOn()` is off (`?freedrive=0`): the guided drive is the fall-back and is unchanged (stories' `LivePlace3D`, `tests/star/drive.mts`).
- **The street network** (`drive3d/freeRoads.ts`, pure): the drive's road, the roundabout's ring and arms, and every map street (`worldMap.ts` layout roads, footpaths left out), joined where they meet. `clamp` keeps the car inside the kerb, `path` is the shortest way by road, `lines` feed the maps.
- **The car** (`drive3d/freeCar.ts`, pure): a bicycle model, less lock at speed, the nose and tail kept inside the kerb too. `followInput` follows a route line (the tests, `window.__driveAuto`).
- **Places and bays** (`drive3d/mapPlaces.ts`): house, training ground, high street, casino, stadium, plus the story places the career has unlocked (`life/unlocks.ts`); `built` says whether getting out opens a real 3D place. A ring on the road and a marker post per bay (one draw), pale dashes on the road to the destination (one draw), a beam over it (one draw).
- **The maps** (`components/star/DriveMap.tsx`): `MiniMap` (heading up, top right) and `FullMap` (north up, tap a place, "Go here"), with the OpenStreetMap credit.
- **Controls** (`Drive3D.tsx`): one thumb (hold = drive, slide = steer, pull down = brake then reverse), W A S D / arrows, C camera (behind / in the car / wide), M map.
- **Check it**: `tests/star/freeDrive.mts` (network, kerb, places, a car really driven to each bay); the test page `/star-drive3d-dev?free=home`; in the career end to end `node scripts/drive3d/free-career-check.mjs --out DIR --base http://localhost:PORT`.

### Story places and story-built things (job N, 28 Nov 2026)

The rooms stories talk in that had no 3D, and the things a story builds, in new files (the world kit is
imported, never edited): `lib/star/world3d/storyPlaces/` (`plan.ts` pure sizes, solids, spots and place
words; `build.ts` the 3D, code-built with the gym's painter, no downloads; `canvases.ts` the pictures;
`scene.ts` runs one: people at spots, tap-walk, camera D, the card, a story talk, a story moment) and
`lib/star/world3d/storyStage.ts` (the talk camera's two-person shots; story moments, one line at most).
Places: kit room (the chalk door), physio room, café, team hotel, team coach, park pitch, away tunnel; built:
the kit man's corner, the cage pitch, your mural (unlocks, `lib/star/life/builds.ts`). Karting:
`lib/star/karting/` (`sim.ts` pure, `scene3d.ts` the track, `components/star/life/KartRace.tsx`). Test page:
`/star-life-dev?place=<id>` (`&moment=`, `&talk=1`), `?kart=track&bot=1`. Stills:
`node scripts/life/story-places-shots.mjs`. Joining them to the 3D world's doors: `docs/handoffs/world3d-for-stories.md`.

### The match men get the story's people (17 Dec 2026)

A footballer's look is ONE call: `likenessLook({ skinTone, hairColour, hairStyle, facialHair }, id, { meshes, shapes })`
(`lib/star/people/likeness.ts`; the same words the UCL video's likeness file uses). Hair texture follows skin (presets'
heritage rule), haircuts (bald, waves, cornrows), beard on/off and stubble, the 15 modelled hairstyles and the re-shaped
heads h7-h9. The real match's men go through `playerLook.ts` (seeded likeness, six heads, no modelled hair: it loads only
those). play3d takes `Play3DPerson.likeness`; any scene can put modelled hair on anyone with `PersonLook.hairMesh`
(`toon/yourHair.ts wearHairOn`). Dark skin's own shine now also under the match's Home light (`toon/shader.ts`).
Hair is as matte as the body (`real/tod.ts PERSON_ROUGH`, `PERSON_ENV`). Audit: `docs/3d-audit-story-to-match.md`.
Stills: `tools/people-port/`. Test: `tests/star/likeness.mts`.

### People's faces, hair and beards (25 Dec 2026)

Harry: "not enough separation between faces and clothes and hair and stubble and beards … the hair growth doesn't exist".
- **One drawn face for everybody.** `lib/star/style3d/toon/faceIdApply.ts` puts it on (`faceIdShader.ts` draws it); your
  own player's comes from `yourFace.ts`. `faceIdApply.ts apartFromSkin` keeps hair 24 and brows 36 steps of lightness from the skin.
- **Hair** keeps the soft fade, sideburn and strands painted in the head's own file (`FI_HAIR`, the "HIS HAIRLINE" block).
- **Growth**: `lib/star/barber.ts` counts the weeks since your cut and shave; `lib/star/people/grooming.ts` turns them into
  a beard and gives everybody else his own cut dates (nothing saved); `lib/star/style3d/toon/hairGrow.ts` makes the hair longer on the mesh.
- **Beards** stand off the face: `lib/star/style3d/toon/beardShell.ts`, each head's ear and chin in `lib/star/style3d/toon/beardFit.ts`.
- **Eyes**: `scripts/people3d/toon-eyes.mjs` rounds the bed under each drawn eye. Run it on a new body after `toon-hands.mjs`.

### People's hands: one made hand on every body (25 Dec 2026)

Harry: "hands not picking things up or signing". The hands came out of the picture-to-3D maker: thumbs had no
weight at all (0.000 on 16 bodies), and 12 of 34 hands had fingers grown together. Now `scripts/people3d/toon-hands.mjs`
cuts each hand off at the wrist and joins ONE clean hand (434 triangles) with 15 working finger joints: men, women, kids
and suits differ only in width and thickness. **Run it on a new body before `shrink-models.mjs`** (a body that has the
hand is skipped), then `npx tsx scripts/fit3d/measure-bodies.mts` for the watch and phone fits.
- `lib/star/people/grip.ts` closes a hand on a real thing: each finger folds until it touches (a bar of radius r, a flat
  box), once per hand size and thing, then remembered. Held things lie 9 degrees aslant, as the knuckles do.
- **A new prop somebody holds**: one line in `PROP_GRIPS` (grip.ts), or `hold` on the prop itself (`props3d.ts PropObj`):
  its size where the hand goes (`r`), flat things `wide` and `long`, `edge` for paper and clipboards, `way: "fingers"` for
  a phone, `side` for a mug's handle. The cut-scene director then closes the fingers as the thing settles in the hand.
  Never type finger bends for it. No line = a handle 2.5 cm across.
- `lib/star/cutscene/hands.ts` holds the named hands (fist, mic, pen, cup, phone, thumbs-up); its thumbs are real now.
- Kept: hand size (0.88), the glove and tape paint, every body's file (4.3 MB in all before, 4.0 MB now).

### The match camera, the crowd and the feel (25 Dec 2026)

Harry: "Why is the gameplay camera angle not working?" The camera was a map: 50 to 110 m away, looking 55 to 60 degrees
down, men about 20 px tall, no goal, no faces, no crowd. Numbers from other games: `docs/research/game-cameras-2026-12-25.md`.

- **One camera for every chance**: `lib/star/style3d/gameCam.ts` (pure, no three.js; test `tests/star/gameCam.mts`). It
  stands behind and above the ball, looks the way you attack, 22 to 32 degrees down, and picks its place by a cost: you
  13 to 20% of the height, the ball 64 to 70% down, the goal's both posts and bar on the screen, room for a full-power
  drag under the ball, you never over the ball or the lane. `GameDirector` eases between chances, follows a shot in and
  holds on the net. Sizes never change (RUL-3D-006). To tune it, change `GAME_CAM`, never a chance's own numbers.
- `lib/star/style3d/match2dCam.ts` keeps the frame that shows everything the 2D draws (the far end of the zoom, a replay's
  camera) and the turning and tilting. The old closer cameras for set pieces, corners, crosses, cutbacks and tight angles
  are gone; the sections above about them ("3D match camera: the 2D's own frame", "Camera: corners, zoom, penalty") are
  history.
- **Touch**: `engineView.ts` finds the grass under the finger and hands the 2D canvas that spot. A drag keeps its own
  length on the glass, so a kick is as hard as before; only its direction is read off the grass.
- **The dribble run** (`RUN_CAM`): 2.4 m up and 5.5 m behind YOUR SPOT IN THE MATCH (figure "you"), never the drawn body
  (a skill move's body trails its spot by up to 2.4 m). It slides sideways 0.2 s late and never turns with a move.
- **A cross to you** (headers and volleys, `AIR` and `airSpec` in `gameCam.ts`, `EngineFrame.air`): opens on the man who
  crosses it, travels in ahead of the ball and is on the chance's own view (you, the goal, room for the ball to come
  down in) for the last 0.24 s at least. The view is worked out once, from the spot you MEET the ball, never from the
  flying ball. On an upright phone the ball can be off the picture for part of a long cross: one edge arrow shows it.
  Nearer than 13 m to goal it may look down up to 38 degrees (`airElev`), so a phone shows grass and not a wall of crowd.
- **The keeper's gold** is a lime yellow in 3D only (`keeperShirt3d`): under a low sun gold looked like bare skin.
- **Edge arrows** (`edgeMark`): a man you can pass to, or in a run a man of theirs closing on you, who is off the picture.
- **Wide screens** (`Match3DLayer` `wide`, the career match): from 540 px of window the 3D picture fills it. The 2D
  canvas under it keeps the size it was measured at, so a touch and a kick are the same. The score and the stats go to
  the top corners (`STAGE_CSS`; names `data-match-*` in CanvasMatch). A new thing on the match screen needs a look here.
- **Turned or tilted by a finger** (`match2dCam.ts` `solveTurnFit`, test `tests/star/match2dCam.mts`): worked out exactly
  from the game's own camera: the least step back that keeps the ball and the whole goal on the screen, the least rise
  that keeps the pitch at 60% of it. No searching, so it follows the finger without popping (0.5 ms on the build machine).
- **Numbers for every chance kind**: `npx tsx scripts/cam3d/framingDiag.mts [width height]`.
- **The match's own grass, net and stand** (`createRealLook(..., { play: true })`): `real/playGrass.ts` (stripes a dark
  band never under half the light one, damp soil), `real/arena.ts` `PLAY_VIEW` (net, posts, boards, wall, sky). Drills and
  videos keep the first look; one word gives them this one.
- **The crowd is people** (`real/playCrowd.ts`, test `tests/star/playCrowd.mts`): 176 drawn people on a canvas made at
  load (no download), one strip of the picture = one whole row, heads above shoulders. An arm or a scarf held up is a
  strip of its own in the same mesh. They wear the two clubs' colours (`EngineFrame.clubs`, home end behind the goal).
  Unlit on purpose: the grade stretches the darks so hard that a lit stand is black with white dots; `CROWD_LIGHT` is
  what comes out of the grade as a calm stand by day, golden hour and night. Change the grade, look at the crowd.
- **The feel** (`mss/flags.ts` `MSS_GAME`): kick screen from the ball, ribbon behind a fast ball, shot at 85% speed, small
  shake (4 cm, 0.16 s), quicker keeper dive, glowing posts and confetti, celebration close-up, coach's lines for the
  first three chances. Looks only: the ball, the keeper and the result are the 2D match's. `/star-mss-dev` compares.

## The match's look and its ball (28 Dec 2026)

- The career match's world is **Big match** (Harry, 28 Dec, from four pictures: "I prefered b"). Every number is in
  `lib/star/style3d/real/bigMatch.ts` (greens, sky, crowd, shadows, stands, boards, rain); what it paints for itself (boards,
  the street behind a small ground) in `real/bigPaint.ts`. It is the pack "real" with `play: true`; the drills, other packs and
  story places are untouched. No switch.
- **The ground fits the club**: `lib/star/matchGround.ts` takes the home club's own number of places (`facilitiesFor`): under
  8,000 small (steps, one little stand, houses and trees), under 26,000 one full tier, else the two-tier bowl. `Match3DLayer
  place={{ size, rain }}`. Nothing passed = the bowl, dry. Test page: `/star-mss-dev?ground=small|mid&tod=day|golden|night`.
- **Rain** in the fixture reaches the 3D pitch through the same `place` (it never did before): soaked grass and small soft wet patches (no blue pools, no milky sheen).
- The baked light is the bowl's: a smaller ground runs without it (`lights.ts`).
- The one ball: `three3d/realBall.ts` + `real/ball.ts`, size `size3d.ts` 1.05. Its black edge is a share of the ball AS SEEN;
  its shadow is off with the lens close. The kick screen (`ContactBall.tsx`) draws no shadow of its own over a 3D ball.
- Tests: `bigMatch.mts`, `pitchLight.mts` (how bright and green every hour comes out), `size3d.mts`.

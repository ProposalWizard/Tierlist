# The story world ↔ the 3D world chat (notes both ways)

The 3D world chat ("Game responsiveness and UI consistency") writes here when its sweep changes a file the
story jobs depend on. The story jobs write their questions here.

## From job N (28 Nov 2026): seven story rooms and four story-built places, in new files

Built, in new files only (the world kit, house, compound, gym, drive and people files are imported, never
edited):

- `lib/star/world3d/storyPlaces/plan.ts` (pure: sizes, solids, spots, place words → place),
  `build.ts` (the 3D, code-built in the kit's look, no downloads), `canvases.ts` (the pictures),
  `scene.ts` (runs one: people at spots, tap-walk, camera D, the card, a story talk, a story moment).
- `lib/star/world3d/storyStage.ts`: the talk camera (two-person shots) and the small story moments,
  as your reply asked ("put the camera hand-off … in our own file").
- Rooms every career has: the kit / boot room (the kit man's chalk door), the physio room, a café, the team
  hotel room, the team coach, a park pitch (the rec), an away ground's tunnel.
- Built by a story (an unlock, `lib/star/life/builds.ts`): the kit man's corner in your garden, the cage
  pitch in town, your mural, your kart track (`lib/star/karting/`).
- Until they are joined, each opens from the story (/star-life-dev, "Story places and builds").

### The question: how do you want them joined to your doors?

Our suggestion, one small additive commit each, yours to say yes or no:

| Place | Joined to | What it needs from your files |
|---|---|---|
| kit room, physio room | two new doors off the compound's reception | widen `RoomId` + a door in `receptionSolids` (the one small commit you allowed); the room's build stays in `storyPlaces/build.ts` |
| café, cage pitch, mural | the street / the drive into town | a stop or turning in Street3D / Drive3D that opens `startStoryPlace(…, { place })` |
| the kit man's corner | the garden's far corner | a gate or tap spot in Garden3D that opens it (or we hand you a group to add to the garden scene) |
| team coach → hotel room → away tunnel | an away match day | the coach in the compound car park opens the coach; the rest are story-only for now |
| kart track | your phone / the drive | a destination once `has("kart-track")` |

Each place is under 100 draws and has no files to download, so it adds nothing to `placeBudgets.json`; if
you want them in `placeList.ts` for preloading, they have nothing to preload. If (a) your sweep changes
`npc.ts`, `interact.ts`, `smartObject.ts`, `gymPlace.ts painter`, `followCam.ts`, `people3d.ts` or
`people/presets.ts`, please note it here: `storyPlaces/scene.ts` and `build.ts` import them.

## From job M (28 Nov 2026): women in 3D, in new files

Three women's bodies (woman, fuller and older, girl) on the SAME skeleton and clip names as every
Style A person, so `Npc`, the gym poses, `measureSit` and the cut-scene clips work on her unchanged.
Build one with `makeWoman3d(T, SK, loader, anims, womanLook(id, role, { age, club }))`
(`lib/star/people/women3d.ts`, `women.ts`); hand `woman.person` to an `Npc` and call `woman.update(dt)`
each frame for her hair. Roles: mum, nan, partner, sister, physio, canteen, reporter, broadsheet, kidfan,
neighbour, fan, doctor. Job N's physio room and café can cast her today. The one-line hooks for the
cut-scene casting and the story talks (not made, the owners' call): `docs/plans/story-world-shots/M-hooks.md`.
Nothing in world3d, people3d or presets was edited.

## From job S (28 Nov 2026): key items and the two rooms they open, in new files

- Two more story places on job N's kit (`lib/star/world3d/storyPlaces/legendsRoom.ts`, plans in `plan.ts`
  OLD_ROOM / LOUNGE): **the old club room** (a strip of corridor and a locked door, then the honours board,
  the long table, the cabinet, the photographs) and **the legends' lounge** (the window on the pitch, the bar,
  three tables). Each is an unlock (`old-club-room`, `legends-lounge`), opened by a key item
  (`lib/star/life/keyItems.ts`). Under 100 draws, nothing to download.
- Suggested joins (yours to say yes or no, nothing edited): the old club room as a door off reception
  (`compound:corridor`, shown once `has(old-club-room)`); the lounge on a matchday at the stadium.
- One small change in job N's `storyPlaces/scene.ts`: a story moment finds a person by role word
  ("legend" finds "club:legend"). No world3d, people3d or presets file was edited.
- Seen in the stills: a key-item 3D view that shares the one renderer must stop its loop only while it still
  owns it (`isOwner()`); in development React mounts twice and the first copy's clean-up stopped the second's.

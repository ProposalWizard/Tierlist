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

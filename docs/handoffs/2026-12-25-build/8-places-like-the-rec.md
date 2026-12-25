# Lane 8: the Rec's depth and realness in the rest of the 3D places. ONE GARDEN FIRST.

Workspace `/home/user/wt/places`, branch `wt-places`, port **3128**. Read `0-ground-rules.md` first, then the Brain
note `brain/ruling/RUL-3D-012.md` (Harry's own words and the five things), then look at the picture for a full minute:
`docs/story-mode/reference/the-rec-harry-loves-2026-12-25.webp`.

Harry, today: "this shot just feels different to a lot of the game ... the depth of the shot, the realness of the shot,
the camera angle, how the floor looks, the rain, there's raindrops, there's multiple people, the trees ... I'm talking
mainly about 3D areas ... we have so many different garden levels, so many different houses, rooms, people ... that level
of quality across the whole game would be unbelievable." And: "just understand what I'm saying before you go and be
changing the whole game." So: **study, one place, show him.** Nothing in the real game changes in this lane yet.

## Part 1. The sheet (keep it under an hour)
One phone picture (390x844, Medium quality) of each 3D place the way a player first sees it when they walk in:
garden levels 1 to 5, the 6 homes (40 rooms: `LIVING_ROOMS` in `lib/star/home3d/homes.ts`), then the shop, casino,
shopping street, barber, training compound and its rooms, office. Test pages: `docs/3D_HANDBOOK.md` section 1. Mark each
against the five things, 0 to 2 each, and one plain line: "what is missing here". Save small WebPs in
`docs/research/pictures/2026-12-25-places/` and one table, worst first, in `docs/plans/PLACES_LIKE_THE_REC_2026-12-25.md`.
Take them in batches through `gl.lock`; if a room cannot be reached in five minutes, write that and move on.

## Part 2. How the Rec does it
Read `lib/star/cutscene/storySetsOut.ts` (`buildRec`), `storyOutKit.ts`, `storyOutTown.ts`, `storyVehicles.ts` and
`presets/storyLocationsOut.ts`. Its wide shot: camera 1.75 m up, 30 mm lens, looking about 16 m away and a little down.
Things in it, by distance: puddle 2 m, the lad 4.6 m, Dad 8.6 m, dog 12 m, old car 22 m, goal 26 m, houses 35 m and more,
then chimney and pylons in the rain. The ground is one drawn map (worn, wet, hard) so no two metres look the same; puddles
mirror a painted sky; the light is one soft grey sky with warm windows. Write the recipe in the plan file as short numbered
steps anybody can follow, with numbers. What costs what (draws, triangles)?

## Part 3. Redo ONE garden: level 1, the one every player gets first
`lib/star/garden3d/scene.ts` is the game's garden (never touch `sceneOld.ts`). Build the new one behind a page option
(`/star-garden3d-dev?rec=1`, read once, off everywhere else): the career's garden stays exactly as it is until Harry says yes.
Same garden, same place, same things you can do in it (bench, shop doors, casino doors, training, gate). Think about what a
real back garden behind a real house has, near, middle and far. Near: flagstones with moss in the joins, leaves, a puddle, a
muddy ball, a boot left out. Middle: a lawn with a worn patch where he practises, a bench with somebody on it, a washing line,
a shed. Far: next door's fence, the backs of houses with lit windows, somebody at one, trees that move, a church or a crane in
the haze. Weather that belongs to the time of year. People stood like people, not with their arms hanging.
Two cameras: the walking camera as it is (camera D, `lib/star/three3d/followCam.ts`: 4.0 m behind, 2.75 m up; Harry chose it),
and a second picture lower and closer, like the Rec's. Do not change camera D for the game.
Re-use before you draw: the Rec's kit, `lib/star/houseLook/` (PRO-3D-002: a 3D place starts from `startArea3d`),
`garden3d/realNature.ts`, `cardTrees.ts`.

## The bar
Put your picture next to the Rec's at the same size. For each of the five things, which one would Harry pick? If yours loses
one, it is not finished. Then look for what he always spots: anything too bright, anything floating, a flat floor, a stiff man,
a sky with blobs in it, stretched pictures on walls.

## Speed
The garden's own budgets hold (`lib/star/garden3d/gardenBudget.ts`, `placeBudgets.json`, `node scripts/size-guard.mjs`): no more
than 10% over today's draws and triangles on Medium, no new downloads over 150 KB in total, and Low must be no dearer than today.
If depth needs more, take it from things nobody sees. Say the before and after numbers.

## Yours
`lib/star/garden3d/rec*.ts` (new files), the smallest hook in `garden3d/scene.ts` and `Garden3D.tsx` (off by default), the test
page's option, your pictures and the plan file. If something in the Rec's kit would help you as a plain function, ask for it in
your report or make a copy in your own file: that file belongs to lane 6b, who is still building.

## Load first
Skill `3d-building`. `PRO-3D-001` and `PRO-3D-002` in the Brain.

## Proof
Before and after of the level 1 garden from the same spot at 390x844, 844x390 and 1440x900, both cameras; the sheet of all the
places; the recipe; the numbers. Commit part 1, part 2 and part 3 separately. Send the lead (`main`) the garden's before and
after the moment you would show it to Harry, and not before.

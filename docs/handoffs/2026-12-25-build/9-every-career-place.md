# Job 9: every 3D place in the career gets the new look

Harry, 25 Dec 2026: "are these fixes applied to all 3d spaces in the games, like the story and career are still gonna
have the map, diff streets, areas, 5-10 garden levels, planes, airports etc". I listed what has it and what does not,
gave the order below, and asked to do every place. He said: "yes add that to the build".

Read first: `0-ground-rules.md`, `docs/plans/PLACES_LIKE_THE_REC_2026-12-25.md` (the recipe and every place's marks),
`brain/ruling/RUL-3D-012.md` (depth like the Rec), `RUL-3D-014.md` (vivid, never gloomy), `RUL-3D-015.md` (this job),
the `3d-building` skill, `lib/star/places/placeBudgets.json`. The guides to match: the sunny garden (branch wt-places)
and the story's inside rooms (`docs/research/pictures/2026-12-25-story/6c-every-room-390x844.webp`).

## Lanes

| Lane | Places | Order |
|---|---|---|
| 9a Gardens | Levels 2 to 5, then any level above that the plans already name | after level 1 is finished |
| 9b Homes | about 40 rooms: starter, flat, house, penthouse, villa, estate | starter first, they are seen first |
| 9c Outdoors | the drive, the town map, the streets and towns, the compound outside, the shopping street | the street you drive first |
| 9d Close already | shop, barber, compound inside, casino, signing office and signing room | after 9b |
| 9e Travel (new) | one plane cabin and one airport | last; plan and one still each before building |

## What "done" means for one place

1. The first picture a player sees has something near, something in the middle, something far, and you are stood in it.
2. The floor is never plain. Outside every window there is something. There are signs that somebody lives there.
3. Somebody else is there, doing something, or there is a good reason why not. Thin anybody you cannot walk up to.
4. Vivid: strong colour on the things themselves and warm lamps, not a brighter picture. No burnt whites, no fog.
5. Each level or home is plainly better than the one before it at first sight: that is what the player paid for.
6. Soft shadow under every thing. In sun, real shadows to one side.
7. No heavier than it was: draws, triangles and downloads against today's numbers and the budget. Say each number.
   A place already over its budget comes back under it. Low quality still works.
8. Nothing a player can do changes: walking, doors, buttons, items they own, saves. Things they bought stay visible.
9. Before and after at 390x844, 844x390 and 1440x900, looked at by you.

## How it goes in

Straight in place of the old look, no switch (RUL-UI-001), one group at a time: a group is joined only after the lead
has judged its before and after and shown Harry. Never touch `garden3d/sceneOld.ts`, `legacy/`, `legacy-ui-2026-12/`,
`lib/star/loading/`. Driving stays switched off in careers (`DRIVE_IN_GAME`) until Harry says otherwise.
One picture sheet per group: before on top, after underneath, the guide picture at the left.

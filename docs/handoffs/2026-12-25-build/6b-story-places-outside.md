# Lane 6b: the story's places outside (workspace `/home/user/wt/sets-out`, no website needed)

Read `0-ground-rules.md`, then `6-story-mode.md` (the look, the speed budget, the light viewer). Then `lib/star/cutscene/README.md`, `locations3d.ts` and `presets/locations.ts` to see how a place is made (`transitionSets.ts` is the pattern for places kept in their own file).

## Build six places, best first. Commit each one alone.
Put them in `lib/star/cutscene/storySetsOut.ts` (3D) and `lib/star/cutscene/presets/storyLocationsOut.ts` (marks, wide shot, bounds, solids), and hook them in with the smallest additions to `types.ts` (`LocationId`), `presets/locations.ts` and `locations3d.ts`. **Marks carry exactly these names**: the script uses them. Give every place `establish` for an upright phone and `solids` for what nobody may walk through.

1. **`rec`** The Rec, a council pitch. Moods: rain (chapter 1), golden (chapter 6). Two goals with no nets, worn-out goalmouths, puddles, a rope or cones for the touchline, a road behind one goal, a hedge, a park gate with an old small car (wipers going, headlights), a very thin tree a man can fail to hide behind, terraced roofs and pylons far off, the bus stop across the road. A dog that belongs to nobody, wandering. Ten far-away players in navy and dark red jogging about (cheap: few triangles, simple motion), hidden by an option. Real mud: the middle is brown.
   Marks: `path touchline pitch car far-side goal goal2 near near2 car2 tree` (car2 = a new black car next to the old one, only in gold).
2. **`cage`** behind the flats, night. A small fenced hard court, chain-link that looks like chain-link and rattles when a ball hits (a function to call), a goal painted on the end fence, white numbers 1 to 6 painted on the wall in and round it, ONE working floodlight with a cold pool of light and moths or breath, flats behind with a few lit windows. Frost on the ground as an option (December).
   Marks: `spot spot2 gate`.
3. **`carwash`** "Baz's Hand Car Wash". Moods: overcast, golden, day. An old petrol station roof on two posts, wet concrete with puddles and foam, a yellow board "OUTSIDE £5 / IN AND OUT £8", buckets, sponges, a hose that can run (water that looks like water), a hut with a till and a small telly in its window (its picture can be switched on), a van parked: **Dad's van, filthy, and an option for clean**. A bay for another car.
   Marks: `bay van hut bonnet car`.
4. **`busstop`** Moods: night, rain, overcast. A bus shelter with a bench, a timetable, a scratched panel and its own light; a wet road that carries reflections (cheap ones); opposite, a chip shop with an orange window ("CHIPS"), a barber's, a shut shop and the door of the **Kingsmoor Post**. A bus that can go past (a function: from, to, seconds) with lit windows and an amber advert on its back.
   Marks: `bench bench2 pavement car door` (door = the Post's door).
5. **`terrace`** your street (the script's place `street`). Moods: night, dawn. Two-up two-down brick houses with low front walls, a front door with a letter box, one street lamp, wheelie bins, parked cars, Dad's van on the drive (steamed-up windows as an option), a house over the road with one upstairs window that can be switched on and off (Marv's), and round the side a row of garages with a wall to kick a ball at.
   Marks: `wall pavement door kerb garage`.
6. **`carpark`** the ground's far car park at night (the script's place `car-park`). Bins, a puddle, floodlights over the back of a small stand, the van, further off a very clean silver car with a man in the driving seat.
   Marks: `van car-park car`.

Vehicles (`lib/star/cutscene/storyVehicles.ts`): Dad's old white panel van (dirty / clean), Len's small old beige hatchback with working wipers, a clean silver saloon, a black new one, the bus. Look first at what the game has (`lib/star/drive3d`, `public/star`, the car props); reuse if it fits a poor man's car. If you make them in Blender: `tools/`, load `blender-*` skills, packed small (`scripts/perf3d/shrink-models.mjs`), and FACT-3D rules in the Brain.

**Dress every place** so it looks lived in at 390x844 with one person in it. Look at each picture and ask: would I know where this is with no words? Is his face lit? Then fix it.

Match play on the Rec and in the cage (lane 6d) uses the match's own pitch, not these. If the ground or fence would be easy to share, make them plain functions.

## Yours
The files named above, `scripts/story-mode/setbench/**` (additions), new models under `public/star/story/`.
## Load first
Skill `3d-building`; `blender-game-optimization` and `blender-asset-qa` if you use Blender.
## Proof
For every place, upright and wide, each mood it uses, with a man on the main mark. Save small WebPs in `docs/research/pictures/2026-12-25-story/` and give the paths. Draw calls and triangles for each.

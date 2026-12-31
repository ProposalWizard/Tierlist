# The city build: streets, driving and side missions (30 Dec 2026)

Harry: "the next big build should be the whole cities/street/driving and sude missions build, feel like rn it's pretty
mid" (RUL-3D-039). Started 30 Dec 2026 at his yes. He judges step 1 before step 2 is built.

Read first: `FREE_DRIVE_AND_MAP.md` (what exists), `LIVING_WORLD_IDEAS.md` (his ideas), `PLACES_LIKE_THE_REC_2026-12-25.md`
(the look), RUL-3D-014 (vivid), RUL-3D-015 (every place), RUL-3D-020 (nothing paid), `lib/star/places/placeBudgets.json`.

## What is wrong now (from the 3 Dec pictures and the code; new pictures are queued)

1. Empty. Free driving has no other cars, and only your own street has people.
2. The buildings are plain brick boxes. The edge of the map is grass and fog.
3. Places are a coloured ring and a pole. The stadium says "Not built yet" (so does your statue).
4. No reason to go anywhere: 6 small street moments, no memory of them, no reward worth a trip.
5. Every town has the same main road, so a new club does not feel like a new city.
6. The car fills the bottom half of the picture and nobody has felt the steering with a thumb.

## The idea: start small, grow to huge

Harry, 30 Dec: "yes start small with the driving and slowly build out to amazing huge coties gta 6 style" (RUL-3D-040).
Each piece is full before the next is added: every corner has something and every trip has a reason. The end is a huge
city you can cross by car, with districts, crowds, traffic, day and night.

**Built so it can grow, from the first street:**
- The city is made of BLOCKS (about 100 m square) that load ahead of the car and leave behind it. Only the blocks near
  you cost anything, so a huge city costs a phone the same as one street.
- Far away is a cheap skyline, never a wall of fog: towers, floodlights, the stadium. You see where you are going.
- A block is data: roads, building kit, shops, people, traffic, spots for missions. A new district is new data.
- One kit of building parts per style (terrace, high street, estate, city centre, docks), drawn many at a time.
- Traffic and people follow the road network, and only exist near you.
- The world scale, the camera and the car's feel are settled in step 1 and never change after.

**Honest limit:** in a phone browser this can be big, busy and good looking in our own style. It cannot have the detail
of a real GTA. That level belongs to the store app on Unreal, later on the roadmap; the maps and missions carry over.

## Order

**Step 1a. The driving.** Car, camera, one thumb: quick, easy, fun on an empty road. Filmed and judged first.

**Step 1b. One street, one mission, finished.** Your street to the high street: shop fronts with lights, parked and
moving cars, people walking, the stadium's floodlights over the roofs, camera further back, car quick and easy with one
thumb. One full side mission on it. Before and after, a film, a test link. Harry judges it before anything else is built.

**Step 1b, the first piece of the mission (31 Dec 2026, test page only: `?job=boots`).** You are at the training ground.
The kit man rings: your boots are still at your house, and the manager names his team soon. "I'll fetch them" or "Lend me
a pair".
1. Drive home. The clock is on the screen. It is worked out from the length of the road, so every town is as fair.
2. Get out. Your boots stand on your garden wall with a small yellow arrow over them. Walk to them and you have them.
   You carry them to the car and they ride on its roof.
3. Drive back and stop at the training ground.

| How it went | What happens |
|---|---|
| In time | you start |
| Up to 20 s late | you are on the bench |
| Later than that | he has picked another |
| Borrowed pair, or you give up | you start, but in boots half a size too big |

Built: all of the above (`lib/star/drive3d/job.ts`, `lib/star/drive3d/jobBoots.ts`, `components/star/DriveJobHud.tsx`, `tests/star/driveJob.mts`).
Nothing is saved and nothing opens it in the game. Still to do, in this order, once Harry likes the drive:
the kit man standing at the training ground to take the bag from; the real match straight after (started, benched or
left out; one real match, never a copy); what borrowed boots do to your touch; the kit man remembering it later.

**The bin lorry on the way back (a plan; not built. Harry, 31 Dec: finish what is open, start nothing new).** A bin lorry
stands across your road emptying three bins. A car is parked opposite. All three ways on are seen from your gate, with no words:
- Wait: three lights on its back count the bins, then it pulls half on to the pavement. Slow and safe.
- Squeeze past on the pavement side: touch the lorry or a bin and the boots fall off your roof; stop and pick them up.
- The alley behind the houses: further round, narrow, bins on both sides.

Nobody stands in any of them, and the lorry waits while you are beside it. No damage, no police. Tried in numbers only, with a
made-up driver, 60 goes each way, 85 s allowed:

| Way | Fastest | Middle | In time | Boots fell off |
|---|---|---|---|---|
| Wait | 72 s | 78 s | 98% | 0% |
| Squeeze | 58 s | 74 s | 72% | 53% |
| Alley | 63 s | 71 s | 95% | 20% |

What made it fair: the lorry 0.85 m left of the middle at 50 m, 4.2 s a bin, the alley 5 m wide and leaving the road on a
slant (a square corner could not be taken), and 10 s more on the clock than the mission has now.

**Step 1b, the next two blocks (a plan; nothing starts until Harry has answered on the first street).** The new street
ends just before the roundabout. After it stand the old plain houses on bare grass, so the good look stops in one step.

*Block A: the roundabout.* The roads and where they go stay as they are; only what stands on them changes.
- The island: a kerb, flower beds, a low wall, one tree and an invented landmark (a stone football on a plinth).
- Pavement all the way round, joined to your street's pavement, with dropped kerbs, crossings, lamps and road signs.
- Four corners filled so no bare grass shows from the road: the corner shop's side, a pub, a bus stop, a small green.
- Skyline moved back behind these, so there is always something near, something middle and something far.

*Block B: the first 100 m of the road the old houses stand on.*
- The same six fronts as your street, in rows with garden walls, hedges, drives and pavement up to the kerb.
- Two new fronts so it is not a copy of your street, and one row of three small shops to lead to the high street.
- Back gardens and fences behind the houses, so a gap between two houses shows a garden and not a field.

How it stays as light as now:
- Only your street or the next block is drawn in full. Further off, each block is one simple shape.
- The same materials and the same six fronts are used again, so the download grows by the two new fronts only.
- Limits: Medium 51 things drawn and 76,500 triangles, Low 41 and 25,000, download 3,950 KB. None is raised.
- Order: the block loader first, then A, then B. Each one is filmed and shown before the next.

**Step 2, built so far (31 Dec 2026; Harry: yes to "Use this look for the whole town?").** Every other street has his street's
houses, shops, garden walls, trees and stone pavements (`lib/star/drive3d/townPlan.ts` where, `lib/star/drive3d/town.ts` how).
Pavements go right round every corner. The roundabout has flower beds, a low brick wall and a stone football. The lane has long
grass and wild flowers under its hedges. The guided drive has the same town, both ways. The high street is a row of
shops on both sides, and every end wall has a painted board, ivy or a side window. The way on the road keeps to the left lane and
goes round the roundabout with the island on your right (`leftLane`, `keepOn` in `lib/star/drive3d/freeRoads.ts`). On foot you
stand on the pavements, not in them. Still open: corners with a pub, a bus
stop or a small green; the park and the estate; a check on a real phone.

**Step 2. The town.** The same quality along every street you can drive: high street, terraces, the park, the estate, the
stadium outside with its car park on match day. Day, evening and rain. Every place on the map has a real building.

**Step 3. The missions.** Ten good ones, then more in the same shape. You find them in the street or get a call. Two
minutes or less, always something you PLAY, a clear reward, and the person remembers you.

**Step 4. The cities, district by district.** Suburb, high street, estate, park, city centre, docks, stadium quarter. Each club's city gets its own main road, building style, colours and one landmark. Invented
landmarks, no real brands. Small towns look small; big clubs get towers, trams and wide roads.

**Step 5. Into the career.** Driving is offered, never forced: tap a place on the map to go there at once. Simple mode
has none of it. On for players only when Harry says so.

## First ten missions (each uses something the game already has)

| Mission | What you play |
|---|---|
| The kit man left your boots at home | race the clock across town, then the match |
| Team-mate wants a race home | a street race for money or his respect |
| Sunday league side is a man short | a few chances on the park pitch, real match rules |
| Kids' ball over the fence | on foot: find it, then keep-ups for them |
| Cage challenge: a local says you're finished | one on one in the cage |
| Shake off the photographer | lose a car through the back streets |
| Mum's cake to the party | drive smoothly or it slides off the seat |
| Lost dog in the estate | on the bike, follow the clues |
| Young team-mate's first drive | he drives, you tell him when to brake |
| The club legend needs a lift | a talk on the way; choices that come back later |

## How it is built

The rule: **only what is near you exists.** A city of 200 blocks costs a phone the same as one street.

**The block.** 96 m square, on a grid. One small data file (5 to 15 KB): its roads (lines, width, one-way, lights), the
plots along them (building kind, style, seed), pavement and crossings, trees and lamps, spots (parking, a mission, a
doorway, people), and its style. A road must leave a block at the same point the next block picks it up; a test checks
every edge. Numbers first, pictures from them, so a new district is new data and no new code.

**Loading.** Each frame we know the car's block and direction. Keep 3 x 3 blocks solid, plus 2 more ahead at speed; drop a
block once it is 2 away (so turning round never reloads). At the top speed (36 m/s) a block lasts 2.7 s: data must be
ready 6 s ahead. Building one block may take at most 4 ms a frame, spread over frames. If a phone cannot keep up, the car
is not stopped: the far block shows as its low shape first.

**Three distances.** Near (0 to 60 m): walls with windows, doors, signs. Middle (60 to 180 m): the same building as a
box with its roof, from the 3D map's own little buildings (`map3d.ts`, the best looking part today). Far: one painted
skyline ring round you (step 1a adds it), later drawn from the real city: towers, floodlights, the stadium.

**Kits.** One per style: terrace, semis, high street, estate, city centre, docks, village. About 12 parts each, one
picture sheet, no more than 250 KB. Drawn as instances: one draw per part and material for ALL the blocks near you, not
per block. This replaces today's "join each district into one big shape", which cannot be dropped piece by piece.
The house you live in, the stadium, the training ground and one landmark per city are their own models.

**What a style must change.** Today `?area=city` looks the same as the terrace from your house: the area only changes side
streets, your own street and the main road are always the same semis. And the high street is one brick house in a field.
So a style covers EVERY plot, the main road's width and furniture, and your own street. The test: nobody should mix up
two cities from one still.

**Traffic and people.** They follow the block's road lines. At most 8 cars and 14 people on Medium, 4 and 6 on Low, made
70 to 120 m away out of sight and removed 130 m behind. No memory of them, except named people, who live in the save.

**The save.** Never the city. Only: city id and seed, where you parked, blocks you have been in (one bit each: 200 blocks =
25 bytes), missions done and the people who remember you. The city is made again from its seed. Old saves have none of
this and open as now; the old fog squares are read once and turned into blocks.

**Limits for a weak phone (Low / Medium).** Draws 60 / 110. Triangles 60k / 150k. 3D memory for the city 60 / 120 MB.
Download for a new city 600 KB at most, kits shared. Never above today's budget line for the drive without Harry's yes.
(Reasoned from today's counts; checked on a real phone before step 2.)

**What stays:** the car (`freeCar.ts`), the thumb (`thumb.ts`), the chase camera (`driveCam.ts`), the skyline
(`skyline.ts`), marks and dust (`driveFx.ts`), sound, walking and the bike, places as data, the maps, the towns' fog idea.
They ask the world only four questions: where is road here and which way does it run (`clamp`), the way from A to B
(`path`), is something solid here (`depth`), and what is the ground. The blocks will answer the same four.
**What is replaced:** `scene.ts`'s fixed street, lane and roundabout; `neighbourhood/build.ts`'s joined districts (its
wall sheet and roofs move into the kits); the fixed route as the spine of the map; the plain coloured rings.
`scene.ts` (1,500 lines) is split when the blocks arrive, not before.

**Order of building it:** blocks from today's one street (same picture, new engine) → the second style → edges and loading
at speed → the skyline from real data → a whole city.

## Rules

- Football in a mission runs the one real match (EnginePlay). Racing may use the kart game's parts.
- No fuel, no damage, no police: they make things longer, not better (RUL-UI-016's idea). Speed cameras stay as a joke.
- Nothing heavier than now (3,762 KB of the 3,950 KB drive budget is used). Low quality still works. Frame cost before and after.
- Only our own people models, free models or ones we make. Same faces as everywhere else (RUL-3D-030).
- 390x844 first, then sideways and computer. No body through a car door, a wall or another person.
- Old saves open. The old `opens: null` places are each built or taken off the map.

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

## Rules

- Football in a mission runs the one real match (EnginePlay). Racing may use the kart game's parts.
- No fuel, no damage, no police: they make things longer, not better (RUL-UI-016's idea). Speed cameras stay as a joke.
- Nothing heavier than now (3,762 KB of the 3,950 KB drive budget is used). Low quality still works. Frame cost before and after.
- Only our own people models, free models or ones we make. Same faces as everywhere else (RUL-3D-030).
- 390x844 first, then sideways and computer. No body through a car door, a wall or another person.
- Old saves open. The old `opens: null` places are each built or taken off the map.

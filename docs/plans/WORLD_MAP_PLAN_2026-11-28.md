# The world map: one connected world for every drive, clip and backdrop (28 Nov 2026)

For Harry, Mikey and Leo. Phase 1 is built (`lib/star/neighbourhood/`, `tools/neighbourhood/`). This page plans the rest.

Harry, 12:47: *"it can't just be an open field around, use google maps/street data to build roads / even low poly empty areas to drive through."*
Harry, 12:50: *"think of it like a GTA/Zelda map, maybe the player can't see it but it's all intertwined, the only thing that changes is what club you are at, but we can keep like 5–10 'areas' maybe based on how rich the club/area is."*

**Key point.** One map per career. Every place has a fixed spot on it, real roads join them, and every drive, clip and backdrop is cut from it. A transfer swaps the map's skin (its area type) and its seed; the structure stays.

**Key number.** Phase 1 adds at most **15 draws and 27,700 triangles** on Medium (measured, test) and **100 to 230 KB** of map data per area (measured file sizes), loaded only with the drive or a clip.

**Key change.** Streets come from **OpenStreetMap** (free, credited "© OpenStreetMap contributors", ODbL). Google Maps data is never copied (its terms forbid it).

How sure each number is: **measured** (I ran it), **reasoned** (worked out from the code) or **guessed**.

---

## 1. What phase 1 built (measured unless marked)

| Piece | Where | What it does |
|---|---|---|
| Baker | `tools/neighbourhood/` | Fetches 4 real boxes once (OSM API; Overpass is blocked from the cloud sessions), bakes 7 chunks: roads by type, pavements, buildings (use, storeys, roof, ridge), greens, fields, woods, hedges, trees, lamps. 4 to 104 KB each (budget 150 KB). |
| Area types | `lib/star/neighbourhood/areaTypes.ts` | 6 planned, 3 built. Picked by club size and division (`forCareer.ts`). |
| The map | `worldMap.ts` | Districts along the drive's road: HOME (your street) → junction → CENTRE (high street) → COUNTRY (lane) → compound. Places: home, shop, barber, showroom, boutique, compound, stadium, casino. |
| Drawing | `build.ts`, `textures.ts` | Low-poly houses from real footprints, pitched roofs, one wall atlas, the garden's trees. ≤ 5 draws per district. |
| Drive | `drive3d/scene.ts` | On by default. The way back passes the same houses (`legFrame`). |
| Clips | `surroundings.ts` via `transitionSets.ts setTransitionSurroundings` | The driveway and front-door sets get the street beyond. |
| Test | `tests/star/neighbourhood.mts` | Sizes, nothing on the road, one world both ways, budgets, places, backdrop, area types. |

---

## 2. The area types (5 to 10)

Each type = the same map grammar, a different skin. "Source" is the kind of real English place to bake from (generic streets, no landmarks).

| # | Type | Who gets it (club) | Home district | Centre | Country | Stadium | Compound | Built |
|---|---|---|---|---|---|---|---|---|
| 1 | Non-league town | National League North/South, Step 3 | terraces, narrow roads | a working high street, a chippy, a bookies | allotments, a rec ground | one covered stand | a council pitch, a portakabin | planned (falls back to 2) |
| 2 | Lower-league market town | League One/Two, small Championship | terraces and closes | market-town high street | farmland, hedgerows | a tidy ground on the edge of town | two pitches, a low building | **yes** |
| 3 | Championship city edge | bigger Championship | 1930s semis | a suburban parade | ring road, retail park | a bowl by the ring road | a training ground with an indoor hall | planned (falls back to 4) |
| 4 | Big-city suburb | smaller Premier League | semis, short terraces | a parade of shops | the city's green edge | a city stadium | the club's training centre | **yes** |
| 5 | Leafy Premier League suburb | mid/top Premier League | big detached houses, wide verges | a smart village centre | woods, a golf course | a modern stadium off the motorway | a glass-fronted centre behind gates | **yes** |
| 6 | Elite | the very biggest clubs | gated estates | a boutique street | parkland, a private lane | a landmark stadium | a gated glass campus | planned (falls back to 5) |
| 7 (optional) | Northern mill town | northern lower-league clubs | stone terraces on hills | a steep high street | moorland | a ground under the hills | a windy hilltop pitch | idea |
| 8 (optional) | Coastal town | seaside clubs | Victorian villas | a promenade | cliffs, caravan park | a ground near the front | a pitch by the sea | idea |

Building one more type (reasoned: about half a day): add a box in `tools/neighbourhood/areas.py` (choose a real place that looks like the type), fetch, bake, add its row in `areaTypes.ts` with its colours, run the test, look at the stills. Northern stone and coastal render need new wall colours only (the atlas is pale and takes any colour).

---

## 3. How each place docks into the map

A place "docks" when the map knows its spot and the road that reaches it. Today the map PLACES all of them; it DRAWS the home street, the high street and the lane.

| Place | Spot (phase 1) | Docking, phase 2 |
|---|---|---|
| Your house / garden | your street, the first house on the left (the drive's gate) | The garden scene's front gate opens onto this street: the garden's skyline replaced by the HOME district seen from the garden (a far copy, `farGarden.ts` idea). House tier sets the plot size and the street (starter flat: the terraces; estate: the leafy district's widest plot). |
| High street (shop, barber, showroom, boutique) | the four shopfronts nearest the drive's road in CENTRE | The 3D shopping street (`world3d`, phase 1 of the street) is laid on this stretch: its own fronts replace the map's buildings there; the map draws the rest of the town round it. |
| Training compound | the end of the drive | Already its own place. The map's COUNTRY district becomes its backdrop (the hills and tree line today are stand-ins). |
| Stadium | the end of the roundabout's right-hand road | Drawn as a far shape from the drive (one draw), its own scene on match days. A drive to the stadium is a second route on the same map: street → roundabout → right. |
| Casino | the end of the roundabout's left-hand road | The same: a second route, a far shape from the junction. |

Routes. Phase 1 has one road (home to compound and back). Phase 2 makes the route a path on the map's road graph: each place has a dock point, and a drive is the shortest path between two docks, built from the same `Piece` kinds the drive already uses (street, roundabout, link, lane, approach). The drive's logic (lanes, speeds, events) does not change.

---

## 4. Transfers: how the world swaps

- The map is a pure function of **(area type, seed)**: `mapForCareer(career)`. Area type from the club's size and division; seed from the club's name. Nothing is saved.
- **On a transfer** the next drive or clip builds the new club's map. Your house moves with you: a new house in the new area, at the same tier (reasoned: `home3d/homes.ts` already picks the house by tier, not by place).
- **A "moving day" clip** (phase 3, idea): the old street at dawn, a van, then the new street. Built from two maps.
- Promotion and relegation do not swap the area (the club is the same place); a transfer does.

---

## 5. Streaming and the lag budget per area

Rules (the lag plan, `docs/plans/LAG_AND_LOADING_PLAN_2026-11-28.md`, and the lag builder's size guard):

| Budget | Phase 1 (measured) | Rule going on |
|---|---|---|
| Bytes per area | 100 to 230 KB of JSON (raw; about a third gzipped) | ≤ 300 KB an area. Never in the first load: fetched with the drive or a clip, cached by the asset hash. |
| Draws added, a full view | Medium worst 15 (test), Low 12 | Medium ≤ 20, Low ≤ 14 (`NB_BUDGET`, the test fails over it). |
| Triangles added | Medium worst 27.7k, Low 16k | Medium ≤ 40k, Low ≤ 22k. |
| Whole drive scene | Medium 54 draws / 61k (was 47 / 42k); Low 29 / 21k (was 25 / 12k) | Low within the drive's own target (37 draws / 35k). |
| Layout time | 55 to 200 ms in node (measured) | ≤ 250 ms on a phone (guessed ×2 for a mid Android): measure on Mikey's S20. |

Streaming in phase 2: cut each district into 120 m tiles (the drive's trees already use 70 m squares), load the tiles near the route only, and draw tiles past 60 m from a far copy (merged walls and roofs, no doors, chimneys or props). Only the part in view is in memory.

---

## 6. What the player can see, and what not

| Seen | Not seen (but the same map) |
|---|---|
| your street, its side roads, the houses behind the front row (through the fog) | whole districts away from the drive's road |
| the roundabout and its two other roads | the stadium and the casino (placed, drawn in phase 2) |
| the high street's lined first row, with shopfronts | the back streets of the town |
| the lane's fields, woods, farms, hedgerows | the compound's own country beyond the gate |
| in the garden → car clip: the street past your gate, the houses opposite and either side | the map from above (no map screen planned) |

A map screen (a top-down sketch of your town with the places on it) is possible from the same data (reasoned: the bake preview already draws one), but not planned.

---

## 7. Known limits of phase 1 (seen in the stills)

1. The fog (the drive's own, 85 m on Medium) hides most of the map past the front row on your street. That is the drive's look, unchanged; a lighter fog would show more and cost more.
2. OSM footprints are as mapped: some terraces are one long polygon (one long building, a flat roof if odd-shaped). The high street's first row is real footprints moved up to the kerb, so a few stand at odd angles where the lane bends.
3. The "leafy" box is a leafy village, not a street of mansions: phase 2 should bake a true big-detached-house road for type 5.
4. Roofs are built over each footprint's best rectangle: L-shaped houses get a flat roof.
5. The roundabout's two other roads still end after 40 m (the drive's own); they lead nowhere until the stadium and casino are docked.

---

## 8. Order for phase 2

| Order | Item | Why | Effort |
|---|---|---|---|
| 1 | Dock the stadium and casino: two more routes on the road graph, far shapes from the junction | Makes the map a map, not a corridor | M |
| 2 | Bake types 1, 3 and 6 (and a true big-house road for 5) | "5–10 areas" | S each |
| 3 | The garden's skyline from the HOME district | The garden is where the player spends time | M |
| 4 | Tiles and far copies (section 5) | Keep lag flat as the map grows | M |
| 5 | The shopping street laid on CENTRE | One high street, not two | M |
| 6 | Moving-day clip on a transfer | The world swap felt, not just seen | S |
'''

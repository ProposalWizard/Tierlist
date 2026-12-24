# The neighbourhood baker

Makes the world map's real English streets for the drive and the transition clips
(`lib/star/neighbourhood/`, read `docs/plans/WORLD_MAP_PLAN_2026-11-28.md`). Offline: nothing
here runs in the game.

Source: **OpenStreetMap**, © OpenStreetMap contributors, ODbL 1.0. Credited in
`lib/star/dataCredits.ts` (id `openstreetmap`: Settings → Data credits and /credits) and
`public/star/neighbourhood/LICENSE.txt`. Google Maps data is never used (its terms forbid copying).

## Files

| File | What |
|---|---|
| `areas.py` | `RAWS`: the boxes of real places (generic, no landmarks). `CHUNKS`: what the game reads; several chunks can come from one box with a different anchor road. |
| `fetch.py` | Downloads each box once into `raw/<id>.osm.gz` (kept in git: the source). |
| `bake.py` | `raw/` → `public/star/neighbourhood/<chunk>.json`. `--preview` draws a top-down PNG of each into `preview/` (not in git). |
| `raw/` | The downloads, gzipped. |

## Run

```bash
python3 tools/neighbourhood/fetch.py            # only boxes not yet in raw/
python3 tools/neighbourhood/bake.py --preview   # every chunk; or name some: bake.py town rural
npx tsx tests/star/neighbourhood.mts            # sizes, budgets, nothing on the drive's road
```

## Notes

- **Overpass is blocked** from the cloud sessions (28 Nov 2026: `overpass-api.de`, its mirror and
  `download.geofabrik.de` all close the tunnel). The main OSM API's `/map` call works for a small
  box, one request per box; keep it that way (the API is for editing, not bulk download).
- **The chunk format** (`lib/star/neighbourhood/chunk.ts`): whole decimetres, the anchor road from
  (0, 0) along +z, x to the driver's left. Roads with a kind (width and pavement from `ROAD_KINDS`),
  buildings (use, storeys, roof, ridge direction, tint, footprint), areas, hedges/walls/fences,
  trees, lamps. Budget 150 KB a file (the test checks it); today 4 to 104 KB.
- **Added by rule** (seeded, the same every bake): lamps every ~30 m along roads with none mapped,
  a tree in most back gardens, hedges round fields, trees along hedges and in woods and parks.
- **A new area type**: add a box to `RAWS` (a place that looks like it: generic streets, no
  landmarks), a chunk or two to `CHUNKS` (anchor = the road kinds its main street is), fetch,
  bake, then point an area type at it in `lib/star/neighbourhood/areaTypes.ts`.

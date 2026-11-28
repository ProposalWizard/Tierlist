"""The OSM areas the chunks come from: typical English places, nothing famous.

RAWS: one box each (west, south, east, north in degrees), fetched once by fetch.py.
CHUNKS: what the game reads. Several chunks can come from one box with a different
ANCHOR: the baker turns each chunk so its anchor road (the straightest long stretch
of a road of those kinds, lined with the most buildings) runs along +z from (0, 0).
That is the line the world map lays the drive's own road on. A chunk with no
anchor (the countryside) is centred on its box.

Which chunk an AREA TYPE uses where: lib/star/neighbourhood/areaTypes.ts.
"""
RAWS = [
    # a 1930s-50s city suburb of semis and short terraces (the Midlands)
    {"id": "suburb", "bbox": (-1.5080, 52.3870, -1.4990, 52.3935)},
    # a small market town: its high street, terraces and closes behind it (north Buckinghamshire)
    {"id": "town", "bbox": (-0.7060, 52.1515, -0.6985, 52.1560)},
    # farmland and a lane just outside the town: fields, hedgerows, a farm, woods
    {"id": "rural", "bbox": (-0.7230, 52.1380, -0.7080, 52.1480)},
    # a leafy, wealthy commuter village: big detached houses in big gardens, a smart little centre (West Midlands)
    {"id": "leafy", "bbox": (-1.7420, 52.3830, -1.7320, 52.3890)},
]

CHUNKS = [
    {"id": "suburb", "raw": "suburb", "kind": "suburb", "anchor": ("residential",)},
    {"id": "suburb-parade", "raw": "suburb", "kind": "town", "anchor": ("primary", "secondary", "tertiary")},
    {"id": "town", "raw": "town", "kind": "town", "anchor": ("primary", "secondary", "tertiary")},
    {"id": "town-terraces", "raw": "town", "kind": "suburb", "anchor": ("residential",)},
    {"id": "rural", "raw": "rural", "kind": "rural", "anchor": None},
    {"id": "leafy", "raw": "leafy", "kind": "suburb", "anchor": ("residential",)},
    {"id": "leafy-centre", "raw": "leafy", "kind": "town", "anchor": ("primary", "secondary", "tertiary", "unclassified")},
]

# fetch.py reads AREAS (the boxes)
AREAS = RAWS

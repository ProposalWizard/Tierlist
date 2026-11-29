#!/usr/bin/env python3
"""THE NEIGHBOURHOOD BAKER (28 Nov 2026). Offline: never run at game time.

Turns the OSM areas in raw/ (fetch.py) into small chunk files the game reads:
public/star/neighbourhood/<id>.json. One chunk = one place: roads (width by
type), pavements, building footprints (the game raises them into low-poly
houses with pitched roofs), greens and fields, woods, hedges and walls, trees,
street lamps. Coordinates are whole decimetres in a local frame: x east-ish,
z along the chunk's ANCHOR road (the straightest long stretch of the kind the
area names), which starts at (0, 0) and runs along +z. The game lays its own
road on that line.

Things OSM rarely maps here (lamps on side roads, garden trees, the hedges round
fields) are added by seeded rules, the same every bake.

  python3 tools/neighbourhood/bake.py            # bake every area
  python3 tools/neighbourhood/bake.py --preview  # also draw a top-down PNG of each (into preview/)

Budget: each chunk at most 150 KB (checked here and in tests/star/neighbourhood.mts).
Data (c) OpenStreetMap contributors, ODbL 1.0 (see LICENSE.txt).
"""
import gzip, json, math, os, random, sys
import xml.etree.ElementTree as ET

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from areas import RAWS, CHUNKS  # noqa: E402

ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
OUT = os.path.join(ROOT, "public", "star", "neighbourhood")
MAX_BYTES = 150 * 1024

# road kinds the chunk keeps, in this order (the index is what the file stores), with width (m) and pavement (m)
ROAD_KINDS = [
    # name,        width, pavement
    ("primary",      8.0, 2.4),
    ("secondary",    7.5, 2.2),
    ("tertiary",     7.0, 2.0),
    ("residential",  6.0, 1.9),
    ("unclassified", 5.2, 0.0),
    ("service",      3.6, 0.0),
    ("track",        3.0, 0.0),
    ("path",         1.6, 0.0),
]
ROAD_ALIAS = {"trunk": "primary", "primary_link": "primary", "secondary_link": "secondary", "tertiary_link": "tertiary",
              "living_street": "residential", "road": "residential", "footway": "path", "cycleway": "path", "bridleway": "path",
              "pedestrian": "path", "steps": "path"}
# ground areas: name, the tags that make one
AREA_KINDS = ["grass", "park", "pitch", "wood", "farmland", "meadow", "parking", "yard"]
BARRIER_KINDS = ["hedge", "wall", "fence"]
ROOF_GABLE, ROOF_HIP, ROOF_FLAT = 0, 1, 2
# building use (the game's shopfronts on the ground floor, a church's tall roof, a shed)
USE_HOUSE, USE_SHOP, USE_FLATS, USE_SHED, USE_CHURCH, USE_FARM, USE_BIG = range(7)


def area_kind(t):
    lu, le, na, am = t.get("landuse"), t.get("leisure"), t.get("natural"), t.get("amenity")
    if na in ("wood", "scrub") or lu == "forest": return "wood"
    if lu == "farmland": return "farmland"
    if lu == "meadow" or na == "grassland": return "meadow"
    if le == "pitch": return "pitch"
    if le in ("park", "garden", "playground", "common") or lu in ("recreation_ground", "village_green"): return "park"
    if lu == "grass" or lu == "cemetery" or am == "grave_yard": return "grass"
    if am == "parking": return "parking"
    if lu in ("farmyard", "industrial", "commercial", "retail") : return "yard"
    return None


def load(area):
    raw = next(r for r in RAWS if r["id"] == area["raw"])
    with gzip.open(os.path.join(HERE, "raw", f"{raw['id']}.osm.gz")) as f:
        root = ET.parse(f).getroot()
    w, s, e, n = raw["bbox"]
    lat0, lon0 = (s + n) / 2, (w + e) / 2
    kx = 111320 * math.cos(math.radians(lat0)); kz = 110540
    nodes, ntags = {}, {}
    for nd in root.iter("node"):
        i = nd.get("id")
        # east -> +x, north -> -z (three.js, seen from above with x to the right: no mirror)
        nodes[i] = ((float(nd.get("lon")) - lon0) * kx, -(float(nd.get("lat")) - lat0) * kz)
        t = {tg.get("k"): tg.get("v") for tg in nd.iter("tag")}
        if t: ntags[i] = t
    ways = []
    for wy in root.iter("way"):
        refs = [r.get("ref") for r in wy.iter("nd")]
        pts = [nodes[r] for r in refs if r in nodes]
        t = {tg.get("k"): tg.get("v") for tg in wy.iter("tag")}
        if len(pts) >= 2: ways.append((t, pts, refs[0] == refs[-1]))
    half = ((e - w) * kx / 2, (n - s) * kz / 2)
    return nodes, ntags, ways, half


def clip_line(pts, box):
    """The runs of a polyline inside the box, each cut exactly at the edge."""
    x0, z0, x1, z1 = box
    inb = lambda p: x0 <= p[0] <= x1 and z0 <= p[1] <= z1
    def edge(a, b):  # the point where a (inside) -> b (outside) leaves the box
        t = 1.0
        for (v0, v1, lo, hi) in ((a[0], b[0], x0, x1), (a[1], b[1], z0, z1)):
            if v1 < lo: t = min(t, (lo - v0) / (v1 - v0))
            if v1 > hi: t = min(t, (hi - v0) / (v1 - v0))
        return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
    runs, cur = [], []
    for i, p in enumerate(pts):
        if inb(p):
            if not cur and i > 0: cur.append(edge(p, pts[i - 1]))
            cur.append(p)
        elif cur:
            cur.append(edge(pts[i - 1], p)); runs.append(cur); cur = []
    if cur: runs.append(cur)
    return [r for r in runs if len(r) >= 2]


def clip_poly(P, box):
    """Sutherland-Hodgman against the box."""
    x0, z0, x1, z1 = box
    def cut(poly, inside, inter):
        out = []
        for i in range(len(poly)):
            a, b = poly[i - 1], poly[i]
            if inside(b):
                if not inside(a): out.append(inter(a, b))
                out.append(b)
            elif inside(a): out.append(inter(a, b))
        return out
    def lerp_x(v):
        return lambda a, b: (v, a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0]))
    def lerp_z(v):
        return lambda a, b: (a[0] + (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]), v)
    Q = list(P)
    for inside, inter in ((lambda p: p[0] >= x0, lerp_x(x0)), (lambda p: p[0] <= x1, lerp_x(x1)),
                          (lambda p: p[1] >= z0, lerp_z(z0)), (lambda p: p[1] <= z1, lerp_z(z1))):
        if not Q: break
        Q = cut(Q, inside, inter)
    return Q


def heading(a, b):
    return math.atan2(b[0] - a[0], b[1] - a[1])


def straight_runs(pts, max_turn=0.1):
    """Longest run of the polyline whose heading stays within max_turn of its start: (length, start, end, h)."""
    best = (0, None, None, 0)
    for i in range(len(pts) - 1):
        h0 = heading(pts[i], pts[i + 1]); L = 0
        for j in range(i, len(pts) - 1):
            hj = heading(pts[j], pts[j + 1])
            d = (hj - h0 + math.pi) % (2 * math.pi) - math.pi
            if abs(d) > max_turn: break
            L += math.dist(pts[j], pts[j + 1])
            if L > best[0]:
                best = (L, pts[i], pts[j + 1], heading(pts[i], pts[j + 1]))
    return best


def point_seg(p, a, b):
    ax, az = a; bx, bz = b; px, pz = p
    dx, dz = bx - ax, bz - az; L2 = dx * dx + dz * dz
    t = 0 if L2 == 0 else max(0, min(1, ((px - ax) * dx + (pz - az) * dz) / L2))
    return math.hypot(px - (ax + dx * t), pz - (az + dz * t))


def poly_area(r):
    a = 0
    for i in range(len(r)):
        x0, z0 = r[i]; x1, z1 = r[(i + 1) % len(r)]
        a += x0 * z1 - x1 * z0
    return a / 2


def bake(area, preview=False):
    nodes, ntags, ways, half = load(area)
    rnd = random.Random(area["id"])
    roads, builds, areas, barriers, trees, lamps = [], [], [], [], [], []
    for t, pts, closed in ways:
        hw = t.get("highway")
        if hw:
            k = ROAD_ALIAS.get(hw, hw)
            if k in [r[0] for r in ROAD_KINDS] and t.get("area") != "yes":
                roads.append((k, pts, t))
            continue
        if "building" in t and closed and len(pts) >= 4:
            builds.append((t, pts[:-1]))
            continue
        ak = area_kind(t)
        if ak and closed and len(pts) >= 4:
            areas.append((ak, pts[:-1])); continue
        b = t.get("barrier")
        if b in BARRIER_KINDS or b == "retaining_wall" or t.get("natural") == "tree_row":
            barriers.append(("wall" if b == "retaining_wall" else ("hedge" if b is None else b), pts))
    for i, t in ntags.items():
        if t.get("natural") == "tree": trees.append(nodes[i] + (0,))
        if t.get("highway") == "street_lamp": lamps.append(nodes[i])
    # ── keep only what is inside the box (a way that runs out of it is cut at the edge) ──
    box = (-half[0], -half[1], half[0], half[1])
    inb = lambda p: box[0] <= p[0] <= box[2] and box[1] <= p[1] <= box[3]
    roads = [(k, P, t) for k, pts, t in roads for P in clip_line(pts, box)]
    barriers = [(k, P) for k, pts in barriers for P in clip_line(pts, box)]
    builds = [(t, P) for t, P in builds if all(inb(p) for p in P)]
    areas = [(k, Q) for k, P in areas for Q in [clip_poly(P, box)] if len(Q) >= 3]
    trees = [p for p in trees if inb(p)]
    lamps = [p for p in lamps if inb(p)]

    # ── the anchor: the straightest long stretch of the kind this area names ──
    best = (0, None, None, 0, None); anchor_src = None
    for k, pts, t in roads:
        if not area["anchor"] or k not in area["anchor"]: continue
        L, a, b, h = straight_runs(pts)
        # prefer long and near the middle (more of the chunk round it)
        if not a or L < 90: continue
        # houses along it (within 28 m of the stretch) count most: the drive's street should be lined
        lined = sum(1 for t2, P2 in builds if min(point_seg(p, a, b) for p in P2) < 18)
        mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        edge = min(half[0] - abs(mid[0]), half[1] - abs(mid[1]))
        score = min(L, 200) + 6 * lined - 0.15 * math.hypot(*mid) - (0 if edge > 90 else (90 - edge) * 3)
        if best[1] is None or score > best[4]:
            best = (L, a, b, h, score); anchor_src = pts
    L, A, B, H, _ = best
    if A is None:
        if area["anchor"]: raise SystemExit(f"{area['id']}: no straight stretch to anchor on")
        # no anchor (the countryside): the box's middle, facing north-ish (+z = south in the raw frame)
        L, A, B, H = 0, (0.0, 0.0), (0.0, 1.0), 0.0
    # the transform: A -> (0, 0), heading H -> +z (rotate by -H)
    c, s = math.cos(H), math.sin(H)

    def tf(p):
        x, z = p[0] - A[0], p[1] - A[1]
        # rotate a heading h (sin h, cos h) by -H: x' = x cos + z sin ... (a turn about y by -H keeps (sin, cos) form)
        return (x * c - z * s, x * s + z * c)
    # check: B lands on +z
    bx, bz = tf(B)
    assert abs(bx) < 0.5 and bz > 0, (bx, bz)
    if not area["anchor"]: L = 0

    def q(v): return int(round(v * 10))

    def flat(pts): return [q(v) for p in pts for v in tf(p)]

    out = {"v": 1, "id": area["id"], "kind": area["kind"], "credit": "© OpenStreetMap contributors (ODbL)",
           "anchorLen": q(L), "roadKinds": [[r[0], q(r[1]), q(r[2])] for r in ROAD_KINDS],
           "areaKinds": AREA_KINDS, "barrierKinds": BARRIER_KINDS,
           "roads": [], "bldg": [], "areas": [], "barriers": [], "trees": [], "lamps": []}
    kinds = [r[0] for r in ROAD_KINDS]
    road_segs = []  # (a, b, kind) in the chunk frame, for the house rules
    out["anchorRoads"] = []
    for k, pts, t in roads:
        P = [tf(p) for p in pts]
        if pts is anchor_src: out["anchorRoads"].append(len(out["roads"]))
        out["roads"].append([kinds.index(k)] + [q(v) for p in P for v in p])
        if k != "path":
            for i in range(len(P) - 1): road_segs.append((P[i], P[i + 1], k))

    def near_road(p, kinds_ok=None):
        best = (1e9, None)
        for a, b, k in road_segs:
            if kinds_ok and k not in kinds_ok: continue
            d = point_seg(p, a, b)
            if d < best[0]: best = (d, (a, b, k))
        return best

    houses = []
    for t, pts in builds:
        P = [tf(p) for p in pts]
        if poly_area(P) > 0: P = P[::-1]  # one winding for all (clockwise seen from above in x/z)
        A2 = abs(poly_area(P))
        if A2 < 6: continue
        b = t.get("building", "yes")
        lv = t.get("building:levels")
        try: levels = max(1, min(6, int(float(lv))))
        except (TypeError, ValueError): levels = 0
        use = USE_HOUSE
        if b in ("garage", "garages", "shed", "hut", "outbuilding", "carport") or A2 < 22: use = USE_SHED
        elif b in ("church", "chapel") or t.get("amenity") == "place_of_worship": use = USE_CHURCH
        elif b in ("barn", "farm_auxiliary", "stable", "cowshed"): use = USE_FARM
        elif b in ("retail", "commercial", "supermarket", "shop") or t.get("shop") or t.get("amenity") in ("pub", "cafe", "restaurant", "bank", "fast_food", "pharmacy"): use = USE_SHOP
        elif b in ("apartments", "flats"): use = USE_FLATS
        elif b in ("industrial", "warehouse", "school", "office", "public", "civic", "hospital") or A2 > 420: use = USE_BIG
        if not levels:
            levels = {USE_SHED: 1, USE_FARM: 1, USE_CHURCH: 1, USE_BIG: 2, USE_FLATS: 3, USE_SHOP: 2}.get(use, 2)
        # roof: semis, terraces and houses pitched (a ridge along the street); big and odd shapes flat
        d, seg = near_road(P[0])
        roof = ROOF_GABLE
        if use in (USE_BIG, USE_FLATS) and A2 > 260: roof = ROOF_FLAT
        elif use == USE_SHED and A2 < 30: roof = ROOF_FLAT if rnd.random() < 0.6 else ROOF_GABLE
        elif use == USE_HOUSE and b in ("detached", "bungalow") or (use == USE_HOUSE and rnd.random() < 0.25): roof = ROOF_HIP
        rt = t.get("roof:shape")
        if rt == "flat": roof = ROOF_FLAT
        elif rt == "hipped": roof = ROOF_HIP
        elif rt == "gabled": roof = ROOF_GABLE
        ridge = int(round(math.degrees(heading(seg[0], seg[1])))) % 180 if seg else 0
        tint = rnd.randrange(8)
        houses.append((P, use, levels, roof, ridge, tint))
        out["bldg"].append([use, levels, roof, ridge, tint] + [q(v) for p in P for v in p])

    for k, pts in areas:
        out["areas"].append([AREA_KINDS.index(k)] + flat(pts))
    for k, pts in barriers:
        out["barriers"].append([BARRIER_KINDS.index(k if k in BARRIER_KINDS else "hedge")] + flat(pts))

    # ── seeded additions ──
    # street lamps: along every residential / tertiary road, ~30 m apart, alternate sides, unless OSM has lamps near
    lampP = [tf(p) for p in lamps]
    for k, pts, t in roads:
        if k not in ("residential", "tertiary", "secondary", "primary") or area["kind"] == "rural": continue
        P = [tf(p) for p in pts]
        w = dict((r[0], r) for r in ROAD_KINDS)[k]
        acc, side = 12.0, 1
        for i in range(len(P) - 1):
            a, b = P[i], P[i + 1]; L2 = math.dist(a, b)
            if L2 < 1e-3: continue
            ux, uz = (b[0] - a[0]) / L2, (b[1] - a[1]) / L2
            pos = acc
            while pos < L2:
                off = w[1] / 2 + 0.45
                p = (a[0] + ux * pos + uz * off * side, a[1] + uz * pos - ux * off * side)
                if all(math.dist(p, l) > 14 for l in lampP):
                    lampP.append(p)
                side = -side; pos += 30
            acc = pos - L2
    out["lamps"] = [q(v) for p in lampP for v in p]
    # trees: OSM's own, plus one or two in the back of most gardens, along hedgerows, and in woods
    T = [(tf(p[:2]) + (0,)) for p in trees]
    for P, use, levels, roof, ridge, tint in houses:
        if use not in (USE_HOUSE, USE_FARM) or rnd.random() > 0.55: continue
        cx = sum(p[0] for p in P) / len(P); cz = sum(p[1] for p in P) / len(P)
        d, seg = near_road((cx, cz), ("residential", "tertiary", "secondary", "primary", "unclassified"))
        if not seg or d > 40: continue
        a, b, _ = seg
        # away from the road: the back garden, 9-16 m behind the house's middle
        L2 = math.dist(a, b) or 1
        nx, nz = -(b[1] - a[1]) / L2, (b[0] - a[0]) / L2
        if (cx - a[0]) * nx + (cz - a[1]) * nz < 0: nx, nz = -nx, -nz
        back = 9 + rnd.random() * 7
        p = (cx + nx * back + (rnd.random() - 0.5) * 4, cz + nz * back + (rnd.random() - 0.5) * 4)
        T.append(p + (1 if rnd.random() < 0.12 else 0,))
    for k, pts in barriers:
        if k != "hedge": continue
        P = [tf(p) for p in pts]
        for i in range(len(P) - 1):
            L2 = math.dist(P[i], P[i + 1]); n = int(L2 // 26)
            for j in range(n):
                f = (j + rnd.random()) / max(1, n)
                if rnd.random() < 0.6: T.append((P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f, 0))
    # fields with no mapped hedge: a hedge round them (the usual English field), trees now and then along it
    if area["kind"] == "rural":
        for k, pts in areas:
            if k not in ("farmland", "meadow"): continue
            P = [tf(p) for p in pts] + [tf(pts[0])]
            out["barriers"].append([BARRIER_KINDS.index("hedge")] + [q(v) for p in P for v in p])
            for i in range(len(P) - 1):
                L2 = math.dist(P[i], P[i + 1]); n = int(L2 // 32)
                for j in range(n):
                    if rnd.random() < 0.5:
                        f = (j + rnd.random()) / max(1, n)
                        T.append((P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f, 1 if rnd.random() < 0.1 else 0))
    for k, pts in areas:
        if k != "wood": continue
        P = [tf(p) for p in pts]
        xs = [p[0] for p in P]; zs = [p[1] for p in P]
        n = int(min(260, abs(poly_area(P)) / 70))
        tries = 0
        while n > 0 and tries < n * 6:
            tries += 1
            p = (rnd.uniform(min(xs), max(xs)), rnd.uniform(min(zs), max(zs)))
            if inside(p, P): T.append(p + (1 if rnd.random() < 0.25 else 0,)); n -= 1
    # trees in the parks and greens, spread
    for k, pts in areas:
        if k not in ("park", "grass"): continue
        P = [tf(p) for p in pts]
        xs = [p[0] for p in P]; zs = [p[1] for p in P]
        n = int(min(30, abs(poly_area(P)) / 400))
        for _ in range(n * 4):
            if n <= 0: break
            p = (rnd.uniform(min(xs), max(xs)), rnd.uniform(min(zs), max(zs)))
            if inside(p, P): T.append(p + (0,)); n -= 1
    # no tree inside a building or on a road
    def clear(p):
        for P, *_ in houses:
            xs = [v[0] for v in P]; zs = [v[1] for v in P]
            if min(xs) - 1.5 < p[0] < max(xs) + 1.5 and min(zs) - 1.5 < p[1] < max(zs) + 1.5: return False
        for a, b, k in road_segs:
            if point_seg(p[:2], a, b) < dict((r[0], r[1]) for r in ROAD_KINDS)[k] / 2 + 1.2: return False
        return True
    T = [p for p in T if clear(p)]
    out["trees"] = [v for p in T for v in (q(p[0]), q(p[1]), p[2])]
    # bounds (in the chunk frame): the box's corners
    cs = [tf((sx * half[0], sz * half[1])) for sx in (-1, 1) for sz in (-1, 1)]
    allx = [p[0] for p in cs]; allz = [p[1] for p in cs]
    out["bounds"] = [q(min(allx)), q(min(allz)), q(max(allx)), q(max(allz))]
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, f"{area['id']}.json")
    data = json.dumps(out, separators=(",", ":"))
    with open(path, "w") as f: f.write(data)
    size = len(data.encode()); gz = len(gzip.compress(data.encode()))
    print(f"{area['id']:7s} anchor {L:5.0f} m  roads {len(out['roads']):3d}  buildings {len(out['bldg']):4d}  areas {len(out['areas']):3d}"
          f"  hedges/walls {len(out['barriers']):3d}  trees {len(out['trees'])//3:4d}  lamps {len(out['lamps'])//2:3d}  {size/1024:.0f} KB ({gz/1024:.0f} KB gz)")
    if size > MAX_BYTES: raise SystemExit(f"{area['id']}: {size} bytes is over the {MAX_BYTES} budget")
    if preview: draw_preview(out)
    return out


def inside(p, P):
    x, z = p; c = False
    for i in range(len(P)):
        x0, z0 = P[i]; x1, z1 = P[i - 1]
        if (z0 > z) != (z1 > z) and x < (x1 - x0) * (z - z0) / (z1 - z0 + 1e-12) + x0: c = not c
    return c


def draw_preview(ch):
    from PIL import Image, ImageDraw
    x0, z0, x1, z1 = [v / 10 for v in ch["bounds"]]
    S = 2.0; W = int((x1 - x0) * S) + 20; Hh = int((z1 - z0) * S) + 20
    im = Image.new("RGB", (W, Hh), (176, 196, 150)); d = ImageDraw.Draw(im)
    P = lambda a: [((a[i] / 10 - x0) * S + 10, (a[i + 1] / 10 - z0) * S + 10) for i in range(0, len(a) - 1, 2)]
    cols = {"grass": (150, 190, 110), "park": (130, 180, 100), "pitch": (110, 170, 90), "wood": (70, 120, 60), "farmland": (200, 190, 120), "meadow": (170, 200, 120), "parking": (120, 120, 125), "yard": (160, 150, 140)}
    for a in ch["areas"]:
        pts = P(a[1:])
        if len(pts) > 2: d.polygon(pts, fill=cols[ch["areaKinds"][a[0]]])
    for a in ch["barriers"]: d.line(P(a[1:]), fill=(40, 90, 40) if a[0] == 0 else (120, 100, 90), width=2)
    for r in ch["roads"]:
        k = ch["roadKinds"][r[0]]; d.line(P(r[1:]), fill=(70, 70, 75) if k[0] != "path" else (180, 170, 150), width=max(1, int(k[1] / 10 * S)))
    for b in ch["bldg"]:
        pts = P(b[5:])
        d.polygon(pts, fill=[(190, 110, 90), (200, 80, 160), (150, 150, 200), (160, 140, 120), (220, 220, 200), (180, 120, 60), (140, 140, 150)][b[0]], outline=(60, 40, 30))
    t = ch["trees"]
    for i in range(0, len(t), 3):
        x, z = (t[i] / 10 - x0) * S + 10, (t[i + 1] / 10 - z0) * S + 10; d.ellipse((x - 3, z - 3, x + 3, z + 3), fill=(30, 90, 30))
    l = ch["lamps"]
    for i in range(0, len(l), 2):
        x, z = (l[i] / 10 - x0) * S + 10, (l[i + 1] / 10 - z0) * S + 10; d.rectangle((x - 1, z - 1, x + 1, z + 1), fill=(255, 230, 0))
    # the anchor line
    a = ch["anchorLen"] / 10
    d.line([((0 - x0) * S + 10, (0 - z0) * S + 10), ((0 - x0) * S + 10, (a - z0) * S + 10)], fill=(255, 0, 0), width=2)
    os.makedirs(os.path.join(HERE, "preview"), exist_ok=True)
    im.save(os.path.join(HERE, "preview", f"{ch['id']}.png"))


if __name__ == "__main__":
    only = [a for a in sys.argv[1:] if not a.startswith("--")]
    for a in CHUNKS:
        if not only or a["id"] in only:
            bake(a, "--preview" in sys.argv)

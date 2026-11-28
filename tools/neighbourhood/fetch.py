#!/usr/bin/env python3
"""Fetch the OSM areas the neighbourhood chunks are baked from (offline, run by hand).

Overpass (overpass-api.de) is the usual way in, but the cloud sessions' network
refuses it (28 Nov 2026: the tunnel closes on overpass-api.de, its mirror
lz4.overpass-api.de and download.geofabrik.de). The main OSM API's /map call (one
small box per area) does reach, so this uses that. Each area is ONE request,
saved gzipped in raw/ and never fetched again unless --refresh. Keep it to a
handful of requests: the API is for editing, not bulk download
(https://operations.osmfoundation.org/policies/api/).

  python3 tools/neighbourhood/fetch.py            # fetch any area not in raw/
  python3 tools/neighbourhood/fetch.py --refresh  # fetch them all again

Data (c) OpenStreetMap contributors, ODbL 1.0 (see LICENSE.txt).
"""
import gzip, os, sys, time, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from areas import AREAS  # noqa: E402

UA = "neighbourhood-baker/1.0 (offline, a few small requests)"


def fetch(area, refresh=False):
    out = os.path.join(HERE, "raw", f"{area['id']}.osm.gz")
    if os.path.exists(out) and not refresh:
        return out
    os.makedirs(os.path.dirname(out), exist_ok=True)
    w, s, e, n = area["bbox"]
    url = f"https://api.openstreetmap.org/api/0.6/map?bbox={w},{s},{e},{n}"
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=90) as r:
        data = r.read()
    with gzip.open(out, "wb") as f:
        f.write(data)
    print(f"{area['id']}: {len(data)//1024} KB raw -> {os.path.getsize(out)//1024} KB gz")
    time.sleep(2)
    return out


if __name__ == "__main__":
    for a in AREAS:
        fetch(a, "--refresh" in sys.argv)

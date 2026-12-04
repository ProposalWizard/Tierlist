#!/usr/bin/env python3
"""
Second photo source for the accessory study: an Apify Google-Images run's results (hooli/google-images-scraper;
api.apify.com is reached through the session's proxy, which adds the key). Start a run with, for example:

    curl -X POST "https://api.apify.com/v2/acts/hooli~google-images-scraper/runs?maxTotalChargeUsd=1.25" \
         -H "Content-Type: application/json" \
         -d '{"queries":["woman wearing beanie hat portrait"],"maxResultsPerQuery":50}'

then fetch its pictures (the full picture; its Google thumbnail when the full one is refused):

    python3 -I tools/accessory-study/apify_fetch.py RUN_ID OUT_DIR

The query decides the category and the label (QMAP below). Photos are for measuring only: OUT_DIR is outside
the repo. About $0.0029-0.0035 a picture (Dec 2026).
"""
import hashlib
import json
import os
import sys
import urllib.request

QMAP = [  # (words in the query, category, sex)
    ("baseball cap", "cap"), ("beanie", "beanie"), ("sunglasses", "glasses"), ("glasses", "glasses"),
    ("headphones", "headphones"), ("helmet", "helmet"),
]
UA = "accessory-study/0.1 (research script)"


def get(u):
    req = urllib.request.Request(u, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def main():
    run, out = sys.argv[1], sys.argv[2]
    items = json.loads(get(f"https://api.apify.com/v2/actor-runs/{run}/dataset/items?clean=1"))
    n = 0
    for it in items:
        q = it.get("query", "").lower()
        cat = next((c for w, c in QMAP if w in q), None)
        sex = "f" if ("woman" in q or "girl" in q) else "m"
        if not cat:
            continue
        d = os.path.join(out, cat, sex)
        os.makedirs(d, exist_ok=True)
        fn = os.path.join(d, "g" + hashlib.sha1((it.get("imageUrl") or "").encode()).hexdigest()[:15] + ".jpg")
        if os.path.exists(fn):
            continue
        data = None
        for u in (it.get("imageUrl"), it.get("thumbnailUrl")):
            if not u or not u.startswith("https://"):
                continue
            try:
                data = get(u)
                if len(data) > 6000 and (data[:3] == b"\xff\xd8\xff" or data[:4] == b"\x89PNG" or data[8:12] == b"WEBP"):
                    break
                data = None
            except Exception:
                data = None
        if not data:
            continue
        open(fn, "wb").write(data)
        with open(os.path.join(out, cat, "meta.jsonl"), "a") as m:
            m.write(json.dumps({"file": os.path.relpath(fn, os.path.join(out, cat)), "sex": sex, "q": q,
                                "url": it.get("imageUrl"), "landing": it.get("contentUrl"), "origin": it.get("origin")}) + "\n")
        n += 1
    print("fetched", n)


if __name__ == "__main__":
    main()

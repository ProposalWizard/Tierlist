#!/usr/bin/env python3
"""
Collect photos for the accessory photo study (docs/plans/ACCESSORY_FIT.md, "Photo study").

Photos are for MEASURING ONLY. They go to an outside folder (the session scratchpad), never the repo.
Source: the Openverse API (api.openverse.org, anonymous; openly licensed photos, mostly Flickr and Wikimedia).
Each category has men's and women's searches; the search word (man / woman) is the photo's label.

    python3 -I tools/accessory-study/collect.py OUT_DIR [category ...]   # e.g. cap beanie glasses headphones helmet

Writes OUT_DIR/<category>/<sex>/<id>.jpg and OUT_DIR/<category>/meta.jsonl (id, sex, title, url, licence, creator).
"""
import hashlib
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

UA = "accessory-study/0.1 (research script)"
QUERIES = {
    "cap": {
        "m": ["man wearing baseball cap", "man in baseball cap portrait", "guy baseball cap", "baseball cap portrait man",
              "man cap face", "boy baseball cap", "baseball cap selfie", "man snapback cap", "baseball player cap portrait"],
        "f": ["woman wearing baseball cap", "girl baseball cap portrait", "woman baseball cap ponytail", "woman in cap portrait",
              "girl in cap", "woman cap selfie", "woman baseball hat"],
    },
    "beanie": {
        "m": ["man wearing beanie", "man beanie portrait", "guy beanie hat", "man woolly hat", "man knit hat portrait", "beanie selfie"],
        "f": ["woman wearing beanie", "girl beanie portrait", "woman knit hat portrait", "woman woolly hat"],
    },
    "glasses": {
        "m": ["man wearing sunglasses portrait", "man in sunglasses", "man glasses portrait", "guy sunglasses face", "man spectacles portrait"],
        "f": ["woman wearing sunglasses portrait", "woman in sunglasses", "woman glasses portrait", "girl sunglasses face"],
    },
    "headphones": {
        "m": ["man wearing headphones", "man headphones portrait", "guy headphones", "dj headphones man"],
        "f": ["woman wearing headphones", "woman headphones portrait", "girl headphones"],
    },
    "helmet": {
        "m": ["kart driver helmet", "racing driver helmet portrait", "man motorcycle helmet open visor", "racing helmet face"],
        "f": ["woman racing driver helmet", "woman motorcycle helmet portrait", "girl kart helmet"],
    },
}


def get(url, tries=6):
    for k in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=40) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code == 429:
                time.sleep(4 + 6 * k)
                continue
            raise
        except Exception:
            time.sleep(2 + 2 * k)
    raise RuntimeError(f"gave up: {url}")


def main():
    out = sys.argv[1]
    cats = sys.argv[2:] or list(QUERIES)
    for cat in cats:
        cdir = os.path.join(out, cat)
        os.makedirs(cdir, exist_ok=True)
        metaf = os.path.join(cdir, "meta.jsonl")
        seen = set()
        if os.path.exists(metaf):
            for ln in open(metaf):
                seen.add(json.loads(ln)["id"])
        meta = open(metaf, "a")
        for sex, qs in QUERIES[cat].items():
            os.makedirs(os.path.join(cdir, sex), exist_ok=True)
            for q in qs:
                for page in (1, 2):
                    api = "https://api.openverse.org/v1/images/?" + urllib.parse.urlencode(
                        {"q": q, "page_size": 20, "page": page, "category": "photograph"})
                    try:
                        res = json.loads(get(api))["results"]
                    except Exception as e:
                        print("  search failed", q, page, e, flush=True)
                        continue
                    got = 0
                    for r in res:
                        if r["id"] in seen:
                            continue
                        seen.add(r["id"])
                        u = r.get("url") or ""
                        if not u.startswith("https://"):
                            continue
                        fn = os.path.join(cdir, sex, hashlib.sha1(r["id"].encode()).hexdigest()[:16] + ".jpg")
                        try:
                            data = get(u, tries=2)
                        except Exception:
                            continue
                        if len(data) < 8000 or (data[:3] != b"\xff\xd8\xff" and data[:8] != b"\x89PNG\r\n\x1a\n"):
                            continue
                        open(fn, "wb").write(data)
                        meta.write(json.dumps({"id": r["id"], "file": os.path.relpath(fn, cdir), "sex": sex, "q": q,
                                               "title": r.get("title"), "url": u, "landing": r.get("foreign_landing_url"),
                                               "license": r.get("license"), "creator": r.get("creator"),
                                               "source": r.get("source")}) + "\n")
                        meta.flush()
                        got += 1
                    print(f"{cat}/{sex} '{q}' p{page}: +{got}", flush=True)
                    time.sleep(1.0)
        meta.close()


if __name__ == "__main__":
    main()

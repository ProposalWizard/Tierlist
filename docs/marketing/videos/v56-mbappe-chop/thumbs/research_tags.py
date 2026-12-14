#!/usr/bin/env python3
"""Page 0 of the v56 thumbnail lab: 80 real YouTube results for the Mbappe chop niche, tagged BY EYE (14 Dec 2026).

Data: .recordings/thumbs/v56-mbappe-chop/niche/niche.json (yt_niche.py, 22 queries x 20 results, Apify), ranked by views
a day; the first 80 were put on 4 contact sheets and tagged here. Off-niche results (faceless-channel how-tos, NFL,
basketball, FC24, club highlights, press conferences) are tagged "off" and left out of the counts.

    python3 research_tags.py          prints the counts (medians, not averages) and writes counts.json next to this file

Tag = (kind, words, face, extra)
  kind   frame (real match frame) | photo (real photo cut-out on a made ground) | presenter (a creator's own face)
         | two (two famous faces) | drawn (illustration / icons) | off
  words  number of words on the thumbnail (labels on a diagram count as 0)
  face   huge (>40% of height) | big | small | none
  extra  set of: ring (circle or arrow on the picture), q (question), num (a number), dark (near-black ground)
"""
import json, os, statistics as st

T = {
 0: ("drawn", 0, "none", ""), 1: ("presenter", 4, "big", ""), 2: ("photo", 4, "small", "dark"),
 3: ("two", 2, "huge", "dark"), 4: ("frame", 0, "small", ""), 5: ("photo", 3, "huge", ""), 6: ("frame", 0, "small", ""),
 7: ("off", 0, "", ""), 8: ("off", 0, "", ""), 9: ("frame", 0, "small", ""), 10: ("off", 0, "", ""),
 11: ("presenter", 4, "big", ""), 12: ("off", 0, "", ""), 13: ("off", 0, "", ""), 14: ("presenter", 3, "small", "num"),
 15: ("frame", 0, "none", ""), 16: ("drawn", 0, "none", ""), 17: ("frame", 0, "big", ""), 18: ("two", 2, "big", "ring"),
 19: ("frame", 0, "small", ""), 20: ("off", 0, "", ""), 21: ("off", 0, "", ""), 22: ("frame", 4, "small", ""),
 23: ("two", 2, "big", ""), 24: ("frame", 0, "none", ""), 25: ("presenter", 3, "small", "num"), 26: ("two", 4, "big", "q"),
 27: ("photo", 1, "big", ""), 28: ("off", 0, "", ""), 29: ("off", 0, "", ""), 30: ("off", 0, "", ""),
 31: ("photo", 2, "big", "dark"), 32: ("frame", 5, "small", ""), 33: ("frame", 0, "small", ""), 34: ("frame", 2, "small", "ring"),
 35: ("presenter", 4, "small", "ring"), 36: ("frame", 0, "small", ""), 37: ("drawn", 0, "none", ""), 38: ("off", 0, "", ""),
 39: ("frame", 0, "small", ""), 40: ("drawn", 2, "huge", "q"), 41: ("frame", 1, "small", ""), 42: ("presenter", 3, "small", "num"),
 43: ("presenter", 2, "small", ""), 44: ("off", 0, "", ""), 45: ("off", 0, "", ""), 46: ("off", 0, "", ""),
 47: ("frame", 0, "small", ""), 48: ("photo", 0, "big", ""), 49: ("off", 0, "", ""), 50: ("frame", 4, "small", "ring"),
 51: ("off", 0, "", ""), 52: ("frame", 0, "small", ""), 53: ("presenter", 2, "big", "ring"), 54: ("presenter", 1, "small", "ring q"),
 55: ("presenter", 4, "none", "ring num"), 56: ("off", 0, "", ""), 57: ("frame", 0, "none", ""), 58: ("presenter", 0, "small", ""),
 59: ("off", 0, "", ""), 60: ("presenter", 3, "small", "num"), 61: ("two", 0, "huge", ""), 62: ("presenter", 3, "none", "num"),
 63: ("frame", 0, "none", ""), 64: ("photo", 3, "big", "ring q"), 65: ("two", 1, "big", ""), 66: ("off", 0, "", ""),
 67: ("drawn", 0, "none", "dark"), 68: ("presenter", 2, "small", "num"), 69: ("presenter", 2, "big", "ring"),
 70: ("presenter", 5, "none", "ring"), 71: ("presenter", 4, "none", "ring num"), 72: ("frame", 0, "none", ""),
 73: ("presenter", 3, "none", "num"), 74: ("frame", 0, "none", ""), 75: ("presenter", 3, "small", "num"),
 76: ("off", 0, "", ""), 77: ("frame", 0, "none", ""), 78: ("frame", 1, "small", ""), 79: ("off", 0, "", ""),
}
# The faceless / AI-voiced explainer channels in this exact niche (no presenter face, a voice over 3D, drawings or footage).
FACELESS = {"Football Elevation", "RA Explained", "BEYOND THE NINETY", "Number 9", "The Football Story",
            "The Pressing Question", "Godtierfootball", "Football Larper"}

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "../../../../.."))
SRC = os.path.join(REPO, ".recordings/thumbs/v56-mbappe-chop/niche/niche.json")


def ranked():
    v = [x for x in json.load(open(SRC))["videos"]
         if os.path.exists(os.path.join(os.path.dirname(SRC), "img", x["id"] + ".jpg"))]
    return v[:80]


def med(xs):
    xs = [x for x in xs if x is not None]
    return round(st.median(xs), 2) if xs else None


def group(rows, key):
    out = {}
    for r in rows:
        out.setdefault(key(r), []).append(r)
    return {k: {"n": len(g), "views": med([r["views"] for r in g]), "per_day": med([r["vpd"] for r in g]),
                "x_subs": med([r["vps"] for r in g if r["subs"] and r["subs"] >= 1000])} for k, g in sorted(out.items())}


def main():
    rows = []
    for i, v in enumerate(ranked()):
        k, w, f, ex = T[i]
        if k == "off":
            continue
        rows.append(dict(v, n=i, kind=k, words=w, face=f, extra=ex.split(), faceless=v["channel"] in FACELESS))
    res = {
        "n": len(rows),
        "kind": group(rows, lambda r: r["kind"]),
        "words": group(rows, lambda r: "0" if r["words"] == 0 else "1-3" if r["words"] <= 3 else "4+"),
        "face": group(rows, lambda r: r["face"]),
        "ring_or_arrow": group(rows, lambda r: "ring" in r["extra"]),
        "question": group(rows, lambda r: "q" in r["extra"]),
        "number": group(rows, lambda r: "num" in r["extra"]),
        "dark_ground": group(rows, lambda r: "dark" in r["extra"]),
        "faceless_channel": group(rows, lambda r: r["faceless"]),
        "best_x_subs": [(r["n"], r["channel"], r["title"][:60], r["views"], r["vps"]) for r in
                        sorted([r for r in rows if r["vps"] and r["subs"] >= 1000], key=lambda r: -r["vps"])[:10]],
    }
    json.dump(res, open(os.path.join(HERE, "counts.json"), "w"), indent=1, ensure_ascii=False)
    for k, v in res.items():
        print(k, json.dumps(v, ensure_ascii=False) if not isinstance(v, dict) else "")
        if isinstance(v, dict):
            for a, b in v.items():
                print("   ", a, b)


if __name__ == "__main__":
    main()

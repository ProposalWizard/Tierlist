#!/usr/bin/env python3
"""Group a video's niche research into the pools the thumbnail lab uses (thumbnail-lab skill, step 2-3).

    python3 thumb_niche_groups.py <slug> <groups spec json>

Spec: {"topic": ["word", ...]            a title with one of these words is in the niche (lower case, no accents)
       "off": ["word", ...]              never (music, gaming, reaction streams)
       "format": ["word", ...]           the same FORMAT outside football (flop, ankle breaker, explained science)
       "borrow": {"slug": "...", "queries": ["...", ...]}   optional: add another video's pulled results for these
                                          searches (when our own pull was cut short), marked "borrowed"}
Adds to .recordings/thumbs/<slug>/niche/groups.json (other keys kept):
  niche     on-topic videos, best views a day first
  format    the same format outside football
  outliers  on-topic or format, channels with 300+ subs, best views per subscriber first
and prints the sizes, medians and the "under 30 days" share for each group. Never prints the Apify token.
"""
import json, os, shutil, statistics as st, sys, unicodedata

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../.."))


def plain(s):
    return "".join(c for c in unicodedata.normalize("NFKD", s.lower()) if not unicodedata.combining(c))


def main():
    slug, spec = sys.argv[1], json.load(open(sys.argv[2]))
    base = f"{REPO}/.recordings/thumbs/{slug}/niche"
    data = json.load(open(f"{base}/niche.json"))
    vids = {v["id"]: v for v in data["videos"]}
    b = spec.get("borrow")
    if b:
        ob = f"{REPO}/.recordings/thumbs/{b['slug']}/niche"
        got = 0
        for v in json.load(open(f"{ob}/niche.json"))["videos"]:
            qs = v.get("queries") or [v.get("query")]
            if v["id"] not in vids and any(q in b["queries"] for q in qs if q):
                v = dict(v, borrowed=b["slug"])
                vids[v["id"]] = v
                src = f"{ob}/img/{v['id']}.jpg"
                if os.path.exists(src) and not os.path.exists(f"{base}/img/{v['id']}.jpg"):
                    shutil.copy(src, f"{base}/img/{v['id']}.jpg")
                got += 1
        data["videos"] = list(vids.values())
        data["borrowed"] = {"from": b["slug"], "queries": b["queries"], "videos": got}
        json.dump(data, open(f"{base}/niche.json", "w"), indent=1, ensure_ascii=False)
        print(f"borrowed {got} videos from {b['slug']}")

    def has(v, words):
        t = plain(v["title"] + " " + v.get("channel", ""))
        return any(w in t for w in words)

    off = spec.get("off", [])
    ok = [v for v in vids.values() if not has(v, off) and os.path.exists(f"{base}/img/{v['id']}.jpg")]
    niche = sorted([v for v in ok if has(v, spec["topic"])], key=lambda v: -v["vpd"])
    fmt = sorted([v for v in ok if v not in niche and has(v, spec.get("format", []))], key=lambda v: -v["vpd"])
    outl = sorted([v for v in niche + fmt if (v.get("subs") or 0) >= 300 and v.get("vps")], key=lambda v: -v["vps"])
    G = json.load(open(f"{base}/groups.json")) if os.path.exists(f"{base}/groups.json") else {}
    G.update({"niche": [v["id"] for v in niche], "format": [v["id"] for v in fmt], "outliers": [v["id"] for v in outl]})
    json.dump(G, open(f"{base}/groups.json", "w"), indent=1)          # other groups in the file are kept
    print(f"{len(vids)} videos in total")
    for k, L in (("niche", niche), ("format", fmt), ("outliers", outl)):
        if L:
            print(f"{k:9s} {len(L):4d} videos  median views {st.median(v['views'] for v in L):>11,.0f}  "
                  f"median views/day {st.median(v['vpd'] for v in L):>8,.0f}  under 30 days {sum(v['age_days'] < 30 for v in L)}")


if __name__ == "__main__":
    main()

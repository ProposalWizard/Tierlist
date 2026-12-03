#!/usr/bin/env python3
"""
The accessory photo study's tables: real photos (men, women) against our renders, measure by measure.

    python3 -I tools/accessory-study/summarise.py REAL.jsonl OURS.jsonl [OURS_AFTER.jsonl] [--drop DROP.txt] [--json OUT.json]

REAL.jsonl / OURS.jsonl come from measure.py. DROP.txt: what the eye check found on the contact sheet, one photo per line, by the start of its file name (the
sheet prints the first 10 letters): "name" throws it out (a bucket hat, a cap worn backwards, the mask on the
wrong thing); "name men" / "name women" corrects its label (the search word was wrong).
For each measure: the median and the spread (10th to 90th percentile, and the middle half) of the photos, men and
women apart, and ours. A measure of ours whose median is outside the photos' 10-90 spread is flagged "OUT".
"""
import json
import os
import sys

import statistics as st

ORDER = ["edgeAboveBrow", "foreheadCover", "topAboveVertex", "heightOverBrow", "widthToFace", "earCover", "peakLength",
         "peakDown", "peakRootAboveBrow", "hairLong", "lensMidToEye", "bridgeToEye", "lensTopToBrow", "lensHeight",
         "onHead", "aroundNeck", "cupMidY", "cupOut", "bandAboveVertex", "openingTopAboveBrow"]


def pct(v, p):
    v = sorted(v)
    if not v:
        return None
    k = (len(v) - 1) * p
    f = int(k)
    c = min(f + 1, len(v) - 1)
    return v[f] + (v[c] - v[f]) * (k - f)


def load(path, drop, relabel=None):
    rows = []
    for ln in open(path):
        r = json.loads(ln)
        b = os.path.basename(r["file"])
        if "m" not in r or any(b.startswith(d) for d in drop):
            continue
        for k, v in (relabel or {}).items():
            if b.startswith(k):
                r["label"] = v
        rows.append(r)
    return rows


def stats(rows, key):
    v = [float(r["m"][key]) for r in rows if r["m"].get(key) is not None]
    if not v:
        return None
    return {"n": len(v), "med": st.median(v), "p10": pct(v, 0.1), "p25": pct(v, 0.25), "p75": pct(v, 0.75), "p90": pct(v, 0.9)}


def main():
    a = sys.argv[1:]
    drop, relabel, jout = set(), {}, None
    if "--drop" in a:
        k = a.index("--drop")
        for x in open(a[k + 1]):
            w = x.split()
            if len(w) == 1:
                drop.add(w[0])
            elif len(w) == 2:
                relabel[w[0]] = w[1]
        a = a[:k] + a[k + 2:]
    if "--json" in a:
        k = a.index("--json"); jout = a[k + 1]; a = a[:k] + a[k + 2:]
    real = load(a[0], drop, relabel)
    ours = [load(p, set()) for p in a[1:]]
    men = [r for r in real if r["label"] == "men"]
    women = [r for r in real if r["label"] == "women"]
    keys = [k for k in ORDER if any(k in r["m"] for r in real)]
    res = {"counts": {"men": len(men), "women": len(women), "ours": [len(o) for o in ours]}, "measures": {}}
    print(f"photos kept: men {len(men)}, women {len(women)}; renders: {', '.join(str(len(o)) for o in ours)}")
    hdr = f"{'measure':20s} {'men med [p10..p90]':28s} {'women med [p10..p90]':28s} " + " ".join(f"{'ours' + str(i):18s}" for i in range(len(ours)))
    print(hdr)
    for k in keys:
        sm, sw = stats(men, k), stats(women, k)
        allr = stats(men + women, k)
        so = [stats(o, k) for o in ours]
        f = lambda s: f"{s['med']:+.2f} [{s['p10']:+.2f}..{s['p90']:+.2f}] n{s['n']}" if s else "-"
        flags = []
        for s in so:
            if not s or not allr:
                flags.append("-")
                continue
            out = s["med"] < allr["p10"] or s["med"] > allr["p90"]
            flags.append(f"{s['med']:+.2f}{' OUT' if out else ''}")
        print(f"{k:20s} {f(sm):28s} {f(sw):28s} " + " ".join(f"{x:18s}" for x in flags))
        res["measures"][k] = {"men": sm, "women": sw, "all": allr, "ours": so}
    if jout:
        json.dump(res, open(jout, "w"), indent=1)


if __name__ == "__main__":
    main()

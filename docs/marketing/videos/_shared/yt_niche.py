#!/usr/bin/env python3
"""NICHE RESEARCH for a video's thumbnails and title: search YouTube for the niche through Apify, rank what wins,
download the thumbnails (Harry, 14 Dec 2026: "you used the same two thumbnails for research every time and never
changed your parameters"). Read THUMBNAIL_RESEARCH.md next to this file first.

    python3 yt_niche.py <video folder> [--per 20] [--refresh]

Reads   <video folder>/niche-queries.json   {"slug": "...", "queries": ["...", ...], "must": ["word", ...] (optional:
        keep only videos whose title has one of these words), "drop": ["word", ...] (optional)}
Writes  .recordings/thumbs/<slug>/niche/niche.json   every video: title, channel, subs, views, age_days, vpd
        (views per day), vps (views per subscriber), duration, url, thumb, query
        .recordings/thumbs/<slug>/niche/img/<id>.jpg  the thumbnails (never in git)
        .recordings/thumbs/<slug>/niche/raw/<n>.json  the raw Apify answer per query (cached; --refresh re-runs)
Cost: Apify streamers/youtube-scraper, about $0.005 a result (20 queries x 20 = about $2). The token is read from
APIFY_TOKEN and never printed.
"""
import concurrent.futures as cf, datetime as dt, json, os, re, sys, urllib.request

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../.."))
ACT = "https://api.apify.com/v2/acts/streamers~youtube-scraper/run-sync-get-dataset-items?token={}&timeout=280"


def search(q, per):
    body = {"searchQueries": [q], "maxResults": per, "maxResultsShorts": 0, "maxResultStreams": 0}
    req = urllib.request.Request(ACT.format(os.environ["APIFY_TOKEN"]), json.dumps(body).encode(), {"Content-Type": "application/json"})
    d = json.load(urllib.request.urlopen(req, timeout=320))
    if isinstance(d, dict):
        raise RuntimeError(str(d)[:200])
    return d


def secs(s):
    p = [int(x) for x in (s or "0").split(":") if x.isdigit()]
    n = 0
    for x in p:
        n = n * 60 + x
    return n


def main():
    folder = sys.argv[1].rstrip("/")
    per = int(sys.argv[sys.argv.index("--per") + 1]) if "--per" in sys.argv else 20
    cfg = json.load(open(os.path.join(folder, "niche-queries.json")))
    base = os.path.join(REPO, ".recordings/thumbs", cfg["slug"], "niche")
    os.makedirs(base + "/raw", exist_ok=True); os.makedirs(base + "/img", exist_ok=True)

    def one(i_q):
        i, q = i_q
        p = f"{base}/raw/{i:02d}.json"
        if os.path.exists(p) and "--refresh" not in sys.argv:
            return q, json.load(open(p))
        try:
            d = search(q, per)
        except Exception as e:  # noqa: BLE001
            print("FAIL", q, type(e).__name__, flush=True)
            return q, []
        json.dump(d, open(p, "w"))
        print(f"{len(d):3d}  {q}", flush=True)
        return q, d

    now = dt.datetime.now(dt.timezone.utc)
    vids = {}
    with cf.ThreadPoolExecutor(6) as ex:
        for q, d in ex.map(one, enumerate(cfg["queries"])):
            for x in d:
                if x.get("type") != "video" or not x.get("id") or not x.get("viewCount"):
                    continue
                if x["id"] in vids:
                    vids[x["id"]]["queries"].append(q); continue
                t = x.get("title") or ""
                try:
                    age = max(1.0, (now - dt.datetime.fromisoformat(x["date"].replace("Z", "+00:00"))).total_seconds() / 86400)
                except Exception:  # noqa: BLE001
                    continue
                subs = x.get("numberOfSubscribers") or 0
                vids[x["id"]] = {"id": x["id"], "title": t, "channel": x.get("channelName"), "channel_url": x.get("channelUrl"),
                                 "subs": subs, "views": x["viewCount"], "age_days": round(age, 1), "vpd": round(x["viewCount"] / age, 1),
                                 "vps": round(x["viewCount"] / subs, 2) if subs else None, "duration": x.get("duration"),
                                 "secs": secs(x.get("duration")), "url": x["url"], "thumb": x.get("thumbnailUrl"),
                                 "date": x["date"][:10], "queries": [q]}
    must = [w.lower() for w in cfg.get("must", [])]
    drop = [w.lower() for w in cfg.get("drop", [])]
    keep = [v for v in vids.values() if (not must or any(w in v["title"].lower() for w in must))
            and not any(w in v["title"].lower() for w in drop) and v["secs"] >= cfg.get("min_secs", 120)]
    keep.sort(key=lambda v: -v["vpd"])

    def dl(v):
        out = f"{base}/img/{v['id']}.jpg"
        if os.path.exists(out):
            return
        for k in ("maxresdefault", "sddefault", "hqdefault"):
            try:
                b = urllib.request.urlopen(f"https://i.ytimg.com/vi/{v['id']}/{k}.jpg", timeout=30).read()
                if len(b) > 3000:
                    open(out, "wb").write(b); return
            except Exception:  # noqa: BLE001
                pass
    with cf.ThreadPoolExecutor(12) as ex:
        list(ex.map(dl, keep))
    json.dump({"queries": cfg["queries"], "made": now.isoformat()[:16], "videos": keep}, open(f"{base}/niche.json", "w"), indent=1)
    print(f"{len(vids)} unique videos, {len(keep)} kept after filters -> {base}/niche.json")
    for v in keep[:30]:
        print(f"{v['vpd']:>9.0f}/day {v['views']:>10,} {str(v['vps'] or '-'):>7}x  {v['channel'][:22]:22} {v['title'][:70]}")


if __name__ == "__main__":
    main()

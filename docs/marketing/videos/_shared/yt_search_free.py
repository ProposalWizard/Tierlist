#!/usr/bin/env python3
"""FREE YouTube search research (Harry, 15 Dec 2026: "there has to be a better way then apify for youtube searches").
Reads YouTube's own search page (no API key, no Apify, no cost). About 1-2 s a search, 20 searches at once.

    python3 yt_search_free.py <queries.json> <out.json> [--pages 2]

queries.json  {"queries": ["...", ...]}  (or {"groups": {"name": ["q", ...], ...}})
out.json      every video once: title, channel, views, age (YouTube's words, "2 years ago"), age_days (rough),
              vpd (views a day, rough), length, url, queries it came from, group.
Each query runs twice: normal order, and "uploaded this year" (so new videos are seen too).
Limits: no subscriber count and no exact date (YouTube's search page does not show them). If YouTube starts
refusing, slow down (fewer at once); never use cookies or logins here.
"""
import concurrent.futures as cf, json, re, sys, time, urllib.parse, urllib.request

UA = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
      "Accept-Language": "en-GB,en;q=0.9"}
THIS_YEAR = "EgIIBQ%3D%3D"


def fetch(q, sp=None):
    url = "https://www.youtube.com/results?search_query=" + urllib.parse.quote(q) + ("&sp=" + sp if sp else "")
    html = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30).read().decode("utf8", "ignore")
    m = re.search(r"var ytInitialData = (\{.*?\});</script>", html)
    if not m:
        return []
    out = []

    def walk(o):
        if isinstance(o, dict):
            if "videoRenderer" in o:
                out.append(o["videoRenderer"])
            for v in o.values():
                walk(v)
        elif isinstance(o, list):
            for v in o:
                walk(v)
    walk(json.loads(m.group(1)))
    return out


def txt(o):
    if not o:
        return ""
    if "simpleText" in o:
        return o["simpleText"]
    return "".join(r.get("text", "") for r in o.get("runs", []))


def age_days(s):
    m = re.search(r"(\d+)\s*(sec|min|hour|hr|day|week|wk|month|mo|year|yr)", s or "")
    if not m:
        return None
    n, u = int(m.group(1)), m.group(2)
    mult = {"sec": 0, "min": 0, "hour": 0, "hr": 0, "day": 1, "week": 7, "wk": 7, "month": 30, "mo": 30, "year": 365, "yr": 365}[u]
    return max(1, n * mult)


def views(s):
    d = re.sub(r"[^\d]", "", (s or "").split(" ")[0])
    return int(d) if d else 0


def main():
    cfg = json.load(open(sys.argv[1]))
    jobs = []
    for g, qs in (cfg.get("groups") or {"all": cfg.get("queries", [])}).items():
        for q in qs:
            jobs += [(g, q, None), (g, q, THIS_YEAR)]
    vids = {}

    def one(job):
        g, q, sp = job
        for tryn in range(3):
            try:
                return job, fetch(q, sp)
            except Exception as e:  # noqa: BLE001
                time.sleep(2 + tryn * 3)
        return job, []

    with cf.ThreadPoolExecutor(8) as ex:
        for (g, q, sp), rs in ex.map(one, jobs):
            print(f"{len(rs):3d}  {'NEW ' if sp else '    '}{q}", flush=True)
            for r in rs:
                vid = r.get("videoId")
                v = vids.setdefault(vid, {
                    "title": txt(r.get("title")), "channel": txt(r.get("ownerText")),
                    "views": views(txt(r.get("viewCountText"))), "age": txt(r.get("publishedTimeText")),
                    "length": txt(r.get("lengthText")), "url": "https://youtu.be/" + vid, "queries": [], "group": g})
                v["age_days"] = age_days(v["age"])
                v["vpd"] = round(v["views"] / v["age_days"]) if v["age_days"] else None
                if q not in v["queries"]:
                    v["queries"].append(q)
    rows = sorted(vids.values(), key=lambda v: -v["views"])
    json.dump(rows, open(sys.argv[2], "w"), indent=1, ensure_ascii=False)
    print(len(rows), "videos ->", sys.argv[2])


if __name__ == "__main__":
    main()

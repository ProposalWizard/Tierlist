"""Find X (Twitter) videos of a match moment through Apify (Harry, 12 Dec 2026: "after a big moment - use apify to find it on twitter").
REFERENCE ONLY: the clip shows where the men and the ball went, so the 3D is right. It never goes in our video (no match footage),
and it stays in .recordings/ (never in git).
  python3 find_clip.py "Haaland goal"            search the last 30 min of videos, best first
  python3 find_clip.py "Palmer" --mins 15 --get 1  ... and download result 1 to .recordings/v54-live/clips/
Cost: about $0.0004 a tweet (30 tweets = about 1p). Needs APIFY_TOKEN.
"""
import json, os, sys, time, urllib.request, email.utils
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "../../../../.recordings/v54-live/clips")
a = sys.argv[1:]; q = a[0]; mins = int(a[a.index("--mins") + 1]) if "--mins" in a else 30; get = int(a[a.index("--get") + 1]) if "--get" in a else 0
body = {"searchTerms": [f"{q} filter:native_video"], "sort": "Top", "maxItems": 30}
url = f"https://api.apify.com/v2/acts/apidojo~tweet-scraper/run-sync-get-dataset-items?token={os.environ['APIFY_TOKEN']}&timeout=150"
req = urllib.request.Request(url, json.dumps(body).encode(), {"Content-Type": "application/json"})
d = json.load(urllib.request.urlopen(req, timeout=200))
if isinstance(d, dict): sys.exit(f"Apify: {d}")
now = time.time(); rows = []
for x in d:
    t = email.utils.parsedate_to_datetime(x["createdAt"]).timestamp()
    if now - t > mins * 60: continue
    vs = [v for vid in (x.get("videos") or []) for v in vid.get("variants", []) if v.get("contentType") == "video/mp4"]
    if not vs: continue
    best = max(vs, key=lambda v: v.get("bitrate", 0)); dur = (x["videos"][0].get("durationMillis") or 0) / 1000
    rows.append((x.get("viewCount") or 0, x.get("likeCount") or 0, int((now - t) / 60), dur, x["url"], best["url"], " ".join(x["text"].split())[:90]))
rows.sort(key=lambda r: (r[0], r[1]), reverse=True)
for i, r in enumerate(rows[:12], 1): print(f"{i:2}. {r[0]:>7} views {r[1]:>5} likes  {r[2]:>3} min ago  {r[3]:4.0f}s  {r[4]}\n    {r[6]}")
if not rows: print("no videos in that window")
if get and rows:
    os.makedirs(OUT, exist_ok=True); p = os.path.join(OUT, f"{q.replace(' ', '_')[:30]}_{get}.mp4")
    urllib.request.urlretrieve(rows[get - 1][5], p); print("saved", os.path.abspath(p))

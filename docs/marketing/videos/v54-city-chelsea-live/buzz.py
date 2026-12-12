"""What people on X are saying about the game (Harry, 12 Dec 2026: "soft scanning for what everyone is talking about
could lead to good talking points and what people are searching for"). Reads the most-liked recent posts, counts which
players and words come up, prints the top posts. Talking points only: nothing from a post goes on screen as a fact.
  python3 buzz.py            one scan (about 50 posts, about 2p)
  python3 buzz.py --every 10 scan every 10 minutes until full time, appending to .recordings/v54-live/buzz.log
"""
import json, os, sys, time, re, collections, urllib.request, email.utils
HERE = os.path.dirname(os.path.abspath(__file__)); LOG = os.path.join(HERE, "../../../../.recordings/v54-live/buzz.log")
m = json.load(open(f"{HERE}/match.json"))
names = {}
for side in ("home", "away"):
    for p in m.get("lineups", {}).get(side, {}).get("xi", []):
        last = p["name"].split()[-1]; names[last.lower()] = p["name"]
for extra in ("pep", "guardiola", "alonso", "xabi", "var", "referee", "penalty", "offside", "red card", "enzo"): names.setdefault(extra, extra)
def scan():
    q = "(#MCICHE OR \"Man City\" OR \"Chelsea\") -filter:replies lang:en"
    body = {"searchTerms": [q], "sort": "Latest", "maxItems": 80}
    url = f"https://api.apify.com/v2/acts/apidojo~tweet-scraper/run-sync-get-dataset-items?token={os.environ['APIFY_TOKEN']}&timeout=150"
    d = json.load(urllib.request.urlopen(urllib.request.Request(url, json.dumps(body).encode(), {"Content-Type": "application/json"}), timeout=200))
    if isinstance(d, dict): return f"Apify: {d}"
    now = time.time(); KO = 1797096600  # 12 Dec 2026 17:30 UTC: only posts during the game
    d = [x for x in d if email.utils.parsedate_to_datetime(x["createdAt"]).timestamp() >= KO]
    c = collections.Counter()
    for x in d:
        t = x["text"].lower(); hit = [full for k, full in names.items() if re.search(r"\b" + re.escape(k) + r"\b", t)]
        if len(hit) > 4: continue   # a team-sheet post, not a talking point
        for full in set(hit): c[full] += 1 + (x.get("likeCount") or 0) // 50
    top = sorted(d, key=lambda x: x.get("likeCount") or 0, reverse=True)[:8]
    out = [time.strftime("%H:%M UTC") + f"  {len(d)} posts  talked about: " + ", ".join(f"{k} {v}" for k, v in c.most_common(8))]
    out += [f"  {x.get('likeCount',0):>6} likes  {' '.join(x['text'].split())[:120]}  {x['url']}" for x in top]
    return "\n".join(out)
if "--every" in sys.argv:
    n = int(sys.argv[sys.argv.index("--every") + 1])
    while True:
        try: r = scan()
        except Exception as e: r = f"buzz error: {e}"
        open(LOG, "a").write(r + "\n\n"); print(r.splitlines()[0], flush=True)
        st = json.load(urllib.request.urlopen("https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/summary?event=401878742"))["header"]["competitions"][0]["status"]["type"]["name"]
        if st == "STATUS_FULL_TIME": break
        time.sleep(n * 60)
else: print(scan())

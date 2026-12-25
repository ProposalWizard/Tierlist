#!/usr/bin/env python3
"""Niche pull for the second thumbnail rounds of 25 Dec (v78, v79, v80, v66, v64). FREE only (yt_search_free.py).
Writes .recordings/thumbs/<slug>/niche/{niche.json,groups.json,img/,raw/search.json,sheet_*.jpg} and each video's
niche-queries.json. Reused research: v77 (AI builds a game, FM / United) and the Mbappé list (skill explainers)."""
import concurrent.futures as cf, json, os, shutil, subprocess, sys, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import yt_search_free as Y
REPO = os.path.abspath(os.path.join(HERE, "../../../.."))
T = REPO + "/.recordings/thumbs/"
V = os.path.join(REPO, "docs/marketing/videos")

SETS = {
 "v78-ai-trains-football": dict(main="ai learns to play football", new={"learns": [
    "ai learns to play football", "ai learns to play soccer 3v3", "chatgpt vs claude football", "claude vs chatgpt game battle",
    "i trained ai to play football", "ai vs ai football match", "ai robots learn football reinforcement learning",
    "i made two ais fight", "ai learns to play after 100000 games", "ai warehouse soccer"]}, borrow={"v77-gpt-vs-claude-fm27": {"ai_versus_views": "versus", "ai_games": "ai_games"}}),
 "v79-ai-saves-man-united": dict(main="manchester united relegation", new={"aifm": [
    "i let ai manage manchester united", "chatgpt manages my football team", "ai football manager career mode",
    "chatgpt vs claude football manager", "fm27 man united save relegation", "i let chatgpt control my career mode",
    "can ai save man united", "manchester united bottom of the league", "fm27 experiment save united"]},
    borrow={"v77-gpt-vs-claude-fm27": {"fm": "fm"}}),
 "v80-ai-football-ad": dict(main="chatgpt vs claude advert", new={"adverts": [
    "chatgpt vs claude who makes the better advert", "ai makes a football advert", "i made an ad with ai", "ai made a nike commercial",
    "ai football commercial animation", "claude makes an animation", "football boot advert", "ai vs ai which ad is better",
    "i asked ai to make a commercial", "ai generated football ad"]}, borrow={"v77-gpt-vs-claude-fm27": {"ai_versus_views": "versus"}}),
 "v66-series-ep0-trailer": dict(main="i'm making my own football game", new={"devlog": [
    "i'm making my own football game", "football game devlog", "soccer game devlog", "i can't code but made a game with ai",
    "i made a football game", "indie football game devlog", "making a football career game", "vibe coding a game devlog",
    "i built a game with claude code", "devlog #1 my dream game"]}, borrow={"v77-gpt-vs-claude-fm27": {"ai_games": "ai_games"}}),
 "v64-ai-skill-move": dict(main="ai invents a new skill move", new={"invent": [
    "ai invents a new skill move", "i invented a new football skill", "i asked ai to invent new football moves",
    "he didn't know the skill move", "new skill move tested on defender", "ai invents new technique"]},
    borrow={"v56-mbappe-chop-rescue": {"skill_explain": "skill", "fall": "fall"}}),
}


def thumb(vid, path):
    for n in ("maxresdefault", "hq720", "mqdefault"):
        try:
            b = urllib.request.urlopen(f"https://i.ytimg.com/vi/{vid}/{n}.jpg", timeout=20).read()
            if len(b) > 3000:
                from PIL import Image
                import io
                im = Image.open(io.BytesIO(b)).convert("RGB"); im.thumbnail((640, 360)); im.save(path, quality=82)
                return True
        except Exception:  # noqa: BLE001
            pass
    return False


def secs(s):
    n = 0
    for p in (s or "0").split(":"):
        n = n * 60 + int(p or 0)
    return n


for slug, S in SETS.items():
    base = T + slug + "/niche"; os.makedirs(base + "/img", exist_ok=True); os.makedirs(base + "/raw", exist_ok=True)
    folder = os.path.join(V, slug); os.makedirs(folder, exist_ok=True)
    qf = folder + "/niche-queries.json"
    json.dump({"groups": S["new"], "reused": {k: list(v) for k, v in S["borrow"].items()}}, open(qf, "w"), indent=1)
    subprocess.run([sys.executable, HERE + "/yt_search_free.py", qf, base + "/raw/all.json"], check=True, stdout=subprocess.DEVNULL)
    vids = {}
    for v in json.load(open(base + "/raw/all.json")):
        i = v["url"].rsplit("/", 1)[1]
        s = secs(v["length"])
        if s < 120 or not v["age_days"]:
            continue
        vids[i] = dict(id=i, title=v["title"], channel=v["channel"], subs=0, views=v["views"], age_days=v["age_days"], vpd=v["vpd"],
                       vps=None, duration=v["length"], secs=s, url=v["url"], queries=v["queries"], group=v["group"])
    new = list(vids)
    groups = {}
    for g in S["new"]:
        groups[g] = sorted([i for i in new if vids[i]["group"] == g], key=lambda i: -vids[i]["vpd"])[:45]
        groups[g + "_views"] = sorted([i for i in new if vids[i]["group"] == g], key=lambda i: -vids[i]["views"])[:30]
    for src, gs in S["borrow"].items():
        od = T + src + "/niche"
        OV = {x["id"]: x for x in json.load(open(od + "/niche.json"))["videos"]}
        OG = json.load(open(od + "/groups.json"))
        for g, name in gs.items():
            groups[name] = OG[g]
            for i in OG[g]:
                vids.setdefault(i, dict(OV[i], borrowed=src))
                if os.path.exists(f"{od}/img/{i}.jpg") and not os.path.exists(f"{base}/img/{i}.jpg"):
                    os.link(f"{od}/img/{i}.jpg", f"{base}/img/{i}.jpg")
    want = {i for g in groups.values() for i in g}
    main = [x for x in Y.fetch(S["main"]) if x.get("videoId")]
    search = []
    for r in main:
        i = r["videoId"]; s = secs(Y.txt(r.get("lengthText"))); age = Y.age_days(Y.txt(r.get("publishedTimeText")))
        if s < 120 or not age:
            continue
        if i not in vids:
            vw = Y.views(Y.txt(r.get("viewCountText")))
            vids[i] = dict(id=i, title=Y.txt(r.get("title")), channel=Y.txt(r.get("ownerText")), subs=0, views=vw, age_days=age,
                           vpd=round(vw / age), vps=None, duration=Y.txt(r.get("lengthText")), secs=s, url="https://youtu.be/" + i, queries=[S["main"]], group="search")
        search.append({"type": "video", "id": i}); want.add(i)
        if len(search) == 10:
            break
    with cf.ThreadPoolExecutor(8) as ex:
        list(ex.map(lambda i: os.path.exists(f"{base}/img/{i}.jpg") or thumb(i, f"{base}/img/{i}.jpg"), want))
    json.dump({"videos": list(vids.values()), "made": "yt_search_free.py 25 Dec"}, open(base + "/niche.json", "w"), indent=1, ensure_ascii=False)
    json.dump(groups, open(base + "/groups.json", "w"), indent=1)
    json.dump(search, open(base + "/raw/search.json", "w"))
    os.remove(base + "/raw/all.json")
    import statistics as st
    print(slug, len(vids), "new", len(new), "search", len(search), {g: (len(l), int(st.median([vids[i]["views"] for i in l]))) for g, l in groups.items() if l})
    for g in S["new"]:
        subprocess.run([sys.executable, HERE + "/yt_niche_sheet.py", slug, g, "30"], check=True, stdout=subprocess.DEVNULL)

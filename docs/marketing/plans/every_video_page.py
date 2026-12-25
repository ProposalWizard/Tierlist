#!/usr/bin/env python3
"""The "Every video" page: every Knowitball video being made, in posting order, with Harry's jobs first.

    python3 every_video_page.py <out folder>      reads every-video.json beside this file

Pictures come from <out folder>/img/<img>.jpg (made by hand from the thumbnail lab; never in git).
A prompt is shown with a Copy button only when the video has "prompt": <repo path> (add it once the rules are frozen).
"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, "../../.."))
out = sys.argv[1]; d = json.load(open(os.path.join(HERE, "every-video.json")))
for v in d["videos"]:
    v["hasImg"] = os.path.exists(f"{out}/img/{v['img']}.jpg")
    if v.get("prompt"): v["promptText"] = open(os.path.join(REPO, v["prompt"])).read().strip()
d["shorts"]["hasImg"] = os.path.exists(f"{out}/img/{d['shorts']['img']}.jpg")
html = open(os.path.join(HERE, "every-video.template.html")).read()
open(f"{out}/index.html", "w").write(html.replace("/*DATA*/null", json.dumps(d, ensure_ascii=False).replace("</", "<\\/")))
print(f"{out}/index.html", os.path.getsize(f"{out}/index.html") // 1024, "KB", [v["id"] for v in d["videos"] if not v["hasImg"]], "without a picture")

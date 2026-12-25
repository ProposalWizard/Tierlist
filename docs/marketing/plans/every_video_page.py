#!/usr/bin/env python3
"""The "Every video" page: every Knowitball video being made, in posting order, with Harry's jobs first.

    python3 every_video_page.py <out folder>      reads every-video.json beside this file

Pictures come from <out folder>/img/<img>.jpg (made by hand from the thumbnail lab; never in git).
Messages to paste get a Copy button: "prompts": [[label, "<repo path>"], ...]. Add "#<heading>" to the path to take only the first
code box under that heading. Add them only once the rules are frozen, so the page never shows words that still change.
"""
import json, os, re, sys
def words(ref):
    path, _, head = ref.partition("#"); text = open(os.path.join(REPO, path), encoding="utf-8").read()
    if not head: return text.strip()
    start = re.search(r"^#+ .*" + re.escape(head) + r".*$", text, re.M)
    return re.search(r"^```\w*\n(.*?)\n```", text[start.end():], re.S | re.M).group(1).strip()
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, "../../.."))
out = sys.argv[1]; d = json.load(open(os.path.join(HERE, "every-video.json")))
for v in d["videos"]:
    v["hasImg"] = os.path.exists(f"{out}/img/{v['img']}.jpg")
    v["copy"] = [{"label": label, "text": words(ref)} for label, ref in v.pop("prompts", [])]
d["shorts"]["hasImg"] = os.path.exists(f"{out}/img/{d['shorts']['img']}.jpg")
html = open(os.path.join(HERE, "every-video.template.html")).read()
open(f"{out}/index.html", "w").write(html.replace("/*DATA*/null", json.dumps(d, ensure_ascii=False).replace("</", "<\\/")))
print(f"{out}/index.html", os.path.getsize(f"{out}/index.html") // 1024, "KB", [v["id"] for v in d["videos"] if not v["hasImg"]], "without a picture")

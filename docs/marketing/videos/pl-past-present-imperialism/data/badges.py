"""node badges.mjs | python3 badges.py: fetch and trim the badges (kept in .recordings, never in git)."""
import json, sys, io, urllib.request
from PIL import Image
R = "/home/user/Tierlist/.recordings/badges-pl/"; got, m = {}, {}
for s in json.load(sys.stdin):
    e = s["espn"]
    if e not in got:
        im = Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(f"https://a.espncdn.com/i/teamlogos/soccer/500/{e}.png", headers={"User-Agent": "Mozilla/5.0"}), timeout=20).read())).convert("RGBA"); got[e] = im.crop(im.getbbox())
    f = f"{s['i']:02d}.png"; got[e].save(R + "trim/" + f); m[s["key"]] = {"file": f}
json.dump(m, open(R + "map.json", "w")); print(len(m), "badges,", len(got), "clubs")

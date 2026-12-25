"""Short-form video codes (Harry, 14 Dec 2026): "EVERY single video gets its own code - in chronological order of creation ...
going forward every new video gets the next available number - new versions don't add a number - just new videos".
Shorts and long form count separately (long form: NAMING.md register). One home: docs/marketing/videos/short-codes.json.
File name: "<code> - <Title> - v<n>[ - <FB|IG|TT|YT>].<ext>" (platform only for a platform-specific version).
    from codes import code_for; code_for("ltw:premier-league-winner", "Premier League Winner")   -> "024" (same key, same code)
Since 25 Dec 2026 the content hub hands out new numbers (https://hub.knowitball.workers.dev). Add a new video there first, then write the
number it got down here:  code_for("ltw:serie-a-winner", "Serie A Winner", code="218")
Without the hub the next number is taken as before, and it says so: add the video to the hub under that number."""
import json, os
F = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "short-codes.json")
def _load(): return json.load(open(F)) if os.path.exists(F) else {"_note": "short-form codes, in the order the videos were made", "codes": {}}
def code_for(key, title, code=None):
    d = _load(); c = d["codes"]
    for k, v in c.items():
        if v["key"] == key: return k
    if code:
        k = f"{int(code):03d}"
        if k in c: raise SystemExit(f'{k} is already "{c[k]["title"]}". Look in the content hub which number is right.')
    else:
        k = f"{max([int(x) for x in c] + [0]) + 1:03d}"
        print(f'NEW NUMBER {k} for "{title}". The content hub hands numbers out now: add this video there under {k}, or the next one made there gets the same number.')
    c[k] = {"key": key, "title": title}
    json.dump(d, open(F, "w"), indent=1, ensure_ascii=False); return k
def file_name(code, title, v, ext=".mp4", platform=None):
    return f"{code} - {title} - v{v}" + (f" - {platform}" if platform else "") + ext

"""Short-form video codes (Harry, 14 Dec 2026): "EVERY single video gets its own code - in chronological order of creation ...
going forward every new video gets the next available number - new versions don't add a number - just new videos".
Shorts and long form count separately (long form: NAMING.md register). One home: docs/marketing/videos/short-codes.json.
File name: "<code> - <Title> - v<n>[ - <FB|IG|TT|YT>].<ext>" (platform only for a platform-specific version).
    from codes import code_for; code_for("ltw:premier-league-winner", "Premier League Winner")   -> "024" (same key, same code)"""
import json, os
F = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "short-codes.json")
def _load(): return json.load(open(F)) if os.path.exists(F) else {"_note": "short-form codes, in the order the videos were made", "codes": {}}
def code_for(key, title):
    d = _load(); c = d["codes"]
    for k, v in c.items():
        if v["key"] == key: return k
    k = f"{max([int(x) for x in c] + [0]) + 1:03d}"; c[k] = {"key": key, "title": title}
    json.dump(d, open(F, "w"), indent=1, ensure_ascii=False); return k
def file_name(code, title, v, ext=".mp4", platform=None):
    return f"{code} - {title} - v{v}" + (f" - {platform}" if platform else "") + ext

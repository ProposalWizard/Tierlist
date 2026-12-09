"""v2 (script v3): the script table in ../../script-v3.md is the ONE home of every spoken line. This reads it.

  python3 lines.py            -> prints the lines (key, chapter, cam, hold, text) and the word count
Used by vo.py, timings.py, build.py, teleprompter.py (all in this folder)."""
import os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
SCRIPT = os.path.join(HERE, "..", "..", "script-v3.md")
REC = "/home/user/Tierlist/.recordings/v43/long/v2"

# how the AI guide voice should say a few names (Harry reads the written text)
SPOKEN = [("Cherki", "Sherkee"), ("Van Nistelrooy", "Van Nistelroy"), ("van Nistelrooy", "van Nistelroy"), ("Bernabéu", "Bernabeu"), ("Raumdeuter", "Rowm-doy-ter"),
          ("Müller", "Muller"), ("Martínez", "Martinez")]
# a held beat AFTER a line (seconds): the magnet hum, the 3-2-1, the stop, the lockbox
HOLD = {"L08": 0.7, "L11": 1.5, "L19": 2.1, "L20": 0.8, "L30": 0.6}
# the part column -> the chapter (the bar flips on the first line of each chapter)
def chapter_of(part):
    p = part.lower()
    if "→" in p: p = p.split("→")[1]
    p = p.replace("/ cam", "").strip()
    return {"intro": "open", "magnet": "magnet", "hide": "hide", "time": "time", "answer": "answer", "outro": "outro"}.get(p, p)

def load():
    rows = []
    for ln in open(SCRIPT, encoding="utf-8"):
        m = re.match(r'^\|\s*(L\d\d)\s*\|\s*([^|]*)\|\s*"(.*)"\s*\|(.*)\|\s*$', ln)
        if not m: continue
        key, part, text, screen = m.groups(); part = part.strip()
        rows.append(dict(key=key, part=part, cam="CAM" in part, hold=HOLD.get(key, 0.0), text=text.strip(), screen=screen.strip(),
                         chapter=chapter_of(part)))
    return rows

def spoken(text):
    for a, b in SPOKEN: text = text.replace(a, b)
    return text

if __name__ == "__main__":
    L = load()
    for r in L: print(r["key"], r["chapter"], "CAM" if r["cam"] else "   ", r["hold"] or "", r["text"])
    print(len(L), "lines,", sum(len(r["text"].split()) for r in L), "words")

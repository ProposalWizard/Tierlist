"""The script table in ../script.md is the ONE home of every spoken line. This reads it.

  python3 lines.py            -> prints the lines (key, part, cam, hold, text) and the word count
  python3 lines.py --times    -> rewrites the Time column in script.md from .recordings/v43/long/timings.json
Used by vo.py, timings.py, build.py and teleprompter.py."""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
SCRIPT = os.path.join(HERE, "..", "script.md")
REC = "/home/user/Tierlist/.recordings/v43/long"

# how the AI guide voice should say a few names (Harry reads the written text)
SPOKEN = [("Real Madrid three, City nil", "Real Madrid, three. City, nil"), ("Reads space", "Reads, space"), ("Raumdeuter", "Rowm-doy-ter"), ("Cherki", "Sherkee"), ("Van Nistelrooy", "Van Nistelroy"), ("Bernabéu", "Bernabeu"),
          ("twenty twenty-two", "twenty twenty-two"), ("Müller", "Muller")]

def load():
    rows = []
    for ln in open(SCRIPT, encoding="utf-8"):
        m = re.match(r"^\|\s*(L\d\d)\s*\|\s*([^|]*)\|\s*([^|]*)\|\s*\"(.*)\"\s*\|(.*)\|\s*$", ln)
        if not m: continue
        key, _t, part, text, screen = m.groups(); part = part.strip()
        hold = float(re.search(r"\+([\d.]+)\s*s", part).group(1)) if "+" in part else 0.0
        part = part.split("+")[0].strip(); cam = part == "CAM"
        rows.append(dict(key=key, part=part, cam=cam, hold=hold, text=text.strip(), screen=screen.strip()))
    # a CAM line belongs to the part around it (for the chapter bar)
    for i, r in enumerate(rows):
        r["chapter"] = r["part"] if not r["cam"] else (rows[i - 1]["part"] if i and not rows[i - 1]["cam"] else (rows[i - 1].get("chapter", "open") if i else "open"))
    return rows

def spoken(text):
    for a, b in SPOKEN: text = text.replace(a, b)
    return text

def write_times(tj):
    T = {r["key"]: r["start"] for r in tj["lines"]}; end = tj["voice_end"]
    out = []
    for ln in open(SCRIPT, encoding="utf-8"):
        m = re.match(r"^\|\s*(L\d\d|END)\s*\|\s*([^|]*)\|", ln)
        if m:
            t = T.get(m.group(1), end + 0.4 if m.group(1) == "END" else None)
            if t is not None: ln = ln.replace("| " + m.group(2).strip() + " |", f"| {int(t // 60)}:{int(t % 60):02d} |", 1)
        out.append(ln)
    open(SCRIPT, "w", encoding="utf-8").write("".join(out))

if __name__ == "__main__":
    L = load()
    if "--times" in sys.argv: write_times(json.load(open(REC + "/timings.json"))); print("times written"); sys.exit()
    for r in L: print(r["key"], r["chapter"], "CAM" if r["cam"] else "   ", r["hold"] or "", r["text"])
    print(len(L), "lines,", sum(len(r["text"].split()) for r in L), "words")

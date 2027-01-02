"""Finish a picture: render both shapes, grade, save the web files.  python make.py <scene> <file id> [samples] [square|wide|both]
Needs PLAIN, PACKS, NUMFONT, FONTS and OUT (a folder for the big originals) in the environment; see README.md."""
import os, subprocess, sys
from PIL import Image
import grade
here = os.path.dirname(os.path.abspath(__file__)); home = os.path.join(here, "../../public/home/thumbs"); out = os.environ["OUT"]
GRADE = dict(chess=dict(sat=1.12, con=1.08, vig=.2), window=dict(bloom=.3, hot=.92, sat=1.05, con=1.2), draft=dict(sat=1.15), stadium=dict(sat=1.18, con=1.22, hot=.9), readthegame=dict(sat=1.1), lastmanon=dict(sat=1.2, con=1.1, vig=.28), cuprun=dict(sat=1.2, con=1.12, vig=.25), mossbramble=dict(bloom=.35, hot=.9, sat=1.32, con=1.22))
def web(im, path, limit):
    for q in range(90, 40, -3):
        im.save(path, "WEBP", quality=q, method=6)
        if os.path.getsize(path) <= limit: return q
if __name__ == "__main__":
    scene, name = sys.argv[1:3]; spp = sys.argv[3] if len(sys.argv) > 3 else "64"; which = sys.argv[4] if len(sys.argv) > 4 else "both"
    for shape, w, size, lim, tail in (("square", 900, (600, 600), 70_000, ""), ("wide", 1440, (1280, 720), 160_000, "-wide")):
        if which not in ("both", shape): continue
        raw = f"{out}/{name}{tail}-raw.png"
        if spp != "0": subprocess.run([sys.executable, f"{here}/{scene}.py", shape, raw, str(w), spp], check=True, stdout=subprocess.DEVNULL)
        a = grade.grade(grade.load(raw), **GRADE.get(scene, {})); grade.save(a, f"{out}/{name}{tail}.png"); im = Image.open(f"{out}/{name}{tail}.png").resize(size, Image.LANCZOS); q = web(im, f"{home}/{name}{tail}.webp", lim); print(name + tail, "quality", q, os.path.getsize(f"{home}/{name}{tail}.webp"))

"""One still per scene, drawn 4 at once. python3 sheet86.py [name,name] [share of the shot, 0.8]"""
import os, sys, runpy
from multiprocessing import Pool
want = sys.argv[1].split(",") if len(sys.argv) > 1 and sys.argv[1] != "-" else None; at = float(sys.argv[2]) if len(sys.argv) > 2 else .8; sys.argv = ["x", "none"]
exec(open(os.path.dirname(os.path.abspath(__file__)) + "/build86.py").read().split("if sys.argv[1:2] == [\"mix\"]")[0].replace("if sys.argv[1:2] == [\"time\"]:", "if False:"))
sys.path.insert(0, V); import build55 as B; B.caption = lambda *a, **k: None; from PIL import Image
def one(i):
    s = B.SCENES[i]; t = s["start"] + (B.scene_end(i) - s["start"]) * at; o = []; im = B.frame(min(t, B.TOTAL - .05), o); return s["name"], t, im.resize((640, 360), Image.LANCZOS), o[0][2]
if __name__ == "__main__":
    ix = [i for i, s in enumerate(B.SCENES) if not want or s["name"] in want]
    with Pool(4) as p: r = p.map(one, ix, chunksize=1)
    for g in range(0, len(r), 12):
        q = r[g:g + 12]; S = Image.new("RGB", (1290 + 645, 365 * ((len(q) + 2) // 3)), (90, 90, 90))
        for n, (nm, t, im, bad) in enumerate(q): S.paste(im, ((n % 3) * 645, (n // 3) * 365)); print(nm, f"{t:.1f}", bad or "ok")
        S.save(f"{B.SCRATCH}/s{g // 12}.jpg", quality=86)

"""One still per scene with the captions on, plus the overlap check. python3 sheet87.py [names|-] [share .85] -> /dev/shm/r2/s0.jpg..."""
import os, sys
A_ = sys.argv[1:]; sys.argv = ["x", "none"]
exec(open(os.path.dirname(os.path.abspath(__file__)) + "/build87.py").read().split("if sys.argv[1:2] == [\"mix\"]")[0].replace("if sys.argv[1:2] == [\"time\"]:", "if False:"))
sys.path.insert(0, V); import build55 as B; B.caption = lambda *a, **k: None; from PIL import Image; from multiprocessing import Pool; import cap87 as CP
AT = float(A_[1]) if len(A_) > 1 else .85; want = A_[0].split(",") if A_ and A_[0] != "-" else None
def one(i):
    s = B.SCENES[i]; e = min(B.scene_end(i), B.E(s["key"]) + .2) if i + 1 < len(B.SCENES) and B.SCENES[i + 1]["key"] != s["key"] else B.scene_end(i); t = s["start"] + (e - s["start"]) * AT; o = []
    try: im = B.frame(t, o)
    except Exception as x: import traceback; return s["name"], t, Image.new("RGB", (640, 360), (200, 0, 0)), "ERR " + repr(x)[:160] + str(traceback.extract_tb(x.__traceback__)[-1])[-80:]
    im = im.convert("RGBA"); im.alpha_composite(Image.frombytes("RGBA", (CP.W, CP.SH), CP.by(t)), (0, CP.Y0)); return s["name"], t, im.convert("RGB").resize((640, 360), Image.LANCZOS), o[0][2]
if __name__ == "__main__":
    ix = [i for i, s in enumerate(B.SCENES) if not want or s["name"] in want]
    with Pool(4) as p: r = p.map(one, ix, chunksize=2)
    for G in range(0, len(r), 18):
        q = r[G:G + 18]; S = Image.new("RGB", (1935, 365 * ((len(q) + 2) // 3)), (90, 90, 90))
        for n, (nm, t, im, bad) in enumerate(q): S.paste(im, ((n % 3) * 645, (n // 3) * 365)); print(nm, f"{t:.1f}", bad or "ok")
        S.save(f"/dev/shm/r2/s{G // 18}.jpg", quality=82)

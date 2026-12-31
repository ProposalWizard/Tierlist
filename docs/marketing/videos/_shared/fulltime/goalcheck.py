"""Every rebuilt goal at three moments: the strike, half-way, just in the net. FT=bri python3 goalcheck.py -> /dev/shm/ft/<g>/goals.jpg"""
import sys, os
sys.argv = ["ft.py", "none"]; exec(open(os.path.dirname(os.path.abspath(__file__)) + "/ft.py").read().split('if cmd == "sheet"')[0]); from PIL import Image
J_ = [(i, k) for i, s in enumerate(B.SCENES) if s["name"].startswith("goal") for k in range(3)]
def go(j):
    i, k = j; s = B.SCENES[i]; tk, T = getattr(s["fn"], "tk", (None, None))
    if tk is None: B.scene_pic(i, s["start"] + .5); tk, T = s["fn"].tk
    return B.frame(s["start"] + tk + (-.01, T * .5, T + .12)[k]).convert("RGB").resize((640, 360), Image.LANCZOS)
if __name__ == "__main__":
    with Pool(2) as p: r = p.map(go, J_, chunksize=3)
    I = Image.new("RGB", (3 * 644, 364 * (len(r) // 3)))
    for q, m in enumerate(r): I.paste(m, (q % 3 * 644, q // 3 * 364))
    I.save(R + "/goals.jpg", quality=84)

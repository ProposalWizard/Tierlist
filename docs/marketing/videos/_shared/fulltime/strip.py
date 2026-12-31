"""One scene at 6 moments: FT=bri python3 strip.py goal12,goal14 -> /dev/shm/ft/<g>/strip.jpg"""
import sys, os
n = sys.argv[1].split(","); sys.argv = ["ft.py", "none"]; exec(open(os.path.dirname(os.path.abspath(__file__)) + "/ft.py").read().split('if cmd == "sheet"')[0]); from PIL import Image
J_ = [(i, k) for i, s in enumerate(B.SCENES) if s["name"] in n for k in range(6)]
def go(j): i, k = j; s = B.SCENES[i]; D = B.scene_end(i) - s["start"]; return B.frame(s["start"] + D * (.03 + .19 * k)).convert("RGB").resize((480, 270), Image.LANCZOS)
if __name__ == "__main__":
    with Pool(4) as p: r = p.map(go, J_, chunksize=1)
    I = Image.new("RGB", (3 * 484, 274 * (len(r) // 3)))
    for q, m in enumerate(r): I.paste(m, (q % 3 * 484, q // 3 * 274))
    I.save(R + "/strip.jpg", quality=84)

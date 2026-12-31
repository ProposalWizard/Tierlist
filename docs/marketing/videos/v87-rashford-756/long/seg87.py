"""Version 3 the quick way (31 Dec): new 3D shots drawn over the approved version 2, frame for frame; its sound stays. python3 seg87.py plan | render <group> <out.mp4> [procs]"""
import json, os, subprocess, sys
A_ = sys.argv[1:]; sys.argv = ["x", "none"]
exec(open(os.path.dirname(os.path.abspath(__file__)) + "/build87.py").read().split("if sys.argv[1:2] == [\"mix\"]")[0].replace("if sys.argv[1:2] == [\"time\"]:", "if False:"))
sys.path.insert(0, V); import build55 as B; B.caption = lambda *a, **k: None; import cap87 as C, math; from PIL import Image; from multiprocessing import Pool
GR = dict(a=("h1", "h2"), b=("ev", "ev"), c=("pal3", "front3"), d=("ars3", "miss3"), e=("four3", "four3"), f=("move", "space"))
ix = {s["name"]: i for i, s in enumerate(B.SCENES)}; fr = lambda t: math.ceil(t * 30 - 1e-6)
def rng(g): a, b = GR[g]; return fr(B.SCENES[ix[a]]["start"]), fr(B.scene_end(ix[b]))
S0, S1 = [0], [0]                                    # the group's own first and last frame; the join itself is where version 2 really cuts (joins.json)
def one(n): im = Image.frombytes("RGB", (B.W, B.H), B.render_frame(min(max(n, S0[0]), S1[0] - 1))).convert("RGBA"); im.alpha_composite(Image.frombytes("RGBA", (C.W, C.SH), C.by(n / 30)), (0, C.Y0)); return im.convert("RGB").tobytes()
if __name__ == "__main__":
    if A_[0] == "plan":
        for g in GR: print(g, *rng(g), "%.2f-%.2f" % tuple(x / 30 for x in rng(g)))
        print("hard cuts", [(s["name"], fr(s["start"])) for s in B.SCENES if not s.get("whip")][1:])
    else:
        S0[0], S1[0] = rng(A_[1]); a, b = json.load(open("/dev/shm/r2/joins.json"))[A_[1]]; p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "1920x1080", "-r", "30", "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "12", "-pix_fmt", "yuv420p", A_[2] + ".t.mp4"], stdin=subprocess.PIPE)
        with Pool(int(A_[3]) if len(A_) > 3 else 3) as q:
            for x in q.imap(one, range(a, b), chunksize=3): p.stdin.write(x)
        p.stdin.close(); p.wait(); os.replace(A_[2] + ".t.mp4", A_[2]); print(A_[1], a, b, "done")

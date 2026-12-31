"""The new opening (31 Dec, Harry's title "Pochettino Is Already Fixing Man United's Attack"): 12 s said first, then version 3 untouched.
python3 intro87.py time | sheet <out.jpg> | render <out.mp4> [procs] | sound <out.wav>   (needs run/intro21.mp3; run = RAM)"""
import json, os, subprocess, sys
A_ = sys.argv[1:]; H = os.path.dirname(os.path.abspath(__file__)); R = os.path.abspath(H + "/../../../../../.recordings/v87-rashford-756/run"); LN = json.load(open(H + "/intro.json")); sys.path[:0] = [H, H + "/../../_shared", H + "/../../v55-slip-part2/long"]
if A_[0] == "time":
    import align, timings55 as T; os.makedirs(R + "/lines", exist_ok=True); json.dump(LN, open(R + "/lines.json", "w")); align.cut(R + "/intro21.mp3", [(k, t) for k, _, t in LN], R + "/lines"); T.LEAD = .2; T.TAIL = .35; T.build(R, R, {"O1": -.1}); print(json.load(open(R + "/timings.json"))["total"]); sys.exit()
sys.argv = ["x", "none"]; os.environ["FT"] = "1"
exec(open(H + "/build87.py").read().split("if sys.argv[1:2] == [\"mix\"]")[0].replace("if sys.argv[1:2] == [\"time\"]:", "if False:").replace('load("scenes6", H + "/scenes87b.py")', 'pass'))
import scenes87b_intro as SC0; sys.modules["scenes6"] = SC0
import build55 as B, cap87 as C, look2 as L2; from PIL import Image; from multiprocessing import Pool
B.caption = lambda *a, **k: None; B.CHAPTERS[:] = [("THE ROW", 0), ("THE GAMBLE", 59.4), ("FOREST", 115.3), ("SUNDERLAND", 167.3), ("THE VERDICT???", 203.3)]; B.CH_T[:] = [t for _, t in B.CHAPTERS]; B.BAR_TOTAL = 257.9; B.CARD.clear()
_tb = B.top_bar; B.top_bar = lambda im, T: _tb(im, 0.0)      # the bar waits at the start: the film's own bar runs from its first second
N = int(round(B.TOTAL * 30))
def one(n): im = Image.frombytes("RGB", (B.W, B.H), B.render_frame(n)).convert("RGBA"); im.alpha_composite(Image.frombytes("RGBA", (C.W, C.SH), C.by(n / 30)), (0, C.Y0)); return im.convert("RGB").tobytes()
if __name__ == "__main__":
    if A_[0] == "sheet":
        S = Image.new("RGB", (4 * 480, 3 * 270))
        with Pool(3) as q:
            for i, x in enumerate(q.imap(one, [int(N * (i + .6) / 12) for i in range(12)])): S.paste(Image.frombytes("RGB", (1920, 1080), x).resize((480, 270)), (i % 4 * 480, i // 4 * 270))
        S.save(A_[1], quality=88); print(N, [(s["name"], round(s["start"], 2)) for s in B.SCENES])
    elif A_[0] == "render":
        p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "1920x1080", "-r", "30", "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "12", "-pix_fmt", "yuv420p", A_[1] + ".t.mp4"], stdin=subprocess.PIPE)
        with Pool(int(A_[2]) if len(A_) > 2 else 3) as q:
            for x in q.imap(one, range(N), chunksize=3): p.stdin.write(x)
        p.stdin.close(); p.wait(); os.replace(A_[1] + ".t.mp4", A_[1]); print(N, "frames")

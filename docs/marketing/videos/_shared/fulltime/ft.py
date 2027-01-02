#!/usr/bin/env python3
"""Full-time video builder (one kit, every game). FT = the game.
  FT=bri python3 ft.py time <home|away|draw|...> [--preview]   the times, with that opening (preview = a card where the game will go)
  FT=bri python3 ft.py sheet [names|-] [share]                 one still per scene -> /dev/shm/ft/<g>/s0.jpg
  FT=bri python3 ft.py mix                                     voice + music + effects -> run/mix.wav
  FT=bri python3 ft.py part <from s> <to s|end> out.mp4 [procs]
  FT=bri python3 ft.py caps film.mp4 out.mp4                   Harry's captions (style 3) and the sound laid on
At full time: put the match lines in games/<g>.today.json and its scenes in games/<g>_today.py."""
import os, runpy, sys, importlib.util, json, re, shutil, subprocess
H = os.path.dirname(os.path.abspath(__file__)); V = os.path.abspath(H + "/../../v55-slip-part2/long"); g = os.environ["FT"]; TALL = bool(os.environ.get("FT_TALL")); R = "/dev/shm/ft/" + g + ("-short" if TALL else ""); RUN = R + "/run"; os.environ["V55_RUN"] = RUN; os.environ["V55_SCRATCH"] = R; os.makedirs(RUN, exist_ok=True); (os.path.exists(RUN + "/lines") or os.symlink("/dev/shm/ft/" + g + "/run/lines", RUN + "/lines")) if TALL else os.makedirs(RUN + "/lines", exist_ok=True)
sys.path[:0] = [H, V, V + "/../../v32-raphinha-explainer/long"]; A_ = sys.argv[1:]; cmd = A_[0]
def load(n, f): s = importlib.util.spec_from_file_location(n, f); m = importlib.util.module_from_spec(s); sys.modules[n] = m; s.loader.exec_module(m); return m
if cmd == "time":
    D = json.load(open(f"{H}/games/{g}.json")); T_ = f"{H}/games/{g}.today.json"; today = json.load(open(T_)) if os.path.exists(T_) and "--preview" not in A_ else []; pre = "--preview" in A_
    for e in (".wav", ".json"): shutil.copy(f"{RUN}/lines/open.{A_[1]}{e}", f"{RUN}/lines/H1{e}")
    n_ = next((i + 1 for i, l in enumerate(D["lines"]) if l[0] == D.get("after")), 0)          # "after": the match goes in after that line, not straight after the opening
    json.dump([["H1", D.get("first", "FULL TIME"), D["open"][A_[1]]]] + D["lines"][:n_] + today + D["lines"][n_:-1] + [[D["lines"][-1][0], D["lines"][-2][1], D["lines"][-1][2]]], open(RUN + "/lines.json", "w")); json.dump(dict(res=A_[1], preview=pre, wait=pre and not D.get("nowait")), open(RUN + "/state.json", "w"))
    if TALL:                                                                       # the vertical short: the match and a few of the long film's own lines (games/<g>_short.py), one chapter, short gaps
        SHORT = re.search(r'^SHORT = (\[.*?\])', open(f"{H}/games/{g}_short.py").read(), re.M)[1]; SHORT = json.loads(SHORT.replace("'", '"')); keep = {"H1"} | {x[0] for x in today} | set(SHORT)
        Q = [[k, "SHORT", w] for k, _, w in json.load(open(RUN + "/lines.json")) if k in keep]; json.dump(Q, open(RUN + "/lines.json", "w")); import timings55 as T; T.TAIL = 1.0; T.build(RUN, RUN, {"H1": 2.0 if pre else .1}); sys.exit()
    import timings55 as T; T.LEAD = .1; T.build(RUN, RUN, {**{k[0]: .25 for k in D["lines"]}, "H1": 2.6 if pre and not D.get("nowait") else .3, D["lines"][-2][0]: .5}); sys.exit()
if cmd == "caps": sys.exit(subprocess.run([sys.executable, H + "/caps.py", A_[1], RUN + "/mix.wav", A_[2]]).returncode)
if TALL:                                                                           # the tall frame goes in first: every module below reads it
    import core_long as KL; KL.W, KL.H, KL.SAFE = 1080, 1920, (60, 268, 1020, 1440); import film55 as F_; F_.W, F_.H = 1080, 1920; F_.Cam.__init__.__defaults__ = (1500, 520, 0.0, 1080, 1920); F_.cam.__defaults__ = (1500, 520, 0.0, 0.0, 0.0, 1080, 1920)
load("scenes6_real", V + "/scenes6.py"); load("scenes6", H + "/scenes_ft.py")
if cmd == "mix":
    os.environ.setdefault("MUS_TALK", "19.5"); os.environ.setdefault("MUS_GAP", "15")          # Harry, 2 Jan 2027: "music is a bit loud"
    import sfx55; SD = H + "/sounds/"; sfx55.SOUNDS = {k: (SD + k + (".wav" if k.startswith("whip") else ".mp3"), 0, .45 if k == "stamp" else .7 if k == "paper" else .3 if k == "tick" else .8 if k == "whistle" else None, v[3]) for k, v in sfx55.SOUNDS.items()}; sfx55.BED = SD + "crowd.mp3"          # every sound is in git since 31 Dec (the old ones were lost with the machine)
    src = "".join(open(f).read() for f in (f"{H}/games/{g}.py", f"{H}/games/{g}_today.py") if os.path.exists(f)); sfx55.STAMPS = set(sfx55.STAMPS) | set(re.findall(r'"([^"a-z]{2,60})"', src)) | {"FOLLOW KNOWITBALL"}
    sys.argv = [V + "/mix55.py", "--music", SD + "music.mp3"]; runpy.run_path(V + "/mix55.py", run_name="__main__"); sys.exit()
sys.argv = ["x", "none"]; import build55 as B; B.caption = lambda *a, **k: None
if TALL: B.top_bar = lambda *a, **k: None
SZ = (360, 640) if TALL else (640, 360)
from multiprocessing import Pool
def one(i):
    from PIL import Image; import traceback
    s = B.SCENES[i]; t = s["start"] + (B.scene_end(i) - s["start"]) * AT; o = []
    try: im = B.frame(min(t, B.TOTAL - .05), o)
    except Exception as e: return s["name"], t, Image.new("RGB", SZ, (200, 0, 0)), "ERR " + repr(e)[:200] + str(traceback.extract_tb(e.__traceback__)[-1])[-60:]
    return s["name"], t, im.resize(SZ, Image.LANCZOS), o[0][2]
if cmd == "sheet":
    from PIL import Image
    want = A_[1].split(",") if len(A_) > 1 and A_[1] != "-" else None; AT = float(A_[2]) if len(A_) > 2 else .85; ix = [i for i, s in enumerate(B.SCENES) if not want or s["name"] in want]
    with Pool(4) as p: r = p.map(one, ix, chunksize=1)
    if TALL:
        S = Image.new("RGB", (365 * 6, 645 * ((len(r) + 5) // 6)), (90, 90, 90))
        for n, (nm, t, im, bad) in enumerate(r): S.paste(im, (n % 6 * 365, n // 6 * 645)); print(nm, f"{t:.1f}", bad or "ok")
        S.save(f"{R}/s0.jpg", quality=86); sys.exit()
    for G_ in range(0, len(r), 15):
        q = r[G_:G_ + 15]; S = Image.new("RGB", (1935, 365 * ((len(q) + 2) // 3)), (90, 90, 90))
        for n, (nm, t, im, bad) in enumerate(q): S.paste(im, ((n % 3) * 645, (n // 3) * 365)); print(nm, f"{t:.1f}", bad or "ok")
        S.save(f"{R}/s{G_ // 15}.jpg", quality=84)
if cmd == "part":
    f0, f1 = [int(round((B.TOTAL if x == "end" else float(x)) * B.FPS)) for x in A_[1:3]]; out = A_[3]
    p = subprocess.Popen(["ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{B.W}x{B.H}", "-r", str(B.FPS), "-i", "pipe:0", "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p", "-g", "60", out + ".part.mp4"], stdin=subprocess.PIPE)
    with Pool(int(A_[4]) if len(A_) > 4 else 4) as pool:
        for by in pool.imap(B.render_frame, range(f0, f1), chunksize=3): p.stdin.write(by)
    p.stdin.close(); p.wait(); os.replace(out + ".part.mp4", out); print("done", f1 - f0, "frames")
if cmd == "goals":
    """Every rebuilt goal measured: where the ball really is when he hits it, his foot, and where it crosses the line."""
    import scenes6 as S, numpy as np, anim6 as A
    for q in S.GOALS:
        foot, zone, corner = q["how"].split(); px, pz = q["start"]; J = S._strike(A.TC, foot == "L", px, pz, 0); toe = J["toe" + foot]; gap = np.hypot(toe[0] - px, toe[2] - pz); ok = gap < .25 and (zone != "PEN" or (px, pz) == (-11., 0.)) and (zone != "OUT" or px < -16.5) and abs(q["end"][1]) < 3.55 and q["end"][0] < 2.33
        print("ok " if ok else "BAD", q["bug"], q["minute"], q["how"], f"ball {-px:.0f} m out, {abs(pz):.1f} m {'right' if pz > 0 else 'left' if pz < 0 else 'centre'}; boot {gap * 100:.0f} cm from it")

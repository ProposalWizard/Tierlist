"""Every photo the films use, onto disk first (.recordings/fulltime-photos), whole or not at all. python3 fetch.py  (31 Dec: four workers fetching one photo at once broke the Leeds render)."""
import json, os, re, subprocess, glob
from multiprocessing.pool import ThreadPool; from PIL import Image
H = os.path.dirname(os.path.abspath(__file__)); P = os.path.abspath(H + "/../../../../../.recordings/fulltime-photos") + "/"; os.makedirs(P, exist_ok=True); PJ = json.load(open(H + "/games/photos.json")); src = "".join(open(f).read() for f in glob.glob(H + "/games/*.py") + glob.glob(H + "/games/looks.json"))
ids = [i for i in PJ if re.search(rf"\b{i}\b", src)]
def ok(f):
    try: Image.open(f).load(); return True
    except Exception: return False
def go(i):
    f = f"{P}p{i}.jpg"
    if os.path.exists(f) and ok(f): return
    t = f + ".part"; subprocess.run(["curl", "-sS", "-L", "-m", "25", "--retry", "2", "-A", "Mozilla/5.0", PJ[i]["url"], "-o", t])
    if ok(t): os.replace(t, f)
    else: return i
bad = [x for x in ThreadPool(8).map(go, ids) if x]; print(len(ids), "photos", "FAILED " + str(bad) if bad else "all whole")

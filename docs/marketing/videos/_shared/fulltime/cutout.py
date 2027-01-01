"""The men cut out of their photos, into .recordings/fulltime-cuts/pN.png (on disk: a restart empties RAM, twice on 31 Dec). python3 cutout.py <game> [<game> ...]. RUN ALONE: beside 3D drawing it ran the machine out of memory (31 Dec)."""
import json, os, subprocess, sys
H = os.path.dirname(os.path.abspath(__file__)); D = "/dev/shm/ft/"; C = os.path.abspath(H + "/../../../../../.recordings/fulltime-cuts") + "/"; os.makedirs(C, exist_ok=True); os.makedirs(D, exist_ok=True); PJ = json.load(open(H + "/games/photos.json")); LK = json.load(open(H + "/games/looks.json"))
ids = [] if sys.argv[1] == "--one" else [i for g in sys.argv[1:] for i in dict.fromkeys(str(v) for v in LK[g]["men"].values()) if not os.path.exists(f"{C}p{i}.png")]
os.environ.pop("U2NET_HOME", None); os.environ.update(REMBG_HOME="/root/.rembg", MODEL_CHECKSUM_DISABLED="1")          # the model is on disk already: never download a second 970 MB copy
def one(i):
    from rembg import new_session, remove; from PIL import Image; import onnxruntime as o
    so = o.SessionOptions(); so.enable_cpu_mem_arena = False; so.enable_mem_pattern = False
    from rembg.sessions.birefnet_general import BiRefNetSessionGeneral as B
    f = f"{D}p{i}.jpg"
    if not os.path.exists(f): subprocess.run(["curl", "-sS", "-L", "-m", "25", "-A", "Mozilla/5.0", PJ[i]["url"], "-o", f], check=True)
    im = Image.open(f).convert("RGB"); im.thumbnail((1600, 1600)); remove(im, session=B("birefnet-general", so)).save(f"{C}p{i}.png"); print(i, flush=True)
if sys.argv[1] == "--one": one(sys.argv[2]); sys.exit()
bad = [i for i in dict.fromkeys(ids) if subprocess.run([sys.executable, __file__, "--one", i]).returncode]          # one process each: the model keeps its memory, two in a row filled the machine
print("CUTS READY" if not bad else f"FAILED {bad}")

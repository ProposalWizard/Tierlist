"""The men cut out of their photos, into /dev/shm/ft/cut/pN.png (RAM: a restart empties it, so make.sh may call this first). python3 cutout.py <game> [<game> ...]. RUN ALONE: beside 3D drawing it ran the machine out of memory (31 Dec)."""
import json, os, subprocess, sys
H = os.path.dirname(os.path.abspath(__file__)); D = "/dev/shm/ft/"; os.makedirs(D + "cut", exist_ok=True); PJ = json.load(open(H + "/games/photos.json")); LK = json.load(open(H + "/games/looks.json"))
ids = [i for g in sys.argv[1:] for i in dict.fromkeys(str(v) for v in LK[g]["men"].values()) if not os.path.exists(f"{D}cut/p{i}.png")]
os.environ.pop("U2NET_HOME", None); os.environ.update(REMBG_HOME="/root/.rembg", MODEL_CHECKSUM_DISABLED="1")          # the model is on disk already: never download a second 970 MB copy
if ids:
    from rembg import new_session, remove; from PIL import Image; import io
    S = new_session("birefnet-general")
    for i in dict.fromkeys(ids):
        f = f"{D}p{i}.jpg"
        if not os.path.exists(f): subprocess.run(["curl", "-sS", "-L", "-m", "25", "-A", "Mozilla/5.0", PJ[i]["url"], "-o", f], check=True)
        im = Image.open(f).convert("RGB"); im.thumbnail((1600, 1600)); remove(im, session=S).save(f"{D}cut/p{i}.png"); print(i, flush=True)
print("CUTS READY")

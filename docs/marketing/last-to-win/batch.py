"""Render every last-to-win config that is not done yet, one after another, then put each on Frame.io.
    python3 batch.py [id ...]          (no ids: every config, in IDEAS order; a config whose trophy file is missing waits)
For each: engine.py renders the video + cover, a check sheet (a frame every 3 s + the cover) is saved as check.jpg for a person
to look at, then frameio_kib.py lib uploads both to Knowitball/Short Form/Last To Win/<Competition>/<Bucket>/ with the caption.
Progress: done.json (id -> Frame.io link). Re-running skips anything in done.json."""
import json, os, subprocess, sys
D = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(D + "/../../..")
DONE = D + "/done.json"; PY = os.path.expanduser("~/.local/share/uv/tools/frameio-mcp/bin/python")
PLAT = os.environ.get("PLATFORM") or None              # PLATFORM=FB|TT: the engagement version for that platform (engine.py ASK)
ids = sys.argv[1:] or [l.split("|")[1].strip() for l in open(D + "/IDEAS.md") if l.startswith("| ") and not l.startswith("| id")]
def folder_of(cfg):   # Harry 14 Dec: "too many folders now, just do leagues, players, and wildcard"
    c = cfg["competition"]
    if c == "Players": return "Players"
    if c in ("Mash-ups", "EFL", "Champions League", "Europa League", "FA Cup", "World Cup", "Euros"): return "Wildcard"
    return "Leagues"
for cid in ids:
    done = json.load(open(DONE)) if os.path.exists(DONE) else {}
    dk = cid + (f"@{PLAT}" if PLAT else "")
    if dk in done or cid.startswith("_"): continue
    cfg = json.load(open(f"{D}/configs/{cid}.json")); wk = f"{REPO}/.recordings/last-to-win/{cid}"
    if cfg.get("trophy") and not os.path.exists(f"{REPO}/.recordings/last-to-win/assets/{cfg['trophy']}"):
        print("WAIT (no trophy yet)", cid, flush=True); continue
    if not os.environ.get("NORENDER"):   # NORENDER=1: the video is already made and looked at, only file it
        r = subprocess.run([sys.executable, D + "/engine.py", "--cfg", f"{D}/configs/{cid}.json"], capture_output=True, text=True, env=dict(os.environ, PLATFORM=PLAT or ""))
        if r.returncode: print("FAILED", cid, r.stderr[-600:], flush=True); continue
    mp4 = f"{wk}/{cid}" + (f"-{PLAT}" if PLAT else "") + ".mp4"; cap = lambda t: " ".join(w[:1].upper() + w[1:].lower() for w in t.split())
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", mp4, "-vf", "fps=1/3,scale=180:-1,tile=8x2", "-frames:v", "1", wk + "/check" + (f"-{PLAT}" if PLAT else "") + ".jpg"])
    run = json.load(open(wk + "/run.json"))
    # short-codes.json: every video its own code, in the order made; a remake keeps the code and is the next v (Harry 14 Dec)
    sys.path.insert(0, REPO + "/docs/marketing/videos/_shared"); import codes
    STAKE = {"Win": "Winner", "Relegation": "Relegation", "Sacked": "Manager Sacked", "Points deduction": "100 Point Deduction", "Takeover": "Saudi Takeover",
             "Promotion": "Promoted", "Invincible": "Invincibles", "Transfer window": "£1 Billion January", "Banned": "Banned From Europe",
             "Greatest club": "Greatest Club", "Greatest nation": "Greatest Nation", "Best": "Best Club"}
    title = cfg.get("short") or f"{cfg['competition']} {STAKE.get(cfg['bucket'], cfg['bucket'])}"
    code = codes.code_for("ltw:" + cid, title)
    ver = (json.load(open(DONE)) if os.path.exists(DONE) else {}).get("_versions", {}).get(cid, 0) + (0 if PLAT else 1)   # a platform version shares the edit's v
    name = codes.file_name(code, title, max(ver, 1), platform=PLAT)
    up = subprocess.run([PY, REPO + "/docs/marketing/videos/_shared/frameio_kib.py", "lib", mp4, name, wk + "/cover.jpg",
                         cfg["caption"] + f"  [last one left: {cap(run['last'])}]", folder_of(cfg)], capture_output=True, text=True, cwd=REPO)
    link = next((l.split()[-1] for l in up.stdout.splitlines() if l.startswith("VIEW")), None)
    if not link: print("UPLOAD FAILED", cid, up.stderr[-400:], flush=True); continue
    done = json.load(open(DONE)) if os.path.exists(DONE) else {}
    done[dk] = dict(link=link, last=run["last"], seed=run["seed"], length=run["total"], name=name)
    if not PLAT: done.setdefault("_versions", {})[cid] = ver
    json.dump(done, open(DONE, "w"), indent=1, sort_keys=True); print("DONE", cid, run["last"], run["total"], link, flush=True)

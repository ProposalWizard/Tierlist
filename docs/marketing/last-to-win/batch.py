"""Render every last-to-win config that is not done yet, one after another, then put each on Frame.io.
    python3 batch.py [id ...]          (no ids: every config, in IDEAS order; a config whose trophy file is missing waits)
For each: engine.py renders the video + cover, a check sheet (a frame every 3 s + the cover) is saved as check.jpg for a person
to look at, then frameio_kib.py lib uploads both to Knowitball/Short Form/Last To Win/<Competition>/<Bucket>/ with the caption.
Progress: done.json (id -> Frame.io link). Re-running skips anything in done.json."""
import json, os, subprocess, sys
D = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(D + "/../../..")
DONE = D + "/done.json"; PY = os.path.expanduser("~/.local/share/uv/tools/frameio-mcp/bin/python")
ids = sys.argv[1:] or [l.split("|")[1].strip() for l in open(D + "/IDEAS.md") if l.startswith("| ") and not l.startswith("| id")]
for cid in ids:
    done = json.load(open(DONE)) if os.path.exists(DONE) else {}
    if cid in done or cid.startswith("_"): continue
    cfg = json.load(open(f"{D}/configs/{cid}.json")); wk = f"{REPO}/.recordings/last-to-win/{cid}"
    if cfg.get("trophy") and not os.path.exists(f"{REPO}/.recordings/last-to-win/assets/{cfg['trophy']}"):
        print("WAIT (no trophy yet)", cid, flush=True); continue
    r = subprocess.run([sys.executable, D + "/engine.py", "--cfg", f"{D}/configs/{cid}.json"], capture_output=True, text=True)
    if r.returncode: print("FAILED", cid, r.stderr[-600:], flush=True); continue
    mp4 = f"{wk}/{cid}.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", mp4, "-vf", "fps=1/3,scale=180:-1,tile=8x2", "-frames:v", "1", wk + "/check.jpg"])
    run = json.load(open(wk + "/run.json"))
    cap = lambda t: " ".join(w[:1].upper() + w[1:].lower() for w in t.split())     # "EUROPE'S" -> "Europe's" (not .title())
    # NAMING.md: <code> - <title> - Short - v<n> - 9x16; the whole series is code 006 (Last To Stay); a remake = the same name, next v
    ver = (json.load(open(DONE)) if os.path.exists(DONE) else {}).get("_versions", {}).get(cid, 0) + 1
    title = f"{cfg['competition']} - {cap(cfg['title'][0])} {cap(cfg['title'][1])}"
    name = f"006 - {title} - Short - v{ver} - 9x16.mp4"
    up = subprocess.run([PY, REPO + "/docs/marketing/videos/_shared/frameio_kib.py", "lib", mp4, name, wk + "/cover.jpg",
                         cfg["caption"] + f"  [last one left: {cap(run['last'])}]"], capture_output=True, text=True, cwd=REPO)
    link = next((l.split()[-1] for l in up.stdout.splitlines() if l.startswith("VIEW")), None)
    if not link: print("UPLOAD FAILED", cid, up.stderr[-400:], flush=True); continue
    done = json.load(open(DONE)) if os.path.exists(DONE) else {}
    done[cid] = dict(link=link, last=run["last"], seed=run["seed"], length=run["total"], name=name)
    done.setdefault("_versions", {})[cid] = ver
    json.dump(done, open(DONE, "w"), indent=1, sort_keys=True); print("DONE", cid, run["last"], run["total"], link, flush=True)

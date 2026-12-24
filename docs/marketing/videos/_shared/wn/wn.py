#!/usr/bin/env python3
"""Where-are-they-now pipeline, one command per step (Harry, 24 Dec 2026: "let's make quite a few versions of where are
they now and store them on frame, that way I can delete all the generations in one go"). Method = v75 Liverpool 2019.

A video folder docs/marketing/videos/vNN-<slug>/ holds:
  draft.json   {"code","slug","photo","photo_source","hook","cover_line1","caption","cover_crop":[x0,y0,x1,y1],
                "players":[{"name","row":"front|back","face":[x,y,w],"badge","who","kit"}]}
               badge: a club file in .recordings/where-now-badges, or "retired" / "free". "same": true = same club as in
               the photo (no edit). who = how to point at him in a crop; kit = the new kit in words.
Steps (python3 wn.py <step> <folder>):
  faces   -> faces.jpg: OpenCV boxes on the photo, to fill draft faces by hand
  masks   -> SAM outline per player (.recordings/<slug>/pmask/<name>.png) + masks.jpg overlay
  crops   -> 9:16 crops of each changing player (.recordings/<slug>/hfcrops/<pfx>_<name>.jpg) + hf_requests.json
  put     -> PUT the crops to the upload URLs a media_upload call printed (read from this session's transcript)
  fetch   -> download results listed in hf_results.json {name: url}, trim borders, fit, report alignment
  build   -> players.json, kitswap video (v70 builder), bell music, loudnorm, cover, final file name
  frame   -> upload video (+ cover, caption) to Bank/Where Are They Now, and the Higgsfield pictures to
             Bank/Where Are They Now/Higgsfield edits/<code> so the generations can be deleted on Higgsfield
"""
import json, os, re, sys, glob, subprocess
import numpy as np
from PIL import Image

ROOT = "/home/user/Tierlist"
SH = ROOT + "/docs/marketing/videos/_shared"
PY_FRAME = os.path.expanduser("~/.local/share/uv/tools/frameio-mcp/bin/python")
KEEP = ("Keep his face, hair, skin, hands, pose, boots and body shape exactly the same. "
        "Keep everyone else and the background exactly the same. Keep the framing exactly the same, full bleed, no border.")
NOLOGO = "with no sponsor, no badge, no logos, no writing and no numbers."


def load(folder):
    d = json.load(open(os.path.join(folder, "draft.json")))
    d["rec"] = f".recordings/{d['slug']}"
    os.makedirs(os.path.join(ROOT, d["rec"]), exist_ok=True)
    return d


def changing(p):
    return p["badge"] not in ("retired", "free") and not p.get("same")


def faces(folder):
    import cv2
    d = load(folder)
    im = cv2.imread(os.path.join(ROOT, d["photo"])); g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
    c = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
    fs = sorted(c.detectMultiScale(g, 1.05, 5, minSize=(max(30, im.shape[1] // 60),) * 2).tolist())
    for x, y, w, h in fs:
        cv2.rectangle(im, (x, y), (x + w, y + h), (0, 255, 255), 3)
        cv2.putText(im, f"{x},{y},{w}", (x, y - 6), 0, max(0.6, w / 110), (255, 255, 0), 2)
    for p in d.get("players", []):
        if p.get("face"):
            x, y, w = p["face"]; cv2.rectangle(im, (x, y), (x + w, y + w), (0, 0, 255), 2)
            cv2.putText(im, p["name"], (x, y + w + 22), 0, max(0.6, w / 110), (0, 0, 255), 2)
    out = os.path.join(ROOT, d["rec"], "faces.jpg"); cv2.imwrite(out, im); print(fs); print(out)


def masks(folder):
    d = load(folder)
    draft = {"players": [{"name": p["name"], "chest": [p["face"][0] + p["face"][2] / 2,
                          p["face"][1] + p["face"][2] / 2 + 1.55 * 1.7 * p["face"][2]], "size": 1.7 * p["face"][2]}
                         for p in d["players"]]}
    tmp = os.path.join(ROOT, d["rec"], "_maskdraft.json"); json.dump(draft, open(tmp, "w"))
    subprocess.run([sys.executable, SH + "/wn/person_masks.py", os.path.join(ROOT, d["photo"]), tmp,
                    os.path.join(ROOT, d["rec"], "pmask"), ",".join(p["name"] for p in d["players"])], check=True)
    cols = [(255, 0, 0), (0, 255, 0), (0, 0, 255), (255, 255, 0), (255, 0, 255), (0, 255, 255), (255, 128, 0),
            (128, 0, 255), (0, 128, 255), (255, 255, 255), (128, 255, 0), (255, 128, 128)]
    im = np.asarray(Image.open(os.path.join(ROOT, d["photo"])).convert("RGB")).astype(float); out = im.copy()
    for p, c in zip(d["players"], cols):
        m = np.asarray(Image.open(os.path.join(ROOT, d["rec"], "pmask", p["name"] + ".png"))) > 128
        out[m] = out[m] * 0.45 + np.array(c) * 0.55
    o = Image.fromarray(out.astype("uint8")); o.thumbnail((1800, 1400)); o.save(os.path.join(ROOT, d["rec"], "masks.jpg"))
    print(os.path.join(ROOT, d["rec"], "masks.jpg"))


def crops(folder):
    d = load(folder)
    im = Image.open(os.path.join(ROOT, d["photo"])).convert("RGB"); W, H = im.size
    fw = float(np.median([p["face"][2] for p in d["players"]]))
    top = max(0, int(min(p["face"][1] for p in d["players"]) - 1.6 * fw))
    h = int(min(H - top, 12.5 * fw)); w = int(round(h * 9 / 16))
    outd = os.path.join(ROOT, d["rec"], "hfcrops"); os.makedirs(outd, exist_ok=True)
    pfx = d["code"] + "wn"; cr = {}; reqs = []
    for i, p in enumerate([p for p in d["players"] if changing(p)]):
        x, y, f = p["face"]; cx = x + f / 2
        x0 = int(max(0, min(W - w, cx - w / 2)))
        cr[p["name"]] = [x0, top, w, h]
        im.crop((x0, top, x0 + w, top + h)).save(f"{outd}/{pfx}_{p['name']}.jpg", quality=95)
        extra = (" " + p["extra"]) if p.get("extra") else ""
        reqs.append({"index": i, "name": p["name"], "file": f"{pfx}_{p['name']}.jpg",
                     "prompt": f"Edit this photo. Change ONLY the kit of {p['who']}: give him {p['kit']}, {NOLOGO} {KEEP}{extra}"})
    json.dump(cr, open(outd + "/crops.json", "w"), indent=1)
    json.dump({"requests": reqs}, open(os.path.join(folder, "hf_requests.json"), "w"), indent=1)
    print(f"{len(reqs)} crops {w}x{h} in {outd}; filenames:", [r["file"] for r in reqs])


def put(folder):
    """Upload each crop to the presigned URL printed by the latest media_upload call that named it."""
    d = load(folder); req = json.load(open(os.path.join(folder, "hf_requests.json")))
    txt = ""
    for f in sorted(glob.glob("/root/.claude/projects/-home-user-Tierlist/*.jsonl"), key=os.path.getmtime)[-1:]:
        txt = open(f).read()
    for r in req["requests"]:
        hits = re.findall(r"--data-binary @" + re.escape(r["file"]) + r" '(https://upload\.higgsfield\.ai/[^']+)'", txt)
        assert hits, "no upload URL for " + r["file"]
        url = hits[-1].replace("\\u0026", "&")
        r["media_id"] = re.search(r"/([0-9a-f-]{36})\.jpg", url).group(1)
        for k in range(4):
            code = subprocess.run(["curl", "-s", "-o", "/dev/null", "-w", "%{http_code}", "-X", "PUT", "-H", "Content-Type: image/jpeg",
                                   "-H", "If-None-Match: *", "--data-binary", "@" + os.path.join(ROOT, d["rec"], "hfcrops", r["file"]), url],
                                  capture_output=True, text=True).stdout
            if code in ("200", "412"): break
        print(r["name"], code, r["media_id"])
    json.dump(req, open(os.path.join(folder, "hf_requests.json"), "w"), indent=1)


def fetch(folder):
    d = load(folder); res = json.load(open(os.path.join(folder, "hf_results.json")))
    outd = os.path.join(ROOT, d["rec"], "hf"); os.makedirs(outd, exist_ok=True)
    pfx = d["code"] + "wn"; report = {}
    for n, url in res.items():
        raw = f"{outd}/{n}.png"
        if not os.path.exists(raw): subprocess.run(["curl", "-s", "-o", raw, url], check=True)
        a = Image.open(os.path.join(ROOT, d["rec"], "hfcrops", f"{pfx}_{n}.jpg")).convert("RGB")
        b = Image.open(raw).convert("RGB"); B = np.asarray(b).astype(int); nw = B.min(2) < 235
        rows = np.where(nw.mean(1) > 0.5)[0]; cols = np.where(nw.mean(0) > 0.5)[0]
        if len(rows) and len(cols):
            bb = (cols.min(), rows.min(), cols.max() + 1, rows.max() + 1)
            if bb != (0, 0, b.width, b.height): b = b.crop(bb)
        b = b.resize(a.size, Image.LANCZOS); b.save(f"{outd}/{n}_fit.png")
        diff = float(np.median(np.abs(np.asarray(a).astype(int) - np.asarray(b).astype(int)).mean(2)))
        report[n] = round(diff, 1); print(f"{n:<14} median diff {diff:.1f}" + ("   <-- MISALIGNED, re-run" if diff > 5 else ""))
    # side-by-side sheet
    ns = list(res); th = 520
    ims = [Image.open(f"{outd}/{n}_fit.png").convert("RGB") for n in ns]
    ims = [i.resize((int(i.width * th / i.height), th)) for i in ims]
    sheet = Image.new("RGB", (sum(i.width for i in ims), th)); x = 0
    for i in ims: sheet.paste(i, (x, 0)); x += i.width
    sheet.save(os.path.join(ROOT, d["rec"], "hf_sheet.jpg")); print(os.path.join(ROOT, d["rec"], "hf_sheet.jpg"))
    json.dump(report, open(os.path.join(folder, "hf_align.json"), "w"), indent=1)


def build(folder):
    d = load(folder); rec = d["rec"]
    crops_ = json.load(open(os.path.join(ROOT, rec, "hfcrops", "crops.json")))
    ph = Image.open(os.path.join(ROOT, d["photo"])).convert("RGB")
    order = sorted(d["players"], key=lambda p: p["face"][0])
    ps = []
    for p in order:
        n = p["name"]; m = f"{rec}/pmask/{n}.png"
        e = {"name": n, "row": p["row"], "face": p["face"], "badge": p["badge"], "mask": m, "flash_masks": []}
        if p.get("same"):
            x, y, w = p["face"]; box = [max(0, x - 2 * w), max(0, y - w), 5 * w, min(ph.height - max(0, y - w), 12 * w)]
            os.makedirs(os.path.join(ROOT, rec, "paint"), exist_ok=True)
            ph.crop((box[0], box[1], box[0] + box[2], box[1] + box[3])).save(os.path.join(ROOT, rec, "paint", n + "_same.png"))
            e["edit"] = {"img": f"{rec}/paint/{n}_same.png", "crop": box, "region_mask": [m], "grow": 4, "thr": 10, "close": 2, "feather": 1.5}
            if p["row"] == "back": e["badge_dx"] = 0; e["badge_down"] = 1.75
        elif changing(p):
            e["edit"] = {"img": f"{rec}/hf/{n}_fit.png", "crop": crops_[n], "region_mask": [m], "grow": 12}
            if p.get("keep_boxes"): e["edit"]["keep_boxes"] = p["keep_boxes"]
        for k in ("badge_dx", "badge_down", "badge_scale"):
            if k in p: e[k] = p[k]
        ps.append(e)
    json.dump({"players": ps}, open(os.path.join(folder, "players.json"), "w"), indent=1)
    H = ph.height
    fy0 = min(p["face"][1] for p in d["players"]); fw = float(np.median([p["face"][2] for p in d["players"]]))
    v = {"photo": d["photo"], "photo_source": d.get("photo_source", ""), "hook": d["hook"], "cover_line1": d["cover_line1"],
         "n": len(ps), "order": [], "sub": "WHERE ARE THEY NOW?", "question": d.get("question", "WHO HAD THE BEST CAREER?"),
         "squad": [{"name": p["name"], "badge": p["badge"]} for p in order], "recordings": rec,
         "crop_y": d.get("crop_y", [max(0, int(fy0 - 1.8 * fw)), H]), "hook_sizes": [80, 74], "hook_until": 0.85,
         "pan_start": 0.45, "bpm": 160, "beats_per_swap": 3, "first_swap": 0.9, "hold": 1.3, "code": d["code"]}
    v.update(d.get("video", {}))
    json.dump(v, open(os.path.join(folder, "video.json"), "w"), indent=1)
    subprocess.run([sys.executable, ROOT + "/docs/marketing/videos/v70-united-2021-where-now/kitswap.py", folder], check=True)
    name = os.path.basename(folder); R = os.path.join(ROOT, rec)
    raw = f"{R}/{name}.mp4"
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", raw],
                               capture_output=True, text=True).stdout)
    gap = 60 / v["bpm"] * v["beats_per_swap"]; sw = [v["first_swap"] + i * gap for i in range(len(ps))]
    grey = [str(i + 1) for i, p in enumerate(order) if p["badge"] in ("retired", "free")]
    subprocess.run([sys.executable, SH + "/wn_music.py", "--swaps", ",".join(f"{s:.3f}" for s in sw), "--dur", f"{dur:.3f}",
                    "--out", f"{R}/music.wav", "--grey", ",".join(grey), "--question", f"{sw[-1] + 0.55:.3f}"], check=True)
    ver = d.get("version", 1)
    final = f"{R}/{d['code']} - {d['title']} Where Are They Now - v{ver}.mp4"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-i", f"{R}/music.wav", "-map", "0:v", "-map", "1:a", "-c:v", "copy",
                    "-c:a", "aac", "-b:a", "192k", "-af", "loudnorm=I=-14:TP=-1.5", "-shortest", final], check=True)
    cc = d.get("cover_crop")
    cmd = [sys.executable, ROOT + "/docs/marketing/videos/v67-united-where-now/cover.py", "--photo", os.path.join(ROOT, d["photo"]),
           "--out", f"{R}/cover.jpg", "--line1", d["cover_line1"]]
    if cc: cmd += ["--crop", ",".join(str(int(c)) for c in cc)]
    if d.get("cover_fx") is not None: cmd += ["--fx", str(d["cover_fx"])]
    subprocess.run(cmd, check=True)
    # contact sheet
    ts = np.linspace(1.0, dur - 0.4, 7)
    ims = []
    for t in ts:
        f = f"{R}/_s.jpg"; subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{t:.2f}", "-i", final, "-frames:v", "1", "-vf", "scale=300:-1", f])
        ims.append(Image.open(f).copy())
    sheet = Image.new("RGB", (300 * len(ims), ims[0].height))
    for i, im in enumerate(ims): sheet.paste(im, (300 * i, 0))
    sheet.save(f"{R}/sheet.jpg"); print("FINAL", final, f"{dur:.2f}s"); print("SHEET", f"{R}/sheet.jpg")


def frame(folder):
    d = load(folder); R = os.path.join(ROOT, d["rec"]); ver = d.get("version", 1)
    final = f"{R}/{d['code']} - {d['title']} Where Are They Now - v{ver}.mp4"
    name = os.path.splitext(os.path.basename(final))[0]
    subprocess.run([PY_FRAME, SH + "/frameio_kib.py", "short", final, name, f"{R}/cover.jpg", "Where Are They Now", d["caption"]], check=True)
    code = f"""
import asyncio, sys, glob, os
sys.path.insert(0, {SH!r}); import frameio_kib as K
async def main():
    fr = K.f(); kb = await K.folder(fr, K.ROOT, 'Knowitball')
    dst = await K.mkpath(fr, kb, 'Short Form/Bank/Where Are They Now/Higgsfield edits/{d['code']} - {d['title']}')
    for p in sorted(glob.glob({R!r} + '/hf/*.png')):
        if p.endswith('_fit.png'): continue
        await K.upload_local_file(fr, K.A, dst, p, name=os.path.basename(p)); print('up', os.path.basename(p))
asyncio.run(main())
"""
    subprocess.run([PY_FRAME, "-c", code], check=True)


if __name__ == "__main__":
    step, folder = sys.argv[1], os.path.abspath(sys.argv[2])
    {"faces": faces, "masks": masks, "crops": crops, "put": put, "fetch": fetch, "build": build, "frame": frame}[step](folder)

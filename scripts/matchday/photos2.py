"""Player photos for the Team of the Night video (Harry, 2 Dec 2026): pre-fetch DURING the matches, slowly, cached.
  python3 scripts/matchday/photos2.py 20261202            every STARTER in that day's Premier League games (line-ups from ESPN)
  python3 scripts/matchday/photos2.py --names "Name|Club" ...   just these players
Cache: .recordings/ratings-photos/<slug>/  raw.jpg (the Commons file, 1280 wide), cut.png (cut-out, cropped to head and chest),
meta.json {status: ok|none, why, file, author, licence, page}. A cached player is never asked for again (delete the folder to retry).
Only free licences (CC BY, CC BY-SA, CC0, public domain), read from the file's own page on Wikimedia Commons. No AI faces, ever.
Wikimedia etiquette: one request every 2.5 s, a named User-Agent, long back-off on HTTP 429.
"""
import json, os, re, sys, time, urllib.request, urllib.parse, unicodedata

UA = {"User-Agent": "KnowitballBot/1.0 (https://knowitball.co.uk; knowitballcontact@gmail.com)"}   # contact address, Harry's yes 2 Dec 2026
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
CACHE = REPO + "/.recordings/ratings-photos"
GAP = float(os.environ.get("GAP", "4")); LAST = [0.0]

def slug(n): return re.sub(r"[^A-Za-z0-9]+", "_", unicodedata.normalize("NFKD", n).encode("ascii", "ignore").decode()).strip("_")

def wget(url, binary=False, tries=4):
    for k in range(tries):
        wait = GAP - (time.time() - LAST[0])
        if wait > 0: time.sleep(wait)
        LAST[0] = time.time()
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=25) as r:
                b = r.read(); return b if binary else json.loads(b)
        except Exception as e:
            if "429" in str(e) and "wiki" in url: open(CACHE + "/_blocked", "w").write(time.strftime("%H:%M ") + url); raise   # told to stop: stop, for everyone
            if k == tries - 1 or "404" in str(e): raise
            ra = 0
            try: ra = int(e.headers.get("retry-after") or 0)   # do what the server asks
            except Exception: pass
            time.sleep(max(ra + 2, (20 if "429" in str(e) else 4) * (k + 1)))

def espn(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "curl/8.5.0"}), timeout=25) as r: return json.loads(r.read())

# The Wikimedia action API answers HTTP 429 to this (shared) address before the first request, so this reads the plain pages instead:
# the article's wikitext (?action=raw) for the infobox photo, Wikidata's query service as the fallback, the file's Commons page for
# the licence and author, and Special:FilePath for the picture itself.
def wtext(url):
    try: return wget(url, binary=True, tries=3).decode("utf-8", "ignore")
    except Exception as e:
        if "404" in str(e): return None
        raise

IMG_RE = re.compile(r"\|\s*image\s*=\s*(?:\[\[)?(?:File:|Image:)?\s*([^|\]\n<{}]+?\.(?:jpe?g|png))", re.I)

def find_page(name, club):
    """(title, image file name) of the footballer's English Wikipedia page, or (None, why)."""
    def look(title, hops=2):
        t = wtext("https://en.wikipedia.org/wiki/" + urllib.parse.quote(title.replace(" ", "_")) + "?action=raw")
        if not t: return None
        m = re.match(r"#REDIRECT\s*\[\[([^\]#|]+)", t.strip(), re.I)
        if m and hops: return look(m.group(1).strip(), hops - 1)
        if "football biography" not in t.lower(): return None
        im = IMG_RE.search(t); return (title, im.group(1).strip() if im else None)
    for cand in (name, name + " (footballer)"):
        r = look(cand)
        if r: break
    else:
        r = None
    if r: return r if r[1] else (None, "page has no photo")
    # the name is spelled differently on Wikipedia (accents): ask Wikipedia's own search page, take the first hit that shares the surname
    import html as H
    h = wtext("https://en.wikipedia.org/w/index.php?ns0=1&fulltext=1&search=" + urllib.parse.quote(f"{name} footballer")) or ""
    last = slug(name.split(" ")[-1]).lower()
    for t in re.findall(r'mw-search-result-heading[^>]*>\s*<a href="/wiki/([^"]+)"', H.unescape(h))[:3]:
        t = urllib.parse.unquote(t).replace("_", " ")
        if last and last in slug(t).lower():
            r = look(t)
            if r: return r if r[1] else (None, "page has no photo")
    return None, "no footballer page"

def commons(fn):
    """licence, author and a download address for a Commons file, read off its page. None if it is not on Commons."""
    fn = fn.replace(" ", "_"); h = wtext("https://commons.wikimedia.org/wiki/File:" + urllib.parse.quote(fn))
    if not h: return None
    import html as H; h = H.unescape(h)
    lic = re.search(r'class="licensetpl_short"[^>]*>([^<]+)<', h); lic = lic.group(1).strip() if lic else ""
    au = re.search(r'id="fileinfotpl_aut"[^>]*>.*?</td>\s*<td[^>]*>(.*?)</td>', h, re.S)
    artist = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", au.group(1))).strip() if au else ""
    if not artist:
        au = re.search(r'class="licensetpl_attr"[^>]*>(.*?)</span>', h, re.S); artist = re.sub(r"<[^>]+>", "", au.group(1)).strip() if au else "unknown"
    return {"licence": lic, "author": artist[:80], "source": "https://commons.wikimedia.org/wiki/File:" + fn,
            "urls": thumbs(fn)}

def thumbs(fn):
    """Wikimedia asks bots for its standard thumbnail sizes, not originals (w.wiki/GHai): 960 px, then 500 px, then the file itself (a small one)."""
    import hashlib
    h = hashlib.md5(fn.encode()).hexdigest(); q = urllib.parse.quote(fn); base = f"https://upload.wikimedia.org/wikipedia/commons"
    return [f"{base}/thumb/{h[0]}/{h[:2]}/{q}/{w}px-{q}" for w in (960, 500)] + [f"{base}/{h[0]}/{h[:2]}/{q}"]

def download(urls, path):
    for u in urls:
        try: open(path, "wb").write(wget(u, binary=True)); return True
        except Exception as e:
            if "429" in str(e): raise
    return False

SESSION = [None]; CASC = [None]

def cut_out(raw, out):
    """rembg cut-out, then crop to head and chest around the biggest face (so every card frames the player the same way)."""
    from rembg import remove, new_session; from PIL import Image; import numpy as np, cv2
    if SESSION[0] is None: SESSION[0] = new_session("isnet-general-use")
    src = Image.open(raw).convert("RGB"); im = remove(src, session=SESSION[0]); bb = im.getbbox()
    if not bb: return "nothing left after the cut"
    a = np.array(im)[:, :, 3]; bgr = cv2.cvtColor(np.array(src), cv2.COLOR_RGB2BGR)
    k = min(1.0, 640 / max(src.size)); small = cv2.resize(bgr, (round(src.width * k), round(src.height * k)))   # YuNet misses big faces at full size
    det = cv2.FaceDetectorYN_create(CACHE + "/_models/yunet.onnx", "", (small.shape[1], small.shape[0]), 0.8)   # OpenCV's YuNet face finder (from huggingface.co/opencv)
    _, fs = det.detect(small); faces = []
    for f in (fs if fs is not None else []):
        x, y, w, h = [int(v / k) for v in f[:4]]; cy, cx = min(src.height - 1, max(0, y + h // 2)), min(src.width - 1, max(0, x + w // 2))
        if w >= 50 and a[cy, cx] > 128: faces.append((x, y, w, h))   # a face on the cut-out, not in the crowd
    W, H = im.size; info = {"face": None}
    if faces:
        x, y, w, h = max(faces, key=lambda f: f[2] * f[3]); cx = x + w / 2; info["face"] = [int(x), int(y), int(w), int(h)]
        half = 2.1 * w; L, R = int(max(bb[0], cx - half)), int(min(bb[2], cx + half)); T = int(max(bb[1], y - 0.9 * h)); B = int(min(bb[3], y + 3.4 * h))
    else:
        return "no clear face in the photo"   # a headless or back-of-the-head cut-out is worse than the shirt card
    crop = im.crop((L, T, R, B)); cb = crop.getbbox()
    if not cb: return "empty crop"
    crop = crop.crop(cb)
    if info["face"]: f = info["face"]; info["face_cut"] = [f[0] - L - cb[0], f[1] - T - cb[1], f[2], f[3]]
    if crop.width < 260 or crop.height < 300: return f"too small after the crop ({crop.width}x{crop.height})"
    crop.save(out); info["size"] = list(crop.size); info["bottom_cut"] = bool(B < bb[3]); return info

def one(name, club):
    d = f"{CACHE}/{slug(name)}"; meta = d + "/meta.json"
    if os.path.exists(meta):
        m = json.load(open(meta))
        if os.environ.get("RECUT") and os.path.exists(d + "/raw.jpg") and os.path.getsize(d + "/raw.jpg") > 1000 and m.get("licence") and re.match(r"^(CC BY(-SA)? [0-9.]+|CC0|Public domain|Attribution$)", m["licence"]):
            r = cut_out(d + "/raw.jpg", d + "/cut.png"); [m.pop(k, None) for k in ("face", "face_cut", "why")]
            if isinstance(r, str): m["why"] = r; m["status"] = "none"
            else: m.update(r); m["status"] = "ok"
            json.dump(m, open(meta, "w"), ensure_ascii=False, indent=1)
        return m
    os.makedirs(d, exist_ok=True); m = {"name": name, "club": club, "status": "none"}
    if os.path.exists(CACHE + "/_blocked"): m["why"] = "Wikimedia said stop (429): not asked"; return m   # not cached
    try:
        title, fn = find_page(name, club)
        if not title: m["why"] = fn
        else:
            c = commons(fn)
            if not c: m["why"] = "photo is not on Commons (not a free file)"
            else:
                lic = c["licence"]; m.update({"page": title, "file": fn, "author": c["author"], "licence": lic, "source": c["source"]})
                if not re.match(r"^(CC BY(-SA)? [0-9.]+|CC0|Public domain|Attribution$)", lic): m["why"] = "licence is not free: " + lic
                else:
                    r = cut_out(d + "/raw.jpg", d + "/cut.png") if download(c["urls"], d + "/raw.jpg") else "the picture would not download"
                    if isinstance(r, str): m["why"] = r
                    else: m.update(r); m["status"] = "ok"
    except Exception as e:
        m["why"] = "error: " + str(e)[:120]
        if "429" in str(e) or "timed out" in str(e): print("  (will retry next run)", name, m["why"]); return m   # not cached
    json.dump(m, open(meta, "w"), ensure_ascii=False, indent=1); return m

def starters(date):
    out = []
    for e in espn(f"https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard?dates={date}").get("events", []):
        d = espn(f"https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/summary?event={e['id']}")
        for r in d.get("rosters", []):
            for p in r.get("roster", []):
                if p.get("starter"): out.append((p["athlete"]["displayName"], r["team"]["displayName"]))
    return out

if __name__ == "__main__":
    a = sys.argv[1:]
    who = [tuple(x.split("|")) for x in a[1:]] if a[0] == "--names" else [p for d in a[0].split(",") for p in starters(d)]
    print(len(who), "players"); ok = 0
    for i, (n, c) in enumerate(who):
        m = one(n, c); ok += m["status"] == "ok"
        print(f"{i + 1:3}/{len(who)} {n:28} {c:24} {m['status']:5} {m.get('why') or (m.get('author', '') + ' · ' + m.get('licence', ''))}", flush=True)
    print("photos:", ok, "of", len(who))

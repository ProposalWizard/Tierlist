"""Club races, one league's big clubs season by season (Mikey, 23 Dec 2026): most goals / points / red cards / trophies, in the look of the Premier League red cards video.
python3 clubrace.py data LEAGUE KIND     -> .recordings/clubrace/LEAGUE-KIND.json      python3 clubrace.py make LEAGUE KIND -> the finished mp4 + thumbnail
python3 clubrace.py stills LEAGUE KIND t1,t2,...        LEAGUE: it es de en   KIND: goals points reds trophies
Goals and points: Wikipedia season tables 1992-93 on, checked against football-data.co.uk results (3 points for a win in every season, real totals after that rule came in, deductions kept).
Red cards: football-data.co.uk match files, 2005-06 on (nothing earlier there). Trophies: clubdata/trophies.py, from Wikipedia's lists of winners."""
import json, os, subprocess, sys, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(H + "/../../.."); W = REPO + "/.recordings/clubrace"; V = REPO + "/docs/marketing/videos/"; NOWY = 2026; FAST = 1.7
b = lambda d: V + d + "-trophies-assets/"
LG = {
 "it": ("SERIE A", "I1", [("JUV", "Juventus", "#2b2b2b", b("c11-italian") + "badges/juventus.png"), ("MIL", "AC Milan", "#c8102e", b("c11-italian") + "badges/milan.png"), ("INT", "Inter", "#1b4fa8", b("c11-italian") + "badges/inter.png"), ("NAP", "Napoli", "#1b8fd0", b("c11-italian") + "badges/napoli.png"), ("ROM", "Roma", "#8e1f2f", b("c11-italian") + "badges/roma.png")]),
 "es": ("LA LIGA", "SP1", [("RMA", "Real Madrid", "#b8963a", b("c02-laliga") + "rma.png"), ("BCN", "Barcelona", "#1f3f8f", b("c02-laliga") + "bcn.png"), ("ATM", "Atlético", "#d0202e", b("c02-laliga") + "atm.png"), ("VLC", "Valencia", "#ee7d10", b("c02-laliga") + "vlc.png"), ("SEV", "Sevilla", "#7d1424", H + "/../batch/badges/sevilla.png")]),
 "de": ("BUNDESLIGA", "D1", [("BAY", "Bayern", "#dc052d", b("c12-german") + "badges/bayern.png"), ("BVB", "Dortmund", "#e0b000", b("c12-german") + "badges/dortmund.png"), ("BRE", "Bremen", "#1d9e5c", b("c12-german") + "badges/werder.png"), ("S04", "Schalke", "#1c4fb5", b("c12-german") + "badges/schalke.png"), ("HSV", "Hamburg", "#2a8fd6", b("c12-german") + "badges/hamburg.png")]),
 "en": ("PREMIER LEAGUE", None, None)}
def clubs(lg):
    if lg == "en": c = json.load(open(H + "/data_redcards.json"))["clubs"]; return [dict(k) for k in c]
    return [dict(code=c, name=n, color=col, badge=os.path.abspath(p)) for c, n, col, p in LG[lg][2]]
def data(lg, kind):
    name, key, _ = LG[lg]; C = clubs(lg); six = len(C) == 6; os.makedirs(W, exist_ok=True)
    D = dict(title={"goals": f"MOST {name} GOALS", "points": f"MOST {name} POINTS", "reds": f"MOST {name} RED CARDS", "trophies": f"MOST {name} CLUB TROPHIES"}[kind], fx=True, badge=True, step=1.4, hold=.4, holdAll=True, holdFrom="", intro=1.2, outro=1.2, winSpeed=2.2,
             brand=os.path.abspath(H + "/../batch/ucl/brand.png"), brandH=104, source="", logos={}, clubs=C, tileW=260, tx=1020, nameSize=48, **(dict(rh=190, pitch=230, row0=350) if six else dict(rh=212, pitch=268, row0=366)))
    if kind == "trophies":
        sys.path.insert(0, H + "/clubdata"); import trophies as T
        S = {y: {k: T.won(k, y) for k in (c["code"] for c in C)} for y in range(1992, NOWY + 1)}; cnt = lambda y, k: len(S[y][k])
        D.update(trophyDir=W + "/trophies", barW=230, barMin=140, linger=.6, rs=-.5, mix=196 if six else 226, nameSize=36)
    else:
        s = json.load(open(H + "/clubdata/seasons.json"))[key]; f = dict(goals="g", points="p", reds="r")[kind]; y0 = 2005 if kind == "reds" else 1992
        cnt = lambda y, k: s[k].get(str(y), {}).get(f, 0); D["trophyDir"] = REPO + "/.recordings/redcards/t" if kind == "reds" else V + "c13-player-goals-assets/trophies"
        D.update(dict(barW=250, barMin=165, fan=132, nameSize=36) if kind == "reds" else dict(barW=265, barMin=165, cap=20, tw=280, tmax=56, ballH=190) if kind == "goals" else dict(barW=265, barMin=165, cap=15, tw=280, tmax=56, ballH=150, ballDy=30, plus=True, plusDx=0, plusDy=22, plusSize=54))
    ys = range(2005 if kind == "reds" else 1992, NOWY + 1); st = []
    for y in ys:
        q = dict(name=f"{y}–{(y + 1) % 100:02d}", img="redcard" if kind == "reds" else "ball", counts={c["code"]: cnt(y, c["code"]) for c in C}, club={}, sp=1 if y == NOWY else FAST)
        if kind == "trophies": q["imgs"] = {k: v for k, v in S[y].items() if v}; q["img"] = "cl"
        st.append(q)
    D["steps"] = st; tot = {c["code"]: sum(q["counts"][c["code"]] for q in st) for c in C}; D["barMax"] = max(tot.values()) * 1.02
    json.dump(D, open(f"{W}/{lg}-{kind}.json", "w"), ensure_ascii=False); print(lg, kind, len(st), "seasons", dict(sorted(tot.items(), key=lambda a: -a[1]))); return D
def sound(evp, out, kind):   # the house track + one short hit per thing that lands; made here, nothing borrowed
    import wave
    from scipy.signal import butter, lfilter
    ev = json.load(open(evp)); sr = 44100; N = int(sr * ev["dur"]); B = 60 / 132
    f = wave.open(REPO + "/.recordings/v53-every-city-chelsea/track.wav"); m = np.frombuffer(f.readframes(f.getnframes()), np.int16).reshape(-1, 2).astype(np.float32) / 32768
    a = int(4 * B * sr); L = int(round(64 * B * sr)); loop = m[a:a + L].copy(); X = int(.015 * sr); loop[:X] *= np.linspace(0, 1, X)[:, None]; loop[-X:] *= np.linspace(1, 0, X)[:, None]
    mus = np.tile(loop, (N // L + 1, 1))[:N] * .55; s = np.zeros(N, np.float32); rs = np.random.RandomState(1); bp = lambda lo, hi: butter(2, [lo / (sr / 2), hi / (sr / 2)], "band")
    def add(t, x, g):
        i = max(0, int(t * sr)); n = min(len(x), N - i)
        if n > 0: s[i:i + n] += x[:n].astype(np.float32) * g
    def slap(k): n = int(.09 * sr); t = np.arange(n) / sr; return lfilter(*bp(1100, 6500), rs.randn(n)) * np.exp(-t / .012) * .9 + np.sin(2 * np.pi * (150 + 25 * k) * t) * np.exp(-t / .03) * .7
    def kick(k): n = int(.11 * sr); t = np.arange(n) / sr; return np.sin(2 * np.pi * (95 * t + 1.6 * (1 - np.exp(-t / .012)))) * np.exp(-t / .035) + lfilter(*bp(700, 3200), rs.randn(n)) * np.exp(-t / .007) * .5   # boot on ball
    def clink(k): n = int(.5 * sr); t = np.arange(n) / sr; f0 = 1150 * 2 ** (min(k, 6) / 6); return sum(np.sin(2 * np.pi * f0 * r * t) * np.exp(-t / d) * g for r, d, g in ((1, .14, .5), (2.76, .08, .3), (5.4, .04, .2)))   # silverware
    def whistle(d): n = int(d * sr); t = np.arange(n) / sr; w = 1 + .225 * np.sign(np.sin(2 * np.pi * 34 * t)); ph = 2 * np.pi * np.cumsum(2850 + 60 * np.sin(2 * np.pi * 34 * t)) / sr; return (np.sin(ph) + .5 * np.sin(ph * 1.07)) * w * np.minimum(1, t / .01) * np.minimum(1, (d - t) / .04)
    hit, gap, g = dict(reds=(slap, .06, .5), goals=(kick, .09, .42), points=(kick, .09, .36), trophies=(clink, .06, .34))[kind]; last = -9
    for e in sorted(ev["events"], key=lambda e: e["t"]):
        if e["t"] - last >= gap: add(e["t"], hit(e["j"]), g); last = e["t"]
    add(.15, whistle(.38), .16); t0 = ev["start"]
    for d, l in ((0, .11), (.17, .11), (.34, .5)): add(t0 + d, whistle(l), .17)
    n = int(2 * sr); t = np.arange(n) / sr; add(t0, lfilter(*bp(400, 3500), rs.randn(n)) * np.minimum(1, t / .25) * np.exp(-np.maximum(0, t - 1) * 1.6), .14)
    x = mus + s[:, None]; F = int(.35 * sr); x[-F:] *= np.linspace(1, 0, F)[:, None]; x /= np.abs(x).max() / .9; tmp = out + ".raw.wav"
    w = wave.open(tmp, "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((x * 32767).astype(np.int16).tobytes()); w.close()
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af", "loudnorm=I=-14:TP=-1.5", "-ar", "44100", out], check=True); os.remove(tmp)
def thumb(lg, kind):   # the same thumbnail as the Premier League goals and red cards ones
    D = json.load(open(f"{W}/{lg}-{kind}.json")); C = D["clubs"]; name = LG[lg][0]; n = len(C); P = f"{W}/{lg}-{kind}.html"
    pos = [(90 + 311.5 * (i % 3), 790 + 304 * (i // 3)) for i in range(6)] if n == 6 else [(90 + 311.5 * i, 790) for i in range(3)] + [(246 + 311.5 * i, 1094) for i in range(2)]
    tiles = "".join(f'<div style="position:absolute;left:{x:.0f}px;top:{y}px;width:277px;height:270px;border-radius:44px;background:rgba(255,255,255,.95);box-shadow:0 14px 34px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center"><img src="file://{c["badge"]}" style="width:200px;height:200px;object-fit:contain"></div>' for (x, y), c in zip(pos, C))
    a, z = {"reds": ("redcard", "redcard"), "trophies": T2.get(lg, ("cl", "cl"))}.get(kind, ("ball", "ball")); td = D["trophyDir"]; word = dict(goals="GOALS", points="POINTS", reds="RED CARDS", trophies="TROPHIES")[kind]
    pic = lambda p, x, r: f'<div style="position:absolute;left:{x}px;top:112px;width:180px;height:190px;display:flex;align-items:center;justify-content:center"><img src="file://{td}/{p}.png" style="max-width:170px;max-height:{190 if kind == "trophies" else 160}px;transform:rotate({r}deg);filter:drop-shadow(0 14px 22px rgba(0,0,0,.5))"></div>'
    l1 = f'MOST<br><span style="color:#ffd65a">{name.replace(" ", "<br>") if lg == "en" else name}</span><br>{word}'; fs = 150
    open(P, "w").write(f'''<html><head><meta charset="utf-8"></head><body style="margin:0"><div style="position:relative;width:1080px;height:1920px;overflow:hidden;font-family:'Inter',Arial,sans-serif;color:#fff;background:radial-gradient(ellipse at 50% 40%,#5b3fd0 0%,#3a25a0 45%,#1d1250 100%)"><div style="position:absolute;inset:0;background:repeating-linear-gradient(115deg,rgba(255,255,255,.04) 0 40px,transparent 40px 120px)"></div>
<div style="position:absolute;top:{150 if lg == "en" else 205}px;width:100%;text-align:center;font-weight:900;font-size:{fs}px;line-height:{140 if lg == "en" else 160}px;letter-spacing:-5px;text-shadow:0 8px 30px rgba(0,0,0,.45);white-space:nowrap">{l1}</div>{pic(a, 56, -14)}{pic(z, 844, 14)}{tiles}
<div style="position:absolute;top:1450px;width:100%;text-align:center;font-weight:900;font-size:80px;line-height:84px;letter-spacing:-2px;text-shadow:0 4px 20px rgba(0,0,0,.5)">EVERY SEASON<br><span style="color:#5cf0c4">{D["steps"][0]["name"][:4]} – 2026</span></div><img src="file://{H}/../batch/ucl/brand.png" style="position:absolute;top:1700px;left:50%;height:100px;transform:translateX(-50%)"></div></body></html>''')
    o = f"{W}/{lg}-{kind}-thumbnail.png"; js = f'const {{chromium}}=require("/opt/node-tools/node_modules/playwright");(async()=>{{const b=await chromium.launch({{args:["--allow-file-access-from-files"]}});const p=await b.newPage({{viewport:{{width:1080,height:1920}}}});await p.goto("file://{P}");await p.waitForTimeout(500);await p.screenshot({{path:"{o}"}});await b.close()}})()'
    subprocess.run(["node", "-e", js], check=True); from PIL import Image; Image.open(o).convert("RGB").save(o[:-3] + "jpg", quality=93); os.remove(o); os.remove(P)
T2 = dict(it=("serie_a", "coppa"), es=("laliga", "copa"), de=("bundesliga", "pokal"), en=("pl", "facup"))
if __name__ == "__main__":
    cmd, lg, kind = sys.argv[1:4]; D = data(lg, kind); p = f"{W}/{lg}-{kind}"; env = dict(os.environ, HTML="players.html")
    if cmd == "stills": os.makedirs(p + "-st", exist_ok=True); subprocess.run(["node", H + "/render2.mjs", p + ".json", "/dev/null"], env=dict(env, STILLS=sys.argv[4]), cwd=p + "-st")
    if cmd == "thumb": thumb(lg, kind)
    if cmd == "make":
        thumb(lg, kind); subprocess.run(["node", H + "/events.mjs", p + ".json", p + ".ev"], check=True, cwd=H); sound(p + ".ev", p + ".wav", kind)
        subprocess.run(["node", H + "/render2.mjs", p + ".json", p + ".mp4", p + ".wav"], env=env, check=True, cwd=H)

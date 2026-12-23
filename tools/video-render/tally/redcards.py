"""Most Premier League RED CARDS, the big six (Mikey, 23 Dec 2026): the c20 "most Premier League goals" video with red cards instead of footballs.
Data: the Premier League's own stats (footballapi.pulselive.com, total_red_card per team per season; straight reds and second yellows, players only),
checked against football-data.co.uk match files 2000-01 on and against the named players per season before that.
python3 redcards.py data   -> data_redcards.json + the card picture      python3 redcards.py sound EVENTS.json OUT.wav"""
import json, os, sys, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(H + "/../../.."); W = REPO + "/.recordings/redcards"
#        MUN ARS LIV CHE TOT MCI   (0 for City also in the seasons they were not in the Premier League: 1996-2000, 2001-02)
R = {1992:(0,1,2,2,1,1),1993:(2,1,1,2,1,0),1994:(3,4,1,3,3,4),1995:(3,2,0,3,0,5),1996:(1,5,1,2,1,0),1997:(2,3,2,3,2,0),1998:(3,7,3,4,4,0),1999:(4,5,4,4,1,0),
     2000:(3,3,5,2,3,3),   # Liverpool 5: McAllister, Hamann, Murphy, Gerrard, Biscan (football-data misses Biscan at Everton)
     2001:(1,6,3,3,5,0),2002:(1,3,3,1,6,6),2003:(3,3,1,3,1,3),2004:(5,1,2,0,1,3),2005:(2,2,5,5,5,4),2006:(1,3,0,4,3,4),2007:(2,3,1,5,1,4),2008:(5,3,0,3,5,4),
     2009:(4,1,5,5,1,2),2010:(3,6,2,1,2,5),2011:(1,4,5,4,3,5),2012:(1,5,2,3,2,3),2013:(3,4,1,3,4,1),2014:(5,2,3,4,4,2),2015:(1,4,3,5,0,0),2016:(2,3,0,0,0,4),
     2017:(1,2,1,4,2,2),2018:(4,2,2,0,3,1),2019:(0,5,1,0,3,4),2020:(1,5,0,3,2,2),
     2021:(2,4,1,1,1,1),   # City 1 (Laporte v Palace); the team total says 2, the match events and players say 1
     2022:(2,0,1,3,3,1),2023:(1,2,5,4,4,2),2024:(3,6,3,2,1,2),2025:(3,0,1,8,4,0),
     2026:(2,0,2,1,1,1)}   # 2026-27 SO FAR: 16 games each, to 21 Dec 2026, both sources agree. Yoro + Martinez, Barcola + Gravenberch, Palmer, Bentancur, Foden
FAST = 1.7   # every season but the last runs this much quicker (Mikey, 23 Dec 2026); the last keeps the goals video's speed
C = ("MUN", "ARS", "LIV", "CHE", "TOT", "MCI")
def data():
    from PIL import Image, ImageDraw, ImageFilter
    S = 4; w, h = 300, 420; im = Image.new("RGBA", (w * S, h * S), (0, 0, 0, 0)); a = np.zeros((h * S, w * S, 4), np.uint8)
    yy, xx = np.mgrid[0:h * S, 0:w * S]; k = (xx / (w * S) + yy / (h * S)) / 2
    for c, (p, q) in enumerate(((255, 196), (52, 8), (52, 22))): a[..., c] = (p + (q - p) * k).astype(np.uint8)
    m = Image.new("L", im.size, 0); ImageDraw.Draw(m).rounded_rectangle([6 * S, 6 * S, (w - 6) * S, (h - 6) * S], 30 * S, fill=255); a[..., 3] = np.array(m); im = Image.fromarray(a)
    g = Image.new("RGBA", im.size, (0, 0, 0, 0)); ImageDraw.Draw(g).polygon([(0, 0), (w * S * .62, 0), (w * S * .22, h * S), (0, h * S)], fill=(255, 255, 255, 34)); g.putalpha(Image.fromarray(np.minimum(np.array(g)[..., 3], np.array(m)))); im.alpha_composite(g)
    ImageDraw.Draw(im).rounded_rectangle([9 * S, 9 * S, (w - 9) * S, (h - 9) * S], 27 * S, outline=(255, 240, 240, 255), width=11 * S); os.makedirs(W + "/t", exist_ok=True); im.resize((w, h), Image.LANCZOS).save(W + "/t/redcard.png")
    d = json.load(open(H + "/data_pl_clubs.json")); assert tuple(k["code"] for k in d["clubs"]) and {k["code"] for k in d["clubs"]} == set(C)
    d.update(title="MOST PREMIER LEAGUE RED CARDS", trophyDir=W + "/t", barMax=112, barW=250, barMin=165, holdFrom="ARS", fan=132, nameSize=48, source="", brand=os.path.abspath(H + "/../batch/ucl/brand.png"), brandH=104, outro=1.2, winSpeed=2.2,   # the real logo; the winner screen lasts 1.2 s (Mikey, 23 Dec 2026)
            
             steps=[dict(name=f"{y}–{(y + 1) % 100:02d}", img="redcard", counts=dict(zip(C, v)), club={}, sp=FAST if y < max(R) else 1) for y, v in R.items()])
    for k in d["clubs"]: k["name"] = k["name"].replace("Manchester United", "Man United")   # the long name touched the screen edge
    json.dump(d, open(H + "/data_redcards.json", "w"), ensure_ascii=False); print({c: sum(v[i] for v in R.values()) for i, c in enumerate(C)}, len(R), "seasons")
def sound(evp, out):
    import wave, subprocess
    from scipy.signal import butter, lfilter
    ev = json.load(open(evp)); sr = 44100; N = int(sr * ev["dur"]); B = 60 / 132
    f = wave.open(REPO + "/.recordings/v53-every-city-chelsea/track.wav"); m = np.frombuffer(f.readframes(f.getnframes()), np.int16).reshape(-1, 2).astype(np.float32) / 32768
    a = int(4 * B * sr); L = int(round(64 * B * sr)); loop = m[a:a + L]; X = int(.015 * sr); loop = loop.copy(); loop[:X] *= np.linspace(0, 1, X)[:, None]; loop[-X:] *= np.linspace(1, 0, X)[:, None]
    mus = np.tile(loop, (N // L + 1, 1))[:N] * .55; s = np.zeros(N, np.float32)
    def add(t, x, g):
        i = max(0, int(t * sr)); n = min(len(x), N - i)
        if n > 0: s[i:i + n] += x[:n].astype(np.float32) * g
    rs = np.random.RandomState(1)
    def slap(k):   # a card smacked down: a short click of noise on a small thud
        n = int(.09 * sr); t = np.arange(n) / sr; b, c = butter(2, [1100 / (sr / 2), 6500 / (sr / 2)], "band"); return lfilter(b, c, rs.randn(n)) * np.exp(-t / .012) * .9 + np.sin(2 * np.pi * (150 + 25 * k) * t) * np.exp(-t / .03) * .7
    def whistle(d):   # a referee's pea whistle, made here
        n = int(d * sr); t = np.arange(n) / sr; w = 1 + .45 * np.sign(np.sin(2 * np.pi * 34 * t)) * .5; ph = 2 * np.pi * np.cumsum(2850 + 60 * np.sin(2 * np.pi * 34 * t)) / sr
        return (np.sin(ph) + .5 * np.sin(ph * 1.07)) * w * np.minimum(1, t / .01) * np.minimum(1, (d - t) / .04)
    last = -9
    for e in sorted(ev["events"], key=lambda e: e["t"]):
        if e["t"] - last >= .06: add(e["t"], slap(e["j"]), .5); last = e["t"]
    add(.15, whistle(.38), .16)
    t0 = ev["start"]; add(t0, whistle(.11), .16); add(t0 + .17, whistle(.11), .16); add(t0 + .34, whistle(.5), .18)
    n = int(2.6 * sr); t = np.arange(n) / sr; b, c = butter(2, [400 / (sr / 2), 3500 / (sr / 2)], "band"); add(t0, lfilter(b, c, rs.randn(n)) * np.minimum(1, t / .25) * np.exp(-np.maximum(0, t - 1) * 1.6), .14)
    x = mus + s[:, None]; F = int(.35 * sr); x[-F:] *= np.linspace(1, 0, F)[:, None]; x /= np.abs(x).max() / .9
    tmp = out + ".raw.wav"; w = wave.open(tmp, "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((x * 32767).astype(np.int16).tobytes()); w.close()
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af", "loudnorm=I=-14:TP=-1.5", "-ar", "44100", out], check=True); os.remove(tmp)
data() if sys.argv[1] == "data" else sound(*sys.argv[2:4])

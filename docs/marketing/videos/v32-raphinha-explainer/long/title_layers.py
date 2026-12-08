"""v3 title card layers, from the thumbnail Harry picked (thumbs5 E1: a giant gold HOW? behind the players, 2022 B&W vs
2026 colour). Writes .recordings/v32long/title/{bg,how,people,labels}.png (1280x720, upscaled in the video).
    python3 title_layers.py"""
import os, sys
from PIL import Image
D = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")); sys.path.insert(0, D); os.chdir(D)
src = open(D + "/thumbs5.py").read().split('for k in ("E1"')[0]
g = {"__name__": "t5"}; exec(compile(src, "thumbs5", "exec"), g)
T = g["T"]; W, H = g["W"], g["H"]; OUT = "/home/user/Tierlist/.recordings/v32long/title/"; os.makedirs(OUT, exist_ok=True)
g["ground"]().save(OUT + "bg.png")
how = Image.new("RGBA", (W, H)); g["big_word"](how, "HOW?", 650, 250, 340, g["GOLD"], glow=(255, 170, 0)); how.save(OUT + "how.png")
pp = Image.new("RGBA", (W, H)); g["people"](pp, line=True); pp.save(OUT + "people.png")
lb = Image.new("RGBA", (W, H)); g["labels"](lb); lb.save(OUT + "labels.png"); print("ok")

# v4 (Harry: "the transition into the video shouldn't just be the thumbnail"): every piece on its own layer, so the
# title can BUILD (men arrive, HOW? slams in letter by letter, labels pop) and keep floating afterwards.
import numpy as np
from PIL import ImageDraw
mono, people_hero, year, Tm = g["mono"], g["T"].hero, g["year"], g["T"]
L = Image.new("RGBA", (W, H)); gm = mono("raph_sign_src", 700); L.alpha_composite(gm, (-90, H - gm.height + 10)); L.save(OUT + "p2022.png")
L = Image.new("RGBA", (W, H)); people_hero(L, "now_roar", 560, 430, 170); L.save(OUT + "p2026.png")
L = Image.new("RGBA", (W, H)); ImageDraw.Draw(L).line([(560, 0), (460, H)], fill=Tm.WHITE, width=10); L.save(OUT + "line.png")
# HOW? split into its letters by the empty columns in the word's mask
hw = Image.open(OUT + "how.png"); a = np.array(hw.getchannel("A")) > 40; cols = a.any(0)
f = Tm.P(340); m = Image.new("L", (W, H)); ImageDraw.Draw(m).text((650, 250), "HOW?", font=f, fill=255, anchor="mm"); mc = np.array(m).any(0)
runs, inrun = [], False
for x, v in enumerate(mc):
    if v and not inrun: s = x; inrun = True
    if not v and inrun: runs.append((s, x)); inrun = False
if inrun: runs.append((s, W))
cuts = [0] + [(runs[i][1] + runs[i + 1][0]) // 2 for i in range(len(runs) - 1)] + [W]
for i in range(len(cuts) - 1):
    Lr = Image.new("RGBA", (W, H)); Lr.paste(hw.crop((cuts[i], 0, cuts[i + 1], H)), (cuts[i], 0)); Lr.save(OUT + f"how{i}.png")
print("letters", len(cuts) - 1)
for nm, fn in (("l2022", lambda im: year(im, (130, 80), "2022", (60, 64, 74), (230, 232, 238))),
               ("l2026", lambda im: year(im, (1150, 520), "2026", Tm.GREEN, Tm.INK)),
               ("l10", lambda im: Tm.label(im, (215, 640), "10 GOALS", Tm.P(62), (230, 232, 238), Tm.INK, pad=16)),
               ("ltop", lambda im: Tm.label(im, (1020, 640), "TOP SCORER", Tm.P(72), Tm.WHITE, Tm.INK, pad=18))):
    L = Image.new("RGBA", (W, H)); fn(L); L.save(OUT + nm + ".png")
print("v4 layers ok")

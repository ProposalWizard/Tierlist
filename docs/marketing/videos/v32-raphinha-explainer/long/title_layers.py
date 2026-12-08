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

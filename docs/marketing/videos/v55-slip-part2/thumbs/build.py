#!/usr/bin/env python3
"""v55 Bellingham slip part 2: thumbnail lab rounds R1-R3, made with the thumbnail-lab skill (Harry, 14 Dec 2026).

Same tools as the Mbappé lab (../../v56-mbappe-chop/thumbs/build.py): the Cunha family first (our 6.2% thumbnail),
then copies of the niche winners, then the words.

    python3 build.py [ids]     renders to .recordings/thumbs/v55-slip-part2/lab/<id>.jpg (+ _720.jpg)
"""
import importlib.util, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("mb", os.path.join(HERE, "../../v56-mbappe-chop/thumbs/build.py"))
mb = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mb)
mb.OUT = os.path.join(mb.REPO, ".recordings/thumbs/v55-slip-part2/lab")

BELL = ".recordings/v50-dele/src/bell_cut.png"            # England away, hard stare (press photo cut-out)
BELL_POINT = ".recordings/statics/photos/cut_bellingham.png"  # Real Madrid, pointing
CUNHA_FLOOR = ".recordings/v31/photos/cut_cunha_floor.png"   # Cunha sitting on the grass, arms out
PH = ".recordings/thumbs/v55-slip-part2/photos/"
F_LAND = PH + "f3d_120.5.jpg"   # our 3D: the overhead kick landing, face down
F_KICK = PH + "f3d_117.6.jpg"   # our 3D: Euro 2024 overhead kick, keeper beaten
F_DOT = PH + "f3d_60.5.jpg"     # our 3D: centre outside the feet, STEP OR FALL
BLACK, GREEN, YELLOW, RED = mb.BLACK, mb.GREEN, mb.YELLOW, mb.RED
cw = mb.cunha_words
BELL_L = dict(cut="@tight:" + BELL, h=720, cx=980, bottom=735, crop=[0, 0, 1, 0.62])

OPTS = [
    dict(id="k1", r="R1", idea="Cunha copy: THE SLIP / PART 2, Bellingham as the new face", copies="thumb_C.jpg (6.2%)",
         spec=dict(bg=BLACK, glow="#1d2430", glow_at=(980, 360, 420), layers=[BELL_L]), words=cw("THE SLIP|PART 2", "BELLINGHAM", size=150)),
    dict(id="k2", r="R1", idea="Cunha copy with the title's words: ALWAYS ON THE FLOOR / EXPLAINED", copies="thumb_C.jpg",
         spec=dict(bg=BLACK, glow="#1d2430", glow_at=(980, 360, 420), layers=[BELL_L]), words=cw("ALWAYS ON|THE FLOOR", "EXPLAINED")),
    dict(id="k3", r="R1", idea="Cunha copy for part-1 viewers: Bellingham big, Cunha on the grass small", copies="thumb_C.jpg + v55 d",
         spec=dict(bg=BLACK, glow="#1d2430", glow_at=(980, 360, 420),
                   layers=[dict(BELL_L, cx=1010), dict(cut="@tight:" + CUNHA_FLOOR, h=250, cx=690, bottom=715)]),
         words=cw("NOT JUST|CUNHA", "THE SLIP PART 2", size=150)),
    dict(id="k4", r="R1", idea="Cunha copy, the pointing photo (Real Madrid kit): THE BELLINGHAM SLIP", copies="thumb_C.jpg",
         spec=dict(bg=BLACK, glow="#26222c", glow_at=(950, 400, 420),
                   layers=[dict(cut="@tight:" + BELL_POINT, h=560, cx=900, bottom=730)]), words=cw("THE BELLINGHAM|SLIP", "EXPLAINED")),
    dict(id="k5", r="R1", idea="Cunha copy, real face + our 3D landing as a slanted panel", copies="thumb_C.jpg + thumb_A (pitch)",
         spec=dict(bg=BLACK, panels=[dict(img=F_LAND, box=[660, 0, 1280, 720], crop=[0.20, 0.30, 0.64, 0.80], slant=40)],
                   divider=dict(x=660, slant=40, w=12, color=BLACK),
                   layers=[dict(cut="@tight:" + BELL, h=340, cx=430, bottom=720, crop=[0, 0, 1, 0.55])]),
         words=cw("ALWAYS ON|THE FLOOR", "EXPLAINED")),
    dict(id="q1", r="R2", idea="Copy The Football Story (30x subs): huge face left, two-line claim, red rule",
         copies="Sr_DxA03qyc 'HE IS F*CKED'", spec=dict(bg=["#1a0c0c", "#050505"],
         layers=[dict(cut="@tight:" + BELL, h=900, cx=330, bottom=900, crop=[0, 0, 1, 0.55])],
         text=[dict(t="ALWAYS", x=1240, y=60, size=200, w=620, font="anton", color=RED, stroke=0, anchor="tr"),
               dict(t="DOWN", x=1240, y=300, size=230, w=600, font="anton", color="#f0f0f0", stroke=0, anchor="tr")]),
         extra=[("under", 640, 1240, 610, RED, 14)]),
    dict(id="q2", r="R2", idea="Copy The Pressing Question (15x): one giant word behind the head",
         copies="eKbS6eEhDCQ 'ABSURD'", spec=dict(bg=["#0d1b3d", "#030814"], glow="#2a4fa8", glow_at=(640, 470, 380), glow_a=120,
         text=[dict(t="FLOOR", x=640, y=-10, size=330, w=1240, font="black", stroke=0, anchor="tc", under=True)],
         layers=[dict(cut="@tight:" + BELL, h=640, cx=640, bottom=740, crop=[0, 0, 1, 0.5])])),
    dict(id="q3", r="R2", idea="Copy Number 9 (37x): the match picture (our Euro 2024 overhead kick), words across the top",
         copies="pSDzZXdJqo4 'WHEN HE WAS SCARY'", spec=dict(bg=BLACK,
         panels=[dict(img=F_KICK, box=[0, 0, 1280, 720], crop=[0.31, 0.39, 0.80, 0.86])],
         text=[dict(t="NOBODY LANDS THIS", x=640, y=14, size=86, w=1180, font="black", color="#e8e07a", stroke=6, anchor="tc")])),
    dict(id="q4", r="R2", idea="Copy BEYOND THE NINETY (132x): the scene, sides smeared, yellow underline",
         copies="xjlpTj2dO2Q 'WHY NOBODY COULD STOP HIM'", spec=dict(bg=BLACK,
         panels=[dict(img=F_LAND, box=[0, 0, 1280, 720], crop=[0.10, 0.22, 0.82, 0.86])]), post="edgeblur",
         top=[dict(t="WHY HE'S ALWAYS", x=36, y=22, size=84, w=760, font="black", stroke=6),
              dict(t="DOWN", x=820, y=22, size=84, w=300, font="black", color=YELLOW, stroke=6)],
         extra=[("under", 832, 1060, 128)]),
    dict(id="q5", r="R2", idea="Copy ZTH 'THE TRICK' (373k): our 3D figure, red ring on the centre dot, arrow, face right",
         copies="g6KL4pQ2wfc 'THE TRICK'", spec=dict(bg=BLACK,
         panels=[dict(img=F_DOT, box=[0, 0, 1280, 720], crop=[0.33, 0.28, 0.68, 0.84])],
         layers=[dict(cut="@tight:" + BELL, h=600, cx=1090, bottom=740, crop=[0, 0, 1, 0.55])],
         text=[dict(t="THE", x=250, y=40, size=90, w=300, font="black", stroke=0),
               dict(t="SLIP", x=450, y=34, size=90, w=360, font="black", box=RED, stroke=0)]),
         extra=[("ring", 621, 403, 60)]),
    dict(id="q6", r="R2", idea="Copy CHEAT CODE (87k): two players, words split left and right",
         copies="IB4UynR66no 'CHEAT CODE'", spec=dict(bg=["#141519", "#050507"], glow="#3a2020", glow_at=(640, 380, 460),
         layers=[dict(cut="@tight:" + CUNHA_FLOOR, h=380, cx=330, bottom=730),
                 dict(cut="@tight:" + BELL, h=760, cx=800, bottom=760, crop=[0, 0, 1, 0.55])],
         text=[dict(t="HIM", x=30, y=200, size=120, w=330, font="italic", stroke=7),
               dict(t="TOO", x=1250, y=300, size=120, w=300, font="italic", box=RED, stroke=0, anchor="tr")])),
    dict(id="q7", r="R2", idea="Copy Tifo (navy, grey photo, yellow blocks)", copies="Tifo Football house style",
         spec=dict(bg="#13233d", layers=[dict(BELL_L, mono=True, cx=950)],
         text=[dict(t="THE SLIP", x=50, y=210, size=120, w=560, font="anton", box=YELLOW, color="#13233d", stroke=0, drop=False),
               dict(t="WHY THE BEST FALL", x=58, y=420, size=44, w=520, font="bold", stroke=0)])),
    dict(id="v1", r="R3", idea="Cunha layout, words: ON PURPOSE?", copies="k2",
         spec=dict(bg=BLACK, glow="#1d2430", glow_at=(980, 360, 420), layers=[BELL_L]), words=cw("ON|PURPOSE?", "THE SLIP PART 2", size=160)),
    dict(id="v2", r="R3", idea="Cunha layout, words: ALWAYS DOWN (2 words, the counts say 1-3)", copies="k2",
         spec=dict(bg=BLACK, glow="#1d2430", glow_at=(980, 360, 420), layers=[BELL_L]), words=cw("ALWAYS|DOWN", "EXPLAINED", size=170)),
    dict(id="v3", r="R3", idea="Cunha layout, no box: one claim, white", copies="k2",
         spec=dict(bg=BLACK, glow="#1d2430", glow_at=(980, 360, 420), layers=[BELL_L]),
         words=[dict(t="FALLING|IS THE|SKILL", x=52, y=90, w=600, size=150, font="black", stroke=0)]),
]
mb.OPTS = OPTS

if __name__ == "__main__":
    os.makedirs(mb.OUT, exist_ok=True)
    only = set(sys.argv[1:])
    for o in OPTS:
        if not only or o["id"] in only:
            print(mb.render(o), flush=True)
    json.dump([{k: o[k] for k in ("id", "r", "idea", "copies")} for o in OPTS], open(os.path.join(HERE, "options.json"), "w"), indent=1, ensure_ascii=False)

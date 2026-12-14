#!/usr/bin/env python3
"""v56 Mbappé chop: thumbnail lab rounds R1-R3, made with the thumbnail-lab skill (Harry, 14 Dec 2026).

R1 = the Cunha family (our 6.2% thumbnail, .recordings/v31long/thumb_C.jpg) copied as close as we can.
R2 = pixel-faithful copies of the niche winners from counts.json (same layout, our player and words).
R3 = the words, tried on the best R1 layout.

    python3 build.py            renders every option to .recordings/thumbs/v56-mbappe-chop/lab/<id>.jpg (+ _720.jpg)
    python3 build.py c2 r4      renders only those

Photos and renders live in .recordings/ (never in git). No Higgsfield, no AI faces.
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "../../../../.."))
sys.path.insert(0, os.path.join(REPO, "docs/marketing/videos/_shared"))
import thumb_feed_make as tf  # noqa: E402

PH = ".recordings/thumbs/v56-mbappe-chop/photos/"
OUT = os.path.join(REPO, ".recordings/thumbs/v56-mbappe-chop/lab")
MALAGA = PH + "mbappe_malaga_2026.png"          # Real Madrid, Aug 2026, full body walking (Commons)
FRANCE = PH + "mbappe_france_run.jpg"           # France 10, running, waist up (Commons)
LAUGH = ".recordings/v32long/photos/cut_mbappe_rm.png"   # Real Madrid, laughing
STARE = ".recordings/faces/Kylian_Mbappe_cut.png"        # head and shoulders, cold stare
CR_FACE = ".recordings/thumbs/_photos/raw/cr_face_close.jpg"
CR_RM = ".recordings/v56-mbappe-chop/cuts/ronaldo_rm.png"  # Ronaldo, Real Madrid 2012, full body
F_FLOOR = PH + "f3d_7.0.jpg"     # our 3D: defender on the floor, Mbappé gone
F_FEET = PH + "f3d_80.jpg"       # our 3D: standing foot past the ball, inside of the other foot
F_RUN = PH + "f3d_72.jpg"        # our 3D: shoulder to shoulder
F_GO = PH + "f3d_110.jpg"        # our 3D: "feet go"
F_STEP = PH + "f3d_106.jpg"      # our 3D: one step, gone
BLACK = "#0b0c10"
GREEN = "#3bcf53"                 # the Cunha EXPLAINED box, sampled from thumb_C.jpg
YELLOW = "#ffd21f"
RED = "#e8262b"


def tight(p):
    """The cut-out cropped to the person, so a layer's crop is a share of the body, not of the empty photo."""
    out = tf.path(p).rsplit(".", 1)[0] + ".tight.png"
    if not os.path.exists(out):
        c = tf.cutout(p)
        c.crop(c.getbbox()).save(out)
    return out


def soft_cut_edges(p, n=90):
    """The France photo is cut off by its own frame on the left and bottom: fade those straight edges."""
    out = tf.path(p).rsplit(".", 1)[0] + ".soft.png"
    if not os.path.exists(out):
        a = np.array(Image.open(tight(p))).astype(np.float32)
        a[:, :n, 3] *= np.linspace(0, 1, n)[None, :]
        a[-n:, :, 3] *= np.linspace(1, 0.35, n)[:, None]
        Image.fromarray(a.astype(np.uint8)).save(out)
    return out


def outlined(p, px=9):
    """The Cunha thumbnail's white sticker edge. Only for the faithful copy (Harry dislikes it: 9 and 12 Dec)."""
    src = tf.cutout(tight(p))
    out = tf.path(p).rsplit(".", 1)[0] + f".outline{px}.png"
    if os.path.exists(out):
        return out
    a = np.array(src)
    m = Image.fromarray(a[..., 3]).filter(ImageFilter.MaxFilter(px * 2 + 1))
    base = Image.new("RGBA", src.size, (255, 255, 255, 0))
    base.putalpha(m)
    base.alpha_composite(src)
    base.save(out)
    return out


def cunha_words(top, box, box_color=GREEN, box_text="#0b0c10", size=140, y=92):
    """THE CUNHA / SLIP + EXPLAINED box, same place and size as thumb_C.jpg."""
    return [{"t": top, "x": 52, "y": y, "w": 690, "size": size, "font": "black", "stroke": 0},
            {"t": box, "x": 52, "y": y + 262, "w": 440, "size": 76, "font": "black", "box": box_color,
             "color": box_text, "stroke": 0, "drop": False}]


def ring(im, x, y, r, color=RED, w=12):
    d = ImageDraw.Draw(im)
    d.ellipse([x - r - 4, y - r - 4, x + r + 4, y + r + 4], outline=(0, 0, 0, 255), width=w + 8)
    d.ellipse([x - r, y - r, x + r, y + r], outline=tf.rgb(color), width=w)


def underline(im, x0, x1, y, color=YELLOW, w=9):
    ImageDraw.Draw(im).rectangle([x0, y, x1, y + w], fill=tf.rgb(color))


def edge_blur(im, keep):
    """Motion-blur the sides like BEYOND THE NINETY: sharp in the middle box, smeared outside it."""
    x0, y0, x1, y1 = keep
    bl = im.filter(ImageFilter.BoxBlur(14))
    m = Image.new("L", im.size, 255)
    ImageDraw.Draw(m).rounded_rectangle([x0, y0, x1, y1], 120, fill=0)
    return Image.composite(bl, im, m.filter(ImageFilter.GaussianBlur(70)))


def drop_text(im, T, off=8):
    """Words with the soft dark drop shadow the Cunha thumbnail has under THE CUNHA SLIP."""
    sh = Image.new("RGBA", im.size, (0, 0, 0, 0))
    tf.text(sh, dict(T, color="#000000", stroke=0, x=T["x"] + off, y=T["y"] + off))
    a = np.array(sh)
    a[..., 3] = (a[..., 3] * 0.75).astype(np.uint8)
    im.alpha_composite(Image.fromarray(a).filter(ImageFilter.GaussianBlur(5)))
    tf.text(im, T)


# Each option: id, round, idea, copies (what it copies), spec for thumb_feed_make, extra (ring/underline/...).
OPTS = [
    # R1: the Cunha family
    dict(id="c1", r="R1", idea="Cunha copy, faithful: white sticker edge kept",
         copies="thumb_C.jpg (6.2%) pixel layout", spec=dict(bg=BLACK, glow="#1c2230", glow_at=(950, 380, 420),
         layers=[dict(cut="@outline:" + MALAGA, h=760, cx=950, bottom=790, crop=[0, 0, 1, 0.62], shadow=False)]),
         words=cunha_words("THE MBAPPÉ|CHOP", "EXPLAINED")),
    dict(id="c2", r="R1", idea="Cunha copy, no sticker edge (house rule)",
         copies="thumb_C.jpg", spec=dict(bg=BLACK, glow="#1c2230", glow_at=(950, 380, 420),
         layers=[dict(cut="@tight:" + MALAGA, h=760, cx=950, bottom=790, crop=[0, 0, 1, 0.62])]),
         words=cunha_words("THE MBAPPÉ|CHOP", "EXPLAINED")),
    dict(id="c3", r="R1", idea="Cunha copy, France running photo (action, bigger face)",
         copies="thumb_C.jpg", spec=dict(bg=BLACK, glow="#1c2a48", glow_at=(960, 360, 420),
         layers=[dict(cut="@soft:" + FRANCE, h=700, cx=1000, bottom=725, pop=0.08)]),
         words=cunha_words("THE MBAPPÉ|CHOP", "EXPLAINED")),
    dict(id="c4", r="R1", idea="Cunha copy, laughing Mbappé (he is laughing at the defender)",
         copies="thumb_C.jpg", spec=dict(bg=BLACK, glow="#26222c", glow_at=(960, 360, 420),
         layers=[dict(cut=LAUGH, h=640, cx=960, bottom=730)]),
         words=cunha_words("THE MBAPPÉ|CHOP", "EXPLAINED")),
    dict(id="c5", r="R1", idea="Cunha copy, our 3D fall as a panel behind the real face",
         copies="thumb_C.jpg + thumb_A (pitch)", spec=dict(bg=BLACK,
         panels=[dict(img=F_FLOOR, box=[660, 0, 1280, 720], crop=[0.34, 0.26, 0.585, 0.84], slant=40)],
         divider=dict(x=660, slant=40, w=12, color=BLACK),
         layers=[dict(cut=STARE, h=330, cx=420, bottom=720, fade=30)]),
         words=cunha_words("THE MBAPPÉ|CHOP", "EXPLAINED")),
    dict(id="c6", r="R1", idea="Cunha copy, huge cold-stare face instead of the full body",
         copies="thumb_C.jpg + 'huge face' (counts: 14,530 views a day)", spec=dict(bg=BLACK,
         glow="#1d2433", glow_at=(980, 360, 400),
         layers=[dict(cut=STARE, h=700, cx=990, bottom=740)]),
         words=cunha_words("THE MBAPPÉ|CHOP", "EXPLAINED")),
    # R2: copies of the niche winners
    dict(id="r1", r="R2", idea="Copy BEYOND THE NINETY (132x subs): scene, sides smeared, yellow underline",
         copies="xjlpTj2dO2Q 'WHY NOBODY COULD STOP HIM'", spec=dict(bg=BLACK,
         panels=[dict(img=F_FLOOR, box=[0, 0, 1280, 720], crop=[0.0, 0.2, 0.56, 0.84], center=(0.6, 0.5))]),
         post="edgeblur", top=[dict(t="WHY EVERYONE", x=36, y=22, size=84, w=640, font="black", stroke=6),
                               dict(t="FALLS", x=700, y=22, size=84, w=300, font="black", color=YELLOW, stroke=6)],
         extra=[("under", 712, 990, 128)]),
    dict(id="r2", r="R2", idea="Copy CHEAT CODE (87k): two huge faces, word split left and right",
         copies="IB4UynR66no 'CHEAT CODE'", spec=dict(bg=["#141519", "#050507"], glow="#3a2020", glow_at=(640, 380, 460),
         layers=[dict(cut=CR_FACE, h=640, cx=820, bottom=740, flip=True),
                 dict(cut=STARE, h=650, cx=470, bottom=740)],
         text=[dict(t="SAME", x=30, y=300, size=120, w=330, font="italic", stroke=7),
               dict(t="MOVE", x=1250, y=300, size=110, w=300, font="italic", box=RED, stroke=0, anchor="tr")])),
    dict(id="r3", r="R2", idea="Copy Godtier 'PERFECT FIT' (14x): two players, target ring on the badge",
         copies="Vtn4lbljqTc 'PERFECT FIT'", spec=dict(bg=["#10231a", "#040806"], glow="#2f5a3a", glow_at=(640, 420, 520), glow_a=110,
         layers=[dict(cut=CR_RM, h=640, cx=330, bottom=740, crop=[0, 0, 1, 0.42]),
                 dict(cut=LAUGH, h=560, cx=930, bottom=740)]),
         top=[dict(t="SAME", x=330, y=14, size=150, w=420, font="black", stroke=6, color="#f2f2f2"),
              dict(t="CHOP", x=760, y=14, size=150, w=420, font="black", stroke=6, color=YELLOW)],
         extra=[("ring", 1010, 520, 62), ("arrow", (620, 470), (930, 520))]),
    dict(id="r4", r="R2", idea="Copy The Football Story (30x): huge face left, two-line claim, red rule",
         copies="Sr_DxA03qyc 'HE IS F*CKED'", spec=dict(bg=["#1a0c0c", "#050505"],
         layers=[dict(cut=STARE, h=760, cx=330, bottom=780)],
         text=[dict(t="THEY ALL", x=1240, y=60, size=190, w=620, font="anton", color=RED, stroke=0, anchor="tr"),
               dict(t="FALL", x=1240, y=300, size=230, w=600, font="anton", color="#f0f0f0", stroke=0, anchor="tr")]),
         extra=[("under", 640, 1240, 610, RED, 14)]),
    dict(id="r5", r="R2", idea="Copy The Pressing Question (15x): one giant word behind the head",
         copies="eKbS6eEhDCQ 'ABSURD'", spec=dict(bg=["#0d1b3d", "#030814"], glow="#2a4fa8", glow_at=(640, 470, 380), glow_a=120,
         text=[dict(t="CHOP", x=640, y=-10, size=330, w=1240, font="black", stroke=0, anchor="tc", under=True)],
         layers=[dict(cut=LAUGH, h=600, cx=640, bottom=740)])),
    dict(id="r6", r="R2", idea="Copy Number 9 (37x): the match picture, words across the top",
         copies="pSDzZXdJqo4 'WHEN HE WAS SCARY'", spec=dict(bg=BLACK,
         panels=[dict(img=F_FLOOR, box=[0, 0, 1280, 720], crop=[0.1, 0.13, 0.78, 0.80])],
         text=[dict(t="WHY THEY ALL FALL", x=640, y=14, size=86, w=1180, font="black", color="#e8e07a", stroke=6,
                    anchor="tc")])),
    dict(id="r7", r="R2", idea="Copy RA Explained (216x): black, our 3D drawings in labelled cells",
         copies="eqvDKwsWBrc 'Every shot explained'", spec=dict(bg="#000000",
         panels=[dict(img=F_RUN, box=[30, 30, 630, 330], crop=[0.30, 0.26, 0.64, 0.74]),
                 dict(img=F_FEET, box=[650, 30, 1250, 330], crop=[0.42, 0.30, 1.0, 0.80]),
                 dict(img=F_GO, box=[30, 380, 630, 680], crop=[0.12, 0.30, 0.56, 0.70]),
                 dict(img=F_FLOOR, box=[650, 380, 1250, 680], crop=[0.33, 0.24, 0.66, 0.84])],
         text=[dict(t="THE RUN", x=330, y=272, size=52, w=560, font="italic", anchor="tc", stroke=5),
               dict(t="THE TOUCH", x=950, y=272, size=52, w=560, font="italic", anchor="tc", stroke=5),
               dict(t="THE FEET", x=330, y=622, size=52, w=560, font="italic", anchor="tc", stroke=5),
               dict(t="THE FALL", x=950, y=622, size=52, w=560, font="italic", anchor="tc", stroke=5)])),
    dict(id="r8", r="R2", idea="Copy ZTH 'THE TRICK' (373k): the feet circled, arrow, face right",
         copies="g6KL4pQ2wfc 'THE TRICK'", spec=dict(bg=BLACK,
         panels=[dict(img=F_FEET, box=[0, 0, 1280, 720], crop=[0.40, 0.30, 1.0, 0.80], center=(0.3, 0.5))],
         layers=[dict(cut=STARE, h=560, cx=1080, bottom=740)],
         text=[dict(t="THE", x=300, y=40, size=90, w=300, font="black", stroke=0, color="#ffffff"),
               dict(t="CHOP", x=500, y=34, size=90, w=360, font="black", box=RED, stroke=0)],
         arrows=[dict(**{"from": [640, 170], "to": [570, 470], "bend": -90, "w": 14, "color": "#ffffff"})]),
         extra=[("ring", 610, 545, 70)]),
    dict(id="r9", r="R2", idea="Copy Tifo (navy, grey photo, yellow blocks): the channel-style explainer",
         copies="Tifo Football house style", spec=dict(bg="#13233d",
         layers=[dict(cut="@tight:" + MALAGA, h=800, cx=940, bottom=800, crop=[0, 0, 1, 0.55], mono=True)],
         text=[dict(t="THE CHOP", x=50, y=210, size=120, w=560, font="anton", box=YELLOW, color="#13233d", stroke=0, drop=False),
               dict(t="EVERYONE FALLS FOR", x=58, y=420, size=44, w=520, font="bold", stroke=0, color="#ffffff")])),
    # R3: words on the Cunha layout (c3 body: action photo)
    dict(id="w1", r="R3", idea="Cunha layout, words: EVERYONE FALLS", copies="c3",
         spec=dict(bg=BLACK, glow="#1c2a48", glow_at=(960, 360, 420), layers=[dict(cut="@soft:" + FRANCE, h=700, cx=1000, bottom=725, pop=0.08)]),
         words=cunha_words("EVERYONE|FALLS", "FOR THIS", size=128)),
    dict(id="w2", r="R3", idea="Cunha layout, words: THE CHOP + ON THE FLOOR", copies="c3",
         spec=dict(bg=BLACK, glow="#1c2a48", glow_at=(960, 360, 420), layers=[dict(cut="@soft:" + FRANCE, h=700, cx=1000, bottom=725, pop=0.08)]),
         words=cunha_words("THE|CHOP", "ON THE FLOOR", size=150)),
    dict(id="w3", r="R3", idea="Cunha layout, words: NOT HIS MOVE (the Ronaldo twist)", copies="c3",
         spec=dict(bg=BLACK, glow="#1c2a48", glow_at=(960, 360, 420), layers=[dict(cut="@soft:" + FRANCE, h=700, cx=1000, bottom=725, pop=0.08)]),
         words=cunha_words("NOT HIS|MOVE?", "THE CHOP", box_color=YELLOW, size=135)),
    dict(id="w4", r="R3", idea="Cunha layout, no words but the name: THE MBAPPÉ CHOP, no box", copies="c3",
         spec=dict(bg=BLACK, glow="#1c2a48", glow_at=(960, 360, 420), layers=[dict(cut="@soft:" + FRANCE, h=700, cx=1000, bottom=725, pop=0.08)]),
         words=[dict(t="THE|MBAPPÉ|CHOP", x=52, y=110, w=560, size=150, font="black", stroke=0)]),
]


def render(o):
    spec = json.loads(json.dumps(o["spec"]))
    for L in spec.get("layers", []):
        if L["cut"].startswith("@outline:"):
            L["cut"] = outlined(L["cut"].split(":", 1)[1])
        elif L["cut"].startswith("@soft:"):
            L["cut"] = soft_cut_edges(L["cut"].split(":", 1)[1])
        elif L["cut"].startswith("@tight:"):
            L["cut"] = tight(L["cut"].split(":", 1)[1])
    im = tf.background(spec)
    tf.panels(im, spec)
    if o.get("post") == "edgeblur":
        im = edge_blur(im, (340, 150, 1000, 720))
    for T in spec.get("text", []):
        if T.get("under"):
            tf.text(im, T)
    for L in spec.get("layers", []):
        tf.layer(im, L)
    if spec.get("vignette"):
        im = tf.vignette(im, spec["vignette"])
    for T in spec.get("text", []):
        if not T.get("under"):
            tf.text(im, T)
    for T in o.get("words", []) + o.get("top", []):
        (tf.text if T.get("box") else drop_text)(im, T)
    tf.arrows(im, spec)
    for e in o.get("extra", []):
        if e[0] == "ring":
            ring(im, *e[1:])
        elif e[0] == "under":
            underline(im, *e[1:])
        elif e[0] == "arrow":
            tf.arrows(im, {"arrows": [{"from": list(e[1]), "to": list(e[2]), "bend": 50, "w": 14, "color": RED}]})
    out = os.path.join(OUT, o["id"] + ".jpg")
    rgb = im.convert("RGB")
    rgb.save(out, quality=93)
    rgb.resize((720, 405), Image.LANCZOS).save(os.path.join(OUT, o["id"] + "_720.jpg"), quality=88)
    return out


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    only = set(sys.argv[1:])
    for o in OPTS:
        if not only or o["id"] in only:
            print(render(o), flush=True)
    meta = [{k: o[k] for k in ("id", "r", "idea", "copies")} for o in OPTS]
    json.dump(meta, open(os.path.join(HERE, "options.json"), "w"), indent=1, ensure_ascii=False)

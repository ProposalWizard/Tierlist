#!/usr/bin/env python3
"""Round 5 (Harry, 30 Dec: "match Cunha vid thumb and title"): the same builder as thumb_C, Bellingham alone cut from the real Alaves photo."""
import sys, os, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + "/../../_shared")
D = "/home/user/Tierlist/.recordings/thumbs/v55-slip-part2/"
# traced on round4/fall.png cropped (500,280,1420,1152) at 2x
P = [(560,60),(735,72),(775,95),(800,140),(815,172),(832,206),(846,242),(850,260),(900,249),(950,236),(1000,230),(1050,244),(1095,274),(1130,300),(1152,332),(1174,370),(1202,402),(1236,432),(1252,444),(1330,520),(1330,600),(1430,750),(1600,1150),(1800,1380),(1800,1600),(1500,1600),(1420,1420),(1340,1250),(1326,1210),(1290,1182),(1264,1172),(1266,1254),(1198,1290),(1190,1312),(1172,1380),(1156,1440),(1164,1490),(1168,1532),(1204,1546),(1212,1590),(1196,1690),(1194,1744),(1040,1744),(1052,1690),(1040,1620),(1022,1560),(1006,1500),(992,1440),(984,1380),(978,1336),(966,1300),(960,1250),(956,1190),(966,1130),(978,1080),(968,1044),(938,1008),(908,960),(904,900),(904,868),(888,826),(850,832),(800,826),(768,796),(764,776),(800,752),(830,728),(858,714),(810,712),(770,688),(735,684),(702,694),(690,712),(640,772),(600,812),(420,1055),(330,1165),(130,1240),(50,1150),(540,650)]
def bell():
    m = Image.open(D + "round4/fall.png").convert("RGBA").crop((500, 280, 1420, 1152)); W, H = m.size
    k = Image.new("L", (W * 2, H * 2), 0); ImageDraw.Draw(k).polygon(P, fill=255); k = np.array(k.filter(ImageFilter.GaussianBlur(3)).resize((W, H), Image.LANCZOS))
    a = np.array(m); hsv = cv2.cvtColor(a[..., :3], cv2.COLOR_RGB2HSV); blue = ((hsv[..., 0] > 100) & (hsv[..., 0] < 128) & (hsv[..., 1] > 110) & (hsv[..., 2] > 70)).astype("uint8")
    inner = cv2.erode((k > 128).astype("uint8"), np.ones((19, 19), "uint8")); blue[inner > 0] = 0; blue = cv2.dilate(blue, np.ones((3, 3), "uint8"))
    al = np.minimum(a[..., 3], k).astype("uint8"); al[blue > 0] = 0
    n, lab, st, _ = cv2.connectedComponentsWithStats((al > 60).astype("uint8")); al[lab != 1 + st[1:, 4].argmax()] = 0
    al = cv2.GaussianBlur(cv2.morphologyEx(al, cv2.MORPH_OPEN, np.ones((5, 5), "uint8")), (0, 0), 1.0); a[..., 3] = al; im = Image.fromarray(a); im = im.crop(im.split()[3].getbbox())
    A = im.split()[3]; x = ImageEnhance.Color(ImageEnhance.Contrast(im.convert("RGB")).enhance(1.08)).enhance(1.08); x.putalpha(A); x.save(D + "round4/bell_alone.png"); return D + "round4/bell_alone.png"
if __name__ == "__main__":
    c = bell(); from yt_thumb import thumb
    thumb(D + "round4/m1.png", "THE BELLINGHAM|FALL", "EXPLAINED", c)

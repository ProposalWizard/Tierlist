"""One SAM mask per player (box + points prompt). python3 masks.py"""
import os, numpy as np
from PIL import Image, ImageDraw
from rembg import new_session, remove
R="/home/user/Tierlist/.recordings/wan-united-2008"
im=Image.open(R+"/src/team.jpg").convert("RGB")
# name: (box, positive points)
P={
"Hargreaves":((122,115,505,1240),[(400,215),(380,330),(240,450),(200,600),(200,850)]),
"VanDerSar":((228,0,1032,1215),[(645,90),(640,300),(610,600),(610,450),(270,290),(990,260),(505,900)]),
"Vidic":((735,60,1045,1200),[(900,130),(880,280),(870,550),(870,700)]),
"Ferdinand":((1005,45,1410,1225),[(1205,120),(1210,280),(1210,500),(1210,680)]),
"Brown":((1310,95,1660,1220),[(1530,170),(1530,320),(1530,520),(1560,700)]),
"Ronaldo":((1415,85,1925,1205),[(1735,160),(1750,330),(1760,520),(1740,700),(1450,255)]),
"Tevez":((137,462,537,1266),[(400,560),(360,700),(250,700),(230,950),(420,1150)]),
"Rooney":((466,558,945,1266),[(730,630),(715,830),(600,1040),(860,1060),(700,990)]),
"Scholes":((893,568,1252,1266),[(1048,640),(1050,830),(1060,1000),(1180,980)]),
"Carrick":((1240,530,1648,1262),[(1435,600),(1430,800),(1300,1050),(1560,1040),(1430,950)]),
"Evra":((1622,592,2095,1245),[(1878,660),(1860,800),(1720,880),(1990,1050),(1700,1100)]),
}
os.makedirs(R+"/masks",exist_ok=True)
S=new_session("sam")
ov=np.asarray(im,np.float32).copy()
cols=[(255,0,255),(0,255,255),(255,255,0),(0,0,255),(255,128,0),(255,255,255)]
for i,(n,(box,pts)) in enumerate(P.items()):
    pr=[{"type":"rectangle","data":list(box),"label":1}]+[{"type":"point","data":list(p),"label":1} for p in pts]
    m=remove(im,session=S,sam_prompt=pr,only_mask=True).convert("L")
    m.save(f"{R}/masks/{n}.png")
    a=np.asarray(m)>128
    ov[a]=ov[a]*0.45+np.array(cols[i%6])*0.55
    print(n,a.sum(),flush=True)
Image.fromarray(ov.astype(np.uint8)).save(R+"/masks/_overlay.jpg")

fg = np.asarray(remove(im, session=new_session("birefnet-general"), only_mask=True).convert("L"))
Image.fromarray(fg).save(R + "/masks/_fg.png")

# SAM gave Ronaldo bits of Brown's face: Ronaldo keeps only his side (and his hand on Brown's shoulder),
# and Brown gets his head and shirt back from the whole-team cut-out.
def poly(pts):
    p = Image.new("L", im.size); ImageDraw.Draw(p).polygon(pts, fill=255); return np.asarray(p) > 127
ron = np.asarray(Image.open(R + "/masks/Ronaldo.png").convert("L")).copy()
brown_side = poly([(1300,60),(1660,60),(1660,300),(1640,420),(1660,640),(1660,1225),(1300,1225)])
hand = poly([(1410,220),(1500,220),(1500,295),(1410,295)])
ron[brown_side & ~hand] = 0
Image.fromarray(ron).save(R + "/masks/Ronaldo.png")
br = np.asarray(Image.open(R + "/masks/Brown.png").convert("L")).copy()
add = poly([(1440,90),(1610,90),(1600,245),(1660,300),(1635,420),(1650,600),(1420,600),(1360,330),(1460,255)])
br[add & (fg > 127) & ~hand] = 255
Image.fromarray(br).save(R + "/masks/Brown.png")

# the same between Van der Sar and Vidic: the keeper keeps his arm and glove, Vidic keeps his shirt
vds = np.asarray(Image.open(R + "/masks/VanDerSar.png").convert("L")).copy()
vid = np.asarray(Image.open(R + "/masks/Vidic.png").convert("L")).copy()
shirt = poly([(850,225),(945,245),(955,325),(1030,335),(1000,450),(990,640),(990,900),(790,900),(770,600),(738,390),(750,290),(800,230)])
vds[shirt] = 0
vid[shirt & (fg > 127)] = 255
Image.fromarray(vds).save(R + "/masks/VanDerSar.png"); Image.fromarray(vid).save(R + "/masks/Vidic.png")

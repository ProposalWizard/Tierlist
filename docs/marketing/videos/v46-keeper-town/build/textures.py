# python3 textures.py <texdir>: every drawn texture for the town (PIL only)
import sys,os,random,math
from PIL import Image,ImageDraw,ImageFont
T=sys.argv[1]; os.makedirs(T,exist_ok=True); R=random.Random(4)
FB="/home/user/Tierlist/.recordings/fonts/Montserrat-ExtraBold.ttf"
def F(s): return ImageFont.truetype(FB,s)
# facade: one 3m x 3m bay, window in the middle (box-projected, 1 tile = 3 m)
for name,wall,trim in [("fac_cream","#F3E3C3","#FFFFFF"),("fac_blue","#9CC7E8","#FFFFFF"),("fac_pink","#F2B8C6","#FFFFFF"),
                       ("fac_mint","#AEE3C9","#FFFFFF"),("fac_lilac","#C9B6E8","#FFFFFF"),("fac_peach","#F7C59F","#FFFFFF"),("fac_stone","#D9D2C3","#F7F3EA")]:
    im=Image.new("RGB",(256,256),wall); d=ImageDraw.Draw(im)
    d.rectangle([78,60,178,196],fill=trim); d.rectangle([88,70,168,186],fill="#3E6E9E"); d.rectangle([126,70,130,186],fill=trim)
    d.rectangle([88,126,168,130],fill=trim); d.rectangle([92,74,110,120],fill="#7FB0DA")
    d.rectangle([70,196,186,206],fill=trim)
    im.save(f"{T}/{name}.png")
# paving tiles: 1 tile = 2 m
im=Image.new("RGB",(256,256),"#E8DCC4"); d=ImageDraw.Draw(im)
for i in range(4):
    for j in range(4):
        c=R.choice(["#E8DCC4","#E2D4BA","#EDE3CE","#DDCFB4"]); d.rectangle([i*64+2,j*64+2,i*64+62,j*64+62],fill=c)
im.save(f"{T}/paving.png")
# clock face: noon
im=Image.new("RGB",(512,512),"#F8F1DC"); d=ImageDraw.Draw(im)
d.ellipse([16,16,496,496],fill="#FFF9E8",outline="#3B2F22",width=22)
for k in range(12):
    a=k/12*2*math.pi; x,y=256+200*math.sin(a),256-200*math.cos(a); d.ellipse([x-12,y-12,x+12,y+12],fill="#3B2F22")
d.polygon([(244,256),(268,256),(260,110),(252,110)],fill="#2A2018"); d.polygon([(246,256),(266,256),(258,70),(254,70)],fill="#2A2018")
d.ellipse([236,236,276,276],fill="#C9A24A"); im.save(f"{T}/clock.png")
# white glove (RGBA)
def glove(col=(255,255,255,255)):
    im=Image.new("RGBA",(256,256),(0,0,0,0)); d=ImageDraw.Draw(im)
    d.rounded_rectangle([70,110,186,236],radius=30,fill=col)
    for i,(x,h) in enumerate([(72,70),(100,40),(128,34),(156,52)]):
        d.rounded_rectangle([x,h,x+28,150],radius=14,fill=col)
    d.rounded_rectangle([20,120,90,160],radius=18,fill=col)
    d.rectangle([84,214,172,246],fill=col)
    return im
glove().save(f"{T}/glove.png")
# tally wall for the barber: framed board of tally marks
im=Image.new("RGB",(1024,640),"#5A3B26"); d=ImageDraw.Draw(im)
d.rectangle([24,24,1000,616],fill="#F4EBD8")
d.text((512,40),"SAVES",font=F(76),fill="#B3261E",anchor="ma")
for row in range(7):
    for g in range(11):
        x=60+g*86; y=150+row*64
        for k in range(4): d.line([x+k*14,y,x+k*14+2,y+46],fill="#1F1A14",width=6)
        d.line([x-6,y+40,x+52,y+6],fill="#1F1A14",width=6)
im.save(f"{T}/tally.png")
# checker floor
im=Image.new("RGB",(256,256),"white"); d=ImageDraw.Draw(im)
for i in range(4):
    for j in range(4):
        if (i+j)%2: d.rectangle([i*64,j*64,i*64+63,j*64+63],fill="#22262E")
im.save(f"{T}/checker.png")
# books
im=Image.new("RGB",(512,256),"#6B4426"); d=ImageDraw.Draw(im); x=0
while x<512:
    w=R.randint(14,30); h=R.randint(170,240); d.rectangle([x,256-h,x+w-2,256],fill=R.choice(["#B3261E","#1F5FA8","#2E8B57","#E0A526","#6B3FA0","#D9531E","#245A63","#8E2B4A"]))
    d.rectangle([x+3,256-h+20,x+w-5,256-h+26],fill="#F1D9A0"); x+=w
im.save(f"{T}/books.png")
# old newspaper with a robot keeper drawing
im=Image.new("RGB",(800,1000),"#E9DDB8"); d=ImageDraw.Draw(im)
d.text((400,30),"THE DAILY POST",font=F(64),fill="#2B2418",anchor="ma"); d.line([40,110,760,110],fill="#2B2418",width=4)
d.text((400,130),"ROBOT KEEPER",font=F(92),fill="#1A140C",anchor="ma")
d.text((400,240),"Engineers in Germany build a goalkeeper that watches",font=F(26),fill="#3A3024",anchor="ma")
d.rectangle([90,300,710,720],fill="#F3EAD0",outline="#2B2418",width=4)
# goal + robot
d.rectangle([130,360,670,700],outline="#2B2418",width=6)
d.rectangle([340,400,460,520],outline="#2B2418",width=6)        # head box
for cx in (372,428): d.ellipse([cx-20,430,cx+20,470],outline="#2B2418",width=6); d.ellipse([cx-7,443,cx+7,457],fill="#2B2418")
d.rectangle([370,520,430,700],outline="#2B2418",width=6)        # pole body
d.line([400,560,200,470],fill="#2B2418",width=10); d.line([400,560,600,470],fill="#2B2418",width=10)
d.rectangle([170,440,215,490],fill="#2B2418"); d.rectangle([585,440,630,490],fill="#2B2418")
for y in range(760,980,34):
    for c in (60,420): d.rectangle([c,y,c+320,y+12],fill="#9C9079")
im.save(f"{T}/news.png")
# film strip: 6 frames of a ball coming in
im=Image.new("RGB",(1800,300),"#141414"); d=ImageDraw.Draw(im)
for k in range(6):
    x=20+k*296; d.rectangle([x,40,x+270,260],fill="#5DAA4A"); d.rectangle([x+30,90,x+240,250],outline="white",width=6)
    r=14+k*9; bx=x+135+(k-2.5)*8; by=200-k*10; d.ellipse([bx-r,by-r,bx+r,by+r],fill="white",outline="#222",width=3)
    for j in range(8): d.rectangle([x+10+j*34,8,x+30+j*34,26],fill="#DDD"); d.rectangle([x+10+j*34,274,x+30+j*34,292],fill="#DDD")
im.save(f"{T}/film.png")
# playing card
im=Image.new("RGB",(200,280),"white"); d=ImageDraw.Draw(im); d.rectangle([0,0,199,279],outline="#999",width=4)
d.text((20,12),"A",font=F(60),fill="#C8102E"); d.ellipse([70,110,130,170],fill="#C8102E"); im.save(f"{T}/card.png")
# homework sheet
im=Image.new("RGB",(300,400),"#FFFFFF"); d=ImageDraw.Draw(im)
for y in range(40,400,30): d.line([10,y,290,y],fill="#9EC3E6",width=2)
for y in range(50,380,30): d.line([20,y,R.randint(150,280),y],fill="#3050A0",width=4)
d.text((240,8),"10/10",font=F(30),fill="#C8102E"); im.save(f"{T}/homework.png")
# net
im=Image.new("RGBA",(128,128),(0,0,0,0)); d=ImageDraw.Draw(im)
d.line([0,0,127,0],fill=(255,255,255,255),width=6); d.line([0,0,0,127],fill=(255,255,255,255),width=6); im.save(f"{T}/net.png")
# scoreboard
im=Image.new("RGB",(512,640),"#8E8A82"); d=ImageDraw.Draw(im)
d.rectangle([30,30,482,610],fill="#A5A198",outline="#6E6A62",width=10)
d.text((256,60),"GOALS",font=F(64),fill="#4A4740",anchor="ma")
d.text((256,170),"0",font=F(380),fill="#3C3A35",anchor="ma")
for _ in range(30):
    x,y=R.randint(40,470),R.randint(40,600); d.ellipse([x,y,x+R.randint(8,26),y+R.randint(6,18)],fill="#6F8F4E")
im.save(f"{T}/score.png")
# stone noise
im=Image.new("RGB",(256,256),"#9A968E"); d=ImageDraw.Draw(im)
for _ in range(900):
    x,y=R.randint(0,255),R.randint(0,255); v=R.randint(130,175); d.ellipse([x,y,x+R.randint(2,8),y+R.randint(2,8)],fill=(v,v-3,v-8))
for _ in range(10):
    x,y=R.randint(0,255),R.randint(0,255); pts=[(x,y)]
    for k in range(5): x+=R.randint(-20,20); y+=R.randint(5,22); pts.append((x,y))
    d.line(pts,fill="#6A665F",width=2)
im.save(f"{T}/stone.png")
print("textures ok")

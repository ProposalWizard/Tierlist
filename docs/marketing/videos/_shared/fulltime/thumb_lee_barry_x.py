"""Crosses over Barry's eyes (Harry, 1 Jan 2027): python3 thumb_lee_barry_x.py 630,280 706,284, beside mklb.py (= thumb_lee_barry.py)."""
import sys
s=open('mklb.py').read();exec(s[:s.index('v=lb(')])
RD=(222,26,38)
def X(im,pts,r,t):
    S=4;o=Image.new("RGBA",(im.width*S,im.height*S),(0,0,0,0));d=ImageDraw.Draw(o)
    for x,y in pts:
        for p,q in(((x-r,y-r),(x+r,y+r)),((x-r,y+r),(x+r,y-r))):
            d.line([p[0]*S,p[1]*S,q[0]*S,q[1]*S],fill=RD,width=t*S)
            for e in(p,q):d.ellipse([e[0]*S-t*S/2,e[1]*S-t*S/2,e[0]*S+t*S/2,e[1]*S+t*S/2],fill=RD)
    o=o.resize(im.size,Image.LANCZOS);im.paste(o.convert("RGB"),(0,0),o.split()[3])
E=[tuple(map(int,a.split(","))) for a in sys.argv[1:]]
def go(t=None,x=True):
    v=lb(470,285,55,340,655,90,.45,1038,420,370)
    if x:X(v,E,17,8)
    if t:tx(v,t,672,455,84,INK,YEL)
    return v
go(x=False).crop((520,60,800,440)).resize((840,1140)).save("eyes.jpg")
if E:
    a,b=go(),go("£27M");a.save("lee-barry-x.jpg",quality=93);b.save("lee-barry-x-fee.jpg",quality=93)
    S=Image.new("RGB",(1300,560),(24,24,26))
    for i,v in enumerate((a,b)):S.paste(v.resize((640,360)),(i*650,0));S.paste(v.resize((300,169)),(i*650,375))
    S.save("lbs3.jpg",quality=92)

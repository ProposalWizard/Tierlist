s=open(__import__("os").path.dirname(__import__("os").path.abspath(__file__))+"/thumb_mk.py").read();exec(s.split("for n in(")[0]);exec(s[s.index("def head"):s.index("O={}")])
import json
bb("dcl0");INK=(16,16,18);O={}
def base(a,b):
    im=bg(a,b,420,330);head(im,"dcl0",665,135,185,400,320,430);return im
im=base((255,214,40),(226,170,10));tx(im,"£0",965,270,400,(255,255,255),RED);tx(im,"FREE?",965,560,120,INK,w=300) if 0 else None;O["A"]=im
im=base((225,30,40),(120,0,12));tx(im,"£0",965,215,330,YEL,w=360);tx(im,"WHY?",965,480,150,INK,YEL);O["B"]=im
im=base((255,214,40),(226,170,10));tx(im,"THEY LET",965,150,130,INK,w=440);tx(im,"HIM GO",965,300,130,INK,w=440);tx(im,"FOR £0",965,470,150,WH,RED,w=420);O["C"]=im
im=base((255,214,40),(226,170,10));tx(im,"COST",965,150,150,INK,w=330);tx(im,"£0",965,370,300,WH,RED);O["D"]=im
for k,v in O.items():v.save(f"lee-{k}.png")
r=json.load(open("yt.json"));ids=[r[i][3] for i in(1,8,11,13,26-8,6)]
y=lambda v:Image.open(f"t/{v}.jpg").convert("RGB").crop((0,45,480,315))
c=[y(ids[0]),O["A"],y(ids[1]),y(ids[2]),y(ids[3]),O["B"],O["C"],y(ids[4]),y(ids[5]),O["D"]]
S=Image.new("RGB",(1300,4*248),(15,15,15))
for i,m in enumerate(c):S.paste(m.resize((420,236)),(i%3*434+6,i//3*248+6))
S.save("leefeed.jpg",quality=90)
im=bg((255,214,40),(226,170,10),420,330);head(im,"dcl0",665,135,185,410,265,350);tx(im,"£0",975,300,390,WH,RED);im.convert("RGB").save("034-zero-pounds.jpg",quality=93)

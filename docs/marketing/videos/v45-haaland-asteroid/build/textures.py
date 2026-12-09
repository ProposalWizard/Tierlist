# Shirt back for Haaland: HAALAND 9 in navy (sky-blue shirt), transparent PNG, mirrored for the back plane.
import os,json
from PIL import Image,ImageDraw,ImageFont,ImageOps
D=os.path.dirname(os.path.abspath(__file__)); T=D+"/tex"; os.makedirs(T,exist_ok=True); A=D+"/assets/"
F=ImageFont.truetype(A+"Anton.ttf",300); FN=ImageFont.truetype(A+"Anton.ttf",86)
for p in json.load(open(D+"/players.json")):
    im=Image.new("RGBA",(512,600),(0,0,0,0)); d=ImageDraw.Draw(im); col=(18,30,64,255)
    n=p["name"].upper(); w=d.textlength(n,font=FN); d.text(((512-w)/2,10),n,font=FN,fill=col)
    num=str(p["num"]); w=d.textlength(num,font=F); d.text(((512-w)/2,110),num,font=F,fill=col)
    ImageOps.mirror(im).save(T+f"/back_{p['id']}.png")
print("textures ok")

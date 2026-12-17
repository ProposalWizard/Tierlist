"""Spot-check sheet with the recorded values printed under each photo: python3 spot.py out.jpg 'Club|Name' ..."""
import json,sys,os
from PIL import Image,ImageDraw,ImageFont
OUT='/home/user/Tierlist/.recordings/ucl-imperialism/likeness'
meta=json.load(open(OUT+'/meta.json')); L=json.load(open('/home/user/Tierlist/docs/marketing/videos/ucl-imperialism/data/likeness.json'))
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14)
keys=sys.argv[2:]; W,H=260,330; cols=4; rows=(len(keys)+cols-1)//cols
im=Image.new('RGB',(cols*W,rows*(H+62)),'white'); d=ImageDraw.Draw(im)
for i,k in enumerate(keys):
    c,n=k.split('|'); m=meta[k]; r=L[c][n]; x,y=(i%cols)*W,(i//cols)*(H+62)
    if m['img'] and os.path.exists(m['file']): p=Image.open(m['file']).convert('RGB'); p.thumbnail((W-4,H)); im.paste(p,(x+2,y+2))
    else: d.rectangle([x+2,y+2,x+W-2,y+H],fill='#ddd'); d.text((x+70,y+150),'NO PHOTO',fill='black',font=f)
    d.text((x+3,y+H+4),n,fill='black',font=f)
    d.text((x+3,y+H+22),f"skin {r['skinTone']} | {r['confidence']}",fill='#a00',font=f)
    d.text((x+3,y+H+40),f"{r['hairColour']} {r['hairStyle']} {r['facialHair']}"[:36],fill='#00a',font=f)
im.save(sys.argv[1],quality=88); print(sys.argv[1])

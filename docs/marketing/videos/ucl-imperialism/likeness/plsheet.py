"""PL contact sheets: python3 plsheet.py N  -> sheet N (20 unique new names, in meta_pl.json order)."""
import json,sys,os
from PIL import Image,ImageDraw,ImageFont
OUT='/home/user/Tierlist/.recordings/ucl-imperialism/likeness'
meta=json.load(open(OUT+'/meta_pl.json')); names=list(meta)
def sheet(n):
    ms=[meta[x] for x in names[n*20:(n+1)*20]]
    W,H=220,300; cols=5; rows=(len(ms)+cols-1)//cols
    im=Image.new('RGB',(cols*W,rows*(H+22)),'white'); d=ImageDraw.Draw(im)
    f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',13)
    for i,m in enumerate(ms):
        x,y=(i%cols)*W,(i//cols)*(H+22)
        if m.get('img') and os.path.exists(m['file']): p=Image.open(m['file']).convert('RGB'); p.thumbnail((W-4,H-18)); im.paste(p,(x+2,y+22))
        else: d.rectangle([x+2,y+22,x+W-2,y+H],fill='#ddd'); d.text((x+60,y+150),'NO PHOTO',fill='black',font=f)
        d.text((x+3,y+3),f"{i+1}. {m['name']}"[:30],fill='black',font=f)
        d.text((x+3,y+H-14),('= '+(m.get('via_title') or ''))[:32],fill='#a00',font=f)
    p=f'{OUT}/sheets/PL_{n}.jpg'; im.save(p,quality=85); return p,[m['name'] for m in ms]
if __name__=='__main__':
    p,n=sheet(int(sys.argv[1])); print(p); print('; '.join(f'{i+1} {x}' for i,x in enumerate(n)))

"""Contact sheets: python3 sheet.py <club> -> .recordings/.../sheets/<club>.jpg (20 labelled faces)."""
import json,sys,os
from PIL import Image,ImageDraw,ImageFont
OUT='/home/user/Tierlist/.recordings/ucl-imperialism/likeness'
meta=json.load(open(OUT+'/meta.json'))
def sheet(club,names=None,path=None):
    ms=[m for m in meta.values() if m['club']==club]
    if names: ms=[m for m in meta.values() if m['name'] in names]
    W,H=220,300; cols=5; rows=(len(ms)+cols-1)//cols
    im=Image.new('RGB',(cols*W,rows*(H+22)),'white'); d=ImageDraw.Draw(im)
    f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14) if os.path.exists('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf') else ImageFont.load_default(size=15)
    for i,m in enumerate(ms):
        x,y=(i%cols)*W,(i//cols)*(H+22)
        if m.get('img') and os.path.exists(m['file']):
            p=Image.open(m['file']).convert('RGB'); p.thumbnail((W-4,H)); im.paste(p,(x+2,y+22))
        else: d.rectangle([x+2,y+22,x+W-2,y+H],fill='#ddd'); d.text((x+60,y+150),'NO PHOTO',fill='black',font=f)
        d.text((x+3,y+3),f"{i+1}. {m['name']}"[:30],fill='black',font=f)
        if m.get('via_title'): d.text((x+3,y+H+4),('= '+m['via_title'])[:34],fill='#a00',font=f)
    path=path or f"{OUT}/sheets/{club.replace(' ','_').replace('/','_')}.jpg"
    os.makedirs(os.path.dirname(path),exist_ok=True); im.save(path,quality=85); return path,[m['name'] for m in ms]
if __name__=='__main__':
    p,n=sheet(sys.argv[1]); print(p); print('; '.join(f'{i+1} {x}' for i,x in enumerate(n)))

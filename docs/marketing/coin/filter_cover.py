# covers like the 2025 ones: the question, a yellow box, the bar about to go in. python3 filter_cover.py f01 ...
import sys,os,json,cv2,numpy as np
from PIL import Image,ImageDraw,ImageFilter
import filter as F
for k in sys.argv[1:]:
    J=json.load(open(os.path.dirname(os.path.abspath(__file__))+f'/jobs/{k}.json'));j=F.Job(J);d=F.Draw(j);f=d.wall.copy();b=F.shadowed(F.crest(J,560));F.mid(f,b,540,890);cv2.rectangle(f,(500,1520),(580,1920),(58,66,78),-1);r=F.rot(d.bar,1.45)
    F.put(f,d.board,0,0);F.put(f,r,540-r[1].shape[1]/2+6,1460-r[1].shape[0]/2);hd=d.hd;F.mid(f,hd,540,345);im=Image.fromarray(f[...,::-1]).convert('RGBA');q=ImageDraw.Draw(im);t='????';fn=F.PX(120);w=fn.getlength(t);q.rounded_rectangle([540-w/2-44,428,540+w/2+44,580],26,fill=(255,214,40,255));q.text((540,503),t,font=fn,fill=(10,10,12,255),anchor='mm')
    os.makedirs(F.WK+'filter',exist_ok=True);im.convert('RGB').save(F.WK+f"filter/{J['no']:02d} {J['key']} cover.jpg",quality=94);print(k)

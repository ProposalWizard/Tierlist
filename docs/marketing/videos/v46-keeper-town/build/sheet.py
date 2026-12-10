# python3 sheet.py <dir> <out.jpg> [cols]: label + tile every jpg in a folder
import sys,glob,os
from PIL import Image,ImageDraw
fs=sorted(glob.glob(sys.argv[1]+"/*.jpg")); cols=int(sys.argv[3]) if len(sys.argv)>3 else 10
w,h=Image.open(fs[0]).size; tw=216; th=int(h*tw/w)
rows=(len(fs)+cols-1)//cols; S=Image.new("RGB",(cols*tw,rows*(th+18)),(10,10,10)); d=ImageDraw.Draw(S)
for i,f in enumerate(fs):
    x,y=(i%cols)*tw,(i//cols)*(th+18); S.paste(Image.open(f).resize((tw,th)),(x,y+18)); d.text((x+3,y+3),os.path.basename(f)[:22],fill=(255,220,0))
S.save(sys.argv[2],quality=88); print(S.size)

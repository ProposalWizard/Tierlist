import json,sys,os,numpy as np,cv2
from PIL import Image
K=sys.argv[1:] or [k for k in json.load(open('pick.json')) if os.path.exists(f'cut/{k}.png')];C=Image.new('RGB',(9*230,-(-len(K)//9)*300),(70,60,190))
from PIL import ImageDraw
d=ImageDraw.Draw(C)
for i,k in enumerate(K):
    a=Image.open(f'cut/{k}.png');a.thumbnail((220,270));C.paste(a,(i%9*230+5,i//9*300+5),a);d.text((i%9*230+5,i//9*300+280),k,fill='white')
C.save('cuts.jpg')

# World Cup backdrop: a crowd of waving nation flags with the trophy standing in the ring (Harry, 2 Jan 2027: "background could be more world cuppy")
import json,os,random,numpy as np,cv2
from PIL import Image,ImageFilter,ImageDraw
D=os.path.dirname(os.path.abspath(__file__));A=os.path.abspath(D+'/../../../.recordings/last-to-win/assets')+'/'
c=json.load(open(D+'/configs/world-cup-2030-winner.json'));W,H=1080,1920;rg=random.Random(7);im=Image.new('RGB',(W,H),(14,40,24));T=[t['img'] for t in c['teams']];first=['ARGENTINA','BRAZIL','FRANCE','ENGLAND','SPAIN','GERMANY','PORTUGAL','NETHERLANDS','JAPAN','MEXICO','MOROCCO','USA'];big=[t['img'] for t in c['teams'] if t['name'] in first]
fw,fh=300,196;seq=[]
for r in range(13):
    for k in range(6): seq.append((r,k))
pool=big*3+T;rg.shuffle(pool)
for n,(r,k) in enumerate(seq):
    f=Image.open(A+pool[n%len(pool)]).convert('RGB');s=min(f.size);x0=(f.width-int(s*.7))//2;y0=(f.height-int(s*.46))//2;f=np.asarray(f.crop((x0,y0,x0+int(s*.7),y0+int(s*.46))).resize((fw,fh),Image.LANCZOS),np.float32)
    ph=rg.uniform(0,6.28);xx,yy=np.meshgrid(np.arange(fw,dtype=np.float32),np.arange(fh+40,dtype=np.float32));wv=12*np.sin(xx/fw*7+ph);g=cv2.remap(f,xx,yy-20-wv,cv2.INTER_LINEAR,borderValue=(-1,-1,-1));m=(yy-20-wv>=0)&(yy-20-wv<fh-1);g*=(.84+.24*np.cos(xx/fw*7+ph))[...,None]
    q=Image.fromarray(g.clip(0,255).astype('uint8')).convert('RGBA');q.putalpha(Image.fromarray((m*255).astype('uint8')));q=q.rotate(rg.uniform(-9,9),expand=True,resample=Image.BICUBIC);x=-90+k*205+(r%2)*-95;y=-70+r*158
    sh=Image.new('RGBA',q.size);sh.putalpha(q.getchannel('A').point(lambda v:v*120//255));im.paste(Image.new('RGB',q.size,(0,0,0)),(x+7,y+12),sh.filter(ImageFilter.GaussianBlur(6)).getchannel('A'));im.paste(q,(x,y),q)
a=np.asarray(im,np.float32);yy,xx=np.mgrid[0:H,0:W].astype(np.float32);d=np.hypot(xx-540,yy-908);k=np.full((H,W),.62,np.float32);k=np.where(d<412,.20,k);k=np.where(yy<470,np.minimum(k,.20+.42*np.clip(np.abs(yy-330)/330-.35,0,1)),k);k=np.where((yy>1340)&(yy<1660),.24,k);k=cv2.GaussianBlur(k,(0,0),22);inside=(d<412);k=np.where(inside,.20,k);a*=k[...,None];a[inside]+=np.array((8,34,18))
o=Image.fromarray(a.clip(0,255).astype('uint8')).convert('RGBA');gl=Image.new('RGBA',(W,H));ImageDraw.Draw(gl).ellipse([330,600,750,1210],fill=(255,200,70,120));o.alpha_composite(gl.filter(ImageFilter.GaussianBlur(70)))
t=Image.open(A+'trophies/world-cup.png').convert('RGBA');t=t.crop(t.getchannel('A').getbbox());z=640/t.height;t=t.resize((int(t.width*z),640),Image.LANCZOS);t.putalpha(t.getchannel('A').point(lambda v:int(v*.62)));o.alpha_composite(t,(540-t.width//2,908-320))
o.convert('RGB').save(A+'wc-backdrop.png');print('ok')

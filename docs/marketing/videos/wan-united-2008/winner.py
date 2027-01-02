"""United 2008 through the exact template that won (wn50/make.py: Liverpool 2022, 106k): close crop, title for one second, badges only.
Retired men carry a picture of what they do now instead of the boots shield. python3 winner.py [--check]"""
import sys,os,json,numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont
from scipy import ndimage as nd
HERE=os.path.dirname(os.path.abspath(__file__));sys.path[:0]=[HERE,HERE+'/../wn50'];B='/home/user/Tierlist/.recordings/wn50/';REC='/home/user/Tierlist/.recordings/wan-united-2008/';k='united08'
CHK='--check' in sys.argv;COV='--cover' in sys.argv;sys.argv=sys.argv[:1]
import parts as U
K0=json.load(open(B+'master/faces.json'));N=[p[0] for p in U.P];JOB=dict(Hargreaves='📺',Tevez='👋',VanDerSar='🧤',Rooney='👑',Scholes='pod',Ferdinand='yt',Carrick='P45',Brown='🎤',Evra='👇')
def icon(s):
    im=Image.new('RGBA',(600,600));d=ImageDraw.Draw(im);d.ellipse([6,6,594,594],fill=(255,255,255,255),outline=(16,16,22,255),width=16)
    if s=='yt': d.rounded_rectangle([105,175,495,425],70,fill=(255,0,0,255));d.polygon([(255,225),(255,375),(385,300)],fill=(255,255,255,255))
    elif s=='P45': d.text((300,300),s,font=ImageFont.truetype(U.FONT,215),fill=(200,20,30,255),anchor='mm')
    else:
        q=Image.new('RGBA',(136,128));ImageDraw.Draw(q).text((0,0),'🎙️' if s=='pod' else s,font=ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf',109),embedded_color=True);q=q.crop(q.getbbox());z=370/max(q.size);q=q.resize((int(q.width*z),int(q.height*z)),Image.LANCZOS);im.alpha_composite(q,(300-q.width//2,300-q.height//2))
    return im
OV=[None]      # the strip of Brown behind Ronaldo's new arm: it must go grey with Brown, not wait for Ronaldo
def prep():
    ph=Image.open(REC+'src/team.jpg').convert('RGB');w,h=ph.size;base=np.asarray(ph,np.float32);m={n:U.mask_photo(n,(w,h)) for n in N};front=np.max([m[n] for n in U.FRONT],0)
    m['Hargreaves']*=1-m['VanDerSar'];m['Vidic']*=1-m['VanDerSar'];m['Brown']*=1-m['Ronaldo'];lab=np.zeros((h,w),np.uint8);A=base.copy()
    for n in U.ORDER_BACK+U.FRONT: lab[m[n]>.5]=N.index(n)+1
    g=(base@np.array([.299,.587,.114],np.float32))[...,None]*.86+22
    for n in N:
        if n!='Ronaldo': a=(m[n]*((1-front) if n in U.ORDER_BACK else 1))[...,None];A=A*(1-a)+g*a
    hole=nd.binary_dilation(m['Ronaldo']>.15,iterations=7);hole[640:]=False;hole[:,:1652]=False;hole&=np.max([m[o] for o in N if o!='Ronaldo'],0)<.4
    u8=A.clip(0,255).astype(np.uint8);f=cv2.GaussianBlur(cv2.inpaint(u8,hole.astype(np.uint8)*255,9,cv2.INPAINT_TELEA).astype(np.float32),(0,0),4);A=np.where(hole[...,None],f,A)
    fx,fy,fw=U.P[N.index('Ronaldo')][1];c=Image.open(REC+'cutouts/ronaldo.png').convert('RGBA');s=fw/340*1.06;c=c.resize((round(c.width*s),round(c.height*s)),Image.LANCZOS);ox,oy=int(fx+14+fw/2-(722+170)*s),int(fy+fw/2-(190+170)*s)
    c=np.asarray(c,np.float32).copy();c[...,3]*=np.clip((c.shape[0]-np.arange(c.shape[0]))/30,0,1)[:,None];x1=min(w,ox+c.shape[1]);y1=min(h,oy+c.shape[0]);y0=max(0,oy);c=c[y0-oy:y1-oy,:x1-ox];al=c[...,3]/255*(1-front[y0:y1,ox:x1])
    A[y0:y1,ox:x1]=A[y0:y1,ox:x1]*(1-al[...,None])+c[...,:3]*al[...,None];r=np.zeros((h,w),bool);r[y0:y1,ox:x1]=al>.4;r|=hole;own=r&((lab==0)|(lab==N.index('Ronaldo')+1)|(lab==N.index('Brown')+1));OV[0]=(own&(lab==N.index('Brown')+1)).astype(np.float32);lab[own]=N.index('Ronaldo')+1
    cv2.imwrite(B+f'master/{k}.png',base[...,::-1]);cv2.imwrite(B+f'comp/{k}_after.png',A[...,::-1].clip(0,255));np.savez_compressed(B+f'comp/{k}.npz',lab=lab)
    for n,s in JOB.items(): icon(s).save(B+f'badges/u08_{n}.png')
    U.boots_shield(600).save(B+'badges/u08_Vidic.png');Image.open('/home/user/Tierlist/.recordings/where-now-badges/alnassr.png').save(B+'badges/u08_Ronaldo.png')
    F=dict(sx=1,sy=1,faces=[[x,y,q,int(q*1.25)] for _,(x,y,q),_,_ in U.P]);json.dump({**K0,k:F},open(B+'master/faces.json','w'));return F
F=prep()
import types;s=open(HERE+'/../wn50/make.py').read().replace("'BEST TEAM EVER?' if fmt=='only' else ","").replace("'only':'ONLY ONE STILL PLAYS'","'only':'WHERE ARE THEY NOW?'").replace("'only':'Only One Still Plays'","'only':'Where Are They Now'")
s=s.replace("            a=soft([p['i']+1 for p in P[:m]])[...,None]","            a=soft([p['i']+1 for p in P[:m]])[...,None]") 
s=s.replace("done[m]=(base*(1-a)+after*a) if m else base","done[m]=(base*(1-a)+after*a) if m else base;nm=[p['name'] for p in P[:m]]\n            if 'Brown' in nm and 'Ronaldo' not in nm: o_=cv2.GaussianBlur(cv2.resize(OV[top:bot],(CW,H),interpolation=cv2.INTER_AREA),(0,0),1.3)[...,None];done[m]=done[m]*(1-o_)+np.clip((base@np.array([.299,.587,.114],np.float32))[...,None]*.86+22,0,255)*o_")
M=types.ModuleType('mk');M.__file__=HERE+'/../wn50/make.py';exec(compile(s,'make.py','exec'),M.__dict__)
M.OV=OV[0];M.CH[k]=('','','Man United 2008');P_=('only',[(i,n,'u08_'+n,'job',n=='Ronaldo') for i,n in enumerate(N)]);op,orw=M.plan.plan,M.plan.rows
M.plan.plan=lambda q:P_ if q==k else op(q);M.plan.rows=lambda q:{i:('back' if n in U.ORDER_BACK else 'front') for i,n in enumerate(N)} if q==k else orw(q)
if COV:
    c=open(HERE+'/../wn50/cover.py').read().replace("'only':'ONLY ONE STILL PLAYS'","'only':'WHERE ARE THEY NOW?'");C=types.ModuleType('cv');exec(compile(c,'cover.py','exec'),C.__dict__);C.CH[k]=M.CH[k];C.plan=M.plan;C.STAR[k]=('ronaldo','rooney');C.run(k)
else: M.run(k,CHK)

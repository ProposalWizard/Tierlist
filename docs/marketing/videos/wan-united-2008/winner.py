"""United 2008 through the exact template that won (wn50/make.py: Liverpool 2022, 106k): close crop, title for one second, badges only.
Retired men carry a picture of what they do now instead of the boots shield. python3 winner.py [--check]"""
import sys,os,json,numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont
from scipy import ndimage as nd
HERE=os.path.dirname(os.path.abspath(__file__));sys.path[:0]=[HERE,HERE+'/../wn50'];B='/home/user/Tierlist/.recordings/wn50/';REC='/home/user/Tierlist/.recordings/wan-united-2008/';k='united08'
CHK='--check' in sys.argv;COV='--cover' in sys.argv;sys.argv=sys.argv[:1]
import parts as U
K0=json.load(open(B+'master/faces.json'));N=[p[0] for p in U.P];JOB=dict(Hargreaves='tnt',Rooney='crown',Scholes='pod',Ferdinand='yt',Carrick='P45')
def svg(n,col,z):
    import cairosvg,io,urllib.request;f=REC+f'src/{n}.svg'
    if not os.path.exists(f): open(f,'wb').write(urllib.request.urlopen(f'https://cdn.jsdelivr.net/npm/simple-icons@13/icons/{n}.svg',timeout=20).read())
    return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=open(f,'rb').read().replace(b'<path',b'<path fill="'+col.encode()+b'"'),output_width=z))).convert('RGBA')
def icon(s):
    im=Image.new('RGBA',(600,600));d=ImageDraw.Draw(im);F=lambda z:ImageFont.truetype(U.FONT,z);d.ellipse([6,6,594,594],fill=(12,12,16,255) if s=='tnt' else (255,255,255,255),outline=(255,255,255,255) if s=='tnt' else (16,16,22,255),width=18)
    if s=='tnt': d.text((300,262),'TNT',font=F(200),fill=(255,255,255,255),anchor='mm');d.text((300,400),'SPORTS',font=F(92),fill=(255,255,255,255),anchor='mm')
    elif s=='P45': d.text((300,300),s,font=F(215),fill=(200,20,30,255),anchor='mm')
    elif s=='crown':
        g=(245,184,20,255);d.polygon([(130,225),(215,320),(300,165),(385,320),(470,225),(440,420),(160,420)],fill=g,outline=(140,90,0,255),width=8);d.rounded_rectangle([158,425,442,465],12,fill=g,outline=(140,90,0,255),width=8)
        for x,y in ((130,215),(300,150),(470,215)): d.ellipse([x-24,y-24,x+24,y+24],fill=(215,35,45,255),outline=(140,90,0,255),width=6)
    else: q=svg(*(('youtube','#FF0000') if s=='yt' else ('applepodcasts','#9933CC')),400);im.alpha_composite(q,(100,100))
    return im
OV=[None]      # the strip of Brown behind Ronaldo's new arm: it must go grey with Brown, not wait for Ronaldo
def prep():
    """lab = who owns each pixel (masks2.py). A = everybody grey; A2 = the same with Ronaldo in his new kit, used only from his own swap on"""
    ph=Image.open(REC+'src/team.jpg').convert('RGB');w,h=ph.size;base=np.asarray(ph,np.float32);lab=np.load(REC+'lab.npy');R_=N.index('Ronaldo')+1
    sm=lambda b:cv2.GaussianBlur(b.astype(np.float32),(0,0),.8);g=(base@np.array([.299,.587,.114],np.float32))[...,None]*.86+22;a=sm(nd.binary_dilation((lab>0)&(lab!=R_),iterations=2)&(lab!=R_))[...,None];A=base*(1-a)+g*a
    import nassr_kit as kit;body=(lab==R_);A2=np.where(body[...,None],kit.nassr(base,body),A);OV[0]=(A2,sm(nd.binary_dilation(body,iterations=1)&((lab==0)|body)))
    cv2.imwrite(B+f'master/{k}.png',base[...,::-1]);cv2.imwrite(B+f'comp/{k}_after.png',A[...,::-1].clip(0,255));np.savez_compressed(B+f'comp/{k}.npz',lab=lab)
    for n,s in JOB.items(): icon(s).save(B+f'badges/u08_{n}.png')
    for n in N:
        if n not in JOB: U.boots_shield(600).save(B+f'badges/u08_{n}.png')
    Image.open('/home/user/Tierlist/.recordings/where-now-badges/alnassr.png').save(B+'badges/u08_Ronaldo.png')
    F=dict(sx=1,sy=1,faces=[[x,y,q,int(q*1.25)] for _,(x,y,q),_,_ in U.P]);json.dump({**K0,k:F},open(B+'master/faces.json','w'));return F
F=prep()
import types;s=open(HERE+'/../wn50/make.py').read().replace("'BEST TEAM EVER?' if fmt=='only' else ","").replace("'only':'ONLY ONE STILL PLAYS'","'only':'WHERE ARE THEY NOW?'").replace("'only':'Only One Still Plays'","'only':'Where Are They Now'")
s=s.replace("            a=soft([p['i']+1 for p in P[:m]])[...,None]","            a=soft([p['i']+1 for p in P[:m]])[...,None]") 
s=s.replace("done[m]=(base*(1-a)+after*a) if m else base","done[m]=(base*(1-a)+after*a) if m else base\n            if m and any(p['name']=='Ronaldo' for p in P[:m]): done[m]=done[m]*(1-ROW[...,None])+ROA*ROW[...,None]")
s=s.replace("    R=plan.rows(k);fronts=","    ROA=sharp(cv(cv2.cvtColor(OV[0].clip(0,255).astype(np.uint8),cv2.COLOR_RGB2BGR)));ROW=cv2.resize(OV[1][top:bot],(CW,H),interpolation=cv2.INTER_AREA)\n    R=plan.rows(k);fronts=")
s=s.replace("a=soft([p['i']+1]);ys,xs","a=ROW if p['name']=='Ronaldo' else soft([p['i']+1]);ys,xs").replace("np.dstack([after[y0:y1,x0:x1],a_*255])","np.dstack([(ROA if p['name']=='Ronaldo' else after)[y0:y1,x0:x1],a_*255])")
M=types.ModuleType('mk');M.__file__=HERE+'/../wn50/make.py';exec(compile(s,'make.py','exec'),M.__dict__)
M.OV=OV[0];M.SPOT[k,N.index('Brown')]=(65.2,29.5,.92);M.CH[k]=('','','Man United 2008');P_=('only',[(i,n,'u08_'+n,'job',n=='Ronaldo') for i,n in enumerate(N)]);op,orw=M.plan.plan,M.plan.rows
M.plan.plan=lambda q:P_ if q==k else op(q);M.plan.rows=lambda q:{i:('back' if n in U.ORDER_BACK else 'front') for i,n in enumerate(N)} if q==k else orw(q)
if COV:
    c=open(HERE+'/../wn50/cover.py').read().replace("'only':'ONLY ONE STILL PLAYS'","'only':'WHERE ARE THEY NOW?'");C=types.ModuleType('cv');exec(compile(c,'cover.py','exec'),C.__dict__);C.CH[k]=M.CH[k];C.plan=M.plan;C.STAR[k]=('ronaldo','rooney');C.run(k)
else: M.run(k,CHK)

"""Badges, video and thumbnail for a finished line-up (after swap.py join). Run in the work folder.  make.py [stills t1,t2,...]
team.json also needs: "title":"REAL MADRID 2022", "out":"b-now-rm22", every player "b": badge file in ../badges (ret = retired, fa = free agent), "thumb":{"men":[...],"half":"key"}"""
import cv2,json,sys,os,subprocess,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
T=json.load(open('team.json'));A=json.load(open('auto.json'));PL=T['players'];HERE=os.path.dirname(os.path.abspath(__file__));up=cv2.imread('up.png');Hh,Ww=up.shape[:2];rd=lambda f:cv2.imread(f'mask/{f}.png',0)>127
O={};tops=[];bots=[];cen={}
for p in PL:
    k,i=p['k'],p['i'];m=rd(f'{k}_all');own=rd(f'{i}_all');f=A[i]['face'];j=np.array(A[i]['joints']);ys=np.where(own.any(1))[0];tops.append(ys.min());bots.append(ys.max())
    sh,hp=(j[5,:2]+j[6,:2])/2,(j[11,:2]+j[12,:2])/2;yy,xx=np.mgrid[0:Hh,0:Ww].astype(np.float32);z=own&(yy>f[1]+1.35*f[3])&(yy<hp[1]+.25*f[3]);dt=cv2.distanceTransform(z.astype(np.uint8),2,5)
    mid=sh*.45+hp*.55;s=np.minimum(dt,96)-.12*np.hypot(xx-mid[0],(yy-mid[1])*.8);y,x=np.unravel_index(int(np.where(z,s,-1e9).argmax()),z.shape);r=float(dt[y,x])
    if p.get('pos'):x,y=p['pos'][0]*Ww/1500,p['pos'][1]*Ww/1500
    size=p.get('size') or int(np.clip(r*2/4*1.02,34,48));O[k]=(x/4,y/4,size);cen[k]=(sh[0]*.6+x*.4)/4
    b=cv2.imread(f"../badges/{p['b']}.png",-1);b=np.dstack([b,np.full(b.shape[:2],255,np.uint8)]) if b.shape[2]==3 else b
    ys,xs=np.where(b[...,3]>20);b=b[ys.min():ys.max()+1,xs.min():xs.max()+1].astype(np.float32);g=size*4/max(b.shape[:2]);b[...,:3]*=b[...,3:]/255;b=cv2.resize(b,None,fx=g,fy=g,interpolation=cv2.INTER_AREA if g<1 else cv2.INTER_CUBIC);b=cv2.copyMakeBorder(np.clip(b,0,255),12,12,12,12,cv2.BORDER_CONSTANT)
    a=b[...,3:]/255;e=cv2.GaussianBlur(cv2.dilate(b[...,3],cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(13,13))),(0,0),.8)[...,None];cv2.imwrite(f'ref/bdg_{k}.png',np.dstack([b[...,:3]+255*(1-a),e]).astype(np.uint8))
top,bot=min(tops)/4,max(bots)/4;th=bot-top;cropH=min(T.get('cropH') or th*1.15,Hh/4);cropY=float(np.clip(T.get('cropY') if T.get('cropY') is not None else top-(cropH-th)*.62,0,Hh/4-cropH));order=T.get('order') or sorted(cen,key=cen.get)
real=[p['k'] for p in PL if p.get('real')];it=iter(real);order=[next(it) if k in real else k for k in order]      # changed men must appear in the order they were joined
print('order',order,'cropH',round(cropH),'cropY',round(cropY),'team',round(top),round(bot),'photo',Ww//4,Hh//4)
more=1.1233*(len(order)-11)      # a twelfth man (the manager) gets his own beat at the end
D=dict(title=[T['title'],'WHERE ARE THEY NOW?'],end='WHO HAD THE BEST CAREER?',order=order,t0=1.45,gap=1.1233,titleEnd=1.2,endAt=13.0+more,len=14.22+more,out=T['out']+'.mp4',cropH=cropH,cropY=cropY,titleY=880,real=[p['k'] for p in PL if p.get('real')],titleHold=.9,panEnd=12.92+more,switchAt=.65,centres=cen,trim=[.2,.1],auto=1,pos=O)
json.dump(D,open('video.json','w'))
a=['nice','-n','3',sys.executable,'-I',HERE+'/video.py','video.json']+sys.argv[1:2];subprocess.run(a,check=True)
if len(sys.argv)>1:                       # stills: one sheet
    S=[cv2.resize(cv2.imread(f'st_{float(t):05.2f}.jpg'),(360,640),interpolation=3) for t in sys.argv[1].split(',')];n=5;S+=[np.zeros_like(S[0])]*(-len(S)%n);cv2.imwrite('stills.jpg',np.vstack([np.hstack(S[q:q+n]) for q in range(0,len(S),n)]))
# thumbnail
R='/home/user/Tierlist/';F=lambda s:ImageFont.truetype(R+'.recordings/fonts/Poppins-ExtraBold.ttf',s);W,H=1080,1920;Q=T['thumb'];men=Q['men'];hk=Q.get('half')
y,x=np.mgrid[0:H,0:W].astype(float);u=y/H;st=(((x+y*.62)//120)%2==0)[...,None];im=Image.fromarray(np.clip(np.stack([6+0*u,34*(1-u)+10,130*(1-u)+38],-1)+st*np.stack([4*(1-u),16*(1-u),46*(1-u)],-1),0,255).astype('uint8')).convert('RGBA')
idx={p['k']:p['i'] for p in PL};fin=cv2.imread('final.png');img=up.copy();M=np.zeros((Hh,Ww),np.uint8)
for k in men:M|=rd(f'{idx[k]}_all').astype(np.uint8)
for q in Q.get('add',[]):cv2.fillPoly(M,[(np.array(q)*Ww/1500).astype(np.int32)],1)            # a pennant they hold, people.jpg pixels
for q in Q.get('cut',[]):cv2.fillPoly(M,[(np.array(q)*Ww/1500).astype(np.int32)],0)            # somebody else's arm
M=cv2.morphologyEx(M,cv2.MORPH_CLOSE,np.ones((13,13)))
if hk:
    cx=int(A[idx[hk]]['joints'][0][0]) if not Q.get('split') else int(Q['split']*Ww/1500);me=rd(f'{hk}_all');h=me.copy();h[:,:cx]=False;img[h]=fin[h];M|=h.astype(np.uint8)
_,L,s4,_=cv2.connectedComponentsWithStats(M);M=np.isin(L,[t for t in range(1,len(s4)) if s4[t,4]>max(3000,.012*s4[1:,4].max())]).astype(np.uint8)*255;M=(cv2.GaussianBlur(M,(0,0),Ww/330)>132).astype(np.uint8)*255;M=cv2.GaussianBlur(cv2.erode(M,np.ones((5,5))),(0,0),2)   # stair steps off the outline
ys,xs=np.where(M>99);b=Q.get('box');x0,x1,y0,y1=(xs.min()-8,xs.max()+8,ys.min()-8,ys.max()+8) if not b else [int(v*Ww/1500) for v in (b[0],b[2],b[1],b[3])];x0,y0=max(x0,0),max(y0,0);c=np.dstack([img[...,::-1],M])[y0:y1,x0:x1]
s=min(1090/(x1-x0),1150/(y1-y0));P=Image.fromarray(c).resize((int(c.shape[1]*s),int(c.shape[0]*s)),Image.LANCZOS);X0=(W-P.width)//2;Y0=1745-P.height;Z=lambda a,b:(int((a-x0)*s)+X0,int((b-y0)*s)+Y0)
g=Image.new('RGBA',(W,H));ImageDraw.Draw(g).ellipse((60,Y0+60,1020,Y0+1060),fill=(70,130,255,120));im.alpha_composite(g.filter(ImageFilter.GaussianBlur(130)))
sh=Image.new('RGBA',(W,H));ImageDraw.Draw(sh).ellipse((40,1660,1040,1775),fill=(0,0,0,150));im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(26)))
al=Image.new('L',(W,H));al.paste(P.getchannel('A'),(X0,Y0));e=al.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1));im.paste((255,255,255,255),(0,0),e);lay=Image.new('RGBA',(W,H));lay.paste(P,(X0,Y0));im.alpha_composite(lay)
d=ImageDraw.Draw(im)
if hk:
    f=A[idx[hk]]['face'];v=np.where(rd(f'{idx[hk]}_all')[:,cx-3:cx+4].any(1))[0];v=v[v>f[1]+1.3*f[3]];gp=np.where(np.diff(v)>30)[0];e1=v[gp[0]] if len(gp) else v[-1];a,b=Z(cx,v[0]),Z(cx,e1);d.line((a[0],a[1],b[0],b[1]),fill=(255,255,255,255),width=9)
for k in Q.get('ask') or [k for k in men if k!=hk]:
    X,Y=Z(O[k][0]*4,O[k][1]*4);r=54;d.ellipse((X-r-7,Y-r-7,X+r+7,Y+r+7),fill='#111111');d.ellipse((X-r,Y-r,X+r,Y+r),fill='#ffd63a');d.text((X,Y+3),'?',font=F(int(r*1.55)),fill='#111111',anchor='mm')
def tx(t,yy,z,c):
    while d.textlength(t,font=F(z))>980:z-=2
    d.text((W//2+4,yy+7),t,font=F(z),fill=(0,0,0,130),anchor='mm');d.text((W//2,yy),t,font=F(z),fill=c,anchor='mm')
tx(T['title'],165,124,(255,255,255));tx('WHERE ARE',312,158,(255,214,58));tx('THEY NOW?',462,158,(255,214,58))
b=Image.open(R+'tools/video-render/batch/ucl/brand.png').convert('RGBA');b=b.crop(b.getbbox());b=b.resize((int(b.width*78/b.height),78),Image.LANCZOS);im.alpha_composite(b,((W-b.width)//2,1802));im.convert('RGB').save(T['out']+'.jpg',quality=94)

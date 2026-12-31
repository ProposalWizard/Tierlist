# make.py teams... [--check] : the 14 s kit swap video (sizes and beats as the United one that worked) from master + comp/<team>_after.png + who owns each pixel
import sys,json,os,subprocess,cv2,numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
from scipy.interpolate import PchipInterpolator
D='/home/user/Tierlist/docs/marketing/videos/'
for p in ('wn50','v70-united-2021-where-now','statics'): sys.path.insert(0,D+p)
sys.path.insert(0,'/home/user/Tierlist/docs/marketing/statics')
import plan,kit2
from choose import CH
from kitswap import fit_font,ease_out,boots_shield,free_shield_white,with_shadow,Layer,blend,GOLD
W,H,FPS=1080,1920,30;B='/home/user/Tierlist/.recordings/wn50/';FJ=json.load(open(B+'master/faces.json'))
HEAD={'now':'WHERE ARE THEY NOW?','ended':'WHERE DID THEY END UP?','only':'ONLY ONE STILL PLAYS'}
DUR,HOLD,Q0,T0=14.0,1.3,.55,.9
def text(lines,sizes,y0,band=None):
    L=Image.new('RGBA',(W,H))
    if band:
        b=Image.new('L',(W,H));ImageDraw.Draw(b).rectangle([0,0,W,band],fill=120);L.paste(Image.new('RGBA',(W,H),(6,8,14,255)),(0,0),b.filter(ImageFilter.GaussianBlur(50)))
    d=ImageDraw.Draw(L);y=y0
    for j,(t,s) in enumerate(zip(lines,sizes)):
        f=fit_font(d,t,s,W-130);d.text((W/2+3,y+6),t,font=f,fill=(0,0,0,200),anchor='ma',stroke_width=7,stroke_fill=(0,0,0,200))
        d.text((W/2,y),t,font=f,fill=(255,)*4 if j<len(lines)-1 else GOLD+(255,),anchor='ma',stroke_width=6,stroke_fill=(10,10,14,255));y+=int(f.size*1.08)
    return L
def pill(t,size,pad=44):
    d=ImageDraw.Draw(Image.new('L',(9,9)));f=fit_font(d,t,size,W-200);w=int(d.textlength(t,font=f))+2*pad;h=int(f.size*1.6);L=Image.new('RGBA',(w+40,h+40));s=Image.new('RGBA',L.size)
    ImageDraw.Draw(s).rounded_rectangle([20,28,20+w,28+h],radius=h//2,fill=(0,0,0,170));L.alpha_composite(s.filter(ImageFilter.GaussianBlur(8)));d=ImageDraw.Draw(L)
    d.rounded_rectangle([20,20,20+w,20+h],radius=h//2,fill=GOLD+(255,),outline=(20,12,0,255),width=max(3,size//12));d.text((20+w/2,20+h/2),t,font=f,fill=(16,10,0,255),anchor='mm');return L
def edge(b,after,at,p):
    # a badge that would vanish into the shirt gets a thin white edge
    A=np.asarray(b,np.float32);h,w=A.shape[:2];y,x=int(at[1]-h/2),int(at[0]-w/2);S=after[max(0,y):y+h,max(0,x):x+w]
    if S.shape[:2]!=(h,w): return b
    m=A[...,3]>200;rim=m&~nd.binary_erosion(m,iterations=max(2,w//14));d=np.abs(A[...,:3]-S).mean(2)[rim]
    if np.median(d)>(110 if p['club'] in ('Liverpool','Olympiacos') else 48): return b
    p['edge']=1;n=max(3,w//28);q=np.pad(A,((n+1,n+1),(n+1,n+1),(0,0)));a=q[...,3]/255;big=cv2.GaussianBlur(cv2.dilate(a,cv2.getStructuringElement(2,(2*n+1,2*n+1))),(0,0),.8)
    rgb=q[...,:3]*a[...,None]+255*(1-a[...,None]);return Image.fromarray(np.dstack([rgb,np.maximum(a,big)*255]).clip(0,255).astype(np.uint8),'RGBA')
# badge spots put by hand where another man's head is in the way: (team, face) -> (x, y in % of the finished picture, size in face widths)
SPOT={('arg22',9):(85.6,25.4,.80),('arg22',10):(85.2,42.0,1.15)}
def run(k,check=False):
    title,fmt=CH[k][2],plan.plan(k)[0];M=cv2.imread(B+f'master/{k}.png');A=cv2.imread(B+f'comp/{k}_after.png');lab=np.load(B+f'comp/{k}.npz')['lab'];F=FJ[k]
    ph,pw=M.shape[:2];lab=cv2.resize(lab,(pw,ph),interpolation=0);P=[dict(i=i,name=n,club=c,st=s,act=a,face=F['faces'][i]) for i,n,c,s,a in plan.plan(k)[1] if F['faces'][i]]
    fw=float(np.median([p['face'][2] for p in P]));top=max(0,int(min(p['face'][1] for p in P)-1.8*fw));feet=np.where((lab>0).sum(1)>40)[0].max();bot=min(ph,int(feet+.085*(feet-top)))
    if k=='lyon20': bot=int(top+(bot-top)*.8) # most of the club board goes
    ky=H/(bot-top);kx=ky*F['sy']/F['sx'];CW=round(pw*kx);cv=lambda i:cv2.resize(i[top:bot],(CW,H),interpolation=cv2.INTER_LANCZOS4 if ky>1 else cv2.INTER_AREA)
    sharp=lambda i:np.asarray(Image.fromarray(cv2.cvtColor(i,cv2.COLOR_BGR2RGB)).filter(ImageFilter.UnsharpMask(2.2,60,2)),np.float32)
    base,after=sharp(cv(M)),sharp(cv(A))
    soft=lambda ids:cv2.GaussianBlur(cv2.resize(np.isin(lab,ids).astype(np.float32)[top:bot],(CW,H),interpolation=cv2.INTER_AREA),(0,0),1.3)
    if fmt=='now':      # every retired man goes grey, with the boots shield (Harry, 28 Dec 2026: "ALL OF the retired players should have been greyed out")
        g_=soft([p['i']+1 for p in P if p['st']=='grey'])[...,None];lum=(base@np.array([.299,.587,.114],np.float32))[...,None];after=after*(1-g_)+np.clip(lum*.86+22,0,255)*g_
    R=plan.rows(k);fronts=soft([p['i']+1 for p in P if R[p['i']].startswith('front')])
    for p in P:
        x,y,w,h=p['face'];p['fc']=fc=((x+w/2)*kx,(y+h/2-top)*ky);u=w*kx;a=soft([p['i']+1]);ys,xs=np.where(a>.02);x0,x1,y0,y1=max(0,xs.min()-1),xs.max()+2,ys.min(),ys.max()+1
        a_=a[y0:y1,x0:x1];p['lay']=Layer(Image.fromarray(np.dstack([after[y0:y1,x0:x1],a_*255]).clip(0,255).astype(np.uint8),'RGBA'),x0,y0)
        if R[p['i']].startswith('back'): p['hide']=fronts
        # badge: the clearest patch of his own chest
        vis=nd.distance_transform_edt(a_>.6);yy,xx=np.mgrid[y0:y1,x0:x1][:, :vis.shape[0],:vis.shape[1]];best=None
        r_=np.hypot(xx-fc[0],yy-fc[1])
        near=[((g[0]+g[2]/2)*kx,(g[1]+g[3]/2-top)*ky,g[2]*kx) for o in P if o is not p for g in [o['face']]];clear=np.ones(vis.shape,bool)
        for a1,b1,c1 in near: clear&=np.hypot(xx-a1,(yy-b1)*.85)>.62*c1+.42*u
        for clr,wide in ((1,1.0),(1,2.8),(0,2.8)):
            ok=(r_>1.6*u)&(clear if clr else True)&(yy>fc[1]+(1.3 if wide<2 else .5)*u)&(yy<fc[1]+(2.9+wide*.4)*u)&(abs(xx-fc[0])<wide*u);d=np.where(ok,np.minimum(vis,.7*u)-.10*np.hypot(xx-fc[0],yy-fc[1]-2.25*u),-1e9);j=np.unravel_index(d.argmax(),d.shape);best=(xx[j],yy[j],vis[j])
            if vis[j]>(.45 if wide<2 else .22)*u and d[j]>-1e8: break
        if not clear[np.clip(best[1]-y0,0,clear.shape[0]-1),np.clip(best[0]-x0,0,clear.shape[1]-1)]: p['hit']=1
        if (k,p['i']) in SPOT: q_=SPOT[k,p['i']];best=(q_[0]*CW/100,q_[1]*H/100,q_[2]*u/2.2);p['hit']=0
        size=int(np.clip(best[2]*2.2,.66*u,1.2*u));gr=p['st']=='grey';b=(free_shield_white(600) if plan.f(p['name']) in plan.FREE else boots_shield(600)) if gr else Image.open(B+f"badges/{p['club']}.png").convert('RGBA')
        b=b.crop(b.getbbox());s=min(size/b.width,size*1.15/b.height);b=edge(b.resize((max(1,int(b.width*s)),max(1,int(b.height*s))),Image.LANCZOS),after,best,p);b=with_shadow(b);p['bc']=best[:2];p['bad']=Layer(b,best[0]-b.width/2,best[1]-b.height/2)
        if fmt!='now' and p['act']: t=pill('STILL PLAYING',34,24);ty=best[1]+b.height/2-14;hit=any(abs(a1-best[0])<t.width/2+.4*c1 and ty+t.height>b1-1.0*c1 and ty<b1+.9*c1 for a1,b1,c1 in near) or ty<fc[1]+1.0*u;p['tag']=Layer(t,np.clip((fc[0] if hit else best[0])-t.width/2,0,CW-t.width),max(4,fc[1]-1.25*u-t.height+20) if hit else ty)
        p['small']=best[2]/u
    P.sort(key=lambda p:p['fc'][0])
    if fmt!='now': still=[p for p in P if p['act']];P=[p for p in P if not p['act']]+still[::-1]
    n=len(P);gap=(DUR-HOLD-Q0-T0)/(n-1);T=[T0+j*gap for j in range(n)];q=T[-1]+Q0;cl=lambda x:min(max(x,W/2),CW-W/2)
    ts=[0,.45]+T+[T[-1]+.4,DUR+1];xs=[cl(P[0]['fc'][0]+160)]*2+[cl(p['fc'][0]) for p in P]+[cl(P[-1]['fc'][0])]*2
    g=np.arange(0,DUR+.5,1/FPS);cam=nd.gaussian_filter1d(PchipInterpolator(ts,xs)(g),FPS*.42,mode='nearest')
    print(k,fmt,'still',sum(p['act'] for p in P),'pic',CW,'off-centre max',round(max(abs(cam[int(t*FPS)]-p['fc'][0]) for t,p in zip(T,P) if W/2<p['fc'][0]<CW-W/2)),'white edge',[p['name'] for p in P if p.get('edge')],'near a face',[p['name'] for p in P if p.get('hit')],'small badge spots',[p['name'] for p in P if p['small']<.3],flush=True)
    hk=text([title.upper(),HEAD[fmt]],[92,80],1262);lg=Image.new('RGBA',(W,H));kit2.brand_big(lg,cx=W//2,y=1838,icon=60,size=34);qq=pill('BEST TEAM EVER?' if fmt=='only' else 'WHO HAD THE BEST CAREER?',72)
    fl=lambda L:Layer(L,0,0);hk,lg=fl(hk),fl(lg);ql=Layer(qq,W/2-qq.width/2,1300-20);done={}
    def settled(m):
        if m not in done:
            done.clear();a=soft([p['i']+1 for p in P[:m]])[...,None];done[m]=(base*(1-a)+after*a) if m else base
        return done[m]
    def frame(fi,ov=True,x=None):
        t=fi/FPS;m=sum((t-tt)*FPS>=9 for tt in T);x0=int(round((cam[min(fi,len(cam)-1)] if x is None else x)-W/2));x0=max(0,min(CW-W,x0));o=settled(m)[:,x0:x0+W].copy()
        for j,p in enumerate(P):
            f=(t-T[j])*FPS
            if f<0: break
            if j>=m:
                keep=o.copy() if 'hide' in p else None
                if f<2: blend(o,p['lay'],x0,flat_white=True,alpha=.92)
                else: blend(o,p['lay'],x0,white=.55*(1-ease_out((f-2)/7)),scale=1+.06*(1-ease_out((f-2)/6)),cx=p['fc'][0],cy=p['fc'][1])
                if keep is not None: h=p['hide'][:,x0:x0+W,None];o=o*(1-h)+keep*h
        for j,p in enumerate(P):
            f=(t-T[j])*FPS
            if f<3: continue
            u=(f-3)/6;bs=.5+.62*u/.5 if u<.5 else 1.12-.12*ease_out((u-.5)/.5);blend(o,p['bad'],x0,alpha=min(1,(f-3)/2+.3),scale=bs,cx=p['bc'][0],cy=p['bc'][1])
            if 'tag' in p and f>=7: blend(o,p['tag'],x0,alpha=min(1,(f-7)/3+.3),scale=.8+.2*ease_out((f-7)/5),cx=p['bc'][0],cy=p['tag'].y+20)
        if ov:
            ha=max(0,min(1,(.85-t)/.3))
            if ha: blend(o,hk,0,alpha=ha)
            blend(o,lg,0)
            if t>=q: e=ease_out((t-q)/.25);blend(o,ql,0,alpha=min(1,(t-q)/.25),scale=.92+.08*e,cx=W/2,cy=1300+57)
        return o.clip(0,255).astype(np.uint8)
    os.makedirs(B+'vid',exist_ok=True)
    if check:
        z=int(DUR*FPS)-1;S=[frame(z,False,x) for x in np.arange(W/2,CW-W/2+W-1,W).clip(W/2,CW-W/2)];st=np.zeros((H,CW,3),np.uint8)
        for x,s in zip(np.arange(W/2,CW-W/2+W-1,W).clip(W/2,CW-W/2),S): x=max(0,min(CW-W,int(round(x-W/2))));st[:,x:x+W]=s
        cv2.imwrite(B+f'vid/{k}_end.jpg',cv2.cvtColor(cv2.resize(st,(round(CW*.55),round(H*.55)),interpolation=3),cv2.COLOR_RGB2BGR),[1,88]);return
    raw=B+f'vid/{k}_raw.mp4';wav=B+f'vid/{k}.wav';out=B+f'vid/{title} - '+{'now':'Where Are They Now','ended':'Where Did They End Up','only':'Only One Still Plays'}[fmt]+' - v1.mp4'
    pr=subprocess.Popen(f'ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s {W}x{H} -r {FPS} -i - -c:v libx264 -crf 17 -preset fast -pix_fmt yuv420p'.split()+[raw],stdin=subprocess.PIPE)
    for fi in range(int(DUR*FPS)): pr.stdin.write(frame(fi).tobytes())
    pr.stdin.close();assert pr.wait()==0
    subprocess.run([sys.executable,D+'_shared/wn_music.py','--swaps',','.join('%.3f'%t for t in T),'--dur',str(DUR),'--out',wav,'--grey',','.join(str(j+1) for j,p in enumerate(P) if p['st']=='grey'),'--question','%.3f'%q],check=True,stdout=subprocess.DEVNULL)
    subprocess.run(['ffmpeg','-y','-v','error','-i',raw,'-i',wav,'-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-ar','48000','-b:a','192k','-af','loudnorm=I=-14:TP=-1.5','-shortest','-movflags','+faststart',out],check=True);os.remove(raw);os.remove(wav)
    subprocess.run(['ffmpeg','-v','error','-y','-i',out,'-vf','fps=1.45,scale=200:-1,tile=10x2','-frames:v','1',B+f'vid/{k}_sheet.jpg'],check=True);print('OK',out,flush=True)
if __name__=='__main__':
    a=[x for x in sys.argv[1:] if x!='--check']
    for k in a:
        try: run(k,'--check' in sys.argv)
        except Exception as e: import traceback;traceback.print_exc();print(k,'FAIL',repr(e),flush=True)

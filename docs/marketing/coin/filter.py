# draws one filter video (layout measured off the 2025 stills). python3 filter.py <job.json> [info | still t1 t2 ...]   job = one entry written by filter_jobs.py
import sys,os,json,math,random,subprocess,numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import filter_sim as S
cv2.setNumThreads(1);D=os.path.dirname(os.path.abspath(__file__));REPO=os.path.abspath(D+'/../../..');WK=REPO+'/.recordings/coin/';FT=REPO+'/.recordings/fonts/';BD=REPO+'/.recordings/last-to-win/assets/badges/'
X,Y,FPS=1080,1920,60;Y0=2027
class Job:
    def __init__(s,J):
        s.J=J;s.run=S.run(J['seed']);s.R=s.run['R'];s.end=s.run['end'];s.step=J.get('step',1)
        s.rate=J.get('rate',S.RATE)
        # the speed ramp: real speed for the question, fast through the seasons, SLOW whenever it nearly goes in, slowest for the drop (Harry, 31 Dec 2026)
        n=int(s.end*200)+1;tau=np.arange(n)/200;sm=lambda a,b,r:np.clip((tau-a)/r+.5,0,1)*np.clip((b-tau)/r+.5,0,1);W=sm(-1,J['intro'],.5);SL=sm(s.end-.75,s.end+9,.3);s.win=[]
        for q in s.run['near']:
            i=int(q*FPS);e=i
            while e<len(s.R)-1 and e-i<54 and s.R[e][1]+S.CL*abs(math.sin(s.R[e][2]))>S.TOPY+10: e+=1
            w=(q-.22,max(q+.30,min(e/FPS+.05,q+.75)));s.win.append(w);SL=np.maximum(SL,sm(*w,.2));W=np.maximum(W,sm(w[0]-.3,w[1]+.25,.35))
        s.K=J['fast'];v=1+(s.K-1)*(1-W);s.v=v*(1-SL)+J.get('slow',.38)*SL;s.rt=np.concatenate([[0],np.cumsum(1/s.v[:-1]/200)])
        s.tau=tau;s.VE=float(s.rt[-1]);s.total=s.VE+J['tail'];s.NF=int(s.total*FPS);s.last=s.year(s.end)
    def sim(s,v): return float(np.interp(v,s.rt,s.tau)) if v<s.VE else s.end+(v-s.VE)
    def speed(s,v): return float(np.interp(v,s.rt,s.v)) if v<s.VE else 1.
    def real(s,t): return float(np.interp(t,s.tau,s.rt)) if t<s.end else s.VE+t-s.end
    def year(s,t): return Y0+s.step*int(max(0,min(t,s.end)-.75)*s.rate/s.step)+(s.J.get('off',0))
F_=lambda n,z:ImageFont.truetype(FT+n,z);PX=lambda z:F_('Poppins-ExtraBold.ttf',z)
def TT(z,w=700,sl=0): f=F_('TikTokSans.ttf',z);f.set_variation_by_axes([{b'Weight':w,b'Slant':sl}.get(a['name'],a['default']) for a in f.get_variation_axes()]);return f
def spr(im): a=np.asarray(im,np.float32);return a[...,:3][...,::-1]*(a[...,3:]/255),a[...,3:]/255
def put(f,s,x,y,a=1.):
    c,m=s;h,w=m.shape[:2];x,y=int(round(x)),int(round(y));x0,y0=max(0,x),max(0,y);x1,y1=min(X,x+w),min(Y,y+h)
    if x1<=x0 or y1<=y0 or a<=0: return
    c=c[y0-y:y1-y,x0-x:x1-x];m=m[y0-y:y1-y,x0-x:x1-x];r=f[y0:y1,x0:x1];r[:]=(r*(1-m*a)+c*a).astype(np.uint8)
def mid(f,s,x,y,a=1.,z=1.):
    if abs(z-1)>.004: h,w=s[1].shape[:2];n=(max(1,int(w*z)),max(1,int(h*z)));s=(cv2.resize(s[0],n,interpolation=1),cv2.resize(s[1],n,interpolation=1).reshape(n[1],n[0],1))
    put(f,s,x-s[1].shape[1]/2,y-s[1].shape[0]/2,a)
def rot(s,an): c,m=s;h,w=m.shape[:2];M=cv2.getRotationMatrix2D((w/2-.5,h/2-.5),-math.degrees(an),1);return cv2.warpAffine(c,M,(w,h)),cv2.warpAffine(m,M,(w,h))[...,None]
def out(t,f,fill,st=8,pad=24):      # yellow or white words with the black outline and drop the filter uses
    w=int(f.getlength(t))+2*pad+2*st;h=int(f.size*1.5)+2*st;im=Image.new('RGBA',(w,h));d=ImageDraw.Draw(im)
    for dy in range(int(st*.9),-1,-1): d.text((w/2+dy*.5,h/2+dy),t,font=f,fill=(0,0,0,255),anchor='mm',stroke_width=st,stroke_fill=(0,0,0,255))
    d.text((w/2,h/2),t,font=f,fill=fill,anchor='mm');return spr(im)
def header(J):
    ls=J['head'];it=J.get('it');z=54
    f=TT(z,800 if it else 650,-6 if it else 0)
    while max(f.getlength(t) for t in ls)>960: z-=1;f=TT(z,800 if it else 650,-6 if it else 0)
    h=int(z*1.38);W=[f.getlength(t) for t in ls];im=Image.new('RGBA',(X,2*h+30));m=Image.new('L',im.size);d=ImageDraw.Draw(m)
    for i,w in enumerate(W): d.rounded_rectangle((540-w/2-30,10+i*(h-4),540+w/2+30,10+i*(h-4)+h),18,fill=255)
    m=m.filter(ImageFilter.GaussianBlur(5)).point(lambda v:max(0,min(255,int((v-128)*6+128))));im=Image.new('RGBA',im.size,(255,255,255,0));im.putalpha(m);d=ImageDraw.Draw(im)
    for i,t in enumerate(ls): d.text((540,10+i*(h-4)+h/2),t,font=f,fill=(8,8,10,255),anchor='mm')
    return spr(im)
def board():
    q=2;im=Image.new('RGBA',(X*q,Y*q));w=Image.new('RGBA',im.size,(248,197,132,255));d=ImageDraw.Draw(w);rs=random.Random(3)
    for _ in range(950):      # the filter's long thin grain lines
        x,y,l=rs.uniform(-200,1080),rs.uniform(960,1920),rs.uniform(60,420);h=rs.uniform(1,3.2);c=rs.choice(((232,170,98),(236,178,108),(226,160,86)));pts=[(x*q,y*q),((x+l*.5)*q,(y-h)*q),((x+l)*q,y*q),((x+l*.5)*q,(y+h)*q)];d.polygon(pts,fill=(*c,255))
    m=Image.new('L',im.size);d=ImageDraw.Draw(m);sl=S.SLOT;P=[[(-60,S.RIM-53),(540-sl,S.TOPY),(540-sl,2000),(-60,2000)],[(1140,S.RIM-53),(540+sl,S.TOPY),(540+sl,2000),(1140,2000)]]
    for p in P: d.polygon([(a*q,b*q) for a,b in p],fill=255)
    im.paste(w,(0,0),m);d=ImageDraw.Draw(im)
    for p in P:
        a,b,c=p[0],p[1],p[2]
        for wd,cl,of in((13,(196,120,62,255),6),(4,(44,26,18,255),0)): s_=1 if a[0]<540 else -1;d.line([((a[0]-of*s_*.7)*q,(a[1]+of)*q),((b[0]-of*s_)*q,(b[1]+of*.4)*q),((c[0]-of*s_)*q,c[1]*q)],fill=cl,width=wd*q,joint='curve')
    return spr(im.resize((X,Y),Image.LANCZOS))
def bar():
    q=3;w,h=int(2*S.CL*q),int(2*S.CT*q);im=Image.new('RGBA',(w+30*q,w+30*q));g=Image.new('RGBA',(w,h));a=np.zeros((h,w,4),np.float32);u=np.linspace(0,1,w)[None,:,None];k=np.linspace(0,1,h)[:,None,None];a[...,:3]=np.array([255,214,92])*(1-u)+np.array([206,150,40])*u;a[...,:3]*=1.06-.16*k;a[...,:3]=np.where((u+k*.12)%.42<.05,a[...,:3]*1.10,a[...,:3]);a[...,3]=255;g=Image.fromarray(a.clip(0,255).astype(np.uint8),'RGBA');d=ImageDraw.Draw(g);e=6*q
    d.polygon([(0,0),(w,0),(w-e,e),(e,e)],fill=(255,240,150,255));d.polygon([(0,0),(e,e),(e,h-e),(0,h)],fill=(255,232,120,255));d.polygon([(0,h),(e,h-e),(w-e,h-e),(w,h)],fill=(150,100,14,255));d.polygon([(w,0),(w-e,e),(w-e,h-e),(w,h)],fill=(176,122,24,255));d.rectangle([e,e,w-e,h-e],outline=(140,94,14,255),width=q);d.rectangle([0,0,w-1,h-1],outline=(92,58,4,255),width=q);im.alpha_composite(g,((im.width-w)//2,(im.height-h)//2));return spr(im.resize((im.width//q,)*2,Image.LANCZOS))
def crest(J,z): b=Image.open(BD+J['badge']).convert('RGBA');b=b.crop(b.getchannel('A').getbbox());k=z/max(b.size);return b.resize((int(b.width*k),int(b.height*k)),Image.LANCZOS)
def wall(J):      # his cream wall, with the club's colours washed over it and the badge up where his face was
    yy,xx=np.mgrid[0:Y,0:X].astype(np.float32);c=np.array(J['col'],np.float32);w=np.array([222,208,188],np.float32);r=np.hypot((xx-540)/760,(yy-780)/820);a=w[None,None]*(1.08-.30*np.clip(r,0,1.6)[...,None]);k=np.clip((r-.42)*.62,0,.55)[...,None];a=a*(1-k)+c*.8*k;a+=np.random.default_rng(1).normal(0,2.2,(Y,X,1));im=Image.fromarray(a.clip(0,255).astype(np.uint8)).convert('RGBA');return np.asarray(im.convert('RGB'))[...,::-1].copy()
def shadowed(b,bl=16,dy=14,al=120): im=Image.new('RGBA',(b.width+80,b.height+90));s=Image.new('RGBA',im.size);s.paste((30,16,8,al),(40,36+dy),b.getchannel('A'));im.alpha_composite(s.filter(ImageFilter.GaussianBlur(bl)));im.alpha_composite(b,(40,36));return spr(im)
ORDW=lambda n:f"{n}{'th' if 10<=n%100<=20 else {1:'st',2:'nd',3:'rd'}.get(n%10,'th')}"
def table(J):
    f=TT(38,800);L=[f"{ORDW(r)} - {n} - {y}" for n,y,r in J['table']];im=Image.new('RGBA',(X,len(L)*60+30));d=ImageDraw.Draw(im)
    for i,t in enumerate(L):
        w=f.getlength(t);me=J['table'][i][0]==J['club'];d.rounded_rectangle([540-w/2-18,8+i*58,540+w/2+18,8+i*58+58],8,fill=(0,0,0,235));d.text((540,8+i*58+29),t,font=f,fill=(255,214,60,255) if me else (255,255,255,255),anchor='mm')
    return spr(im)
class Draw:
    def __init__(s,job):
        s.j=job;J=s.J=job.J;s.wall=wall(J);s.board=board();s.bar=bar();s.hd=header(J);s.crest=shadowed(crest(J,470));s.C={};sys.path.insert(0,REPO+'/docs/marketing/statics');import kit2;lg=Image.new('RGBA',(X,Y));kit2.brand_big(lg,cx=250,y=1700,icon=54,size=30);s.lg=spr(lg.crop(lg.getbbox()));s.lgp=lg.getbbox()[:2];s.tb=table(J) if len(J.get('table',[]))>1 else None
        rg=random.Random(J['seed']);s.st=[]
        for _ in range(64):      # the party streamers that shoot out of the slot
            a=rg.gauss(-math.pi/2,.46);v=rg.uniform(1300,3000);s.st.append((rg.uniform(0,.35),v*math.cos(a),v*math.sin(a),rg.choice(((150,232,60),(70,224,255),(70,160,255),(190,235,90))),rg.uniform(3,7),rg.uniform(0,6),rg.uniform(5,11),rg.uniform(30,120)))
        s.cf=[(rg.uniform(0,.5),rg.gauss(0,480),-rg.uniform(900,2500),rg.uniform(6,13),rg.choice(((150,232,60),(70,224,255),(70,160,255),(255,255,255))),rg.uniform(-9,9),rg.uniform(0,6)) for _ in range(150)]
        s.hits=[(job.real(e[0]),e[1]) for e in job.run['ev'] if e[0]<job.end]
    def c(s,k,fn):
        if k not in s.C: s.C[k]=fn()
        return s.C[k]
    def pos(s,t): u=t*S.FPS-1;R=s.j.R;i=max(0,min(len(R)-1,int(u)));k=min(len(R)-1,i+1);q=max(0,min(1,u-i));return [R[i][z]+(R[k][z]-R[i][z])*q for z in range(3)]
    def frame(s,k):
        v=k/FPS;j=s.j;t=j.sim(v);sp=j.speed(v);E=v>=j.VE;f=s.wall.copy();h=max([0]+[math.exp(-(v-a)*13)*min(1,b/700) for a,b in s.hits if 0<=v-a<.4]);pop=1+.55*math.exp(-v*7)*math.cos(v*16) if v<1 else 1
        mid(f,s.crest,540,790,1 if not E else max(.35,1-(v-j.VE)*3),(1+.05*h*(sp<2.5))*(.75+.25*min(1,v/.12))*pop**.5);cv2.rectangle(f,(500,1520),(580,1920),(58,66,78),-1)
        # the bar, smeared when the clip is running fast
        n=1 if sp<1.6 else min(5,int(sp)+1)
        for q in range(n):
            x,y,an=s.pos(max(0,t-(n-1-q)*sp/FPS*.75/max(1,n-1) if n>1 else t))
            if y<2150: b=rot(s.bar,an);put(f,b,x-b[1].shape[1]/2,y-b[1].shape[0]/2,1 if q==n-1 else .22)
        put(f,s.board,0,0);x,y,an=s.pos(t)
        if y>S.TOPY-S.CL and y<2150: b=rot(s.bar,an);put(f,b,x-b[1].shape[1]/2,y-b[1].shape[0]/2)
        put(f,s.lg,*s.lgp);put(f,s.hd,0,254)
        if not E:
            ys='????' if t<.75 else str(j.year(t));mid(f,s.c(ys,lambda:out(ys,PX(88),(255,206,46,255))),540,470,1,1+.05*(sp<2)*math.exp(-((t-.75)*j.rate%1)*4))
            if sp>1.8: a=min(1,(sp-1.8)/.8);mid(f,s.c('ff',lambda:out('>> x%d'%round(j.K),PX(44),(255,255,255,255),5)),930,470,a*(.75+.25*math.sin(v*14)))
        else:
            p=v-j.VE
            for t0,vx,vy,cl,w,ph,fr,am in s.st:
                z=p-t0
                if z>0:
                    pts=[];
                    for q in range(13):
                        a=max(0,z-q*.018);d_=1-math.exp(-a*2.4);px=540+vx*d_/2.4+am*math.sin(ph+a*fr)*min(1,a*2);py=1540+vy*d_/2.4+430*a*a;pts.append((px*16,py*16))
                    cv2.polylines(f,[np.int32(pts)],False,cl,max(1,int(w)),cv2.LINE_AA,4)
            for t0,vx,vy,sz,cl,w,a in s.cf:
                z=p-t0
                if z>0: px=540+vx*(1-math.exp(-z*2))/2*1.6;py=1540+vy*(1-math.exp(-z*2.2))/2.2+500*z*z*.6;o=abs(math.cos(a+w*z));c_=math.cos(a);s_=math.sin(a);cv2.fillPoly(f,[np.int32([((px+(dx*c_-dy*o*s_)*sz)*16,(py+(dx*s_+dy*o*c_)*sz)*16) for dx,dy in((-1,-.6),(1,-.6),(1,.6),(-1,.6))])],cl,cv2.LINE_AA,4)
            g=min(1,p/.18);e=1-(1-g)**3
            mid(f,s.c('r',lambda:out(s.J['line'],PX(int(min(58,58*980/PX(58).getlength(s.J['line'])))),(255,255,255,255),6)),540,840,g);ly=str(j.last);mid(f,s.c('l'+ly,lambda:out(ly,PX(190),(255,206,46,255),12)),540,1000,g,1+.9*(1-e)+.10*math.exp(-p*5)*math.cos(p*20)*(p>.18))
            if s.tb is not None and p>1.35: q=min(1,(p-1.35)/.2);put(f,s.tb,0,430+30*(1-q)**2,q)
        return f
def load(p): return Job(json.load(open(p)))
if __name__=='__main__':
    j=load(sys.argv[1]);J=j.J;print(J['out'],'game',round(j.end,1),'s shown in',round(j.VE,1),'fast x%.1f'%j.K,'total',round(j.total,1),'year',j.last,'near',[round(j.real(n),2) for n in j.run['near']],flush=True)
    if 'info' in sys.argv: sys.exit()
    d=Draw(j)
    if 'still' in sys.argv: cv2.imwrite('/tmp/filter.jpg',np.hstack([cv2.resize(d.frame(min(j.NF-1,int((float(t) if float(t)>=0 else j.VE-float(t))*FPS))),(360,640),interpolation=3) for t in sys.argv[sys.argv.index('still')+1:]]));sys.exit()
    from multiprocessing import Process
    def part(i,n=4):
        p=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{X}x{Y}','-r',str(FPS),'-i','-','-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p','-threads','1',WK+J['out']+f'_{i}.mp4'],stdin=subprocess.PIPE)
        for k in range(j.NF*i//n,j.NF*(i+1)//n): p.stdin.write(d.frame(k).tobytes())
        p.stdin.close();p.wait()
    P=[Process(target=part,args=(i,)) for i in range(4)];[p.start() for p in P];[p.join() for p in P]
    open(WK+J['out']+'.txt','w').write(''.join(f"file '{J['out']}_{i}.mp4'\n" for i in range(4)));subprocess.run(['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i',WK+J['out']+'.txt','-c','copy',WK+J['out']+'_silent.mp4'],check=True);[os.remove(WK+J['out']+f'_{i}.mp4') for i in range(4)];print('DRAWN',J['out'])

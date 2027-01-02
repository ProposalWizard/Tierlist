# THE FILTER in the ring, with Harry's commentary (Harry, 2 Jan 2027: "the timer should be counting up and when all empty is when they win",
# "same voiceover the same edit but on our new style of coin drop"). The year counts up with the clock, not per badge; it lands when the ring is EMPTY.
# One unbroken commentary that speed ramps with the picture; slow motion and a shout when the last badge nearly goes.
# python3 ring_talk.py ring/<key>.json [plan | still t ..]   job: id, club, club_name, badge, title[2], seed, balls, year, table_of, rows, comment, talk{sections[4],miss[],end[]}
import os,sys,json,math,subprocess
D=os.path.dirname(os.path.abspath(__file__));REPO=os.path.abspath(D+'/../../..');K=json.load(open(sys.argv[1]));LW=REPO+'/.recordings/last-to-win/';WK_=LW+K['id']+'/';os.makedirs(WK_,exist_ok=True)
cfg=dict(id=K['id'],theme=K.get('theme','premier-league'),mode='win',title=K['title'],end_pill='',seed=K['seed'],empty=True,teams=[dict(name=K['club'],img='badges/'+K['badge']) for _ in range(K['balls'])])
json.dump(cfg,open(WK_+'cfg.json','w'));os.environ['LTW_CFG']=WK_+'cfg.json'
os.environ['BR']=str(K.get('br',84));os.environ['GAP']=str(K.get('gap',31))
sys.path[:0]=[D,REPO+'/docs/marketing/last-to-win']
import numpy as np,cv2,wave
from PIL import Image,ImageDraw,ImageFilter
from multiprocessing import Pool,Process
import engine as E,filter as F,filter_talk as T,filter_sound as Q
SR=48000;W,H=1080,1920
fr,ev,order,WIN,T_END,_=E.simulate(K['seed']);tt=[e[0] for e in ev if e[1]=='out'];N=E.N;assert len(tt)==N
S=np.array([f[0] for f in fr]);Y0=2027;YE=K['year']
left=lambda s:N-sum(1 for q in tt if q<=s)
def near(k):      # a badge at the mouth of the gap and not going (six or fewer left)
    t,P,st,rad,ga,gw=fr[k]
    if not 0<left(t)<=6 or T_END-t<.6 or any(0<=o-t<.3 for o in tt): return None
    for j in range(N):
        if st[j]: continue
        x,y=P[j][0]-E.CX,P[j][1]-E.CY;da=(math.atan2(y,x)-ga+math.pi)%(2*math.pi)-math.pi
        if math.hypot(x,y)>E.R-E.BR-22 and abs(da)<math.radians(22): return (float(P[j][0]),float(P[j][1]))
    return None
nr=[near(k) if fr[k][0]<T_END else None for k in range(len(fr))]
raw=list(nr)
for k,q in enumerate(raw):      # the moment around each near miss, not just the touch: 0.3 s before it to 0.2 s after
    if q:
        for m in range(max(0,k-9),min(len(raw),k+7)):
            if not nr[m] and fr[m][0]<T_END and not any(0<=o-fr[m][0]<.05 for o in tt): nr[m]=q
def sp(k):
    s=fr[k][0]
    if s>=T_END: return 1.0
    l=left(s)
    if nr[k]: return .32 if l<=3 else .5
    return 2.3 if l>3 else 1.5
v=np.array([sp(k) for k in range(len(fr))]);v=np.convolve(np.pad(v,5,'edge'),np.ones(5)/5,'same')[5:-5]
Z=np.array([1.0 if nr[k] is None else 1.0+(.3 if left(fr[k][0])<=3 else .18) for k in range(len(fr))]);Z=np.convolve(np.pad(Z,6,'edge'),np.ones(6)/6,'same')[6:-6]
PT=[(E.CX,E.CY)]
for k in range(len(fr)):      # the punch-in eases towards the badge at the gap
    q=nr[k] or (E.CX,E.CY);x,y=PT[-1];PT.append((x+(q[0]-x)*.08,y+(q[1]-y)*.08))
PT=PT[1:]
vt=np.concatenate([[0],np.cumsum(np.diff(S)/v[:-1])]);vt=vt[S<=T_END];SS=S[:len(vt)];VE=float(vt[-1])
V=lambda s:float(np.interp(s,SS,vt));RV=lambda u:float(np.interp(u,vt,SS))
miss=[];last=-9
for k in range(len(vt)):
    if nr[k]:
        if vt[k]-last>.6 and (not miss or vt[k]-miss[-1]>3.0): miss.append(float(vt[k]))
        last=vt[k]
TK=K['talk']
def voice():
    lines=[];pool=[];ms=[]
    for g,q in TK['say']: pool.append(len(lines));lines.append((g,q))
    for g,q in TK['miss']: ms.append(len(lines));lines.append((g,q))
    fo=len(lines);lines.append(tuple(TK['follow']));e0=len(lines)
    for g,q in TK['end']: lines.append((g,q))
    cue={};marks={}
    for i,(g,q) in enumerate(lines):
        if q[0]=='@': n,q=q[1:].split(' ',1);marks[i]=n
        lines[i]=(g,q.replace('{y}',K['year_said']))
    T.squeeze.__defaults__=(.16,)
    RW=T.read(lines,TK.get('seed',21));x=[r[0] for r in RW];du=[len(q)/SR for q in x];out=np.zeros(int((VE+30)*SR));WD=[]
    def put(i,t0,loud=0,g=1.0):
        a=x[i]*g;f=min(480,len(a)//2);a=a.copy();a[:f]*=np.linspace(0,1,f);a[-f:]*=np.linspace(1,0,f);s0=int(t0*SR);out[s0:s0+len(a)]+=a[:len(out)-s0]
        if i in marks: cue[marks[i]]=[t0,t0+du[i]]
        w=[list(z) for z in RW[i][1]];sy=K['year_said'].split();n=len(sy)
        for j in range(len(w)-n+1):
            if [z[0].strip('.,!?').lower() for z in w[j:j+n]]==[z.lower() for z in sy]: w[j:j+n]=[[str(YE)+w[j+n-1][0][len(sy[-1]):],w[j][1],w[j+n-1][2]]];break
        for said,num in (('twenty thirteen','2013'),('twenty thirty','2030'),('sixty one','61')):
            sy=said.split()
            for j in range(len(w)-1):
                if [z[0].strip('.,!?').lower() for z in w[j:j+2]]==sy: w[j:j+2]=[[num+w[j+1][0][len(sy[1]):],w[j][1],w[j+1][2]]];break
        for j,(w_,a_,b_) in enumerate(w): WD.append([t0+a_,t0+b_,w_,loud,j==len(w)-1])
    pins=[];mi=0
    half=VE*.5
    ev_=sorted([(m,'m') for m in miss]+[(half,'f')])
    i=pool.pop(0);put(i,0.0);print(f'    0.0 {lines[i][1]}');t=du[i]+.06;stops=ev_+[(VE,'e')]
    for m,kind in stops:
        while pool:
            room=m-t
            if du[pool[0]]<=room+.25: i=pool.pop(0)
            else:
                ok=[i for i in pool if du[i]<=room+.25 and lines[i][1] in TK.get('short',[])]
                if not ok: break
                i=ok[0];pool.remove(i)
            put(i,t);print(f'  {t:5.1f} {lines[i][1]}');t+=du[i]+.06
        if kind=='m' and mi<len(ms) and t<m+.9:
            a=max(t,m);i=ms[mi];mi+=1
            if a+du[i]<=VE+.1: put(i,a,0);print(f'  {a:5.1f} near miss: {lines[i][1]}');t=a+du[i]+.06
        if kind=='f': a=max(t,m);put(fo,a);print(f'  {a:5.1f} follow: {lines[fo][1]}');t=a+du[fo]+.06
        if kind=='e': print(f'  silent tail before the end {max(0,VE-t):.1f} s; unused',[lines[i][1] for i in pool])
    t=VE+.05
    for i in range(e0,len(lines)): put(i,t,i==e0);t+=du[i]+.05
    n=int((t+.25)*SR);A=out[:n]
    C=[];c=[]
    for w in WD:
        if c and (w[0]-c[-1][1]>.35 or len(' '.join(z[2] for z in c+[w]))>18 or len(c)>=3): C.append(c);c=[]
        c.append(w)
        if w[4] or w[2][-1] in '.?!,': C.append(c);c=[]
    if c: C.append(c)
    caps=[[q[0][0],q[-1][1],[[w[2],w[0]] for w in q],q[0][3]] for q in C];caps.sort(key=lambda q:q[0])
    for a,b in zip(caps,caps[1:]): a[1]=b[0] if b[0]-a[1]<.5 else min(a[1],b[0])
    return A,caps,cue,n/SR
def mix(A,TOTAL):
    n=int(TOTAL*SR);B=np.zeros(n+2*SR)
    def put(x,t,g):
        s=int(max(0,t)*SR);x=x[:len(B)-s];B[s:s+len(x)]+=x*g
    last=-9
    for e in ev:
        if e[1]=='hoop' and e[0]<T_END:
            t=V(e[0])
            if t-last>.05: put(Q.ring(e[3]*.6+.08),t,.4);last=t
    for s in tt: put(Q.pop(),V(s),.22)
    y=Y0
    for s in SS:
        z=year(s)
        if z!=y: put(Q.tick(min(24,(z-Y0)/2)),V(s),.4);y=z
    put(Q.slide(),VE-.18,.8);put(Q.pop(),VE,.75);B=B[:n];A=np.pad(A,(0,max(0,n-len(A))))[:n]
    env=np.convolve(np.abs(A)[::48],np.ones(60)/60,'same');B*=1-.4*np.clip(np.interp(np.arange(n),np.arange(len(env))*48,env)*9,0,1);o=A+B*.9;o*=min(1,.95/(np.abs(o).max()+1e-9))
    with wave.open(WK_+'mix.wav','wb') as f: f.setnchannels(1);f.setsampwidth(2);f.setframerate(SR);f.writeframes((o.clip(-.98,.98)*32700).astype(np.int16).tobytes())
def year(s): return YE if s>=T_END else Y0+int((YE-Y0)*s/T_END)
bg=E._bg_pl(cover=True);E.mark(bg,W//2,1665,64)
HD=Image.new('RGBA',(W,H))
for i,(y,col) in enumerate(((236,E.WHITE),(304,E.GREEN))): E.ctext(y,K['title'][i],E.fit(K['title'][i],E.PX,70,900),col,HD)
J=dict(table_of=K['table_of'],club=K['club_name'],rows=K['rows']+[[K['club_name'],YE,'badges_none']])
J['rows'][-1][2]=os.path.relpath(LW+'assets/badges/'+K['badge'],F.BD) if not os.path.exists(F.BD+K['badge']) else K['badge']
C={}
def c(k,fn):
    if k not in C: C[k]=fn()
    return C[k]
def frame(k):      # k = output frame at 30 fps
    u=k/30
    if u<VE: s=RV(u);i=min(len(fr)-1,int(np.searchsorted(S,s)));wt=-1
    else: wt=u-VE;s=T_END+wt;i=min(len(fr)-1,int(np.searchsorted(S,s)))
    t,P,st,rad,ga,gw=fr[i];ex=max(0,s-S[-1])
    im=bg.copy();E.ring(im,ga+E.OMEGA*ex,gw);b=c('b',lambda:E.badge(0,2*E.BR))
    for j in range(N):
        x,y=P[j]
        if st[j] and (y>=1500 or ex>0): continue
        if -100<x<W+100 and -100<y<H+100: im.alpha_composite(b,(int(x-b.width/2),int(y-b.height/2)))
    if wt>=0 and wt<1.9:      # empty: the badge comes back big in the middle
        z=E.backout(min(1,wt/.4));g=Image.new('RGBA',(W,H));ImageDraw.Draw(g).ellipse([E.CX-340,E.CY-340,E.CX+340,E.CY+340],fill=(255,210,60,int(150*min(1,wt/.3))));im.alpha_composite(g.filter(ImageFilter.GaussianBlur(90)))
        bb=E.badge(0,max(2,int(2*E.BR*(1+3.6*z))//2*2));im.alpha_composite(bb,(int(E.CX-bb.width/2),int(E.CY-bb.height/2)))
    zz=float(Z[i]) if wt<0 else 1.0
    if zz>1.005:
        px,py=PT[i];cw,ch=W/zz,H/zz;x0=min(max(px-cw*(px/W),0),W-cw);y0=min(max(py-ch*(py/H),0),H-ch);im=im.crop((int(x0),int(y0),int(x0+cw),int(y0+ch))).resize((W,H),Image.BILINEAR)
        g=Image.new('RGBA',(W,H));ImageDraw.Draw(g).rectangle([0,0,W,470],fill=(20,0,28,215));im.alpha_composite(g.filter(ImageFilter.GaussianBlur(24)))
    im.alpha_composite(HD)
    f=np.asarray(im.convert('RGB'))[...,::-1].copy()
    y=year(min(s,T_END));p0=min([9]+[u-V(q) for q in tt[-1:] if u>=V(q)]);pulse=1+.5*math.exp(-p0*7)*abs(math.cos(p0*14)) if wt>=0 else 1
    if wt<1.9: F.mid(f,c(('y',y),lambda:F.out(str(y),F.PX(150),(255,214,40,255),10)),540,420,1,pulse)
    cm=K.get('comment')
    if cm and u<3.2: F.mid(f,c('cm',lambda:F.comment(cm['user'],cm['text'],cm.get('likes'))),540,660,min(1,(3.2-u)/.15))
    if 'follow' in CUE:
        a,z=CUE['follow'];z=max(z,a+2.6)
        if a<=u<z: tap=a+(z-a)*.55;F.mid(f,c('fo',F.follow) if u<tap else c('fd',F.followed),540,1240,min(1,(u-a)/.12)*min(1,(z-u)/.12),1.25-.14*math.exp(-((u-tap)/.06)**2));F.mid(f,c('fm',lambda:F.out('FOLLOW FOR MORE',F.PX(56),(255,255,255,255),8)),540,1130,min(1,(u-a)/.12)*min(1,(z-u)/.12),1)
    if wt>=1.9:
        p=wt-1.9;F.mid(f,c('tab',lambda:F.standings(J)),540,800,min(1,p/.12),1+.22*math.exp(-p*13)*math.cos(p*20))
    if wt>=1.9 and u>=CUE.get('next',[1e9])[0]: F.mid(f,c('q',lambda:F.out("WHOSE CLUB IS NEXT?",F.PX(68),(255,255,255,255),9)),540,1300,1)
    for t0,t1,ws,loud in CAPS:
        if t0-.02<=u<t1 and not (wt>=0 and ws[0][0].strip('!.')==str(YE)):
            z=104 if loud else 76;tx=[w for w,_ in ws];fo=lambda z:F.TT(z,850);fn=fo(z);gap=fn.getlength(' ');wd=[fn.getlength(q) for q in tx];tot=sum(wd)+gap*(len(tx)-1)
            if tot>880: z=int(z*880/tot);fn=fo(z);gap=fn.getlength(' ');wd=[fn.getlength(q) for q in tx];tot=sum(wd)+gap*(len(tx)-1)
            x=540-tot/2;pop=1+.16*math.exp(-(u-t0)*18)
            for q,w_ in zip(tx,wd):
                col=(255,214,60,255) if loud else (255,255,255,255);F.mid(f,c(('w',q,z,col),lambda q=q,col=col:F.tk(q,fo(z),col)),540+(x+w_/2-540)*pop,1385,1,pop);x+=w_+gap
            break
    return f
def part(a,n=4):
    p=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-threads','1',WK_+f'p{a}.mp4'],stdin=subprocess.PIPE)
    for k in range(NF*a//n,NF*(a+1)//n): p.stdin.write(frame(k).tobytes())
    p.stdin.close();p.wait()
if __name__=='__main__':
    print('empty at',round(VE,1),'s video; near misses',[round(m,1) for m in miss])
    if 'plan' in sys.argv: sys.exit()
    if 'cover' in sys.argv:      # no year, no table: the cover does not give the answer
        t,P,st,rad,ga,gw=fr[20];im=bg.copy();E.ring(im,ga,gw);b=E.badge(0,2*E.BR)
        for j in range(N):
            if math.hypot(P[j][0]-E.CX,P[j][1]-E.CY)<E.R: im.alpha_composite(b,(int(P[j][0]-b.width/2),int(P[j][1]-b.height/2)))
        bb=E.badge(0,440);ImageDraw.Draw(im).ellipse([E.CX-250,E.CY-250,E.CX+250,E.CY+250],fill=(255,206,46,255));im.alpha_composite(bb,(E.CX-220,E.CY-220));im.alpha_composite(HD)
        f=np.asarray(im.convert('RGB'))[...,::-1].copy();F.mid(f,F.out('20??',F.PX(150),(255,214,40,255),10),540,420,1,1);cv2.imwrite(WK_+'cover.jpg',f);sys.exit()
    A,CAPS,CUE,TOTAL=voice();NF=int(TOTAL*30);mix(A,TOTAL);print('total',round(TOTAL,1),'cues',CUE)
    if 'still' in sys.argv: cv2.imwrite(WK_+'stills.jpg',np.hstack([cv2.resize(frame(min(NF-1,int((float(x) if float(x)>=0 else VE-float(x))*30))),(360,640)) for x in sys.argv[sys.argv.index('still')+1:]]));sys.exit()
    P=[Process(target=part,args=(i,)) for i in range(4)];[p.start() for p in P];[p.join() for p in P]
    open(WK_+'l.txt','w').write(''.join(f"file 'p{i}.mp4'\n" for i in range(4)))
    subprocess.run(['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i',WK_+'l.txt','-i',WK_+'mix.wav','-c:v','copy','-af','loudnorm=I=-14:TP=-1.5','-ar','48000','-ac','2','-c:a','aac','-b:a','192k','-movflags','+faststart','-shortest',WK_+K['id']+'.mp4'],check=True)
    print('DONE',WK_+K['id']+'.mp4')

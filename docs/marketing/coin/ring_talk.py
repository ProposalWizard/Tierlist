# THE FILTER in the ring, with Harry's commentary (Harry, 2 Jan 2027: "the timer should be counting up and when all empty is when they win",
# "same voiceover the same edit but on our new style of coin drop"). The year counts up with the clock, not per badge; it lands when the ring is EMPTY.
# One unbroken commentary that speed ramps with the picture; slow motion and a shout when the last badge nearly goes.
# python3 ring_talk.py ring/<key>.json [plan | still t ..]   job: id, club, club_name, badge, title[2], seed, balls, year, table_of, rows, comment, talk{sections[4],miss[],end[]}
import os,sys,json,math,subprocess
D=os.path.dirname(os.path.abspath(__file__));REPO=os.path.abspath(D+'/../../..');K=json.load(open(sys.argv[1]));LW=REPO+'/.recordings/last-to-win/';WK_=LW+K['id']+'/';os.makedirs(WK_,exist_ok=True)
cfg=dict(id=K['id'],theme=K.get('theme','premier-league'),mode='win',title=K['title'],end_pill='',seed=K['seed'],empty=True,teams=[dict(name=K['club'],img='badges/'+K['badge']) for _ in range(K['balls'])])
json.dump(cfg,open(WK_+'cfg.json','w'));os.environ['LTW_CFG']=WK_+'cfg.json'
sys.path[:0]=[D,REPO+'/docs/marketing/last-to-win']
import numpy as np,cv2,wave
from PIL import Image,ImageDraw,ImageFilter
from multiprocessing import Pool,Process
import engine as E,filter as F,filter_talk as T,filter_sound as Q
SR=48000;W,H=1080,1920
fr,ev,order,WIN,T_END,_=E.simulate(K['seed']);tt=[e[0] for e in ev if e[1]=='out'];N=E.N;assert len(tt)==N
S=np.array([f[0] for f in fr]);Y0=2027;YE=K['year']
left=lambda s:N-sum(1 for q in tt if q<=s)
def near(k):      # the last badge at the mouth of the gap and not going
    t,P,st,rad,ga,gw=fr[k]
    if left(t)!=1 or T_END-t<1.1: return False
    x,y=P[WIN][0]-E.CX,P[WIN][1]-E.CY;da=(math.atan2(y,x)-ga+math.pi)%(2*math.pi)-math.pi
    return math.hypot(x,y)>E.R-E.BR-34 and abs(da)<math.radians(34)
nr=[near(k) if fr[k][0]<T_END else False for k in range(len(fr))]
def sp(k):
    s=fr[k][0]
    if s>=T_END: return 1.0
    l=left(s);return .45 if nr[k] else 1.9 if l>16 else 1.35 if l>5 else 1.0
v=np.array([sp(k) for k in range(len(fr))]);v=np.convolve(np.pad(v,9,'edge'),np.ones(9)/9,'same')[9:-9]      # ramps, not jumps
vt=np.concatenate([[0],np.cumsum(np.diff(S)/v[:-1])]);vt=vt[S<=T_END];SS=S[:len(vt)];VE=float(vt[-1])
V=lambda s:float(np.interp(s,SS,vt));RV=lambda u:float(np.interp(u,vt,SS))
cuts=[0,V([s for s in SS if left(s)<=16][0]),V([s for s in SS if left(s)<=5][0]),V(tt[-2]),VE]
miss=[]
for k in range(len(vt)):
    if nr[k] and (not miss or vt[k]-miss[-1]>2.2): miss.append(float(vt[k]))
TK=K['talk']
def voice():
    lines=[];ids=[]
    for a,sec in enumerate(TK['sections']):
        g=[]
        for z,s in enumerate(sec['say']): g.append(len(lines));lines.append((sec['how'] if z==0 else '',s))
        ids.append(g)
    ms=[]
    for m in TK['miss']: ms.append(len(lines));lines.append((m[0],m[1]))
    e0=len(lines)
    for g,s in TK['end']: lines.append((g,s))
    cue={};marks={}
    lines=[(g,s) for g,s in lines]
    for i,(g,s) in enumerate(lines):
        if s[0]=='@': n,s=s[1:].split(' ',1);marks[i]=n;lines[i]=(g,s)
    yr={'{y}':K['year_said']}
    lines=[(g,s.replace('{y}',K['year_said'])) for g,s in lines]
    RW=T.read(lines,TK.get('seed',21));x=[r[0] for r in RW];du=[len(q)/SR for q in x];out=np.zeros(int((VE+30)*SR));WD=[]
    def put(i,t0,q,loud=0,g=1.0):
        a=T.stretch(x[i],q)*g if abs(q-1)>.01 else x[i]*g;s0=int(t0*SR);out[s0:s0+len(a)]+=a[:len(out)-s0]
        if i in marks: cue[marks[i]]=[t0,t0+du[i]*q]
        w=[list(z) for z in RW[i][1]]
        sy=K['year_said'].split()
        for j in range(len(w)-len(sy)+1):
            if [z[0].strip('.,!?').lower() for z in w[j:j+len(sy)]]==[z.strip('.,!?').lower() for z in sy]: w[j:j+len(sy)]=[[str(YE)+w[j+len(sy)-1][0][-1].replace(w[j+len(sy)-1][0][-1] if w[j+len(sy)-1][0][-1].isalpha() else '',''),w[j][1],w[j+len(sy)-1][2]]];break
        for j,(w_,a_,b_) in enumerate(w): WD.append([t0+a_*q,t0+b_*q,w_,loud,j==len(w)-1])
    # near misses first: fixed shouts on the picture
    shouts=[(m,ms[j%len(ms)]) for j,m in enumerate(miss[:len(ms)])]
    for a in range(4):
        t0,t1=cuts[a],cuts[a+1];inside=[(m,i) for m,i in shouts if t0<=m<t1];gaps=[];c=t0
        for m,i in inside: gaps.append((c,max(c,m),(m,i)));c=max(c,m)+du[i]
        gaps.append((c,t1,None));pool=ids[a][:]
        for g0,g1,sh in gaps:
            room=g1-g0
            if room>.45 and pool:
                use=[];tot=0
                while pool and tot+du[pool[0]]<=room*1.12: i=pool.pop(0);use.append(i);tot+=du[i]
                if not use: i=min(pool,key=lambda i:du[i]);pool.remove(i);use=[i];tot=du[i]
                q=max(.8,min(1.12,room/tot));print('   silence',round(max(0,room-tot*q),1));t=g0
                for i in use: put(i,t,q);t+=du[i]*q
                print(f'part {a+1}: {g0:.1f}-{g1:.1f} speed x{1/q:.2f} lines {[lines[i][1] for i in use]}')
            if sh: put(sh[1],sh[0],1,1,1.25)
        if pool: print('  unused in part',a+1,[lines[i][1] for i in pool])
    t=VE+.05
    for i in range(e0,len(lines)): put(i,t,1,i==e0,1.25 if i==e0 else 1.05);t+=du[i]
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
    env=np.convolve(np.abs(A)[::48],np.ones(60)/60,'same');B*=1-.4*np.clip(np.interp(np.arange(n),np.arange(len(env))*48,env)*9,0,1);o=np.tanh((A+B)*1.25)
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
    im.alpha_composite(HD)
    f=np.asarray(im.convert('RGB'))[...,::-1].copy()
    y=year(min(s,T_END));p0=min([9]+[u-V(q) for q in tt[-1:] if u>=V(q)]);pulse=1+.5*math.exp(-p0*7)*abs(math.cos(p0*14)) if wt>=0 else 1
    if wt<1.9: F.mid(f,c(('y',y),lambda:F.out(str(y),F.PX(150),(255,214,40,255),10)),540,420,1,pulse)
    cm=K.get('comment')
    if cm and u<3.2: F.mid(f,c('cm',lambda:F.comment(cm['user'],cm['text'],cm.get('likes'))),540,660,min(1,(3.2-u)/.15))
    if 'follow' in CUE:
        a,z=CUE['follow'];z+=.9
        if a<=u<z: tap=a+(z-a)*.55;F.mid(f,c('fo',F.follow) if u<tap else c('fd',F.followed),540,940,min(1,(u-a)/.12)*min(1,(z-u)/.12),1-.1*math.exp(-((u-tap)/.06)**2))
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
    print('empty at',round(VE,1),'s video; parts end',[round(x,1) for x in cuts[1:]],'near misses',[round(m,1) for m in miss])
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

# The Filter with the ring as the board (Harry, 2 Jan 2027: "all you had to do was just change the background"). Everything else IS the
# winning Filter video: filter.py's header, year, comment, follow, captions, streamers and table, its speed ramp, and filter_talk.py's voice
# (talk laid on the ramp's clock, then warped back with the picture). Only the board differs: 14 club badges leaving a ring; empty = the year.
# python3 ring_coin.py <key> talk | still t .. | draw | mix      (job = jobs/<key>.json)
import os,sys,json,math,subprocess
D=os.path.dirname(os.path.abspath(__file__));REPO=os.path.abspath(D+'/../../..');key=sys.argv[1];K=json.load(open(D+f'/jobs/{key}.json'));LW=REPO+'/.recordings/last-to-win/';W_=LW+key+'/';os.makedirs(W_,exist_ok=True)
json.dump(dict(id=key,theme='premier-league',mode='win',title=['',''],end_pill='',seed=K['seed'],empty=True,teams=[dict(name=K['club'],img='badges/'+K['badge']) for _ in range(K['balls'])]),open(W_+'cfg.json','w'))
os.environ.update(LTW_CFG=W_+'cfg.json',BR=str(K['br']),GAP=str(K['gap']));sys.path[:0]=[D,REPO+'/docs/marketing/last-to-win']
import numpy as np,cv2
from PIL import Image,ImageDraw,ImageFilter
from multiprocessing import Process
import engine as E,filter as F,filter_talk as T
DY=44      # the ring is drawn a little lower than it is simulated (moving the simulation itself changes the whole run)
fr,ev,order,WIN,T_END,_=E.simulate(K['seed']);tt=[e[0] for e in ev if e[1]=='out'];N=E.N;S=np.array([f[0] for f in fr])
def nears():      # moments a badge is at the mouth of the gap and stays in, five or fewer left
    out=[];last=-9
    for t,P,st,rad,ga,gw in fr:
        left=int((st==0).sum())
        if not 0<left<=5 or t>T_END-1.0 or any(0<=o-t<.35 for o in tt): continue
        for j in range(N):
            x,y=P[j][0]-E.CX,P[j][1]-E.CY;da=(math.atan2(y,x)-ga+math.pi)%(2*math.pi)-math.pi
            if not st[j] and math.hypot(x,y)>E.R-E.BR-22 and abs(da)<math.radians(22):
                if t-last>1.2: out.append(t)
                last=t
    return out
class RingJob:
    def __init__(s,J):
        s.J=J;s.end=float(T_END);s.run=dict(ev=[(e[0],900 if e[1]=='out' else e[3]*900) for e in ev if e[1] in('hoop','out')])
        c=nears();pick=[c[i] for i in sorted({round(x) for x in np.linspace(0,len(c)-1,J.get('reacts',3))})];s.win=[(q+.16,q+.6) for q in pick]      # the shout lands just AFTER it stays in, never before
        n=int(s.end*200)+1;tau=np.arange(n)/200;sm=lambda a,b,r:np.clip((tau-a)/r+.5,0,1)*np.clip((b-tau)/r+.5,0,1);Wn=sm(-1,J['intro'],1.2);SL=sm(s.end-.75,s.end+9,.8)
        for w in [(q-.2,q+.45) for q in c]: SL=np.maximum(SL,sm(*w,.55));Wn=np.maximum(Wn,sm(w[0]-.35,w[1]+.35,.9))      # every near miss slows; between them it races
        s.K=J['fast'];ez=lambda q:q*q*(3-2*q);Wn,SL=ez(Wn),ez(SL);v=1+(s.K-1)*(1-Wn);s.v=v*(1-SL)+J['slow']*SL;s.rt=np.concatenate([[0],np.cumsum(1/s.v[:-1]/200)]);s.tau=tau;s.VE=float(s.rt[-1]);s.total=s.VE+J['tail'];s.NF=int(s.total*F.FPS);s.last=J['year']
    sim=F.Job.sim;speed=F.Job.speed;real=F.Job.real
    def year(s,t): return s.last if t>=s.end else 2027+int((s.last-2027)*max(0,t-.75)/(s.end-.75))
F.Job=RingJob
class Ring(F.Draw):
    def __init__(s,job):
        s.j=job;J=s.J=job.J;s.C={};s.bg=F.wall(J)
        if J.get('bg'):
            im=cv2.imread(REPO+'/.recordings/'+J['bg']);h,w=im.shape[:2];z=max(1080/w,1920/h);im=cv2.resize(im,(int(w*z)+1,int(h*z)+1),interpolation=cv2.INTER_AREA);y=(im.shape[0]-1920)//2;x=(im.shape[1]-1080)//2;s.bg=im[y:y+1920,x:x+1080].copy()
        s.hd=F.header(J);sys.path.insert(0,REPO+'/docs/marketing/statics');import kit2
        lg=Image.new('RGBA',(F.X,F.Y));kit2.brand_big(lg,cx=250,y=1700,icon=54,size=30);s.lg=F.spr(lg.crop(lg.getbbox()));s.lgp=lg.getbbox()[:2]
        b=E.badge(0,2*E.BR);p=Image.new('RGBA',(b.width+40,b.height+40));sh=Image.new('RGBA',p.size);sh.paste((30,6,6,140),(26,32),b.getchannel('A'));p.alpha_composite(sh.filter(ImageFilter.GaussianBlur(7)));p.alpha_composite(b,(20,20));s.ball=F.spr(p)
        s.big=F.spr(E.badge(0,560));import random;rg=random.Random(J['seed'])
        s.st=[(rg.uniform(0,.35),(v:=rg.uniform(1300,3000))*math.cos(a:=rg.gauss(-math.pi/2,.46)),v*math.sin(a),rg.choice(((150,232,60),(70,224,255),(70,160,255),(190,235,90))),rg.uniform(3,7),rg.uniform(0,6),rg.uniform(5,11),rg.uniform(30,120)) for _ in range(64)]
        s.cf=[(rg.uniform(0,.5),rg.gauss(0,480),-rg.uniform(900,2500),rg.uniform(6,13),rg.choice(((60,60,230),(40,200,255),(255,255,255),(30,30,30))),rg.uniform(-9,9),rg.uniform(0,6)) for _ in range(150)]
    def board(s,f,t):      # the ring and its badges at game time t, between the simulation's 30 fps frames
        i=max(0,min(len(fr)-1,int(np.searchsorted(S,t,'right'))-1));k=min(len(fr)-1,i+1);q=0 if k==i else min(1,max(0,(t-S[i])/(S[k]-S[i])))
        t0,P,st,rad,ga,gw=fr[i];P=P+(fr[k][1]-P)*q;ga=ga+(fr[k][4]-ga)*q+E.OMEGA*max(0,t-S[-1])
        a0=math.degrees(ga+gw/2);a1=math.degrees(ga-gw/2)+360;c=(int(E.CX),int(E.CY+DY));r=(int(E.R),int(E.R))
        cv2.ellipse(f,(c[0]+6,c[1]+12),r,0,a0,a1,(20,24,60),22,cv2.LINE_AA);cv2.ellipse(f,c,r,0,a0,a1,(255,255,255),18,cv2.LINE_AA)
        for e_ in (a0,a1): cv2.circle(f,(int(c[0]+E.R*math.cos(math.radians(e_))),int(c[1]+E.R*math.sin(math.radians(e_)))),13,(70,224,255),-1,cv2.LINE_AA)
        for n in range(N):
            x,y=P[n]
            if st[n] and (y>=2000 or t>S[-1]): continue
            if -100<x<F.X+100 and -100<y<2000: F.mid(f,s.ball,x,y+DY)
    def frame(s,k):
        v=k/F.FPS;j=s.j;t=j.sim(v);sp=j.speed(v);End=v>=j.VE;f=s.bg.copy();s.board(f,t)
        F.put(f,s.lg,*s.lgp);F.put(f,s.hd,0,254)
        if not End:
            ys='????' if t<.75 else str(j.year(t));F.mid(f,s.c(ys,lambda:F.out(ys,F.PX(88),(255,206,46,255))),540,478,1,1+.05*(sp<2))
            if sp>1.8: a=min(1,(sp-1.8)/.8);F.mid(f,s.c('ff',lambda:F.out('>> x%d'%round(j.K),F.PX(44),(255,255,255,255),5)),930,478,a*(.75+.25*math.sin(v*14)))
        else:
            p=v-j.VE;tq=j.J.get('cue',{}).get('table',[1e9])[0]-.1;g=min(1,p/.18);e=1-(1-g)**3;g*=max(0,1-max(0,v-tq)/.12)
            for t0,vx,vy,cl,w,ph,fq,am in s.st:
                z=p-t0
                if z>0:
                    pts=[]
                    for q in range(13):
                        a=max(0,z-q*.018);d_=1-math.exp(-a*2.4);pts.append(((540+vx*d_/2.4+am*math.sin(ph+a*fq)*min(1,a*2))*16,(1540+vy*d_/2.4+430*a*a)*16))
                    cv2.polylines(f,[np.int32(pts)],False,cl,max(1,int(w)),cv2.LINE_AA,4)
            for t0,vx,vy,sz,cl,w,a in s.cf:
                z=p-t0
                if z>0:
                    px=540+vx*(1-math.exp(-z*2))/2*1.6;py=1540+vy*(1-math.exp(-z*2.2))/2.2+300*z*z;o=abs(math.cos(a+w*z));c_=math.cos(a);s_=math.sin(a);cv2.fillPoly(f,[np.int32([((px+(dx*c_-dy*o*s_)*sz)*16,(py+(dx*s_+dy*o*c_)*sz)*16) for dx,dy in((-1,-.6),(1,-.6),(1,.6),(-1,.6))])],cl,cv2.LINE_AA,4)
            F.mid(f,s.big,540,990,g,.25+.75*e+.06*math.exp(-p*5)*math.cos(p*20)*(p>.18))
            F.mid(f,s.c('r',lambda:F.out(j.J['line'],F.PX(int(min(54,54*900/F.PX(54).getlength(j.J['line'])))),(255,255,255,255),6)),540,478,g);ly=str(j.last);F.mid(f,s.c('l'+ly,lambda:F.out(ly,F.PX(190),(255,206,46,255),12)),540,640,g,1+.9*(1-e))
        s.extra(f,v)
        fo=j.J.get('cue',{}).get('follow')
        if fo and fo[0]-.05<=v<fo[1]+.9: F.mid(f,s.c('fm',lambda:F.out('TO SEE YOUR CLUB',F.PX(60),(255,255,255,255),8)),540,1040,1,1+.04*math.sin(v*9))
        return f
def part(i,n=4):
    d=Ring(RingJob(json.load(open(D+f'/jobs/{key}.json'))));N_=d.j.NF
    p=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r',str(F.FPS),'-i','-','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-threads','1',W_+f'p{i}.mp4'],stdin=subprocess.PIPE)
    for k in range(N_*i//n,N_*(i+1)//n): p.stdin.write(d.frame(k).tobytes())
    p.stdin.close();p.wait()
if __name__=='__main__':
    do=sys.argv[2];j=RingJob(K);print('ring empties at',round(T_END,1),'s game,',round(j.VE,1),'s video; reactions at',[round(j.real(w[0]+.2),1) for w in j.win])
    if do=='talk': T.go(key)
    elif do=='mix': T.mix(key)
    elif do=='still': d=Ring(j);cv2.imwrite(W_+'stills.jpg',np.hstack([cv2.resize(d.frame(min(j.NF-1,int((float(x) if float(x)>=0 else j.total+float(x))*F.FPS))),(360,640)) for x in sys.argv[3:]]))
    elif do=='cover':
        d=Ring(j);f=d.bg.copy();d.board(f,.5);F.put(f,d.lg,*d.lgp);F.put(f,d.hd,0,254);F.mid(f,F.out('20??',F.PX(150),(255,206,46,255),12),540,478);F.mid(f,d.big,540,952,1,.7);cv2.imwrite(W_+'cover.jpg',f)
    else:
        P=[Process(target=part,args=(i,)) for i in range(4)];[p.start() for p in P];[p.join() for p in P]
        open(W_+'l.txt','w').write(''.join(f"file 'p{i}.mp4'\n" for i in range(4)));subprocess.run(['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i',W_+'l.txt','-c','copy',F.WK+key+'_silent.mp4'],check=True);print('drawn')

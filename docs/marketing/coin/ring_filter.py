# THE FILTER in the last-to-stay ring (Harry, 1 Jan 2027: "try the filter vids in that style, like the years going up and it's all one team in there ...
# league table at the end and ask for who's club is next"). One club's badges in the ring, every one that drops out is a season gone, the last one is the year.
# python3 ring_filter.py ring/<key>.json [still t ..]   job: id, club, badge, title [2], line, start_year, balls, seed, table_of, rows, comment{user,text,likes}
import os,sys,json,math,subprocess,shutil
D=os.path.dirname(os.path.abspath(__file__));REPO=os.path.abspath(D+'/../../..');K=json.load(open(sys.argv[1]));WK_=REPO+'/.recordings/last-to-win/';os.makedirs(WK_+K['id'],exist_ok=True)
cfg=dict(id=K['id'],theme=K.get('theme','premier-league'),mode='win',title=K['title'],end_pill='',seed=K['seed'],teams=[dict(name=K['club'],img='badges/'+K['badge']) for _ in range(K['balls'])])
json.dump(cfg,open(WK_+K['id']+'/cfg.json','w'));os.environ['LTW_CFG']=WK_+K['id']+'/cfg.json'
sys.path[:0]=[D,REPO+'/docs/marketing/last-to-win']
import numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from multiprocessing import Pool
import engine as E,filter as F
W,H,FPS=1080,1920,30
fr,ev,order,WIN,T_END,ex=E.simulate(K['seed']);tt=[e[0] for e in ev if e[1]=='out'];Y0=K.get('start_year',2027);LAST=Y0+len(tt);TOTAL=round(T_END+5.6,2)
while fr[-1][0]<TOTAL: fr.append((fr[-1][0]+1/FPS,)+tuple(fr[-1][1:]))
fr=[f for f in fr if f[0]<=TOTAL]
bg=E._bg_pl(cover=True);E.mark(bg,W//2,1665,64)
def head():
    im=Image.new('RGBA',(W,H));E.ctext(236,K['title'][0],E.fit(K['title'][0],E.PX,70,900),E.WHITE,im);E.ctext(304,K['title'][1],E.fit(K['title'][1],E.PX,70,900),E.GREEN,im);return im
HD=head()
J=dict(table_of=K['table_of'],club=K['club_name'],rows=K['rows']+[[K['club_name'],LAST,K['badge']]])
C={}
def c(k,fn):
    if k not in C: C[k]=fn()
    return C[k]
def yearim(y): return F.out(str(y),F.PX(150),(255,214,40,255),10)
def frame(k):
    t,P,st,rad,ga,gw=fr[k];im=bg.copy();fin=t>=T_END;wt=t-T_END;E.ring(im,ga,gw)
    b=c('b',lambda:E.badge(0,2*E.BR))
    for i in range(E.N):
        if fin and i==WIN: continue
        x,y=P[i]
        if -100<x<W+100 and y<H+100 and (st[i]==0 or y<1500): im.alpha_composite(b,(int(x-b.width/2),int(y-b.height/2))) if st[i]==0 or y>0 else None
    if fin:
        u=E.ease(wt/.6);x,y=P[WIN];x+=(E.CX-x)*u;y+=(E.CY-y)*u;a=max(0,min(1,(wt-1.9)/.25))
        g=Image.new('RGBA',(W,H));ImageDraw.Draw(g).ellipse([E.CX-340,E.CY-340,E.CX+340,E.CY+340],fill=(255,210,60,int(150*u*(1-a))));im.alpha_composite(g.filter(ImageFilter.GaussianBlur(90)))
        bb=E.badge(0,int(2*E.BR*(1+3.6*u)/2)*2)
        if a<1: q=bb.copy();q.putalpha(q.getchannel('A').point(lambda v:int(v*(1-a))));im.alpha_composite(q,(int(x-q.width/2),int(y-q.height/2)))
    im.alpha_composite(HD)
    d=ImageDraw.Draw(im)
    if not fin: d.text((540,1392),f'{int((st==0).sum())} LEFT  ·  EVERY ONE OUT IS A SEASON GONE',font=E.PB(30),fill=(235,225,245,255),anchor='mm')
    f=np.asarray(im.convert('RGB'))[...,::-1].copy()
    year=Y0+sum(1 for q in tt if q<=t);lg=max([q for q in tt if q<=t] or [-9]);z=1+.16*max(0,1-(t-lg)/.16)
    if wt<1.9: F.mid(f,c(('y',year),lambda:yearim(year)),540,420,1,z if not fin else 1+.5*math.exp(-wt*7)*abs(math.cos(wt*14)))
    if fin and .25<wt<1.9: F.mid(f,c('line',lambda:F.out(K['line'],F.PX(54),(255,255,255,255),7)),540,1360,min(1,(wt-.25)/.15))
    cm=K.get('comment')
    if cm and t<3.4: F.mid(f,c('cm',lambda:F.comment(cm['user'],cm['text'],cm.get('likes'))),540,1440,min(1,(3.4-t)/.15))
    h=T_END*.5
    if h<=t<h+2.4: tap=h+1.3;F.mid(f,c('fo',F.follow) if t<tap else c('fd',F.followed),540,1470,min(1,(t-h)/.12)*min(1,(h+2.4-t)/.12),1-.1*math.exp(-((t-tap)/.06)**2))
    if wt>=1.9:
        p=wt-1.9;F.mid(f,c('tab',lambda:F.standings(J)),540,800,min(1,p/.12),1+.22*math.exp(-p*13)*math.cos(p*20))
        if p>.7: F.mid(f,c('q',lambda:F.out("WHOSE CLUB IS NEXT?",F.PX(68),(255,255,255,255),9)),540,1310,min(1,(p-.7)/.15),1+.03*math.sin(p*7))
    return f
def part(i,n=4):
    p=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-threads','1',WK_+K['id']+f'/p{i}.mp4'],stdin=subprocess.PIPE)
    for k in range(len(fr)*i//n,len(fr)*(i+1)//n): p.stdin.write(frame(k).tobytes())
    p.stdin.close();p.wait()
if __name__=='__main__':
    print('year',LAST,'ends',round(T_END,1),'total',TOTAL,'badges',E.N)
    if 'still' in sys.argv: cv2.imwrite('/tmp/ring.jpg',np.hstack([cv2.resize(frame(min(len(fr)-1,int((float(x) if float(x)>=0 else T_END-float(x))*30))),(360,640)) for x in sys.argv[sys.argv.index('still')+1:]]));sys.exit()
    from multiprocessing import Process
    P=[Process(target=part,args=(i,)) for i in range(4)];[p.start() for p in P];[p.join() for p in P]
    W_=WK_+K['id']+'/';open(W_+'l.txt','w').write(''.join(f"file 'p{i}.mp4'\n" for i in range(4)))
    E.WIN,E.T_END=WIN,T_END;wav=E.mix_sfx(ev,tt,TOTAL)
    subprocess.run(['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i',W_+'l.txt','-f','f32le','-ar','44100','-ac','1','-i',wav,'-c:v','copy','-c:a','aac','-b:a','192k','-af','loudnorm=I=-15:TP=-1.5','-ar','48000','-shortest','-movflags','+faststart',W_+K['id']+'.mp4'],check=True)
    print('DONE',W_+K['id']+'.mp4')

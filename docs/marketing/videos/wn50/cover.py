# cover.py teams... : thumbnail per team (short-cover rules: full screen, whole faces, all words inside y 285-1635, logo by brand_big).
# Half the team in the old kit, the same men in their new kits underneath: the swap at a glance.
import sys,json,cv2,numpy as np
from PIL import Image,ImageDraw,ImageFilter
D='/home/user/Tierlist/docs/marketing/videos/'
sys.path[:0]=[D+'wn50',D+'v70-united-2021-where-now','/home/user/Tierlist/docs/marketing/statics']
import plan,kit2
from choose import CH
from kitswap import fit_font,GOLD
W,H=1080,1920;B='/home/user/Tierlist/.recordings/wn50/';FJ=json.load(open(B+'master/faces.json'))
STAR={'liverpool18':('salah','virgil','henderson'),'arg22':('messi','di maria','de paul'),'barca15':('messi','neymar'),'liverpool22':('salah','virgil','trent'),'bayern20':('lewandowski','muller','neuer'),'barca20':('messi','griezmann'),'bayern16':('lewandowski','muller','neuer'),'chelsea19':('hazard','kante','giroud'),'inter23':('lautaro','barella','onana'),'inter21':('lukaku','lautaro','hakimi'),'arsenal21':('saka','odegaard','aubameyang'),'arsenal18':('ozil','aubameyang','ramsey'),'bayern13':('robben','ribery','neuer','muller')}      # the names people stop for, whole in the frame, in the old kit: nothing given away
def run(k):
    title,fmt=CH[k][2],plan.plan(k)[0];F=FJ[k];M=cv2.imread(B+f'master/{k}.png');A=cv2.imread(B+f'comp/{k}_after.png');lab=np.load(B+f'comp/{k}.npz')['lab'];hh,ww=M.shape[:2];lab=cv2.resize(lab,(ww,hh),interpolation=0)
    r=F['sy']/F['sx'];nw=round(ww*r);M=cv2.resize(M,(nw,hh),interpolation=3);A=cv2.resize(A,(nw,hh),interpolation=3);lab=cv2.resize(lab,(nw,hh),interpolation=0)
    P=[(i,F['faces'][i],s) for i,_,_,s,_ in plan.plan(k)[1] if F['faces'][i]];bx={i:(f[0]*r,f[1],f[2]*r,f[3]) for i,f,_ in P};st={i:s for i,_,s in P}
    fw=np.median([b[2] for b in bx.values()]);top=max(0,min(b[1] for b in bx.values())-.75*fw);feet=np.where((lab>0).sum(1)>40)[0].max()
    big={i for i,n_,*_ in plan.plan(k)[1] if any(q in plan.f(n_) for q in STAR.get(k,()))}
    # window: 1080 wide x 1430 tall of the picture, no face cut by its edge, most men, most kit changes
    best=None
    for bot in np.linspace(min(hh,feet+.05*(feet-top)),top+.62*(feet-top),9):
        h=bot-top;w=h*W/1430
        if w>nw: continue
        for x0 in np.linspace(0,nw-w,90):
            cut=sum(1 for b in bx.values() if b[0]-.35*b[2]<x0<b[0]+1.35*b[2] or b[0]-.35*b[2]<x0+w<b[0]+1.35*b[2]);ins=[i for i,b in bx.items() if x0<=b[0] and b[0]+b[2]<=x0+w]
            sc=len(ins)+.5*sum(st[i]=='kit' for i in ins)-6*cut+4*len(big&set(ins))-.8*(bot<feet)-.002*abs(x0+w/2-nw/2)/fw
            if best is None or sc>best[0]: best=(sc,x0,top,w,h,len(ins),cut)
    _,x0,t,w,h,n,cut=best;cr=lambda i:cv2.resize(i[int(t):int(t+h),int(x0):int(x0+w)],(W,1430),interpolation=cv2.INTER_LANCZOS4)
    m,a=cr(M),cr(A);l=cv2.resize(lab[int(t):int(t+h),int(x0):int(x0+w)],(W,1430),interpolation=0)
    # every other man (left to right) already in his new kit
    o=sorted((i for i in bx if x0<bx[i][0]+bx[i][2]/2<x0+w),key=lambda i:bx[i][0]);ch=[i for j,i in enumerate(o) if j%2==1 or st[i]=='grey'];ch=ch if any(st[i]=='kit' for i in ch) else o
    if fmt=='only' or k in STAR: ch=[] # never give the answer away
    al=cv2.GaussianBlur(np.isin(l,[i+1 for i in ch]).astype(np.float32),(0,0),1.2)[...,None];pic=(m*(1-al)+a*al)[...,::-1].clip(0,255).astype(np.uint8)
    im=Image.new('RGB',(W,H),(8,10,16));bg=Image.fromarray(cv2.resize(M[...,::-1],(round(nw*H/hh),H))).filter(ImageFilter.GaussianBlur(30));x=(bg.width-W)//2;im.paste(bg.crop((x,0,x+W,H)).point(lambda v:int(v*.4)),(0,0))
    ms=Image.new('L',(W,1430),255);ImageDraw.Draw(ms).rectangle([0,0,W,70],fill=0);ms=ms.filter(ImageFilter.GaussianBlur(35));im.paste(Image.fromarray(pic),(0,490),ms);im=im.convert('RGBA')
    L=Image.new('RGBA',(W,H));d=ImageDraw.Draw(L);y=296
    for tx,fill,s in ((title.upper(),(255,)*4,118),({'now':'WHERE ARE THEY NOW?','ended':'WHERE DID THEY END UP?','only':'ONLY ONE STILL PLAYS'}[fmt],GOLD+(255,),100)):
        f=fit_font(d,tx,s,W-90);d.text((W/2,y),tx,font=f,fill=fill,anchor='ma',stroke_width=8,stroke_fill=(10,10,14,255));y+=int(f.size*1.08)
    sh=Image.new('RGBA',(W,H),(0,0,0,0));sh.putalpha(L.split()[3]);im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(14)),(0,8));im.alpha_composite(L);kit2.brand_big(im,cx=W//2,y=1838,icon=72,size=40)
    im.convert('RGB').save(B+f'vid/{k}_cover.jpg',quality=93);print(k,'men in frame',n,'cut',cut,flush=True)
if __name__=='__main__':
    for k in sys.argv[1:]:
        try: run(k)
        except Exception as e: import traceback;traceback.print_exc();print(k,'FAIL',repr(e))

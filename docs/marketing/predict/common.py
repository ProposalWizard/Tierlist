# shared bits of the prediction shorts (Harry, 31 Dec 2026: "premier league predictions, big games predictions vids in an entertaining quick format")
import os,sys,json,math,base64,hashlib,subprocess,wave,requests,numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont,ImageFilter
cv2.setNumThreads(1);D=os.path.dirname(os.path.abspath(__file__));REPO=os.path.abspath(D+'/../../..');WK=REPO+'/.recordings/predict/';FT=REPO+'/.recordings/fonts/';BD=REPO+'/.recordings/last-to-win/assets/badges/';X,Y,FPS,SR=1080,1920,60,48000;os.makedirs(WK,exist_ok=True)
C={'Leeds':(357,(255,205,0)),'Everton':(368,(0,60,190)),'Brighton':(331,(0,100,200)),'United':(360,(214,30,30)),'Arsenal':(359,(224,20,40)),'Ipswich':(373,(40,90,200)),'Brentford':(337,(220,30,40)),'Palace':(384,(30,70,170)),'Liverpool':(364,(190,10,40)),'Coventry':(388,(90,180,230)),'Forest':(393,(220,20,30)),'Fulham':(370,(60,60,70)),'Sunderland':(366,(225,30,45)),'Hull':(306,(245,150,20)),'Bournemouth':(349,(210,20,30)),'Villa':(362,(120,20,60)),'Chelsea':(363,(10,70,190)),'Newcastle':(361,(60,60,66)),'City':(382,(100,180,235)),'Spurs':(367,(22,36,96)),'Espanyol':(88,(0,115,200)),'Barcelona':(83,(165,0,60)),'Lens':(175,(235,190,0)),'PSG':(160,(0,50,110))}
F_=lambda n,z:ImageFont.truetype(FT+n,z);AN=lambda z:F_('Anton-Regular.ttf',z);PX=lambda z:F_('Poppins-ExtraBold.ttf',z)
def TT(z): f=F_('TikTokSans.ttf',z);f.set_variation_by_axes([{b'Weight':800}.get(a['name'],a['default']) for a in f.get_variation_axes()]);return f
def spr(im): a=np.asarray(im,np.float32);return a[...,:3][...,::-1]*(a[...,3:]/255),a[...,3:]/255
def put(f,s,x,y,a=1.):
    c,m=s;h,w=m.shape[:2];x,y=int(round(x)),int(round(y));x0,y0=max(0,x),max(0,y);x1,y1=min(X,x+w),min(Y,y+h)
    if x1<=x0 or y1<=y0 or a<=0: return
    c=c[y0-y:y1-y,x0-x:x1-x];m=m[y0-y:y1-y,x0-x:x1-x];r=f[y0:y1,x0:x1];r[:]=(r*(1-m*a)+c*a).astype(np.uint8)
def mid(f,s,x,y,a=1.,z=1.,an=0):
    if an: c,m=s;h,w=m.shape[:2];M=cv2.getRotationMatrix2D((w/2-.5,h/2-.5),-math.degrees(an),1);s=(cv2.warpAffine(c,M,(w,h)),cv2.warpAffine(m,M,(w,h))[...,None])
    if abs(z-1)>.004: h,w=s[1].shape[:2];n=(max(1,int(w*z)),max(1,int(h*z)));s=(cv2.resize(s[0],n,interpolation=1),cv2.resize(s[1],n,interpolation=1).reshape(n[1],n[0],1))
    put(f,s,x-s[1].shape[1]/2,y-s[1].shape[0]/2,a)
def word(t,f,fill,bg=None,pad=(28,8),rad=22,st=0,sf=(10,10,16,255)):
    w=int(f.getlength(t))+2*pad[0]+2*st;a,d_=f.getmetrics();h=int((a+d_)*.94)+2*pad[1]+2*st;im=Image.new('RGBA',(w+30,h+34));d=ImageDraw.Draw(im)
    if bg: d.rounded_rectangle([15,20,w+15,h+20],rad,fill=(0,0,0,130));im=im.filter(ImageFilter.GaussianBlur(7));d=ImageDraw.Draw(im);d.rounded_rectangle([15,10,w+15,h+10],rad,fill=bg)
    if st: d.text((15+w/2,10+h/2+st*.8),t,font=f,fill=sf,anchor='mm',stroke_width=st,stroke_fill=sf)
    d.text((15+w/2,10+h/2),t,font=f,fill=fill,anchor='mm',stroke_width=st,stroke_fill=sf);return spr(im)
def badge(n,z,ring=True):
    q=z*2;im=Image.new('RGBA',(q+60,q+60));o=30;d=ImageDraw.Draw(im);d.ellipse([o,o+10,o+q,o+q+10],fill=(0,0,0,150));im=im.filter(ImageFilter.GaussianBlur(10));d=ImageDraw.Draw(im);d.ellipse([o,o,o+q,o+q],fill=(*C[n][1],255));e=int(q*.035);d.ellipse([o+e,o+e,o+q-e,o+q-e],fill=(255,255,255,255));b=Image.open(BD+f'{C[n][0]}.png').convert('RGBA');b=b.crop(b.getchannel('A').getbbox());k=q*.70/max(b.size);k=min(k,q*.80/math.hypot(*b.size)*1.12);b=b.resize((int(b.width*k),int(b.height*k)),Image.LANCZOS);im.alpha_composite(b,(o+(q-b.width)//2,o+(q-b.height)//2));return spr(im.resize((im.width//2,im.height//2),Image.LANCZOS))
def logo(y=1500,z=48): sys.path.insert(0,REPO+'/docs/marketing/statics');import kit2;im=Image.new('RGBA',(X,Y));kit2.brand_big(im,cx=540,y=y,icon=z,size=int(z*.56));b=im.getbbox();return spr(im.crop(b)),b[:2]
def emoji(t,z): g=Image.new('RGBA',(136,128));ImageDraw.Draw(g).text((0,0),t,font=ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf',109),embedded_color=True);return spr(g.resize((z,int(z*128/136)),Image.LANCZOS))
def dec(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout,np.float32).astype(float)
def read(L,seed=21):
    """[(delivery note, words)] in one go in Harry's approved voice (clone G, eleven_v4, RUL-KIB-023) -> [sound of each line], what a listener hears"""
    K={"xi-api-key":os.environ["ELEVENLABS_API_KEY"]};T=[];txt=''
    for g,s in L: i=len(txt);txt+=(g+' ' if g else '')+s+'\n';T.append((i,i+(len(g)+1 if g else 0),len(txt)-1))
    f=WK+'v_'+hashlib.md5((txt+str(seed)).encode()).hexdigest()[:12]
    if not os.path.exists(f+'.mp3'):
        r=requests.post("https://api.elevenlabs.io/v1/text-to-speech/NCPfSStnNUHip7Uya6Vh/with-timestamps?output_format=mp3_44100_192",headers=K,json=dict(text=txt,model_id='eleven_v4',voice_settings=dict(stability=.5,similarity_boost=.95),seed=seed),timeout=115);r.raise_for_status();d=r.json();open(f+'.mp3','wb').write(base64.b64decode(d['audio_base64']));json.dump(d['alignment'],open(f+'.json','w'));open(f+'.txt','w').write(requests.post('https://api.elevenlabs.io/v1/speech-to-text',headers=K,data={'model_id':'scribe_v1','language_code':'en'},files={'file':open(f+'.mp3','rb')},timeout=90).json().get('text') or '')
    al=json.load(open(f+'.json'));x=dec(f+'.mp3');st,en=al['character_start_times_seconds'],al['character_end_times_seconds'];o=[]
    for q,(i,b,e) in enumerate(T):
        t0=en[T[q-1][2]-1]+.04 if q else 0;t1=min(en[e-1]+.35,(en[e-1]+st[T[q+1][0]])/2+.12 if q+1<len(T) else 1e9);y=x[int(t0*SR):int(t1*SR)].copy();on=np.nonzero(np.abs(y)>.012)[0];y=y[max(0,on[0]-400):on[-1]+2200];y[:200]*=np.linspace(0,1,200);y[-1500:]*=np.linspace(1,0,1500);o.append(y*(.15/np.sqrt((y**2).mean()+1e-9)))
    return o,open(f+'.txt').read()
SFX=lambda n:dec(REPO+'/public/sfx/'+n+'.mp3');FOL=lambda n:dec(REPO+'/.recordings/shorts3d/foley/'+n+'.mp3')
def lay(o,x,t,g=1.): i=max(0,int(t*SR));x=x[:len(o)-i];o[i:i+len(x)]+=x*g
def norm(x,p=.8): return x/max(1e-6,np.abs(x).max())*p
def finish(o,silent,out,N):
    o=np.tanh(o[:N]*1.2);o[-4800:]*=np.linspace(1,0,4800);p=out+'.wav'
    with wave.open(p,'wb') as f: f.setnchannels(1);f.setsampwidth(2);f.setframerate(SR);f.writeframes((o.clip(-.98,.98)*32700).astype(np.int16).tobytes())
    subprocess.run(['ffmpeg','-y','-v','error','-i',silent,'-i',p,'-c:v','copy','-af','loudnorm=I=-14:TP=-1.5','-ar','48000','-ac','2','-c:a','aac','-b:a','192k','-movflags','+faststart','-shortest',out],check=True);os.remove(p)
def render(frame,NF,name,setup=lambda:None):
    from multiprocessing import Pool
    global _FR;_FR=frame;setup();n=12
    with Pool(4) as p: list(p.imap_unordered(_part,[(name,i,NF*i//n,NF*(i+1)//n) for i in range(n)]))
    open(WK+name+'.txt','w').write(''.join(f"file '{name}_{i:02d}.mp4'\n" for i in range(n)));subprocess.run(['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i',WK+name+'.txt','-c','copy',WK+name+'_silent.mp4'],check=True);[os.remove(WK+f'{name}_{i:02d}.mp4') for i in range(n)];return WK+name+'_silent.mp4'
def _part(a):
    name,i,k0,k1=a;p=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{X}x{Y}','-r',str(FPS),'-i','-','-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p','-threads','1',WK+f'{name}_{i:02d}.mp4'],stdin=subprocess.PIPE)
    for k in range(k0,k1): p.stdin.write(_FR(k).tobytes())
    p.stdin.close();p.wait()

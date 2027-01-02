# The Rashford "Sentry" meme short, cut to the beats of the TikTok Harry sent (YN3Q2Phar). Picture: the golden Rashford image Harry asked for
# (the meme) and our own 3D goal (hub short 666). No sound in the upload file: Harry adds it on YouTube. python3 make.py [still t ..]
import sys,subprocess,math,numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont
R='/home/user/Tierlist/.recordings/';O=R+'sentry/';W,H,FPS=1080,1920,30;DUR=29.14
FONT=R+'fonts/Poppins-ExtraBold.ttf';F=lambda z:ImageFont.truetype(FONT,z)
def fill(im,w=W,h=H):
    k=max(w/im.shape[1],h/im.shape[0]);im=cv2.resize(im,(int(im.shape[1]*k)+1,int(im.shape[0]*k)+1),interpolation=cv2.INTER_CUBIC);y=(im.shape[0]-h)//2;x=(im.shape[1]-w)//2;return im[y:y+h,x:x+w]
GOLD=fill(cv2.imread(O+'rashford-sentry.jpg'))
yy,xx=np.mgrid[0:H,0:W];VIG=np.clip(1-((((xx-W/2)/620)**2+((yy-700)/900)**2)-.25),.08,1)[...,None].astype(np.float32)
DARK=(GOLD.astype(np.float32)*np.array((.50,.36,.30),np.float32)*VIG).astype(np.uint8)
def zoom(f,z,cx=W/2,cy=H*.35):
    M=np.float32([[z,0,cx*(1-z)],[0,z,cy*(1-z)]]);return cv2.warpAffine(f,M,(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
def text(im,s,y,z=76,col=(255,255,255,255),a=1.0,pop=1.0):
    d=ImageDraw.Draw(im);f=F(int(z*pop))
    while f.getlength(s)>940: z-=2;f=F(int(z*pop))
    d.text((W/2,y),s,font=f,fill=col[:3]+(int(255*a),),anchor='mm',stroke_width=8,stroke_fill=(0,0,0,int(255*a)))
BADGE=Image.open(R+'last-to-win/assets/badges/360.png').convert('RGBA').resize((78,78),Image.LANCZOS)
def table(im,pos,flash=0):
    d=ImageDraw.Draw(im);x0,y0,x1,y1=130,1560,950,1672
    d.rounded_rectangle([x0,y0,x1,y1],20,fill=(16,14,22,235),outline=(255,206,46,int(255*flash)) if flash else (255,255,255,60),width=6 if flash else 2)
    d.text((x0+70,(y0+y1)/2),str(pos),font=F(58),fill=(255,206,46,255) if pos==1 else (255,255,255,255),anchor='mm')
    im.alpha_composite(BADGE,(x0+135,y0+17));d.text((x0+245,(y0+y1)/2),'Man United',font=F(52),fill=(255,255,255,255),anchor='lm')
BEATS=[9.31,9.64,10.08,10.45,10.89,11.61,12.61,13.54,14.98,15.98,16.65,17.0,17.39]
CUTS=[17.45,18.05,18.85,19.45,20.25,20.95,21.5,22.37,23.08,23.67,24.55,25.9,26.6,28.0]
A=(330,1450);B=(500,1420);C=(575,1500)      # slices of short 666 with none of its words in them
SHOTS=[(5.25,A),(8.0,A),(5.85,A),(8.8,A),(17.05,C),None,(22.1,B),(22.9,B),None,(23.7,B),(24.6,B),None,(25.3,B)]      # None = the golden picture
_cap=None
def goal(t,box):
    global _cap
    if _cap is None: _cap=cv2.VideoCapture(O+'dl/g.avi')      # r666 from 4.0 s as plain frames, so any moment opens at once
    _cap.set(cv2.CAP_PROP_POS_FRAMES,int((min(t,26.6)-4)*30));ok,fr=_cap.read();return fill(fr[box[0]:box[1]])
def grade(f,amt=1.0):      # warm gold wash so the goal sits with the rest
    g=f.astype(np.float32);g=(g-128)*1.08+128;g*=np.array((.88,1.0,1.08),np.float32);return g.clip(0,255).astype(np.uint8)
def frame(t):
    words=[];pos=None;fl=0;flash=0
    if t<9.31:
        step=[x for x in (0,2.48,3.58,5.69,7.8) if x<=t];z=(1.0,1.18,1.36,1.6,1.9)[len(step)-1]+.03*(t-step[-1]);hit=max([math.exp(-(t-b)*7) for b in (.74,1.44,2.48,3.58,4.62,5.69,6.78,7.8,8.5) if b<=t] or [0])
        f=zoom(cv2.convertScaleAbs(DARK,alpha=.8+.7*hit),z,cy=H*.24)
        pos=15
        if .3<=t<3.4: words=[('"Marcus...',1330,84,(255,255,255,255),.3)]
        if 3.4<=t<5.7: words=[('I know you\'re scared.',1330,80,(255,255,255,255),3.4)]
        if 5.7<=t<7.37: words=[('But I\'m here.',1330,84,(255,255,255,255),5.7)]
        if t>=7.37: words=[('And I trust you."',1330,88,(255,255,255,255),7.37)]
    elif t<17.45:
        hit=max([math.exp(-(t-b)*9) for b in BEATS if b<=t] or [0]);u=(t-9.31)/8.14
        f=zoom(GOLD,1.02+.16*u+.05*hit)
        f=cv2.addWeighted(f,1,np.full_like(f,(150,220,255)),.18*hit+max(0,1-(t-9.31)/.35),0)
        pos=15 if t<15.98 else max(1,15-int((t-15.98)/.09))
        fl=hit if pos==1 else 0
        if t<11.61: words=[('WE\'VE UNLOCKED YOUR',1290,72,(255,255,255,255),9.31),('TRUE POTENTIAL',1385,92,(255,214,60,255),9.31)]
        elif t<13.54: words=[('HOW DO YOU FEEL?',1340,88,(255,255,255,255),11.61)]
        elif t<15.98: words=[('like...',1340,88,(255,255,255,255),13.54)]
        else: words=[('I CAN DO MORE.',1340,104,(255,214,60,255),15.98)]
    else:
        i=max(k for k,c in enumerate(CUTS) if c<=t+1e-6);c=CUTS[i];z=1+.14*math.exp(-(t-c)*8)
        if i<len(SHOTS) and SHOTS[i]: s,box=SHOTS[i];f=grade(goal(s+(t-c),box))
        else: f=zoom(GOLD,1.12+.1*(t-c))
        f=zoom(f,z,cy=H*.5);flash=max(0,1-(t-c)/.12)*.55
        if flash: f=cv2.addWeighted(f,1,np.full_like(f,(190,235,255)),flash,0)
        if t>=28.0: pos=1;words=[('HE\'S BACK.',1340,130,(255,214,60,255),28.0)]
    if words or pos:      # only the strip with words in it goes through PIL
        y0,y1=1180,1700;im=Image.fromarray(cv2.cvtColor(f[y0:y1],cv2.COLOR_BGR2RGB)).convert('RGBA');big=Image.new('RGBA',(W,y1));big.paste(im,(0,y0))
        for s,y,z,col,t0 in words: text(big,s,y,z,col,min(1,(t-t0)/.12),1+.12*math.exp(-(t-t0)*14))
        if pos: table(big,pos,fl)
        f=f.copy();f[y0:y1]=cv2.cvtColor(np.array(big.crop((0,y0,W,y1)).convert('RGB')),cv2.COLOR_RGB2BGR)
    return f
if __name__=='__main__':
    if 'still' in sys.argv: cv2.imwrite(O+'stills.jpg',np.hstack([cv2.resize(frame(float(x)),(270,480),interpolation=cv2.INTER_AREA) for x in sys.argv[2:]]));sys.exit()
    from multiprocessing import Process
    N=int(DUR*FPS)
    def part(i):
        p=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-threads','1',O+f'p{i}.mp4'],stdin=subprocess.PIPE)
        for k in range(N*i//4,N*(i+1)//4): p.stdin.write(frame(k/FPS).tobytes())
        p.stdin.close();p.wait()
    P=[Process(target=part,args=(i,)) for i in range(4)];[p.start() for p in P];[p.join() for p in P]
    open(O+'l.txt','w').write(''.join(f"file 'p{i}.mp4'\n" for i in range(4)));subprocess.run(['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i',O+'l.txt','-c','copy','-movflags','+faststart',O+'sentry-rashford-no-sound.mp4'],check=True)
    subprocess.run(['ffmpeg','-y','-v','error','-i',O+'sentry-rashford-no-sound.mp4','-i',R+'YN3Q2Phar/video.mp4','-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-shortest',O+'sentry-rashford-sync-check.mp4'],check=True)
    cv2.imwrite(O+'cover.jpg',frame(10.4));print('DONE')

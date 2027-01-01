"""sound_saw.py VO_DIR OUT.wav : the "what he saw" film: the spoken lines, our own match sounds at their real moments (slowed when the picture is slowed), and made tones for the freeze, the blueprint, the labels and the rewinds. Times come from saw_rashford.json."""
import sys,os,json
H=os.path.dirname(os.path.abspath(__file__));J=json.load(open(H+"/saw_rashford.json"));D0=J["dur"];VO,OUT=sys.argv[1:3]
src=open(H+"/sound.py").read().split("if MB:\n")[0];i=src.index("D=28.5");src=src[:i]+f"D={D0}"+src[src.index(";S='/home"):];sys.argv=["sound.py",OUT];exec(src)
c=J["cuts"];F,R1,M,Mp,M2,E1,FT,FK,FL,NT,R2,PV,END=[c[k] for k in("F","R1","M","Mp","M2","E1","FT","FK","FL","NT","R2","PV","END")]
bump=lambda a,b,g:[(a-.12,None),(a+.06,g),(b-.06,g),(b+.12,None)]
K=[(0,1.2),(F-.1,1.35),(F+.15,.16),(R1-.1,.16),(R1+.2,.55),(M,.5),(M2,.5),(E1,.6),(FT,.5),(FK,.6),(NT,.85),(R2-.1,.8),(R2+.1,.5),(PV-.1,.5),(PV+.15,1.25),(PV+2.9,1.9),(END,1.8)];x+=b*env(n,*K)
soft=ld('kick-soft.mp3',-17);hard=ld('kick-hard.mp3',-10);ps=ld('match-pass.mp3',-15);net=ld('goal-net.mp3',-13);ch=level(ld('crowd-cheer-stadium.mp3',-13),.5)
def steps(t0,t1,w0,w1,g):    # his own boots on the grass, every 0.23 s of the real run
    w=w0
    while w<w1:add(t0+(w-w0)/(w1-w0)*(t1-t0),ld('kick-soft.mp3',-26,.75),g);w+=.235
steps(0.02,F,7.8,11.0,.9);steps(PV,PV+3,8.0,11.0,.9)
add(1.81-.0,ps,.8)                                  # Mbeumo's pass (w 9.61) in the opening, heard from far off
add(F-.12,noise(.5,4200,160,.3));add(F,tone(52,1.3,.6,3.2,-12))                       # the freeze
hm=int((R1-F)*SR);t=np.arange(hm)/SR;h=(np.sin(2*np.pi*55*t)*.5+np.sin(2*np.pi*82.6*t)*.3+np.sin(2*np.pi*110.4*t)*.18)*(.8+.2*np.sin(2*np.pi*.35*t))*.05*np.minimum(1,t/.5)*np.minimum(1,t[::-1]/.3);add(F,np.repeat(h[:,None],2,1).astype(np.float32))   # the blueprint's hum
for s in list(J["show"].values()):add(s,tone(1250,.12,.06,26));add(s+.07,tone(1670,.14,.06,24))
B=J["beats"];add(B["arrows"],noise(.35,500,3000,.14));add(B["arrows"]+.22,noise(.3,600,3400,.12));add(B["wedge"],noise(.5,300,2600,.16));add(B["cover"],tone(170,.5,.24,7,-60))
for k,q in enumerate((659.25,987.77)):add(B["gap"]+k*.09,tone(q,.6,.08,6))
for a,e in((R1,M),(R2,PV)):                          # rewind: a quick flutter going down, like tape
    m=int((e-a)*SR);u=np.arange(m)/SR;f=900-500*u/(e-a);y=np.sin(2*np.pi*np.cumsum(f)/SR)*(.5+.5*np.sign(np.sin(2*np.pi*17*u)))*.035*np.minimum(1,u/.05)*np.minimum(1,u[::-1]/.08);add(a,np.repeat(y[:,None],2,1).astype(np.float32));add(a-.05,noise(e-a+.1,3200,400,.24))
add(M,tone(60,.5,.4,8,-20));add(Mp,ps,1.2);add(M2-.12,noise(.3,2600,300,.18))
steps(M2,E1,9.95,11.06,1.5)
add(E1-.12,noise(.3,2600,300,.16));add(FT-.12,noise(.3,2600,300,.16));add(FK,ld('kick-hard.mp3',-8,.55));add(FK,tone(58,.6,.5,6,-14));add(FL-.12,noise(.3,2600,300,.14));add(FL+.1,noise(NT-FL,300,1500,.12));add(NT-.1,noise(.3,2600,300,.16))
w2=lambda w:NT+(w-11.50)/(11.95-11.50)*(R2-NT)
add(w2(11.78),ld('goal-net.mp3',-11,.8));add(NT+.12,tone(150,.2,.16,20))
add(PV-.02,tone(52,.9,.5,4,-14));add(PV+1.61,ps,.8);add(PV+3.135,hard,1.1);add(PV+3.78,net);m=int(1.35*SR);m=min(m,len(ch));add(PV+3.62,ch[:m],env(m,(0,0),(.15,1.1),(1.35,1.)))
# the voice: a little louder than everything, and everything dips under it
v=np.zeros_like(x)
for k,t0 in J["vo"].items():
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{VO}/{k}.wav','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32);r=np.sqrt((a[np.abs(a)>.02]**2).mean());a=a*(10**(-15/20)/r);i=int(t0*SR);v[i:i+len(a)]+=a[:len(v)-i,None]
e=np.sqrt(fftconvolve((v**2).mean(1),np.ones(int(.18*SR))/int(.18*SR),'same').clip(0));duck=1-.5*np.clip(e/.05,0,1);x=x*duck[:,None]+v*1.25
x=x.astype(np.float32);x[-int(.1*SR):]*=np.linspace(1,0,int(.1*SR))[:,None];x=np.tanh(x*1.0)
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af','loudnorm=I=-14.5:TP=-1.5:LRA=14',"-ar","44100",OUT],input=x.astype(np.float32).tobytes());print("seconds",D0)

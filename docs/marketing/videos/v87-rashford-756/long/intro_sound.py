import subprocess,sys,numpy as np,soundfile as sf
sys.path.insert(0,"/home/user/Tierlist/docs/marketing/videos/v55-slip-part2/long")
R="/dev/shm/r2/"; SR=48000
def load(f,ss=0,t=None,af=None):
    a=["ffmpeg","-nostdin","-v","error","-ss",str(ss)]+(["-t",str(t)] if t else [])+["-i",f]+(["-af",af] if af else [])+["-ac","2","-ar",str(SR),"-f","f32le","-"]; return np.frombuffer(subprocess.run(a,capture_output=True).stdout,np.float32).reshape(-1,2).copy()
N=int(401/30*SR); v=load(R+"run/voice.wav")[:N]; v=np.pad(v,((0,N-len(v)),(0,0)))
m=load("/home/user/Tierlist/.recordings/v54-live/music/cunha_bed_long.mp3",48,401/30,"equalizer=f=2500:t=q:w=1.2:g=-4"); m=np.pad(m[:N],((0,max(0,N-len(m))),(0,0)))
r=lambda x:np.sqrt((x**2).mean()); act=np.abs(v[:,0])>.01; vr=r(v[act]); m*=vr/r(m)*10**(-14.5/20); e=np.ones(N); e[:4800]=np.linspace(0,1,4800); e[-9600:]=np.linspace(1,.15,9600); m*=e[:,None]
rng=np.random.default_rng(4); fx=np.zeros((N,2),np.float32)
for t in (3.8,6.48,9.94):                                  # a soft breath of air on each cut
    n=int(.42*SR); w=rng.standard_normal(n); w=np.convolve(w,np.ones(14)/14,"same"); w*=np.sin(np.linspace(0,np.pi,n))**2; w*=vr*10**(-15/20)/r(w); s=int((t-.2)*SR); fx[s:s+n]+=w[:,None]
x=v+m+fx; sf.write(R+"i0.wav",x,SR)
def lufs(f):
    o=subprocess.run(["ffmpeg","-nostdin","-i",f,"-af","ebur128=peak=true","-f","null","-"],capture_output=True,text=True).stderr.split("Summary")[1]; return float(o.split("I:")[1].split("LUFS")[0]),float(o.split("Peak:")[1].split("dBFS")[0])
subprocess.run(["ffmpeg","-nostdin","-v","error","-y","-t","40","-i",R+"v3.mp4","-vn",R+"h40.wav"]); tgt=lufs(R+"h40.wav")[0]; g=tgt-lufs(R+"i0.wav")[0]
subprocess.run(["ffmpeg","-nostdin","-v","error","-y","-i",R+"i0.wav","-af",f"volume={g}dB,alimiter=limit=0.72:level=false","-ar","48000",R+"i1.wav"]); print("film start",tgt,"intro",lufs(R+"i1.wav"))
a,_=sf.read(R+"i1.wav",dtype="float32"); b=load(R+"v3.mp4"); sf.write(R+"v4.wav",np.concatenate([a[:N],b]),SR); print(len(a)/SR,len(b)/SR)

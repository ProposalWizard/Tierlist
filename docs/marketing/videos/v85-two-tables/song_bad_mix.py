import os; os.chdir("/home/user/Tierlist/.recordings/runnerkao")
import numpy as np,librosa,soundfile as sf,subprocess,sys
from scipy.signal import butter,sosfilt,fftconvolve
SR=44100;N=int(13.167*SR);rg=np.random.default_rng(7)
def bp(x,a,b):return sosfilt(butter(4,[a,b],'band',fs=SR,output='sos'),x)
for k in (1,2):
    v,_=librosa.load(f'h{k}.mp3',sr=SR);b,_=librosa.load(f'st{k}/instrumental.mp3',sr=SR)
    r=librosa.feature.rms(y=v,hop_length=441,frame_length=882)[0];s=max(0,int((np.argmax(r>.02)*.01-.05)*SR));v=v[s:];b=b[s:]
    t=np.arange(len(v))/SR
    c=28*np.sin(2*np.pi*.31*t+.6)+18*np.sin(2*np.pi*.83*t)+7*np.sin(2*np.pi*4.3*t)-45*np.clip((t-11.4)/1.2,0,1)   # cents: drifts, then the last note sags
    pos=np.cumsum(2**(c/1200));v=np.interp(pos,np.arange(len(v)),v,right=0)
    fit=lambda x:np.pad(x,(0,max(0,N-len(x))))[:N]
    v,b=fit(v),fit(b);v/=np.abs(v).max();b/=np.abs(b).max()+1e-6
    ir=rg.standard_normal(int(.22*SR))*np.exp(-np.arange(int(.22*SR))/SR/.05);ir/=np.sqrt((ir**2).sum())
    v=bp(v,220,4200);v=v+.22*fftconvolve(v,ir)[:N];v/=np.abs(v).max();v=np.tanh(2.2*v)/np.tanh(2.2)
    b=bp(b,350,3000);b/=np.abs(b).max();b=b+.35*fftconvolve(b,ir)[:N]
    m=v*.8+b*.2+bp(rg.standard_normal(N),150,5000)*.004
    m*=np.minimum(1,(N-np.arange(N))/(.25*SR));sf.write(f'm{k}.wav',m/np.abs(m).max()*.9,SR)
    subprocess.run(['ffmpeg','-v','error','-y','-i',f'm{k}.wav','-af','loudnorm=I=-14:TP=-1.5:LRA=7','-ar','48000',f'bad_{k}.wav'],check=True)
    f0,_,p=librosa.pyin(librosa.resample(v,orig_sr=SR,target_sr=16000),fmin=70,fmax=500,sr=16000);tt=librosa.times_like(f0,sr=16000)
    print(k,round(s/SR,2),' '.join(librosa.midi_to_note(round(float(np.nanmedian(librosa.hz_to_midi(f0[(tt>=a)&(tt<a+.5)]))))) if np.isfinite(f0[(tt>=a)&(tt<a+.5)]).sum()>4 else '-' for a in np.arange(0,13,.5)))

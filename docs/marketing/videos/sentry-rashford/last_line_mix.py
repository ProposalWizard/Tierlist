import subprocess,json,os,numpy as np
from concurrent.futures import ThreadPoolExecutor as TP
S='/tmp/claude-0/s/650697823598/scratchpad/ringseed/';SR=48000;N=int(29.14*SR)
def dec(f,af='anull'): x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-vn','-af',af,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float);return np.pad(x,(0,max(0,N-len(x))))[:N]
t=np.arange(N)/SR;win=lambda a,b,f=.03:np.clip((t-a)/f,0,1)*np.clip((b-t)/f,0,1)
talk=dec('talk_clean.mp3')*win(-1,15.5);c=dec(S+'o_C.mp3');c=np.concatenate([np.zeros(9*SR),c])[:N]*win(15.95,17.05);raw=dec('sentry-rashford-full-sound-check.mp4','highpass=f=200,lowpass=f=5500')*win(16.06,17.05,.06)
def go(a):
    n,r,k=a;x=np.tanh((talk+c*k+raw*r)*1.0);f=S+f'm{n}.f32';np.repeat(x[:,None],2,1).astype(np.float32).tofile(f);o=S+f'm{n}.mp4'
    subprocess.run(['ffmpeg','-y','-v','error','-i','sentry-rashford-no-sound.mp4','-f','f32le','-ar',str(SR),'-ac','2','-i',f,'-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','192k','-t','29.14','-movflags','+faststart',o],check=True);R=[]
    for st in(0,9):
        m=S+f'm{n}_{st}.mp3';subprocess.run(['ffmpeg','-y','-v','error','-ss',str(st),'-t',str(18-st),'-i',o,'-ac','1','-ar','22050',m],check=True)
        j=json.loads(subprocess.run(['curl','-s','-m','50','https://api.elevenlabs.io/v1/speech-to-text','-H','xi-api-key: '+os.environ['ELEVENLABS_API_KEY'],'-F','model_id=scribe_v1','-F','language_code=en','-F',f'file=@{m}'],capture_output=True).stdout);R.append([w['text'] for w in j.get('words',[]) if w['type']!='spacing'][-5:])
    rm=lambda a,b:round(float(np.sqrt((x[int(a*SR):int(b*SR)]**2).mean())),3);return n,r,k,R,'talk',rm(9.3,11.3),[rm(16+i/10,16.1+i/10) for i in range(12)],'after',rm(17.2,29)
with TP(2) as e:
    for r in e.map(go,[(1,.35,1.5),(2,.7,1.2),(3,1,.8),(4,1,0)]): print(r)

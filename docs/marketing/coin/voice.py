# voice.py job.json : the lines in Harry's own AI voice (he asked, 31 Dec 2026), each at its moment -> .recordings/coin/<out>_voice.wav (also drives the AI face)
import sys,os,json,base64,subprocess,requests,numpy as np
from concurrent.futures import ThreadPoolExecutor as P
J=json.load(open(sys.argv[1]));W=os.path.abspath(os.path.dirname(__file__)+'/../../../.recordings/coin')+'/';SR=48000;V="ISo8kyWKQQ06muEuLa7A";os.makedirs(W+'lines',exist_ok=True)
def one(a):
    n,(t,s,st,sty,sp)=a;f=f"{W}lines/{J['out']}_{n:02d}.mp3";m=f+'.txt';key=json.dumps([s,st,sty,sp])
    if not(os.path.exists(f) and os.path.exists(m) and open(m).read()==key):
        r=requests.post(f"https://api.elevenlabs.io/v1/text-to-speech/{V}",headers={"xi-api-key":os.environ["ELEVENLABS_API_KEY"]},json={"text":s,"model_id":"eleven_multilingual_v2","voice_settings":{"stability":st,"similarity_boost":.85,"style":sty,"use_speaker_boost":True,"speed":sp}},timeout=60);r.raise_for_status();open(f,'wb').write(r.content);open(m,'w').write(key)
    h=requests.post('https://api.elevenlabs.io/v1/speech-to-text',headers={'xi-api-key':os.environ['ELEVENLABS_API_KEY']},data={'model_id':'scribe_v1','language_code':'en','tag_audio_events':'false'},files={'file':open(f,'rb')},timeout=60).json().get('text')
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout,np.float32).copy();a_=np.abs(x);on=np.nonzero(a_>.015)[0];x=x[max(0,on[0]-900):on[-1]+3000];x[-1500:]*=np.linspace(1,0,1500);l=np.sqrt((x**2).mean());return t,x*(.13/l),s,h
o=np.zeros(int(J['total']*SR),np.float32);last=0
with P(4) as p: L=list(p.map(one,enumerate(J['voice'])))
for t,x,s,h in L: i=int(t*SR);print(f"{t:5.2f}-{t+len(x)/SR:5.2f}",'OVERLAP' if t<last else '',s,'| heard:',h);last=t+len(x)/SR;x=x[:len(o)-i];o[i:i+len(x)]+=x
import wave
with wave.open(W+J['out']+'_voice.wav','wb') as f: f.setnchannels(1);f.setsampwidth(2);f.setframerate(SR);f.writeframes((o.clip(-.95,.95)*32767).astype(np.int16).tobytes())

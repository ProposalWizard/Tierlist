# The talk for the hand upload, no song under it (Harry, 2 Jan 2027: "why does it play a snippet of the song? Remove that").
# Talk to 15.5 s: talk_clean.mp3 (ElevenLabs isolation). Last line: lifted out with UVR-MDX-NET-Voc_FT (/opt/sep/run.py mdx), which keeps the words whole.
import subprocess,numpy as np,sys
O=sys.argv[1]+'/';SR=48000;N=int(29.14*SR)
def dec(f): x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-vn','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float);return np.pad(x,(0,max(0,N-len(x))))[:N]
t=np.arange(N)/SR;win=lambda a,b,f=.03:np.clip((t-a)/f,0,1)*np.clip((b-t)/f,0,1)
x=dec(O+'talk_clean.mp3')*win(-1,15.5)+dec(sys.argv[2])*win(16.08,16.95,.05);x=np.tanh(x);f='/tmp/sentry.f32';np.repeat(x[:,None],2,1).astype(np.float32).tofile(f)
subprocess.run(['ffmpeg','-y','-v','error','-i',O+'sentry-rashford-no-sound.mp4','-f','f32le','-ar',str(SR),'-ac','2','-i',f,'-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','192k','-t','29.14','-movflags','+faststart',O+'sentry-rashford-upload-v3.mp4'],check=True)

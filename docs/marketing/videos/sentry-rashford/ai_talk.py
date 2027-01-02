# The whole talk in stock ElevenLabs voices, no film sound and no song (Harry, 2 Jan 2027: "make similar ai voice and do I can do more and the opening talk").
# Lines made by gen.py style calls: fan = Archer, Rashford = Ellis (young British, same pitch as the original). python3 ai_talk.py <sentry folder> <folder with the .npy lines>
import subprocess,numpy as np,sys
O=sys.argv[1]+'/';V=sys.argv[2]+'/';SR=48000;N=int(29.14*SR);x=np.zeros(N+SR)
def tempo(y,k): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-af',f'atempo={k}','-f','f32le','-'],input=y.astype(np.float32).tobytes(),capture_output=True,check=True).stdout,np.float32).astype(float)
for f,t,g,k in(('F_archer_0',.30,1,1),('F_archer_1',2.32,1,1),('F_archer_2',4.22,1,1),('F_archer_3',6.12,1,1),('F_archer_4',9.27,1,1),('F_archer_5',11.64,1,1),('R2_ellis_0',12.97,1,1),('R2_ellis_1',15.8,1.25,1.09)):
    y=np.load(V+f+'.npy').astype(float);y=tempo(y,k) if k!=1 else y;y=y*(.11*g/np.sqrt((y**2).mean()));n=480;y[:n]*=np.linspace(0,1,n);y[-n:]*=np.linspace(1,0,n);i=int(t*SR);x[i:i+len(y)]+=y;print(f,t,round(t+len(y)/SR,2))
d=x.copy()      # a touch of room so the two sound like they stand in the same place
for a,b in((.031,.10),(.047,.07),(.071,.05),(.097,.03)): k=int(a*SR);d[k:]+=x[:-k]*b
x=np.tanh(d[:N]*1.1);f='/tmp/sentry.f32';np.repeat(x[:,None],2,1).astype(np.float32).tofile(f)
subprocess.run(['ffmpeg','-y','-v','error','-i',O+'sentry-rashford-no-sound.mp4','-f','f32le','-ar',str(SR),'-ac','2','-i',f,'-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','192k','-t','29.14','-movflags','+faststart',O+'sentry-rashford-upload-v4.mp4'],check=True)

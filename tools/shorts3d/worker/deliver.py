# worker/deliver.py <episode> : a contact sheet, then the video, cover, sheet and code go to the shared drop box. Prints DELIVERED.
import sys,os,json,glob,subprocess,time,random,urllib.parse
H=os.path.dirname(os.path.abspath(__file__));T=H+'/..';R=os.path.abspath(T+'/../..');ep=sys.argv[1];E=json.load(open(f'{T}/episodes/{ep}.json'));W=f"{R}/.recordings/shorts3d/{E['code']}";U='https://api.cloudflare.com/client/v4/accounts/2d5a276758b80ceb4056573830c15c55/r2/buckets/kib-marketing/objects/shorts3d-farm/out/'+E['code']+'/'
v=sorted(glob.glob(W+'/023 - *.mp4'))[-1];d=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',v],capture_output=True,text=True).stdout)
subprocess.run(['ffmpeg','-y','-v','error','-i',v,'-vf',f'fps={24/d:.4f},scale=240:-1,tile=8x3','-frames:v','1',W+'/sheet.jpg'])
F=[(v,'video.mp4'),(W+'/sheet.jpg','sheet.jpg'),(f'{T}/episodes/{ep}.py',ep+'.py'),(f'{T}/episodes/{ep}.json',ep+'.json')]+[(c,'cover.jpg') for c in glob.glob(W+'/*COVER.jpg')]
if 'sheet' in sys.argv: print(W+'/sheet.jpg');sys.exit()
for f,n in F:
    for i in range(12):
        r=subprocess.run(['curl','-s','-m','170','-X','PUT','--data-binary','@'+f,U+urllib.parse.quote(n)],capture_output=True,text=True).stdout
        if '"success":true' in r: break
        time.sleep(random.uniform(2,7))
    else: print('FAILED',n,r[:200])
print('DELIVERED',E['code'],round(d,1),'s',round(os.path.getsize(v)/1e6,1),'MB')

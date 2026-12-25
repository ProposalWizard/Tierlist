# list/clips.py <page folder> codes... : a small playable copy (360 wide) and the cover of each finished video for the keep-or-cut page, and made.json
import sys,os,json,glob,subprocess
H=os.path.dirname(os.path.abspath(__file__));B=os.path.abspath(H+'/../../..')+'/.recordings/shorts3d/';O=sys.argv[1];os.makedirs(O+'/clips',exist_ok=True);os.makedirs(O+'/img',exist_ok=True);M=[]
for c in sys.argv[2:]:
    E=json.load(open(glob.glob(f'{H}/../episodes/e{c}_*.json')[0]));v=max(glob.glob(f'{B}{c}/023 - *.mp4'),key=os.path.getmtime);k=glob.glob(f'{B}{c}/023 - *COVER.jpg')[0];o=f"clips/{c}-v{E.get('v',1)}.mp4";i=f"img/{c}-v{E.get('v',1)}.jpg"
    if not os.path.exists(f'{O}/{o}') or os.path.getmtime(f'{O}/{o}')<os.path.getmtime(v): subprocess.run(['ffmpeg','-y','-v','error','-i',v,'-vf','scale=360:-2','-c:v','libx264','-preset','medium','-crf','30','-pix_fmt','yuv420p','-c:a','aac','-b:a','56k','-ac','1','-movflags','+faststart',f'{O}/{o}'],check=True)
    subprocess.run(['ffmpeg','-y','-v','error','-i',k,'-vf','scale=400:-2','-q:v','5',f'{O}/{i}'],check=True)
    M.append(dict(id='V'+c,img=i,clip=o,t=E['title'],s=''))
json.dump(M,open(H+'/made.json','w'),indent=1,ensure_ascii=False);print(len(M),'videos',round(sum(os.path.getsize(f) for f in glob.glob(O+'/clips/*'))/1e6,1),'MB')

"""yp/board.py keys... : same as board.py, for the card videos"""
import json,subprocess,sys,os;sys.path.insert(0,'yp');from lists import L;from teams import X
B='/home/user/Tierlist/tools/video-render/idea-board/';I=json.load(open(B+'ideas.json'));plan={}
for k in sys.argv[1:]:
    n='b-now-'+k;s='yp/out/'+n;t=(L.get(k) or X[k])[0];t={'kopa':'Kopa Trophy ','plyp':'Premier League young player nominees ','pots':'Premier League best player nominees '}.get(k[:4],'')+t.split()[-1] if k in L else ' '.join(w if len(w)<4 and w not in('MAN',) else w.title() for w in t.split())
    subprocess.run(f'ffmpeg -v error -y -i {s}.mp4 -vf scale=540:960 -crf 30 -preset medium -c:a aac -b:a 96k -movflags +faststart {B}clips/{n}.mp4',shell=True,check=True)
    subprocess.run([sys.executable,'-c',f"from PIL import Image;Image.open('{s}.jpg').resize((540,960),Image.LANCZOS).save('{B}img/{n}.jpg',quality=88)"],check=True)
    d=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',s+'.mp4'],capture_output=True,text=True).stdout)
    c={"title":f"Where are they now? {t}","len":f"{round(d)} s","video":f"clips/{n}.mp4","thumb":f"img/{n}.jpg","tag":"Where are they now?"}
    I['made']=[c]+[x for x in I['made'] if x.get('video')!=c['video']];plan[f'board/{n}.mp4']=os.path.abspath(s+'.mp4');plan[f'thumbnails/board/{n}.jpg']=os.path.abspath(s+'.jpg');print(c['title'],c['len'],os.path.getsize(B+f'clips/{n}.mp4')//1024,'KB')
json.dump(I,open(B+'ideas.json','w'),indent=1,ensure_ascii=False);json.dump(plan,open('plan.json','w'))

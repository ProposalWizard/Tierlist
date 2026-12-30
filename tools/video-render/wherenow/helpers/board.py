"""board.py <team> ... : preview clip + thumb into idea-board, card at the front of ideas.json, R2 plan"""
import json,subprocess,sys,os
B='/home/user/Tierlist/tools/video-render/idea-board/';I=json.load(open(B+'ideas.json'));plan={}
for t in sys.argv[1:]:
    T=json.load(open(t+'/team.json'));n=T['out'];s=f'{t}/{n}'
    subprocess.run(f'ffmpeg -v error -y -i {s}.mp4 -vf scale=360:640 -crf 33 -preset veryslow -c:a aac -ac 1 -b:a 32k -movflags +faststart {B}clips/{n}.mp4',shell=True,check=True)
    subprocess.run([sys.executable,'-c',f"from PIL import Image;Image.open('{s}.jpg').resize((540,960),Image.LANCZOS).save('{B}img/{n}.jpg',quality=88)"],check=True)
    c={"title":T.get('card') or f"Where are they now? {T['name'] if T.get('name') else T['title'].title()}","len":"14 s","video":f"clips/{n}.mp4","thumb":f"img/{n}.jpg","tag":"Where are they now?"}
    I['made']=[c]+[x for x in I['made'] if x.get('video')!=c['video']];plan[f'board/{n}.mp4']=os.path.abspath(s+'.mp4');plan[f'thumbnails/board/{n}.jpg']=os.path.abspath(s+'.jpg');print(n,os.path.getsize(B+f'clips/{n}.mp4')//1024,'KB')
json.dump(I,open(B+'ideas.json','w'),indent=1,ensure_ascii=False);json.dump(plan,open('plan.json','w'))

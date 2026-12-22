# Adds every "Every finish" club video (made earlier into .recordings/everyfinish/<slug>.mp4, full copies already in R2 under every-finish/) to the board as cards.
# Thumbnail = batch/everyfinish/thumb.py (club colour from hue). Board clip = 540 px preview (crf 33). python3 add_every_finish.py   (skips slugs already on the board)
import json,os,glob,subprocess,sys
H=os.path.dirname(os.path.abspath(__file__));R=os.path.abspath(H+'/../../..');EF=H+'/../batch/everyfinish'
D=json.load(open(H+'/ideas.json'));have={x['video'] for k in('done','made','uploaded') for x in D.get(k,[])}
import sys
skip=set(a for a in ('liverpool','chelsea') if a not in sys.argv[1:])   # already on the board under older names; name a club to force it
new=[]
for f in sorted(glob.glob(EF+'/clubs/*.json')):
    s=os.path.basename(f)[:-5];c=json.load(open(f));src=f'{R}/.recordings/everyfinish/{s}.mp4'
    if s in skip or not os.path.exists(src):continue
    vid=f'clips/b-ef-{s}.mp4';thm=f'img/b-ef-{s}.jpg'
    if vid in have:continue
    bp=f"{R}/.recordings/badges/{c['espn']}.png"
    if not os.path.exists(bp) and not os.path.exists(f"{EF}/../badges/{s}.png"):
        os.makedirs(os.path.dirname(bp),exist_ok=True);subprocess.run(['curl','-sfL','-o',bp,f"https://a.espncdn.com/i/teamlogos/soccer/500/{c['espn']}.png"],check=True)
    if not os.path.exists(H+'/'+thm):subprocess.run(['python3',EF+'/thumb.py',s,H+'/'+thm],check=True)
    if not os.path.exists(H+'/'+vid):subprocess.run(['ffmpeg','-v','error','-y','-i',src,'-vf',"scale='min(540,iw)':-2",'-c:v','libx264','-preset','medium','-crf','33','-pix_fmt','yuv420p','-c:a','aac','-b:a','48k','-movflags','+faststart',H+'/'+vid],check=True)
    ys=sorted(int(k) for k in c['positions'])
    new.append(dict(title=f"{c['name'].title()} every {c['league']} finish, {ys[0]}-{ys[-1]}",len='55 s',video=vid,thumb=thm,tag='Every finish \u00b7 League'))
    print(s,flush=True)
D['made']=D['made']+new;json.dump(D,open(H+'/ideas.json','w'),indent=1,ensure_ascii=False);print('added',len(new))

# After clubs are re-rendered (.recordings/everyfinish/<slug>.mp4): remake each board preview clip (360 px, the board is near its 256 MiB limit) and upload the full video to R2 (new name), then delete the old R2 copy.
# python3 refresh_every_finish.py slug [slug ...]     (then build_board.py and republish the changed clips)
import json,os,subprocess,sys
H=os.path.dirname(os.path.abspath(__file__));R=os.path.abspath(H+'/../../..');A='92400a1015b88adfca5fd3184329b1eb';B='knowitball-videos'
M=json.load(open(H+'/r2_manifest.json'));old=[]
plan={}
for s in sys.argv[1:]:
    src=f'{R}/.recordings/everyfinish/{s}.mp4'
    if not os.path.exists(src):print('missing',s);continue
    subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',src,'-vf','scale=360:640,hqdn3d=3:2:4:4','-r','24','-c:v','libx264','-crf','33','-preset','medium','-c:a','aac','-ac','1','-b:a','40k','-movflags','+faststart',f'{H}/clips/b-ef-{s}.mp4'],check=True)
    for k in(f'every-finish/{s}.mp4',f'board/b-ef-{s}.mp4'):
        if k in M:u=M.pop(k)['url'];old+=[u]*(u not in old)
    plan[f'every-finish/{s}.mp4']=src
json.dump(M,open(H+'/r2_manifest.json','w'),indent=1);json.dump(plan,open('/tmp/ef/plan_refresh.json','w'))
subprocess.run(['python3',H+'/upload_r2.py','/tmp/ef/plan_refresh.json'],check=True)
M=json.load(open(H+'/r2_manifest.json'))
for s in sys.argv[1:]:
    if f'every-finish/{s}.mp4' in M:M[f'board/b-ef-{s}.mp4']=dict(M[f'every-finish/{s}.mp4'])
json.dump(M,open(H+'/r2_manifest.json','w'),indent=1)
new={v['url'] for v in M.values()}
for u in old:
    if u in new:continue
    key=u.split('.r2.dev/')[1];out=subprocess.run(['curl','-s','-m','60','-X','DELETE',f'https://api.cloudflare.com/client/v4/accounts/{A}/r2/buckets/{B}/objects/{key}','-H','Authorization: Bearer placeholder'],capture_output=True,text=True).stdout
    print('deleted old',key,'OK' if '"success":true' in out else 'FAILED')

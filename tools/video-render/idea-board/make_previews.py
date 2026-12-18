# Small preview copies for the board (540 px wide, light compression). Sources = best originals from plan.json. python3 make_previews.py plan.json outdir
import json,os,sys,subprocess
plan=json.load(open(sys.argv[1]));out=sys.argv[2];os.makedirs(out,exist_ok=True)
for dest,src in sorted(plan.items()):
    if not dest.startswith('board/'):continue
    n=os.path.basename(dest);o=f'{out}/{n}'
    if os.path.exists(o):continue
    r=subprocess.run(['ffmpeg','-v','error','-y','-i',src,'-vf',"scale='min(540,iw)':-2",'-c:v','libx264','-preset','medium','-crf','30','-pix_fmt','yuv420p','-c:a','aac','-b:a','64k','-movflags','+faststart',o])
    a,b=os.path.getsize(src),os.path.getsize(o);print(n,a//1024,'->',b//1024,'KB',flush=True)

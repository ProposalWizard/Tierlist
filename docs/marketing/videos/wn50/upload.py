# finished videos -> Frame.io Short Form/Bank/Where Are They Now, cover and caption in the comments. upload.py teams... (normal python; calls frameio_kib)
import sys,glob,subprocess,os,json
sys.path.insert(0,'/home/user/Tierlist/docs/marketing/videos/wn50')
from choose import CH
from captions import cap
B='/home/user/Tierlist/.recordings/wn50/';PY=os.path.expanduser('~/.local/share/uv/tools/frameio-mcp/bin/python');L=B+'uploaded.json';U=json.load(open(L)) if os.path.exists(L) else {}
for k in sys.argv[1:]:
    f=max(glob.glob(B+f'vid/{CH[k][2]} - *.mp4'),key=os.path.getmtime);n=os.path.splitext(os.path.basename(f))[0]
    if U.get(k)==n+str(os.path.getsize(f)): continue
    r=subprocess.run([PY,'/home/user/Tierlist/docs/marketing/videos/_shared/frameio_kib.py','short',f,n,B+f'vid/{k}_cover.jpg','Where Are They Now',cap(k)],capture_output=True,text=True)
    print(k,n,'OK' if r.returncode==0 else 'FAIL',(r.stdout+r.stderr)[-220:].replace('\n',' '),flush=True)
    if r.returncode==0: U[k]=n+str(os.path.getsize(f));json.dump(U,open(L,'w'))

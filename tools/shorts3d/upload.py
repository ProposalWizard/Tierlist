# upload.py codes... : finished 3D shorts -> Frame.io Short Form/Bank/3D Shorts, with the cover and the caption in the comments (normal python; calls frameio_kib)
import sys,glob,subprocess,os,json
H=os.path.dirname(os.path.abspath(__file__));R=os.path.abspath(H+'/../..');B=R+'/.recordings/shorts3d/';PY=os.path.expanduser('~/.local/share/uv/tools/frameio-mcp/bin/python');L=B+'uploaded.json';U=json.load(open(L)) if os.path.exists(L) else {}
for c in sys.argv[1:]:
    E=json.load(open(glob.glob(f'{H}/episodes/e{c}_*.json')[0]));f=max(glob.glob(f'{B}{c}/023 - *.mp4'),key=os.path.getmtime);n=os.path.splitext(os.path.basename(f))[0]
    if U.get(c)==n+str(os.path.getsize(f)): continue
    r=subprocess.run([PY,R+'/docs/marketing/videos/_shared/frameio_kib.py','short',f,n,glob.glob(f'{B}{c}/023 - *COVER.jpg')[0],'3D Shorts',E['caption']],capture_output=True,text=True)
    print(c,n,'OK' if r.returncode==0 else 'FAIL',(r.stdout+r.stderr)[-200:].replace('\n',' '),flush=True)
    if r.returncode==0: U[c]=n+str(os.path.getsize(f));json.dump(U,open(L,'w'))

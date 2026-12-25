# worker/collect.py parts <episode> : waits for every shot that other computers drew for this episode, unpacks them, then puts the video together. Prints DONE.
# worker/collect.py out <code> : fetches one finished video (video, cover, sheet, code) from the shared box into .recordings/shorts3d/<code>/
import sys,os,json,glob,subprocess,time,tarfile,urllib.parse
H=os.path.dirname(os.path.abspath(__file__));T=H+'/..';R=os.path.abspath(T+'/../..');W=R+'/.recordings/shorts3d';B='https://api.cloudflare.com/client/v4/accounts/2d5a276758b80ceb4056573830c15c55/r2/buckets/kib-marketing/objects'
def ls(p):
    try: return {o['key']:o['size'] for o in json.loads(subprocess.run(['curl','-s','-m','20',f'{B}?prefix={p}&per_page=1000'],capture_output=True,text=True).stdout).get('result') or []}
    except Exception: return {}
def get(k,o):
    for i in range(8):
        r=subprocess.run(['curl','-s','-m','120','-w','%{http_code}','-o',o,B+'/'+urllib.parse.quote(k)],capture_output=True,text=True).stdout
        if r=='200': return True
        time.sleep(2+i)
    return False
if sys.argv[1]=='parts':
    ep=sys.argv[2];c=ep[1:4];SH=[s[0] for s in json.load(open(f'{W}/{c}/shots.json'))];got=set();t0=time.time()
    while len(got)<len(SH) and time.time()-t0<float(sys.argv[3] if len(sys.argv)>3 else 1500):
        for k in ls(f'shorts3d-farm/parts/{c}/'):
            n=k.split('/')[-1][:-4]
            if n in SH and n not in got and get(k,f'/tmp/{c}_{n}.tar'):
                for d in glob.glob(f'{W}/{c}/frames/??_{n}'): subprocess.run(['rm','-rf',d])
                os.makedirs(f'{W}/{c}/frames',exist_ok=True);tarfile.open(f'/tmp/{c}_{n}.tar').extractall(f'{W}/{c}/frames',filter='data');os.remove(f'/tmp/{c}_{n}.tar');got.add(n);print('GOT',c,n,f'{len(got)}/{len(SH)}',time.strftime('%H:%M:%S',time.gmtime()),flush=True)
        time.sleep(12)
    miss=[n for n in SH if n not in got]
    if miss: print('MISSING',ep,','.join(miss),flush=True)
    else: r=subprocess.run([sys.executable,'comp.py',ep],cwd=T,env={**os.environ,'SHORTS3D':W},capture_output=True,text=True);print('DONE',ep,(r.stdout.strip().splitlines() or [r.stderr[-300:]])[-1],flush=True)
else:
    for c in sys.argv[2:]:
        os.makedirs(f'{W}/{c}/in',exist_ok=True);K=ls(f'shorts3d-farm/out/{c}/')
        for k in K: get(k,f'{W}/{c}/in/'+k.split('/')[-1])
        j=glob.glob(f'{W}/{c}/in/e{c}_*.json')
        if j:   # file it under its proper name, and bring its code home
            E=json.load(open(j[0]));t='023 - '+E['title'].replace('?','').replace(':','');v=f"{W}/{c}/{t} - Short - v{E.get('v',1)} - 9x16.mp4"
            for a,b in ((f'{W}/{c}/in/video.mp4',v),(f'{W}/{c}/in/cover.jpg',f'{W}/{c}/{t} - COVER.jpg'),(j[0],f'{T}/episodes/'+os.path.basename(j[0])),(j[0][:-4]+'py',f'{T}/episodes/'+os.path.basename(j[0])[:-4]+'py')):
                if os.path.exists(a): subprocess.run(['cp',a,b])
        print('IN',c,sorted(k.split('/')[-1] for k in K),flush=True)

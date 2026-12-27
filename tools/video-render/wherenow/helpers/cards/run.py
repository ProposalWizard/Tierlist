"""renders every list in the order given as soon as its pictures are cut out"""
import json,os,subprocess,sys,time
for k in sys.argv[1:]:
    if os.path.exists(f'yp/out/b-now-{k}.done'):continue
    while 1:
        O=json.load(open('yp/pick.json'))
        if k in O and all(os.path.exists('yp/cut/'+os.path.basename(q)[:-4]+'.png') for x in O[k] for q in x[2:]):break
        time.sleep(8)
    a=time.time();r=subprocess.run([sys.executable,'../../tools/video-render/wherenow/cards.py',k],capture_output=True,text=True);print(k,round(time.time()-a),r.stdout.split(),r.stderr[-300:],flush=True)
    if r.returncode==0:open(f'yp/out/b-now-{k}.done','w').write('')
print('ALL')

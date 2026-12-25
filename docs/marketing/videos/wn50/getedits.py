# getedits.py team=jobid ... : download each kit edit, line it up with its master, report drift, write a side by side
import sys,re,json,glob,os,subprocess,cv2,numpy as np
from concurrent.futures import ProcessPoolExecutor as P
cv2.setNumThreads(1)
def one(a):
    k,j=a.split('=');n=1
    while os.path.exists(f'edit/{k}_{n}.png'): n+=1
    f=f'edit/{k}_{n}.png'
    T=open(max(glob.glob('/root/.claude/projects/-home-user-Tierlist/*.jsonl'),key=os.path.getmtime)).read()
    m=re.findall(r'https://[^"\\\s]*'+j+r'\.png',T)
    if not m: return k,j,'no url'
    subprocess.run(['curl','-sf','--retry','3','-o',f,m[-1]],check=True)
    a_=cv2.imread(f'master/{k}.png');b=cv2.imread(f);W=1400;H=round(a_.shape[0]*W/a_.shape[1]);x=cv2.resize(a_,(W,H),interpolation=3);y=cv2.resize(b,(W,H),interpolation=3)
    s=cv2.SIFT_create(5000);p,d=s.detectAndCompute(x,None);q,e=s.detectAndCompute(y,None)
    g=[m for m,n in cv2.BFMatcher().knnMatch(d,e,k=2) if m.distance<.7*n.distance];A=np.float32([p[m.queryIdx].pt for m in g]);B=np.float32([q[m.trainIdx].pt for m in g]);D=B-A;med=np.median(D,0)
    F=json.load(open('master/faces.json'))[k]['faces'];hd=[]
    for bx in F:
        if not bx: hd.append(None);continue
        u,v,w,h=[int(t*W/a_.shape[1]) for t in bx];hd.append(round(float(np.abs(x[v:v+h,u:u+w].astype(int)-y[v:v+h,u:u+w]).mean()),1))
    lab=y.copy()
    for i,bx in enumerate(F):
        if bx: u,v=[int(t*W/a_.shape[1]) for t in bx[:2]];cv2.putText(lab,str(i),(u,v-4),0,1,(0,0,0),6);cv2.putText(lab,str(i),(u,v-4),0,1,(0,255,255),2)
    cv2.imwrite(f'edit/{k}_{n}.jpg',lab,[1,86]);return k,j,b.shape[:2],'shift %.1f,%.1f'%tuple(med),'p90 %.1f'%np.percentile(np.abs(D-med).max(1),90),'face diff',hd
if __name__=='__main__':
    J=json.load(open('edit/jobs.json')) if os.path.exists('edit/jobs.json') else {}
    with P(4) as p:
        for r in p.map(one,sys.argv[1:]): print(*r);J.setdefault(r[0],[]).append(r[1])
    json.dump(J,open('edit/jobs.json','w'),indent=1)

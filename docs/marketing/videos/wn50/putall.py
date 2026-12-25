# PUT files to the presigned urls saved in a media_upload result: putall.py <result.txt> <name1> <name2> ... (same order)
import json,sys,subprocess,os
from concurrent.futures import ThreadPoolExecutor as P
B='/home/user/Tierlist/.recordings/wn50/';U=json.loads(open(sys.argv[1]).read())['uploads'];N=sys.argv[2:];M=B+'media.json';J=json.load(open(M));assert len(U)==len(N)
def g(a):
    u,f=a
    for _ in range(4):
        c=subprocess.run(["curl","-s","-o","/dev/null","-w","%{http_code}","-X","PUT","-H","Content-Type: image/jpeg","-H","If-None-Match: *","--data-binary","@"+B+"up/"+f,u['upload_url']],capture_output=True,text=True).stdout
        if c in('200','412'): break
    return f,c,u['media_id']
with P(6) as p: R=list(p.map(g,zip(U,N)))
for f,c,i in R: J[f]=i;print(f,c)
json.dump(J,open(M,'w'),indent=1);print(json.dumps([i for _,_,i in R]))

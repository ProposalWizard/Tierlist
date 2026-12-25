# badges ESPN does not have: image search, keep the 5 best square candidates per club -> badges_c/<club>_<n>.png and a sheet
import json,urllib.request,cv2,numpy as np,os
from concurrent.futures import ThreadPoolExecutor as P
B='/home/user/Tierlist/.recordings/wn50/';os.makedirs(B+'badges_c',exist_ok=True)
Q={"Al-Gharafa":"Al Gharafa SC Qatar","Al-Shamal":"Al Shamal SC Qatar","Arta Solar 7":"Arta Solar 7 Djibouti","Banik Ostrava":"FC Banik Ostrava","Boavista SC":"Boavista Sport Club Saquarema Rio","Brasiliense":"Brasiliense FC","Central Coast Mariners":"Central Coast Mariners FC","Cracovia":"KS Cracovia","FC Santa Coloma":"FC Santa Coloma Andorra","Hammarby":"Hammarby IF fotboll","Kuwait SC":"Kuwait SC football","Mumbai City":"Mumbai City FC old","Novara":"Novara Calcio","Patro Eisden Maasmechelen":"Patro Eisden Maasmechelen","Qatar SC":"Qatar SC","Qingdao Huanghai":"Qingdao Huanghai FC","RSB Berkane":"RS Berkane","Shanghai Port":"Shanghai Port FC","Sharjah":"Sharjah FC","Sion":"FC Sion","South China":"South China AA football","Standard Liège":"Standard Liege","Tre Penne":"SP Tre Penne San Marino","Vålerenga":"Valerenga fotball"}
def s(ks):
    b=json.dumps({"queries":[Q[k]+" logo png transparent" for k in ks],"maxResultsPerQuery":14}).encode()
    r=urllib.request.Request("https://api.apify.com/v2/acts/hooli~google-images-scraper/run-sync-get-dataset-items?maxTotalChargeUsd=0.3&timeout=280",data=b,headers={"Content-Type":"application/json"})
    try: return json.load(urllib.request.urlopen(r,timeout=295))
    except Exception as e: print(e);return []
K=list(Q);D=[]
with P(3) as p:
    for d in p.map(s,[K[i::3] for i in range(3)]): D+=d
def g(x):
    try:
        i=cv2.imdecode(np.frombuffer(urllib.request.urlopen(urllib.request.Request(x['imageUrl'],headers={'User-Agent':'Mozilla/5.0'}),timeout=8).read(),np.uint8),-1)
        if i is None or i.ndim<3 or min(i.shape[:2])<150: return
        return i
    except Exception: return
rows=[]
for k in K:
    X=[x for x in D if x['query'].startswith(Q[k]+' logo')]
    with P(8) as p: I=[(x,i) for x,i in zip(X,p.map(g,X)) if i is not None]
    I.sort(key=lambda z:-int(z[1].shape[2]==4 and (z[1][...,3]<10).mean()>.08));row=[]
    for n,(x,i) in enumerate(I[:7]):
        cv2.imwrite(f"{B}badges_c/{k}_{n}.png",i);t=np.full((130,130,3),90,np.uint8);q=120/max(i.shape[:2]);j=cv2.resize(i,None,fx=q,fy=q,interpolation=3);h,w=j.shape[:2]
        if j.shape[2]==4: a=j[...,3:]/255.;t[5:5+h,5:5+w]=(t[5:5+h,5:5+w]*(1-a)+j[...,:3]*a).astype(np.uint8)
        else: t[5:5+h,5:5+w]=j
        row.append(t)
    while len(row)<7: row.append(np.zeros((130,130,3),np.uint8))
    lab=np.zeros((130,110,3),np.uint8);cv2.putText(lab,k.encode('ascii','ignore').decode()[:14],(2,60),0,.4,(255,255,255),1);rows.append(np.hstack([lab]+row))
cv2.imwrite('/tmp/bc.jpg',np.vstack([np.hstack([rows[i],rows[i+12]]) for i in range(12)]));print('ok',len(D))

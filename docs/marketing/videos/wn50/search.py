import json,os,sys,urllib.request
from concurrent.futures import ThreadPoolExecutor
from teams import T
O="/home/user/Tierlist/.recordings/wn50/search"; os.makedirs(O,exist_ok=True)
def run(s):
    f=f"{O}/{s}.json"
    if os.path.exists(f) and os.path.getsize(f)>500: return s,"have"
    t,fm,c,m,p=T[s]
    q=[f"{c} team photo line up {m}",f"{c} starting eleven pose before kick off {m}",f"{c} team group back row left to right {p} {m}"]
    b=json.dumps({"queries":q,"maxResultsPerQuery":30}).encode()
    for k in range(3):
        try:
            r=urllib.request.Request("https://api.apify.com/v2/acts/hooli~google-images-scraper/run-sync-get-dataset-items?maxTotalChargeUsd=0.35&timeout=280",data=b,headers={"Content-Type":"application/json"})
            d=json.load(urllib.request.urlopen(r,timeout=300)); json.dump(d,open(f,"w")); return s,len(d)
        except Exception as e: err=str(e)[:80]
    return s,err
with ThreadPoolExecutor(6) as ex:
    for r in ex.map(run,sys.argv[1:] or list(T)): print(*r,flush=True)

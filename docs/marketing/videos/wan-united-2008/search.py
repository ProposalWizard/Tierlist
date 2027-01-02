import json,sys,urllib.request
O="/home/user/Tierlist/.recordings/wan-united-2008/search"
def run(name,qs,n=40,cap=0.2):
    b=json.dumps({"queries":qs,"maxResultsPerQuery":n}).encode()
    r=urllib.request.Request(f"https://api.apify.com/v2/acts/hooli~google-images-scraper/run-sync-get-dataset-items?maxTotalChargeUsd={cap}&timeout=250",data=b,headers={"Content-Type":"application/json"})
    
    try: d=json.load(urllib.request.urlopen(r,timeout=280))
    except urllib.error.HTTPError as e: print(e.read()[:600]); raise
    json.dump(d,open(f"{O}/{name}.json","w")); print(len(d))
run(sys.argv[1],sys.argv[2:])

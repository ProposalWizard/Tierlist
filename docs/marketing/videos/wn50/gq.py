import json,sys,urllib.request,urllib.error
def gq(qs,n=4):
    b=json.dumps({"queries":"\n".join(qs),"resultsPerPage":10,"maxPagesPerQuery":1,"countryCode":"gb"}).encode()
    r=urllib.request.Request("https://api.apify.com/v2/acts/apify~google-search-scraper/run-sync-get-dataset-items?timeout=280",data=b,headers={"Content-Type":"application/json"})
    try: d=json.load(urllib.request.urlopen(r,timeout=295))
    except urllib.error.HTTPError as e: print(e.read()[:300]);return {}
    return {x['searchQuery']['term']:[(o.get('title',''),(o.get('description') or '')[:260]) for o in x.get('organicResults',[])[:n]] for x in d}
if __name__=='__main__':
    from concurrent.futures import ThreadPoolExecutor
    L=[l.strip() for l in open(sys.argv[1]) if l.strip()]
    with ThreadPoolExecutor(2) as ex:
        for D in ex.map(gq,[L[i:i+6] for i in range(0,len(L),6)]):
            for q,r in D.items():
                print('##',q)
                for t,d in r: print('  ',t[:70],'|',d)

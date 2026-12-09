# v44: search Wikimedia Commons for dated photos of each player per spell (throttled, UA, retries on 429).
import json, sys, time, urllib.request, urllib.parse, os
UA = "KnowitballVideoResearch/1.0 (https://knowitball.co.uk)"
OUT = sys.argv[1]
Q = {
 "ronaldo_mad13": "Cristiano Ronaldo Real Madrid 2013", "ronaldo_mad17": "Cristiano Ronaldo 2017 Real Madrid",
 "ronaldo_juv": "Cristiano Ronaldo Juventus 2019",
 "messi_09": "Lionel Messi 2011", "messi_15": "Lionel Messi 2015 Barcelona", "messi_psg": "Lionel Messi PSG 2022",
 "messi_mia": "Lionel Messi Inter Miami 2023",
 "raul_young": "Raúl González Real Madrid 2000", "raul_mad05": "Raúl Real Madrid 2006", "raul_s04": "Raúl Schalke 2011",
 "rvn_utd": "Van Nistelrooy Manchester United 2005", "henry_ars": "Thierry Henry Arsenal 2004", "henry_bar": "Thierry Henry Barcelona 2008",
 "shev_kyiv": "Shevchenko Dynamo Kyiv 1999", "shev_milan": "Shevchenko Milan 2004",
 "delpiero": "Alessandro Del Piero Juventus 2000", "delpiero2": "Del Piero 1998",
 "litmanen": "Jari Litmanen Ajax 1990s", "simone": "Marco Simone Milan", "romario": "Romário Barcelona 1994",
 "rebrov": "Serhiy Rebrov 2000", "jardel": "Mário Jardel Porto", "kluivert": "Patrick Kluivert Barcelona 2002",
 "inzaghi": "Filippo Inzaghi Milan 2007", "benzema_mad": "Karim Benzema Real Madrid 2018", "benzema_itt": "Karim Benzema Al-Ittihad",
 "lewa_bay": "Robert Lewandowski Bayern 2020", "lewa_bar": "Robert Lewandowski Barcelona 2023",
}
os.makedirs(OUT, exist_ok=True)
def get(url):
    for a in range(6):
        try:
            r = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=30)
            return r.read()
        except urllib.error.HTTPError as e:
            if e.code == 429: time.sleep(60 + 30*a); continue
            raise
    raise RuntimeError("429 forever")
for k, q in Q.items():
    f = f"{OUT}/{k}.json"
    if os.path.exists(f): continue
    u = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({"action":"query","format":"json","generator":"search","gsrnamespace":6,"gsrsearch":q+" filetype:bitmap","gsrlimit":12,"prop":"imageinfo","iiprop":"url|extmetadata|size","iiextmetadatafilter":"DateTimeOriginal|LicenseShortName|Artist","iiurlwidth":600})
    d = json.loads(get(u)); res = []
    for p in sorted(d.get("query",{}).get("pages",{}).values(), key=lambda p: p.get("index",99)):
        ii = p["imageinfo"][0]; m = ii.get("extmetadata",{})
        res.append({"title":p["title"],"date":m.get("DateTimeOriginal",{}).get("value","")[:40],"lic":m.get("LicenseShortName",{}).get("value",""),"thumb":ii.get("thumburl"),"w":ii.get("width"),"h":ii.get("height")})
    json.dump(res, open(f,"w"), indent=1); print(k, len(res), flush=True); time.sleep(8)

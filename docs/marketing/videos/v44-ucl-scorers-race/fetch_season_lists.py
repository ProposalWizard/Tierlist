import json, os, sys, time, subprocess
from bs4 import BeautifulSoup
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36"
for y in range(int(sys.argv[2]), int(sys.argv[3]) + 1):
    fn = f"{OUT}/{y}.json"
    if os.path.exists(fn): continue
    rows = []; page = 1
    while True:
        url = f"https://www.transfermarkt.com/uefa-champions-league/torschuetzenliste/pokalwettbewerb/CL/saison_id/{y}/page/{page}"
        for attempt in range(4):
            h = subprocess.run(["curl", "-s", "--max-time", "30", "-A", UA, url], capture_output=True, text=True).stdout
            if 'table class="items"' in h or attempt == 3: break
            time.sleep(5)
        s = BeautifulSoup(h, "lxml"); t = s.select_one("table.items")
        if t is None: print("no table", y, page, file=sys.stderr); break
        got = 0
        for r in t.select("tbody > tr"):
            a = r.select_one("td.hauptlink a[href*='/profil/spieler/']")
            if not a: continue
            tds = r.find_all("td", recursive=False)
            club = tds[4].select_one("a"); club = club["title"] if club else ""
            cid = tds[4].select_one("a")["href"].split("/verein/")[1].split("/")[0] if tds[4].select_one("a") else ""
            nat = [i["title"] for i in tds[2].select("img")]
            rows.append(dict(id=a["href"].split("/")[-1], name=a["title"], club=club, cid=cid, nat=nat,
                             apps=int(tds[5].get_text(strip=True) or 0), goals=int(tds[6].get_text(strip=True) or 0)))
            got += 1
        last = max([int(x["href"].split("/page/")[1].split("/")[0]) for x in s.select("a[href*='/page/']")] + [1])
        if got == 0 or page >= last: break
        page += 1; time.sleep(1.2)
    json.dump(rows, open(fn, "w"), ensure_ascii=False)
    print(y, len(rows), sum(r["goals"] for r in rows), flush=True); time.sleep(1.2)

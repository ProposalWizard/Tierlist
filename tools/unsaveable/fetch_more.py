#!/usr/bin/env python3
"""Unsaveable: download the Wikipedia pages behind the questions that came from our own tic-tac-toe boards.

    python3 -I tools/unsaveable/fetch_more.py RAW      about 15 minutes, one page every 6 seconds; what is there is kept

Finals (who started, who came on), top scorers, monthly and yearly awards. more.py reads them.
"""
import sys; sys.dont_write_bytecode = True
import os, re, time, urllib.error, urllib.parse, urllib.request
RAW = os.path.abspath(sys.argv[1]); OUT = os.path.join(RAW, "wiki"); os.makedirs(OUT, exist_ok=True)
UA = "football-grid-data-build/1.0"
WC = [y for y in range(1930, 2027, 4) if y not in (1942, 1946)]
PAGES = [f"{y} FIFA World Cup final" for y in WC if y != 1950]
PAGES += [f"{y} UEFA Champions League final" for y in range(1993, 2027)]
PAGES += [f"UEFA Euro {y} final" if y > 1976 else f"{y} European Nations' Cup final" if y < 1968 else f"UEFA Euro {y} final" for y in range(1960, 2025, 4)]
PAGES += [f"{y} UEFA Europa League final" for y in range(2010, 2027)]
PAGES += [f"{y} UEFA Nations League final" for y in (2019, 2021, 2023, 2025)]
PAGES += ["List of FIFA World Cup final goalscorers", "List of Ligue 1 top scorers", "Bola de Prata (Portugal)", "Capocannoniere", "Torjägerkanone",
  "Premier League Player of the Month", "Serie A Footballer of the Year", "List of footballers with 100 or more Premier League goals", "List of most expensive association football transfers", "Premier League Golden Glove", "PFA Players' Player of the Year",
  "PFA Young Player of the Year", "Premier League Golden Boot", "Brazil v Germany (2014 FIFA World Cup)", "FC Barcelona 2–8 FC Bayern Munich", "FC Barcelona 6–1 Paris Saint-Germain FC"]
PAGES.reverse()
def name(t): return os.path.join(OUT, t.replace("/", "_") + ".txt")
def get(t):
    u = "https://en.wikipedia.org/w/index.php?" + urllib.parse.urlencode({"title": t, "action": "raw"})
    for i in range(30):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": UA}), timeout=20) as f: return f.read().decode()
        except urllib.error.HTTPError as e:
            if e.code == 404: return None
            time.sleep(max(8, int(e.headers.get("Retry-After") or 0)))
        except Exception: time.sleep(5)
    return None
for t in PAGES:
    if os.path.exists(name(t)): continue
    s = get(t); time.sleep(6)
    m = re.match(r"\s*#REDIRECT\s*:?\s*\[\[([^\]#|]+)", s or "", re.I)
    if m: s = get(m.group(1)); time.sleep(6)
    if s is None: print("no page:", t, flush=True); continue
    open(name(t), "w").write(s)
print("pages:", len(os.listdir(OUT)))

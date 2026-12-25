#!/usr/bin/env python3
"""Unsaveable: download the raw facts that build.py turns into the game's player files.

    python3 -I tools/unsaveable/fetch.py RAW            everything (about 40 minutes, mostly the page views)
    python3 -I tools/unsaveable/fetch.py RAW --check    one tiny question to each source, to see they still answer

It can be stopped and started again: what is already in RAW is kept. To refresh the game, start with an
empty RAW, change DAYS below to four recent ordinary days (no big match, no transfer deadline), then run
build.py and schedule.mts (README.md).

Where it comes from: Wikidata (CC0) for people, games, dates and heights; English Wikipedia's own player
lists (CC BY-SA) for who played where and who won what; Wikimedia's public page-view files (CC0) for how
famous each player is.
"""
import sys; sys.dont_write_bytecode = True
import glob, json, os, subprocess, time, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from titles import CLUBS, NATIONS
RAW = os.path.abspath(sys.argv[1]); CHECK = "--check" in sys.argv; os.makedirs(RAW, exist_ok=True)
DAYS = ["20260211", "20260513", "20260819", "20261104"]
UA = "football-grid-data-build/1.0"
at = lambda *p: os.path.join(RAW, *p)
load = lambda f, d=None: json.load(open(at(f))) if os.path.exists(at(f)) else d
def keep(f, x): json.dump(x, open(at(f), "w"), ensure_ascii=False)
last = lambda uri: uri.rsplit("/", 1)[1]
val = lambda x, k: x.get(k, {}).get("value")

def ask(query, tries=6, timeout=90):
    """one question to Wikidata, polite about its limits"""
    data = urllib.parse.urlencode({"query": query}).encode()
    for i in range(tries):
        try:
            r = urllib.request.Request("https://query.wikidata.org/sparql", data=data, headers={"User-Agent": UA, "Accept": "application/sparql-results+json", "Content-Type": "application/x-www-form-urlencoded"})
            with urllib.request.urlopen(r, timeout=timeout) as f: return json.load(f)["results"]["bindings"]
        except urllib.error.HTTPError as e: time.sleep(min(120, int(e.headers.get("Retry-After") or 0) or 8 * (i + 1)))
        except Exception: time.sleep(6 * (i + 1))
    raise SystemExit("Wikidata did not answer")

def ids_of(titles):
    out, t = {}, list(titles)
    for i in range(0, len(t), 60):
        for x in ask('SELECT ?t ?i WHERE { VALUES ?t { %s } ?a schema:name ?t ; schema:isPartOf <https://en.wikipedia.org/> ; schema:about ?i . }' % " ".join('"%s"@en' % x for x in t[i:i + 60])): out[val(x, "t")] = last(val(x, "i"))
    return out
def category(title):
    r = ask('''SELECT ?item ?title WHERE { SERVICE wikibase:mwapi { bd:serviceParam wikibase:api "Generator" . bd:serviceParam wikibase:endpoint "en.wikipedia.org" . bd:serviceParam mwapi:gcmtitle "Category:%s" . bd:serviceParam mwapi:generator "categorymembers" . bd:serviceParam mwapi:gcmlimit "max" . ?title wikibase:apiOutput mwapi:title . ?item wikibase:apiOutputItem mwapi:item . } }''' % title.replace('"', ""))
    return [(last(val(x, "item")), val(x, "title")) for x in r if "item" in x and "title" in x]
def spells(team):
    r = ask('''SELECT ?p ?start ?end ?apps ?goals ?loan WHERE { ?p p:P54 ?s . ?s ps:P54 wd:%s . ?p wdt:P31 wd:Q5 . OPTIONAL{?s pq:P580 ?start} OPTIONAL{?s pq:P582 ?end} OPTIONAL{?s pq:P1350 ?apps} OPTIONAL{?s pq:P1351 ?goals} OPTIONAL{?s pq:P1642 ?loan} }''' % team)
    return [[last(val(x, "p")), (val(x, "start") or "")[:10], (val(x, "end") or "")[:10], val(x, "apps"), val(x, "goals"), (val(x, "loan") or "").rsplit("/", 1)[-1]] for x in r]
def people(ids):
    """name, page title, languages, birth year, sex, positions, countries, height and other names of up to 500 people"""
    v = " ".join("wd:" + x for x in ids); out = {x: {} for x in ids}
    for x in ask('SELECT ?p ?l ?t ?n ?b ?s WHERE { VALUES ?p {%s} ?p wikibase:sitelinks ?n . OPTIONAL{?p rdfs:label ?l FILTER(LANG(?l)="en")} OPTIONAL{?a schema:about ?p; schema:isPartOf <https://en.wikipedia.org/>; schema:name ?t} OPTIONAL{?p wdt:P569 ?b} OPTIONAL{?p wdt:P21 ?s} }' % v):
        o = out[last(val(x, "p"))]; o["l"], o["t"], o["n"] = val(x, "l"), val(x, "t"), int(val(x, "n")); b, s = val(x, "b"), val(x, "s")
        if b and b[:4].isdigit(): o["b"] = min(int(b[:4]), o.get("b", 9999))
        o["s"] = last(s) if s else None
    for prop, key in (("P413", "pos"), ("P27", "cit"), ("P1532", "spc")):
        for x in ask("SELECT ?p ?v WHERE { VALUES ?p {%s} ?p wdt:%s ?v }" % (v, prop)): out[last(val(x, "p"))].setdefault(key, []).append(last(val(x, "v")))
    for x in ask("SELECT ?p ?v WHERE { VALUES ?p {%s} ?p p:P2048/psn:P2048/wikibase:quantityAmount ?v }" % v): out[last(val(x, "p"))]["h"] = round(float(val(x, "v")) * 100)
    for x in ask('SELECT ?p ?v WHERE { VALUES ?p {%s} ?p skos:altLabel ?v FILTER(LANG(?v)="en") }' % v): out[last(val(x, "p"))].setdefault("al", []).append(val(x, "v"))
    return out
def born_in(place): return [last(val(x, "p")) for x in ask("SELECT DISTINCT ?p WHERE { ?p wdt:P106 wd:Q937857 . ?p wdt:P19 ?pl . ?pl wdt:P131* wd:%s }" % place)]
VIEWS = "https://dumps.wikimedia.org/other/pageview_complete/{y}/{y}-{m}/pageviews-{d}-user.bz2"

D = "–"
LISTS = [f"{x}{D}winning players" for x in ("FIFA World Cup", "UEFA Champions League", "UEFA European Championship", "Copa América", "Africa Cup of Nations", "UEFA Europa League", "UEFA Cup", "UEFA Cup Winners' Cup", "Copa Libertadores")] + ["European Golden Shoe winners", "FIFA Men's Century Club", "Premier League players", "La Liga players", "Serie A players", "Bundesliga players", "Ligue 1 players", "Eredivisie players", "Saudi Pro League players", "Major League Soccer players", "Süper Lig players", "Olympic gold medalists in football"] + [f"{y} FIFA World Cup players" for y in range(1990, 2027, 4)] + [f"UEFA Euro {y} players" for y in range(1996, 2025, 4)]
MORE = ["Deportivo de La Coruña players"] + [f"{x} men's international footballers" for x in ("Democratic Republic of the Congo", "West Germany", "East Germany", "Yugoslavia", "Serbia and Montenegro", "Soviet Union", "Czechoslovakia")] + ["Premier League managers", "First Division/Premier League top scorers", "UEFA Champions League top scorers", "Pichichi Trophy winners", "Capocannoniere winners", "Kicker-Torjägerkanone Award winners", "Ligue 1 top scorers", "FIFA World Cup top scorers", "Golden Boy winners", "FIFA 100"]
PLACES = {"London": "Q23306", "Paris area": "Q13917", "Greater Manchester": "Q23099", "Merseyside": "Q23100", "Buenos Aires province": "Q44754", "Buenos Aires city": "Q1486", "Rio de Janeiro": "Q8678", "Sao Paulo": "Q174", "Glasgow": "Q4093", "Dublin": "Q1761", "Catalonia": "Q5705", "Amsterdam": "Q9899"}

if CHECK:
    a = ids_of(["Arsenal F.C.", "AC Milan"]); b = category("UEFA Euro 1996 players"); c = spells(a["AC Milan"]); d = people([b[0][0], b[1][0]])
    print("clubs", a); print("a player list:", len(b), "players"); print("AC Milan spells:", len(c)); print("two people:", [(x["l"], x.get("b"), x["n"]) for x in d.values()])
    for day in DAYS:
        r = urllib.request.Request(VIEWS.format(y=day[:4], m=day[4:6], d=day), method="HEAD", headers={"User-Agent": UA})
        with urllib.request.urlopen(r, timeout=30) as f: print("page views", day, f.status, f"{int(f.headers['Content-Length']) / 1e6:.0f} MB")
    raise SystemExit

# 1. the teams' own numbers
if not load("ids.json"): keep("ids.json", {"clubs": ids_of(CLUBS), "nations": ids_of(NATIONS.values())})
teams = load("ids.json"); every = {**teams["clubs"], **teams["nations"]}
lost = [t for t in [*CLUBS, *NATIONS.values()] if t not in every]
if lost: print("Wikipedia has no page by these names, so no games or dates for them (fix titles.py if a page was renamed):", lost)
# 2. every spell at every team
os.makedirs(at("spells"), exist_ok=True)
def one(q):
    if not os.path.exists(at("spells", f"{q}.json")): keep(f"spells/{q}.json", spells(q))
with ThreadPoolExecutor(3) as ex: list(ex.map(one, every.values()))
# 3. Wikipedia's player lists: one a team, then honours and squads
sets, cats = load("teamsets.json", {}), load("cats.json", {})
r = ask("SELECT ?team ?title WHERE { VALUES ?team {%s} ?team wdt:P6112 ?cat. ?s schema:about ?cat; schema:isPartOf <https://en.wikipedia.org/>; schema:name ?title }" % " ".join("wd:" + q for q in every.values()))
own = {}
for x in r:
    t = val(x, "title").split(":", 1)[1]
    if "athletes" not in t and "basketball" not in t: own.setdefault(last(val(x, "team")), t)
def fill(store, file, want):
    with ThreadPoolExecutor(4) as ex:
        for (k, t), m in zip(want, ex.map(lambda w: category(w[1]), want)): store[k] = {"cat": t, "m": m} if store is sets else m; print(len(m), t, flush=True)
    keep(file, store)
fill(sets, "teamsets.json", [w for w in [*own.items(), *((t, t) for t in MORE)] if w[0] not in sets])
fill(cats, "cats.json", [(t, t) for t in LISTS if t not in cats])
if not load("born.json"): keep("born.json", {k: born_in(q) for k, q in PLACES.items()})
# 4. everyone on any of those lists
need = {r[0] for f in glob.glob(at("spells", "*.json")) for r in json.load(open(f))} | {q for v in sets.values() for q, t in v["m"]} | {q for v in cats.values() for q, t in v}
need = sorted(need, key=lambda s: int(s[1:])); os.makedirs(at("pl"), exist_ok=True); lots = [(i // 500, need[i:i + 500]) for i in range(0, len(need), 500)]
def some(b):
    if not os.path.exists(at("pl", f"{b[0]}.json")): keep(f"pl/{b[0]}.json", people(b[1]))
    return b[0]
with ThreadPoolExecutor(4) as ex:
    for n in ex.map(some, lots): print("people", (n + 1) * 500, "of", len(need), flush=True) if n % 20 == 0 else None
# 5. how many people looked each one up on four ordinary days (about 600 MB a day comes down, a few MB is kept)
want = {}
for f in glob.glob(at("pl", "*.json")):
    for q, p in json.load(open(f)).items():
        if p.get("t"): want[p["t"].replace(" ", "_")] = q
for day in DAYS:
    if load(f"pv_{day}.json"): continue
    url = VIEWS.format(y=day[:4], m=day[4:6], d=day); out = {}
    down = subprocess.Popen(["curl", "-sSf", "--retry", "3", "-A", UA, url], stdout=subprocess.PIPE)
    for line in subprocess.Popen(["bzip2", "-dc"], stdin=down.stdout, stdout=subprocess.PIPE, text=True, errors="replace").stdout:
        if not line.startswith("en.wikipedia "): continue
        p = line.split(" "); q = want.get(p[1])
        if q: out[q] = out.get(q, 0) + int(p[4])
    keep(f"pv_{day}.json", out); print("page views", day, len(out), flush=True)
print("Done. Next: python3 -I tools/unsaveable/build.py", RAW)

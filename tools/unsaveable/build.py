#!/usr/bin/env python3
"""Unsaveable: turn the raw downloads (fetch.py) into the two player files the game reads.

    python3 -I tools/unsaveable/build.py RAW

Writes public/unsaveable/players.txt (everyone people have heard of) and public/unsaveable/deep.txt
(everyone else), plus lib/unsaveable/conditions.json (every condition a grid can ask for).

One line a player:  Name <tab> birth-year fame codes <tab> other names
  birth-year  2 base-64 digits, years after 1850 ("--" = not known)
  fame        1 base-64 digit, from everyday Wikipedia page views (log scale)
  codes       2 base-64 digits each: condition number x 4 + how strong the link is (0-3)
What counts: Wikipedia's own player lists (clubs, countries, honours, squads). Wikidata adds games,
dates, heights and positions; a club only Wikidata gives needs 5+ games (it also "knows" Jason
Statham as a Manchester United player).
"""
import sys; sys.dont_write_bytecode = True
import json, glob, math, os, re, sys, unicodedata, collections
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
from teams import CLUBS, NATIONS
RAW = sys.argv[1]
B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"
load = lambda f: json.load(open(os.path.join(RAW, f)))

def fold(s):
    for a, b in (("ø","o"),("Ø","O"),("đ","d"),("Đ","D"),("ł","l"),("Ł","L"),("ß","ss"),("æ","ae"),("Æ","Ae"),("ı","i"),("ð","d"),("þ","th"),("œ","oe"),("ə","e")): s = s.replace(a, b)
    return "".join(c for c in unicodedata.normalize("NFKD", s) if not unicodedata.combining(c)).lower()
def num(x):
    try: return int(float(x))
    except Exception: return 0

# ---------------------------------------------------------------- raw
P = {}
for f in glob.glob(f"{RAW}/pl/*.json") + glob.glob(f"{RAW}/pl2/*.json"): P.update(json.load(open(f)))
days = [json.load(open(f)) for f in sorted(glob.glob(f"{RAW}/pv_*.json"))]
ids = load("ids.json"); TS = load("teamsets.json"); CAT = load("cats.json"); BORN = load("born.json")
club_of = {q: CLUBS[t][0] for t, q in ids["clubs"].items() if t in CLUBS}
import titles
title_nat = {t: n for n, t in titles.NATIONS.items()}
nat_of = {}
for t, q in ids["nations"].items():
    n = title_nat.get(t, t); n = "DR Congo" if n.startswith(("DR Congo", "Democratic")) else n
    if n in NATIONS: nat_of[q] = NATIONS[n][0]

POS = {"GK": "Q201330 Q172964", "DF": "Q336286 Q90173132 Q268258 Q904289 Q1489923 Q12366105 Q124355618 Q3522468 Q124650007 Q65658788", "MF": "Q193592 Q8025128 Q18691898 Q90326494 Q6008848 Q16501245 Q1201458 Q114358125 Q114358123", "FW": "Q280658 Q6037916 Q3446915 Q11681748 Q9731197 Q1369558 Q114358158 Q114358150 Q543457 Q2827965 Q1642283"}
pos_of = {x: k for k, l in POS.items() for x in l.split()}

# ---------------------------------------------------------------- conditions
D = "–"
cond = []            # [id, kind, small line, big line, "no" line, extra]
def add(*c): cond.append(list(c))
for t, (i, n, kit) in CLUBS.items(): add(i, "club", "played for", n, f"never played for {n}", kit)
for n, (i, fl) in NATIONS.items(): add(i, "nation", "played for", n, f"never played for {n}", fl)
LISTS = {  # id: (small, big, no, [wikipedia lists])
 "wc": ("won the", "World Cup", "never won the World Cup", ["FIFA World Cup"+D+"winning players"]),
 "ucl": ("won the", "Champions League", "never won the Champions League or European Cup", ["UEFA Champions League"+D+"winning players"]),
 "eur": ("won the", "Euros", "never won the Euros", ["UEFA European Championship"+D+"winning players"]),
 "cop": ("won the", "Copa América", "never won the Copa América", ["Copa América"+D+"winning players"]),
 "afc": ("won", "AFCON", "never won AFCON", ["Africa Cup of Nations"+D+"winning players"]),
 "uel": ("won the", "Europa League", "never won the Europa League or UEFA Cup", ["UEFA Europa League"+D+"winning players"]),
 "lib": ("won the", "Copa Libertadores", "never won the Copa Libertadores", ["Copa Libertadores"+D+"winning players"]),
 "cap": ("for his country", "100+ caps", "doesn't have 100 caps for his country", ["FIFA Men's Century Club"]),
 "gby": ("won the", "Golden Boy", "never won the Golden Boy", ["Golden Boy winners"]),
 "f1h": ("on Pelé's list:", "FIFA 100", "isn't on Pelé's FIFA 100 list", ["FIFA 100"]),
 "ets": ("top scorer in", "England's top flight", "was never the top scorer in England", ["First Division/Premier League top scorers"]),
 "uts": ("top scorer in the", "Champions League", "was never the Champions League's top scorer", ["UEFA Champions League top scorers"]),
 "pic": ("top scorer in", "La Liga", "was never La Liga's top scorer", ["Pichichi Trophy winners"]),
 "pmg": ("managed in the", "Premier League", "never managed in the Premier League", ["Premier League managers"]),
 "Lpl": ("played in the", "Premier League", "never played in the Premier League", ["Premier League players"]),
 "Lll": ("played in", "La Liga", "never played in La Liga", ["La Liga players"]),
 "Lsa": ("played in", "Serie A", "never played in Serie A", ["Serie A players"]),
 "Lbu": ("played in the", "Bundesliga", "never played in the Bundesliga", ["Bundesliga players"]),
 "Ll1": ("played in", "Ligue 1", "never played in Ligue 1", ["Ligue 1 players"]),
 "Lml": ("played in", "MLS", "never played in MLS", ["Major League Soccer players"]),
 "Lsp": ("played in the", "Saudi Pro League", "never played in the Saudi Pro League", ["Saudi Pro League players"]),
 "Ltu": ("played in the", "Turkish league", "never played in the Turkish top flight", ["Süper Lig players"]),
 "Lne": ("played in the", "Dutch league", "never played in the Eredivisie", ["Eredivisie players"]),
}
for y in range(1990, 2027, 4): LISTS[f"w{y%100:02d}"] = ("went to the", f"{y} World Cup", f"wasn't in a squad at the {y} World Cup", [f"{y} FIFA World Cup players"])
for y in range(1996, 2025, 4): LISTS[f"e{y%100:02d}"] = ("went to", f"Euro {y}", f"wasn't in a squad at Euro {y}", [f"UEFA Euro {y} players"])
for i, (a, b, no, _) in LISTS.items(): add(i, "list", a, b, no)
add("bdo", "list", "won the", "Ballon d'Or", "never won the Ballon d'Or"); add("b10", "list", "Ballon d'Or", "top 10 finish", "never made the Ballon d'Or top 10")
add("epl", "list", "won the", "Premier League", "never won the Premier League")
add("nop", "list", "never in the", "Premier League", "has played in the Premier League")
add("bs3", "list", "played for", "3+ of the Big Six", "didn't play for three of the Big Six (Arsenal, Chelsea, Liverpool, City, United, Spurs)")
add("GK", "pos", "position:", "Goalkeeper", "isn't a goalkeeper"); add("DF", "pos", "position:", "Defender", "isn't a defender"); add("MF", "pos", "position:", "Midfielder", "isn't a midfielder"); add("FW", "pos", "position:", "Forward", "isn't a forward")
add("tal", "body", "listed at", "6ft 4in or taller", "isn't listed at 6ft 4in or taller"); add("sml", "body", "listed at", "5ft 7in or shorter", "isn't listed at 5ft 7in or shorter")
# worked out in the browser from the name and the birth year (lib/unsaveable/data.ts CALC), so not in the player file
add("one", "name", "known by", "one name", "goes by more than one name"); add("hyp", "name", "his name has a", "hyphen", "has no hyphen in his name"); add("ini", "name", "his names share a", "first letter", "has different initials")
add("yng", "age", "born in", "2005 or later", "was born before 2005"); add("old", "age", "born", "before 1960", "was born in 1960 or later")
CITY = {"cLON": ("London", ["London"]), "cPAR": ("Paris area", ["Paris area"]), "cMAN": ("Greater Manchester", ["Greater Manchester"]), "cLIV": ("Merseyside", ["Merseyside"]), "cBUE": ("Buenos Aires", ["Buenos Aires province", "Buenos Aires city"]), "cRIO": ("Rio de Janeiro", ["Rio de Janeiro"]), "cSAO": ("São Paulo city", ["Sao Paulo"]), "cGLA": ("Glasgow", ["Glasgow"]), "cDUB": ("Dublin", ["Dublin"]), "cCAT": ("Catalonia", ["Catalonia"]), "cAMS": ("Amsterdam", ["Amsterdam"])}
for i, (n, _) in CITY.items(): add(i, "born", "born in the" if n == "Paris area" else "born in", n, f"wasn't born in {'the ' if n == 'Paris area' else ''}{n}")
num_of = {c[0]: k for k, c in enumerate(cond)}

# ---------------------------------------------------------------- players
class Man: pass
M = {}
def man(q):
    if q in M: return M[q]
    p = P.get(q)
    if not p or p.get("s") in ("Q6581072", "Q1052281") or not p.get("s") and not p.get("b"): return None   # women, and pages that are no person ("Pichichi Trophy")
    name = re.sub(r" \([^()]*\)$", "", p["t"]) if p.get("t") else p.get("l")
    if not name: return None
    m = M[q] = Man(); v = sorted((d.get(q, 0) for d in days), reverse=True); raw = [d.get(q, 0) for d in days]
    # one busy day (a goal, a new job) must not count, so the busiest day is left out …
    f = math.sqrt((v[1] + 1) * (v[2] + 1)) - 1
    n = p.get("n") or 0
    if v[2] < 0.1 * v[1] and (v[1] < 60 or v[2] < 60 and n >= 15): f = v[1]        # … a page renamed half way through
    elif v[1] > 8 * (v[3] + 1): f = math.sqrt((v[2] + 1) * (v[3] + 1)) - 1         # … in the news on more than one of the days
    if v[0] == raw[-1] >= 60 and v[1] < 15 and (p.get("n") or 0) >= 15: f = min(900, 0.5 * v[0])   # … or renamed just before the last day
    m.q, m.n, m.l, m.al, m.f, m.b, m.h, m.sl = q, name, p.get("l"), p.get("al", []), f, p.get("b"), p.get("h"), p.get("n") or 0
    m.pos = {pos_of[x] for x in p.get("pos", []) if x in pos_of}; m.c = {}; m.apps = {}; m.goals = {}; m.sat = {}; m.spells = []
    return m
FIX = {"Q121881698": 0}
NOW = "2026"     # the season the raw files are from: 0 games so far is normal for a new signing
S = {}
for f in glob.glob(f"{RAW}/spells/*.json"):
    tq = os.path.basename(f)[:-5]
    for pq, st, en, ap, go, loan in json.load(open(f)): S.setdefault(pq, []).append((tq, st, en, num(ap), num(go), ap is not None))
bad = ("List of", "Category:", "Template:")
members = collections.defaultdict(set)
for tq, v in TS.items():
    i = club_of.get(tq) or nat_of.get(tq) or ("COD" if tq.startswith("Democratic Republic") else None)
    for q, t in v["m"]:
        if t.startswith(bad): continue
        if i: members[i].add(q)
        members["#" + v["cat"]].add(q)
for k, v in CAT.items(): members["#" + k] |= {q for q, t in v if not t.startswith(bad)}
for i in list(club_of.values()) + list(nat_of.values()) + ["COD"]:
    for q in members[i]:
        m = man(q)
        if m: m.c[i] = 1
for q, l in S.items():
    m = man(q)
    if not m: continue
    for tq, st, en, ap, go, said in l:
        i = club_of.get(tq) or nat_of.get(tq)
        if not i: continue
        m.sat[i] = m.sat.get(i, True) and said and ap == 0 and (st or "")[:4] < NOW   # on the books, 0 games written down
        m.apps[i] = m.apps.get(i, 0) + ap; m.goals[i] = m.goals.get(i, 0) + go; m.spells.append((i, st, en, ap))
    for i, a in m.apps.items():
        if i not in m.c and a >= (5 if i.islower() else 1): m.c[i] = 0
# how strong: games for clubs, caps for countries
for m in M.values():
    for i in list(m.c):
        a = m.apps.get(i, 0); club = i.islower()
        years = sum(1 for (j, st, en, _) in m.spells if j == i and st and (not en or en[:4] > st[:4]))
        if a == 0: m.c[i] = 1 if (years or not club) and not m.sat.get(i) else 0
        elif club: m.c[i] = 3 if a >= 80 else 2 if a >= 25 else 1 if a >= 5 else 0
        else: m.c[i] = 3 if a >= 25 else 2 if a >= 8 else 1 if a >= 2 else 0
for i, (_, _, _, ls) in LISTS.items():
    n = 0
    for l in ls:
        for q in members["#" + l]:
            m = man(q)
            if m: m.c[i] = 3; n += 1
    if n < 15: print("  thin list", i, n)
# Ballon d'Or: our own rankings (data/ballondor), names matched to the player of the right age
byname = collections.defaultdict(list)
for m in M.values():
    for n in {m.n, m.l or m.n, *m.al}: byname[fold(n)].append(m)
miss = []
SPELT = {"Francisco Gento": "Paco Gento", "Alan Ball": "Alan Ball Jr.", "Vinicius Jr.": "Vinícius Júnior", "Valeri Voronin": "Valery Voronin", "Gueorgi Asparoukhov": "Georgi Asparuhov", "Petar Jekov": "Petar Zhekov", "Jurgen Sparwasser": "Jürgen Sparwasser", "Aleksandr Tchivadze": "Aleksandre Chivadze"}
for y, rows in json.load(open(f"{ROOT}/data/ballondor/rankings.json")).items():
    for row in rows or []:
        try: place = int(re.sub(r"\D", "", str(row[0])))
        except ValueError: continue
        if place > 10: continue
        nm = " ".join(row[1:-2]); nm = SPELT.get(nm, nm); y0 = int(y)
        c = [m for m in byname.get(fold(nm), []) if m.b and y0 - 42 <= m.b <= y0 - 16]
        if not c and len(row) > 4: c = [m for m in byname.get(fold(row[-3]), []) if m.b and y0 - 42 <= m.b <= y0 - 16]
        if not c:
            last = fold(row[-3]).split()[-1]
            c = [m for m in M.values() if m.b and y0 - 42 <= m.b <= y0 - 16 and fold(m.n).split()[-1] == last and fold(m.n)[0] == fold(row[1])[0] and m.f > 5]
        if not c: miss.append((y, nm)); continue
        m = max(c, key=lambda m: m.f); m.c["b10"] = 3
        if place == 1: m.c["bdo"] = 3
print("Ballon d'Or names not matched:", miss)
# won the Premier League: at the club that season (in before February, still there in April), 5+ games for it
WIN = {"Manchester United":"mun","Manchester City":"mci","Blackburn Rovers":"bla","Leicester City":"lei","Arsenal":"ars","Chelsea":"che","Liverpool":"liv","Leeds United":"lee","Newcastle United":"new","Tottenham Hotspur":"tot"}
titles_ = collections.defaultdict(set)
title = {int(s["season"][:4]): WIN[s["winner"]] for s in json.load(open(f"{ROOT}/data/competition-history/premier-league.json"))["seasons"] if s.get("winner") in WIN and int(s["season"][:4]) >= 1992}
def away(m, i, st, y):
    """at another club that season: joined it after this one and still there in March (Karius, on loan in Turkey while Liverpool won it).
    A move with only a year on it counts from the summer: Leicester to Chelsea "2016" was after the 2016 title."""
    return any((club_of.get(tq) != i) and tq not in nat_of and s2 and s2[:4].isdigit() and st <= s2 and (s2[:4] <= str(y) if s2.endswith("-01-01") else s2[:7] <= f"{y+1}-02") and
               ((e2 or "")[:7] >= f"{y+1}-03" or ((e2 or "").endswith("-01-01") and e2[:4] == str(y + 1)) or not (e2 or "")[:4].isdigit())
               for tq, s2, e2, *_ in S.get(m.q, []))
for m in M.values():
    for i, st, en, ap in m.spells:
        if not st or i not in m.c or (0 < m.apps.get(i, 0) < 5) or m.sat.get(i): continue
        year_only = st.endswith("-01-01")
        for y, c in title.items():
            if c != i: continue
            into = st[:4] <= str(y) if year_only else st[:7] <= f"{y+1}-01"
            still = not en or en[:7] >= f"{y+1}-04" or (en.endswith("-01-01") and en[:4] == str(y + 1))
            if into and still and not away(m, i, st, y): titles_[m.q].add(i); m.c["epl"] = max(m.c.get("epl", 0), 3 if m.apps.get(i, 0) >= 25 else 1)
# Where our own ratings table (sofifa_players: positions.txt, keeper / defender / midfielder / forward, any with a
# third of his editions) knows a man, his position there counts too. Wikidata alone had Pedri as a "centre-half".
by_last = collections.defaultdict(list)
for m in M.values():
    if m.f >= 1 and m.b:
        for n in {fold(x).replace("-", " ") for x in (m.n, m.l or m.n)}: by_last[n.split()[-1]].append((n, m))
placed = 0
for l in open(f"{HERE}/positions.txt"):
    n, b, g = l.rstrip("\n").split("|"); w = fold(n).replace("-", " ").split(); b = int(b)
    if not w or not g: continue
    same = {m.q: m for x, m in by_last[w[-1]] if b - 2 <= m.b <= b and (x == " ".join(w) or len(w) > 1 and len(w[0].rstrip(".")) == 1 and x[0] == w[0][0])}
    if len(same) != 1: continue
    m = [*same.values()][0]; new = {{"G": "GK", "D": "DF", "M": "MF", "F": "FW"}[x] for x in g}
    if not ("GK" in new) ^ ("GK" in m.pos) or not m.pos: placed += bool(new - m.pos); m.pos |= new
# namesakes and split careers the match above leaves alone
HAND = {"Neymar": "FW", "Ronaldinho": "MF", "Adama Traoré": "FW", "Douglas Costa": "FW", "Andrej Kramarić": "MF", "João Pedro": "FW", "Estêvão": "FW", "Gabri Veiga": "MF", "Rodrigo Taddei": "FW", "Edu": "MF", "Álex Baena": "MF", "Pio Esposito": "FW"}
for n, g in HAND.items(): max((m for m in M.values() if m.n == n), key=lambda m: m.f).pos.add(g)
print("positions added from our ratings:", placed)
BIG6 = "ars che liv mci mun tot".split()
for m in M.values():
    n6 = [i for i in BIG6 if i in m.c]
    if len(n6) >= 3: m.c["bs3"] = 3
    if "Lpl" not in m.c: m.c["nop"] = 3
    for p in m.pos or ({"DF", "MF"} if "Q1109563" in P[m.q].get("pos", []) else ()): m.c[p] = 3
    if m.h and m.h >= 193: m.c["tal"] = 3
    if m.h and 140 < m.h <= 171: m.c["sml"] = 3
for i, (_, ls) in CITY.items():
    for l in ls:
        for q in BORN.get(l, []):
            m = M.get(q)
            if m: m.c[i] = 3

# the questions that came from our own tic-tac-toe boards, then the boards themselves
import more, classics
done, missing, moved = more.run(globals()); print("new questions:", "; ".join(done)); print("  no player for:", dict(missing)); print("  found by name and age:", moved)
num_of = {c[0]: k for k, c in enumerate(cond)}
assert len(num_of) == len(cond) < 1024

# ---------------------------------------------------------------- out
PIN = json.load(open(f"{HERE}/fame_fixes.json"))
fixed = 0
for m in M.values():
    if m.n in PIN and (PIN[m.n][1] is None or PIN[m.n][1] == m.b): m.f = PIN[m.n][0]; fixed += 1
print("fame fixed by hand:", fixed, "of", len(PIN))
def fame(f): return max(0, min(63, round(4.1 * math.log2(f + 1))))
def aliases(m):
    """the other names people type: Chicharito, Kun, Gazza … never the long birth name"""
    base = set(re.split(r"[ \-]", fold(m.n))); out = []
    for a in [m.l or "", *m.al]:
        a = fold(a); t = a.split()
        if not a or a == fold(m.n) or len(t) > 3 or len(a) > 24 or not re.fullmatch(r"[a-z' \-.]+", a): continue
        at = set(re.split(r"[ \-]", a))
        if at <= base or base <= at: continue
        if any(a in o or o in a for o in out): continue
        out.append(a)
    return out[:3]
keep_kinds = {c[0] for c in cond}
def line(m, al):
    codes = "".join(B64[(v := num_of[i] * 4 + s) >> 6] + B64[v & 63] for i, s in sorted(m.c.items(), key=lambda x: num_of[x[0]]) if i != "nop")
    b = "--" if not m.b or m.b < 1850 else B64[(m.b - 1850) >> 6] + B64[(m.b - 1850) & 63]
    a = ",".join(dict.fromkeys((aliases(m) if al else []) + [x for x in getattr(m, "also", []) if x not in fold(m.n)]))
    return f"{m.n}\t{b}{B64[max(1, fame(m.f)) if getattr(m, "keep", False) else fame(m.f)]}{codes}" + (f"\t{a}" if a else "")
def real(m): return any(i.islower() and i in num_of and cond[num_of[i]][1] == "club" or cond[num_of[i]][1] in ("nation", "list") and i != "nop" for i in m.c)
for m in M.values(): m.titles = titles_[m.q]; m.keep = False
extra = {}
classics.run(globals())
men = [m for m in M.values() if real(m) or m.keep]
core = sorted((m for m in men if m.f >= 14), key=lambda m: (-m.f, m.q)); deep = sorted((m for m in men if m.f < 14 and (m.f >= 2 or m.keep)), key=lambda m: (-m.f, m.q))
os.makedirs(f"{ROOT}/public/unsaveable", exist_ok=True); os.makedirs(f"{ROOT}/lib/unsaveable", exist_ok=True)
open(f"{ROOT}/public/unsaveable/players.txt", "w").write("\n".join(line(m, m.f >= 40) for m in core))
open(f"{ROOT}/public/unsaveable/deep.txt", "w").write("\n".join([line(m, False) for m in deep] + [f"{n}\t{B64[(b - 1850) >> 6]}{B64[(b - 1850) & 63]}F" for n, b in extra.items()]))
# The whole question, for the box under the grid, wherever the two short lines on the label could be read two ways.
# (Harry, 31 Dec 2026: "100+ caps" beside Barcelona read as 100 games for Barcelona. "Just make sure the context of the questions is perfect.")
SAY = {"cap": "Won 100+ caps for his country", "ucl": "Won the Champions League or European Cup", "uel": "Won the Europa League or UEFA Cup", "gby": "Won the Golden Boy (best under-21 in Europe)", "f1h": "On Pelé's FIFA 100 list of the greatest",
 "ets": "Top scorer in England's top league, any season", "uts": "Champions League top scorer, any season", "pic": "La Liga top scorer, any season", "sat": "Serie A top scorer, any season", "but": "Bundesliga top scorer, any season", "ptt": "Liga Portugal top scorer, any season", "l1t": "Ligue 1 top scorer, any season",
 "pmg": "Managed a Premier League club", "nop": "Never played in the Premier League", "bs3": "Played for 3+ of Arsenal, Chelsea, Liverpool, Man City, Man United, Spurs", "b10": "Finished in the Ballon d'Or top 10", "epl": "Won the Premier League (since 1992)",
 "Lne": "Played in the Dutch Eredivisie", "Ltu": "Played in the Turkish Süper Lig", "GK": "Is a goalkeeper", "DF": "Is a defender", "MF": "Is a midfielder", "FW": "Is a forward",
 "tal": "Is 6ft 4in or taller", "sml": "Is 5ft 7in or shorter", "one": "Known by one name, like Pelé", "hyp": "Has a hyphen in his name", "ini": "First and last name start with the same letter", "cBUE": "Born in Buenos Aires, city or province", "cSAO": "Born in São Paulo, the city", "cRIO": "Born in Rio de Janeiro, the city",
 "clf": "Played in a Champions League final (since 1993)", "cfs": "Scored in a Champions League final (since 1993)", "elf": "Played in a Europa League final (since 2010)", "pgb": "Won the Premier League Golden Boot (top scorer)", "ggl": "Won the Premier League Golden Glove (most clean sheets)",
 "pom": "Premier League Player of the Month", "ppy": "Voted Player of the Year by England's players (PFA)", "pyy": "Voted Young Player of the Year by England's players (PFA)", "say": "Serie A Footballer of the Year", "g1h": "Scored 100+ Premier League goals", "tra": "One of the 50 dearest transfers ever",
 **{f"w{y%100:02d}": f"In a squad at the {y} World Cup" for y in range(1990, 2027, 4)}, **{f"e{y%100:02d}": f"In a squad at Euro {y}" for y in range(1996, 2025, 4)}}
if os.environ.get("AUDIT"):
    top = sorted((m for m in M.values() if real(m)), key=lambda m: -m.f)
    print("AUDIT no position, well known:", [(m.n, m.b) for m in top[:4000] if not m.pos and not m.c.get("DF")])
    print("AUDIT 100+ caps by Wikidata, not on the list:", [(m.n, m.b, i, m.apps[i]) for m in top for i in m.apps if i.isupper() and len(i) == 3 and m.apps[i] >= 100 and "cap" not in m.c])
    print("AUDIT on the list, well short by Wikidata:", [(m.n, m.b, max([m.apps.get(i, 0) for i in m.apps if i.isupper()] or [0])) for m in top if "cap" in m.c and max([m.apps.get(i, 0) for i in m.apps if i.isupper()] or [0]) < 90][:60])
if os.environ.get("AUDIT"): print("AUDIT champions", len([1 for m in M.values() if "epl" in m.c]), sorted((-round(m.f), m.n, sorted(titles_[m.q])) for m in M.values() if "epl" in m.c))
lost = set(SAY) - {c[0] for c in cond}
if lost: raise SystemExit(f"SAY has questions that do not exist: {lost}")
for c in cond:
    if c[0] in SAY: c += [""] * (6 - len(c)) + [SAY[c[0]]]
json.dump(cond, open(f"{ROOT}/lib/unsaveable/conditions.json", "w"), ensure_ascii=False, separators=(",", ":"))
import gzip
for f in ("players", "deep"):
    b = open(f"{ROOT}/public/unsaveable/{f}.txt", "rb").read(); print(f, b.count(b"\n") + 1, "players", len(b) // 1024, "KB,", len(gzip.compress(b, 9)) // 1024, "KB sent")
print(len(cond), "conditions")

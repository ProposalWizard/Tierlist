"""Unsaveable: the questions that came out of our own tic-tac-toe boards, turned into full questions.

build.py calls run() after its own. Every list here is the whole list from one Wikipedia page
(fetch_more.py): who played in every final, who scored in them, who was top scorer, who won the award.
A page that does not read cleanly stops the build: half a list would call a right answer wrong.
New questions go at the END of the list, because the player file stores a question by its number.
"""
import os, re, collections
DRAFT = bool(os.environ.get("DRAFT"))     # to try it out before every page is here
FLAG = r"\{\{(?:flagicon|flagathlete|flagg|fbicon|flag icon|flagdeco)"
SPOT = re.compile(r"^\|\s*(?:align=\S+\s*\|)?\s*'*(?:\{\{abbr\|)?(?:GK|RB|LB|CB|SW|RWB|LWB|DF|FB|MF|CM|DM|AM|RM|LM|CF|FW|SS|RW|LW|ST|HB|RH|LH|CH|IF|IR|IL|OR|OL|WB|LF|RF|WH|OF|CHF|CDM|CAM|RCB|LCB|RCM|LCM)\b")
LINK = re.compile(r"\[\[([^\]|#]+)(?:\|([^\]]*))?\]\]")
YEAR = re.compile(r"((?:19|20)\d\d)[–-](\d\d(?:\d\d)?)")

# page titles that moved, or that our players know by another name
MOVED = {"Andrew Robertson": "Andy Robertson", "Jamie Bynoe-Gittens": "Jamie Gittens", "Amad (footballer)": "Amad Diallo", "Antonio Núñez Tena": "Antonio Núñez", "Alberto Junior Rodríguez": "Alberto Rodríguez", "Paulo César Rocha Rosa": "Paulo César", "Mateus Fernandes": "Mateus Fernandes (footballer)", "Alisson": "Alisson Becker", "Wesley Fofana": "Wesley Fofana (footballer)", "Antony": "Antony (footballer, born 2000)"}

def names(line):
    """page titles named in a line, whether [[linked]] or {{sortname|First|Last|page}}"""
    out = []
    for m in re.finditer(r"\{\{sortname\|([^{}]*)\}\}", line, re.I):
        p = [x.strip() for x in m.group(1).split("|")]; q = [x for x in p if "=" not in x]
        dab = next((x[4:] for x in p if x.startswith("dab=")), "")
        out.append(q[2] if len(q) > 2 and q[2] else " ".join(x for x in q[:2] if x) + (f" ({dab})" if dab else ""))
    return out + [m.group(1).strip() for m in LINK.finditer(line) if ":" not in m.group(1)]

def lineup(s):
    """who started, who came on, who sat: page titles"""
    start, on, sat, bench = [], [], [], False
    for l in s.split("\n"):
        low = l.lower()
        if re.match(r"\s*\{\|", l) or "'''manager" in low or "'''head coach" in low or "'''coach" in low: bench = False
        if "'''substitut" in low or "'''reserve" in low: bench = True
        if not SPOT.match(l) or not (n := names(re.sub(r"<ref.*?(?:/>|</ref>)", "", l))): continue
        if re.search(r"\{\{\s*subon", low): on.append(n[0])
        elif bench: sat.append(n[0])
        else: start.append(n[0])
    return start, on, sat

def scorers(s):
    out = []
    for m in re.finditer(r"\|\s*goals[12]\s*=(.*?)(?=\n\s*\|\s*\w+\s*=|\n\}\})", s, re.S):
        for l in re.split(r"\n|<br ?/?>", m.group(1)):
            n = names(l); g = re.search(r"\{\{goal\|(.*?)\}\}|\s(\d[\d+]*)'", l)
            if not n or not g: continue
            times = [x for x in re.split(r"\|(?=\d)", g.group(1) or g.group(2))]
            if all("o.g" in x for x in times): continue
            out.append(n[0])
    return out

def table(s, known):
    """(first year of the season, page title) for every winner: the season is in his row, or in the last row that had one"""
    m = re.search(r"\n==\s*(?:List of winners|Winners|Top scorers by season)\s*==\s*\n(.*?)(?=\n==[^=])", s, re.S)
    if not m: raise SystemExit("no winners table")
    out, year, empty = [], 0, []; body = m.group(1); body = body[body.index("{|"):]
    for row in re.split(r"\n\|-", re.sub(r"<ref[^>/]*?/>|<ref.*?</ref>|\{\{refn.*?\}\}", "", body, flags=re.S))[1:]:
        n = names(row); y = YEAR.search(row) or re.search(r"\b((?:19|20)\d\d)\b", row)
        if y: year = int(y.group(1))
        men = [x for x in n if known(x)]
        if not men and n: empty.append((year, n))
        out += [(year, x) for x in dict.fromkeys(men)]
    return out, empty

def run(G):
    M, P, man, add, fold = G["M"], G["P"], G["man"], G["add"], G["fold"]
    W = os.path.join(G["RAW"], "wiki"); read = lambda t: open(f"{W}/{t}.txt").read()
    page = {p["t"]: q for q, p in P.items() if p.get("t")}; loose = collections.defaultdict(list)
    for m in M.values():
        m.tags, m.wcf, m.top = set(), set(), collections.defaultdict(list); m.t = P[m.q].get("t") or m.n
        for n in {m.n, m.l or m.n, *m.al}: loose[fold(n)].append(m)
    miss = collections.defaultdict(list)
    moved = []
    def near(t, year):
        l = [m for m in loose.get(fold(re.sub(r" \([^()]*\)$", "", t.strip())), []) if m.b and year - 40 <= m.b <= year - 16]
        born = re.search(r"born [^()]*((?:19|20)\d\d)\)", t)     # the title says which one: nobody else will do
        if born: l = [m for m in l if m.b == int(born.group(1))]
        return max(l, key=lambda m: m.f) if l else None
    def find(t, year, what):
        t = t.replace("_", " ").strip(); t = MOVED.get(t, t); q = page.get(t) or page.get(t[0].upper() + t[1:])
        m = man(q) if q else None
        if m and not hasattr(m, "tags"): m.tags, m.wcf, m.top, m.t = set(), set(), collections.defaultdict(list), t
        if m: return m
        m = near(t, year)
        if m: moved.append((t, m.n, m.b)); return m
        miss[what].append(t)
    pages = [f[:-4] for f in os.listdir(W)]
    def finals(like, played, scored, need):
        n = 0
        for t in sorted(x for x in pages if re.fullmatch(like, x)):
            y = int(re.search(r"\d{4}", t).group()); s = read(t); a, b, c = lineup(s)
            want = 44 if t == "UEFA Euro 1968 final" else 22     # played twice
            if len(a) != want: raise SystemExit(f"{t}: {len(a)} starters read, {want} wanted")
            n += 1
            for x in a + b:
                if m := find(x, y, t): m.c[played] = 3; m.tags.add(f"{played}{y}"); played == "wcf" and m.wcf.add(y)
            for x in c:
                if m := find(x, y, t): m.tags.add(f"{played}{y}bench")
            for x in scorers(s) if scored else []:
                if m := find(x, y, t): m.c[scored] = 3; m.tags.add(f"{scored}{y}")
        if n < need and not DRAFT: raise SystemExit(f"{played}: {n} finals, {need} wanted")
        done.append(f"{played} {n} finals")
    def award(i, title, need, since=0):
        got, empty = table(read(title), lambda t: page.get(t) or page.get(t[0].upper() + t[1:])); got = [(y, x) for y, x in got if y >= since]
        for y, n in empty:      # his page has moved: go by his name and age, and leave out rows that name nobody
            l = [m for x in n if not YEAR.search(x) for m in [near(x, y)] if m]
            if l and y >= since: got.append((y, l[0]))
            elif y >= since: miss[title].append((y, n[:3]))
        if len(got) < need and not DRAFT: raise SystemExit(f"{title}: only {len(got)} winners read")
        for y, x in got:
            if m := x if hasattr(x, "tags") else find(x, y, title): m.c[i] = 3; m.top[i].append(y)
        done.append(f"{i} {len(got)} wins")
    done = []
    add("wcf", "list", "played in a", "World Cup final", "never played in a World Cup final"); add("wfs", "list", "scored in a", "World Cup final", "never scored in a World Cup final")
    finals(r"\d{4} FIFA World Cup final", "wcf", "wfs", 22)
    add("clf", "list", "played in a", "Champions League final", "hasn't played in a Champions League final since 1993"); add("cfs", "list", "scored in a", "Champions League final", "hasn't scored in a Champions League final since 1993")
    finals(r"\d{4} UEFA Champions League final", "clf", "cfs", 34)
    add("euf", "list", "played in a", "Euros final", "never played in a Euros final")
    finals(r"(UEFA Euro \d{4}|\d{4} European Nations' Cup) final", "euf", None, 17)
    add("elf", "list", "played in a", "Europa League final", "hasn't played in a Europa League final since 2010")
    finals(r"\d{4} UEFA Europa League final", "elf", None, 17)
    add("nlf", "list", "played in a", "Nations League final", "never played in a Nations League final")
    finals(r"\d{4} UEFA Nations League final", "nlf", None, 4)
    # one famous night each: only the boards that ask for them use these
    for t, i in (("Brazil v Germany (2014 FIFA World Cup)", "s71"), ("FC Barcelona 2–8 FC Bayern Munich", "s82"), ("FC Barcelona 6–1 Paris Saint-Germain FC", "s61")):
        for x in scorers(read(t)):
            if m := find(x, 2016, t): m.tags.add(i)
    add("pgb", "list", "won the Premier League", "Golden Boot", "never won the Premier League Golden Boot"); award("pgb", "Premier League Golden Boot", 34, 1992)
    add("pom", "list", "Premier League", "Player of the Month", "was never Premier League Player of the Month"); award("pom", "Premier League Player of the Month", 260)
    add("ggl", "list", "won the Premier League", "Golden Glove", "never won the Premier League Golden Glove"); award("ggl", "Premier League Golden Glove", 20)
    add("ppy", "list", "players' vote:", "Player of the Year", "was never the PFA Player of the Year"); award("ppy", "PFA Players' Player of the Year", 50)
    add("pyy", "list", "players' vote:", "Young Player of the Year", "was never the PFA Young Player of the Year"); award("pyy", "PFA Young Player of the Year", 50)
    add("say", "list", "Serie A", "Footballer of the Year", "was never Serie A Footballer of the Year"); award("say", "Serie A Footballer of the Year", 25)
    add("sat", "list", "top scorer in", "Serie A", "was never Serie A's top scorer"); award("sat", "Capocannoniere", 95, 1929)
    add("but", "list", "top scorer in the", "Bundesliga", "was never the Bundesliga's top scorer"); award("but", "Torjägerkanone", 60, 1963)
    add("ptt", "list", "top scorer in", "Liga Portugal", "was never Liga Portugal's top scorer"); award("ptt", "Bola de Prata (Portugal)", 70, 1934)
    add("l1t", "list", "top scorer in", "Ligue 1", "was never Ligue 1's top scorer"); award("l1t", "List of Ligue 1 top scorers", 80, 1932)
    # everybody in one table: the 100 club and the 50 dearest transfers
    add("g1h", "list", "scored", "100 Premier League goals", "never reached 100 Premier League goals"); add("tra", "list", "one of the", "50 dearest transfers", "isn't one of the 50 dearest transfers")
    for i, t, lo, hi in (("g1h", "List of footballers with 100 or more Premier League goals", 30, 45), ("tra", "List of most expensive association football transfers", 40, 50)):
        s = read(t); s = s[s.index("wikitable sortable"):]; s = s[:s.index("\n|}")]; men = set()
        for l in re.sub(r"<ref[^>/]*?/>|<ref.*?</ref>", "", s, flags=re.S).split("\n"):
            if not re.search(r"\{\{flagicon", l): continue
            for x in names(l)[:1]:
                if m := find(x, 2015, t): m.c[i] = 3; men.add(m.n)
        if not lo <= len(men) <= hi: raise SystemExit(f"{t}: {len(men)} players read")
        done.append(f"{i} {len(men)} players")
    return done, miss, moved

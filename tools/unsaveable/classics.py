"""Unsaveable: our own tic-tac-toe boards (ttt/boards.json, the team's questions and answers) made playable.

build.py calls run() last. It writes public/unsaveable/classics.json: the wording of every heading and, for
each square, everybody who counts. That is the team's own list, plus anyone our facts say fits when
every part of the square is a fact we hold, so a right answer is not called wrong.
"""
import json, os, re, collections
HERE = os.path.dirname(os.path.abspath(__file__))
B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"

def key(name, born):
    """the same five letters as playerKey() in lib/unsaveable/data.ts"""
    i32 = lambda x: (x & 0xffffffff) - (1 << 32) if x & 0x80000000 else x & 0xffffffff
    h, g = 2166136261 ^ born, 5381
    for c in (ord(x) for x in name):
        h = ((h ^ c) * 16777619) & 0xffffffff; g = i32(g * 33 + c)
    v = (h ^ ((g << 7) & 0xffffffff) ^ ((g & 0xffffffff) >> 9)) & 0xffffffff
    return "".join(B64[(v >> s) & 63] for s in (0, 6, 12, 18, 24))

EUROPE_CIT = {"ITA": "Q38", "FRA": "Q142", "ENG": "Q145 Q21", "BEL": "Q31", "NED": "Q55 Q29999", "COL": "Q739", "BRA": "Q155", "ESP": "Q29", "MAR": "Q1028"}
ASIA = "JPN KOR IRN AUS".split()
UCL20 = {2020: "bay", 2021: "che", 2022: "rma", 2023: "mci", 2024: "rma", 2025: "psg", 2026: "psg"}
FRENCH = "psg mar lyo mon lil nic ren gbx ste".split()

def rules(G):
    P = G["P"]
    # famous nights: a tag from more.py (finals carry their year)
    NIGHT = {"s71": ["s71"], "s82": ["s82"], "s61": ["s61"], "f16": ["euf2016"], "c23": ["clf2023"], "s20": ["cfs2020"], "q20": ["euf2020", "euf2020bench"], "c21": ["clf2021", "clf2021bench"]}
    has = lambda m, x: any(t in m.tags for t in NIGHT[x]) if x in NIGHT else x in m.c
    c = lambda *i: lambda m: all(has(m, x) for x in i)
    any_ = lambda *i: lambda m: any(x in m.c for x in i)
    def nat(m):
        caps = {x for x in m.c if x.isupper() and len(x) == 3}
        if caps: return caps
        cit = set(P.get(m.q, {}).get("cit", []) + P.get(m.q, {}).get("spc", []))
        return {k for k, v in EUROPE_CIT.items() if cit & set(v.split())} or ({"?"} if cit else set())
    is_ = lambda *n: lambda m: bool(nat(m) & set(n))
    not_ = lambda *n: lambda m: bool(nat(m)) and not nat(m) & set(n)
    games = lambda club, n: lambda m: m.apps.get(club, 0) >= n
    # at the club at some time from that day on: only spells with a start or an end written down
    since = lambda club, day: lambda m: club in m.c and any(i == club and (en[:7] >= day if en else bool(st)) for i, st, en, ap in m.spells)
    at = lambda clubs, day: lambda m: any(i in clubs and st and st[:7] <= day and (en[:7] >= day if en else st[:4] >= str(int(day[:4]) - 8)) for i, st, en, ap in m.spells)
    both = lambda *f: lambda m: all(x(m) for x in f)
    either = lambda *f: lambda m: any(x(m) for x in f)
    ucl20 = lambda m: "ucl" in m.c and any(at([k], f"{y}-04")(m) and m.apps.get(k, 0) >= 5 for y, k in UCL20.items())
    epl_not_city = lambda m: bool(m.titles - {"mci"})
    # heading: a full question's own id, or what decides it; None = only the team's list can say)
    H = {
     "Played for Ajax": "aja", "Played for Barcelona": "bar", "Played for PSG": "psg", "Played for Spurs": "tot", "Played for Arsenal": "ars", "Played for Schalke 04": "s04", "Played for Southampton": "sou", "Played for RB Leipzig": "rbl", "Played for LOSC Lille": "lil",
     "Played for Benfica": "ben", "Played for Fenerbache": "fen", "Played for Manchester United": "mun", "Played in La Liga": "Lll", "Played for Inter": "int", "Played for Juventus": "juv", "Played for Chelsea": "che", "Played for Aston Villa": "avl", "Played for Galatasaray": "gal", "Played for Porto": "fcp", "Played for Brazil": "BRA", "Played for Wolves": "wol", "Played for Everton": "eve", "Played for Atletico Madrid": "atm",
     "Arsenal F.C.": "ars", "Borussia Dortmund": "dor", "Chelsea F.C.": "che", "Real Madrid Club de Fútbol": "rma", "Liverpool F.C.": "liv", "Inter Milan": "int", "Goalkeeper": "GK", "Won the Ballon D'or": "bdo", "Won the World Cup": "wc", "Won the Golden Boy award - Best U21 Player": "gby", "Played for Roma": "rom", "Played for Bayern Munich": "bay",
     "Premier League 100 Club": "g1h", "Played in a Nations League Final": "nlf",
     "Got an Assist in Bayern 8-2 Barcelona": None,
     "Scored in Bayern 8-2 Barcelona": c("s82"), "Scored in Barcelona 6-1 PSG": c("s61"), "Players who Scored in Germany 7-1 Brazil": c("s71"),
     "Part of Bayern Munich's 2022/23 First Team Squad": None,
     "Won the Premier League with Liverpool": (lambda m: "liv" in m.titles),
     "Played for AC Milan + Not Italian": (both(c("acm"), not_("ITA"))),
     "Played for Newcastle between 2012/13 - Present": since("new", "2012-09"),
     "In the 2020/21 UCL Final Squad for Chelsea": c("c21", "che"),
     "Bayern Munich Forwards in the 2022/23 season": None, "Inter Milan Forwards in the 2022/23 Season": None,
     "2022/23 Premier League Club's Top Scorer/s in the League": None, "Scored Under 10 League Goals in the 2022/23 Season": None,
     "Not European": None, "Played for 2+ Clubs in the Premier League": None,
     "Scored a Goal in a World Cup Final Win": c("wfs", "wc"), "Won Serie A Footballer of the Year": c("say"),
     "Won the Premier League with a Club Other than Manchester City": epl_not_city,
     "Played for Multiple Clubs in 1 Country": None, "Played in the EFL Championship": None, "Top 25 Most Expensive Transfers Ever": None,
     "Played for Manchester City This Season": None, "Played for Al Hilal This Season": None,
     "Scored 3+ Goals vs Manchester United": None, "Scored 9+ Goals vs Arsenal in this Millennium": None, "Scored 4+ Goals in 1 UCL Match vs A Club From the Top 5 Leagues": None,
     "Won the UCL with a Club Other than Chelsea": None,
     "Played in a World Cup Final whilst Playing for Bayern Munich": (lambda m: any(at(["bay"], f"{y-1}-12")(m) for y in m.wcf)),
     "Ligue 1 Top Scorer in a Season between 2007/08 - Present": (lambda m: any(y >= 2007 for y in m.top.get("l1t", []))),
     "Liga Portugal Top Scorer between 2010/11 - Present": (lambda m: any(y >= 2010 for y in m.top.get("ptt", []))),
     "Played in the Euro 2016 Final": c("f16"), "Played in the 2022/23 UCL Final": c("c23"), "In the Squad for the Euro 2020 Final": c("q20"),
     "Scored 7+ League Goals in the 2017-18 Premier League Season": None, "Scored 13+ League Goals in the 2020-21 Serie A Season": None,
     "Won La Liga": None, "Played for Crystal Palace between 2015/16 - Present": since("cry", "2015-09"),
     "Bought Directly from Leicester Since they Won the Prem": None, "7+ Goal Contributions in the UCL": None, "Played in a UEL Final": c("elf"),
     "Won Serie A in the last 7 Seasons": None, "Currently Play in the MLS": None,
     "Attackers ever named in AFCON Team of the Tournament + Never Played for Liverpool": None, "Colombian": is_("COL"), "Brazilian": is_("BRA"),
     "Owned by Atletico Madrid": None, "Won Premier League POTM between 2008 - Present": (lambda m: any(y >= 2008 for y in m.top.get("pom", []))),
     "Played for Nigeria, Morocco, Senegal, or Cameroon": any_("NGA", "MAR", "SEN", "CMR"), "22 Goal Contributions in a Serie A Season between 2016/17 - Present": None,
     "Played for Bayern between 2011 - Present": since("bay", "2011-09"), "Appeared in 55+ Matches for Napoli": games("nap", 55),
     "Part of the Brazil 2018 World Cup Squad": c("BRA", "w18"), "World Cup Winner with France": c("FRA", "wc"), "Played 20+ Matches for West Ham": games("whu", 20),
     "Played for a French Club during the 2018 World Cup": (both(c("w18"), at(FRENCH, "2018-06"))),
     "Won the 2022 World Cup": c("wc", "w22", "ARG"), "Played for Only 1 Club in the Premier League": None, "Not English": not_("ENG"),
     "Top 4 Most Expensive Player Sales by Leipzig, Arsenal, or Atletico": None, "Won the UCL in the Past 7 Seasons": ucl20,
     # the rules only one square has
     "Won the Premier League Golden Boot": "pgb", "Won the UCL": "ucl", "Played for LOSC Lille in 2019": (either(at(["lil"], "2019-03"), at(["lil"], "2019-10"))), "Not French": not_("FRA"),
     "Club Finished in the Top Half in 2022/23 Season": None, "Won a World Cup Final Penalty Shoot-out": (lambda m: "wc" in m.c and any(y in m.wcf and n in m.c for y, n in ((1994, "BRA"), (2006, "ITA"), (2022, "ARG")))),
     "Never played in the EFL Championship": None, "Won World Cup Goal of the Tournament": None,
     "Transferred from Manchester United to a La Liga Club between 2022/23 - Present": None, "Scored 30 Goals for a Club Other than Bayern Munich": None, "Scored 15+ Goals for Liverpool": (lambda m: "liv" in m.c and m.goals.get("liv", 0) >= 15),
     "Scored in the 2019/20 UCL Final": c("s20"), "Made 2+ England Caps while at Crystal Palace": None, "Italian": is_("ITA"), "Played in a UCL Final": "clf",
     "Asian + Played in the Premier League": (both(any_(*ASIA), c("Lpl"))), "Won 1 of the Last 3 AFCON Tournaments": None, "Scored at a World Cup": None, "Have Played in the MLS": "Lml",
     "Did Not Win Serie A + Won Automatic Promotion from the EFL Championship": None, "Moroccan": is_("MAR"), "Played 40+ Matches for Everton": games("eve", 40),
     "Played for Napoli in the Last 10 Years": since("nap", "2016-09"), "Won the Bundesliga": None, "Won the Euros with France": c("FRA", "eur"), "Played in the Premier League": "Lpl",
     "Scored 3+ Goals in 2022/23 Europa Conference League Campaign": None, "Spanish": is_("ESP"), "French or Dutch": is_("FRA", "NED"),
     "Never Played for Manchester City or Chelsea": (lambda m: not {"mci", "che"} & set(m.c)), "Played in La Liga + Premier League": c("Lll", "Lpl"),
     "Played for more than 1 club in the Premier League + Not Belgian": None, "Played for Borussia Dortmund": "dor",
    }
    return H, c
# the words: (small line on the label, up to 13 letters; big line; the whole sentence, said when the square is picked)
WORDS = {
 "Got an Assist in Bayern 8-2 Barcelona": ("made a goal in", "Barça 2-8 Bayern", "Set up a goal in Barcelona 2-8 Bayern Munich"), "Scored in Bayern 8-2 Barcelona": ("scored in", "Barça 2-8 Bayern", "Scored in Barcelona 2-8 Bayern Munich"), "Scored in Barcelona 6-1 PSG": ("scored in", "Barça 6-1 PSG", "Scored in Barcelona 6-1 PSG"), "Players who Scored in Germany 7-1 Brazil": ("scored in", "Brazil 1-7 Germany", "Scored in Brazil 1-7 Germany"),
 "Part of Bayern Munich's 2022/23 First Team Squad": ("2022/23 squad", "Bayern Munich", "In Bayern Munich's 2022/23 squad"), "Won the Premier League with Liverpool": ("won league at", "Liverpool", "Won the Premier League with Liverpool"), "Played for AC Milan + Not Italian": ("not Italian", "AC Milan", "Played for AC Milan, not Italian"),
 "Played for Newcastle between 2012/13 - Present": ("since 2012", "Newcastle", "Played for Newcastle since 2012/13"), "In the 2020/21 UCL Final Squad for Chelsea": ("Chelsea squad", "2021 final", "In Chelsea's squad for the 2021 Champions League final"),
 "Bayern Munich Forwards in the 2022/23 season": ("2022/23 forward", "Bayern Munich", "Bayern Munich forward in 2022/23"), "Inter Milan Forwards in the 2022/23 Season": ("2022/23 forward", "Inter", "Inter forward in 2022/23"), "2022/23 Premier League Club's Top Scorer/s in the League": ("2022/23", "His club's top scorer", "His Premier League club's top scorer in 2022/23"),
 "Scored Under 10 League Goals in the 2022/23 Season": ("in 2022/23", "Under 10 league goals", "Under 10 league goals in 2022/23"), "Not European": ("he is", "Not European", "He is not European"), "Played for 2+ Clubs in the Premier League": ("Premier League", "2+ clubs", "Played for 2+ Premier League clubs"),
 "Scored a Goal in a World Cup Final Win": ("scored and won", "World Cup final", "Scored in a World Cup final and won it"), "Won Serie A Footballer of the Year": ("Serie A", "Footballer of the Year", "Serie A Footballer of the Year"), "Won the Premier League with a Club Other than Manchester City": ("not with City", "Premier League winner", "Won the Premier League, not with Man City"),
 "Played for Multiple Clubs in 1 Country": ("one country", "2+ clubs", "Played for 2+ clubs in one country"), "Played in the EFL Championship": ("played in the", "Championship", "Played in the Championship"), "Top 25 Most Expensive Transfers Ever": ("one of the", "25 dearest transfers", "One of the 25 dearest transfers ever"), "Played for Manchester City This Season": ("in 2025/26", "Man City", "Played for Man City in 2025/26"), "Played for Al Hilal This Season": ("in 2025/26", "Al Hilal", "Played for Al Hilal in 2025/26"),
 "Scored 3+ Goals vs Manchester United": ("3+ goals v", "Man United", "Scored 3+ goals against Man United in his career"), "Scored 9+ Goals vs Arsenal in this Millennium": ("9+ goals v", "Arsenal", "9+ goals against Arsenal since 2000"), "Scored 4+ Goals in 1 UCL Match vs A Club From the Top 5 Leagues": ("one match", "4+ Champions League goals", "4+ goals in one Champions League match, against a top five league club"), "Won the UCL with a Club Other than Chelsea": ("not Chelsea", "Champions League winner", "Won the Champions League, not with Chelsea"),
 "Played in a World Cup Final whilst Playing for Bayern Munich": ("at Bayern", "World Cup final", "Played in a World Cup final while at Bayern Munich"), "Ligue 1 Top Scorer in a Season between 2007/08 - Present": ("since 2008", "Ligue 1 top scorer", "Ligue 1 top scorer since 2007/08"), "Liga Portugal Top Scorer between 2010/11 - Present": ("since 2011", "Liga Portugal top scorer", "Liga Portugal top scorer since 2010/11"),
 "Played in the Euro 2016 Final": ("played in the", "Euro 2016 final", "Played in the Euro 2016 final"), "Played in the 2022/23 UCL Final": ("City v Inter", "2023 final", "Played in the 2023 Champions League final"), "In the Squad for the Euro 2020 Final": ("in the squad", "Euro 2020 final", "In the squad for the Euro 2020 final"), "Scored 7+ League Goals in the 2017-18 Premier League Season": ("2017/18", "7+ Premier League goals", "7+ Premier League goals in 2017/18"), "Scored 13+ League Goals in the 2020-21 Serie A Season": ("2020/21", "13+ Serie A goals", "13+ Serie A goals in 2020/21"),
 "Won La Liga": ("won", "La Liga", "Won La Liga"), "Played for Crystal Palace between 2015/16 - Present": ("since 2015", "Crystal Palace", "Played for Crystal Palace since 2015/16"), "Bought Directly from Leicester Since they Won the Prem": ("since 2016", "Bought from Leicester", "Bought from Leicester since they won the league"), "7+ Goal Contributions in the UCL": ("7+ goals, assists", "Champions League", "7+ goals and assists in total in the Champions League"), "Played in a UEL Final": ("played in a", "Europa League final", "Played in a Europa League final"), "Won Serie A in the last 7 Seasons": ("since 2020", "Serie A winner", "Won Serie A since 2020"),
 "Currently Play in the MLS": ("in 2026", "MLS", "Played in MLS in 2026"), "Attackers ever named in AFCON Team of the Tournament + Never Played for Liverpool": ("not Liverpool", "AFCON best XI forward", "Forward in an AFCON team of the tournament, never at Liverpool"), "Colombian": ("he is", "Colombian", "He is Colombian"), "Brazilian": ("he is", "Brazilian", "He is Brazilian"), "Owned by Atletico Madrid": ("owned by", "Atletico Madrid", "Belonged to Atletico Madrid (not just on loan there)"), "Won Premier League POTM between 2008 - Present": ("since 2008", "Player of the Month", "Premier League Player of the Month since 2008"),
 "Played for Nigeria, Morocco, Senegal, or Cameroon": ("Nigeria, Morocco", "Senegal, Cameroon", "Played for Nigeria, Morocco, Senegal or Cameroon"), "22 Goal Contributions in a Serie A Season between 2016/17 - Present": ("goals + assists", "22 in a Serie A season", "22+ goals and assists in a Serie A season since 2016/17"), "Played for Bayern between 2011 - Present": ("since 2011", "Bayern Munich", "Played for Bayern Munich since 2011"), "Appeared in 55+ Matches for Napoli": ("55+ games for", "Napoli", "55+ games for Napoli"),
 "Part of the Brazil 2018 World Cup Squad": ("2018 squad", "Brazil", "In Brazil's 2018 World Cup squad"), "World Cup Winner with France": ("World Cup with", "France", "Won the World Cup with France"), "Played 20+ Matches for West Ham": ("20+ games for", "West Ham", "20+ games for West Ham"), "Played for a French Club during the 2018 World Cup": ("2018 World Cup", "At a French club", "At a French club during the 2018 World Cup"), "Won the 2022 World Cup": ("won the", "2022 World Cup", "Won the 2022 World Cup"),
 "Played for Only 1 Club in the Premier League": ("Premier League", "One club only", "Played for one Premier League club only"), "Not English": ("he is", "Not English", "He is not English"), "Top 4 Most Expensive Player Sales by Leipzig, Arsenal, or Atletico": ("4 dearest sales", "Leipzig, Arsenal or Atletico", "One of the 4 dearest sales by Leipzig, Arsenal or Atletico"), "Won the UCL in the Past 7 Seasons": ("since 2020", "Champions League winner", "Won the Champions League since 2020"),
 "Played for LOSC Lille in 2019": "At Lille in 2019", "Not French": "He is not French", "Club Finished in the Top Half in 2022/23 Season": "His club finished 2022/23 in the top half", "Won a World Cup Final Penalty Shoot-out": "Won a World Cup final on penalties", "Never played in the EFL Championship": "Never played in the Championship", "Won World Cup Goal of the Tournament": "Won World Cup goal of the tournament (since 2006)", "Transferred from Manchester United to a La Liga Club between 2022/23 - Present": "Left Man United for a La Liga club since 2022", "Scored 30 Goals for a Club Other than Bayern Munich": "Scored 30+ goals for one club other than Bayern",
 "Scored 15+ Goals for Liverpool": "Scored 15+ goals for Liverpool", "Scored in the 2019/20 UCL Final": "Scored in the 2020 Champions League final", "Made 2+ England Caps while at Crystal Palace": "2+ England caps while at Crystal Palace", "Italian": "He is Italian", "Asian + Played in the Premier League": "Asian, and played in the Premier League", "Won 1 of the Last 3 AFCON Tournaments": "Won AFCON since 2021", "Scored at a World Cup": "Scored at a World Cup", "Did Not Win Serie A + Won Automatic Promotion from the EFL Championship": "Automatic promotion from the Championship, never won Serie A",
 "Moroccan": "He is Moroccan", "Played 40+ Matches for Everton": "40+ games for Everton", "Played for Napoli in the Last 10 Years": "Played for Napoli since 2016", "Won the Bundesliga": "Won the Bundesliga", "Won the Euros with France": "Won the Euros with France", "Scored 3+ Goals in 2022/23 Europa Conference League Campaign": "3+ goals in the 2022/23 Conference League", "Spanish": "He is Spanish", "French or Dutch": "He is French or Dutch", "Never Played for Manchester City or Chelsea": "Never played for Man City or Chelsea", "Played in La Liga + Premier League": "Played in La Liga and the Premier League",
 "Played for more than 1 club in the Premier League + Not Belgian": "Played for 2+ Premier League clubs, not Belgian",
}
# what is written in a square that has its own rule
CELL = {"Scored in Bayern 8-2 Barcelona": "Scored in the 8-2", "Won the Premier League Golden Boot": "Golden Boot", "Won the UCL": "won the Champions League", "Played for LOSC Lille in 2019": "there in 2019", "Not French": "not French", "Scored in Barcelona 6-1 PSG": "Scored in the 6-1", "Club Finished in the Top Half in 2022/23 Season": "top half club",
 "Won a World Cup Final Penalty Shoot-out": "won it on penalties", "Never played in the EFL Championship": "never in the Championship", "Players who Scored in Germany 7-1 Brazil": "Scored in the 7-1", "Won World Cup Goal of the Tournament": "World Cup goal of the tournament", "Transferred from Manchester United to a La Liga Club between 2022/23 - Present": "United to La Liga since 2022",
 "Scored 30 Goals for a Club Other than Bayern Munich": "30 goals for another club", "Scored 15+ Goals for Liverpool": "15+ goals for Liverpool", "Scored in the 2019/20 UCL Final": "Scored in the 2020 final", "Made 2+ England Caps while at Crystal Palace": "England caps while at Palace", "Italian": "Italian", "Asian + Played in the Premier League": "Asian, in the Premier League",
 "Won 1 of the Last 3 AFCON Tournaments": "won AFCON since 2021", "Scored at a World Cup": "scored at a World Cup", "Have Played in the MLS": "Played in MLS", "Did Not Win Serie A + Won Automatic Promotion from the EFL Championship": "Promoted from the Championship", "Moroccan": "Moroccan", "Played 40+ Matches for Everton": "40+ games there", "Played for Napoli in the Last 10 Years": "there since 2016",
 "Won the Bundesliga": "Won the Bundesliga", "Won the Euros with France": "Won the Euros with France", "Played in the Premier League": "in the Premier League", "Scored 3+ Goals in 2022/23 Europa Conference League Campaign": "3+ goals, 2023 Conference League", "Spanish": "Spanish", "French or Dutch": "French or Dutch", "Never Played for Manchester City or Chelsea": "never City or Chelsea",
 "Played in La Liga + Premier League": "La Liga and Premier League", "Played for more than 1 club in the Premier League + Not Belgian": "2+ league clubs, not Belgian", "Played for Borussia Dortmund": "Dortmund", "Played for Bayern Munich": "Bayern Munich", "Played for Roma": "Roma", "Won the Ballon D'or": "Ballon d'Or", "Played for Arsenal": "Arsenal", "Played in a UCL Final": "Champions League final"}
# the team's spelling -> the page's name, where the letters alone do not find him
SPELT = {"Phillip illing": "Philip Billing", "Luis Nani": "Nani", "Ederson Moraes": "Ederson", "Ronaldo Nazario": "Ronaldo", "Antoinne Griezmann": "Antoine Griezmann", "Heung-min Son": "Son Heung-min", "Harry Storer, Sr.": "Harry Storer Sr.", "Jonny Otto": "Jonny", "Marcos Alonso Mendoza": "Marcos Alonso", "Wallace Oliveira dos Santos": "Wallace",
 "Mohamed Kudus": "Mohammed Kudus", "Giovanni Dos Santos": "Giovani dos Santos", "Shokdran Mustafi": "Shkodran Mustafi", "Rayan Ait Nouri": "Rayan Aït-Nouri", "Phillipe Coutinho": "Philippe Coutinho", "Henrik Mkhitaryan": "Henrikh Mkhitaryan", "Federico Bernadeschi": "Federico Bernardeschi", "André-Franck Zambo Anguissa": "André-Frank Zambo Anguissa", "Paulo Di Canio": "Paolo Di Canio", "Alisson": "Alisson Becker"}
# answers in the team's lists that are wrong: checked, and left out
WRONG = {("Arsenal F.C.", "Emmanuel Petit"), ("Chelsea F.C.", "Emmanuel Petit"), ("Borussia Dortmund", "Nelson Valdez"), ("Won the 2022 World Cup", "Enzo Fernandez"), ("Played in a UEL Final", "Eric Bailly")}
WRONG_AT = {("Easy #1", 0), ("Easy #1", 3), ("Easy #1", 6), ("15", 3), ("11", 4)}
WOMAN = {"Gemma Bonner": 1991}

def run(G):
    M, cond, num_of, fold = G["M"], G["cond"], G["num_of"], G["fold"]
    boards = json.load(open(f"{HERE}/ttt/boards.json")); H, c = rules(G)
    names = collections.defaultdict(list)
    for m in M.values():
        for n in {m.n, m.l or m.n, *m.al, m.t}: names[fold(n)].append(m)
    def part(h):
        x = H[h]
        if isinstance(x, str): return x, lambda m: x in m.c
        return "q:" + re.sub(r"[^a-z0-9]+", "-", fold(h)).strip("-")[:60], x
    heads, out, odd, lost, against, wrong, twins = {}, [], [], [], [], [], []
    def head(h):
        i, f = part(h)
        if i.startswith("q:"): w = WORDS[h]; heads[i] = [i, "", w, w] if isinstance(w, str) else [i, *w]
        return i, f
    def who(names_, tests, where):
        name = names_[0]; tries = [SPELT.get(name, name), name, *names_[1:]]
        for t in tries:
            l = {m.q: m for m in names.get(fold(t.replace("ﬁ", "fi")), [])}.values()
            if len(l) > 1: b_ = max(l, key=lambda m: (sum(1 for f in tests if f and f(m)), m.f)); twins.append((where, name, b_.n, b_.b, [(m.n, m.b, round(m.f)) for m in l if m is not b_][:3]))
            if l: return max(l, key=lambda m: (sum(1 for f in tests if f and f(m)), m.f)), None
        return None, name
    added = same = 0; more_ = []
    for b in boards:
        top = [head(h) for h in b["top"]]; side = [head(h) for h in b["side"]]; sq = []
        for i, s in enumerate(b["squares"]):
            t, d = top[i % 3], side[i // 3]; own = head(s["own"]) if "own" in s else None; how = s.get("how")
            a, z = t[1], d[1]
            if how == "replace_above": tests = [own[1], z]
            elif how == "replace_left": tests = [a, own[1]]
            elif how == "or_replace_above": tests = [(lambda f, g: f and g and (lambda m: f(m) or g(m)))(a, own[1]), z]
            elif how == "or_replace_left": tests = [a, (lambda f, g: f and g and (lambda m: f(m) or g(m)))(z, own[1])]
            else: tests = [a, z] + ([own[1]] if own else [])
            men = {}
            for n in s["answers"]:
                if (b["title"], i) in WRONG_AT and (b["side"][i // 3], n[0]) in WRONG: wrong.append((b["title"], n[0])); continue
                m, bad = who(n, tests, b["title"])
                if n[0] in WOMAN: G["extra"][n[0]] = WOMAN[n[0]]; men[n[0]] = (n[0], WOMAN[n[0]]); continue
                if not m: lost.append((b["title"], n[0])); continue
                m.keep = True; m.also = [*getattr(m, "also", []), *(fold(x) for x in n[1:])]; men[m.q] = (m.n, m.b or 0)
                no = [k for k, f in enumerate(tests) if f and not f(m)]
                if no: against.append((b["title"], b["side"][i // 3], b["top"][i % 3], s.get("own"), n[0], m.n, m.b, no))
            team = len(men); ours = set(men)
            if all(tests):
                for m in M.values():
                    if m.q not in men and all(f(m) for f in tests) and (m.f >= 2 or m.keep) and G["real"](m): men[m.q] = (m.n, m.b or 0)
            added += len(men) - team; same += team
            for q in set(men) - ours: more_.append({"board": b["title"], "square": i, "name": M[q].n, "born": M[q].b, "fame": round(M[q].f), "weak": sorted(k for k, v in M[q].c.items() if v == 0)})
            o = {"a": "".join(sorted(key(n, y) for n, y in men.values()))}
            if own: o.update(own=own[0], cell=CELL[s["own"]], how={"and": "and", "replace_above": "top", "replace_left": "side", "or_replace_above": "ortop", "or_replace_left": "orside"}[how])
            sq.append(o)
        out.append({"title": b["title"], "level": b["difficulty"], "grid": [x[0] for x in top + side], "sq": sq})
    json.dump({"heads": list(heads.values()), "boards": out}, open(f"{G['ROOT']}/public/unsaveable/classics.json", "w"), ensure_ascii=False, separators=(",", ":"))
    print(f"classics: {len(out)} boards, {sum(len(b['sq']) for b in out)} squares, {len(heads)} headings of their own; {same} team answers, {added} more from our facts")
    print("  not in our players:", lost); print("  wrong in the team's list, left out:", wrong)
    if os.environ.get("MORE"): json.dump(more_, open(os.environ["MORE"], "w"), ensure_ascii=False)   # right answers the live tic-tac-toe boards do not have
    if os.environ.get("TWINS"): print("  namesakes:", *twins, sep="\n    ")
    print("  our facts disagree:", len(against))
    for x in against: print("    ", x)

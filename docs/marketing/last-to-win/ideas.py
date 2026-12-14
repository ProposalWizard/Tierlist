# THE LIST of last-to-win videos (Harry, 14 Dec 2026: "list as many possible GOOD ideas that could bring views ... this can
# include internationals teams, individual players, individual leagues, mashed up leagues, champions league, europa league ...
# get creative in a small portion 10-20% with crazier ideas").
# One line per video. Running this file writes configs/<id>.json for every idea whose teams we can build today, and IDEAS.md.
#   python3 docs/marketing/last-to-win/ideas.py
# Fields: id, folder ("Competition/Bucket" on Frame.io), source of the teams, mode (win = last one left wins; drop = escaping
# is safe, the last one left loses), title (two lines), end pill, cast (last = fixed from the very last backwards; late = the
# big names who take the next places at random), trophy, crazy (True for the 10-20% wild ones), status note.
import json, os, subprocess, sys
D = os.path.dirname(os.path.abspath(__file__))

BIG = {
 "eng.1": ["ARSENAL", "LIVERPOOL", "MAN CITY", "MAN UNITED", "CHELSEA", "SPURS"],
 "esp.1": ["REAL MADRID", "BARCELONA", "ATLÉTICO", "ATHLETIC", "SEVILLA", "BETIS"],
 "ita.1": ["INTER", "MILAN", "JUVENTUS", "NAPOLI", "ROMA", "LAZIO"],
 "ger.1": ["BAYERN", "DORTMUND", "LEVERKUSEN", "LEIPZIG", "STUTTGART", "FRANKFURT"],
 "fra.1": ["PSG", "MARSEILLE", "LYON", "MONACO", "LILLE", "LENS"],
 "eng.2": ["WEST HAM", "WOLVES", "SOUTHAMPTON", "WREXHAM", "BURNLEY", "SHEFFIELD UTD"],
 "uefa.champions": ["REAL MADRID", "BARCELONA", "BAYERN", "PSG", "LIVERPOOL", "ARSENAL", "MAN CITY", "INTER"],
 "uefa.europa": ["MILAN", "JUVENTUS", "LEVERKUSEN", "BENFICA", "MARSEILLE", "CELTIC", "LYON", "SOCIEDAD"],
 "fifa.world": ["ARGENTINA", "BRAZIL", "FRANCE", "ENGLAND", "SPAIN", "GERMANY", "PORTUGAL", "NETHERLANDS"],
}
THEME = {"eng.1": "premier-league", "esp.1": "la-liga", "ita.1": "serie-a", "ger.1": "bundesliga", "fra.1": "ligue-1", "eng.2": "championship",
         "uefa.champions": "champions-league", "uefa.europa": "europa-league", "fifa.world": "world-cup"}
COMP = {"eng.1": "Premier League", "esp.1": "La Liga", "ita.1": "Serie A", "ger.1": "Bundesliga", "fra.1": "Ligue 1", "eng.2": "Championship",
        "uefa.champions": "Champions League", "uefa.europa": "Europa League", "fifa.world": "World Cup"}
LEAGUE_WORD = {"eng.1": "THE PREMIER LEAGUE", "esp.1": "LA LIGA", "ita.1": "SERIE A", "ger.1": "THE BUNDESLIGA", "fra.1": "LIGUE 1",
               "uefa.champions": "THE CHAMPIONS LEAGUE", "uefa.europa": "THE EUROPA LEAGUE", "fifa.world": "THE WORLD CUP"}
TROPHY = {"eng.1": "trophies/premier-league.png", "esp.1": "trophies/la-liga.png", "ita.1": "trophies/serie-a.png", "ger.1": "trophies/bundesliga.png",
          "fra.1": "trophies/ligue-1.png", "uefa.champions": "trophies/champions-league.png", "uefa.europa": "trophies/europa-league.png",
          "fifa.world": "trophies/world-cup.png"}
TAGS = {"eng.1": "#PremierLeague #PL", "esp.1": "#LaLiga", "ita.1": "#SerieA", "ger.1": "#Bundesliga", "fra.1": "#Ligue1", "eng.2": "#Championship #EFL",
        "uefa.champions": "#ChampionsLeague #UCL", "uefa.europa": "#EuropaLeague #UEL", "fifa.world": "#WorldCup #WorldCup2026"}
NOUN = {"fifa.world": "NATIONS"}
# the final two in a one-club video: the club and its biggest rival (a derby duel is the strongest hook)
RIVAL = {"MAN UNITED": "MAN CITY", "MAN CITY": "MAN UNITED", "ARSENAL": "SPURS", "SPURS": "ARSENAL", "LIVERPOOL": "EVERTON", "CHELSEA": "ARSENAL",
         "REAL MADRID": "BARCELONA", "BARCELONA": "REAL MADRID", "ATLÉTICO": "REAL MADRID", "INTER": "MILAN", "MILAN": "INTER", "JUVENTUS": "INTER",
         "BAYERN": "DORTMUND", "DORTMUND": "SCHALKE", "LEVERKUSEN": "COLOGNE", "PSG": "MARSEILLE", "MARSEILLE": "PSG", "LYON": "MARSEILLE"}
# the cover's second line (short and punchy; "LAST ONE IN / ..." reads as a sentence)
COVER2 = {"GETS RELEGATED": "GOES DOWN", "DROPS TO LEAGUE ONE": "GOES DOWN", "GETS PROMOTED": "GOES UP", "IS KNOCKED OUT": "GOES OUT",
          "GOES HOME FIRST": "GOES HOME", "SACKS THEIR MANAGER": "SACKS THE BOSS", "GETS BOUGHT BY SAUDI": "GOES SAUDI",
          "GETS A 100 POINT DEDUCTION": "LOSES 100 POINTS", "PLAYS IN THE SUNDAY LEAGUE": "GOES SUNDAY LEAGUE",
          "SIGNS LIONEL MESSI": "SIGNS MESSI", "MERGES WITH ITS RIVAL": "MERGES", "IS LONDON'S BEST CLUB": "KING OF LONDON",
          "IS THE BEST CLUB IN EUROPE": "BEST IN EUROPE", "WINS THE PREMIER LEAGUE": "WINS THE PL", "WINS THE CHAMPIONS LEAGUE": "WINS THE UCL",
          "WINS THE EUROPA LEAGUE": "WINS THE UEL", "WINS THE BUNDESLIGA": "WINS THE TITLE", "WINS THE WORLD CUP": "WINS IT ALL"}
SEED = {"premier-league-relegated-man-united": 135}    # the first one (v57, 14 Dec), already made and sent

I = []
def add(**k): I.append(k)

# ---------------------------------------------------------------- each league: winner, relegation, one per big club going down
for lg in ("eng.1", "esp.1", "ita.1", "ger.1", "fra.1"):
    c = COMP[lg]; slug = c.lower().replace(" ", "-")
    add(id=f"{slug}-winner", folder=f"{c}/Win", src=lg, mode="win", title=["THE LAST TO STAY", f"WINS {LEAGUE_WORD[lg]}"],
        end_pill=f"1ST · WIN {LEAGUE_WORD[lg].replace('THE ', '')}!", late=BIG[lg], trophy=TROPHY[lg],
        hook=f"Every {c} club, one ring. The last one left wins the league 🏆 Who's your pick? 👇")
    add(id=f"{slug}-relegated", folder=f"{c}/Relegation", src=lg, mode="drop", title=["THE LAST TO STAY", "GETS RELEGATED"],
        end_pill="LAST · RELEGATED!", late=BIG[lg], hook=f"Every {c} club, one ring. Escape and you're safe… the last one left goes down 😬 Who's going down? 👇")
    for club in BIG[lg][:3 if lg != "eng.1" else 6]:      # fan bait: one video per big club going down (and for the PL, all six)
        riv = RIVAL[club]; others = [b for b in BIG[lg] if b not in (club, riv)]
        add(id=f"{slug}-relegated-{club.lower().replace(' ', '-').replace('é', 'e')}", folder=f"{c}/Relegation", src=lg, mode="drop",
            title=["THE LAST TO STAY", "GETS RELEGATED"], end_pill="LAST · RELEGATED!", last=[club, riv], late=others,
            hook=f"Every {c} club, one ring. Escape and you're safe… the last one left goes down 😬 Who's your pick for the drop? 👇")
    add(id=f"{slug}-sacked", folder=f"{c}/Sacked", src=lg, mode="drop", title=["THE LAST TO STAY", "SACKS THEIR MANAGER"],
        end_pill="LAST · MANAGER SACKED!", late=BIG[lg], hook=f"Every {c} club, one ring. The last one left sacks their manager 👋 Who's next? 👇")
# the PL title for each big club (fan bait the other way)
for club in BIG["eng.1"]:
    riv = RIVAL[club]; others = [b for b in BIG["eng.1"] if b not in (club, riv)]
    add(id=f"premier-league-winner-{club.lower().replace(' ', '-')}", folder="Premier League/Win", src="eng.1", mode="win",
        title=["THE LAST TO STAY", "WINS THE PREMIER LEAGUE"], end_pill="1ST · WIN THE PREMIER LEAGUE!", last=[club, riv], late=others,
        trophy=TROPHY["eng.1"], hook="Every Premier League club, one ring. The last one left wins the league 🏆 Who's your pick? 👇")
# ---------------------------------------------------------------- Championship
add(id="championship-promoted", folder="Championship/Promotion", src="eng.2", mode="win", title=["THE LAST TO STAY", "GETS PROMOTED"],
    end_pill="1ST · PROMOTED!", late=BIG["eng.2"], hook="All 24 Championship clubs, one ring. The last one left goes up 📈 Who's your pick? 👇")
add(id="championship-relegated", folder="Championship/Relegation", src="eng.2", mode="drop", title=["THE LAST TO STAY", "DROPS TO LEAGUE ONE"],
    end_pill="LAST · RELEGATED!", late=BIG["eng.2"], hook="All 24 Championship clubs, one ring. Escape and you're safe… the last one left drops to League One 😬 👇")
# ---------------------------------------------------------------- Europe
add(id="champions-league-winner", folder="Champions League/Win", src="uefa.champions", mode="win", title=["THE LAST TO STAY", "WINS THE CHAMPIONS LEAGUE"],
    end_pill="WIN THE CHAMPIONS LEAGUE!", exit_pill="OUT · {name}", late=BIG["uefa.champions"], trophy=TROPHY["uefa.champions"],
    hook="All 36 Champions League clubs, one ring. The last one left lifts the trophy 🏆 Who's your pick? 👇")
add(id="champions-league-out", folder="Champions League/Knocked out", src="uefa.champions", mode="drop", title=["THE LAST TO STAY", "IS KNOCKED OUT"],
    end_pill="LAST · KNOCKED OUT!", exit_pill="THROUGH · {name}", late=BIG["uefa.champions"],
    hook="All 36 Champions League clubs, one ring. Escape and you're through… the last one left is knocked out 😬 👇")
add(id="europa-league-winner", folder="Europa League/Win", src="uefa.europa", mode="win", title=["THE LAST TO STAY", "WINS THE EUROPA LEAGUE"],
    end_pill="WIN THE EUROPA LEAGUE!", exit_pill="OUT · {name}", late=BIG["uefa.europa"], trophy=TROPHY["uefa.europa"],
    hook="All 36 Europa League clubs, one ring. The last one left wins it 🏆 Who's your pick? 👇")
# ---------------------------------------------------------------- World Cup 2026 (48 nations)
add(id="world-cup-winner", folder="World Cup/Win", src="fifa.world", mode="win", title=["THE LAST TO STAY", "WINS THE WORLD CUP"],
    end_pill="WORLD CHAMPIONS!", exit_pill="OUT · {name}", late=BIG["fifa.world"], trophy=TROPHY["fifa.world"],
    hook="All 48 World Cup 2026 nations, one ring. The last one left lifts the World Cup 🏆 Who's your pick? 👇")
add(id="world-cup-first-out", folder="World Cup/Knocked out", src="fifa.world", mode="drop", title=["THE LAST TO STAY", "GOES HOME FIRST"],
    end_pill="LAST · GOING HOME!", exit_pill="THROUGH · {name}", late=BIG["fifa.world"],
    hook="All 48 World Cup nations, one ring. Escape and you're through… the last one left goes home 😬 👇")
add(id="world-cup-england", folder="World Cup/Win", src="fifa.world", mode="win", title=["THE LAST TO STAY", "WINS THE WORLD CUP"],
    end_pill="WORLD CHAMPIONS!", exit_pill="OUT · {name}", last=["ENGLAND", "ARGENTINA"], late=[b for b in BIG["fifa.world"] if b not in ("ENGLAND", "ARGENTINA")],
    trophy=TROPHY["fifa.world"], hook="All 48 World Cup 2026 nations, one ring. The last one left lifts the World Cup 🏆 Is it coming home? 👇")
# ---------------------------------------------------------------- mash-ups (teams from several sources)
GIANTS = [("uefa.champions", n) for n in ["REAL MADRID", "BARCELONA", "BAYERN", "PSG", "LIVERPOOL", "ARSENAL", "MAN CITY", "MAN UNITED", "INTER",
          "DORTMUND", "ATLÉTICO", "NAPOLI"]] + [("uefa.europa", n) for n in ["MILAN", "JUVENTUS", "BENFICA", "CELTIC"]] + \
         [("eng.1", n) for n in ["CHELSEA", "SPURS"]] + [("ita.1", "ROMA"), ("fra.1", "MARSEILLE")]
add(id="europe-giants-ucl", folder="Mash-ups/Win", src=GIANTS, theme="champions-league", mode="win", title=["EUROPE'S 20 GIANTS", "LAST TO STAY WINS THE UCL"],
    end_pill="WIN THE CHAMPIONS LEAGUE!", exit_pill="OUT · {name}", late=["REAL MADRID", "BARCELONA", "BAYERN", "LIVERPOOL", "MAN CITY", "PSG"],
    trophy=TROPHY["uefa.champions"], hook="Europe's 20 biggest clubs, one ring. The last one left wins the Champions League 🏆 Who's your pick? 👇")
add(id="europe-giants-relegated", folder="Mash-ups/Relegation", src=GIANTS, theme="mashup", mode="drop", crazy=True, title=["ONE OF EUROPE'S GIANTS", "GETS RELEGATED"],
    end_pill="LAST · RELEGATED!", late=["REAL MADRID", "BARCELONA", "BAYERN", "MAN UNITED", "JUVENTUS", "MILAN"],
    hook="Europe's 20 biggest clubs, one ring. Escape and you're safe… the last one left goes down 😳 Who? 👇")
LONDON = [("eng.1", n) for n in ["ARSENAL", "CHELSEA", "SPURS", "PALACE", "FULHAM", "BRENTFORD"]] + [("eng.2", n) for n in ["WEST HAM", "QPR", "MILLWALL", "CHARLTON"]]
add(id="london-best-club", folder="Mash-ups/Win", src=LONDON, theme="premier-league", mode="win", title=["THE LAST TO STAY", "IS LONDON'S BEST CLUB"],
    end_pill="KINGS OF LONDON!", late=["ARSENAL", "CHELSEA", "SPURS", "WEST HAM"], hook="Every London club, one ring. The last one left is the king of London 👑 Who's your pick? 👇")
TOP5 = [("eng.1", n) for n in BIG["eng.1"]] + [("esp.1", n) for n in BIG["esp.1"][:4]] + [("ita.1", n) for n in BIG["ita.1"][:4]] + \
       [("ger.1", n) for n in BIG["ger.1"][:3]] + [("fra.1", n) for n in BIG["fra.1"][:3]]
add(id="top5-best-club", folder="Mash-ups/Win", src=TOP5, theme="mashup", mode="win", title=["THE LAST TO STAY", "IS THE BEST CLUB IN EUROPE"],
    end_pill="BEST CLUB IN EUROPE!", late=["REAL MADRID", "BARCELONA", "BAYERN", "LIVERPOOL", "ARSENAL", "MAN CITY", "PSG", "INTER"],
    hook="The top 5 leagues' biggest clubs, one ring. The last one left is the best in Europe 🏆 Who's your pick? 👇")
# ---------------------------------------------------------------- the crazy ones (about 15%)
add(id="premier-league-saudi", folder="Premier League/Crazy", src="eng.1", mode="win", crazy=True, title=["THE LAST TO STAY", "GETS BOUGHT BY SAUDI"],
    end_pill="SOLD TO SAUDI! 💰".replace(" 💰", ""), late=BIG["eng.1"], hook="Every Premier League club, one ring. The last one left gets a Saudi takeover 💰 Who? 👇")
add(id="premier-league-points-deduction", folder="Premier League/Crazy", src="eng.1", mode="drop", crazy=True, title=["THE LAST TO STAY", "GETS A 100 POINT DEDUCTION"],
    end_pill="LAST · MINUS 100 POINTS!", late=BIG["eng.1"], hook="Every Premier League club, one ring. The last one left gets docked 100 points 😳 Who? 👇")
add(id="premier-league-sunday-league", folder="Premier League/Crazy", src="eng.1", mode="drop", crazy=True, title=["THE LAST TO STAY", "PLAYS IN THE SUNDAY LEAGUE"],
    end_pill="LAST · SUNDAY LEAGUE!", late=BIG["eng.1"], hook="Every Premier League club, one ring. The last one left drops all the way to Sunday league 😂 Who? 👇")
add(id="champions-league-signs-messi", folder="Champions League/Crazy", src="uefa.champions", mode="win", crazy=True, title=["THE LAST TO STAY", "SIGNS LIONEL MESSI"],
    end_pill="SIGN LIONEL MESSI!", exit_pill="OUT · {name}", late=BIG["uefa.champions"], hook="All 36 Champions League clubs, one ring. The last one left signs Messi 🐐 Who? 👇")
add(id="world-cup-hosts-next", folder="World Cup/Crazy", src="fifa.world", mode="win", crazy=True, title=["THE LAST NATION IN", "HOSTS THE NEXT WORLD CUP"],
    end_pill="HOSTS OF THE WORLD CUP!", exit_pill="OUT · {name}", late=BIG["fifa.world"], hook="48 nations, one ring. The last one left hosts the next World Cup 🌍 Who? 👇")
add(id="europe-giants-merge", folder="Mash-ups/Crazy", src=GIANTS, theme="mashup", mode="drop", crazy=True, title=["THE LAST TO STAY", "MERGES WITH ITS RIVAL"],
    end_pill="LAST · MERGES WITH ITS RIVAL!", late=["REAL MADRID", "BARCELONA", "MAN UNITED", "LIVERPOOL", "INTER", "MILAN"],
    hook="Europe's 20 biggest clubs, one ring. The last one left has to merge with its biggest rival 😱 Who? 👇")

# ---------------------------------------------------------------- not buildable yet (need faces or more data): listed for IDEAS.md
LATER = [
 ("Individual awards/Ballon d'Or", "THE LAST TO STAY WINS THE BALLON D'OR: the 30 nominees' faces (needs faces of non-PL players)"),
 ("Premier League/Individual", "THE LAST TO STAY WINS THE GOLDEN BOOT: the PL's top 20 scorers' faces (faces: our portraits)"),
 ("Premier League/Individual", "THE LAST TO STAY WINS PLAYER OF THE SEASON: 20 PL stars' faces"),
 ("Premier League/Individual", "THE LAST TO STAY WINS THE GOLDEN GLOVE: 20 PL keepers' faces"),
 ("Premier League/Managers", "THE LAST TO STAY IS SACKED FIRST: the 20 PL managers' faces"),
 ("World Cup/Individual", "THE LAST TO STAY WINS THE WORLD CUP GOLDEN BOOT: 20 strikers' faces"),
 ("Individual awards/GOAT", "THE LAST TO STAY IS THE GOAT: 20 all-time greats (needs legends' photos, checked)"),
 ("Individual awards/Golden Boy", "THE LAST TO STAY WINS THE GOLDEN BOY: the under-21 nominees' faces"),
 ("FA Cup/Win", "THE LAST TO STAY WINS THE FA CUP: the 32 clubs left in the 4th round (from January's draw)"),
 ("Euros/Win", "THE LAST TO STAY WINS EURO 2028: the 24 qualified nations (once qualifying ends)"),
 ("AFCON/Win", "THE LAST TO STAY WINS AFCON: the 24 nations (flags)"),
 ("Copa America/Win", "THE LAST TO STAY WINS THE COPA AMERICA: 16 nations"),
 ("Conference League/Win", "THE LAST TO STAY WINS THE CONFERENCE LEAGUE: 36 clubs"),
 ("Crazy", "THE LAST TO STAY GETS RONALDO'S NEXT SIGNATURE: every club that's ever bid for Ronaldo"),
]

# ---------------------------------------------------------------- build the configs
def teams_of(src):
    cache = {}
    def lg(l):
        if l not in cache:
            t = json.loads(subprocess.run([sys.executable, D + "/teams.py", "espn", l], capture_output=True, text=True).stdout)
            cache[l] = {x["name"]: {"name": x["name"], "img": x["img"]} for x in t}
        return cache[l]
    if isinstance(src, str): return list(lg(src).values())
    return [lg(l)[n] for l, n in src]

if __name__ == "__main__":
    os.makedirs(D + "/configs", exist_ok=True); rows = []
    for k in I:
        src = k["src"]; lg = src if isinstance(src, str) else None
        teams = teams_of(src)
        names = {t["name"] for t in teams}
        for n in k.get("last", []) + k.get("late", []): assert n in names, (k["id"], n)
        noun = NOUN.get(lg, "CLUBS"); n_ = len(teams)
        cfg = dict(id=k["id"], competition=k["folder"].split("/")[0], bucket=k["folder"].split("/")[1], theme=k.get("theme") or THEME[lg],
                   mode=k["mode"], title=k["title"], end_pill=k["end_pill"], teams=teams, last=k.get("last", []), late=k.get("late", []),
                   cover_title=k.get("cover") or (["LAST ONE IN", COVER2.get(k["title"][1], k["title"][1])] if k["title"][0] == "THE LAST TO STAY" else k["title"]),
                   cover_pill=f"{n_} {noun}  ·  1 {'WINNER' if k['mode'] == 'win' else 'LOSER'}",
                   cover_question="WHO'S YOUR PICK?" if k["mode"] == "win" else "WHO'S IT GOING TO BE?",
                   caption=k["hook"] + " " + (TAGS.get(lg, "#Football") + " #Football #Knowitball"))
        if k["id"] in SEED: cfg["seed"] = SEED[k["id"]]
        for f in ("exit_pill", "trophy"):
            if k.get(f): cfg[f] = k[f]
        json.dump(cfg, open(f"{D}/configs/{k['id']}.json", "w"), ensure_ascii=False, indent=1)
        rows.append(f"| {k['id']} | {k['folder']} | {' '.join(k['title'])} | {n_} | {'crazy' if k.get('crazy') else ''} |")
    md = ["# Last to win: every idea (made by ideas.py; do not edit by hand)", "",
          f"{len(I)} ready to build, {sum(1 for k in I if k.get('crazy'))} of them crazy ({100 * sum(1 for k in I if k.get('crazy')) // len(I)}%). {len(LATER)} more need faces or data first.", "",
          "| id | Frame.io folder | title | teams | |", "|---|---|---|---|---|"] + rows + ["", "## Later (need faces or data)", ""] + [f"- **{a}**: {b}" for a, b in LATER]
    open(D + "/IDEAS.md", "w").write("\n".join(md) + "\n"); print(len(I), "configs written")

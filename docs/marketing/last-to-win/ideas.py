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
# the plain title in the file name (short-codes.json); others are "<Competition> <stake>", e.g. "Premier League Winner"
SHORT = {"europe-giants-ucl": "Legend Edition UCL Winner", "europe-giants-relegated": "Europe's Giants Relegation", "world-best-20": "World's Best 20 Teams",
         "richest-10-clubs": "Richest 10 Clubs", "top5-all-96": "All 96 Top-5 League Clubs", "london-best-club": "London's Best Club", "efl-best-club": "All 72 EFL Clubs",
         "ucl-winners-greatest": "Every UCL Winner", "pl-champions-greatest": "Every Premier League Champion", "wc-winners-greatest": "Every World Cup Winner",
         "world-cup-2030-winner": "World Cup 2030 Winner", "championship-hollywood": "Championship Hollywood Takeover", "premier-league-billion-january": "Premier League £1 Billion January",
         "premier-league-invincible": "Premier League Invincibles", "champions-league-banned": "Champions League Banned From Europe", "fa-cup-winner": "FA Cup Winner"}
SEED = {"premier-league-relegated-man-united": 135}    # the first one (v57, 14 Dec), already made and sent

I = []
def add(**k): I.append(k)

# ---------------------------------------------------------------- each league: winner, relegation, one per big club going down
for lg in ("eng.1", "esp.1", "ita.1", "ger.1", "fra.1"):
    c = COMP[lg]; slug = c.lower().replace(" ", "-")
    add(id=f"{slug}-winner", folder=f"{c}/Win", src=lg, mode="win", title=["THE LAST TO STAY", f"WINS {LEAGUE_WORD[lg]}"],
        end_pill=f"1ST · WIN {LEAGUE_WORD[lg].replace('THE ', '')}!", late=BIG[lg], trophy=TROPHY[lg],
        hook=f"Every {c} club, one ring. The last one left wins the league 🏆 Who's your pick? 👇")
    add(id=f"{slug}-relegated" if lg != "eng.1" else "premier-league-relegated-man-united", folder=f"{c}/Relegation", src=lg, mode="drop", title=["THE LAST TO STAY", "GETS RELEGATED"],
        end_pill="LAST · RELEGATED!", late=BIG[lg][:3] if lg != "eng.1" else ["ARSENAL", "LIVERPOOL", "CHELSEA", "SPURS"],   # a giant going down is the hook
        last=[] if lg != "eng.1" else ["MAN UNITED", "MAN CITY"], hook=f"Every {c} club, one ring. Escape and you're safe… the last one left goes down 😬 Who's going down? 👇")
# ---------------------------------------------------------------- Championship
add(id="championship-promoted", folder="Championship/Promotion", src="eng.2", mode="win", title=["THE LAST TO STAY", "GETS PROMOTED"],
    end_pill="1ST · PROMOTED!", late=BIG["eng.2"], hook="All 24 Championship clubs, one ring. The last one left goes up 📈 Who's your pick? 👇")
# ---------------------------------------------------------------- Europe
add(id="champions-league-winner", folder="Champions League/Win", src="uefa.champions", mode="win", title=["THE LAST TO STAY", "WINS THE CHAMPIONS LEAGUE"],
    end_pill="WIN THE CHAMPIONS LEAGUE!", exit_pill="OUT · {name}", late=BIG["uefa.champions"], trophy=TROPHY["uefa.champions"],
    hook="All 36 Champions League clubs, one ring. The last one left lifts the trophy 🏆 Who's your pick? 👇")
add(id="europa-league-winner", folder="Europa League/Win", src="uefa.europa", mode="win", title=["THE LAST TO STAY", "WINS THE EUROPA LEAGUE"],
    end_pill="WIN THE EUROPA LEAGUE!", exit_pill="OUT · {name}", late=BIG["uefa.europa"], trophy=TROPHY["uefa.europa"],
    hook="All 36 Europa League clubs, one ring. The last one left wins it 🏆 Who's your pick? 👇")
# ---------------------------------------------------------------- World Cup 2026 (48 nations)
add(id="world-cup-2030-winner", folder="World Cup/Win", src="fifa.world", mode="win", title=["THE LAST TO STAY", "WINS WORLD CUP 2030"],
    end_pill="WORLD CHAMPIONS!", exit_pill="OUT · {name}", late=BIG["fifa.world"], trophy=TROPHY["fifa.world"],
    hook="48 nations, one ring. The last one left wins the 2030 World Cup 🏆 Who's your pick? 👇")
# ---------------------------------------------------------------- mash-ups (teams from several sources)
GIANTS = [("uefa.champions", n) for n in ["REAL MADRID", "BARCELONA", "BAYERN", "PSG", "LIVERPOOL", "ARSENAL", "MAN CITY", "MAN UNITED", "INTER",
          "DORTMUND", "ATLÉTICO", "NAPOLI"]] + [("uefa.europa", n) for n in ["MILAN", "JUVENTUS", "BENFICA", "CELTIC"]] + \
         [("eng.1", n) for n in ["CHELSEA", "SPURS"]] + [("ita.1", "ROMA"), ("fra.1", "MARSEILLE")]
add(id="premier-league-sacked", folder="Premier League/Sacked", src="eng.1", mode="drop", title=["THE LAST TO STAY", "SACKS THEIR MANAGER"],
    end_pill="LAST · MANAGER SACKED!", late=BIG["eng.1"], hook="Every Premier League club, one ring. The last one left sacks their manager 👋 Who's next? 👇")
add(id="europe-giants-ucl", folder="Mash-ups/Win", src=GIANTS, theme="champions-league", mode="win", title=["LAST TO STAY WINS THE UCL", "LEGEND EDITION"],
    end_pill="WIN THE CHAMPIONS LEAGUE!", exit_pill="OUT · {name}", late=["REAL MADRID", "BARCELONA", "BAYERN", "LIVERPOOL", "MAN CITY", "PSG"],
    trophy=TROPHY["uefa.champions"], cover=["LEGEND EDITION", "WHO WINS THE UCL?"], hook="Legend edition: Europe's 20 biggest clubs, one ring. The last one left wins the Champions League 🏆 Who's your pick? 👇")
add(id="europe-giants-relegated", folder="Mash-ups/Relegation", src=GIANTS, theme="mashup", mode="drop", title=["ONE OF EUROPE'S GIANTS", "GETS RELEGATED"],
    end_pill="LAST · RELEGATED!", last=["REAL MADRID"], late=["BARCELONA", "BAYERN", "MAN UNITED", "JUVENTUS", "MILAN"],
    hook="Europe's 20 biggest clubs, one ring. Escape and you're safe… the last one left goes down 😳 Who? 👇")
LONDON = [("eng.1", n) for n in ["ARSENAL", "CHELSEA", "SPURS", "PALACE", "FULHAM", "BRENTFORD"]] + [("eng.2", n) for n in ["WEST HAM", "QPR", "MILLWALL", "CHARLTON"]]
# ---------------------------------------------------------------- more club scenarios (Harry 14 Dec: "the entire EFL ... the best 20 teams in
# the world ... the richest 10 teams"; "it doesn't always have to be win ... is the best")
add(id="efl-best-club", folder="EFL/Best", src=[("eng.2", None), ("eng.3", None), ("eng.4", None)], theme="championship", mode="win",
    title=["ALL 72 EFL CLUBS", "THE LAST TO STAY IS THE BEST"], end_pill="THE EFL'S BEST CLUB!", exit_pill="OUT · {name}",
    late=["WREXHAM", "WEST HAM", "LEICESTER", "SOUTHAMPTON", "SHEFFIELD WED", "BIRMINGHAM", "WOLVES", "DERBY"],
    cover=["ALL 72 EFL CLUBS", "WHO'S THE BEST?"], hook="All 72 EFL clubs, one ring. The last one left is the best club in the Football League 🏴󠁧󠁢󠁥󠁮󠁧󠁿 Who's your pick? 👇")
UCLW = [("uefa.champions", "REAL MADRID"), ("uefa.europa", "MILAN"), ("uefa.champions", "BAYERN"), ("uefa.champions", "LIVERPOOL"), ("uefa.champions", "BARCELONA"),
        ("ned.1", "AJAX"), ("uefa.champions", "INTER"), ("uefa.champions", "MAN UNITED"), ("uefa.europa", "JUVENTUS"), ("uefa.europa", "BENFICA"),
        ("eng.1", "CHELSEA"), ("eng.1", "FOREST"), ("por.1", "FC PORTO"), ("sco.1", "CELTIC"), ("ger.1", "HAMBURG"), ("rou.1", "FCSB"),
        ("uefa.europa", "MARSEILLE"), ("uefa.champions", "DORTMUND"), ("ned.1", "FEYENOORD"), ("eng.1", "VILLA"), ("ned.1", "PSV"),
        ("id:2290", "RED STAR"), ("uefa.champions", "MAN CITY"), ("uefa.champions", "PSG")]
add(id="ucl-winners-greatest", folder="Champions League/Greatest club", src=UCLW, theme="champions-league", mode="win",
    title=["EVERY CHAMPIONS LEAGUE WINNER", "LAST TO STAY IS THE GREATEST"], end_pill="EUROPE'S GREATEST CLUB!", exit_pill="OUT · {name}",
    late=["REAL MADRID", "MILAN", "BAYERN", "LIVERPOOL", "BARCELONA", "AJAX"], trophy=TROPHY["uefa.champions"], cover=["EVERY UCL WINNER", "WHO'S THE GREATEST?"],
    hook="Every club that's ever won the Champions League, one ring. The last one left is Europe's greatest club 🏆 Who's your pick? 👇")
PLCH = [("eng.1", "MAN UNITED"), ("eng.2", "BLACKBURN"), ("eng.1", "ARSENAL"), ("eng.1", "CHELSEA"), ("eng.1", "MAN CITY"), ("eng.3", "LEICESTER"), ("eng.1", "LIVERPOOL")]
add(id="pl-champions-greatest", folder="Premier League/Greatest club", src=PLCH, theme="premier-league", mode="win",
    title=["EVERY PREMIER LEAGUE CHAMPION", "LAST TO STAY IS THE GREATEST"], end_pill="THE GREATEST PL CLUB!", exit_pill="OUT · {name}",
    late=["MAN UNITED", "MAN CITY", "ARSENAL", "LIVERPOOL", "CHELSEA"], trophy=TROPHY["eng.1"], cover=["EVERY PL CHAMPION", "WHO'S THE GREATEST?"],
    hook="Every club that's ever won the Premier League, one ring. The last one left is the greatest PL club ever 🏆 Who's your pick? 👇")
WCW = [("fifa.world", n) for n in ["BRAZIL", "GERMANY", "ARGENTINA", "FRANCE", "URUGUAY", "ENGLAND", "SPAIN"]] + [("id:162", "ITALY")]
add(id="wc-winners-greatest", folder="World Cup/Greatest nation", src=WCW, theme="world-cup", mode="win",
    title=["EVERY WORLD CUP WINNER", "LAST TO STAY IS THE GREATEST"], end_pill="THE GREATEST FOOTBALL NATION!", exit_pill="OUT · {name}",
    late=["BRAZIL", "GERMANY", "ARGENTINA", "FRANCE", "ITALY"], trophy=TROPHY["fifa.world"], cover=["EVERY WORLD CUP WINNER", "WHO'S THE GREATEST?"],
    hook="Every nation that's ever won the World Cup, one ring. The last one left is the greatest football nation 🌍 Who's your pick? 👇")
# Opta Power Rankings 11 Dec 2026 and Deloitte Money League 2026 (lists-2026-12.md, sourced and cross-checked)
OPTA20 = [("esp.1", "BARCELONA"), ("fra.1", "PSG"), ("eng.1", "ARSENAL"), ("ger.1", "BAYERN"), ("esp.1", "REAL MADRID"), ("eng.1", "MAN CITY"),
          ("ita.1", "INTER"), ("eng.1", "LIVERPOOL"), ("eng.1", "BRIGHTON"), ("esp.1", "ATLÉTICO"), ("ger.1", "DORTMUND"), ("ita.1", "ROMA"),
          ("ita.1", "COMO"), ("eng.1", "BOURNEMOUTH"), ("eng.1", "BRENTFORD"), ("eng.1", "CHELSEA"), ("eng.1", "VILLA"), ("por.1", "BENFICA"),
          ("ger.1", "LEVERKUSEN"), ("eng.1", "SPURS")]
add(id="world-best-20", folder="Mash-ups/Best team in the world", src=OPTA20, theme="champions-league", mode="win",
    title=["THE WORLD'S 20 BEST TEAMS", "LAST TO STAY IS THE BEST"], end_pill="BEST TEAM IN THE WORLD!", exit_pill="OUT · {name}",
    late=["BARCELONA", "PSG", "ARSENAL", "BAYERN", "REAL MADRID", "MAN CITY"], cover=["THE WORLD'S BEST 20", "WHO'S NUMBER 1?"],
    hook="The 20 best teams in the world right now (Opta Power Rankings), one ring. The last one left is the best team on the planet 🌍 Who's your pick? 👇")
MONEY10 = [("esp.1", "REAL MADRID"), ("esp.1", "BARCELONA"), ("ger.1", "BAYERN"), ("fra.1", "PSG"), ("eng.1", "LIVERPOOL"), ("eng.1", "MAN CITY"),
           ("eng.1", "ARSENAL"), ("eng.1", "MAN UNITED"), ("eng.1", "SPURS"), ("eng.1", "CHELSEA")]
add(id="richest-10-clubs", folder="Mash-ups/Richest club", src=MONEY10, theme="ballon-dor", mode="win",
    title=["THE 10 RICHEST CLUBS ON EARTH", "LAST TO STAY TAKES IT ALL"], end_pill="THE RICHEST CLUB ON EARTH!", exit_pill="OUT · {name}",
    late=["REAL MADRID", "BARCELONA", "BAYERN", "PSG", "MAN UNITED"], cover=["10 RICHEST CLUBS", "1 TAKES IT ALL"],
    hook="The 10 richest clubs in the world (Deloitte Money League), one ring. The last one left takes it all 💰 Who's your pick? 👇")
TOP5ALL = [(lg, None) for lg in ("eng.1", "esp.1", "ita.1", "ger.1", "fra.1")]
add(id="top5-all-96", folder="Mash-ups/Best", src=TOP5ALL, theme="mashup", mode="win", title=["ALL 96 CLUBS IN THE TOP 5 LEAGUES", "THE LAST TO STAY IS THE BEST"],
    end_pill="THE BEST CLUB IN EUROPE!", exit_pill="OUT · {name}", late=["REAL MADRID", "BARCELONA", "BAYERN", "LIVERPOOL", "ARSENAL", "MAN CITY", "PSG", "INTER", "MAN UNITED", "CHELSEA"],
    cover=["96 CLUBS. 1 RING.", "WHO'S THE BEST?"], hook="Every club in the top 5 leagues, all 96, one ring. The last one left is the best club in Europe 🏆 Who's your pick? 👇")
add(id="premier-league-saudi", folder="Premier League/Takeover", src="eng.1", mode="win", title=["THE LAST TO STAY", "GETS BOUGHT BY SAUDI"],
    end_pill="SOLD TO SAUDI! 💰".replace(" 💰", ""), late=BIG["eng.1"], hook="Every Premier League club, one ring. The last one left gets a Saudi takeover 💰 Who? 👇")
add(id="premier-league-points-deduction", folder="Premier League/Points deduction", src="eng.1", mode="drop", title=["THE LAST TO STAY", "GETS A 100 POINT DEDUCTION"],
    end_pill="LAST · MINUS 100 POINTS!", late=BIG["eng.1"], hook="Every Premier League club, one ring. The last one left gets docked 100 points 😳 Who? 👇")
# ---------------------------------------------------------------- CLUB STAKES (Harry 14 Dec: "last to stay gets a Saudi takeover ... that's just a
# club idea. We want like 20 of those ideas"; "it doesn't always have to be win ... is the best, or different variations")
def stake(id_, folder, src, mode, line2, pill, late, hook, **kw):
    add(id=id_, folder=folder, src=src, mode=mode, title=kw.pop("t1", "THE LAST TO STAY"), end_pill=pill, late=late, hook=hook, **kw) if False else \
    add(id=id_, folder=folder, src=src, mode=mode, title=[kw.pop("t1", "THE LAST TO STAY"), line2], end_pill=pill, late=late, hook=hook, **kw)
PL6 = BIG["eng.1"]
stake("premier-league-invincible", "Premier League/Invincible", "eng.1", "win", "GOES THE SEASON UNBEATEN", "INVINCIBLES!", PL6,
      "Every Premier League club, one ring. The last one left goes the whole season unbeaten 🛡️ Who? 👇", cover=["LAST ONE IN", "GOES INVINCIBLE"])
stake("premier-league-billion-january", "Premier League/Transfer window", "eng.1", "win", "SPENDS £1 BILLION IN JANUARY", "£1 BILLION SPENT!", PL6,
      "Every Premier League club, one ring. The last one left spends £1 billion this January 💸 Who? 👇", cover=["LAST ONE IN", "SPENDS £1 BILLION"])
stake("fa-cup-winner", "FA Cup/Win", [("eng.1", None), ("eng.2", "WREXHAM"), ("eng.2", "WEST HAM"), ("eng.2", "WOLVES"), ("eng.2", "SOUTHAMPTON")], "win",
      "WINS THE FA CUP", "WIN THE FA CUP!", PL6, "Every Premier League club and four Championship sides, one ring. The last one left lifts the FA Cup 🏆 Who? 👇",
      theme="fa-cup", trophy="trophies/fa-cup.png", exit_pill="OUT · {name}", cover=["LAST ONE IN", "WINS THE FA CUP"], tags="#FACup #EmiratesFACup")
stake("champions-league-banned", "Champions League/Banned", "uefa.champions", "drop", "GETS BANNED FROM EUROPE", "LAST · BANNED FROM EUROPE!", BIG["uefa.champions"],
      "All 36 Champions League clubs, one ring. Escape and you're safe… the last one left is banned from Europe 🚫 Who? 👇", exit_pill="SAFE · {name}", cover=["LAST ONE IN", "GETS BANNED"])
stake("championship-hollywood", "Championship/Takeover", "eng.2", "win", "GETS BOUGHT BY HOLLYWOOD", "HOLLYWOOD TAKEOVER!", BIG["eng.2"],
      "All 24 Championship clubs, one ring. The last one left gets a Hollywood takeover 🎬 Who? 👇", cover=["LAST ONE IN", "GOES HOLLYWOOD"])
stake("championship-relegated", "Championship/Relegation", "eng.2", "drop", "DROPS TO LEAGUE ONE", "LAST · RELEGATED!", BIG["eng.2"][:4],
      "All 24 Championship clubs, one ring. Escape and you're safe… the last one left drops to League One 😬 Who? 👇")
stake("league-one-promoted", "League One/Promotion", "eng.3", "win", "GETS PROMOTED", "1ST · PROMOTED!", ["LEICESTER", "SHEFFIELD WED", "LUTON", "HUDDERSFIELD", "READING", "PLYMOUTH"],
      "All 24 League One clubs, one ring. The last one left goes up 📈 Who? 👇", theme="championship", tags="#LeagueOne #EFL")
stake("league-two-promoted", "League Two/Promotion", "eng.4", "win", "GETS PROMOTED", "1ST · PROMOTED!", ["GRIMSBY", "SWINDON", "OLDHAM", "NOTTS COUNTY" if False else "BRISTOL ROVERS", "TRANMERE", "COLCHESTER"],
      "All 24 League Two clubs, one ring. The last one left goes up 📈 Who? 👇", theme="championship", tags="#LeagueTwo #EFL")
stake("london-best-club", "Mash-ups/Best", [("eng.1", n) for n in ["ARSENAL", "CHELSEA", "SPURS", "PALACE", "FULHAM", "BRENTFORD"]] + [("eng.2", n) for n in ["WEST HAM", "QPR", "MILLWALL", "CHARLTON"]],
      "win", "IS LONDON'S BEST CLUB", "KINGS OF LONDON!", ["ARSENAL", "CHELSEA", "SPURS", "WEST HAM"], "Every London club, one ring. The last one left is the king of London 👑 Who? 👇",
      theme="premier-league", cover=["LAST ONE IN", "KING OF LONDON"])
# ---------------------------------------------------------------- MORE LEAGUES (big fanbases: one winner each)
for lg, comp, theme, big, word, tags in [
    ("ksa.1", "Saudi Pro League", "saudi-pro-league", ["AL HILAL", "AL NASSR", "AL ITTIHAD", "AL AHLI"], "THE SAUDI PRO LEAGUE", "#SaudiProLeague #RoshnSPL"),
    ("usa.1", "MLS", "mls", ["MIAMI", "LA GALAXY", "LAFC", "COLUMBUS"], "MLS CUP", "#MLS"),
    ("bra.1", "Brasileirão", "brazil", ["FLAMENGO", "PALMEIRAS", "CORINTHIANS", "SÃO PAULO", "BOTAFOGO"], "THE BRASILEIRÃO", "#Brasileirao"),
    ("arg.1", "Argentina", "argentina", ["BOCA", "RIVER PLATE", "RACING", "INDEPENDIENTE"], "THE ARGENTINE LEAGUE", "#LigaProfesional"),
    ("mex.1", "Liga MX", "liga-mx", ["AMÉRICA", "GUADALAJARA", "CRUZ AZUL", "TIGRES", "MONTERREY"], "LIGA MX", "#LigaMX"),
    ("ned.1", "Eredivisie", "eredivisie", ["AJAX", "PSV", "FEYENOORD"], "THE EREDIVISIE", "#Eredivisie"),
    ("por.1", "Liga Portugal", "liga-portugal", ["BENFICA", "FC PORTO", "SPORTING"], "LIGA PORTUGAL", "#LigaPortugal"),
    ("tur.1", "Super Lig", "super-lig", ["GALATASARAY", "FENERBAHCE", "BESIKTAS", "TRABZONSPOR"], "THE SÜPER LIG", "#SuperLig"),
    ("sco.1", "Scottish Premiership", "scotland", ["CELTIC", "RANGERS"], "THE SCOTTISH PREMIERSHIP", "#SPFL")]:
    add(id=f"{comp.lower().replace(' ', '-').replace('ã', 'a')}-winner", folder=f"{comp}/Win", src=lg, theme=theme, mode="win", title=["THE LAST TO STAY", f"WINS {word}"],
        end_pill="CHAMPIONS!", exit_pill="OUT · {name}", late=big, tags=tags, cover=["LAST ONE IN", "WINS IT"],
        hook=f"Every {comp} club, one ring. The last one left wins the title 🏆 Who's your pick? 👇")

# ---------------------------------------------------------------- PLAYERS (faces: assets/faces/, each checked against a second photo, FACES.md).
# Harry 14 Dec: "it still has to be like last to stay wins probably like an individual trophy ... still have some sort of stakes"
FACE = lambda slug, name: ("face:" + slug, name)
FORBES = [FACE(s, n) for s, n in [("cristiano-ronaldo", "RONALDO"), ("lionel-messi", "MESSI"), ("kylian-mbappe", "MBAPPÉ"), ("erling-haaland", "HAALAND"),
          ("vinicius-junior", "VINÍCIUS"), ("lamine-yamal", "YAMAL"), ("sadio-mane", "MANÉ"), ("jude-bellingham", "BELLINGHAM"), ("harry-kane", "KANE"), ("mohamed-salah", "SALAH")]]
add(id="richest-players", folder="Players/Richest", src=FORBES, theme="ballon-dor", mode="win", title=["FOOTBALL'S 10 HIGHEST PAID", "LAST TO STAY GETS £1 BILLION"],
    end_pill="THE £1 BILLION CONTRACT!", exit_pill="OUT · {name}", late=["RONALDO", "MESSI", "MBAPPÉ", "HAALAND"], cover=["10 RICHEST PLAYERS", "1 GETS £1 BILLION"],
    short="Richest Players £1 Billion Contract", tags="#Ronaldo #Messi #Mbappe",
    hook="Football's 10 highest-paid players (Forbes 2026), one ring. The last one left signs a £1 billion contract 💰 Who? 👇")
SUPER = [FACE(s, n) for s, n in [("lionel-messi", "MESSI"), ("cristiano-ronaldo", "RONALDO"), ("michel-platini", "PLATINI"), ("johan-cruyff", "CRUYFF"),
         ("marco-van-basten", "VAN BASTEN"), ("alfredo-di-stefano", "DI STÉFANO"), ("franz-beckenbauer", "BECKENBAUER"), ("kevin-keegan", "KEEGAN"),
         ("karl-heinz-rummenigge", "RUMMENIGGE"), ("ronaldo-nazario", "R9")]]
add(id="super-ballon-dor", folder="Players/Super Ballon d'Or", src=SUPER, theme="ballon-dor", mode="win", title=["EVERY 2-TIME BALLON D'OR WINNER", "LAST TO STAY WINS THE SUPER BALLON D'OR"],
    end_pill="SUPER BALLON D'OR!", exit_pill="OUT · {name}", late=["MESSI", "RONALDO", "CRUYFF", "R9"], trophy="trophies/ballon-dor.png", cover=["SUPER BALLON D'OR", "WHO WINS IT?"],
    short="Super Ballon d'Or", tags="#BallonDor #Messi #Ronaldo", hook="Every player who's won the Ballon d'Or more than once, one ring. The last one left wins the Super Ballon d'Or 🏆 Who? 👇")
GOAT = [FACE(s, n) for s, n in [("lionel-messi", "MESSI"), ("diego-maradona", "MARADONA"), ("pele", "PELÉ"), ("johan-cruyff", "CRUYFF"), ("cristiano-ronaldo", "RONALDO"),
        ("ronaldo-nazario", "R9"), ("franz-beckenbauer", "BECKENBAUER"), ("gerd-muller", "MÜLLER"), ("ferenc-puskas", "PUSKÁS"), ("marco-van-basten", "VAN BASTEN")]]
add(id="goat", folder="Players/GOAT", src=GOAT, theme="ballon-dor", mode="win", title=["THE 10 GREATEST EVER", "LAST TO STAY IS THE GOAT"], end_pill="THE GOAT! 🐐".replace(" 🐐", ""),
    exit_pill="OUT · {name}", late=["MESSI", "RONALDO", "PELÉ", "MARADONA"], cover=["THE 10 GREATEST EVER", "WHO'S THE GOAT?"], short="The GOAT", tags="#GOAT #Messi #Ronaldo",
    hook="The 10 greatest players of all time (FourFourTwo's list), one ring. The last one left is the GOAT 🐐 Who's yours? 👇")
BDO = [FACE(s, n) for s, n in [("harry-kane", "KANE"), ("kylian-mbappe", "MBAPPÉ"), ("lamine-yamal", "YAMAL"), ("rodri", "RODRI"), ("khvicha-kvaratskhelia", "KVARA"),
       ("ousmane-dembele", "DEMBÉLÉ"), ("michael-olise", "OLISE"), ("fabian-ruiz", "FABIÁN RUIZ"), ("erling-haaland", "HAALAND"), ("vinicius-junior", "VINÍCIUS")]]
add(id="ballon-dor-2027", folder="Players/Ballon d'Or", src=BDO, theme="ballon-dor", mode="win", title=["THE LAST TO STAY", "WINS THE 2027 BALLON D'OR"], end_pill="BALLON D'OR 2027!",
    exit_pill="OUT · {name}", late=["MBAPPÉ", "YAMAL", "KANE", "HAALAND"], trophy="trophies/ballon-dor.png", cover=["LAST ONE IN", "WINS THE BALLON D'OR"], short="Ballon d'Or 2027",
    tags="#BallonDor", hook="This year's Ballon d'Or top 10, one ring. The last one left wins the 2027 Ballon d'Or 🏆 Who's your pick? 👇")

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
    out = []
    for l, n in src:
        if n is None: out += list(lg(l).values())
        elif l.startswith("face:"): out.append({"name": n, "img": f"faces/{l[5:]}.png", "kind": "face"})
        elif l.startswith("id:"):
            sys.path.insert(0, D); import teams; out.append(teams.by_id(l[3:], n))
        else: out.append(lg(l)[n])
    return out

if __name__ == "__main__":
    os.makedirs(D + "/configs", exist_ok=True); rows = []
    for k in I:
        src = k["src"]; lg = src if isinstance(src, str) else None
        teams = teams_of(src)
        names = {t["name"] for t in teams}
        for n in k.get("last", []) + k.get("late", []): assert n in names, (k["id"], n)
        noun = NOUN.get(lg, "NATIONS" if k.get("theme") == "world-cup" else ("PLAYERS" if k["folder"].startswith("Players") else "CLUBS")); n_ = len(teams)
        cfg = dict(id=k["id"], competition=k["folder"].split("/")[0], bucket=k["folder"].split("/")[1], theme=k.get("theme") or THEME[lg],
                   mode=k["mode"], title=k["title"], end_pill=k["end_pill"], teams=teams, last=k.get("last", []), late=k.get("late", []),
                   cover_title=k.get("cover") or (["LAST ONE IN", COVER2.get(k["title"][1], k["title"][1])] if k["title"][0] == "THE LAST TO STAY" else k["title"]),
                   cover_pill=f"{n_} {noun}  ·  1 {'WINNER' if k['mode'] == 'win' else 'LOSER'}",
                   cover_question="WHO'S YOUR PICK?" if k["mode"] == "win" else "WHO'S IT GOING TO BE?",
                   caption=k["hook"] + " " + ((k.get("tags") or TAGS.get(lg, "#Football")) + " #Football #Knowitball"))
        if k["id"] in SEED: cfg["seed"] = SEED[k["id"]]
        if k["id"] in SHORT: cfg["short"] = SHORT[k["id"]]
        if k.get("short"): cfg["short"] = k["short"]
        for f in ("exit_pill", "trophy"):
            if k.get(f): cfg[f] = k[f]
        json.dump(cfg, open(f"{D}/configs/{k['id']}.json", "w"), ensure_ascii=False, indent=1)
        rows.append(f"| {k['id']} | {k['folder']} | {' '.join(k['title'])} | {n_} | {'crazy' if k.get('crazy') else ''} |")
    md = ["# Last to win: every idea (made by ideas.py; do not edit by hand)", "",
          f"{len(I)} ready to build, {sum(1 for k in I if k.get('crazy'))} of them crazy ({100 * sum(1 for k in I if k.get('crazy')) // len(I)}%). {len(LATER)} more need faces or data first.", "",
          "| id | Frame.io folder | title | teams | |", "|---|---|---|---|---|"] + rows + ["", "## Later (need faces or data)", ""] + [f"- **{a}**: {b}" for a, b in LATER]
    open(D + "/IDEAS.md", "w").write("\n".join(md) + "\n"); print(len(I), "configs written")

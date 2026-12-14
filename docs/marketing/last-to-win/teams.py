"""Team lists for last-to-win configs. Badges come from ESPN's public logo server and are saved under
.recordings/last-to-win/assets/badges/<id>.png (re-fetched in a new container by running this again).
    python3 teams.py espn <league>        e.g. eng.1 esp.1 ita.1 ger.1 fra.1 eng.2 uefa.champions uefa.europa fifa.world
prints the "teams" list for a config: [{"name": "MAN CITY", "img": "badges/382.png"}, ...]"""
import json, os, subprocess, sys
REPO = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + "/../../..")
ASSETS = REPO + "/.recordings/last-to-win/assets"
# our short names (CLUB_SHORT_NAMES spirit: Man United, Spurs, Palace...) where ESPN's differ
SHORT = {"Manchester City": "MAN CITY", "Manchester United": "MAN UNITED", "Tottenham Hotspur": "SPURS", "Crystal Palace": "PALACE",
         "Nottingham Forest": "FOREST", "Aston Villa": "VILLA", "Newcastle United": "NEWCASTLE", "Brighton & Hove Albion": "BRIGHTON",
         "AFC Bournemouth": "BOURNEMOUTH", "Leeds United": "LEEDS", "Ipswich Town": "IPSWICH", "Coventry City": "COVENTRY",
         "Hull City": "HULL", "Wolverhampton Wanderers": "WOLVES", "West Ham United": "WEST HAM", "Leicester City": "LEICESTER",
         "Atlético Madrid": "ATLÉTICO", "Real Madrid": "REAL MADRID", "Barcelona": "BARCELONA", "Bayern Munich": "BAYERN",
         "Borussia Dortmund": "DORTMUND", "Bayer Leverkusen": "LEVERKUSEN", "Paris Saint-Germain": "PSG", "Internazionale": "INTER",
         "AC Milan": "MILAN", "Juventus": "JUVENTUS", "Napoli": "NAPOLI", "AS Roma": "ROMA", "RB Leipzig": "LEIPZIG",
         "Borussia Mönchengladbach": "GLADBACH", "Eintracht Frankfurt": "FRANKFURT", "Olympique de Marseille": "MARSEILLE",
         "Olympique Lyonnais": "LYON", "Sporting CP": "SPORTING", "Athletic Club": "ATHLETIC", "Real Sociedad": "SOCIEDAD", "Real Betis": "BETIS"}
def get(u): return subprocess.run(["curl", "-sL", u], capture_output=True).stdout
def espn(league):
    d = json.loads(get(f"https://site.api.espn.com/apis/site/v2/sports/soccer/{league}/teams"))
    out = []; os.makedirs(ASSETS + "/badges", exist_ok=True)
    for t in d["sports"][0]["leagues"][0]["teams"]:
        t = t["team"]; tid = t["id"]; p = f"{ASSETS}/badges/{tid}.png"
        if not os.path.exists(p) or os.path.getsize(p) < 500:
            open(p, "wb").write(get(f"https://a.espncdn.com/i/teamlogos/soccer/500/{tid}.png"))
        name = SHORT.get(t["displayName"], t.get("shortDisplayName", t["displayName"]).upper()).strip()
        out.append({"name": name.upper(), "img": f"badges/{tid}.png", "full": t["displayName"]})
    return out
def by_id(tid, name):
    p = f"{ASSETS}/badges/{tid}.png"
    if not os.path.exists(p) or os.path.getsize(p) < 500: open(p, "wb").write(get(f"https://a.espncdn.com/i/teamlogos/soccer/500/{tid}.png"))
    return {"name": name, "img": f"badges/{tid}.png"}
if __name__ == "__main__":
    if sys.argv[1] == "espn": print(json.dumps(espn(sys.argv[2]), ensure_ascii=False))

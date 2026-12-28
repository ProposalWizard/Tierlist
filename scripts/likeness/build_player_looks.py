"""
WHAT REAL PLAYERS LOOK LIKE -> lib/star/data/playerLooks.json (28 Dec 2026: Donnarumma, Raya and Gvardiol were drawn
with dark skin, Guehi with light, because a player's skin and hair were picked at random from his id).

Reads two tables judged by eye from photos (docs/marketing/videos/*/data/likeness.json, their "_why" says how), then
portrait_judgments.txt beside this file for everyone else who has a portrait of his own (judged by eye too), and finds each man in this season's players (sofifa_players, READ ONLY, the public key), so the game can look him up by id.
Nobody's looks come from his name: a man in none of them is left out, and the game draws him with the neutral look.

  python3 scripts/likeness/build_player_looks.py [--players saved_players.json]

A man is matched inside his own club (full name, or initial + surname when only one man there has it), or anywhere by his
full name when only one player in the game has it. Everything not matched is printed. To add a club: add its men to one of
the tables (skinTone, hairColour, hairStyle, facialHair from a photo) and its name to CLUBS, then run this again.
"""
import json, pathlib, re, subprocess, sys, unicodedata, urllib.request
ROOT = pathlib.Path(__file__).resolve().parents[2]
TABLES = ["docs/marketing/videos/pl-past-present-imperialism/data/likeness.json", "docs/marketing/videos/ucl-imperialism/data/likeness.json"]
YEAR = 2027  # lib/star/edition.ts STAR_FIFA_YEAR
CLUBS = {
    "Bournemouth": "AFC Bournemouth", "Leeds": "Leeds United", "Palace": "Crystal Palace", "Hull": "Hull City", "Brighton": "Brighton & Hove Albion",
    "Newcastle": "Newcastle United", "Forest": "Nottingham Forest", "Ipswich": "Ipswich Town", "Man City": "Manchester City", "Spurs": "Tottenham Hotspur",
    "Villa": "Aston Villa", "Fulham": "Fulham FC", "Man United": "Manchester United", "Coventry": "Coventry City", "PSG": "Paris Saint-Germain",
    "Bayern": "FC Bayern München", "Barcelona": "FC Barcelona", "Atlético": "Atlético Madrid", "Dortmund": "Borussia Dortmund", "Sporting": "Sporting CP",
    "Porto": "FC Porto", "Club Brugge": "Club Brugge KV", "Real Betis": "Real Betis Balompié", "Lille": "Lille OSC", "Bodø/Glimt": "FK Bodø/Glimt",
    "Leipzig": "RB Leipzig", "Villarreal": "Villarreal CF", "Fenerbahçe": "Fenerbahçe SK", "Shakhtar": "Shakhtar Donetsk", "Galatasaray": "Galatasaray SK",
    "Slavia Praha": "SK Slavia Praha", "Stuttgart": "VfB Stuttgart", "Lens": "RC Lens",
}
SKIN = {"porcelain": "p", "fair": "f", "light": "l", "tan": "t", "olive": "o", "brown": "b", "deep": "d", "dark": "k"}


def norm(s):
    s = s.translate(str.maketrans({"ø": "o", "Ø": "O", "đ": "d", "Đ": "D", "ł": "l", "Ł": "L", "ı": "i", "ð": "d", "æ": "ae", "ß": "ss"}))
    s = "".join(c for c in unicodedata.normalize("NFD", s) if not unicodedata.combining(c))
    return re.sub(r"[^a-z ]", "", re.sub(r"[-.'’]", " ", s.lower())).split()


def table(path):
    p = ROOT / path
    raw = p.read_text() if p.exists() else subprocess.check_output(["git", "show", f"HEAD:{path}"], cwd=ROOT, text=True)
    return json.loads(raw)


def players():
    if "--players" in sys.argv:
        return json.load(open(sys.argv[sys.argv.index("--players") + 1]))
    env = dict(l.strip().split("=", 1) for l in open(ROOT / ".env.local") if "=" in l)
    url, key = (env[k].strip("\"'") for k in ("NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"))
    out = []
    while True:
        q = f"{url}/rest/v1/sofifa_players?select=sofifa_id,name,club&fifa_year=eq.{YEAR}&order=sofifa_id&limit=1000&offset={len(out)}"
        page = json.load(urllib.request.urlopen(urllib.request.Request(q, headers={"apikey": key, "Authorization": "Bearer " + key}), timeout=60))
        out += page
        if len(page) < 1000:
            return out


rows = players()
by_club, by_name = {}, {}
for r in rows:
    r["n"] = norm(r["name"])
    by_club.setdefault(r["club"], []).append(r)
    by_name.setdefault(" ".join(r["n"]), []).append(r)
looks, missed, found = {}, [], 0
for path in TABLES:
    for club, men in table(path).items():
        if not isinstance(men, dict) or club.endswith(" Past"):
            continue
        name = club.replace(" Present", "")
        squad = by_club.get(CLUBS.get(name, name), [])
        for man, v in men.items():
            if not isinstance(v, dict) or "skinTone" not in v:
                continue
            n = norm(man)
            hit = [r for r in squad if r["n"] == n]
            if not hit and len(n) > 1:  # "G. Donnarumma"
                hit = [r for r in squad if len(r["n"]) > 1 and r["n"][-1] == n[-1] and r["n"][0][0] == n[0][0] and (len(r["n"][0]) == 1 or len(n[0]) == 1 or r["n"][0][:3] == n[0][:3])]
            if not hit and len(n) > 1:  # "Gabriel Magalhães" / "Gabriel", "Murillo" / "Murillo Costa"
                hit = [r for r in squad if set(r["n"]) < set(n) and len(r["n"][0]) > 2 or set(n) < set(r["n"])]
            if not hit and len(n) == 1:
                hit = [r for r in squad if n[0] in r["n"]]
            if not hit and len(n) > 1:
                hit = by_name.get(" ".join(n), [])
            if len(hit) != 1:
                missed.append(f"{club}: {man}" + (f" ({len(hit)} men)" if hit else ""))
                continue
            found += 1
            looks.setdefault(hit[0]["sofifa_id"], (hit[0], v))
out = {}
for sid, (r, v) in sorted(looks.items(), key=lambda x: int(x[0])):
    out[sid] = [SKIN[v["skinTone"]], v["hairColour"], v["hairStyle"], v["facialHair"], " ".join(r["n"])]
by_id = {r["sofifa_id"]: r for r in rows}
HAIR = {"k": "black", "n": "dark-brown", "r": "light-brown", "y": "blonde", "g": "ginger"}
CUT = {"s": "short", "c": "curly-short", "l": "long", "x": "twists-or-dreads", "b": "buzz", "q": "quiff"}
for line in (pathlib.Path(__file__).parent / "portrait_judgments.txt").read_text().splitlines():
    for sid, (skin, hair, cut) in [] if line.startswith("#") else [(w[:-3], w[-3:]) for w in line.split()]:
        if sid in out or sid not in by_id:
            continue
        low = skin.lower()
        # (thick hair on a fair or light man is drawn as his ordinary cut: the sheets were too small to call it curls)
        out[sid] = [low, "dyed-blonde" if hair == "y" and low in "bd" else HAIR[hair], "short" if cut == "c" and low in "fl" else CUT[cut], "beard" if skin != low else "none", ""]
# a name finds a man too (national sides keep only his name): two men with one name = the better known one
named = {x[4] for x in out.values()}
for r in sorted(rows, key=lambda r: -(r["overall"] or 0)):
    if r["sofifa_id"] in out and not out[r["sofifa_id"]][4]:
        n = " ".join(r["n"])
        if n not in named:
            named.add(n); out[r["sofifa_id"]][4] = n
out = dict(sorted(out.items(), key=lambda x: int(x[0])))
# small on purpose (a phone downloads it): words once, then one line of numbers a man
words = {k: sorted({x[i] for x in out.values()}) for i, k in ((1, "colour"), (2, "style"), (3, "beard"))}
men = ";".join(f"{sid},{x[0]}{words['colour'].index(x[1]):x}{words['style'].index(x[2]):x}{words['beard'].index(x[3]):x}" + (f",{x[4]}" if x[4] else "") for sid, x in out.items())
(ROOT / "lib/star/data/playerLooks.json").write_text(json.dumps({"_": "Made by scripts/likeness/build_player_looks.py: do not edit by hand.", **words, "men": men}, ensure_ascii=False, separators=(",", ":")) + "\n")
print(f"{len(out)} players ({found} entries matched), {len(missed)} not in this season's players:")
print("; ".join(missed))

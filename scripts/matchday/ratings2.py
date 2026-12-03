"""Matchday "TEAM OF THE NIGHT" data, v2 (Harry, 2 Dec 2026: "best rated player in every position, great image, great transitions").
  python3 scripts/matchday/ratings2.py DATES OUTDIR WORK
DATES: 20261202 or 20261128,20261129. Every FINISHED Premier League match on those days. Writes:
  WORK/data2.json       the render data for tools/video-render/ranking/ratings2.html
  OUTDIR/ratings2.json  every rated starter with the points behind the rating, and the XI
  OUTDIR/table.md       the check table: the XI, then the top 5 in every position
KNOWITBALL ratings: our own formula from ESPN's public match stats. Not official; the video says so.

WHO CAN BE PICKED: starters with 45+ minutes. ESPN gives a place on the pitch (formation + formationPlace) only to starters, and
a player is only ever picked in the place he really played (SLOT below), so nobody is out of position.

THE FORMULA (also in script.md). Everyone starts at 6.0. Clamped 3.0 to 10.0, one decimal.
 Attack    goal +1.0 (midfielder +1.1, defender/keeper +1.3) · assist +0.7 · chance created (key pass, not the assist) +0.15, max +0.6
           shot on target that is not a goal +0.1, max +0.3 · dribble won +0.08, max +0.4 · penalty missed -0.5
 Passing   outfield, 40+ passes: (pass% - 80) x 0.02, between -0.2 and +0.3
 Defending tackle won +0.12 · interception +0.12 · block +0.15 · clearance +0.05 · ball recovery +0.03
           duels won minus duels lost x 0.05 (between -0.3 and +0.4). The whole defending block is capped: defender +1.6, midfielder +1.2, others +0.6
 Keeper    save +0.2 · goals prevented (expected goals on target faced - goals conceded) x 0.4, between -0.6 and +0.8
           penalty saved +1.0 · high claim +0.05, max +0.2
 Team      clean sheet (60+ minutes, nothing conceded while on): keeper +0.8, defender +0.7, CM +0.3
           goal conceded while on: keeper/defender -0.25 (max -1.0), CM -0.1 · won +0.3 · lost -0.2
 Discipline yellow -0.3 · red -1.5 · own goal -1.0 · foul given away -0.05 · foul won +0.03
Ties: more goals + assists, then more minutes.
"""
import json, os, re, sys, time, urllib.request, unicodedata, datetime
from concurrent.futures import ThreadPoolExecutor

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
PHOTOS = REPO + "/.recordings/ratings-photos"

def get(url, binary=False, timeout=25, tries=3):
    for k in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "curl/8.5.0"}), timeout=timeout) as r:
                b = r.read(); return b if binary else json.loads(b)
        except Exception:
            if k == tries - 1: raise
            time.sleep(1.5 * (k + 1))

SHORT = {"Manchester United": "Man United", "Manchester City": "Man City", "Tottenham Hotspur": "Spurs", "Nottingham Forest": "Forest",
         "Crystal Palace": "Palace", "AFC Bournemouth": "Bournemouth", "Brighton & Hove Albion": "Brighton", "Newcastle United": "Newcastle",
         "West Ham United": "West Ham", "Wolverhampton Wanderers": "Wolves", "Leeds United": "Leeds", "Ipswich Town": "Ipswich",
         "Coventry City": "Coventry", "Hull City": "Hull", "Leicester City": "Leicester", "Sheffield United": "Sheffield Utd"}
short = lambda n: SHORT.get(n, n)
def slug(n): return re.sub(r"[^A-Za-z0-9]+", "_", unicodedata.normalize("NFKD", n).encode("ascii", "ignore").decode()).strip("_")

# The place a starter really played: ESPN's formation + formationPlace (checked against the line-ups of 28 Nov to 2 Dec 2026).
# ESPN calls the two holding midfielders of a 4-2-3-1 "LM"/"RM" and the two tens of a 3-4-2-1 "CF-L"/"CF-R", so the label alone is not enough.
SLOT = {
    "3-4-2-1": {1: "GK", 2: "RB", 3: "LB", 4: "CB", 5: "CB", 6: "CB", 7: "CM", 8: "CM", 9: "ST", 10: "AM", 11: "AM"},
    "4-2-3-1": {1: "GK", 2: "RB", 3: "LB", 5: "CB", 6: "CB", 4: "CM", 8: "CM", 7: "RW", 11: "LW", 10: "AM", 9: "ST"},
    "5-4-1":   {1: "GK", 2: "RB", 3: "LB", 4: "CB", 5: "CB", 6: "CB", 8: "CM", 10: "CM", 7: "RW", 11: "LW", 9: "ST"},
}
# what he is called on screen when the slot is a near fit, not an exact one
ROLE = {("3-4-2-1", 2): "RIGHT WING-BACK", ("3-4-2-1", 3): "LEFT WING-BACK", ("5-4-1", 2): "RIGHT WING-BACK", ("5-4-1", 3): "LEFT WING-BACK",
        ("3-4-2-1", 10): "ATTACKING MIDFIELDER", ("3-4-2-1", 11): "ATTACKING MIDFIELDER", ("5-4-1", 7): "RIGHT MIDFIELDER", ("5-4-1", 11): "LEFT MIDFIELDER"}
NAMES = {"GK": "GOALKEEPER", "RB": "RIGHT-BACK", "LB": "LEFT-BACK", "CB": "CENTRE-BACK", "CM": "CENTRAL MIDFIELDER", "AM": "ATTACKING MIDFIELDER",
         "RW": "RIGHT WINGER", "LW": "LEFT WINGER", "ST": "STRIKER"}

def slot_of(formation, place, abbr):
    f = SLOT.get(formation)
    if f and place in f: return f[place]
    a = (abbr or "").upper(); back3 = (formation or "").startswith(("3-", "5-"))   # any other formation: by ESPN's label
    if a == "G": return "GK"
    if a.startswith("CD") or a in ("SW", "D"): return "CB"
    if a in ("RB", "RWB") or (a == "RM" and back3): return "RB"
    if a in ("LB", "LWB") or (a == "LM" and back3): return "LB"
    if a.startswith(("DM", "CM")) or a == "M": return "CM"
    if a == "AM": return "AM"
    if a in ("RM", "RW", "RF", "AM-R"): return "RW"
    if a in ("LM", "LW", "LF", "AM-L"): return "LW"
    if a.startswith(("F", "CF", "ST", "S")): return "ST"
    return None

GROUP = {"GK": "GK", "RB": "DEF", "LB": "DEF", "CB": "DEF", "CM": "MID", "AM": "ATT", "RW": "ATT", "LW": "ATT", "ST": "ATT"}

def deep(ev, team_id, aid):
    """ESPN's full stat line for one player in one match (clearances, tackles, duels, passes, goals prevented...)."""
    try:
        d = get(f"https://sports.core.api.espn.com/v2/sports/soccer/leagues/eng.1/events/{ev}/competitions/{ev}/competitors/{team_id}/roster/{aid}/statistics/0")
        return {s["name"]: s["value"] for c in d["splits"]["categories"] for s in c["stats"]}
    except Exception:
        return None

def rate(slot, st, res, mins):
    g = lambda k: st.get(k) or 0; gp = GROUP[slot]
    goals, ast = g("totalGoals"), g("goalAssists"); kp = max(0, g("shotAssists") - ast) if "shotAssists" in st else 0
    sot = max(0, g("shotsOnTarget") - goals); conc = g("goalsConceded"); cs = conc == 0 and mins >= 60
    passes = g("totalPasses"); pp = (g("accuratePasses") / passes) if passes else 0
    tk, it, bl, cl, rec = g("effectiveTackles"), g("interceptions"), g("outfielderBlock") or g("blockedShots"), g("effectiveClearance"), g("ballRecovery")
    dw, dl = g("duelsWon"), g("duelsLost")
    defence = 0.12 * tk + 0.12 * it + 0.15 * bl + 0.05 * cl + 0.03 * rec + max(-0.3, min(0.4, 0.05 * (dw - dl)))
    defence = min(defence, {"DEF": 1.6, "MID": 1.2}.get(gp, 0.6))
    parts = [
        ("goals", goals * {"ATT": 1.0, "MID": 1.1}.get(gp, 1.3)), ("assists", 0.7 * ast), ("chances created", min(0.6, 0.15 * kp)),
        ("shots on target", min(0.3, 0.1 * sot)), ("dribbles", min(0.4, 0.08 * g("wonContest"))), ("penalty missed", -0.5 * g("penaltyKicksMissed")),
        ("passing", max(-0.2, min(0.3, (pp * 100 - 80) * 0.02)) if passes >= 40 and gp != "GK" else 0),
        ("defending", defence if gp != "GK" else 0),
        ("saves", 0.2 * g("saves") if gp == "GK" else 0),
        ("goals prevented", max(-0.6, min(0.8, 0.4 * g("goalsPrevented"))) if gp == "GK" else 0),
        ("penalty saved", 1.0 * g("penaltyKicksSaved") if gp == "GK" else 0), ("high claims", min(0.2, 0.05 * g("goodHighClaim")) if gp == "GK" else 0),
        ("clean sheet", ({"GK": 0.8, "DEF": 0.7}.get(gp, 0.3 if slot == "CM" else 0)) if cs else 0),
        ("conceded", max(-1.0, -0.25 * conc) if gp in ("GK", "DEF") else (-0.1 * conc if slot == "CM" else 0)),
        ("result", {"W": 0.3, "L": -0.2, "D": 0}[res]),
        ("cards", -0.3 * g("yellowCards") - 1.5 * g("redCards")), ("own goals", -1.0 * g("ownGoals")),
        ("fouls", 0.03 * g("foulsSuffered") - 0.05 * g("foulsCommitted")),
    ]
    return round(max(3.0, min(10.0, 6.0 + sum(v for _, v in parts))), 1), {k: round(v, 2) for k, v in parts if abs(v) >= 0.005}

def pl(n, one, many=None): n = int(n); return f"{n} {one if n == 1 else (many or one + 'S')}"

def stat_chips(p):
    """The two things that earned the rating: the biggest plus points, said as plain match facts."""
    st = p["st"]; g = lambda k: int(st.get(k) or 0); c = []
    # stats that suit the position (Harry's review, 2 Dec 2026): an attacker shows goals, assists, chances, shots, dribbles before any
    # defending; a keeper shows saves first
    lab = p.get("label") or p.get("slot") or ""; att = lab in ("AM", "RW", "LW", "ST")
    wt = lambda k: (0.8 if k == "goals prevented" else 1) * ((0.15 if k in ("defending", "clean sheet", "passing") else 3 if k in ("goals", "assists") else 1.5) if att else 1) * (4 if lab == "GK" and k == "saves" else 1)
    for k, v in sorted(p["parts"].items(), key=lambda kv: -kv[1] * wt(kv[0])):
        if v <= (0.05 if att and k in ("shots on target", "dribbles", "chances created") else 0.1): continue
        if k == "goals": c.append(pl(g("totalGoals"), "GOAL"))
        elif k == "assists": c.append(pl(g("goalAssists"), "ASSIST"))
        elif k == "saves": c.append(pl(g("saves"), "SAVE"))
        elif k == "clean sheet": c.append("CLEAN SHEET")
        elif k == "penalty saved": c.append("PENALTY SAVED")
        elif k == "goals prevented": c.append(f"{st.get('goalsPrevented', 0):.1f} GOALS PREVENTED")
        elif k == "chances created": c.append(pl(max(0, g("shotAssists") - g("goalAssists")), "CHANCE CREATED", "CHANCES CREATED"))
        elif k == "dribbles": c.append(pl(g("wonContest"), "DRIBBLE WON", "DRIBBLES WON"))
        elif k == "passing": c.append(f"{round(100 * g('accuratePasses') / max(1, g('totalPasses')))}% PASSING")
        elif k == "shots on target": c.append(pl(g("shotsOnTarget"), "SHOT ON TARGET", "SHOTS ON TARGET"))
        elif k == "defending":   # name the biggest one or two real numbers inside the defending block
            opts = sorted([(0.05 * g("effectiveClearance"), pl(g("effectiveClearance"), "CLEARANCE")), (0.12 * g("effectiveTackles"), pl(g("effectiveTackles"), "TACKLE WON", "TACKLES WON")),
                           (0.12 * g("interceptions"), pl(g("interceptions"), "INTERCEPTION")), (0.05 * g("duelsWon"), pl(g("duelsWon"), "DUEL WON", "DUELS WON")),
                           (0.15 * (g("outfielderBlock") or g("blockedShots")), pl(g("outfielderBlock") or g("blockedShots"), "BLOCK"))], key=lambda o: -o[0])
            c += [o[1] for o in opts[:2] if o[0] > 0.1][: (2 if len(c) == 0 else 1)]
    if att and len(c) < 2 and g("totalShots"): c.insert(min(1, len(c)), pl(g("totalShots"), "SHOT"))
    out = []
    for x in c:
        if x not in out: out.append(x)
    return out[:2] or [f"{p['mins']} MINUTES"]

def rate_match(ev):
    d = get(f"https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/summary?event={ev}"); comp = d["header"]["competitions"][0]
    if not comp["status"]["type"].get("completed") and not os.environ.get("ALLOW_PENDING"): return None, []
    teams = {c["team"]["displayName"]: c for c in comp["competitors"]}
    home = next(c for c in comp["competitors"] if c["homeAway"] == "home"); away = next(c for c in comp["competitors"] if c["homeAway"] == "away")
    score = f"{short(home['team']['displayName'])} {home['score']}-{away['score']} {short(away['team']['displayName'])}".upper()
    keys = d.get("keyEvents", []); end = 90; off = {}
    for e in keys:
        v = (e.get("clock") or {}).get("value") or 0; end = max(end, min(100, int(v // 60) + 1))
    for e in keys:
        t = int(((e.get("clock") or {}).get("value") or 0) // 60); typ = e["type"]["type"]; parts = [p["athlete"]["displayName"] for p in e.get("participants", [])]
        if typ == "substitution" and len(parts) >= 2: off[parts[1]] = t
        if typ in ("red-card", "yellow-red-card", "second-yellow-card") and parts: off[parts[0]] = t
    jobs = []
    for r in d["rosters"]:
        tname = r["team"]["displayName"]; me = teams[tname]; them = next(c for n, c in teams.items() if n != tname)
        res = "W" if int(me["score"]) > int(them["score"]) else "L" if int(me["score"]) < int(them["score"]) else "D"
        for p in r["roster"]:
            if not p.get("starter"): continue
            place = int(p.get("formationPlace") or 0); slot = slot_of(r.get("formation"), place, p["position"]["abbreviation"])
            if not slot: print("  ?? no slot for", p["athlete"]["displayName"], r.get("formation"), place, p["position"]["abbreviation"]); continue
            jobs.append((r, me, res, p, place, slot))
    with ThreadPoolExecutor(6) as ex: deeps = list(ex.map(lambda j: deep(ev, j[1]["team"]["id"], j[3]["athlete"]["id"]), jobs))
    out = []
    for (r, me, res, p, place, slot), dp in zip(jobs, deeps):
        st = {s["name"]: s["value"] for s in p.get("stats", [])}; rich = dp is not None
        if dp: st.update({k: v for k, v in dp.items() if v or k not in st})
        nm = p["athlete"]["displayName"]; tname = r["team"]["displayName"]
        mins = int(st.get("minutes") or 0) or max(0, off.get(nm, end))
        rating, parts = rate(slot, st, res, mins)
        out.append({"name": nm, "id": p["athlete"]["id"], "team": tname, "club": short(tname), "jersey": p.get("jersey") or "", "slot": slot,
                    "role": ROLE.get((r.get("formation"), place)) or NAMES[slot], "formation": r.get("formation"), "espn_pos": p["position"]["abbreviation"],
                    "mins": mins, "rating": rating, "parts": parts, "rich": rich, "result": res, "score": score, "event": ev,
                    "g": int(st.get("totalGoals") or 0), "a": int(st.get("goalAssists") or 0),
                    "st": {k: v for k, v in st.items() if v},
                    "logo": (me["team"].get("logos") or [{}])[0].get("href") or f"https://a.espncdn.com/i/teamlogos/soccer/500/{me['team']['id']}.png",
                    "color": "#" + (me["team"].get("color") or "333333"), "alt": "#" + (me["team"].get("alternateColor") or "ffffff")})
    return score, out

# the XI, in reveal order (keeper to attack), with its spot on the pitch: u across (0 left, 1 right), v up the pitch (0 own goal, 1 their goal)
XI = [("GK", "GK", .5, .05), ("RB", "RB", .86, .29), ("CB", "CB", .63, .23), ("CB", "CB", .37, .23), ("LB", "LB", .14, .29),
      ("CM", "CM", .67, .47), ("CM", "CM", .33, .47), ("AM", "AM", .5, .65), ("RW", "RW", .84, .81), ("ST", "ST", .5, .93), ("LW", "LW", .16, .81)]

def pick_xi(players):
    elig = sorted([p for p in players if p["mins"] >= 45], key=lambda p: (-p["rating"], -p.get("formula", 0), -(p["g"] + p["a"]), -p["mins"]))
    used, xi = set(), []
    for label, slot, u, v in XI:
        pool = [p for p in elig if p["slot"] == slot and p["id"] not in used]
        if not pool and slot == "AM": pool = [p for p in elig if p["slot"] == "CM" and p["id"] not in used]   # no number 10 played: a third central midfielder
        if not pool: print("  !! nobody played", slot); continue
        p = pool[0]; used.add(p["id"]); xi.append(dict(p, label=label if p["slot"] == slot else p["slot"], u=u, v=v))
    return xi, elig

# ---------- ratings from a score app (Harry, 2 Dec 2026: "the ratings should be read through the score apps, say Sofascore")
# ratings-input/<date>.json = [{match, team, player, position, rating, source: "Sofascore"}], typed in from Harry's phone screenshots of
# each game's line-up view (Sofascore and FotMob block this machine, and we do not work around their blocks).
# The rating comes from the file; the place on the pitch still comes from ESPN's line-up. Names are matched loosely (accents, initials).
TRANS = str.maketrans({"đ": "dj", "Đ": "Dj", "ø": "o", "Ø": "O", "ł": "l", "Ł": "L", "ß": "ss", "æ": "ae", "Æ": "Ae", "ı": "i", "ð": "d", "þ": "th"})
def norm(n): return re.sub(r"[^a-z]+", " ", unicodedata.normalize("NFKD", (n or "").translate(TRANS)).encode("ascii", "ignore").decode().lower()).strip()

def load_input(dates, out):
    rows, files = [], []
    for base in ([os.environ["RATINGS_INPUT"]] if os.environ.get("RATINGS_INPUT") else [out + "/ratings-input", os.path.dirname(out) + "/ratings-input"]):
        for f in ([base] if base.endswith(".json") else [f"{base}/{d}.json" for d in dates] + [f"{base}/{','.join(dates)}.json"]):
            if os.path.exists(f) and f not in files: files.append(f); rows += json.load(open(f))
    return rows, files

def load_bps(dates):
    """Source 2: the Premier League's own Bonus Points System (BPS, Opta-based), from the official Fantasy Premier League API (open, no key).
    One row per player per fixture that kicked off on these dates and has finished. Shown on screen as BPS, never turned into a mark out of 10."""
    try:
        boot = get("https://fantasy.premierleague.com/api/bootstrap-static/"); fx = get("https://fantasy.premierleague.com/api/fixtures/")
    except Exception as e:
        print("  Fantasy PL API not reachable:", str(e)[:80]); return []
    days = {f"{d[:4]}-{d[4:6]}-{d[6:]}" for d in dates}; teams = {t["id"]: t["name"] for t in boot["teams"]}; el = {e["id"]: e for e in boot["elements"]}
    rows = []
    for f in fx:
        if (f.get("kickoff_time") or "")[:10] not in days or not (f.get("finished") or f.get("finished_provisional") or ((f.get("started") and (f.get("minutes") or 0) >= 90) or (os.environ.get("ALLOW_PENDING") and f.get("started")))): continue
        bps = next((x for x in f.get("stats", []) if x["identifier"] == "bps"), None)
        if not bps: continue
        for side, tid in (("h", f["team_h"]), ("a", f["team_a"])):
            for b in bps[side]:
                e = el.get(b["element"])
                if e: rows.append({"match": f"{teams[f['team_h']]} v {teams[f['team_a']]}", "team": teams[tid], "player": f"{e['first_name']} {e['second_name']}", "alt": e["web_name"],
                                   "position": {1: "GK", 2: "DEF", 3: "MID", 4: "FWD"}.get(e["element_type"], ""), "rating": b["value"], "source": "BPS", "gw": f.get("event")})
    return rows

# BPS -> a mark out of 10 (Harry, 2 Dec 2026: "convert bps into /10 ... and say based on official premier league data").
# One fixed curve for every position, straight lines between these points. Calibrated on gameweeks 10 to 12 (606 starters with 60+ minutes):
# BPS 3 = 10th percentile, 7 = 25th, 13 = median, 23 = 75th, 34 = 90th, 45 = 98th, best of a round 64 to 69.
BPS_CURVE = [(-5, 4.5), (0, 5.4), (7, 6.1), (13, 6.6), (23, 7.4), (34, 8.2), (45, 8.9), (55, 9.4), (65, 9.8), (75, 10.0)]
def bps_rating(bps, mins):
    c = BPS_CURVE
    if bps <= c[0][0]: r = c[0][1]
    elif bps >= c[-1][0]: r = c[-1][1]
    else:
        (x0, y0), (x1, y1) = next((a, b) for a, b in zip(c, c[1:]) if a[0] <= bps <= b[0]); r = y0 + (y1 - y0) * (bps - x0) / (x1 - x0)
    r = 6.0 + (r - 6.0) * min(1.0, mins / 60)   # under 60 minutes: pulled towards 6.0 in step with the minutes played
    return round(max(4.5, min(10.0, r)), 1)

def match_input(rows, players):
    """Give each ESPN starter his rating from the input rows. Returns (source name, table lines, problems)."""
    import difflib
    teams = sorted({p["team"] for p in players})
    def team_of(t):
        nt = norm(t); best = max(teams, key=lambda x: max(difflib.SequenceMatcher(None, nt, norm(x)).ratio(), difflib.SequenceMatcher(None, nt, norm(short(x))).ratio(),
                                                             0.95 if nt and (nt in norm(x) or norm(short(x)) in nt) else 0))
        sc = max(difflib.SequenceMatcher(None, nt, norm(best)).ratio(), difflib.SequenceMatcher(None, nt, norm(short(best))).ratio(), 0.95 if nt and (nt in norm(best) or norm(short(best)) in nt) else 0)
        return best if sc >= 0.6 else None
    def score(inp, full):
        a, b = norm(inp).split(), norm(full).split()
        if not a or not b: return 0
        if a == b: return 1.0
        ja, jb = " ".join(a), " ".join(b); r = difflib.SequenceMatcher(None, ja, jb).ratio()
        if ja.replace(" ", "") == jb.replace(" ", ""): return 0.97                                   # "Da Silva" / "Dasilva"
        if len(a) == 1 or len(b) == 1:                                                                # one name on one side: "Longstaff", "Rayan"
            return max(r, 0.9) if (a[-1] == b[-1] or (len(a) == 1 and a[0] in b) or (len(b) == 1 and b[0] in a) or ja.replace(" ", "") == b[-1] or jb.replace(" ", "").endswith(ja)) else r
        if a[-1] == b[-1] or jb.endswith(" ".join(a[1:])):                                            # same surname(s)
            first_ok = (len(a[0]) <= 2 and b[0].startswith(a[0][0])) or a[0] == b[0] or difflib.SequenceMatcher(None, a[0], b[0]).ratio() >= 0.8
            return max(r, 0.93 if first_ok else 0.7)
        if set(b) <= set(a) or set(a) <= set(b): return max(r, 0.9)                                   # a long full name that holds the short one
        if any(len(x) >= 5 and x in b for x in a): return max(r, 0.82)                                # one distinctive name in common ("Fatawu")
        return r
    src = sorted({(r.get("source") or "").strip() for r in rows if r.get("source")}); src = " / ".join(src) or "score app"
    lines, bad, pairs = [], [], []
    for r in rows:
        tm = team_of(r.get("team", "")); pool = [p for p in players if p["team"] == tm] if tm else []
        cand = sorted(((max(score(r["player"], p["name"]), score(r["alt"], p["name"]) if r.get("alt") else 0), p) for p in pool), key=lambda x: -x[0])
        if cand and cand[0][0] >= 0.8 and (len(cand) == 1 or cand[0][0] - cand[1][0] >= 0.05): pairs.append((cand[0][0], r, cand[0][1]))
        else: bad.append(f"{r.get('team')}: {r['player']} ({r.get('rating')})" + (f" ~ {cand[0][1]['name']}?" if cand and cand[0][0] >= 0.6 else " (not a starter in ESPN's line-up, or the team is not matched)"))
    for sc, r, p in sorted(pairs, key=lambda x: -x[0]):   # best name match first: one row per starter
        if "src" in p: bad.append(f"{r.get('team')}: {r['player']} ({r.get('rating')}) (not a starter in ESPN's line-up: the nearest name, {p['name']}, already has his own row)"); continue
        try:
            val = round(float(r["rating"]), 1)
            if r.get("source") == "BPS": p["bps"] = int(val); val = bps_rating(val, p["mins"])
        except Exception: bad.append(f"{r.get('team')}: {r['player']} has no number ({r.get('rating')!r})"); continue
        p["formula"] = p["rating"]; p["rating"] = val; p["src"] = r.get("source") or src; p["input_name"] = r["player"]; p["input_pos"] = r.get("position", "")
        lines.append(f"| {short(p['team'])} | {r['player']}{' (BPS ' + str(p['bps']) + ', ' + str(p['mins']) + ' min)' if 'bps' in p else ''} | {p['name']} | {r.get('position', '')} | {p['slot']} | **{val}** | {p['formula']} |")
    return src, lines, bad

def fetch(url, path):
    if not os.path.exists(path):
        try: open(path, "wb").write(get(url, binary=True))
        except Exception: return None
    return path

def photo_of(p):
    d = f"{PHOTOS}/{slug(p['name'])}"
    if os.path.exists(d + "/meta.json"):
        m = json.load(open(d + "/meta.json"))
        if m.get("status") == "ok" and os.path.exists(d + "/cut.png") and not m.get("rejected"): return d + "/cut.png", m
    return None, None

def portrait_of(p):
    """Second picture source (2 Dec 2026, after Wikimedia refused this machine): the game's own self-hosted player portrait
    (Supabase bucket tierlist-images/player-portraits, found through the live site's public player search). 120 px, so it is only
    used small: the head on the pitch and a roundel on the shirt card. Matched by name AND club; checked by eye before posting.
    NOTE: these portraits came from SoFIFA (EA's player photos), not a free licence."""
    import difflib, urllib.parse
    d = f"{PHOTOS}/{slug(p['name'])}"; f = d + "/portrait.png"; mj = d + "/portrait.json"
    if os.path.exists(mj):
        m = json.load(open(mj)); return (f, m) if m.get("ok") and not m.get("rejected") and os.path.exists(f) else (None, None)
    if os.environ.get("PORTRAITS", "1") != "1": return None, None
    os.makedirs(d, exist_ok=True); m = {"ok": False, "name": p["name"]}
    try:
        best = None
        for q in dict.fromkeys([p["name"], p["name"].split(" ")[-1], p["name"].split(" ")[0]]):
            res = get("https://knowitball.co.uk/api/star/player-search?q=" + urllib.parse.quote(q), timeout=30).get("results", [])
            for r in res:
                nm = max(difflib.SequenceMatcher(None, norm(r["name"]), norm(p["name"])).ratio(), 0.9 if set(norm(p["name"]).split()) <= set(norm(r["name"]).split()) else 0)
                a, b = norm(r["name"]).replace(".", "").split(), norm(p["name"]).split()
                if len(a) >= 2 and len(b) >= 2 and len(a[0]) == 1 and a[0] == b[0][:1] and a[1:] == b[-len(a[1:]):]: nm = max(nm, 0.88)   # "R. Yates" = Ryan Yates
                cl = max(difflib.SequenceMatcher(None, norm(r.get("club") or ""), norm(p["team"])).ratio(), difflib.SequenceMatcher(None, norm(r.get("club") or ""), norm(short(p["team"]))).ratio())
                if nm >= 0.85 and cl >= 0.7 and "/player-portraits/" in (r.get("image") or "") and (not best or nm + cl > best[0]): best = (nm + cl, r)
            if best: break
        if best:
            r = best[1]; open(f, "wb").write(get(r["image"], binary=True)); m.update({"ok": True, "sofifaId": r["sofifaId"], "matched_name": r["name"], "matched_club": r.get("club"), "url": r["image"]})
        else: m["why"] = "no player with this name at this club has a self-hosted portrait"
    except Exception as e:
        print("  portrait lookup failed for", p["name"], str(e)[:80]); return None, None
    json.dump(m, open(mj, "w"), ensure_ascii=False, indent=1); return (f, m) if m["ok"] else (None, None)

def main():
    dates = sys.argv[1].split(","); OUT = os.path.abspath(sys.argv[2]); WORK = os.path.abspath(sys.argv[3])
    os.makedirs(OUT, exist_ok=True); os.makedirs(WORK + "/img", exist_ok=True)
    events, pending = [], []
    for dt in dates:
        for e in get(f"https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard?dates={dt}").get("events", []):
            done = e["status"]["type"].get("completed"); print(dt, e["name"], "FINISHED" if done else "NOT FINISHED: " + e["status"]["type"]["name"])
            (events if done or (os.environ.get("ALLOW_PENDING") and e["status"]["type"].get("state") == "in") else pending).append(e["id"])
    if not events: sys.exit("no finished matches on " + ",".join(dates))
    if pending and not os.environ.get("ALLOW_PENDING") and not os.environ.get("FINISHED_ONLY"): sys.exit(f"{len(pending)} match(es) not finished yet: wait, or set ALLOW_PENDING=1")
    players, scores = [], []
    for ev in events:
        sc, ps = rate_match(ev)
        if sc: scores.append(sc); players += ps
    poor = [p["name"] for p in players if not p["rich"]]
    if poor: print(f"  !! {len(poor)} players only have ESPN's short stat line (no defending numbers):", ", ".join(poor[:8]))
    # where the number on screen comes from: 1 a score app's ratings typed into ratings-input/ (Sofascore) · 2 the official BPS · 3 our formula
    want = os.environ.get("SOURCE", "auto"); rows_in, files_in = load_input(dates, OUT) if want in ("auto", "input") else ([], []); source = None; bps = False
    if not rows_in and want in ("auto", "bps"):
        rows_in = load_bps(dates); bps = bool(rows_in); files_in = [REPO + "/(Fantasy PL API: fixtures + bootstrap-static)"] if bps else []
        if bps: print("no ratings-input file: using the official BPS (turned into a mark out of 10), gameweek", sorted({r["gw"] for r in rows_in}))
    if rows_in:
        source, lines, bad = match_input(rows_in, players)
        if bps: source = "official Premier League data (BPS)"; bad = [b for b in bad if "not a starter" not in b]   # BPS lists the substitutes too
        none = [f"{p['name']} ({short(p['team'])})" for p in players if "src" not in p and any(q["event"] == p["event"] and "src" in q for q in players)]
        if none: bad.append("starters with no number in the source: " + ", ".join(none))
        missing = sorted({p["score"] for p in players if "src" not in p and not any(q["event"] == p["event"] and "src" in q for q in players)})
        chk = [f"## Input check: {len(lines)} of {len(rows_in)} rows matched to an ESPN starter (ratings: {source})", "", "Files: " + ", ".join(os.path.relpath(f, REPO) for f in files_in), "",
               "| Club | Name in the input | ESPN starter | Their pos | Our slot | Rating | (our formula) |", "|---|---|---|---|---|---|---|"] + lines
        if bad: chk += ["", "**Not matched (check the spelling or the team):**"] + ["- " + b for b in bad]
        if missing: chk += ["", "**Games with no ratings in the input (their players cannot be picked):**"] + ["- " + m for m in missing]
        open(OUT + "/input-check.md", "w").write("\n".join(chk) + "\n"); print("\n".join(chk))
        if "--check-input" in sys.argv: return
        players = [p for p in players if "src" in p]   # one source for the whole XI: never mix their ratings with ours
    else:
        print("no ratings-input file for", ",".join(dates), "-> FALLBACK: the Knowitball formula (labelled as ours on screen)")
        if "--check-input" in sys.argv: return
    xi, elig = pick_xi(players)
    if "--candidates" in sys.argv:   # during the matches: who is leading each position right now, so their photos are fetched first
        n = int(sys.argv[sys.argv.index("--candidates") + 1]); seen = []
        for slot in ("GK", "RB", "CB", "LB", "CM", "AM", "RW", "LW", "ST"):
            seen += [f"{p['name']}|{p['team']}" for p in [q for q in elig if q["slot"] == slot][: n * (2 if slot in ("CB", "CM") else 1)]]
        open(WORK + "/candidates.txt", "w").write("\n".join(seen) + "\n"); print(len(seen), "candidates ->", WORK + "/candidates.txt"); return
    if "--photos" in sys.argv:   # fetch any missing XI photo now (slow, polite); normally the pre-fetch did this during the matches
        import subprocess
        subprocess.run([sys.executable, REPO + "/scripts/matchday/photos2.py", "--names"] + [f"{p['name']}|{p['team']}" for p in xi], check=False)
    # the check table
    L = ["| Pos | Player | Club | Rating | Earned by | How the points add up |", "|---|---|---|---|---|---|"]
    row = lambda p, pos: f"| {pos} | {p['name']} | {p['club']} | {('BPS ' + str(p['bps']) + ' → ') if 'bps' in p else ''}**{p['rating']}** | {', '.join(stat_chips(p)).lower()} | " + ", ".join(f"{k} {v:+.2f}" for k, v in sorted(p["parts"].items(), key=lambda kv: -abs(kv[1]))[:6]) + " |"
    T = ["## Team of the night (" + ", ".join(dates) + ") · ratings: " + (source or "Knowitball formula (fallback)"), ""] + L + [row(p, p["label"]) for p in xi] + ["", "## Top 5 in every position", ""] + L
    for slot in ("GK", "RB", "CB", "LB", "CM", "AM", "RW", "LW", "ST"):
        T += [row(p, slot) for p in [q for q in elig if q["slot"] == slot][:5]]
    open(OUT + "/table.md", "w").write("\n".join(T) + "\n"); print("\n".join(T[: 4 + len(xi)]))
    json.dump({"dates": dates, "ratings_source": source or "Knowitball formula (fallback)", "matches": scores, "xi": xi, "all": elig}, open(OUT + "/ratings2.json", "w"), ensure_ascii=False, indent=1)
    rows, credits = [], []
    for i, p in enumerate(xi):
        cut, m = photo_of(p); badge = fetch(p["logo"], f"{WORK}/img/club-{slug(p['team'])}.png")
        if m: credits.append(f"{p['name']}: {m['author']} ({m['licence']})")
        por, pm = (None, None) if cut else portrait_of(p)
        if por:   # Harry, 2 Dec 2026: "use images where u can": the game portrait is the big picture too (120 px, made 4 times bigger)
            from PIL import Image, ImageFilter
            big = os.path.dirname(por) + "/portrait-big.png"
            if not os.path.exists(big): Image.open(por).convert("RGBA").resize((480, 480), Image.LANCZOS).filter(ImageFilter.UnsharpMask(2, 60, 2)).save(big)
            cut, m = big, {"face_cut": [150, 96, 180, 230], "author": "EA Sports FC", "licence": "via Knowitball"}
        rows.append({"i": i, "label": p["label"], "role": p["role"], "name": p["name"], "club": p["club"], "rating": p["rating"], "stats": stat_chips(p), "score": p["score"],
                     "jersey": str(p["jersey"]), "u": p["u"], "v": p["v"], "color": p["color"], "alt": p["alt"],
                     "cut": "file://" + cut if cut else None, "portrait": "file://" + por if por else None, "face": (m or {}).get("face_cut"), "credit": (f"Picture: {m['author']}" if por else f"Photo: {m['author']}, {m['licence']}") if m else None,
                     "badge": "file://" + badge if badge else None})
        print(f"{p['label']:3} {p['rating']:4} {p['name']:26} {p['club']:12} {' + '.join(stat_chips(p)):40} photo={'game portrait (' + pm['matched_name'] + ', ' + str(pm['matched_club']) + ')' if por else 'yes' if cut else 'shirt card'}")
    ds = [datetime.date(int(d[:4]), int(d[4:6]), int(d[6:])) for d in dates]
    when = ds[0].strftime("%-d %b").upper() if len(ds) == 1 else f"{ds[0].day}–{ds[-1].strftime('%-d %b').upper()}"
    night = len(ds) == 1
    A = "file://" + REPO + "/docs/marketing/videos/r01-ballon-ranking-assets"
    for r in rows: r["small"] = bool(r.get("portrait"))   # layout 3: a 120 px headshot goes in a frame, not stretched across the screen
    data = {"mode": "xi", "podium": A + "/podium_cut.png", "panel": A + "/gold_panel.png", "stadiums": [A + f"/stadium/s{i}.jpg" for i in (1, 2, 3)],
            "playerH": 900, "playerW": 760, "playerTop": 286, "playerX": 800, "timing3": {"t0": 0.3, "step": 2.7, "hold": 1.6, "end": 3.0},
            "title": os.environ.get("TITLE") or ("TEAM OF THE NIGHT" if night else "TEAM OF THE WEEKEND"), "sub": f"PREMIER LEAGUE · {when}",
            "rows": rows, "matches": scores, "source": source, "decimals": 1, "from": 6,
            "label": "MATCH RATING" if source else "KNOWITBALL RATING",
            "labelSub": ["BASED ON OFFICIAL", "PREMIER LEAGUE DATA"] if bps else [f"Ratings: {source}"] if source else ["OUR FORMULA · NOT OFFICIAL"],
            "hookSub": "RATINGS BASED ON OFFICIAL PREMIER LEAGUE DATA" if bps else f"EVERY STARTER · RATINGS: {source.upper()}" if source else "EVERY STARTER RATED · KNOWITBALL RATINGS",
            "hookWord": "RATED",
            "foot": "Ratings based on official Premier League data" if bps else f"Ratings: {source} · stats: ESPN" if source else "KNOWITBALL RATING: OUR FORMULA FROM MATCH STATS, NOT OFFICIAL",
            "stadium": A + "/stadium/s2.jpg",
            "icon": "file://" + REPO + "/public/brand/knowitball-icon.png", "credits": credits,
            "timing": {"intro": 1.5, "step": 2.4, "xi": 4.4, "bait": 2.2, "end": 3.0}}
    T_ = data["timing"]; data["duration"] = round(T_["intro"] + len(rows) * T_["step"] + T_["xi"] + T_["bait"] + T_["end"], 2)
    json.dump(data, open(WORK + "/data2.json", "w"), ensure_ascii=False, indent=1)
    print("matches:", len(scores), "| starters rated:", len(elig), "| photos:", sum(1 for r in rows if r["cut"]), "of", len(rows), "| video", data["duration"], "s")

if __name__ == "__main__":
    main()

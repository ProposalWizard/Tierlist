"""Follow the game from ESPN's public match feed (no login). City v Chelsea = event 401878742.

  python3 live.py            score, every key event (goals, cards, subs), the last 12 commentary lines
  python3 live.py --sync     also writes the score, status and both starting XIs into match.json
  python3 live.py --stats    the team stats (possession, shots, xG where ESPN has it)
  python3 live.py --watch    prints each NEW key event as it happens (checks every 45 s; run it in the background)
  python3 live.py --event <id>   another game (tested on 401879212, Everton 2-2 Fulham, 6 Dec 2026)
A fact from this feed is one source. Before a number goes on screen, check it against a second (BBC live text).
"""
import json, os, sys, time, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
EVENT = sys.argv[sys.argv.index("--event") + 1] if "--event" in sys.argv else "401878742"
URL = f"https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/summary?event={EVENT}"

def get():
    with urllib.request.urlopen(URL, timeout=20) as r: return json.load(r)

def head(d):
    c = d["header"]["competitions"][0]; comp = {x["homeAway"]: x for x in c["competitors"]}
    st = c["status"]["type"]; clock = c["status"].get("displayClock", "")
    return comp["home"]["team"]["displayName"], comp["home"].get("score", "0"), comp["away"]["team"]["displayName"], comp["away"].get("score", "0"), st["name"], clock

def key_events(d):
    out = []
    for k in d.get("keyEvents", []):
        ty = k.get("type", {}).get("text", ""); tx = k.get("text") or ""
        if ty in ("Start Delay", "End Delay") or not tx: continue
        out.append((k.get("clock", {}).get("displayValue", ""), ty, tx, k.get("id", tx)))
    return out

def lineups(d):
    out = {}
    for r in d.get("rosters", []):
        side = r.get("homeAway"); xi = [dict(name=p["athlete"]["displayName"], short=p["athlete"].get("shortName", ""), pos=p.get("position", {}).get("abbreviation", ""),
                                             place=p.get("formationPlace", ""), shirt=p.get("jersey", "")) for p in r.get("roster", []) if p.get("starter")]
        out[side] = dict(formation=r.get("formation", ""), xi=xi)
    return out

def stats(d, by_side=False):
    out = {}
    for t in d.get("boxscore", {}).get("teams", []):
        out[t.get("homeAway") if by_side else t["team"]["displayName"]] = {s["label"]: s["displayValue"] for s in t.get("statistics", [])}
    return out

def show(d, n=12):
    h, hs, a, as_, st, clock = head(d); print(f"{h} {hs}-{as_} {a}   [{st} {clock}]\n")
    for c, ty, tx, _ in key_events(d): print(f"{c:>7}  {ty:14s} {tx}")
    com = d.get("commentary", [])
    if com:
        print("\nlatest commentary:")
        for x in com[-n:]: print(f"{x.get('time', {}).get('displayValue', ''):>7}  {x.get('text', '')}")

if __name__ == "__main__":
    a = sys.argv[1:]
    if "--watch" in a:
        seen = set()
        while True:
            try:
                d = get(); h, hs, aw, as_, st, clock = head(d)
                for c, ty, tx, i in key_events(d):
                    if i not in seen: seen.add(i); print(f"[{h} {hs}-{as_} {aw}] {c} {ty}: {tx}", flush=True)
                if st == "STATUS_FULL_TIME": print("FULL TIME", flush=True); break
            except Exception as e: print("feed error:", e, flush=True)
            time.sleep(45)
        sys.exit()
    d = get(); show(d)
    if "--stats" in a: print(json.dumps(stats(d), indent=1))
    if "--sync" in a:
        p = HERE + "/match.json"; m = json.load(open(p)); h, hs, aw, as_, st, clock = head(d)
        m["score"] = [int(hs or 0), int(as_ or 0)]; m["status"] = st; lu = lineups(d)
        if lu: m["lineups"] = lu
        hn, an = h, aw; evs = []
        for c, ty, tx, _ in key_events(d):
            low = ty.lower(); mn = int("".join(ch for ch in c.split("'")[0] if ch.isdigit()) or 0)
            team = "home" if f"({hn})" in tx else ("away" if f"({an})" in tx else None)
            who = tx.split("Goal! ")[-1].split(". ", 1)[-1].split(" (")[0] if "goal" in low else tx.split(" (")[0]
            if "goal" in low and team: evs.append(dict(min=mn, team=team, who=who.split()[-1], kind="goal", text=tx))
            if "own goal" in low and team: evs[-1]["team"] = "away" if team == "home" else "home"
            if "red card" in low and team: evs.append(dict(min=mn, team=team, who=who.split()[-1], kind="red", text=tx))
        m["events"] = evs
        st_ = stats(d, by_side=True)
        if st_: m["stats"] = st_
        json.dump(m, open(p, "w"), indent=1, ensure_ascii=False); print("\nmatch.json updated:", m["score"], st, {k: v["formation"] for k, v in lu.items()})

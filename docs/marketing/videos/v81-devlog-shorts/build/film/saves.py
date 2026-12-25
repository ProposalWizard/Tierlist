"""The two saves for short 2's awards night, from one season played by today's game.

  npx tsx sim.mts 0 7 1 public/v81/after.json       (in the copy; sim.mts.txt, seed 7, today's rules)
  python3 saves.py public/v81/after.json            -> after4.json (as played) and before4.json (Khusanov typed in on 24)

No faces go in. The season is written down as season 4: the game picks the skin and hair of other clubs' winners by season,
and in 4 it draws both men about right (looks.py). Goals and clubs are not touched by that."""
import json, os, sys

src = sys.argv[1]; d = os.path.dirname(src)
bare = lambda o: {k: bare(v) for k, v in o.items() if k not in ("image", "portrait")} if isinstance(o, dict) else [bare(x) for x in o] if isinstance(o, list) else o
c = bare(json.load(open(src))); c["season"] = c["lastSeasonAwardStats"]["season"] = 4; json.dump(c, open(f"{d}/after4.json", "w"))
a = c["lastSeasonAwardStats"]; kh = {"name": "Abdukodir Khusanov", "club": "Manchester City", "isYou": False, "value": 24}   # patch note 0.37; 24 = lib/star/leagueSquads.ts:162-166
a["nominees"]["goldenBoot"] = [kh] + a["nominees"]["goldenBoot"][:2]; a["goldenBoot"] = kh; json.dump(c, open(f"{d}/before4.json", "w"))
for n in ("after4", "before4"): print(n, [(x["name"], x["value"]) for x in json.load(open(f"{d}/{n}.json"))["lastSeasonAwardStats"]["nominees"]["goldenBoot"]])

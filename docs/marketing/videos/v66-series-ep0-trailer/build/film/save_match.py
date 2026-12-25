"""python3 save_match.py <save in> <save out> <week>  -> the same career with that league game next (the games before it are marked played, nothing else changes)"""
import json, sys
a, b, w = sys.argv[1], sys.argv[2], int(sys.argv[3]); c = json.load(open(a))
for f in c["fixtures"]: f["played"] = not (f["week"] == w and not f.get("kind")) if (f.get("week") or 0) <= w else f["played"]
c["week"] = w; json.dump(c, open(b, "w")); print(b, [f for f in c["fixtures"] if f["week"] == w])

"""v55: print the YouTube chapter list from the current timings (paste into ../upload.md).  python3 chapters55.py"""
import json, os
REC = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + "/../../../../../.recordings/v55-slip2")
T = json.load(open(os.environ.get("V55_RUN", REC + "/v6") + "/timings.json"))["lines"]      # an older cut: V55_RUN=.recordings/v55-slip2/v5
for i, r in enumerate(T):
    if i == 0 or r["chapter"] != T[i - 1]["chapter"]:
        t = 0.0 if i == 0 else T[i - 1]["start"] + T[i - 1]["dur"] + 0.05
        print(f"{int(t // 60)}:{int(t % 60):02d} {r['chapter'].capitalize()}")

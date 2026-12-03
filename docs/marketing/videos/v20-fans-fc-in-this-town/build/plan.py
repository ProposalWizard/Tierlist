import json
W = json.load(open('words_out.json')); S = json.load(open('segs.json'))
BIG = {"club", "catch", "sunday", "premier", "league", "name", "wins"}
out = []; i = 0
while i < len(W):
    w, s, e = W[i]
    if w.lower() == "most" and W[i + 1][0].lower() == "liked": w = "most-liked"; e = W[i + 1][2]; i += 1
    else: w = w.rstrip(".,?") if w not in ("goal?",) else w
    if w not in ("Sunday", "Premier", "League", "Here's"): w = w.lower()
    if w == "Here's": w = "here's"
    out.append({"w": w, "t": s, "end": e, "big": w.lower() in BIG}); i += 1
P = {"words": [o for o in out if o["t"] < S["endcardAt"]], "wordsTo": S["endcardAt"], "capY": 1190, "cuts": sorted([g["t0"] for g in S["segs"]] + [S["endcardAt"]]),
     "topText": "comment a club name 👇", "topTo": S["endcardAt"], "tags": S.get("tags", [])}
json.dump(P, open('plan.json', 'w'), indent=1); print([o["w"] for o in P["words"]])

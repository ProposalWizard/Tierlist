"""v32 (copied from v7). Beat landing against the bed's grid (BEAT_LEN, BEAT_PHASE in build7). --write: work out each nudge (at most 0.1 s, the
voice never moves) from the un-nudged timing and save nudge_<V>.json; without it: report the distances as built."""
import sys, os, json
sys.path.insert(0, "/home/user/Tierlist/docs/marketing/videos/v32-raphinha-explainer")
import build as b
beat, ph = b.BEAT_LEN, b.BEAT_PHASE
def dist(t): return ((t - ph + beat / 2) % beat) - beat / 2
ev = {}                                    # key -> (time, nudge key)
for k in b.LINES[1:]:
    if k in b.CARDS: ev[f"card slam {k}"] = (b.card_window(k)[0] + b.CARD_IN, k)
    else: ev[f"cut into {k}"] = (b.SS[k], k)
ev["Mbappé reveal flash"] = (b.START["reveal"] + b.REV0, "reveal")
ev["reveal -> 3D bars"] = (b.START["reveal"] + b.REV, "rev3d")
ev["punch-in"] = (b.START["reveal"] + b._tp(), "punch")
if "--write" in sys.argv:
    nd = {key: round(max(-0.1, min(0.1, b.NUDGE.get(key, 0.0) - dist(t))), 3) for t, key in ev.values()}   # refine on what is built
    json.dump(nd, open(f"{b.SCRATCH}/nudge_{b.VARIANT}.json", "w"), indent=1); print(nd); sys.exit()
n = 0
for k, (t, _) in ev.items():
    d = dist(t); ok = abs(d) <= 0.06; n += ok; print(f"{b.VARIANT} {k:22s} {t:6.2f} s  {d*1000:+5.0f} ms {'ON' if ok else 'off'}")
print(f"{b.VARIANT}: {n}/{len(ev)} within 60 ms of a beat")

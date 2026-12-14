"""Teleprompter for Harry: the v32 prompter page with this script's lines. python3 make_prompter.py -> teleprompter.html
Each line shows its key (L01 ...): say "Take" + the key before each try if you record one long take (split55.py)."""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + "/..")
from vo55 import lines
src = open(HERE + "/../../../v32-raphinha-explainer/long/prompter/teleprompter.html").read()
L = [{"k": k, "c": c, "t": t} for k, c, t in lines()]
src = re.sub(r"const LINES=\[.*?\];", lambda m: "const LINES=" + json.dumps(L, ensure_ascii=False) + ";", src, count=1, flags=re.S)
src = src.replace("Raphinha Teleprompter", "Slip Part 2 Teleprompter").replace("raph-prompter", "slip2-prompter")
nw = sum(len(x["t"].split()) for x in L)
src = re.sub(r"<b>Raphinha long · \d+ lines · about \d+ words\.</b>", f"<b>The Slip, Part 2 · {len(L)} lines · about {nw} words.</b>", src)
open(HERE + "/teleprompter.html", "w").write(src); print("teleprompter.html", len(L), "lines")

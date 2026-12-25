"""One teleprompter page with everything Harry reads for Saturday 26 December 2026: the Bellingham film and its short.
Two recordings, one sitting. The words are read from each video's own files, so nothing is typed twice.

    python3 build_sat.py        writes lines-sat.json and sat-26-dec.html (one page, works on a phone)

Then: recording 1 -> v55 long/drop_in.py · 2 -> drop_in.py --short."""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); V = os.path.join(HERE, "..")
sys.path.insert(0, os.path.join(V, "_shared")); import kit_prompter
out = []
def part(n, name, rows):
    for i, (k, c, t, q) in enumerate(rows):
        first = f"RECORDING {n} OF 2. " + ("Press record." if n == 1 else "Stop the last one, start a new one.") if not i else ""
        out.append({"k": f"{n}.{k}", "c": f"{n} of 2 · {name}" + (f" · {c}" if c else ""), "t": t, "q": " ".join(x for x in (first, q) if x)})
src = open(os.path.join(V, "v55-slip-part2/long/prompter/teleprompter.html")).read()
L = json.loads(re.search(r"const LINES\s*=\s*(\[.*?\]);", src, re.S).group(1))
NOTE = {"Q1": "Lens up. A small beat after 'cheating'.", "O2": "A small beat between the four names."}
part(1, "BELLINGHAM, FULL VIDEO", [(x["k"], x["c"], x["t"], NOTE.get(x["k"], "")) for x in L])
md = open(os.path.join(V, "v55-slip-part2/short-v2.md")).read()
S = re.findall(r"^> \{(B\d+)\}(?: \([^)]*\))? (.+)$", md, re.M); assert len(S) == 9, len(S)
B0 = "Is Jude Bellingham cheating? The case for and against, in forty seconds."      # version B's opening line, for the Facebook A/B test
part(2, "BELLINGHAM, SHORT", [(k, "", t, "") for k, t in S] + [("B0", "", B0, "A second opening for the Facebook test. Read it as if it's the very first line.")])
# 25 Dec: the three devlog shorts are on hold, their framing changed (RUL-KIB-022).
json.dump(out, open(os.path.join(HERE, "lines-sat.json"), "w"), ensure_ascii=False, indent=1)
kit_prompter.build(os.path.join(HERE, "lines-sat.json"), os.path.join(HERE, "sat-26-dec.html"), "Saturday's reading")

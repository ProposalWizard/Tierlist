"""v55: no shot under 1.2 s, whatever pace Harry reads at (25 Dec 2026).  V55_RUN=<run> python3 fit55.py <voice folder> [--short]
The pictures change on his words, so a quick reading makes short shots: with the guide voice as a test take, Welbeck got 1.09 s. This makes the
pause just before the next picture's word longer (never more than needed, cut at the quietest point between two words), builds the timings again,
and repeats until every shot passes (the short: 1.1 s, its quickest beat with the guide voice is 1.17). What it added is in <run>/fit.json; delete that file to start again."""
import json, os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); RUN = os.environ["V55_RUN"]; FIT = RUN + "/fit.json"; SHORT = "--short" in sys.argv; LEAST = 1.1 if SHORT else 1.2; NEED = LEAST + 0.03
CWD = HERE + "/../short" if SHORT else HERE; BUILD = "short55.py" if SHORT else "build55.py"
def sh(*a): subprocess.run(["python3", *a], check=True, cwd=CWD, stdout=subprocess.DEVNULL)
def times(folder): subprocess.run(["python3", *(["short55.py", "--times"] if SHORT else ["timings55.py", folder])], check=True, cwd=CWD)
def main(folder):
    if os.path.exists(FIT): os.remove(FIT)
    fit = dict(after={}, beats={}); times(folder)
    for turn in range(8):
        sh(BUILD, "--shots", RUN + "/shots.json"); short = [s for s in json.load(open(RUN + "/shots.json")) if s["dur"] < LEAST]
        if not short: print(f"every shot is {LEAST} s or longer ({'nothing added' if not turn else 'fixed in ' + str(turn) + ' turn(s)'})"); os.remove(RUN + "/shots.json"); return
        for s in short:
            x = round(NEED - s["dur"], 3); print(f"   {s['name']} at {s['start']:.1f} s is {s['dur']:.2f} s: +{x:.2f} s")
            if s["next"] and s["word"]: k, i = s["next"], s["word"]                      # the next picture starts on a word inside a line
            elif s["next"] and s["next"] != s["last"]: fit["after"][s["last"]] = round(fit["after"].get(s["last"], 0) + x, 3); continue      # ... on a new line: wait before it
            else: k, i = s["last"], None                                                 # a chapter card: hold the end of the line
            b = fit["beats"].setdefault(k, []); old = next((q for q in b if q[0] == i), None)
            if old: old[1] = round(old[1] + x, 3)
            else: b.append([i, x])
        json.dump(fit, open(FIT, "w"), indent=1); times(folder)
    raise SystemExit(f"still short shots after 8 turns: run {BUILD} --list and look")
if __name__ == "__main__": main(sys.argv[1])

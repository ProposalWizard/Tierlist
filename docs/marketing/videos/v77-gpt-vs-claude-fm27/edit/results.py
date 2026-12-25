"""v77: everything the cards and the cutter know about the day comes through this file.

  python3 results.py            what is still blank, the totals so far, and anything that does not add up
  python3 results.py --test     the same for results.test.json (made-up numbers)
  python3 results.py count claude.zip chatgpt.zip     counts the lines of code in the two game zips and writes them into results.json

results.json holds what happened. The points, the totals and the winner are worked out here, so nobody ever types one.
A blank comes back as a Gap. Cards draw a Gap as a striped box, and `cut.py render --final` refuses to run while one is left.
The league table, the 22 games and the 8 challenges are read out of kit/FILM.md, so there is no second copy to go wrong."""
import json, os, re, sys
from fractions import Fraction

HERE = os.path.dirname(os.path.abspath(__file__))
FILM = os.path.join(HERE, "..", "kit", "FILM.md")
SERIES, ME = os.path.join(HERE, "..", "..", "_shared", "series.json"), "v77"      # the running score across the Claude v ChatGPT films
AIS = ("claude", "chatgpt")
NAME = {"claude": "CLAUDE", "chatgpt": "CHATGPT"}
SAID = {"claude": "Claude", "chatgpt": "ChatGPT"}
MARKS = (("looks", "LOOKS"), ("easy", "EASY TO USE"), ("feels", "FEELS LIKE FM"))
START_POINTS, GAMES, SAFE = 11, 22, 17          # United at Christmas; games left; 17th is the last safe place
SHORT = {"Nottingham Forest": "Forest", "Crystal Palace": "Palace", "Aston Villa": "Villa"}


class Gap:
    """A blank nobody has filled in yet. Falsy, and it keeps the name of the blank so the card can say which one."""
    def __init__(self, name): self.name = name
    def __bool__(self): return False
    def __repr__(self): return f"<blank: {self.name}>"


def is_gap(*v): return any(isinstance(x, Gap) for x in v)
def add_up(v, how):
    """how(v), unless one of them is blank: then that blank."""
    return next((x for x in v if is_gap(x)), None) if is_gap(*v) else how(v)
def other(ai): return "chatgpt" if ai == "claude" else "claude"


# ------------------------------------------------------------------ the facts in FILM.md
def _film(): return open(FILM).read()
def table():
    """The real table at Christmas: 20 rows, top first."""
    rows = [dict(pos=int(m[1]), club=m[2], p=int(m[3]), w=int(m[4]), d=int(m[5]), l=int(m[6]), gf=int(m[7]), ga=int(m[8]), pts=int(m[9]))
            for m in re.finditer(r"^(\d+) ([A-Z][A-Za-z ]+?) (\d+) (\d+) (\d+) (\d+) (\d+) (\d+) (\d+)$", _film(), re.M)]
    if len(rows) != 20 or rows[-1]["club"] != "Man United" or rows[-1]["pts"] != START_POINTS or any(r["w"] * 3 + r["d"] != r["pts"] for r in rows):
        raise SystemExit("the table in kit/FILM.md does not read as 20 clubs with Man United last on 11 points: check it")
    return rows
def fixtures():
    """United's 22 games: [("Nottingham Forest", "H"), ...]."""
    line = next(l for l in _film().splitlines() if l.startswith("Nottingham Forest H,"))
    out = [(m[1].strip(), m[2]) for m in re.finditer(r"([A-Z][A-Za-z ]+?) ([HA])(?=[,.])", line)]
    if len(out) != GAMES: raise SystemExit(f"kit/FILM.md lists {len(out)} games, not {GAMES}")
    return out
def challenges():
    """{1: "Take the job", ... 8: "Get sacked"}."""
    out = {int(m[1]): m[2].strip() for m in re.finditer(r"^\| (\d) \| ([^|]+) \|", _film(), re.M)}
    if sorted(out) != list(range(1, 9)): raise SystemExit("kit/FILM.md does not list challenges 1 to 8 in its table")
    return out


# ------------------------------------------------------------------ the results
def whole(x): return int(x + Fraction(1, 2))                       # halves go up
def _words(v):
    if isinstance(v, str): yield v
    elif isinstance(v, dict):
        for k, x in v.items():
            if not str(k).startswith("_"): yield from _words(x)
    elif isinstance(v, list):
        for x in v: yield from _words(x)

class Results:
    def __init__(self, path=None, test=False):
        self.path = path or os.path.join(HERE, "results.test.json" if test else "results.json")
        self.d = json.load(open(self.path)); self.test = bool(self.d.get("test"))
        if test and not self.test: raise SystemExit(f"{self.path} has lost its \"test\": true line")
        if not self.test: self._not_the_test_file()

    def _not_the_test_file(self):
        """Made-up values must never be able to sit in the real file."""
        bad = [w for w in _words(self.d) if "TEST" in w]
        T = json.load(open(os.path.join(HERE, "results.test.json")))
        for ai in AIS:
            if self.d["season"][ai]["games"] == T["season"][ai]["games"]: bad.append(f"season.{ai}.games is the made-up run")
        if [j["marks"] for j in self.d["judges"]] == [j["marks"] for j in T["judges"]]: bad.append("the judges' marks are the made-up ones")
        if self.d["lines_of_code"] == T["lines_of_code"]: bad.append("the lines of code are the made-up ones")
        if bad: raise SystemExit("REFUSED: results.json holds values from results.test.json:\n  " + "\n  ".join(bad))

    def get(self, dotted):
        v = self.d
        for k in dotted.split("."): v = v[int(k)] if isinstance(v, list) else v[k]
        return Gap(dotted) if v is None or v == "" else v

    # ---- the 8 challenges, 5 points each
    def passed(self, ai, n): return self.get(f"challenges.{ai}.{n}")
    def challenge_points(self, ai, upto=8):
        """Points from the challenges up to number `upto`; a Gap if one of them is still blank."""
        return add_up([self.passed(ai, n) for n in range(1, upto + 1)], lambda v: 5 * sum(v))

    # ---- the season
    def game(self, ai, n):
        """Game n (1 to 22): dict(r="W", us=2, them=1, club, at) or a Gap."""
        s = self.get(f"season.{ai}.games.{n - 1}")
        if is_gap(s): return s
        m = re.fullmatch(r"([WDL]) (\d+)-(\d+)", s.strip())
        if not m: raise SystemExit(f"season.{ai} game {n} is \"{s}\": write it like \"W 2-1\"")
        us, them = int(m[2]), int(m[3]); real = "W" if us > them else "L" if us < them else "D"
        if real != m[1]: raise SystemExit(f"season.{ai} game {n} says \"{s}\", but {us}-{them} is a {real}")
        club, at = fixtures()[n - 1]; return dict(r=m[1], us=us, them=them, club=club, at=at)
    def points_after(self, ai, n):
        p = START_POINTS
        for k in range(1, n + 1):
            g = self.game(ai, k)
            if is_gap(g): return g
            p += {"W": 3, "D": 1, "L": 0}[g["r"]]
        return p
    def tally(self, ai, n):
        return add_up([self.game(ai, k) for k in range(1, n + 1)], lambda g: {r: sum(x["r"] == r for x in g) for r in "WDL"})
    def place_after(self, ai, n):
        """(place, game it was seen after): the last place anyone SAW, never one worked out by us."""
        if n >= GAMES: return self.get(f"season.{ai}.final_place"), GAMES
        seen = {int(k): v for k, v in self.d["season"][ai]["places_seen"].items() if int(k) <= n}
        return (seen[max(seen)], max(seen)) if seen else (20, 0)
    def stays_up(self, ai):
        p = self.get(f"season.{ai}.final_place"); return p if is_gap(p) else p <= SAFE

    # ---- the judges, the reveal, the total
    def letter(self, ai):
        a = self.get("game_a_was_made_by"); return a if is_gap(a) else ("A" if a == ai else "B")
    def mark(self, judge, letter, what): return self.get(f"judges.{judge}.marks.{letter}.{what}")
    def judge_points(self, ai):
        """All 9 marks (out of 90) x 2/3 = out of 60. An exact fraction."""
        L = self.letter(ai)
        if is_gap(L): return L
        return add_up([self.mark(j, L, k) for j in range(3) for k, _ in MARKS], lambda v: Fraction(2, 3) * sum(Fraction(str(x)) for x in v))
    def total(self, ai):
        c, j = self.challenge_points(ai), self.judge_points(ai)
        return c if is_gap(c) else j if is_gap(j) else c + j
    def winner(self):
        a, b = self.total("claude"), self.total("chatgpt")
        return a if is_gap(a) else b if is_gap(b) else "draw" if a == b else "claude" if a > b else "chatgpt"
    def score_text(self, ai):
        """The number on screen. Whole numbers, unless rounding would show a draw that is not one: then one decimal."""
        a, b = self.total("claude"), self.total("chatgpt")
        if is_gap(a, b): return self.total(ai)
        if a != b and whole(a) == whole(b): return f"{float(self.total(ai)):.1f}"
        return str(whole(self.total(ai)))
    def wrong_guesses(self):
        """Judges whose guess was wrong: a list of names, or a Gap."""
        L = self.letter("claude"); g = [self.get(f"judges.{j}.thinks_claude_made") for j in range(3)]
        return add_up([L, *g], lambda _: [self.get(f"judges.{j}.name") for j in range(3) if g[j] != L])

    # ---- the series
    def series(self, so_far=False):
        """The running score: the films before this one, plus this one's real winner unless so_far. {"claude": 1, "chatgpt": 0, "next": "..."} or a Gap."""
        V = json.load(open(SERIES))["videos"]; i = [v["v"] for v in V].index(ME); before = [(self.d.get("series_before") or {}).get(v["v"]) if self.test else v["winner"] for v in V[:i]]
        won = [w or Gap(f"series.{v['v']}.winner") for w, v in zip(before, V)] + ([] if so_far else [self.winner()])
        return add_up(won, lambda w: dict(claude=w.count("claude"), chatgpt=w.count("chatgpt"), next=V[i]["next"], first=i == 0)) if won else dict(claude=0, chatgpt=0, next=V[i]["next"], first=True)

    # ---- what is missing, what does not add up
    def blanks(self):
        out = []
        def walk(v, path):
            if isinstance(v, dict):
                for k, x in v.items():
                    if not k.startswith("_") and k not in ("places_seen", "would_play_again", "games_online"): walk(x, path + [k])
            elif isinstance(v, list):
                for i, x in enumerate(v): walk(x, path + [str(i)])
            elif v is None or v == "": out.append(".".join(path))
        walk(self.d, []); s = self.series(so_far=True); return [b for b in out if not (self.test and b == "prompt.final_prompt_file")] + ([f"{s.name} in _shared/series.json"] if is_gap(s) else [])
    def problems(self):
        out = []; say = out.append; flat = lambda s: re.sub(r"\s+", " ", s).strip()
        for ai in AIS:
            full, part = self.get(f"last_message.{ai}.full"), self.get(f"last_message.{ai}.read_out")
            if not is_gap(full, part) and flat(part) not in flat(full): say(f"{SAID[ai]}'s read_out words are not word for word in its full message")
            if not is_gap(part) and len(part.split()) > 60: say(f"{SAID[ai]}'s read_out is {len(part.split())} words: over 45 is slow, over 60 will not fit")
            for i in range(3):
                c = self.get(f"complaints.{ai}.{i}.text")
                if not is_gap(c) and len(c) > 60: say(f"{SAID[ai]} complaint {i + 1} is {len(c)} letters: cut it to about 50")
            mine, theirs, p7 = self.points_after(ai, GAMES), self.get(f"season.{ai}.final_points"), self.passed(ai, 7)
            if not is_gap(mine, theirs, p7) and (mine == theirs) != p7:
                say(f"{SAID[ai]} challenge 7 is marked {'pass' if p7 else 'fail'}, but 11 + your results = {mine} and the game's table says {theirs}")
            for k, v in self.d["season"][ai]["places_seen"].items():
                if not (1 <= int(k) <= GAMES and 1 <= v <= 20): say(f"{SAID[ai]} places_seen {k}: {v} is not a game from 1 to 22 and a place from 1 to 20")
        for j in range(3):
            for L in "AB":
                for k, _ in MARKS:
                    m = self.mark(j, L, k)
                    if not is_gap(m) and not 0 <= m <= 10: say(f"judge {j + 1}, Game {L}, {k}: {m} is not a mark out of 10")
            g = self.get(f"judges.{j}.thinks_claude_made")
            if not is_gap(g) and g not in ("A", "B"): say(f"judge {j + 1} thinks_claude_made must be \"A\" or \"B\"")
        for k in ("game_a_was_made_by", "ladder_first"):
            if not is_gap(self.get(k)) and self.get(k) not in AIS: say(f"{k} must be \"claude\" or \"chatgpt\"")
        mine = next(v["winner"] for v in json.load(open(SERIES))["videos"] if v["v"] == ME)
        if not self.test and mine and not is_gap(self.winner()) and mine != self.winner(): say(f"_shared/series.json says {mine} won {ME}, but the points here say {self.winner()}")
        f, show = self.get("prompt.final_prompt_file"), self.get("prompt.show")
        if not is_gap(f, show):
            p = os.path.join(HERE, "../../../../../.recordings/v77-gpt-vs-claude-fm27", f)
            if not os.path.exists(p): say(f"no file at .recordings/v77-gpt-vs-claude-fm27/{f}")
            elif any(flat(s) not in flat(open(p).read()) for s in re.split(r"(?<=[.!?])\s+", show)): say("the words in prompt.show are not all in the final prompt file")
        return out


CODE = (".html", ".htm", ".css", ".js", ".mjs", ".cjs", ".ts", ".tsx", ".jsx", ".py", ".vue", ".svelte")
def count(zips):
    """Lines with something on them in each game's own code. The same rule for both: helper libraries, build copies, tests' output, pictures and data files are left out. Nothing is unpacked."""
    import zipfile
    out = {}
    for ai, z in zip(AIS, zips):
        n, big, left = 0, [], []
        with zipfile.ZipFile(z) as Z:
            for f in Z.infolist():
                name = f.filename; low = name.lower()
                if f.is_dir() or not low.endswith(CODE) or f.file_size > 20e6: continue
                if re.search(r"(^|/)(node_modules|\.git|vendor|third[-_]?party|dist|build|coverage|__macosx)/|\.min\.|(^|/)(three|phaser|pixi|react|vue|chart|d3|howler|tone)([.\-][\w.\-]*)?\.m?js$", low): left.append(name); continue
                k = sum(bool(l.strip()) for l in Z.read(f).decode("utf-8", "replace").splitlines()); n += k; big.append((k, name))
        out[ai] = n; print(f"{SAID[ai]}: {n:,} lines in {len(big)} files. Biggest: " + ", ".join(f"{b} ({a:,})" for a, b in sorted(big, reverse=True)[:4]) + (f". Left out (not its own work): {', '.join(left[:6])}" if left else ""))
    p = os.path.join(HERE, "results.json"); t = open(p).read(); new = re.sub(r'"lines_of_code": *\{[^}]*\}', '"lines_of_code": ' + json.dumps(out).replace("{", "{ ").replace("}", " }"), t)
    if new == t and json.loads(t).get("lines_of_code") != out: raise SystemExit("results.json has lost its \"lines_of_code\" line")
    open(p, "w").write(new); print("Written into results.json. If one of the biggest files is a library it copied in, take that one out of the zip and run this again.")

def main():
    if sys.argv[1:2] == ["count"]:
        if len(sys.argv) != 4: raise SystemExit("python3 results.py count claude.zip chatgpt.zip   (Claude's zip first)")
        return count(sys.argv[2:4])
    R = Results(test="--test" in sys.argv); b = R.blanks()
    print(("MADE-UP TEST FILE\n" if R.test else "") + (f"{len(b)} blanks left:" if b else "No blanks left."))
    groups = {}
    for x in b: groups.setdefault(x.split(".")[0], []).append(x.split(".", 1)[1] if "." in x else x)
    for g, v in groups.items(): print(f"  {g}: {len(v)}  ({', '.join(v[:4])}{' ...' if len(v) > 4 else ''})")
    for ai in AIS:
        c, j, s = R.challenge_points(ai), R.judge_points(ai), R.score_text(ai) if not is_gap(R.total(ai)) else R.total(ai)
        jj = "blank" if is_gap(j) else f"{float(j):.1f}"
        print(f"{SAID[ai]:8s} challenges {'blank' if is_gap(c) else c}/40 + judges {jj}/60 = {'blank' if is_gap(s) else s}/100"
              f" | United: 11 + results = {R.points_after(ai, GAMES)}, game's table says {R.get(f'season.{ai}.final_points')}, place {R.get(f'season.{ai}.final_place')}")
    w = R.winner(); g = R.wrong_guesses()
    print("Winner:", "blank" if is_gap(w) else "a draw, so the judges' would_play_again decides" if w == "draw" else SAID[w])
    print("Judges who guessed wrong:", "blank" if is_gap(g) else ", ".join(map(str, g)) or "none")
    if not is_gap(g) and len(g) != 1: print("  so line G2 can NOT say \"One of them got it badly wrong\": use the other G2 line")
    P = R.problems(); print("Nothing clashes." if not P else "CHECK THESE:")
    for p in P: print("  -", p)

if __name__ == "__main__": main()

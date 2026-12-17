"""Teleprompter page for a filming kit: the v55 prompter (black glass, big white words, reading line) plus CUES.
A cue is a yellow line above the spoken words: what to do (look, point, press send). Cues are never read out.

    python3 kit_prompter.py <lines.json> <out.html> "<Title>"

lines.json = [{"k": "O1", "c": "CHAPTER", "t": "spoken words", "q": "yellow cue (optional)"}, ...]
A row with "t": "" is a cue on its own (an action, no words).
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.join(HERE, "..", "v55-slip-part2", "long", "prompter", "teleprompter.html")


def build(lines_path, out_path, title):
    L = json.load(open(lines_path))
    src = open(BASE).read()
    n0 = len(src)
    src = re.sub(r"const LINES=\[.*?\];", lambda m: "const LINES=" + json.dumps(L, ensure_ascii=False) + ";", src, count=1, flags=re.S)
    src = src.replace("<title>Slip Part 2 Teleprompter</title>", f"<title>{title}</title>")
    slug = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")
    src = src.replace("slip2-prompter", slug)
    nw = sum(len(x["t"].split()) for x in L)
    src = re.sub(r"<b>The Slip, Part 2 · \d+ lines · about \d+ words\.</b>",
                 f"<b>{title} · {len(L)} lines · about {nw} words.</b> Yellow = what to do, never read out.", src)
    cue_css = (".cue{display:block;color:#ffd600;font-size:.42em;font-weight:800;line-height:1.3;margin:0 0 .35em;"
               "letter-spacing:.01em}\n.ln.on .cue{color:#ffe14d}\n</style>")
    src = src.replace("</style>", cue_css, 1)
    old = "<span>${esc(l.t)}</span>"
    assert old in src, "template changed: render line not found"
    src = src.replace(old, "<span>${l.q?`<span class=\"cue\">${esc(l.q)}</span>`:''}${esc(l.t)}</span>")
    src = src.replace("a+l.t.split(/\\s+/).length", "a+((l.t.match(/\\S+/g)||[]).length||1)")
    assert "const LINES=" in src and len(src) > n0 // 2
    open(out_path, "w").write(src)
    print(out_path, len(L), "lines,", nw, "words")


if __name__ == "__main__":
    build(sys.argv[1], sys.argv[2], sys.argv[3])

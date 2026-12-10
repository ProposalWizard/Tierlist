#!/usr/bin/env python3
"""Work out when a Short's quiz should show, from the voice timing.

A quiz is tied to WORDS, not seconds, so it stays right after every re-cut or
new voice. Usage:
  python3 docs/marketing/youtube/quiz_time.py <quiz.json> <timing.json>
quiz.json: {"question": "...", "options": ["A..","B..","C..","D.."], "answer": 2,
            "show": {"line": 22, "word": "At"}, "hide": {"line": 23, "word": "Ninety"}}
timing.json: list of {id, text, s, e, words: [{w, s, e}]} (the builders' format).
The quiz hides the moment the answer is said, so viewers guess, then hear it.
"""
import json, re, sys

def norm(w):
    return re.sub(r"[^a-z0-9']", "", w.lower())

def word_time(lines, ref):
    for l in lines:
        if l["id"] == ref["line"]:
            for w in l["words"]:
                if norm(w["w"]) == norm(ref["word"]):
                    return w["s"]
            raise SystemExit(f"word {ref['word']!r} not in line {ref['line']}")
    raise SystemExit(f"line {ref['line']} not in timing")

def mmss(t):
    return f"{int(t // 60)}:{t % 60:04.1f}"

if __name__ == "__main__":
    q = json.load(open(sys.argv[1]))
    lines = json.load(open(sys.argv[2]))
    a, b = word_time(lines, q["show"]), word_time(lines, q["hide"])
    print(f"Quiz: {q['question']}")
    for i, o in enumerate(q["options"]):
        print(f"  {'ABCD'[i]}) {o}{'  <- answer' if i == q['answer'] else ''}")
    print(f"Show from {mmss(a)} to {mmss(b)} ({b - a:.1f} s on screen)")

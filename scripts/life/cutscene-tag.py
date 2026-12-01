#!/usr/bin/env python3
"""
Tag the story book with cut scenes (job I, 28 Nov 2026). Run once; safe to re-run (it only adds a
"cutscene" where none is set, and never touches story text).

The rule (docs/plans/CUTSCENE_MOMENTS.md):
  - every story: at least 2 cut scenes;
  - every story with real choices: one decision where 2 or more different answers each lead to a
    DIFFERENT cut scene (the outcome of each answer carries "cutscene");
  - a story whose first beat is a phone call or a text opens on a beat cut scene (the drive / the sofa).

Which scene: words in the answer and its outcome (and the beat's place), most specific first; the big
ones only on strong words (a first cap, a title, a testimonial, a statue …); never the same scene for
two answers of one decision.

  python3 scripts/life/cutscene-tag.py          # tag
  python3 scripts/life/cutscene-tag.py --dry    # say what it would do
"""
import glob, json, re, sys

DRY = "--dry" in sys.argv
ARCS = sorted(glob.glob("lib/star/life/book/arcs/*.json"))

# (scene, words) in order: the first that matches wins. Big ones first, on strong words only.
RULES = [
    ("cs-statue-unveiling", r"\bstatue\b"),
    ("cs-trophy-parade", r"open-top|parade|\bthe title\b|won the league|league title|champions\b"),
    ("cs-testimonial-walkout", r"testimonial"),
    ("cs-anthem", r"anthem|first cap|your country|call-up|called up|international"),
    ("cs-number-retired", r"retire (your|his) (shirt|number)|number retired|shirt retired|frame(d)? (the|your) shirt"),
    ("cs-guard-of-honour", r"guard of honour|last game|last match|farewell|final whistle of your career"),
    ("cs-legend-handshake", r"\blegend\b"),
    ("cs-quiet-moment", r"funeral|grave|memorial|passed away|died\b|the service|minute's silence|remembrance|wreath"),
    ("cs-drive-past", r"drive past|drive on|don't turn up|do not turn up|don't go|stay away|ignore|leave it|walk away|keep driving|not go\b|say nothing|don't answer|let it ring"),
    ("cs-drive-call", r"\bring (him|her|them|back)|call (him|her|them|back)|phone (him|her|them)|on the phone|\bthe call\b|ring him straight"),
    ("cs-sofa-text", r"\btext\b|message|reply to|send it|post it|delete it|on the sofa|stay in|night in"),
    ("cs-hand-over", r"watch|medal|\bring\b box|take (it|the)|keep (it|the)|accept|gift|present|his boots|the boots|the ball|the scarf|envelope"),
    ("cs-kit-room", r"kit room|kit man|\bboots?\b|\bshirt\b|\bpeg\b"),
    ("cs-physio-room", r"physio|ankle|knee|hamstring|injur|scan|ice|strapp|painkill|play through"),
    ("cs-pub-corner", r"\bpub\b|\bpint|\bbar\b|a drink|the round|for one\b|landlord"),
    ("cs-canteen", r"canteen|lunch|breakfast|\btea\b|soup|sandwich|café|cafe|cup of"),
    ("cs-doorstep", r"\bdoor\b|doorstep|round to (his|her|their)|go round|his house|her house|visit|knock"),
    ("cs-bench", r"\bbench\b|\bsub\b|touchline|go on\b|come on\b|second half|warm up"),
    ("cs-tunnel", r"tunnel|kick-off|kick off|play (anyway|on)|start (him|me)|the game|saturday"),
    ("cs-dressing-room", r"dressing room|changing room|the lads|the squad|team meeting|in front of everyone|apolog"),
    ("cs-park-walk", r"\bwalk\b|\bpark\b|fresh air|clear (your|my) head|think it over"),
    ("cs-car-park", r"car park|\bdrive\b|\bcar\b|lift|early|turn up|go in\b|be there"),
    ("cs-handshake", r"shake|deal|agree|yes\b|sign|thank|sorry|make up|fine\.|ok\b|okay|of course|deal\."),
]
# by the beat's place, when the words say nothing
PLACE = [
    (r"canteen", "cs-canteen"), (r"physio", "cs-physio-room"), (r"kit-room|boot-room", "cs-kit-room"),
    (r"dressing|changing", "cs-dressing-room"), (r"tunnel", "cs-tunnel"), (r"car-park|driving|driveway", "cs-car-park"),
    (r"pub|function", "cs-pub-corner"), (r"cafe", "cs-canteen"), (r"home:door|street", "cs-doorstep"),
    (r"home", "cs-sofa-text"), (r"pitch|rec|cage", "cs-handshake"),
]
FALLBACK = ["cs-handshake", "cs-drive-past", "cs-park-walk", "cs-car-park", "cs-canteen", "cs-sofa-text", "cs-doorstep", "cs-tunnel"]
BIG = {"cs-statue-unveiling", "cs-trophy-parade", "cs-testimonial-walkout", "cs-anthem", "cs-number-retired", "cs-guard-of-honour", "cs-legend-handshake"}


# the outcome's words can only pick these (specific moments); the generic ones go by the answer itself
FROM_OUTCOME = BIG | {"cs-quiet-moment", "cs-physio-room", "cs-pub-corner", "cs-kit-room", "cs-hand-over", "cs-canteen", "cs-doorstep", "cs-bench"}
NO = r"^\W*(no\b|not\b|can't|won't|don't|never|leave|ignore|walk away|say nothing|nothing|keep (it|walking)|let (it|him)|pass\b|skip|stay out|decline|tell (him|her) no)"
LEAVE_TONES = {"cold", "lie"}


def pick(label, outs_text, place, tone, taken):
    lab = label.lower()
    for scene, rx in RULES:
        if scene not in taken and re.search(rx, lab):
            return scene
    t = outs_text.lower()
    for scene, rx in RULES:
        if scene in FROM_OUTCOME and scene not in taken and re.search(rx, t):
            return scene
    # a no, a refusal or a walk away: you leave (the drive past); a yes: a handshake
    if (re.search(NO, lab) or tone in LEAVE_TONES) and "cs-drive-past" not in taken:
        return "cs-drive-past"
    for rx, scene in PLACE:
        if scene not in taken and re.search(rx, place):
            return scene
    for scene in FALLBACK:
        if scene not in taken:
            return scene
    return None


def decisions(arc):
    """Every decision: (beat, [(answer label, [outcome dicts])]) with 2+ different endpoints."""
    out = []
    for b in arc["beats"]:
        e = b["event"]
        t = e.get("talk")
        if t:
            for nid, n in t["nodes"].items():
                by_end = {}
                for r in n.get("replies", []):
                    if r.get("end") and r["end"] in t.get("ends", {}) and not r.get("silent"):
                        by_end.setdefault(r["end"], (r["label"], r.get("tone", "")))
                if len(by_end) >= 2:
                    out.append((b, [(lab, tone, t["ends"][end]) for end, (lab, tone) in by_end.items()]))
        if len(e.get("choices", [])) >= 2:
            out.append((b, [(c["label"], c.get("tone", ""), c["outcomes"]) for c in e["choices"] if c.get("outcomes")]))
    return out


def count(arc):
    n = sum(1 for b in arc["beats"] if b.get("cutscene"))
    for b in arc["beats"]:
        e = b["event"]
        for outs in list((e.get("talk") or {}).get("ends", {}).values()) + [c.get("outcomes", []) for c in e.get("choices", [])]:
            n += sum(1 for o in outs if o.get("cutscene"))
        for n2 in (e.get("talk") or {}).get("nodes", {}).values():
            n += sum(1 for r in n2.get("replies", []) if r.get("cutscene"))
    return n


changed = 0
for f in ARCS:
    raw = open(f, encoding="utf-8").read()
    arc = json.loads(raw)
    if count(arc) >= 2 and any(len({o.get("cutscene") for _, _, outs in d for o in outs if o.get("cutscene")}) >= 2 for _, d in decisions(arc)):
        continue
    ds = decisions(arc)
    # the key decision: most different answers, then the latest beat on the main line (the story's turn)
    order = {id(b): i for i, b in enumerate(arc["beats"])}
    ds.sort(key=lambda x: (min(len(x[1]), 3), order[id(x[0])]), reverse=True)
    tagged = 0
    if ds:
        b, answers = ds[0]
        taken = set()
        for label, tone, outs in answers[:3]:
            sc = pick(label, " ".join(o.get("text", "") for o in outs), b["event"]["place"], tone, taken)
            # a big scene only once per story, and only where its words are
            if not sc:
                continue
            taken.add(sc)
            for o in outs:
                o.setdefault("cutscene", sc)
            tagged += 1
    # a phone call or a text that opens the story: it opens on the drive or the sofa
    first = arc["beats"][0]
    tpl = first["event"]["template"]
    if tpl in ("phone-call", "text-thread") and not first.get("cutscene"):
        first["cutscene"] = "cs-drive-call" if tpl == "phone-call" else "cs-sofa-text"
        tagged += 1
    # still under 2: a second decision's first answer
    if count(arc) < 2:
        for b, answers in ds[1:]:
            label, tone, outs = answers[0]
            sc = pick(label, " ".join(o.get("text", "") for o in outs), b["event"]["place"], tone, set())
            for o in outs:
                o.setdefault("cutscene", sc)
            if count(arc) >= 2:
                break
    out = json.dumps(arc, indent=1, ensure_ascii=False) + ("\n" if raw.endswith("\n") else "")
    if out != raw:
        changed += 1
        if not DRY:
            open(f, "w", encoding="utf-8").write(out)
print(f"{'would change' if DRY else 'changed'} {changed} of {len(ARCS)} stories")

# ── The big moments, by story (the stories that are about them). One ending each: the one named, else
# the first ending outcome. It replaces an everyday tag there (the big scene is unique in the story).
BIG_BY_STORY = {
    "the-call-up": ("cs-anthem", None), "the-national-armband": ("cs-anthem", None),
    "legends-boots": ("cs-legend-handshake", None), "the-last-number": ("cs-number-retired", "retired"),
    "his-last-season": ("cs-guard-of-honour", None), "the-last-year": ("cs-guard-of-honour", None), "the-last-contract": ("cs-guard-of-honour", None),
    "the-charity-match": ("cs-testimonial-walkout", None), "her-charity-game": ("cs-testimonial-walkout", None),
    "the-statue": ("cs-statue-unveiling", "the-sheet"), "the-cup-final-boot": ("cs-trophy-parade", None),
}
big_done = 0
for name, (scene, want) in BIG_BY_STORY.items():
    f = f"lib/star/life/book/arcs/{name}.json"
    try:
        raw = open(f, encoding="utf-8").read()
    except FileNotFoundError:
        continue
    arc = json.loads(raw)
    if any(scene in json.dumps(b) for b in arc["beats"]):
        continue
    pool = []
    for b in arc["beats"]:
        e = b["event"]
        for outs in list((e.get("talk") or {}).get("ends", {}).values()) + [c.get("outcomes", []) for c in e.get("choices", [])]:
            for o in outs:
                if (o.get("arc") or {}).get("end"):
                    pool.append(o)
    hit = [o for o in pool if want and o["arc"]["end"] == want] or pool[:1]
    for o in hit:
        o["cutscene"] = scene
    if hit and not DRY:
        open(f, "w", encoding="utf-8").write(json.dumps(arc, indent=1, ensure_ascii=False) + ("\n" if raw.endswith("\n") else ""))
        big_done += 1
print(f"big moments tagged in {big_done} stories")

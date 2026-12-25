#!/usr/bin/env python3
"""
STORY SHAPES (job L, 28 Nov 2026): give every story in lib/star/life/book/arcs/ its shape.

The shapes are in lib/star/life/shapes.ts and lib/star/life/README.md ("Story shapes"). This file is the
record of which story got which shape and why it fits, and it applies them. It is
idempotent (a story keeps the shape written here). Story text is never changed, except the one new line
each earned gate needs (its `else`, when you never earned the big moment); those lines are all below.

    python3 scripts/life/story-shapes.py          # list what would change, write nothing
    python3 scripts/life/story-shapes.py --apply  # write. DON'T, unless you have read every change: since the
                                                  # 25 Dec 2026 rewrite the story files are right and this is old

Then: npx tsx tests/star/lifeArcs.mts && npx tsx scripts/life/shape-report.mts
"""
import glob, json, os, sys

ARCS = "lib/star/life/book/arcs"

# ── phone: opens on a call or a text you can let ring. "gone": ignore it and it never happens.
#    "back-worse": it rings again in 2-4 weeks and they are colder (twice = gone). ──
PHONE = {
    # gone: the moment passes with the call (an auction, the window, a prank, a favour asked once)
    "deadline-day": "gone", "the-boots-auction": "gone", "the-wind-up-call": "gone", "the-podcast": "gone",
    "wednesday-fives": "gone", "the-shoot-at-mums": "gone", "the-reality-show": "gone", "the-snow": "gone",
    "the-charity-match": "gone", "his-mates-tickets": "gone",
    # back-worse: family, friends, the press and your agent ring back, and they remember
    "brothers-trial": "back-worse", "dads-last-shift": "back-worse", "dads-notes": "back-worse",
    "dont-post-me": "back-worse", "her-shop": "back-worse", "pe-teacher": "back-worse", "the-best-man": "back-worse",
    "the-call-up": "back-worse", "the-column": "back-worse", "the-fake-you": "back-worse", "the-first-wage": "back-worse",
    "the-food-bank": "back-worse", "the-last-year": "back-worse", "the-loan-abroad": "back-worse",
    "the-other-you": "back-worse", "the-petrol-station": "back-worse", "the-photo": "back-worse", "the-rec": "back-worse",
    "the-scout-who-said-no": "back-worse", "the-stag-do": "back-worse", "the-wall": "back-worse",
    "tickets-for-the-street": "back-worse", "unsettled": "back-worse", "your-first-coach": "back-worse",
    "your-grandad": "back-worse", "the-walkout": "back-worse",
    # job C2's last seasons: the agent with a television job, once
    "the-pundit-offer": "gone",
    # job T: job C1's club stories. The two old men's dinner: the Everton legend rings, and remembers
    "two-old-men": "back-worse",
}

# ── mid-scene: the first beat opens on a cut scene already playing; you are dropped in at `from`. ──
MID = {
    "the-hairdryer": ("cs-dressing-room", 0.5),      # half time, three-nil down: the tea is already on the wall
    "the-kit-row": ("cs-dressing-room", 0.5),        # the captain holding up the new shirt
    "the-wages": ("cs-dressing-room", 0.55),         # the door already shut, the captain on the bench
    "the-watch": ("cs-dressing-room", 0.5),          # his bag already tipped out on the bench
    "the-haircut": ("cs-dressing-room", 0.5),        # the room has just gone quiet
    "head-tennis": ("cs-dressing-room", 0.45),
    "the-fines-book": ("cs-dressing-room", 0.45),
    "the-birthday-card": ("cs-dressing-room", 0.4),
    "the-bad-car": ("cs-car-park", 0.6),             # you've pulled in; he's at your window with his phone
    "the-alibi": ("cs-car-park", 0.6),               # before you've got your bag out of the boot
    "the-ex": ("cs-car-park", 0.55),
    "the-envelope": ("cs-car-park", 0.6),            # his engine already running
    "the-coach-leaves": ("cs-car-park", 0.6),        # he's already leaning on your car
    "ten-minutes": ("cs-car-park", 0.6),             # his car, engine off
    "the-balls-in-the-car": ("cs-car-park", 0.55),
    "the-chairmans-secret": ("cs-car-park", 0.6),    # the steamed-up estate in the corner
    "play-through-it": ("cs-physio-room", 0.5),      # her thumb already in your thigh
    "the-christening": ("cs-physio-room", 0.5),
    "the-ice-bath": ("cs-physio-room", 0.5),
    "the-assembly": ("cs-canteen", 0.5),
    "the-new-menu": ("cs-canteen", 0.45),
    "the-pie": ("cs-canteen", 0.5),
    "the-big-screen": ("cs-canteen", 0.45),
    "the-cup-final-boot": ("cs-kit-room", 0.5),
    "the-quiz-night": ("cs-pub-corner", 0.5),
    "the-reunion": ("cs-pub-corner", 0.5),
    "next-door": ("cs-doorstep", 0.5),               # she's already on your step in her dressing gown
    "the-driving-lessons": ("cs-doorstep", 0.55),
    "the-neighbours-lad": ("cs-doorstep", 0.5),
    # job C2's last seasons
    "the-boot-rooms-last-thursday": ("cs-kit-room", 0.5),   # the demolition notice already on the door
    "the-last-ice-bath": ("cs-physio-room", 0.5),           # DO NOT USE already chalked on the baths
    # job T: job C1's club stories
    "the-aria": ("cs-canteen", 0.4),            # the spoon on the glass, you already on the chair
    "the-canteen-dance": ("cs-canteen", 0.5),   # tables pushed back, he's already on the floor
    "the-court": ("cs-kit-room", 0.45),         # COURT IN SESSION on the door, the gavel already out
}

# ── slow-burn: small talks over seasons, no cut scene until an ending. ──
SLOW = [
    "grandads-teammate", "number-nine", "on-commentary", "her-job", "the-documentary", "the-armband", "the-caretaker",
    "the-head-shave", "bar-for-breakfast", "the-last-contract", "the-standby-list", "the-under-nines", "the-referees-son",
    "the-phone-in", "unknown-number",
    # job T: the fox. Feed it once in your first week; a season on, at dawn, it is there or it isn't
    "the-fox",
]
# Not slow burns: their one early cut scene is a whole stand-alone cut-scene beat (job I's "-cs-seen"), so
# they keep it. the-flood, the-lift, the-loan-lad, the-scout, the-groundsmans-dog and the-ankle are walk-ups;
# the-superfan, the-wrong-coach and the-long-way-back open straight after the game (AFTER below).
# A slow burn whose only cut scenes were early ones: keep one, on the last beat's endings.
SLOW_END_CUT = {"the-phone-in": "cs-drive-call"}

# ── earned: the big beat (and its cut scenes) waits until the people memory says you earned it.
#    Each level was set from the dice (measured by a throwaway probe: 24 dice careers a story with the gate open, 28 Nov): about what the warm
#    path through the story reaches by the big beat, so the cold path misses it. The big beat usually comes
#    a season in, so known>=2 makes it wait another year: that wait is the point.
#    (beat, needs, else-ending, the one new line). The else is only reached when the gate failed, so each
#    ending chosen is the one that says "you never got that close", never one that contradicts a choice. ──
EARNED = {
    "hundred-balls": ("b7-your-turn", ["kitman.known>=3", "kitman.bond>=60 || kept(p-thursday)"], "the-bag-moves-on",
        "{kitman.short} gave the ball bag to the academy coach in the end. He says he meant to ask you."),
    "kid-in-digs": ("dig-6-legacy", ["kid.known>=3", "kid.bond>=50 || kept(p-thursday-too)"], "never-looked-back",
        "{kid.short} doesn't ring any more. When the papers ask, he says he did it on his own."),
    "she-grows-up": ("sgu-5", ["kidfan.known>=3", "kidfan.bond>=55", "!broke(p-her-trial)"], "she-stopped",
        "The envelopes stopped coming. You still look for {kidfan.short}'s name on the team sheets."),
    "the-crumble": ("cru-3-lastfriday", ["canteen.known>=2", "canteen.bond>=56"], "crumble-gone",
        "{canteen.short} finished on a Friday you were away. You signed the card on the Monday."),
    "released": ("rel-2-years", ["lad.known>=2", "lad.bond>=44"], "one-more-kid",
        "You never heard from {lad.short} again."),
    "her-song": ("hsg-2", ["kitman.known>=2", "kitman.bond>=50"], "the-kit-room",
        "Nobody asked {kitman.short} for a song in the end. He still hums it, in the kit room."),
    # he comes to you when it goes wrong because you are close, or because you went to the paper
    "the-gaffers-word": ("gwd-4-pressure", ["manager.known>=2", "manager.bond>=25 || arc.paper=='truth'"], "his-word",
        "{manager.short} got through the bad run without asking you. He's never mentioned the cup game since."),
    "the-quiet-lad": ("qlad-3-nextlad", ["lad.known>=2", "lad.bond>=45"], "still-a-stranger",
        "{lad.short} left in the summer. You meant to ask him round, and you never did."),
    "the-whip-round": ("whp-3-birthday", ["mate.known>=2", "mate.bond>=45"], "left-out",
        "{mate.short}'s girl turned one. The party was at his house, and you heard about it on the Monday."),
    "the-new-signing": ("nsg-4", ["rival.known>=2", "rival.bond>=23 || kept(p-no-trouble)"], "same-as-ever",
        "You play his club again. {rival.short} doesn't come over, and your shins say he hasn't changed."),
    "the-young-lad": ("ylb-2", ["kid.known>=2", "kid.bond>=42"], "kept-it",
        "{kid.short} took your place in the end, and he never came to you about it."),
    "the-dark-week": ("dwk-5-later", ["mate.known>=2", "mate.bond>=45"], "someone-else-knocked",
        "{mate.short} is all right now. The academy asked someone else to talk about it."),
    "the-signs": ("sgl-4-mascot", ["mate.known>=2", "mate.bond>=45", "!broke(p-sign-lesson)"], "the-quiet-one",
        "{mate.short}'s boy was the mascot in the end. He held somebody else's hand."),
    "free-kick-duty": ("fkb-2-last", ["capt.known>=2", "capt.respect>=46"], "his-free-kicks",
        "{capt.short} kept the free kicks to the end of his time here. He never once asked you to stand over one."),
    "the-lucky-scarf": ("scf-3-grandson", ["fan.known>=2", "fan.bond>=45"], "just-a-scarf",
        "The scarf stayed in your drawer. You never did find out who {fan.short} meant it for."),
    "the-referee": ("ref-3-cup", ["referee.known>=2", "referee.respect>=44"], "marked-man",
        "The word stuck. {referee.short} has never refereed you since without a long look."),
    # job T: job C1's club legends. A legend starts at bond 20; saying yes to him in the first beat reaches
    # about 25 by the big beat, saying no stays near 20 (people.ts START and nudge, worked out 28 Nov).
    "the-bulb": ("bu-4-case", ["legend.known>=2", "legend.bond>=24"], "dark-pylon",
        "{legend.short} never asked you about the bulb again. It stayed in its box."),
    "the-centre-spot": ("spot-4-spring", ["legend.known>=2", "legend.bond>=26"], "paved",
        "{legend.short} didn't ring about the spring. You heard from the groundsman that number fourteen had sold."),
    "the-shift": ("sh-4-bridge", ["legend.known>=2", "legend.bond>=24"], "clocked-off",
        "Pre-season came and {legend.short} wasn't at the bridge. Someone said he'd crossed it on his own, early."),
    "the-walk": ("walk-4-knees", ["legend.known>=2", "legend.bond>=24"], "the-car",
        "{legend.short} never asked you to walk it. You saw him on the hill from the coach, on his own, slow."),
    "the-van": ("van-3-later", ["pal.known>=2", "pal.bond>=65"], "the-money-went",
        "You don't hear much from {pal.short} after that. Somebody saw the van in another town."),
}
# Not earned: the-statue is a last-seasons story (age 32+); a year's wait would push its big moment past
# the end of most careers, so it is a walk-up.
EARNED_WAIT = 2

# ── after-match: opens the moment the whistle goes, and only because of the game. ──
AFTER = ["the-ball-girl", "the-car-park", "the-coin", "the-heckler", "the-lantern", "the-lights", "the-match-ball",
         "the-nemesis", "the-other-agent", "the-own-goal", "the-penalty-taker", "the-pile-on", "the-shirt-swap",
         "the-sign", "the-tackle", "the-superfan", "the-wrong-coach", "the-long-way-back",
         # job T: your first game, the tin at the door; the crowd count in the lounge after the game
         "the-sweet-tin", "the-ball-in-the-loft"]

# ── big-day: opens on a football day: the walk-out, the season's end, derby week. ──
BIG = ["the-mascot", "the-ref-remembers", "the-tunnel", "the-scarf-man", "the-stowaway", "players-player", "derby-week",
       # job C2: the six European nights (the day before the tie) and your last derby
       "the-chess-game", "the-clock", "the-guest-book", "the-swan", "the-team-sheet-poem", "the-white-rose", "your-last-derby",
       # job T: derby week in the canteen (1974); "before a home game" with the carnation; "before the first home game" at the pit wheel
       "the-derby-winner", "the-flower", "the-lap"]

# ── the trigger follows from what happened (the opening line says so). ──
LOGIC = {
    # "Taking a corner in front of the away end, something hits you": it happens IN a match
    "the-coin": {"when": ["after-match"]},
    # "you score from it"
    "the-ball-girl": {"start_when": ["lastGoals>=1"]},
    # "Your first hat-trick"
    "the-match-ball": {"start_when_swap": ("lastGoals>=1", "lastGoals>=3")},
    # "Derby on Saturday" / "eight tickets for the derby"
    "derby-week": {"start_when": ["derby"]},
    "his-mates-tickets": {"start_when": ["derby"]},
    # job T. "his story": he tells it in derby week (derby weeks are few, so more tries each)
    "the-derby-winner": {"start_when": ["derby"], "chance": 0.12},
    # "in the lounge before a home game" / "Before the first home game the squad walks to the old pit wheel"
    "the-flower": {"when": ["walkout"]},
    "the-lap": {"when": ["walkout"]},
}


def shape_for(name, arc):
    """The shape of a story (sequel and walk-up are read from the story itself)."""
    if name in PHONE: return {"kind": "phone", "ignored": PHONE[name]}
    if name in MID: return {"kind": "mid-scene", "from": MID[name][1]}
    if name in SLOW: return {"kind": "slow-burn"}
    if name in EARNED:
        beat, needs, end, line = EARNED[name]
        slot = needs[0].split(".")[0]
        return {"kind": "earned", "gate": {"beat": beat, "needs": needs, "waitSeasons": EARNED_WAIT, "else": {
            "text": line, "npc": [{"slot": slot, "bond": -3}], "remember": [{"slot": slot, "tag": "never-got-close", "strength": 1}],
            "arc": {"end": end}}}}
    if name in AFTER: return {"kind": "after-match"}
    if name in BIG: return {"kind": "big-day"}
    if any("ended(" in w or "since(" in w or "book(" in w for w in (arc.get("start") or {}).get("when", [])): return {"kind": "sequel"}
    return {"kind": "walk-up"}


def outcomes(beat):
    ev = beat["event"]
    for outs in (ev.get("talk") or {}).get("ends", {}).values():
        yield from outs
    for ch in ev.get("choices", []):
        yield from ch["outcomes"]


def apply(name, arc, notes):
    sh = shape_for(name, arc)
    out = {}
    for k, v in arc.items():
        if k == "shape": continue
        out[k] = v
        if k == "start": out["shape"] = sh
    if "shape" not in out:  # no start block: after the summary
        o2 = {}
        for k, v in out.items():
            o2[k] = v
            if k == "summary": o2["shape"] = sh
        out = o2
    arc = out
    b0 = arc["beats"][0]
    if sh["kind"] == "mid-scene":
        b0["cutscene"] = MID[name][0]
    if sh["kind"] == "slow-burn":
        removed = []
        for b in arc["beats"]:
            if b.pop("cutscene", None): removed.append(b["id"])
            for n in ((b["event"].get("talk") or {}).get("nodes") or {}).values():
                for r in n.get("replies") or []:
                    if r.pop("cutscene", None): removed.append(f"{b['id']}/{r['id']}")
            for o in outcomes(b):
                if o.get("cutscene") and not (o.get("arc") or {}).get("end"):
                    o.pop("cutscene"); removed.append(f"{b['id']}/outcome")
        if name in SLOW_END_CUT:
            last = [b for b in arc["beats"] if b.get("n")][-1]
            for o in outcomes(last):
                if (o.get("arc") or {}).get("end") and not o.get("cutscene"): o["cutscene"] = SLOW_END_CUT[name]
        if removed: notes.append(f"{name}: slow burn, cut scenes held back from {len(removed)} early moments")
    lg = LOGIC.get(name)
    if lg:
        if "when" in lg: b0["event"]["trigger"]["when"] = lg["when"]
        st = arc.setdefault("start", {})
        for w in lg.get("start_when", []):
            if w not in st.setdefault("when", []): st["when"].append(w)
        if "chance" in lg: st["chance"] = lg["chance"]
        if "start_when_swap" in lg:
            a, b = lg["start_when_swap"]
            st["when"] = [b if x == a else x for x in st.get("when", [])]
            for t in [b0.get("requires") or [], b0["event"]["trigger"].get("requires") or []]:
                for i, x in enumerate(t):
                    if x == a: t[i] = b
    return arc


def main():
    check = "--apply" not in sys.argv  # looks only, unless you say --apply: its old lines are out of date (25 Dec 2026)
    notes, changed = [], 0
    for f in sorted(glob.glob(os.path.join(ARCS, "*.json"))):
        name = os.path.basename(f)[:-5]
        src = open(f, encoding="utf-8").read()
        arc = apply(name, json.loads(src), notes)
        txt = json.dumps(arc, indent=1, ensure_ascii=False) + "\n"
        if txt != src:
            changed += 1
            if not check: open(f, "w", encoding="utf-8").write(txt)
    for n in notes: print(" ", n)
    print(f"{'would change' if check else 'changed'} {changed} stories")
    for k in [PHONE, MID, EARNED]:
        for n in k:
            if not os.path.exists(os.path.join(ARCS, n + ".json")): print("MISSING", n)
    for n in SLOW + AFTER + BIG:
        if not os.path.exists(os.path.join(ARCS, n + ".json")): print("MISSING", n)


if __name__ == "__main__":
    main()

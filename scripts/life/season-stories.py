#!/usr/bin/env python3
"""
SEASON-LONG STORIES (job J, 28 Nov 2026). Harry: "there could also be season long arcs."

The record of the 12 season stories, written short here and expanded into the full story files
(lib/star/life/book/arcs/<file>.json). Each one runs from pre-season or the autumn to the last day,
has a beat in at least four of the season's phases (phase:pre-season, phase:autumn, phase:christmas,
phase:january, phase:run-in, phase:last-day: lib/star/life/seasonShape.ts), reads the real table
({season.position}, gapTop, inDropZone ...) so it plays differently top or bottom, and ends on the
last day or the final table (a season-end beat).

  python3 scripts/life/season-stories.py          write every story here (and add new scrapbook tags)
  python3 scripts/life/season-stories.py <id>     just one

Edit the story HERE, run this, then run the checks (lib/star/life/README.md). Never rename a story id,
an ending id or a beat id once it is in the game: old saves name them.
"""
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ARCS = os.path.join(ROOT, "lib/star/life/book/arcs")
SCRAP = os.path.join(ROOT, "lib/star/life/book/scrapbook.json")

# The start window every season story shares: it begins before Christmas, so it can run the whole season.
EARLY = "phase:pre-season || phase:opening-day || phase:autumn"


# ── Small builders ──────────────────────────────────────────────────────────

def O(text, fx=None, npc=None, mem=None, arc=None, iff=None, cs=None, book=None, unlock=None, give=None,
      giveWords=None, promise=None, snub=None, contract=None, pick=None, train=None, pb=None):
    o = {}
    if iff: o["if"] = iff
    o["text"] = text
    if fx: o["effects"] = fx
    if npc: o["npc"] = [dict(slot=s, **{k: v for k, v in zip(("bond", "respect", "grudge"), rest) if v}) for s, *rest in npc]
    if mem: o["remember"] = [{"slot": s, "tag": t, "strength": n} for s, t, n in mem]
    if arc: o["arc"] = arc
    if promise: o["promise"] = promise
    if pb: o["promiseBroken"] = pb
    if give: o["give"] = give
    if giveWords: o["giveWords"] = giveWords
    if unlock: o["unlock"] = unlock
    if book: o["book"] = book
    if snub: o["snub"] = snub
    if contract: o["contract"] = contract
    if pick: o["pick"] = pick
    if train: o["train"] = train
    if cs: o["cutscene"] = cs
    return o


def R(id, label, tone=None, end=None, goto=None, promise=None, cs=None, silent=False):
    r = {"id": id, "label": label}
    if tone: r["tone"] = tone
    if silent: r["silent"] = True
    if goto: r["goto"] = goto
    if end: r["end"] = end
    if promise: r["promise"] = promise
    if cs: r["cutscene"] = cs
    return r


def N(who, say, replies=None, screen=None):
    n = {"who": who}
    if screen: n["screen"] = screen
    n["say"] = say
    if replies: n["replies"] = replies
    return n


def C(id, label, tone, outcomes, silent=False):
    c = {"id": id, "label": label, "tone": tone, "outcomes": outcomes}
    if silent: c["silent"] = True
    return c


def split_long(lines, limit=230):
    """A setup line with several {if}…{/if} parts, too long for the phone, becomes one line a part."""
    out = []
    for l in lines:
        if len(l) <= limit or "{/if}{if" not in l:
            out.append(l)
            continue
        head, *rest = l.split("{/if}{if")
        parts = [head + "{/if}"] + ["{if" + r + ("" if i == len(rest) - 1 else "{/if}") for i, r in enumerate(rest)]
        # A plain lead-in before the first {if} stays with it.
        out.extend(parts)
    return out


def B(id, title, hint, place, when, speaker, setup=(), talk=None, choices=(), n=None, after=None, requires=None,
      treq=None, stage="3d", gs=None, template="talk-scene", size="medium", screen="card", cutscene=None,
      rarity="follow-up", look=None):
    ev = {"id": f"arc-{id}", "title": title, "category": "story", "place": place, "size": size, "rarity": rarity,
          "template": template, "screen": screen, "speaker": speaker, "trigger": {"when": when}}
    if treq: ev["trigger"]["requires"] = treq
    ev["setup"] = split_long(setup)
    if talk: ev["talk"] = talk
    ev["choices"] = list(choices)
    ev["callbacks"] = []
    b = {"id": id, "title": title, "stage": stage}
    if gs: b["gameScreen"] = gs
    b["hint"] = hint
    if n is not None: b["n"] = n
    if after: b["after"] = after
    if requires: b["requires"] = requires
    if cutscene: b["cutscene"] = cutscene
    if look: b["look"] = look
    b["event"] = ev
    return b


def P(id, to, text, due, keptBy, dueText, kept, broken, remind=None):
    p = {"id": id, "to": to, "text": text, "due": due, "keptBy": keptBy, "dueText": dueText}
    if remind: p["remind"] = remind
    p["kept"] = kept
    p["broken"] = broken
    return p


def story(file, id, title, owner, summary, size, who, tone, start, shape, cast, vars, ends, beats, promises=None, code=None, epilogue=None):
    """`epilogue`: (beat, weeks) - every ending schedules that beat a few weeks on, the next season (the
    story comes back: "a season on")."""
    if epilogue:
        epi, weeks = epilogue
        for b in beats:
            if b["id"] == epi:
                continue
            for outs in list((b["event"].get("talk") or {}).get("ends", {}).values()) + [c["outcomes"] for c in b["event"]["choices"]]:
                for o in outs:
                    if o.get("arc", {}).get("end"):
                        o["arc"] = {**o["arc"], "next": epi, "afterWeeks": list(weeks)}
    a = {"id": id}
    if code: a["code"] = code
    a.update({"title": title, "owner": owner, "summary": summary, "size": size, "about": {"who": who, "tone": tone},
              "start": start, "shape": shape, "cast": cast, "vars": vars, "clocks": [],
              "ends": [{"id": e, "title": t, "text": x} for e, t, x in ends], "promises": promises or {}, "beats": beats})
    for b in beats:
        b["event"]["cast"] = cast
    return file, a


SCRAPBOOK_NEW = {}


def tag(t, code, line):
    SCRAPBOOK_NEW[t] = {"code": code, "line": line}
    return t


STORIES = []

# Season phases, as beat requirements (thisSeason: the story began this season).
def ph(*p):
    return ["thisSeason", " || ".join(f"phase:{x}" for x in p)]

AFTER1 = lambda first, w=(1, 1): {"beat": first, "weeks": list(w)}


# ════════════════════════════════════════════════════════════════════════════
# 1. THE KIT MAN'S JOB (common): the relegation fight with his job on it.
# ════════════════════════════════════════════════════════════════════════════
CAST = [{"slot": "kitman", "pick": "kitman"}, {"slot": "chairman", "pick": "chairman"}]
STORIES.append(story(
    "the-kit-mans-job.json", "arc-the-kit-mans-job", "The kit man's job", "kitman",
    "Pre-season: the chairman tells the staff that if the club goes down, the kit room goes to one part-timer. {kitman.short} is the oldest. A whole season with his job riding on the table, from the new shirts on the pegs to the last morning.",
    "medium", ["kitman", "chairman"], ["tense", "warm"],
    {"chance": 0.05, "tier": "common", "stage": "any", "when": [EARLY]},
    {"kind": "walk-up"},
    CAST, {"said": "none", "deal": "none", "xmas": "none"},
    [("he-stays", "He stays", "{kitman.short} kept the kit room. Same chair, same kettle, same radio on too loud."),
     ("on-your-money", "On your money", "The club went down. {kitman.short} stayed on, and only he and the chairman know whose bonus pays for it."),
     ("the-van-is-gone", "The van is gone", "The club went down and the kit room went to one part-timer. {kitman.short}'s van isn't in the car park any more."),
     ("a-rise", "A rise", "A good season, and the chairman found the money. {kitman.short} has a rise and a new washing machine he talks to.")],
    [
        B("kmj-1-pegs", "The new shirts", "The kit man is quiet", "training:dressing-room", ["arrive:training"], "kitman", n=1,
          setup=["Pre-season. The new shirts are on the pegs. {kitman.name} is hanging the last few, slower than usual, and he hasn't put the radio on."],
          talk={"start": "k1", "nodes": {
              "k1": N("kitman", ["\"Chairman had the staff in yesterday. If we go down, the kit room goes to one man, part-time. I'm the oldest, son. You do the sums.\"",
                                 "{if mem(kitman,'a-hundred-on-the-door')}Your hundred is still written on the back of his door.{/if}"], [
                  R("vow", "\"Then we don't go down.\"", "brave", end="vow"),
                  R("word", "\"I'll have a word with the chairman.\"", "kind", end="word", promise="p-kmj-word"),
                  R("cold", "\"It's football. It happens to everyone.\"", "cold", end="cold")])},
              "ends": {
                  "vow": [O("He laughs, once, and hands you your shirt off the peg. \"Go on, then.\"", npc=[("kitman", 4, 4)], arc={"set": {"said": "vow"}}, cs="cs-kit-room")],
                  "word": [O("He shakes your hand like you've signed something. \"Don't make it worse, mind.\"", npc=[("kitman", 6)], arc={"set": {"said": "word"}}, cs="cs-handshake")],
                  "cold": [O("\"It does,\" he says, and goes back to the pegs. He puts the radio on, quiet.", npc=[("kitman", -4, 0, 2)], arc={"set": {"said": "cold"}}, cs="cs-drive-past")]}}),
        B("kmj-2-office", "The chairman's office", "The chairman wants a word", "club:office", ["arrive:training"], "chairman", n=2,
          after=AFTER1("kmj-1-pegs", (2, 4)), requires=ph("autumn", "christmas"),
          setup=["You're {season.position}. {if position<=6}The chairman has his feet on the desk.{/if}{if inDropZone}{season.gapSafety} points from safety. The chairman's tie is off.{/if}",
                 "{if !inDropZone && position>6}The chairman is doing a crossword.{/if}"],
          talk={"start": "c1", "nodes": {
              "c1": N("chairman", ["\"Sit down. Is this about the kit room? Everyone's been in about the kit room.\""], [
                  R("keep", "\"Keep him on whatever happens. He's the club.\"", "brave", end="asked"),
                  R("bonus", "\"Take it out of my bonus if we go down.\"", "kind", end="bonus"),
                  R("leave", "\"Forget it. Wrong time.\"", "cold", end="leave")])},
              "ends": {
                  "asked": [O("\"I'll see,\" he says, which from him is nearly a yes. He writes {kitman.short}'s name on a pad.", npc=[("chairman", 0, 4), ("kitman", 2)], arc={"set": {"deal": "asked"}}, cs="cs-handshake")],
                  "bonus": [O("He looks at you for a long time. \"Fine. If we go down, it's your money. Not a word to him.\"", fx={"boss": 2}, npc=[("chairman", 2, 6)], mem=[("chairman", "offered-my-bonus-for-the-kit-man", 3)], arc={"set": {"deal": "bonus"}}, cs="cs-hand-over")],
                  "leave": [O("He goes back to his crossword. \"Seven across. 'Sacrifice'. Nine letters.\"", npc=[("chairman", -2)], arc={"set": {"deal": "none"}}, cs="cs-drive-past")]}}),
        B("kmj-3-tree", "The kit room Christmas", "Tinsel in the kit room", "compound:canteen", ["arrive:training"], "kitman", n=3,
          after=AFTER1("kmj-1-pegs", (3, 5)), requires=ph("christmas"),
          setup=["Christmas week. {kitman.short} has put a tree in the kit room, between the dryers.",
                 "{if inDropZone}There's a cardboard box under it. He says it's for the decorations. It's full of his mugs.{/if}{if !inDropZone}He's in a paper hat. \"{season.position}! I'll take it.\"{/if}"],
          choices=[
              C("help", "Help him finish the tree.", "kind", [
                  O("You hang a sock on a boot hook. He tells you about the year the boiler went and they dried the kit on the floodlights.", iff="inDropZone", npc=[("kitman", 6)], mem=[("kitman", "did-the-kit-room-tree", 2)], arc={"set": {"xmas": "tree"}}),
                  O("You hang a sock on a boot hook. He hums a carol, wrong words, all the way through.", npc=[("kitman", 5)], mem=[("kitman", "did-the-kit-room-tree", 2)], arc={"set": {"xmas": "tree"}})]),
              C("box", "Take the mugs out of the box and put them back on the shelf.", "brave", [
                  O("He watches you do it and doesn't say anything. Then he puts the kettle on.", iff="inDropZone", fx={"team": 2}, npc=[("kitman", 8, 4)], mem=[("kitman", "put-my-mugs-back", 3)], arc={"set": {"xmas": "mugs"}}),
                  O("There aren't any in the box this year. Just tinsel. He puts the kettle on anyway.", npc=[("kitman", 4)], arc={"set": {"xmas": "mugs"}})]),
              C("walk", "Wave and go and get changed.", "calm", [
                  O("\"Merry Christmas,\" he says to your back.", npc=[("kitman", -2)], arc={"set": {"xmas": "walked"}})])]),
        B("kmj-cs-january", "The board on the wall", "The board in the corridor", "training:corridor", ["arrive:training"], "kitman",
          after=AFTER1("kmj-1-pegs", (4, 6)), requires=ph("january"), cutscene="cs-car-park", stage="3d", size="small",
          setup=["January. Somebody has pinned the table up outside the kit room, and drawn a red line under the safe places in felt tip."],
          choices=[C("on", "Carry on.", "calm", [O("You're {season.position}. {kitman.short} has drawn a little smiling face next to the club's name, or a sad one, depending on the week.", npc=[("kitman", 1)])])]),
        B("kmj-4-runin", "Eight to go", "The run-in", "training:pitch", ["arrive:training"], "kitman", n=4,
          after=AFTER1("kmj-1-pegs", (6, 10)), requires=ph("run-in") + ["!phase:last-day"],
          setup=["{season.gamesLeft} games left. You're {season.position}.",
                 "{if inDropZone}{kitman.short} is folding towels on the touchline with a face like a wet weekend. {season.gapSafety} points.{/if}",
                 "{if clearOfDrop>=1 && clearOfDrop<=4}{kitman.short} has stopped looking at the table. He says it's bad luck. You're {season.clearOfDrop} clear.{/if}",
                 "{if clearOfDrop>=5}{kitman.short} is planning his summer out loud. The caravan. The seaside. Every year.{/if}"],
          talk={"start": "r1", "nodes": {
              "r1": N("kitman", ["\"Saturday,\" he says. \"What are you doing Saturday?\""], [
                  R("goal", "\"Scoring. Write it on the door.\"", "confident", end="goal"),
                  R("work", "\"Running till I'm sick.\"", "brave", end="work"),
                  R("calm", "\"Same as always. One game at a time.\"", "calm", end="calm")])},
              "ends": {
                  "goal": [O("He gets the marker out and writes SAT on the back of the door, next to your name. Then a question mark.", fx={"team": 2}, npc=[("kitman", 4)])],
                  "work": [O("\"Good lad.\" He gives you the towel he was folding. It's still warm.", fx={"energy": -5, "team": 2}, npc=[("kitman", 4, 2)])],
                  "calm": [O("\"One game at a time,\" he says back to you, like it's a prayer.", npc=[("kitman", 2)])]}}),
        B("kmj-5-lastday", "The last day", "The last day", "stadium:tunnel", ["walkout"], "kitman", n=5,
          after=AFTER1("kmj-1-pegs", (8, 12)), requires=ph("last-day"), cutscene="cs-tunnel",
          setup=["The last day. You're {season.position}. {kitman.short} is at the tunnel door with the spare shirts over his arm, like every week.",
                 "{if inDropZone}{season.gapSafety} points from safety. It's not in your hands.{/if}{if !inDropZone}{if clearOfDrop<=3}{season.clearOfDrop} clear. Lose and it could still go.{/if}{/if}"],
          choices=[
              C("nod", "Give him a nod on the way out.", "calm", [O("He nods back. He always nods back.", npc=[("kitman", 3)])]),
              C("hug", "Stop and give him a hug in front of everyone.", "kind", [O("The lads behind you start clapping. He tells you all to get out there, and he means it.", fx={"team": 2}, npc=[("kitman", 5)], cs="cs-guard-of-honour")])]),
        B("kmj-6-morning", "The last morning", "The morning after the season", "compound:car-park", ["season-end"], "kitman", n=6,
          after=AFTER1("kmj-1-pegs", (4, 6)),
          setup=["The season's over. You finished {season.position}. You drive in to clear your locker."],
          choices=[
              C("find", "Go and find him in the kit room.", "kind", [
                  O("The club's down. He's in the kit room in his coat, and he's still got his key. \"Chairman said something about a bonus.\" He looks at you. You look at the floor.", iff="inDropZone && arc.deal=='bonus'",
                    fx={"moneyWeeks": -4, "team": 4}, npc=[("kitman", 12, 10)], mem=[("kitman", "kept-me-in-a-job", 3)], arc={"end": "on-your-money"}, book=tag("kept-the-kit-man", "kmjb", "Paid the kit man's wage the summer the club went down."), cs="cs-hand-over"),
                  O("The club's down. The kit room's empty and the radio's gone. There's a note on your peg in his writing: \"Look after the shirts. D.\"", iff="inDropZone",
                    fx={"team": -3, "fans": -2}, npc=[("kitman", 2)], mem=[("kitman", "was-there-when-i-left", 2)], arc={"end": "the-van-is-gone"}, cs="cs-quiet-moment"),
                  O("Top end of the table. He's showing everyone a new washing machine like it's a baby. \"Chairman found the money. Don't ask me how.\"", iff="position<=4",
                    fx={"team": 3, "fans": 2}, npc=[("kitman", 6, 4)], mem=[("kitman", "the-season-i-got-a-rise", 2)], arc={"end": "a-rise"}, cs="cs-kit-room"),
                  O("You stayed up. He's in the kit room with the radio on too loud, sorting next season's socks. \"Same again, then.\"",
                    fx={"team": 3}, npc=[("kitman", 6, 2)], mem=[("kitman", "stayed-up-with-me", 2)], arc={"end": "he-stays"}, book=tag("the-kit-man-stayed", "kmjs", "The season the club stayed up and the kit man kept his job."), cs="cs-kit-room")]),
              C("drive", "Clear your locker and go. It's been a long season.", "calm", [
                  O("You drive out past the kit room window. The light's off. On the way home the chairman's text comes in: the kit room is one part-timer from July.", iff="inDropZone && !arc.deal=='bonus'",
                    fx={"team": -3}, npc=[("kitman", -4)], mem=[("kitman", "didnt-say-goodbye", 2)], arc={"end": "the-van-is-gone"}, cs="cs-drive-past"),
                  O("You drive out. The chairman texts: \"Your bonus is going where you said. He doesn't know.\"", iff="inDropZone",
                    fx={"moneyWeeks": -4}, npc=[("chairman", 2, 4)], mem=[("kitman", "kept-me-in-a-job", 3)], arc={"end": "on-your-money"}, cs="cs-drive-call"),
                  O("You drive out. His van's in its spot, a sticker in the back window: SEE YOU IN JULY.",
                    fx={"team": 1}, npc=[("kitman", 2)], arc={"end": "he-stays"}, cs="cs-drive-past")])]),
        B("kmj-7-july", "July", "Pre-season again", "training:dressing-room", ["arrive:training"], "kitman", n=7,
          after={"beat": "kmj-6-morning", "seasons": [1, 1]}, size="small",
          setup=["A new season, new shirts on the pegs.",
                 "{if ended(arc-the-kit-mans-job:the-van-is-gone)}The man hanging them is twenty-five and wears headphones. On your peg there's a postcard from the seaside: \"Caravan's lovely. Win something. D\"{/if}",
                 "{if !ended(arc-the-kit-mans-job:the-van-is-gone)}{kitman.short} is hanging them, radio on, singing the wrong words.{/if}"],
          choices=[C("ring", "Give him a ring.", "kind", [O("{if ended(arc-the-kit-mans-job:the-van-is-gone)}He answers on the first ring, like he was holding the phone.{/if}{if !ended(arc-the-kit-mans-job:the-van-is-gone)}He answers from ten yards away and waves.{/if}", npc=[("kitman", 4)])]),
                   C("peg", "Hang your own shirt up straight.", "calm", [O("You do it neatly. Somebody taught you that.", fx={"team": 1}, npc=[("kitman", 1)])])]),
    ],
    epilogue=("kmj-7-july", (5, 8)),
    promises={"p-kmj-word": P("p-kmj-word", "kitman", "Have a word with the chairman about {kitman.short}'s job",
                              {"weeks": [3, 9]}, {"beat": "kmj-2-office", "ends": ["asked", "bonus"]}, "Before Christmas",
                              O("You said you'd have a word, and you did.", npc=[("kitman", 6, 4)], mem=[("kitman", "spoke-up-for-me", 2)]),
                              O("You said you'd have a word with the chairman. He found out you never did.", npc=[("kitman", -8, -6, 4)], mem=[("kitman", "never-had-the-word", 3)]),
                              remind="\"Don't forget the chairman. No pressure. Bit of pressure. D\"")},
))

def GB_END(lead):
    return [
              O(lead + "He took your last penalty and finished ahead. \"I'll never forget that,\" he says, quietly, and means it.", iff="arc.pen=='gave'",
                fx={"team": 4}, npc=[("mate", 6, 6)], mem=[("mate", "let-me-win-the-boot", 3)], arc={"end": "you-gave-it"}, book=tag("gave-away-the-golden-boot", "gbgv", "Gave your strike partner the last-day penalty that won him the golden boot."), cs="cs-handshake"),
              O(lead + "Your number's bigger. {mate.short} pays {if arc.bet=='twenty'}the twenty and the pizza{/if}{if !arc.bet=='twenty'}the tenner{/if} in coins, one at a time, while the lads count out loud.", iff="outscored(mate) && roll<0.85",
                fx={"fame": 2, "team": 2}, npc=[("mate", 2, 4)], mem=[("mate", "beat-me-to-the-boot", 2)], arc={"end": "your-boot"}, book=tag("club-golden-boot", "gbcl", "Finished a season as the club's top scorer."), cs="cs-dressing-room"),
              O(lead + "Level. Dead level. Somebody gets a coin out. You both say no, and split it.", iff="outscored(mate)",
                fx={"team": 3}, npc=[("mate", 4, 2)], arc={"end": "shared"}, cs="cs-handshake"),
              O(lead + "His number's bigger. You pay up on the bench in front of everyone, {if arc.bet=='twenty'}twenty quid and a pizza menu{/if}{if arc.bet=='ten'}a tenner in coins{/if}. The lads film it.", iff="!outscored(mate) && arc.bet=='ten' || !outscored(mate) && arc.bet=='twenty'",
                fx={"fame": -1, "team": 3}, npc=[("mate", 4, 2)], mem=[("mate", "beat-me-to-the-boot", 2)], arc={"end": "his-boot"}, cs="cs-dressing-room"),
              O(lead + "His number's bigger. He frames the tenner in the dressing room, next to the fire exit sign.",
                fx={"team": 2}, npc=[("mate", 3)], mem=[("mate", "beat-me-to-the-boot", 2)], arc={"end": "his-boot"}, cs="cs-dressing-room")]


# ════════════════════════════════════════════════════════════════════════════
# 2. THE GOLDEN BOOT (common): you and your strike partner, all season.
# ════════════════════════════════════════════════════════════════════════════
CAST = [{"slot": "mate", "pick": "squad", "where": ["age>=20"], "order": "best"}, {"slot": "manager", "pick": "manager"}]
STORIES.append(story(
    "the-golden-boot.json", "arc-the-golden-boot", "The golden boot", "mate",
    "You scored early, and so did {mate.short}. A tenner on who finishes top scorer turns into a season: the count on the dressing-room whiteboard, a Christmas penalty, and the last-day spot kick that settles it.",
    "medium", ["mate", "manager"], ["funny", "competitive", "warm"],
    {"chance": 0.06, "tier": "common", "stage": "any", "when": [EARLY]},
    {"kind": "after-match"},
    CAST, {"bet": "none", "xmas": "none", "pen": "none"},
    [("your-boot", "Your boot", "You finished the club's top scorer. {mate.short} paid the tenner in five-pence pieces."),
     ("his-boot", "His boot", "{mate.short} pipped you. He's had the tenner framed, which seems a lot for a tenner."),
     ("you-gave-it", "You gave it him", "You let him take the last-day penalty, and it won him the boot. He's never forgotten it."),
     ("shared", "Shared", "Level on goals at the end. You split the tenner and the dressing room never let either of you forget it.")],
    [
        B("gb-1-bet", "A tenner", "A bet in the dressing room", "training:dressing-room", ["after-match"], "mate", n=1,
          treq=["lastGoals>=1"], rarity="common",
          setup=["You scored today, and so did {mate.name}. He's writing both your names on the dressing-room whiteboard with a tally under each."],
          talk={"start": "m1", "nodes": {
              "m1": N("mate", ["\"Tenner says I finish above you. Whole season. Loser pays in front of everyone.\""], [
                  R("on", "\"You're on.\"", "confident", end="on"),
                  R("double", "\"Make it twenty and you buy the pizza too.\"", "fiery", end="double"),
                  R("no", "\"Not betting against my own strike partner.\"", "humble", end="no")])},
              "ends": {
                  "on": [O("You shake on it. He draws a little boot over his name.", npc=[("mate", 4)], arc={"set": {"bet": "ten"}}, cs="cs-handshake")],
                  "double": [O("\"Twenty and pizza.\" The lads go up. Someone writes the terms on the board in red.", fx={"team": 2}, npc=[("mate", 4, 2)], arc={"set": {"bet": "twenty"}}, cs="cs-dressing-room")],
                  "no": [O("\"Boring,\" he says, but he rubs your name off the board and writes it again, bigger.", npc=[("mate", 2, 2)], arc={"set": {"bet": "none"}})]}}),
        B("gb-2-board", "The whiteboard", "The tally on the board", "training:dressing-room", ["arrive:training"], "mate", n=2,
          after=AFTER1("gb-1-bet", (2, 5)), requires=ph("autumn"),
          setup=["Autumn. The whiteboard tally: you on {season.goals}.",
                 "{if outscored(mate)}You're ahead, just. {mate.short} has drawn a sad face over your name.{/if}{if !outscored(mate)}He's ahead. He has drawn a crown on his name and a dunce's hat on yours.{/if}"],
          choices=[
              C("rub", "Rub his crown off.", "fiery", [O("He catches you doing it. You both end up rolling round the physio bench. The gaffer walks in.", fx={"boss": -1, "team": 2}, npc=[("mate", 3), ("manager", -1)])]),
              C("pass", "Tell him you'll square more for him. He's working hard.", "kind", [O("\"Don't you dare,\" he says. \"I want to beat you properly.\"", npc=[("mate", 4, 4)])]),
              C("leave", "Leave the board alone.", "calm", [O("The board stays as it is. Somebody adds a third column for the kit man, who has one.", npc=[("mate", 1)])])]),
        B("gb-3-boxing", "Boxing Day penalty", "A penalty at Christmas", "stadium:pitch", ["after-match"], "mate", n=3,
          after=AFTER1("gb-1-bet", (3, 6)), requires=ph("christmas"), stage="screen", gs="match",
          setup=["Christmas. Two-nil up, a penalty, and you're on the spot with {mate.short} next to you. He's on the board one behind you, or one ahead, depending which of you is lying."],
          choices=[
              C("take", "Take it yourself.", "confident", [
                  O("Bottom corner. You run past him to the fans. He claps, a bit slower than everyone else.", iff="roll<0.75", fx={"fans": 2}, npc=[("mate", -2)], arc={"set": {"xmas": "scored"}}),
                  O("The keeper saves it. {mate.short} puts the rebound in and points at the board in the stand you can't see.", npc=[("mate", 3)], arc={"set": {"xmas": "missed"}})]),
              C("give", "Hand him the ball.", "kind", [O("He looks at you like you've given him a car. Top corner. He comes and finds you first.", fx={"team": 3}, npc=[("mate", 8, 4)], mem=[("mate", "gave-me-the-boxing-day-pen", 2)], arc={"set": {"xmas": "gave"}})])]),
        B("gb-cs-board", "Your name in red", "The tally in January", "training:dressing-room", ["arrive:training"], "mate",
          after=AFTER1("gb-1-bet", (4, 8)), requires=ph("january"), cutscene="cs-dressing-room", size="small",
          setup=["January. The lads have rubbed out every other name on the whiteboard. It's just the two of you now, in red."],
          choices=[C("on", "Carry on.", "calm", [O("Under the names, somebody has written GAME ON in the kit man's handwriting.", npc=[("mate", 1)])])]),
        B("gb-4-runin", "The run-in", "Eight games to go", "training:pitch", ["arrive:training"], "mate", n=4,
          after=AFTER1("gb-1-bet", (6, 10)), requires=ph("run-in") + ["!phase:last-day"],
          setup=["{season.gamesLeft} games left. You're on {season.goals}. The table says {season.position}, but nobody in the dressing room is talking about the table.",
                 "{if topOfLeague}You're top, too. The gaffer has asked you both to stop making it about yourselves. Nobody listens.{/if}{if inDropZone}You're in the drop. The gaffer has banned the whiteboard. It's under a towel now.{/if}"],
          talk={"start": "t1", "nodes": {
              "t1": N("manager", ["\"Right, you two. I don't care who wins your little tenner. Whoever's in the better spot, you give it to him. Clear?\""], [
                  R("yes", "\"Clear, gaffer.\"", "humble", end="yes"),
                  R("no", "\"I'm not passing to him in front of goal. No chance.\"", "fiery", end="no")])},
              "ends": {
                  "yes": [O("{mate.short} says clear too. In the warm-up he passes to you twice in front of goal and winks.", fx={"boss": 3}, npc=[("manager", 2, 3), ("mate", 2)])],
                  "no": [O("The gaffer stares at you. {mate.short} laughs out loud and has to go and stand by the cones.", fx={"boss": -3, "team": 1}, npc=[("manager", -2, -2), ("mate", 2)])]}}),
        B("gb-5-pen", "The last penalty", "A penalty on the last day", "stadium:pitch", ["after-match"], "mate", n=5,
          after=AFTER1("gb-1-bet", (8, 12)), requires=ph("last-day"), stage="screen", gs="match", cutscene="cs-tunnel",
          setup=["The last day. Late on, a penalty. You're on {season.goals}. {if outscored(mate)}You're ahead of him or level. Score and it's yours.{/if}{if !outscored(mate)}He's one ahead. Score and you draw level.{/if}"],
          choices=[
              C("take", "Take it.", "confident", [
                  O("You put it in. You don't look at the board. You look at him, and he's smiling anyway.", iff="roll<0.78", fx={"fans": 2}, arc={"set": {"pen": "scored"}}, cs="cs-guard-of-honour"),
                  O("You hit the post. The ground goes quiet. {mate.short} puts his arm round you before anyone else does.", npc=[("mate", 4)], arc={"set": {"pen": "missed"}}, cs="cs-quiet-moment")]),
              C("give", "Give him the ball. He's had a season too.", "kind", [O("He takes it, puts it in, and doesn't celebrate. He just walks back to you with the ball and gives it you.", fx={"team": 4}, npc=[("mate", 10, 6)], mem=[("mate", "gave-me-the-golden-boot", 3)], arc={"set": {"pen": "gave"}}, cs="cs-hand-over")])]),
        B("gb-6-count", "The count", "Who won it", "training:dressing-room", ["season-end"], "mate", n=6,
          after=AFTER1("gb-1-bet", (4, 6)),
          setup=["The season's done. You finished {season.position}, on {season.goals} goals. The lads gather round the whiteboard for the count."],
          choices=[C("count", "Let them count.", "calm", GB_END("")), C("look", "Don't look. Get in the shower and let them shout it through the door.", "humble", GB_END("You hear it through the shower door. "))]),
        B("gb-7-next", "A season on", "The whiteboard again", "training:dressing-room", ["arrive:training"], "mate", n=7,
          after={"beat": "gb-6-count", "seasons": [1, 1]}, size="small",
          setup=["A new season. Somebody has cleaned the whiteboard. {mate.short} is standing in front of it with a pen.",
                 "{if ended(arc-the-golden-boot:you-gave-it)}Before he writes anything, he draws a little penalty spot next to your name.{/if}{if ended(arc-the-golden-boot:your-boot)}He writes CHAMP over your name, then crosses it out.{/if}"],
          choices=[C("again", "\"Same again?\"", "confident", [O("\"Same again.\" He writes both names and a zero under each.", npc=[("mate", 3)])]),
                   C("no", "\"Leave it blank this year.\"", "humble", [O("He writes TEAM instead, in capitals, and draws a boot under it.", fx={"team": 2}, npc=[("mate", 2)])])]),
    ],
    epilogue=("gb-7-next", (5, 8)),
))

# ════════════════════════════════════════════════════════════════════════════
# 3. THE CONTRACT YEAR (common): your own last year, with an agent on the phone.
# ════════════════════════════════════════════════════════════════════════════
CAST = [{"slot": "agent", "pick": "agent"}, {"slot": "manager", "pick": "manager"}, {"slot": "partner", "pick": "partner", "optional": True}]
STORIES.append(story(
    "the-contract-year.json", "arc-the-contract-year", "The contract year", "agent",
    "Your deal runs out in the summer. {agent.short} rings in pre-season with a plan. The club makes an offer at Christmas, the January window rattles, and by the last day you have to choose: the pen, or the door.",
    "medium", ["agent", "manager", "partner"], ["tense", "money"],
    {"chance": 0.04, "tier": "common", "stage": "established", "when": [EARLY, "age>=21", "clubApps>=10"]},
    {"kind": "phone", "ignored": "back-worse"},
    CAST, {"plan": "none", "offer": "none", "jan": "none"},
    [("signed-on", "Signed on", "You signed a new deal before the summer. Same peg, better money."),
     ("loyal-rate", "The loyal rate", "You signed for less than you could have got, because you wanted to stay. The fans know it."),
     ("free-agent", "On a free", "You let the contract run out and walked away on a free. The summer is yours to sell."),
     ("the-big-one", "The big one", "You held out and the club blinked. The biggest deal in the dressing room, and everyone knows that too.")],
    [
        B("cy-1-call", "The call", "Your agent rings", "home:sofa", ["home:evening"], "agent", n=1, template="phone-call", stage="phone", rarity="common", cutscene="cs-sofa-text",
          setup=["Pre-season. {agent.name} rings at ten at night, which means it's about money."],
          talk={"start": "a1", "nodes": {
              "a1": N("agent", ["\"Your deal's up in June. This is the year. We can sign early and be safe, or run it down and let them sweat. What do you want?\""], [
                  R("stay", "\"Get me a new deal here. I'm happy.\"", "humble", end="stay"),
                  R("sweat", "\"Let them sweat.\"", "confident", end="sweat"),
                  R("wait", "\"Let's see how the season goes.\"", "calm", end="wait")])},
              "ends": {
                  "stay": [O("\"Happy doesn't pay my bills,\" he says, but he writes it down.", npc=[("agent", -2, 2)], arc={"set": {"plan": "stay"}}, cs="cs-handshake")],
                  "sweat": [O("You can hear him smiling down the phone. \"That's my boy.\"", npc=[("agent", 6)], arc={"set": {"plan": "sweat"}}, cs="cs-drive-call")],
                  "wait": [O("\"Season goes well, we're rich. Season goes badly, we're on a free. Fine.\"", npc=[("agent", 2)], arc={"set": {"plan": "wait"}})]}}),
        B("cy-2-gaffer", "The gaffer asks", "The gaffer asks about your future", "club:office", ["arrive:training"], "manager", n=2,
          after=AFTER1("cy-1-call", (2, 5)), requires=ph("autumn"),
          setup=["Autumn. You're {season.position}, you've {season.goals} goals. The gaffer shuts the office door."],
          talk={"start": "g1", "nodes": {
              "g1": N("manager", ["\"Straight question. Are you staying? I'm building next season and I need to know if you're in it.\""], [
                  R("yes", "\"I'm staying, gaffer. Sort the paper and I'll sign.\"", "humble", end="yes", promise="p-cy-sign"),
                  R("depends", "\"Depends on the offer.\"", "honest", end="depends"),
                  R("agent", "\"Speak to my agent.\"", "cold", end="agent")])},
              "ends": {
                  "yes": [O("He stands up and shakes your hand across the desk. \"That's all I wanted.\"", fx={"boss": 4}, npc=[("manager", 4, 4)], arc={"set": {"offer": "promised"}}, cs="cs-handshake")],
                  "depends": [O("\"Fair enough,\" he says. \"At least you're honest.\"", npc=[("manager", 0, 2)], arc={"set": {"offer": "depends"}})],
                  "agent": [O("He nods slowly. \"Right. I'll get the chairman to speak to him, then.\" He doesn't look at you on the way out.", fx={"boss": -3}, npc=[("manager", -4, -2)], arc={"set": {"offer": "agent"}}, cs="cs-drive-past")]}}),
        B("cy-3-offer", "The offer", "The club's offer", "club:office", ["arrive:training"], "manager", n=3,
          after=AFTER1("cy-1-call", (3, 7)), requires=ph("christmas", "january"), stage="screen", gs="contract",
          setup=["The club's offer is on the desk. You're {season.position}.",
                 "{if position<=4}They know what you're worth. The number's big.{/if}{if inDropZone}You're in the drop, and the number reads like it.{/if}{if !inDropZone && position>4}The number is fine. Just fine.{/if}"],
          choices=[
              C("sign", "Sign it now.", "humble", [O("You sign. The gaffer gets the club photographer in from the car park.", fx={"boss": 4, "fans": 3}, npc=[("manager", 4, 4), ("agent", -4)], contract={"years": 3, "wagePct": 10}, arc={"set": {"offer": "signed"}}, cs="cs-handshake")]),
              C("hold", "Leave it on the desk. You'll talk in the summer.", "confident", [O("The gaffer puts it back in the drawer, carefully, like it might go off.", npc=[("manager", -2), ("agent", 4)], arc={"set": {"offer": "held"}}, cs="cs-drive-past")])]),
        B("cy-4-window", "The window", "A text in January", "home:sofa", ["home:evening"], "agent", n=4,
          after=AFTER1("cy-1-call", (5, 9)), requires=ph("january"), template="text-thread", stage="phone", cutscene="cs-sofa-text",
          setup=["January. {agent.short}: \"Two clubs have rung. One's a big one. They'd want you now, or on a free in the summer. Don't tell your gaffer.\""],
          choices=[
              C("listen", "\"Tell me more.\"", "confident", [O("He sends a voice note four minutes long. You listen to it in the bath.", npc=[("agent", 4)], arc={"set": {"jan": "listened"}})]),
              C("no", "\"I've told you. Not interested.\"", "humble", [O("\"Your loss,\" he sends. Then a minute later: \"Respect though.\"", npc=[("agent", -2, 4)], arc={"set": {"jan": "no"}})]),
              C("tell", "Tell the gaffer anyway.", "honest", [O("You go in the next morning and tell him. He's quiet, then thanks you. {agent.short} hears about it by lunch.", fx={"boss": 4}, npc=[("manager", 4, 6), ("agent", -6, 0, 4)], arc={"set": {"jan": "told"}}, cs="cs-car-park")])]),
        B("cy-cs-gate", "A coat at the gate", "Someone at the gate", "compound:car-park", ["arrive:training"], "agent",
          after=AFTER1("cy-1-call", (5, 9)), requires=ph("january"), cutscene="cs-car-park", size="small",
          setup=["January. You pull in and there's a man in a long coat at the training-ground gate with a notebook. Not one of yours."],
          choices=[C("on", "Carry on.", "calm", [O("He writes something down as you walk past. {agent.short} texts a minute later: \"Don't look at him.\"", npc=[("agent", 1)])])]),
        B("cy-5-runin", "The run-in", "Eight games left on the deal", "training:pitch", ["arrive:training"], "manager", n=5,
          after=AFTER1("cy-1-call", (7, 11)), requires=ph("run-in") + ["!phase:last-day"],
          setup=["{season.gamesLeft} games left, on the season and on your deal. You're {season.position}. The crowd sang your name on Saturday {if form>=9}and asked you to sign da ting{/if}{if form<9}, mostly{/if}."],
          choices=[
              C("focus", "Shut it out. Football first.", "calm", [O("You train like it's your first week. The gaffer notices.", fx={"boss": 2}, npc=[("manager", 2, 2)])]),
              C("fans", "Wave at the fans after training, the ones at the fence.", "kind", [O("A lad holds up a sign: SIGN IT. You laugh and point at him.", fx={"fans": 3})])]),
        B("cy-6-summer", "The last day of the deal", "Your contract runs out", "club:office", ["season-end"], "agent", n=6,
          after=AFTER1("cy-1-call", (4, 6)), stage="screen", gs="contract",
          setup=["The season's over: {season.position}. Your deal ends in a month. {agent.short} is on speaker in the gaffer's office."],
          choices=[
              C("sign", "Sign what's on the desk.", "humble", [
                  O("You already signed at Christmas. The gaffer just slides a pen across anyway, for the photo.", iff="arc.offer=='signed'", fx={"boss": 3, "fans": 2}, npc=[("manager", 3)], arc={"end": "signed-on"}, cs="cs-handshake"),
                  O("It's less than the big club would pay, and everyone knows it. You sign. The gaffer tells the fans himself.", iff="arc.jan=='listened' || arc.plan=='sweat'", fx={"fans": 6, "boss": 4}, npc=[("manager", 6, 6), ("agent", -6, 0, 2)], mem=[("manager", "signed-for-less-to-stay", 3)], contract={"years": 3}, arc={"end": "loyal-rate"}, book=tag("signed-for-less", "cysl", "Signed for less than you could have got, to stay."), cs="cs-handshake"),
                  O("You sign. Same peg, three more years.", fx={"boss": 4, "fans": 2}, npc=[("manager", 4, 2)], contract={"years": 3, "wagePct": 10}, arc={"end": "signed-on"}, cs="cs-handshake")]),
              C("hold", "\"Double it, or I walk.\"", "fiery", [
                  O("Top of the table, and they can't lose you. The chairman comes down himself. He doubles it.", iff="position<=3", fx={"boss": -4, "fame": 4}, npc=[("manager", -2, 2), ("agent", 8)], contract={"years": 4, "wagePct": 50}, arc={"end": "the-big-one"}, cs="cs-hand-over"),
                  O("The gaffer stands up and opens the door. \"Good luck, son.\" {agent.short} is already ringing someone else.", fx={"boss": -6, "fans": -3}, npc=[("manager", -6, -4, 4), ("agent", 4)], mem=[("manager", "walked-out-on-a-free", 3)], arc={"end": "free-agent"}, cs="cs-drive-past", pb=["p-cy-sign"])]),
              C("walk", "Let it run out. Time for something new.", "brave", [
                  O("You shake the gaffer's hand. He says he understands. {if partner}{partner.short} has already looked at houses somewhere else.{/if}", fx={"boss": -3, "fame": 2}, npc=[("manager", -2, 2), ("agent", 6)], arc={"end": "free-agent"}, book=tag("left-on-a-free", "cyfr", "Let your contract run out and left on a free."), cs="cs-park-walk", pb=["p-cy-sign"])])]),
        B("cy-7-after", "A season on", "Your agent rings again", "home:sofa", ["home:evening"], "agent", n=7, template="phone-call", stage="phone",
          after={"beat": "cy-6-summer", "seasons": [1, 1]}, size="small",
          setup=["A new season. {agent.short} rings, just to talk, he says, which is never true.",
                 "{if ended(arc-the-contract-year:loyal-rate)}\"Still think you left money on the table. Still proud of you, mind.\"{/if}{if ended(arc-the-contract-year:free-agent)}\"Best summer of my life, that. Yours too, I hope.\"{/if}",
                 "{if ended(arc-the-contract-year:the-big-one)}\"They still talk about that meeting. The chairman's tie.\"{/if}"],
          choices=[C("laugh", "Laugh and let him talk.", "kind", [O("He talks for forty minutes. None of it is about money, nearly.", npc=[("agent", 3)])]),
                   C("busy", "\"Busy, mate. Ring you later.\"", "cold", [O("\"You won't,\" he says, cheerfully.", npc=[("agent", -2)])])]),
    ],
    epilogue=("cy-7-after", (5, 8)),
    promises={"p-cy-sign": P("p-cy-sign", "manager", "Sign the new deal when the gaffer sorts it",
                             {"beat": "cy-6-summer"}, {"beat": "cy-6-summer", "ends": ["sign"]}, "By the summer",
                             O("You said you'd sign, and you did.", npc=[("manager", 6, 6)], mem=[("manager", "kept-his-word-on-the-deal", 2)]),
                             O("You told him you were staying. You didn't.", fx={"boss": -4}, npc=[("manager", -10, -8, 6)], mem=[("manager", "said-hed-sign-and-didnt", 3)]))},
))

# ════════════════════════════════════════════════════════════════════════════
# 4. THE BANNER (common): the fans' banner, all season, at the walk-out.
# ════════════════════════════════════════════════════════════════════════════
CAST = [{"slot": "fan", "pick": "fan"}, {"slot": "kidfan", "pick": "kidfan"}, {"slot": "chairman", "pick": "chairman"}]
STORIES.append(story(
    "the-banner.json", "arc-the-banner", "The banner", "fan",
    "{fan.name} and the lads behind the goal have made a banner, and every month it says something new about how the season is going. A season told in bedsheets and paint, from the opening day to the last.",
    "medium", ["fan", "kidfan", "chairman"], ["funny", "warm", "fans"],
    {"chance": 0.08, "tier": "common", "stage": "any", "when": ["phase:opening-day || phase:autumn"]},
    {"kind": "big-day"},
    CAST, {"helped": "none", "xmas": "none", "last": "none"},
    [("your-face", "Your face", "The last banner of the season was your face, eight feet high, in slightly the wrong colour. It's in the club bar now."),
     ("thank-you", "Thank you", "The last banner said THANK YOU in letters a yard high. You kept a corner of it."),
     ("we-go-again", "We go again", "The last banner said WE GO AGAIN. It was a bad season. They still made it."),
     ("banned-banner", "The banned banner", "The chairman had the banner taken down. The fans made a smaller one that said WHY.")],
    [
        B("ban-1-unfurl", "Opening day", "Something behind the goal", "stadium:tunnel", ["walkout"], "fan", n=1, rarity="common", cutscene="cs-tunnel",
          setup=["The opening day. You walk out and there it is behind the goal: two bedsheets sewn together, painted in the club colours. THIS IS OUR YEAR. Underneath, smaller: {you.short} {you.number}."],
          choices=[
              C("clap", "Go over at the end and clap them.", "kind", [O("{fan.name} is holding one corner. He shouts something about the paint taking three nights. {kidfan.short} is holding the other.", fx={"fans": 3}, npc=[("fan", 4), ("kidfan", 4)], arc={"set": {"helped": "clapped"}}, cs="cs-guard-of-honour")]),
              C("point", "Point at your name and laugh.", "confident", [O("The whole end laughs with you. Somebody starts a song about the bedsheets.", fx={"fans": 2, "fame": 1}, npc=[("fan", 3)], arc={"set": {"helped": "pointed"}})]),
              C("ignore", "Keep your head down. It's a game.", "calm", [O("You don't look. After the game {fan.short} says on the forum that you didn't look.", npc=[("fan", -2)], arc={"set": {"helped": "ignored"}}, cs="cs-drive-past")])]),
        B("ban-2-paint", "The paint", "The fans need a hand", "home:door", ["home:evening"], "fan", n=2,
          after=AFTER1("ban-1-unfurl", (3, 6)), requires=ph("autumn"),
          setup=["Autumn. You're {season.position}. {fan.name} turns up at your door with {kidfan.short} and three tins of paint. \"New banner. We need someone who can spell. Come and help us at the social club Thursday?\""],
          talk={"start": "f1", "nodes": {
              "f1": N("fan", ["\"{if position<=6}We're thinking BELIEVE. In capitals.{/if}{if inDropZone}We're thinking KEEP THE FAITH. Small letters. Don't want to jinx it.{/if}{if !inDropZone && position>6}We're thinking something. We haven't decided what.{/if}\""], [
                  R("yes", "\"I'll be there Thursday. Bring brushes.\"", "kind", end="yes", promise="p-ban-thursday"),
                  R("money", "\"Can't make it. Here, buy the good paint.\"", "humble", end="money"),
                  R("no", "\"No. I can't be seen doing that.\"", "cold", end="no")])},
              "ends": {
                  "yes": [O("{kidfan.short} does a little run round your front garden.", npc=[("fan", 4), ("kidfan", 6)], arc={"set": {"helped": "promised"}}, cs="cs-doorstep")],
                  "money": [O("You give him two twenties. He says it's too much and takes it.", fx={"moneyWeeks": -1, "fans": 1}, npc=[("fan", 2)], arc={"set": {"helped": "paid"}}, snub="fan")],
                  "no": [O("\"Right you are.\" He picks up the tins and walks off. {kidfan.short} looks back twice.", npc=[("fan", -4, 0, 2), ("kidfan", -4)], arc={"set": {"helped": "refused"}}, snub="fan", cs="cs-drive-past")]}}),
        B("ban-3-social", "The social club", "Thursday at the social club", "town:social-club", ["home:evening"], "fan",
          after=AFTER1("ban-2-paint", (0, 1)), requires=["arc.helped=='promised'"],
          setup=["Thursday. The social club, the tables pushed back, the banner on the floor. {fan.short} hands you a brush."],
          choices=[
              C("letters", "Do the big letters.", "brave", [O("You get paint on your good trainers. It's the best night you've had all month.", fx={"fans": 4}, npc=[("fan", 6, 4), ("kidfan", 6)], mem=[("fan", "painted-the-banner-with-us", 3)], cs="cs-pub-corner")]),
              C("kid", "Let {kidfan.short} do the letters. You hold the sheet.", "kind", [O("The letters go up and down like a heartbeat. {kidfan.short} says it's the best thing he's ever done.", fx={"fans": 3}, npc=[("kidfan", 10, 4), ("fan", 4)], mem=[("kidfan", "painted-the-banner-with-me", 3)], cs="cs-pub-corner")])]),
        B("ban-cs-repaint", "The banner, repainted", "The banner's been repainted", "stadium:tunnel", ["walkout"], "fan",
          after=AFTER1("ban-1-unfurl", (2, 5)), requires=ph("autumn"), cutscene="cs-tunnel", size="small",
          setup=["Autumn. You walk out, and the banner behind the goal has been painted over since last week."],
          choices=[C("on", "Carry on.", "calm", [O("{if position<=4}It says BELIEVE now, and you're {season.position}.{/if}{if inDropZone}It says KEEP THE FAITH, very small.{/if}{if !inDropZone && position>4}Same words, a new coat of paint, and a dog in the corner.{/if}", npc=[("fan", 1)])])]),
        B("ban-4-xmas", "The Christmas banner", "A Christmas banner", "stadium:tunnel", ["walkout"], "fan", n=3,
          after=AFTER1("ban-1-unfurl", (4, 8)), requires=ph("christmas"), cutscene="cs-tunnel",
          setup=["Christmas. The banner has tinsel on it.",
                 "{if topOfLeague}TOP AT CHRISTMAS. It's in gold.{/if}{if inDropZone}SANTA PLEASE: {season.gapSafety} POINTS.{/if}{if !topOfLeague && !inDropZone}MERRY CHRISTMAS {you.short}. Your name is spelt wrong.{/if}"],
          choices=[
              C("hat", "Go and put a Santa hat on at the end.", "confident", [O("They lose their minds. It's on the local news, the hat and all.", fx={"fans": 4, "fame": 2}, npc=[("fan", 4)], arc={"set": {"xmas": "hat"}})]),
              C("wave", "A wave, then down the tunnel.", "calm", [O("{kidfan.short} waves back with both arms.", npc=[("kidfan", 2)], arc={"set": {"xmas": "wave"}})])]),
        B("ban-5-board", "The chairman", "The chairman isn't happy", "club:office", ["arrive:training"], "chairman", n=4,
          after=AFTER1("ban-1-unfurl", (6, 10)), requires=ph("january", "run-in") + ["!phase:last-day"],
          setup=["You're {season.position}.",
                 "{if inDropZone}The new banner says CHAIRMAN OUT. He has it in a bin bag in his office.{/if}{if !inDropZone}The new banner has the chairman's name on it with a heart round it. He's had it photographed.{/if}"],
          talk={"start": "c1", "nodes": {
              "c1": N("chairman", ["{if inDropZone}\"I'm banning it. Back me up in the paper and I'll leave the rest of their stuff alone.\"{/if}{if !inDropZone}\"Lovely lads. Tell them I'll pay for the paint next year.\"{/if}"], [
                  R("fans", "\"It's their banner. Leave it.\"", "brave", end="fans"),
                  R("him", "\"Fine. I'll say something.\"", "calm", end="him"),
                  R("quiet", "Say nothing.", silent=True, end="quiet")])},
              "ends": {
                  "fans": [O("He stares at you. The banner goes back up on Saturday, bin-bag creases and all.", iff="inDropZone", fx={"fans": 4, "boss": -2}, npc=[("chairman", -6, 0, 4), ("fan", 6)], arc={"set": {"last": "kept"}}, cs="cs-drive-past"),
                           O("\"Of course,\" he says, slightly hurt you thought he'd touch it.", npc=[("fan", 2)], arc={"set": {"last": "kept"}}, cs="cs-handshake")],
                  "him": [O("You say \"the club is bigger than any banner\" to the paper. {fan.short} cuts it out and pins it to the social club door with a question mark.", iff="inDropZone", fx={"fans": -4}, npc=[("chairman", 4), ("fan", -6, -4, 4)], mem=[("fan", "sided-with-the-chairman", 3)], arc={"set": {"last": "banned"}}, cs="cs-sofa-text"),
                          O("You pass it on. {fan.short} is thrilled and asks for it in writing.", npc=[("fan", 2), ("chairman", 2)], arc={"set": {"last": "kept"}})],
                  "quiet": [O("He takes the silence as a yes.", iff="inDropZone", npc=[("fan", -2)], arc={"set": {"last": "banned"}}),
                            O("He takes the silence as a yes, and buys the paint.", npc=[("chairman", 1)])]}}),
        B("ban-6-last", "The last banner", "The last day", "stadium:tunnel", ["walkout"], "fan", n=5,
          after=AFTER1("ban-1-unfurl", (8, 12)), requires=["phase:last-day || phase:over"], cutscene="cs-tunnel",
          setup=["The last day. You're {season.position}. You walk out and look behind the goal before you look at anything else."],
          choices=[C("look", "Look.", "calm", [
              O("Nothing there. Just a smaller sheet, folded, on the seat where {fan.short} sits. It says WHY.", iff="arc.last=='banned'",
                fx={"fans": -2}, npc=[("fan", -2), ("chairman", -2)], arc={"end": "banned-banner"}, cs="cs-quiet-moment"),
              O("Your face. Eight feet high, slightly the wrong colour. {if mem(fan,'painted-the-banner-with-us')}In the corner, in your own letters from that Thursday: OURS.{/if}", iff="arc.helped=='promised' && !inDropZone || arc.helped=='clapped' && !inDropZone",
                fx={"fans": 6, "fame": 2}, npc=[("fan", 6, 4), ("kidfan", 6)], mem=[("fan", "put-my-face-on-the-banner", 3)], arc={"end": "your-face"}, book=tag("your-face-on-the-banner", "banf", "The fans painted your face on the last-day banner."), cs="cs-guard-of-honour"),
              O("THANK YOU. A yard high. After the game {kidfan.short} cuts you off a corner of it with his mum's scissors.", iff="!inDropZone",
                fx={"fans": 5}, npc=[("kidfan", 6), ("fan", 4)], give="item-old-scarf", giveWords=["A corner of the banner", "Cut off for you by {kidfan.short}. Paint still on it."], arc={"end": "thank-you"}, cs="cs-hand-over"),
              O("WE GO AGAIN. In the drop, and they still painted it. {fan.short} is crying behind it, and pretending he's not.",
                fx={"fans": 4}, npc=[("fan", 6, 2)], mem=[("fan", "stood-with-us-going-down", 2)], arc={"end": "we-go-again"}, cs="cs-quiet-moment")]),
              C("wave", "Wave at them before you look.", "kind", [
              O("You wave first. Then you look, and it's a small sheet on {fan.short}'s seat: WHY. He waves back anyway.", iff="arc.last=='banned'",
                fx={"fans": -1}, npc=[("fan", 1), ("chairman", -2)], arc={"end": "banned-banner"}, cs="cs-drive-past"),
              O("You wave, then look. THANK YOU, a yard high. {kidfan.short} is waving the corner of it at you.",
                fx={"fans": 4}, npc=[("kidfan", 4), ("fan", 4)], arc={"end": "thank-you"}, cs="cs-guard-of-honour")])]),
        B("ban-7-attic", "A season on", "A new banner", "home:door", ["home:evening"], "fan", n=6,
          after={"beat": "ban-6-last", "seasons": [1, 1]}, size="small",
          setup=["A new season. {fan.short} is at your door with a roll of bedsheets under his arm.",
                 "{if ended(arc-the-banner:banned-banner)}\"New season. New banner. Chairman's been told where he can put his bin bags.\"{/if}{if !ended(arc-the-banner:banned-banner)}\"Opening day. Got a new idea. Need your spelling.\"{/if}"],
          choices=[C("look", "Have a look at what he's got.", "kind", [O("It says ONE MORE YEAR. You correct the spelling of YEAR.", fx={"fans": 2}, npc=[("fan", 3)])]),
                   C("later", "\"Not tonight, mate.\"", "calm", [O("\"Opening day, then,\" he says, and goes.", npc=[("fan", -1)])])]),
    ],
    epilogue=("ban-7-attic", (5, 8)),
    promises={"p-ban-thursday": P("p-ban-thursday", "fan", "Help paint the banner at the social club on Thursday",
                                  {"weeks": [0, 1]}, {"beat": "ban-3-social", "ends": ["letters", "kid"]}, "Thursday",
                                  O("You said Thursday, and you came.", npc=[("fan", 6, 4)]),
                                  O("You said you'd come Thursday. They waited for you with a brush.", fx={"fans": -3}, npc=[("fan", -8, -4, 4), ("kidfan", -6)], mem=[("fan", "never-came-to-paint", 3)]),
                                  remind="\"Thursday, 7. Social club. Bring old clothes.\"")},
))


# ════════════════════════════════════════════════════════════════════════════
# 5. THE BUS (uncommon): the promotion push, and a chairman who booked the bus in July.
# ════════════════════════════════════════════════════════════════════════════
CAST = [{"slot": "chairman", "pick": "chairman"}, {"slot": "kidfan", "pick": "kidfan"}, {"slot": "coach", "pick": "coach"}]
STORIES.append(story(
    "the-bus.json", "arc-the-bus", "The bus", "chairman",
    "In July the chairman shows you a brochure: he's booked an open-top bus for May, for when the club goes up. A whole promotion push with a bus in the diary, a deposit he can't get back, and a town waiting to see if he was right.",
    "medium", ["chairman", "kidfan", "coach"], ["funny", "hope", "tense"],
    {"chance": 0.05, "careers": 0.5, "tier": "uncommon", "stage": "any", "when": [EARLY, "divisionLevel>=2"]},
    {"kind": "walk-up"},
    CAST, {"said": "none", "kids": "none", "keep": "none"},
    [("on-the-bus", "On the bus", "You went up, and the chairman's bus went round the town with you on the front of it. He's told everyone he knew in July."),
     ("the-play-offs", "Bus on standby", "The play-offs. The bus is parked behind the stand with its engine off, waiting, and so is the town."),
     ("the-kids-trip", "The kids' trip", "No promotion. The chairman gave the bus to the junior section, and forty kids went to the seaside on it, singing your name."),
     ("the-deposit", "The deposit", "No promotion, and the chairman lost his deposit. He keeps the brochure in his desk drawer, for next year.")],
    [
        B("bus-1-brochure", "The brochure", "The chairman has a brochure", "compound:car-park", ["arrive:training"], "chairman", n=1, rarity="common",
          setup=["Pre-season. The chairman catches you in the car park with a glossy brochure. On the front: an open-top bus, gold ribbons on it."],
          talk={"start": "c1", "nodes": {
              "c1": N("chairman", ["\"Booked it. Second Sunday in May. For when we go up. Deposit's paid, so no pressure.\" He winks. It is a lot of pressure."], [
                  R("jinx", "\"Cancel it. You'll jinx us.\"", "calm", end="jinx"),
                  R("front", "\"Put me on the front of it.\"", "confident", end="front"),
                  R("laugh", "Laugh, and give him the brochure back.", "humble", end="laugh")])},
              "ends": {
                  "jinx": [O("\"Can't. Non-refundable.\" He tucks it under his arm like a newspaper.", npc=[("chairman", -2, 2)], arc={"set": {"said": "jinx"}}, cs="cs-drive-past")],
                  "front": [O("He shakes your hand on it, there in the car park. \"Front seat. Top deck.\"", fx={"boss": 2}, npc=[("chairman", 6, 2)], arc={"set": {"said": "front"}}, cs="cs-handshake")],
                  "laugh": [O("He laughs too. Then he says, \"I'm serious,\" and he is.", npc=[("chairman", 2)], arc={"set": {"said": "laugh"}})]}}),
        B("bus-2-deposit", "The deposit", "The chairman's nerves", "compound:reception", ["arrive:training"], "chairman", n=2,
          after=AFTER1("bus-1-brochure", (2, 5)), requires=ph("autumn"),
          setup=["Autumn. You're {season.position}.",
                 "{if inPromotion}The chairman has the brochure out on the reception desk, showing the cleaners.{/if}{if inPlayOffs}The brochure is in his pocket. You can see the corner of it.{/if}{if gapPlayoffs>=1}{season.gapPlayoffs} points off the play-offs. He's on the phone, asking about the deposit, quietly.{/if}"],
          choices=[
              C("calm", "\"Long way to go. Leave it booked.\"", "calm", [O("He nods, a lot. \"Long way to go,\" he tells the cleaners.", npc=[("chairman", 3)], arc={"set": {"keep": "yes"}})]),
              C("cancel", "\"Ring them back. Get your money.\"", "honest", [O("He holds the phone to his chest. \"You think?\" Then he hangs up without asking.", npc=[("chairman", -2, 3)], arc={"set": {"keep": "doubt"}})])]),
        B("bus-3-kids", "The kids", "A question from the kids", "stadium:tunnel", ["walkout"], "kidfan", n=3,
          after=AFTER1("bus-1-brochure", (3, 7)), requires=ph("christmas"),
          setup=["Christmas. At the tunnel, {kidfan.name} has a card she has made for you. Inside, in felt tip: CAN THE JUNIORS GO ON THE BUS. A drawing of a bus with forty faces."],
          choices=[
              C("yes", "Tell her the juniors get the top deck.", "kind", [O("She runs back to her dad shouting it. The chairman hears from three people by half-time.", fx={"fans": 3}, npc=[("kidfan", 8), ("chairman", -1)], mem=[("kidfan", "promised-us-the-bus", 2)], arc={"set": {"kids": "yes"}}, cs="cs-tunnel")]),
              C("honest", "\"Depends on us going up. Keep shouting.\"", "honest", [O("She takes it very seriously. She shouts all game.", fx={"fans": 1}, npc=[("kidfan", 3, 2)], arc={"set": {"kids": "maybe"}}, cs="cs-handshake")])]),
        B("bus-cs-shoot", "The bus in the car park", "Something big in the car park", "compound:car-park", ["arrive:training"], "chairman",
          after=AFTER1("bus-1-brochure", (5, 9)), requires=ph("january"), cutscene="cs-car-park", size="small",
          setup=["January. The bus is parked in the training-ground car park for a photo. Gold ribbons. The lads walk round it like it might go off."],
          choices=[C("on", "Carry on.", "calm", [O("You're {season.position}. Nobody gets on it. {coach.short} puts a cone on the bottom step, just in case.", npc=[("coach", 1)])])]),
        B("bus-4-runin", "Keep the bus?", "The run-in", "club:office", ["arrive:training"], "chairman", n=4,
          after=AFTER1("bus-1-brochure", (6, 11)), requires=ph("run-in") + ["!phase:last-day"],
          setup=["{season.gamesLeft} to go. You're {season.position}, {season.gapTop} off the top.",
                 "{if gapPlayoffs>=1}And {season.gapPlayoffs} off the play-offs.{/if} The chairman has the bus company's number on a sticky note on his screen."],
          talk={"start": "c1", "nodes": {
              "c1": N("chairman", ["\"Tell me straight, son. Do I keep the bus?\""], [
                  R("keep", "\"Keep it. We're going up.\"", "confident", end="keep"),
                  R("kids", "\"Keep it either way. Give it to the kids if we don't.\"", "kind", end="kids"),
                  R("bin", "\"Cancel it. Get your money back and spend it on a left-back.\"", "cold", end="bin")])},
              "ends": {
                  "keep": [O("He peels the sticky note off and puts it in the bin. \"Going up.\"", fx={"boss": 2, "team": 2}, npc=[("chairman", 4)], arc={"set": {"keep": "yes"}}, cs="cs-handshake")],
                  "kids": [O("He thinks about it for a long time, then writes JUNIORS on the sticky note.", fx={"fans": 2}, npc=[("chairman", 3, 3), ("kidfan", 2)], arc={"set": {"keep": "kids"}}, cs="cs-hand-over")],
                  "bin": [O("He rings them while you're still in the room. The deposit's gone either way. He signs a left-back on a free.", fx={"boss": -2}, npc=[("chairman", -4, 2)], arc={"set": {"keep": "no"}}, cs="cs-drive-past")]}}),
        B("bus-5-last", "The last day", "The last day", "stadium:tunnel", ["walkout"], "coach", n=5,
          after=AFTER1("bus-1-brochure", (8, 12)), requires=ph("last-day"), cutscene="cs-tunnel", size="small",
          setup=["The last day. You're {season.position}. {coach.short} reads the table out in the tunnel like the shipping forecast."],
          choices=[
              C("go", "\"Let's go and get on the bus.\"", "confident", [O("The lads shout it back down the tunnel. You go out with your ears ringing.", fx={"team": 2}, npc=[("coach", 2)])]),
              C("game", "\"One game. Forget the bus.\"", "calm", [O("{coach.short} nods. \"One game.\"", npc=[("coach", 2, 1)])])]),
        B("bus-6-may", "May", "The bus, or not", "compound:car-park", ["season-end"], "chairman", n=6,
          after=AFTER1("bus-1-brochure", (4, 6)),
          setup=["The league is done. You finished {season.position}."],
          choices=[
              C("look", "Go and see the chairman.", "calm", [
                  O("Promoted. The bus is outside the ground with its ribbons on. {if arc.said=='front'}He points at the front seat, top deck.{/if}", iff="inPromotion",
                    fx={"fans": 8, "boss": 4, "fame": 3}, npc=[("chairman", 8, 4)], mem=[("chairman", "rode-on-my-bus", 3)], arc={"end": "on-the-bus"}, book=tag("on-the-chairmans-bus", "busp", "Rode the chairman's open-top bus the season the club went up."), cs="cs-trophy-parade"),
                  O("The play-offs. The bus is parked behind the stand with a sheet over it. The chairman pats it as you go past.", iff="inPlayOffs",
                    fx={"team": 3}, npc=[("chairman", 4)], arc={"end": "the-play-offs"}, cs="cs-car-park"),
                  O("No promotion. The bus is outside the ground anyway, full of juniors in paper crowns. {kidfan.short} is at the front.", iff="arc.keep=='kids' || arc.kids=='yes'",
                    fx={"fans": 6}, npc=[("kidfan", 10, 4), ("chairman", 4)], mem=[("kidfan", "went-on-the-bus", 3)], arc={"end": "the-kids-trip"}, book=tag("the-juniors-bus", "busj", "The juniors went to the seaside on the chairman's promotion bus."), cs="cs-trophy-parade"),
                  O("No promotion. The chairman has the brochure on his desk. \"Lost the deposit. Worth it.\" It wasn't.",
                    fx={"boss": -2}, npc=[("chairman", 2, -2)], mem=[("chairman", "lost-the-bus-deposit", 2)], arc={"end": "the-deposit"}, cs="cs-drive-past")]),
              C("away", "Go home. You'll hear soon enough.", "humble", [
                  O("Promoted. The chairman rings while you're at the lights: \"Where are you? The bus is here!\" You turn round.", iff="inPromotion",
                    fx={"fans": 6, "boss": 3}, npc=[("chairman", 6, 2)], mem=[("chairman", "rode-on-my-bus", 3)], arc={"end": "on-the-bus"}, cs="cs-drive-call"),
                  O("The play-offs. He texts you a photo of the bus with a sheet over it. \"Waiting.\"", iff="inPlayOffs",
                    fx={"team": 2}, npc=[("chairman", 2)], arc={"end": "the-play-offs"}, cs="cs-sofa-text"),
                  O("No promotion. You find out from the local paper that the juniors took the bus to the seaside.", iff="arc.keep=='kids' || arc.kids=='yes'",
                    fx={"fans": 3}, npc=[("kidfan", 4), ("chairman", 2)], arc={"end": "the-kids-trip"}, cs="cs-sofa-text"),
                  O("No promotion. The chairman doesn't ring. The bus company sends you their Christmas card by mistake.",
                    fx={"boss": -2}, npc=[("chairman", -2)], arc={"end": "the-deposit"}, cs="cs-drive-past")])]),
        B("bus-7-july", "July again", "A new brochure", "compound:car-park", ["arrive:training"], "chairman", n=7,
          after={"beat": "bus-6-may", "seasons": [1, 1]}, size="small",
          setup=["July. The chairman is in the car park again.",
                 "{if ended(arc-the-bus:on-the-bus)}This brochure has a bigger bus on it. Two decks of gold.{/if}{if !ended(arc-the-bus:on-the-bus)}This time the brochure is for a minibus.{/if}"],
          choices=[C("again", "\"Book it.\"", "confident", [O("He's already booked it.", npc=[("chairman", 3)])]),
                   C("no", "\"Not this year, chairman.\"", "calm", [O("He puts it away. You see him take it out again in his car.", npc=[("chairman", -1)])])]),
    ],
    epilogue=("bus-7-july", (5, 8)),
))

# ════════════════════════════════════════════════════════════════════════════
# 6. THE GAFFER'S LAST SEASON (uncommon): the board gives him one more season. Sacked or saved.
# ════════════════════════════════════════════════════════════════════════════
CAST = [{"slot": "manager", "pick": "manager"}, {"slot": "chairman", "pick": "chairman"}, {"slot": "capt", "pick": "squad", "where": ["veteran"], "optional": True}]
STORIES.append(story(
    "the-gaffers-last-season.json", "arc-the-gaffers-last-season", "The gaffer's last season", "manager",
    "Pre-season, and the gaffer tells the squad the board has given him one more year. The chairman asks you what you think of him at the Christmas do. If January goes badly, his office empties. The last day says the rest.",
    "medium", ["manager", "chairman", "capt"], ["tense", "loyal"],
    {"chance": 0.04, "careers": 0.5, "tier": "uncommon", "stage": "any", "when": [EARLY, "clubApps>=8"]},
    {"kind": "mid-scene", "from": 0.4},
    CAST, {"said": "none", "told": "none", "fate": "on"},
    [("saved", "Saved", "The gaffer got his new deal on the last day. He shook every hand in the dressing room, yours twice."),
     ("sacked-in-january", "Sacked in January", "The gaffer went in January. He watched the last day from the away end, in a woolly hat, on his own ticket."),
     ("he-walked", "He walked", "He saw the season out and then went himself, before they could. A note on the tactics board: \"Thanks lads.\""),
     ("you-told-them", "You told them", "You told the chairman the dressing room had gone. The gaffer found out who said it. He never rang you again.")],
    [
        B("glt-1-meeting", "One more year", "The gaffer calls a meeting", "training:dressing-room", ["arrive:training"], "manager", n=1, rarity="common", cutscene="cs-dressing-room",
          setup=["Pre-season. You walk in late and the gaffer is already halfway through it, standing on the bench in his flip-flops."],
          talk={"start": "g1", "nodes": {
              "g1": N("manager", ["\"…so the board's given me this season. Get it right and I stay. Get it wrong and someone else is standing on this bench in May. That's it. Questions?\""], [
                  R("back", "\"We're with you, gaffer.\"", "brave", end="back"),
                  R("time", "\"Maybe it's time for something new.\"", "cold", end="time"),
                  R("quiet", "Say nothing. Look at your boots.", silent=True, end="quiet")])},
              "ends": {
                  "back": [O("A couple of the lads say it too. He gets down off the bench and pats your shoulder on the way past.", fx={"boss": 4, "team": 2}, npc=[("manager", 6, 4)], arc={"set": {"said": "back"}}, cs="cs-handshake")],
                  "time": [O("Nobody laughs. The gaffer looks at you for a second too long. \"Noted.\"", fx={"boss": -6}, npc=[("manager", -8, -2, 6)], mem=[("manager", "said-it-was-time", 3)], arc={"set": {"said": "time"}}, cs="cs-drive-past")],
                  "quiet": [O("He gets down off the bench. Training starts five minutes early.", npc=[("manager", -1)], arc={"set": {"said": "quiet"}})]}}),
        B("glt-2-office", "The office", "The gaffer wants you", "club:office", ["arrive:training"], "manager", n=2,
          after=AFTER1("glt-1-meeting", (2, 5)), requires=ph("autumn"),
          setup=["Autumn. You're {season.position}. {if form>=10}Four wins from five. He's put the kettle on for you.{/if}{if form<=4}One point in five games. The kettle is cold.{/if}"],
          talk={"start": "m1", "nodes": {
              "m1": N("manager", ["\"I need the young ones to stop panicking. They listen to you. Will you have a word?\""], [
                  R("yes", "\"Leave it with me.\"", "brave", end="yes"),
                  R("you", "\"That's your job, gaffer.\"", "cold", end="you")])},
              "ends": {
                  "yes": [O("You get the young lads in the canteen at lunch. You talk about one game at a time. One of them writes it on his hand.", fx={"team": 4, "boss": 2}, npc=[("manager", 4, 4)], cs="cs-canteen")],
                  "you": [O("\"It is,\" he says. \"Thanks for reminding me.\"", fx={"boss": -3}, npc=[("manager", -4, -2)], cs="cs-drive-past")]}}),
        B("glt-3-party", "The Christmas do", "The chairman has a question", "town:function-room", ["home:evening"], "chairman", n=3,
          after=AFTER1("glt-1-meeting", (3, 7)), requires=ph("christmas"),
          setup=["The Christmas do, a hotel function room. You're {season.position}. The chairman steers you into a corner by the buffet, paper hat on."],
          talk={"start": "c1", "nodes": {
              "c1": N("chairman", ["\"Between us. Has the dressing room gone? Is he still the man?\""], [
                  R("back", "\"He's the man. Give him the season.\"", "brave", end="back"),
                  R("gone", "\"Honestly? The lads have stopped listening.\"", "honest", end="gone"),
                  R("dodge", "\"Not my call. Ask him.\"", "calm", end="dodge")])},
              "ends": {
                  "back": [O("He nods slowly and eats a sausage roll. \"Good. Good.\"", npc=[("chairman", 2, 4), ("manager", 3)], mem=[("manager", "backed-me-at-christmas", 3)], arc={"set": {"told": "backed"}}, cs="cs-handshake")],
                  "gone": [O("He puts his paper hat in his pocket. Across the room, the gaffer is dancing with the kit man and doesn't see.", npc=[("chairman", 2, 4)], arc={"set": {"told": "gone"}}, cs="cs-quiet-moment")],
                  "dodge": [O("\"Coward,\" he says, cheerfully, and goes to find someone braver.", npc=[("chairman", -1)], arc={"set": {"told": "dodged"}})]}}),
        B("glt-cs-office", "The empty office", "The gaffer's office", "club:office", ["arrive:training"], "manager",
          after=AFTER1("glt-1-meeting", (5, 9)), requires=ph("january") + ["inDropZone || form<=3 || arc.told=='gone' && form<=6"], cutscene="cs-drive-past", size="small",
          setup=["January. You drive in and his car isn't in its space. The office blinds are up. The desk is clear except for a mug."],
          choices=[C("on", "Carry on.", "calm", [O("The chairman's statement is on the noticeboard by lunch. \"We thank him for his service.\"", fx={"team": -3}, npc=[("manager", 2)], arc={"set": {"fate": "sacked"}})])]),
        B("glt-4-runin", "The run-in", "Eight games left", "home:sofa", ["home:evening"], "manager", n=4,
          after=AFTER1("glt-1-meeting", (6, 11)), requires=ph("run-in") + ["!phase:last-day"], template="text-thread", stage="phone", cutscene="cs-sofa-text",
          setup=["{if arc.fate=='sacked'}{manager.short}, from his garden: \"Watched Saturday on the telly. You're {season.position}. Keep your shape. Not my business any more.\"{/if}",
                 "{if arc.fate=='on'}{manager.short}: \"{season.gamesLeft} left. We're {season.position}. I need you at your best. Are you?\"{/if}"],
          choices=[
              C("yes", "\"Always, gaffer.\"", "confident", [O("He sends a thumbs-up. He's never sent a thumbs-up before.", npc=[("manager", 4)])]),
              C("thanks", "\"Thanks for everything.\"", "kind", [O("Three dots for a long time. Then: \"Get on with it.\"", npc=[("manager", 3, 2)])])]),
        B("glt-5-last", "The last day", "The last day", "stadium:tunnel", ["walkout"], "manager", n=5,
          after=AFTER1("glt-1-meeting", (8, 12)), requires=ph("last-day"), cutscene="cs-tunnel", size="small",
          setup=["The last day. You're {season.position}. {if arc.fate=='sacked'}In the away end, a man in a woolly hat. It's him.{/if}{if arc.fate=='on'}He's in the tunnel in his good suit, the one for funerals and cup finals.{/if}"],
          choices=[
              C("look", "Look for him before kick-off.", "kind", [O("He raises a hand, small, so nobody else sees.", npc=[("manager", 3)])]),
              C("focus", "Eyes on the ball.", "calm", [O("You don't look. He'd want you not to look.", npc=[("manager", 1, 1)])])]),
        B("glt-6-end", "The verdict", "What the board decides", "club:office", ["season-end"], "chairman", n=6,
          after=AFTER1("glt-1-meeting", (4, 6)),
          setup=["The season's done. You finished {season.position}. The chairman has called the senior players in."],
          choices=[
              C("speak", "Speak up for the gaffer.", "brave", [
                  O("He's already gone, since January. You speak up anyway. The chairman says it's noted. Somebody tells the gaffer.", iff="arc.fate=='sacked'",
                    fx={"boss": -2}, npc=[("manager", 6, 6), ("chairman", -2)], mem=[("manager", "spoke-up-after-i-went", 3)], arc={"end": "sacked-in-january"}, cs="cs-drive-call"),
                  O("You finished {season.position} and the chairman knows it. \"New deal. Two years.\" The gaffer is outside the door, listening, and comes in crying.", iff="position<=10 || topOfLeague || inPromotion",
                    fx={"boss": 8, "team": 4}, npc=[("manager", 10, 6)], mem=[("manager", "kept-me-in-the-job", 3)], arc={"end": "saved"}, book=tag("saved-the-gaffer", "glts", "Spoke up for the gaffer on his last day, and he got another deal."), cs="cs-handshake"),
                  O("You say your piece. It isn't enough. The gaffer gets in first and resigns, so they can't sack him.",
                    fx={"boss": 2, "team": -2}, npc=[("manager", 6, 4)], arc={"end": "he-walked"}, cs="cs-quiet-moment")]),
              C("quiet", "Let the chairman talk.", "calm", [
                  O("Gone since January. The chairman talks about the new man's plans. You think about the woolly hat.", iff="arc.fate=='sacked'",
                    fx={"team": -1}, npc=[("manager", -2)], arc={"end": "sacked-in-january"}, cs="cs-drive-past"),
                  O("\"You told me at Christmas the lads had stopped listening.\" He says it in front of everyone. The gaffer is in the doorway.", iff="arc.told=='gone'",
                    fx={"team": -4, "boss": -6}, npc=[("manager", -15, -10, 12)], mem=[("manager", "told-the-chairman-on-me", 3)], arc={"end": "you-told-them"}, cs="cs-drive-past"),
                  O("{season.position}. Enough. \"Another year for the gaffer.\" He shakes every hand. Yours twice.", iff="position<=10 || topOfLeague || inPromotion",
                    fx={"boss": 5, "team": 3}, npc=[("manager", 6, 4)], arc={"end": "saved"}, cs="cs-handshake"),
                  O("The gaffer stands up before the chairman can finish. \"I'll save you the trouble.\" A note on the tactics board: \"Thanks lads.\"",
                    fx={"team": -2}, npc=[("manager", 2)], arc={"end": "he-walked"}, cs="cs-quiet-moment")])]),
        B("glt-7-after", "A season on", "A text from the old gaffer", "home:sofa", ["home:evening"], "manager", n=7, template="text-thread", stage="phone",
          after={"beat": "glt-6-end", "seasons": [1, 1]}, size="small",
          setup=["A new season. {manager.short}: {if ended(arc-the-gaffers-last-season:saved)}\"Year two of the year I wasn't meant to have. Pre-season Monday. Don't be late.\"{/if}{if !ended(arc-the-gaffers-last-season:saved)}\"Watching you Saturday. Still keep your shape, mind.\"{/if}"],
          choices=[C("reply", "\"Will do, gaffer.\"", "kind", [O("He reads it. No reply. That's his reply.", npc=[("manager", 2)])]),
                   C("leave", "Leave it on read.", "cold", [O("You leave it. He'll understand, or he won't.", npc=[("manager", -2)])])]),
    ],
    epilogue=("glt-7-after", (5, 8)),
))

# ════════════════════════════════════════════════════════════════════════════
# 7. THE SPARE ROOM (uncommon): a loan lad lives with you for the season.
# ════════════════════════════════════════════════════════════════════════════
CAST = [{"slot": "lad", "pick": "squad", "where": ["age<=20"], "order": "youngest"}, {"slot": "coach", "pick": "coach"}, {"slot": "mum", "pick": "mum"}]
STORIES.append(story(
    "the-spare-room.json", "arc-the-spare-room", "The spare room", "lad",
    "The club asks if their new loan lad, {lad.short}, can have your spare room for the season. He arrives with a holdall and a bag of cereal. His cooking, his driving test, Christmas away from home, and a goodbye in May.",
    "medium", ["lad", "coach", "mum"], ["warm", "funny", "home"],
    {"chance": 0.05, "careers": 0.5, "tier": "uncommon", "stage": "established", "when": [EARLY, "age>=22"]},
    {"kind": "walk-up"},
    CAST, {"stay": "none", "xmas": "none", "test": "none"},
    [("he-stays-on", "He stays on", "The club signed {lad.short} for good. He's moved into his own flat, ten minutes away, and still comes round on Sundays."),
     ("back-home", "Back home", "{lad.short} went back to his club in May. There's a thank-you card on your fridge in handwriting that slopes uphill."),
     ("the-hotel", "The hotel", "{lad.short} spent the season in the club hotel. He played well. He never really knew anyone.")],
    [
        B("sr-1-door", "The holdall", "Someone at the door", "home:door", ["home:evening"], "lad", n=1, rarity="common",
          setup=["Pre-season. {coach.name} rang this afternoon: the new loan lad needs a room. Now {lad.name} is on your doorstep with a holdall and a big bag of cereal."],
          talk={"start": "l1", "nodes": {
              "l1": N("lad", ["\"Coach said you might have a room? I'm no bother. I don't really eat. Apart from that.\" He holds up the cereal."], [
                  R("in", "\"Come in. Kettle's on.\"", "kind", end="in"),
                  R("rules", "\"One season. House rules. Shoes off.\"", "calm", end="rules"),
                  R("no", "\"Sorry, mate. The club can sort you a hotel.\"", "cold", end="no")])},
              "ends": {
                  "in": [O("He takes his shoes off without being asked. He's asleep on the sofa by nine.", npc=[("lad", 6), ("coach", 2)], arc={"set": {"stay": "yours"}}, cs="cs-doorstep")],
                  "rules": [O("\"Shoes off,\" he repeats, like it's a drill. He shakes your hand on the doorstep.", npc=[("lad", 4, 4)], arc={"set": {"stay": "yours"}}, cs="cs-handshake")],
                  "no": [O("He nods, says no worries, and walks back down the path with his cereal. The club puts him in the hotel on the bypass.", npc=[("lad", -4), ("coach", -3)], arc={"set": {"stay": "hotel"}}, snub="lad", cs="cs-drive-past")]}}),
        B("sr-2-lift", "No licence", "He can't drive", "home:kitchen", ["home:evening"], "lad", n=2,
          after=AFTER1("sr-1-door", (2, 5)), requires=ph("autumn"),
          setup=["Autumn. You're {season.position}.",
                 "{if arc.stay=='yours'}{lad.short} has made you a lasagne. It's mostly cheese. He mentions, carefully, that he can't drive and the bus takes an hour.{/if}{if arc.stay=='hotel'}{lad.short} has been getting the bus from the hotel. He's late twice a week. {coach.short} asks you to have a word.{/if}"],
          talk={"start": "l1", "nodes": {
              "l1": N("lad", ["\"Could you run me in? Only till I pass my test.\""], [
                  R("yes", "\"I'll drive you in till you pass. Every day.\"", "kind", end="yes", promise="p-sr-lift"),
                  R("bus", "\"Bus is good for you. Character.\"", "cold", end="bus")])},
              "ends": {
                  "yes": [O("He does a little fist pump and then pretends he didn't.", npc=[("lad", 6, 2)], arc={"set": {"test": "lifts"}}, cs="cs-drive-call")],
                  "bus": [O("\"Character,\" he says. He leaves at six the next morning in the rain.", npc=[("lad", -3)], arc={"set": {"test": "bus"}}, cs="cs-drive-past")]}}),
        B("sr-3-xmas", "Christmas", "Christmas, away from home", "home:sofa", ["home:evening"], "mum", n=3,
          after=AFTER1("sr-1-door", (3, 7)), requires=ph("christmas"),
          setup=["Christmas. You've got a game on Boxing Day and so has {lad.short}, so he can't go home. Your mum rings: \"Is that boy on his own on Christmas Day?\""],
          choices=[
              C("bring", "Take him to your mum's for dinner.", "kind", [O("She gives him a stocking. He cries into the gravy and says it's the pepper. {if mem(mum,'had-lee-for-sunday-dinner')}\"Another stray,\" says your mum, pleased.{/if}", fx={"team": 2}, npc=[("lad", 10, 4), ("mum", 4)], mem=[("lad", "christmas-at-your-mums", 3)], arc={"set": {"xmas": "mums"}}, cs="cs-doorstep")]),
              C("home", "Cook for the two of you at yours.", "humble", [O("You burn the potatoes. He says they're the best he's had. You watch the film with the boat in it.", npc=[("lad", 6)], arc={"set": {"xmas": "ours"}}, cs="cs-sofa-text")]),
              C("alone", "He'll be fine. He's a big lad.", "cold", [O("He spends Christmas Day on a video call with his family, in the spare room, with the door shut.", npc=[("lad", -4), ("mum", -2)], arc={"set": {"xmas": "alone"}})])]),
        B("sr-4-test", "The test", "His driving test", "driving", ["arrive:training"], "lad",
          after=AFTER1("sr-2-lift", (2, 8)), requires=ph("january", "run-in") + ["arc.test=='lifts'"],
          setup=["His driving test is at eight this morning, across town. Training is at ten."],
          choices=[
              C("drive", "Drive him there and wait in the car park.", "kind", [O("He passes. Two minors. He drives you to training in your car, at nine miles an hour.", fx={"energy": -5}, npc=[("lad", 8, 4)], mem=[("lad", "waited-at-my-test", 2)], arc={"set": {"test": "passed"}}, cs="cs-car-park")]),
              C("bus", "You've got a lie-in. He can get the bus.", "cold", [O("He gets the bus. He misses the test by four minutes. He doesn't say anything at training.", npc=[("lad", -6)], arc={"set": {"test": "missed"}}, pb=["p-sr-lift"])])]),
        B("sr-cs-boots", "His boots on the step", "Boots on the step", "home:door", ["home:evening"], "lad",
          after=AFTER1("sr-1-door", (6, 10)), requires=ph("january", "run-in") + ["arc.stay=='yours'"], cutscene="cs-doorstep", size="small",
          setup=["You come home and his boots are on your front step, cleaned, next to yours. He's done yours too."],
          choices=[C("on", "Carry on.", "calm", [O("Inside, he's asleep on the sofa with the telly on. You turn it off.", npc=[("lad", 2)])])]),
        B("sr-5-runin", "The run-in", "Eight to go", "home:kitchen", ["home:evening"], "lad", n=4,
          after=AFTER1("sr-1-door", (7, 11)), requires=ph("run-in") + ["!phase:last-day"],
          setup=["{season.gamesLeft} to go. You're {season.position}.",
                 "{if topOfLeague}{lad.short} is in a title race and can't sleep. You hear him doing keep-ups in the spare room at midnight.{/if}{if inDropZone}{lad.short} cried in the car after Saturday. He says he's let the club down. It isn't even his club.{/if}{if !topOfLeague && !inDropZone}{lad.short} wants to know if his club will take him back. He's asking you.{/if}"],
          talk={"start": "l1", "nodes": {
              "l1": N("lad", ["\"What do I do?\""], [
                  R("steady", "\"Sleep. Eat. Turn up. That's all it is.\"", "calm", end="steady"),
                  R("ask", "\"Ask the coach if they'll keep you here.\"", "brave", end="ask")])},
              "ends": {
                  "steady": [O("He writes SLEEP EAT TURN UP on a sticky note and puts it on the fridge.", fx={"team": 2}, npc=[("lad", 4, 4)], mem=[("lad", "told-me-sleep-eat-turn-up", 2)])],
                  "ask": [O("He asks {coach.short} at training. {coach.short} says he'll speak to the gaffer.", npc=[("lad", 4), ("coach", 2, 2)], arc={"set": {"stay": "asked"}}, cs="cs-car-park")]}}),
        B("sr-6-may", "The holdall again", "He's packing", "home:door", ["season-end"], "lad", n=5,
          after=AFTER1("sr-1-door", (4, 6)),
          setup=["The season's done. You finished {season.position}. {lad.short}'s holdall is in the hall."],
          choices=[
              C("hug", "Give him a hug at the door.", "kind", [
                  O("Hotel to the end. He comes round anyway, to say thanks for the word you put in once. It's a short visit.", iff="arc.stay=='hotel'",
                    fx={"team": 1}, npc=[("lad", 2)], arc={"end": "the-hotel"}, cs="cs-doorstep"),
                  O("The club has signed him. He's taking a flat ten minutes away. He leaves the cereal.", iff="arc.stay=='asked' && lad.bond>=40 || lad.bond>=70",
                    fx={"team": 4}, npc=[("lad", 6, 4), ("coach", 2)], mem=[("lad", "gave-me-the-spare-room", 3)], arc={"end": "he-stays-on"}, book=tag("the-loan-lads-room", "srlr", "A loan lad lived in your spare room for a season, and the club kept him."), cs="cs-handshake"),
                  O("He goes back to his club. A card on the fridge in uphill handwriting: THANKS FOR THE ROOM. SLEEP EAT TURN UP.",
                    fx={"team": 2}, npc=[("lad", 6)], mem=[("lad", "gave-me-the-spare-room", 3)], arc={"end": "back-home"}, book=tag("the-card-on-the-fridge", "srcf", "A loan lad's thank-you card is still on your fridge."), cs="cs-park-walk")]),
              C("bag", "Carry his bag to the taxi and keep it short.", "calm", [
                  O("He was never in the spare room, but you carry his bag from the hotel anyway. He doesn't know what to say.", iff="arc.stay=='hotel'",
                    fx={"team": 1}, npc=[("lad", 3)], arc={"end": "the-hotel"}, cs="cs-car-park"),
                  O("The taxi only takes him ten minutes down the road. The club signed him.", iff="arc.stay=='asked' && lad.bond>=40 || lad.bond>=70",
                    fx={"team": 3}, npc=[("lad", 4, 2)], arc={"end": "he-stays-on"}, cs="cs-drive-past"),
                  O("The taxi goes. The spare room is very tidy. Too tidy.",
                    fx={"team": 1}, npc=[("lad", 3)], arc={"end": "back-home"}, cs="cs-drive-past")])]),
        B("sr-7-text", "A season on", "A text from the lad", "home:sofa", ["home:evening"], "lad", n=6, template="text-thread", stage="phone",
          after={"beat": "sr-6-may", "seasons": [1, 1]}, size="small",
          setup=["A new season. {lad.short}: {if ended(arc-the-spare-room:he-stays-on)}\"Sunday dinner at mine? I can do lasagne. Mostly cheese.\"{/if}{if !ended(arc-the-spare-room:he-stays-on)}\"Scored Saturday. Thought of the sticky note.\"{/if}"],
          choices=[C("reply", "\"Proud of you, kid.\"", "kind", [O("He sends back eleven exclamation marks.", npc=[("lad", 3)])]),
                   C("thumb", "Send a thumbs-up.", "calm", [O("He sends a thumbs-up back. Then a cereal box.", npc=[("lad", 1)])])]),
    ],
    epilogue=("sr-7-text", (5, 8)),
    promises={"p-sr-lift": P("p-sr-lift", "lad", "Drive {lad.short} in until he passes his test",
                             {"beat": "sr-4-test"}, {"beat": "sr-4-test", "ends": ["drive"]}, "Till his test",
                             O("You said you'd drive him in till he passed, and you did, test day too.", npc=[("lad", 6, 4)]),
                             O("You said you'd drive him in. On the morning of his test, you didn't.", npc=[("lad", -8, -6, 4)], mem=[("lad", "left-me-on-test-day", 3)]))},
))

# ════════════════════════════════════════════════════════════════════════════
# 8. THE SILENT CAPTAIN (uncommon): the captain stops speaking to you for a season.
# ════════════════════════════════════════════════════════════════════════════
CAST = [{"slot": "capt", "pick": "squad", "where": ["veteran"], "order": "best"}, {"slot": "kitman", "pick": "kitman"}]
STORIES.append(story(
    "the-silent-captain.json", "arc-the-silent-captain", "The silent captain", "capt",
    "A bad defeat, a row in the dressing room, and {capt.short} stops speaking to you. A season of not passing the salt: Secret Santa, the January window, a run-in that needs you both, and the last day, armband and all.",
    "medium", ["capt", "kitman"], ["tense", "pride"],
    {"chance": 0.05, "careers": 0.5, "tier": "uncommon", "stage": "any", "when": [EARLY, "age>=19", "!captain"]},
    {"kind": "after-match"},
    CAST, {"row": "none", "santa": "none", "talk": "none"},
    [("talking-again", "Talking again", "You and {capt.short} are talking again. Mostly about the weather, which is how you know it's fixed."),
     ("the-armband", "The armband", "On the last day {capt.short} took the armband off and put it on you. He still hasn't said much. He didn't need to."),
     ("never-again", "Never again", "{capt.short} never spoke to you again. He left in the summer. You were the only one not at his do."),
     ("a-nod", "A nod", "A nod in the tunnel on the last day. That's all it ever came to. It was enough.")],
    [
        B("sc-1-row", "The row", "A row after the game", "training:dressing-room", ["after-match"], "capt", n=1, rarity="common",
          treq=["lastLost"],
          setup=["You lost. In the dressing room {capt.name} kicks a water bottle across the floor and says the second goal was your fault. It wasn't. Mostly wasn't."],
          talk={"start": "c1", "nodes": {
              "c1": N("capt", ["\"You switched off. Again. Every week I'm covering for you.\""], [
                  R("back", "\"Look at your own man before you look at me.\"", "fiery", end="back"),
                  R("sorry", "\"Fair. My fault.\"", "humble", end="sorry"),
                  R("leave", "Walk out to the showers.", silent=True, end="leave")])},
              "ends": {
                  "back": [O("The room goes still. He stands up. The gaffer walks in at exactly the wrong moment. From then on, {capt.short} doesn't speak to you.", fx={"team": -2}, npc=[("capt", -10, 0, 10)], mem=[("capt", "answered-me-back", 3)], arc={"set": {"row": "back"}}, cs="cs-dressing-room")],
                  "sorry": [O("He stares at you like he wanted a fight and didn't get one. He still doesn't speak to you, all week, then all month.", npc=[("capt", -4, 2, 4)], arc={"set": {"row": "sorry"}}, cs="cs-quiet-moment")],
                  "leave": [O("You walk out. Behind you he says something to the room. After that, he doesn't speak to you.", npc=[("capt", -6, 0, 6)], arc={"set": {"row": "left"}}, cs="cs-drive-past")]}}),
        B("sc-2-salt", "The salt", "Lunch, in silence", "compound:canteen", ["arrive:training"], "capt", n=2,
          after=AFTER1("sc-1-row", (2, 5)), requires=ph("autumn"),
          setup=["Autumn. You're {season.position}. In the canteen, {capt.short} asks the lad on your left to pass the salt, which is next to your hand."],
          choices=[
              C("pass", "Pass it to him yourself.", "kind", [O("He takes it without looking at you. But he takes it.", npc=[("capt", 3)], arc={"set": {"talk": "salt"}}, cs="cs-canteen")]),
              C("leave", "Leave it. Let the lad do it.", "cold", [O("The lad passes it. Everyone at the table pretends this is normal.", fx={"team": -1}, npc=[("capt", -2)], arc={"set": {"talk": "none"}})])]),
        B("sc-3-santa", "Secret Santa", "Secret Santa", "training:dressing-room", ["arrive:training"], "kitman", n=3,
          after=AFTER1("sc-1-row", (3, 7)), requires=ph("christmas"),
          setup=["Christmas. {kitman.name} runs the Secret Santa out of a shoebox. You open your slip. You've got {capt.short}.",
                 "{if mem(kitman,'put-my-mugs-back')}{kitman.short} winks at you. He might have fixed it.{/if}"],
          choices=[
              C("good", "Get him something proper: a framed photo of his first game here.", "kind", [O("You ring three people to find the photo. He opens it and goes very quiet, the good kind of quiet.", fx={"moneyWeeks": -1, "team": 3}, npc=[("capt", 10, 4, -6)], mem=[("capt", "found-my-first-game-photo", 3)], arc={"set": {"santa": "photo"}}, cs="cs-hand-over")]),
              C("joke", "Get him a book: 'How to Talk to People'.", "fiery", [O("The room howls. He reads the title, puts it in his bag, and still says nothing. He's smiling, though, just.", fx={"team": 2}, npc=[("capt", 2)], arc={"set": {"santa": "book"}}, cs="cs-dressing-room")]),
              C("socks", "Socks. Done.", "calm", [O("Socks. He says thanks to the shoebox.", npc=[("capt", 0)], arc={"set": {"santa": "socks"}})])]),
        B("sc-cs-captain", "His armband in the bin", "The armband", "training:dressing-room", ["after-match"], "capt",
          after=AFTER1("sc-1-row", (5, 9)), requires=ph("january"), cutscene="cs-dressing-room", size="small",
          setup=["January. After the game you see {capt.short} drop his armband in the dressing-room bin, then fish it back out before anyone notices. You notice."],
          choices=[C("on", "Carry on.", "calm", [O("You say nothing. You're {season.position}, and he's carrying more than you knew.", npc=[("capt", 1)])])]),
        B("sc-4-runin", "The run-in", "The captain finally talks", "training:pitch", ["arrive:training"], "capt", n=4,
          after=AFTER1("sc-1-row", (6, 11)), requires=ph("run-in") + ["!phase:last-day"],
          setup=["{season.gamesLeft} to go. You're {season.position}. {if topOfLeague || inPromotion}Everything to play for.{/if}{if inDropZone}Everything to lose.{/if}",
                 "After training {capt.short} walks over. First words since the autumn."],
          talk={"start": "c1", "nodes": {
              "c1": N("capt", ["\"We need each other for this. I don't have to like it. Do you?\""], [
                  R("shake", "\"No. Shake on it.\"", "brave", end="shake"),
                  R("sorry", "\"I'm sorry about that night.\"", "honest", end="sorry"),
                  R("cold", "\"You've had all season to say that.\"", "cold", end="cold")])},
              "ends": {
                  "shake": [O("He shakes your hand, hard. On Saturday he plays you in twice.", fx={"team": 4}, npc=[("capt", 6, 4, -4)], arc={"set": {"talk": "shook"}}, cs="cs-handshake")],
                  "sorry": [O("\"So am I,\" he says, and looks at the floor. \"Wife says I'm a nightmare after a loss.\"", fx={"team": 3}, npc=[("capt", 8, 2, -8)], arc={"set": {"talk": "sorry"}}, cs="cs-park-walk")],
                  "cold": [O("He nods, like he expected it, and walks off.", npc=[("capt", -4, 0, 4)], arc={"set": {"talk": "cold"}}, cs="cs-drive-past")]}}),
        B("sc-5-last", "The last day", "The armband", "stadium:tunnel", ["walkout"], "capt", n=5,
          after=AFTER1("sc-1-row", (8, 12)), requires=ph("last-day"), cutscene="cs-tunnel",
          setup=["The last day. You're {season.position}. In the tunnel {capt.short} is pulling at his armband."],
          choices=[
              C("look", "Catch his eye.", "calm", [
                  O("He takes the armband off and puts it on your arm. Says nothing. Walks out ahead of you.", iff="capt.bond>=45",
                    fx={"team": 6, "fame": 2}, npc=[("capt", 6, 6)], mem=[("capt", "gave-you-the-armband", 3)], arc={"end": "the-armband"}, book=tag("the-silent-captains-armband", "scar", "The captain who wouldn't speak to you gave you his armband on the last day."), cs="cs-guard-of-honour"),
                  O("A nod. Just a nod. You nod back.", iff="arc.talk=='shook' || arc.talk=='sorry' || arc.talk=='salt'",
                    fx={"team": 3}, npc=[("capt", 4)], arc={"end": "a-nod"}, cs="cs-tunnel"),
                  O("He looks straight past you.", fx={"team": -2}, npc=[("capt", -2)], mem=[("capt", "never-made-it-up", 2)], arc={"end": "never-again"}, cs="cs-quiet-moment")]),
              C("talk", "\"Good luck, skip.\"", "kind", [
                  O("\"And you,\" he says. Then, after the anthem music: \"Talk Monday.\" He does.", iff="capt.bond>=35",
                    fx={"team": 4}, npc=[("capt", 6, 2)], mem=[("capt", "talking-again", 2)], arc={"end": "talking-again"}, cs="cs-handshake"),
                  O("He hears you. He doesn't answer. You go out anyway.", fx={"team": -1}, npc=[("capt", -1)], arc={"end": "never-again"}, cs="cs-drive-past")])]),
        B("sc-6-summer", "His do", "The captain's leaving do", "town:pub", ["home:evening"], "capt", n=6,
          after={"beat": "sc-5-last", "seasons": [1, 1]}, size="small",
          setup=["A season on. {if ended(arc-the-silent-captain:never-again)}{capt.short}'s leaving do is at the pub. You weren't asked. You hear about it the day after.{/if}{if !ended(arc-the-silent-captain:never-again)}{capt.short} is at the bar, buying, and he waves you over.{/if}"],
          choices=[C("go", "Go over.", "kind", [O("{if ended(arc-the-silent-captain:never-again)}You send him a text instead. He reads it.{/if}{if !ended(arc-the-silent-captain:never-again)}He buys you a pint and talks about the weather for twenty minutes.{/if}", npc=[("capt", 3)])]),
                   C("stay", "Stay where you are.", "calm", [O("You leave it. Some things are what they are.", npc=[("capt", -1)])])]),
    ],
    epilogue=("sc-6-summer", (5, 8)),
))


def write(only=None):
    for file, arc in STORIES:
        if only and only not in arc["id"] and only not in file:
            continue
        with open(os.path.join(ARCS, file), "w") as f:
            json.dump(arc, f, indent=1, ensure_ascii=False)
            f.write("\n")
        print("wrote", file)
    sb = json.load(open(SCRAP))
    add = {k: v for k, v in SCRAPBOOK_NEW.items() if k not in sb}
    if add:
        src = open(SCRAP).read().rstrip()
        assert src.endswith("}")
        body = src[:-1].rstrip()
        rows = ",\n".join(f'  {json.dumps(k)}: {{ "code": {json.dumps(v["code"])}, "line": {json.dumps(v["line"], ensure_ascii=False)} }}' for k, v in add.items())
        open(SCRAP, "w").write(body + ",\n" + rows + "\n}\n")
        print("scrapbook +", ", ".join(add))
    # The book's list (index.ts): add any new file in its A-to-Z place (the import and the list line).
    idx = os.path.join(ARCS, "index.ts")
    lines = open(idx).read().split("\n")
    for file, arc in STORIES:
        var = "a_" + file[:-5].replace("-", "_")
        imp = f'import {var} from "./{file}";'
        if imp in lines:
            continue
        ims = [i for i, l in enumerate(lines) if l.startswith("import a_")]
        lines.insert(next((i for i in ims if lines[i] > imp), ims[-1] + 1), imp)
        row = f"  {var} as unknown as LifeArc,"
        rows = [i for i, l in enumerate(lines) if l.startswith("  a_") and l.endswith("as unknown as LifeArc,")]
        lines.insert(next((i for i in rows if lines[i] > row), rows[-1] + 1), row)
        print("index.ts +", file)
    open(idx, "w").write("\n".join(lines))


if __name__ == "__main__":
    write(sys.argv[1] if len(sys.argv) > 1 else None)

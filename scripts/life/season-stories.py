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
      giveWords=None, promise=None, snub=None, contract=None, pick=None, train=None, pb=None, chance=None):
    o = {}
    if chance is not None: o["chance"] = chance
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
        B("kmj-1-pegs", "The new shirts", "The kit man is quiet", "club:kit-room", ["arrive:training"], "kitman", n=1,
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
        B("kmj-3-tree", "The kit room Christmas", "Tinsel in the kit room", "club:kit-room", ["arrive:training"], "kitman", n=3,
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
              C("hug", "Stop and give him a hug in front of everyone.", "kind", [O("The lads behind you start clapping. He tells you all to get out there, and he means it.", fx={"team": 2}, npc=[("kitman", 5)], cs="cs-handshake")])]),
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
        B("kmj-7-july", "July", "Pre-season again", "club:kit-room", ["arrive:training"], "kitman", n=7,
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
              O(lead + "Your number's bigger. {mate.short} pays {if arc.bet=='twenty'}the twenty and the pizza{/if}{if !arc.bet=='twenty'}the tenner{/if} in coins, one at a time, while the lads count out loud.", iff="outscored(mate) && !arc.xmas=='missed' && !arc.pen=='missed'",
                fx={"fame": 2, "team": 2}, npc=[("mate", 2, 4)], mem=[("mate", "beat-me-to-the-boot", 2)], arc={"end": "your-boot"}, book=tag("club-golden-boot", "gbcl", "Finished a season as the club's top scorer."), cs="cs-dressing-room"),
              O(lead + "Too close to call. Nobody can agree on the count, and somebody gets a coin out. You both say no, and split it.", iff="outscored(mate) && arc.xmas=='missed'",
                fx={"team": 3}, npc=[("mate", 4, 2)], arc={"end": "shared"}, cs="cs-handshake"),
              O(lead + "His number's bigger. You pay up on the bench in front of everyone, {if arc.bet=='twenty'}twenty quid and a pizza menu{/if}{if arc.bet=='ten'}a tenner in coins{/if}. The lads film it.", iff="!outscored(mate) && !arc.bet=='none' || arc.pen=='missed' && !arc.bet=='none'",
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
                  O("Bottom corner. You run past him to the fans. He claps, a bit slower than everyone else.", chance=0.75, fx={"fans": 2}, npc=[("mate", -2)], arc={"set": {"xmas": "scored"}}),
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
                  O("You put it in. You don't look at the board. You look at him, and he's smiling anyway.", chance=0.78, fx={"fans": 2}, arc={"set": {"pen": "scored"}}, cs="cs-handshake"),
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
    [("your-face", "Your face", "The last banner of the season was your face, eight feet high, in slightly the wrong colour. It's on the café wall now."),
     ("thank-you", "Thank you", "The last banner said THANK YOU in letters a yard high. You kept a corner of it."),
     ("we-go-again", "We go again", "The last banner said WE GO AGAIN. It was a bad season. They still made it."),
     ("banned-banner", "The banned banner", "The chairman had the banner taken down. The fans made a smaller one that said WHY.")],
    [
        B("ban-1-unfurl", "Opening day", "Something behind the goal", "stadium:tunnel", ["walkout"], "fan", n=1, rarity="common", cutscene="cs-tunnel",
          setup=["The opening day. You walk out and there it is behind the goal: two bedsheets sewn together, painted in the club colours. THIS IS OUR YEAR. Underneath, smaller: {you.short} {you.number}."],
          choices=[
              C("clap", "Go over at the end and clap them.", "kind", [O("{fan.name} is holding one corner. He shouts something about the paint taking three nights. {kidfan.short} is holding the other.", fx={"fans": 3}, npc=[("fan", 4), ("kidfan", 4)], arc={"set": {"helped": "clapped"}}, cs="cs-handshake")]),
              C("point", "Point at your name and laugh.", "confident", [O("The whole end laughs with you. Somebody starts a song about the bedsheets.", fx={"fans": 2, "fame": 1}, npc=[("fan", 3)], arc={"set": {"helped": "pointed"}})]),
              C("ignore", "Keep your head down. It's a game.", "calm", [O("You don't look. After the game {fan.short} says on the forum that you didn't look.", npc=[("fan", -2)], arc={"set": {"helped": "ignored"}}, cs="cs-drive-past")])]),
        B("ban-2-paint", "The paint", "The fans need a hand", "home:door", ["home:evening"], "fan", n=2,
          after=AFTER1("ban-1-unfurl", (3, 6)), requires=ph("autumn"),
          setup=["Autumn. You're {season.position}. {fan.name} turns up at your door with {kidfan.short} and three tins of paint. \"New banner. We need someone who can spell. Come and help us at the café Thursday night?\""],
          talk={"start": "f1", "nodes": {
              "f1": N("fan", ["\"{if position<=6}We're thinking BELIEVE. In capitals.{/if}{if inDropZone}We're thinking KEEP THE FAITH. Small letters. Don't want to jinx it.{/if}{if !inDropZone && position>6}We're thinking something. We haven't decided what.{/if}\""], [
                  R("yes", "\"I'll be there Thursday. Bring brushes.\"", "kind", end="yes", promise="p-ban-thursday"),
                  R("money", "\"Can't make it. Here, buy the good paint.\"", "humble", end="money"),
                  R("no", "\"No. I can't be seen doing that.\"", "cold", end="no")])},
              "ends": {
                  "yes": [O("{kidfan.short} does a little run round your front garden.", npc=[("fan", 4), ("kidfan", 6)], arc={"set": {"helped": "promised"}}, cs="cs-doorstep")],
                  "money": [O("You give him two twenties. He says it's too much and takes it.", fx={"moneyWeeks": -1, "fans": 1}, npc=[("fan", 2)], arc={"set": {"helped": "paid"}}, snub="fan")],
                  "no": [O("\"Right you are.\" He picks up the tins and walks off. {kidfan.short} looks back twice.", npc=[("fan", -4, 0, 2), ("kidfan", -4)], arc={"set": {"helped": "refused"}}, snub="fan", cs="cs-drive-past")]}}),
        B("ban-3-social", "The café", "Thursday at the café", "town:cafe", ["home:evening"], "fan",
          after=AFTER1("ban-2-paint", (0, 1)), requires=["arc.helped=='promised'"],
          setup=["Thursday. The café on the corner, after closing, tables pushed back, the banner on the floor. {fan.short} hands you a brush."],
          choices=[
              C("letters", "Do the big letters.", "brave", [O("You get paint on your good trainers. It's the best night you've had all month.", fx={"fans": 4}, npc=[("fan", 6, 4), ("kidfan", 6)], mem=[("fan", "painted-the-banner-with-us", 3)], cs="cs-canteen")]),
              C("kid", "Let {kidfan.short} do the letters. You hold the sheet.", "kind", [O("The letters go up and down like a heartbeat. {kidfan.short} says it's the best thing she's ever done.", fx={"fans": 3}, npc=[("kidfan", 10, 4), ("fan", 4)], mem=[("kidfan", "painted-the-banner-with-me", 3)], cs="cs-hand-over")])]),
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
                  "him": [O("You say \"the club is bigger than any banner\" to the paper. {fan.short} cuts it out and pins it to the café door with a question mark.", iff="inDropZone", fx={"fans": -4}, npc=[("chairman", 4), ("fan", -6, -4, 4)], mem=[("fan", "sided-with-the-chairman", 3)], arc={"set": {"last": "banned"}}, cs="cs-sofa-text"),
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
              O("THANK YOU. A yard high. After the game {kidfan.short} cuts you off a corner of it with her mum's scissors.", iff="!inDropZone",
                fx={"fans": 5}, npc=[("kidfan", 6), ("fan", 4)], give="item-old-scarf", giveWords=["A corner of the banner", "Cut off for you by {kidfan.short}. Paint still on it."], arc={"end": "thank-you"}, cs="cs-hand-over"),
              O("WE GO AGAIN. In the drop, and they still painted it. {fan.short} is crying behind it, and pretending he's not.",
                fx={"fans": 4}, npc=[("fan", 6, 2)], mem=[("fan", "stood-with-us-going-down", 2)], arc={"end": "we-go-again"}, cs="cs-quiet-moment")]),
              C("wave", "Wave at them before you look.", "kind", [
              O("You wave first. Then you look, and it's a small sheet on {fan.short}'s seat: WHY. He waves back anyway.", iff="arc.last=='banned'",
                fx={"fans": -1}, npc=[("fan", 1), ("chairman", -2)], arc={"end": "banned-banner"}, cs="cs-drive-past"),
              O("You wave, then look. THANK YOU, a yard high. {kidfan.short} is waving the corner of it at you.",
                fx={"fans": 4}, npc=[("kidfan", 4), ("fan", 4)], arc={"end": "thank-you"}, cs="cs-hand-over")])]),
        B("ban-7-attic", "A season on", "A new banner", "home:door", ["home:evening"], "fan", n=6,
          after={"beat": "ban-6-last", "seasons": [1, 1]}, size="small",
          setup=["A new season. {fan.short} is at your door with a roll of bedsheets under his arm.",
                 "{if ended(arc-the-banner:banned-banner)}\"New season. New banner. Chairman's been told where he can put his bin bags.\"{/if}{if !ended(arc-the-banner:banned-banner)}\"Opening day. Got a new idea. Need your spelling.\"{/if}"],
          choices=[C("look", "Have a look at what he's got.", "kind", [O("It says ONE MORE YEAR. You correct the spelling of YEAR.", fx={"fans": 2}, npc=[("fan", 3)])]),
                   C("later", "\"Not tonight, mate.\"", "calm", [O("\"Opening day, then,\" he says, and goes.", npc=[("fan", -1)])])]),
    ],
    epilogue=("ban-7-attic", (5, 8)),
    promises={"p-ban-thursday": P("p-ban-thursday", "fan", "Help paint the banner at the café on Thursday",
                                  {"weeks": [0, 1]}, {"beat": "ban-3-social", "ends": ["letters", "kid"]}, "Thursday",
                                  O("You said Thursday, and you came.", npc=[("fan", 6, 4)]),
                                  O("You said you'd come Thursday. They waited for you with a brush.", fx={"fans": -3}, npc=[("fan", -8, -4, 4), ("kidfan", -6)], mem=[("fan", "never-came-to-paint", 3)]),
                                  remind="\"Thursday, 7. The café. Bring old clothes.\"")},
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
        B("glt-3-party", "The Christmas do", "The chairman has a question", "town:hotel", ["home:evening"], "chairman", n=3,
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
        B("sc-3-santa", "Secret Santa", "Secret Santa", "club:kit-room", ["arrive:training"], "kitman", n=3,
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
                  O("He takes the armband off and puts it on your arm. Says nothing. Walks out ahead of you.", iff="capt.bond>=45 || arc.santa=='photo' && arc.talk=='shook' || arc.santa=='photo' && arc.talk=='sorry'",
                    fx={"team": 6, "fame": 2}, npc=[("capt", 6, 6)], mem=[("capt", "gave-you-the-armband", 3)], arc={"end": "the-armband"}, book=tag("the-silent-captains-armband", "scar", "The captain who wouldn't speak to you gave you his armband on the last day."), cs="cs-guard-of-honour"),
                  O("A nod. Just a nod. You nod back.", iff="arc.talk=='shook' || arc.talk=='sorry' || arc.talk=='salt'",
                    fx={"team": 3}, npc=[("capt", 4)], arc={"end": "a-nod"}, cs="cs-tunnel"),
                  O("He looks straight past you.", fx={"team": -2}, npc=[("capt", -2)], mem=[("capt", "never-made-it-up", 2)], arc={"end": "never-again"}, cs="cs-quiet-moment")]),
              C("talk", "\"Good luck, skip.\"", "kind", [
                  O("\"And you,\" he says. Then, after the anthem music: \"Talk Monday.\" He does.", iff="capt.bond>=35",
                    fx={"team": 4}, npc=[("capt", 6, 2)], mem=[("capt", "talking-again", 2)], arc={"end": "talking-again"}, cs="cs-handshake"),
                  O("He hears you. He doesn't answer. You go out anyway.", fx={"team": -1}, npc=[("capt", -1)], arc={"end": "never-again"}, cs="cs-drive-past")])]),
        B("sc-6-summer", "His do", "The captain's leaving do", "town:hotel", ["home:evening"], "capt", n=6,
          after={"beat": "sc-5-last", "seasons": [1, 1]}, size="small",
          setup=["A season on. {if ended(arc-the-silent-captain:never-again)}{capt.short}'s leaving do is in the hotel bar. You weren't asked. You hear about it the day after.{/if}{if !ended(arc-the-silent-captain:never-again)}{capt.short} is at the bar, buying, and he waves you over.{/if}"],
          choices=[C("go", "Go over.", "kind", [O("{if ended(arc-the-silent-captain:never-again)}You send him a text instead. He reads it.{/if}{if !ended(arc-the-silent-captain:never-again)}He buys you a pint and talks about the weather for twenty minutes.{/if}", npc=[("capt", 3)])]),
                   C("stay", "Stay where you are.", "calm", [O("You leave it. Some things are what they are.", npc=[("capt", -1)])])]),
    ],
    epilogue=("sc-6-summer", (5, 8)),
))


# ════════════════════════════════════════════════════════════════════════════
# 9. THE TITLE RACE (rare): a rival's star texts you all season.
# ════════════════════════════════════════════════════════════════════════════
CAST = [{"slot": "rival", "pick": "rival"}, {"slot": "manager", "pick": "manager"}]
STORIES.append(story(
    "the-title-race.json", "arc-the-title-race", "The title race", "rival",
    "{rival.name} came through the academy with you and plays for the other lot now. In pre-season he texts: \"Our year.\" Then he texts all season, the table in every message, until the last day says who was right.",
    "medium", ["rival", "manager"], ["competitive", "funny", "tense"],
    {"chance": 0.05, "careers": 0.25, "tier": "rare", "stage": "any", "when": [EARLY, "age>=19"]},
    {"kind": "phone", "ignored": "back-worse"},
    CAST, {"bet": "none", "feel": "none", "night": "none"},
    [("you-won-it", "You won it", "Top on the last day. {rival.short} sent one word, \"Fair\", and a week later a parcel: his shirt, signed, \"to the champion, unfortunately\"."),
     ("his-shirt", "His shirt", "You finished below him and wore his shirt to training, as agreed. The lads took a hundred photos."),
     ("mates-again", "Mates again", "Neither of you won it. You ended the season on the phone for an hour, like you were sixteen."),
     ("blocked", "Blocked", "By the end you'd stopped answering. He stopped texting. Somewhere in there you lost a mate.")],
    [
        B("tr-1-text", "Our year", "A text from an old mate", "home:sofa", ["home:evening"], "rival", n=1, template="text-thread", stage="phone", rarity="common", cutscene="cs-sofa-text",
          setup=["Pre-season. {rival.name}, from the academy days, plays for the other lot now: \"Our year. Just so you know. 🏆\""],
          talk={"start": "r1", "nodes": {
              "r1": N("rival", ["\"Loser wears the other one's shirt to training. Deal?\""], [
                  R("deal", "\"Deal. Start ironing mine.\"", "confident", end="deal"),
                  R("laugh", "\"You said that at fifteen.\"", "calm", end="laugh"),
                  R("no", "\"Not doing this all season, mate.\"", "cold", end="no")])},
              "ends": {
                  "deal": [O("\"Ha. Size medium, I'm guessing.\" He sends a photo of a shirt on a hanger. Yours.", npc=[("rival", 4)], arc={"set": {"bet": "shirt"}}, cs="cs-handshake")],
                  "laugh": [O("\"And I was right at fifteen.\" He wasn't. You both know he wasn't.", npc=[("rival", 3, 2)], arc={"set": {"bet": "none"}})],
                  "no": [O("Two blue ticks. Nothing. Then: \"Boring.\"", npc=[("rival", -3)], arc={"set": {"bet": "none", "feel": "cold"}}, cs="cs-drive-past")]}}),
        B("tr-2-table", "The table", "He's seen the table", "home:sofa", ["after-match"], "rival", n=2, template="text-thread", stage="phone",
          after=AFTER1("tr-1-text", (2, 5)), requires=ph("autumn"),
          setup=["Autumn. You're {season.position}. A text from {rival.short}.",
                 "{if position<=3}\"Saw the table. Enjoy it while it lasts.\"{/if}{if position>=4 && position<=10}\"Mid-table suits you. Cosy.\"{/if}{if position>=11}\"Rough start, mate. Chin up. Genuinely.\"{/if}"],
          choices=[
              C("fire", "Send him the table with your club circled.", "fiery", [O("He sends back a clown. Then a heart. Then the clown again.", npc=[("rival", 3)], arc={"set": {"feel": "fire"}})]),
              C("kind", "\"How's your knee, anyway?\"", "kind", [O("\"Rubbish. Don't tell anyone.\" It's the first real thing he's said in years.", npc=[("rival", 6, 2)], mem=[("rival", "asked-about-my-knee", 2)], arc={"set": {"feel": "kind"}})]),
              C("read", "Leave it on read.", "cold", [O("He sends a question mark at midnight.", npc=[("rival", -3)], arc={"set": {"feel": "cold"}})])]),
        B("tr-3-xmas", "Christmas Day", "He rings on Christmas Day", "home:sofa", ["home:evening"], "rival", n=3, template="phone-call", stage="phone",
          after=AFTER1("tr-1-text", (3, 7)), requires=ph("christmas"), cutscene="cs-drive-call",
          setup=["Christmas. {rival.short} rings, from his mum's, a paper hat on by the sound of it. You're {season.position}, {season.gapTop} off the top."],
          talk={"start": "c1", "nodes": {
              "c1": N("rival", ["\"{if topOfLeague}Top at Christmas never wins it. Fact.{/if}{if !topOfLeague}Christmas table means nothing. Remember that when you're crying.{/if} Anyway. Merry Christmas. Your mum still do the sprouts with bacon?\""], [
                  R("mum", "\"Come round Boxing Night. She'll do you a plate.\"", "kind", end="mum"),
                  R("fact", "\"Top at Christmas wins it more than you think.\"", "confident", end="fact"),
                  R("bye", "\"Got to go, mate.\"", "cold", end="bye")])},
              "ends": {
                  "mum": [O("He goes quiet. \"Can't, we're playing. Tell her I said hello.\" You can hear he means it.", npc=[("rival", 6, 2)], arc={"set": {"feel": "kind"}}, cs="cs-sofa-text")],
                  "fact": [O("\"Look it up and send me nothing,\" he says, laughing.", npc=[("rival", 3)], cs="cs-drive-call")],
                  "bye": [O("\"Right,\" he says. \"Merry Christmas, then.\"", npc=[("rival", -3)], arc={"set": {"feel": "cold"}}, cs="cs-drive-past")]}}),
        B("tr-cs-jan", "His new signing", "A photo in January", "home:sofa", ["home:evening"], "rival",
          after=AFTER1("tr-1-text", (5, 9)), requires=ph("january"), cutscene="cs-sofa-text", size="small", template="text-thread", stage="phone",
          setup=["January. {rival.short} sends a photo: his club's new striker holding up a shirt, and a crying face. \"They've bought my place.\""],
          choices=[C("on", "Carry on.", "calm", [O("You stare at it for a while. You're {season.position}. He's worried. So are you, a bit.", npc=[("rival", 1)])])]),
        B("tr-4-night", "Midnight", "Can't sleep", "home:sofa", ["home:evening"], "rival", n=4, template="text-thread", stage="phone",
          after=AFTER1("tr-1-text", (6, 11)), requires=ph("run-in") + ["!phase:last-day"],
          setup=["{season.gamesLeft} to go. You're {season.position}, {season.gapTop} off the top. 00:41, {rival.short}: \"Can't sleep. You?\""],
          talk={"start": "n1", "nodes": {
              "n1": N("rival", ["\"Do you ever think about when it was just us on the cage pitch?\""], [
                  R("ring", "Ring him.", "kind", end="ring"),
                  R("sleep", "\"Go to sleep, you muppet.\"", "calm", end="sleep"),
                  R("mind", "\"Nice try. Not getting in my head.\"", "cold", end="mind")])},
              "ends": {
                  "ring": [O("You talk till two about the cage pitch and the coach who called you both lazy. Neither of you mentions the table.", fx={"energy": -6}, npc=[("rival", 8, 4)], mem=[("rival", "rang-me-at-midnight", 3)], arc={"set": {"night": "rang"}}, cs="cs-park-walk")],
                  "sleep": [O("\"You go to sleep.\" Then a moon. Then nothing.", npc=[("rival", 3)], arc={"set": {"night": "slept"}}, cs="cs-sofa-text")],
                  "mind": [O("\"That's not what this was,\" he sends. Then nothing.", npc=[("rival", -6, 0, 4)], arc={"set": {"night": "cold", "feel": "cold"}}, cs="cs-drive-past")]}}),
        B("tr-5-last", "The last day", "The last day", "stadium:tunnel", ["walkout"], "manager", n=5,
          after=AFTER1("tr-1-text", (8, 12)), requires=ph("last-day"), cutscene="cs-tunnel", size="small",
          setup=["The last day. You're {season.position}. {if topOfLeague}Win and it's yours.{/if}{if !topOfLeague}{season.gapTop} off the top.{/if} The gaffer has taken everyone's phones off them. Yours buzzes in his pocket."],
          choices=[
              C("phone", "Ask for your phone back for one second.", "reckless", [O("\"Good luck. Genuinely. Not really.\" The gaffer takes it back off you.", fx={"boss": -1}, npc=[("rival", 2), ("manager", -1)])]),
              C("leave", "Leave it with the gaffer.", "calm", [O("The gaffer nods. You go out.", npc=[("manager", 2)])])]),
        B("tr-6-final", "The final table", "Who was right", "home:sofa", ["season-end"], "rival", n=6,
          after=AFTER1("tr-1-text", (4, 6)),
          setup=["The league is done. You finished {season.position}. Your phone has one message from {rival.short}."],
          choices=[
              C("open", "Open it.", "calm", [
                  O("\"Fair.\" That's all. A week later a parcel: his shirt, signed, TO THE CHAMPION, UNFORTUNATELY.", iff="topOfLeague",
                    fx={"fame": 3, "fans": 2}, npc=[("rival", 4, 6)], mem=[("rival", "sent-me-his-shirt", 3)], arc={"end": "you-won-it"}, book=tag("won-the-title-race", "trwn", "Won the title race against your old academy mate."), cs="cs-trophy-parade"),
                  O("\"Shirt. Monday.\" You wear his shirt to training as agreed. The lads take a hundred photos.", iff="arc.bet=='shirt'",
                    fx={"fame": -2, "team": 3}, npc=[("rival", 4)], mem=[("rival", "wore-my-shirt", 2)], arc={"end": "his-shirt"}, cs="cs-dressing-room"),
                  O("He's sent nothing at all. Neither have you. You both meant to.", iff="arc.feel=='cold'",
                    fx={"team": -1}, npc=[("rival", -6, 0, 4)], mem=[("rival", "stopped-texting", 2)], arc={"end": "blocked"}, cs="cs-drive-past"),
                  O("\"Neither of us. Ring me.\" You ring him. An hour, like you were sixteen.",
                    fx={"team": 1}, npc=[("rival", 8, 4)], mem=[("rival", "mates-again", 3)], arc={"end": "mates-again"}, book=tag("academy-mates-again", "trmt", "Ended a title race back on the phone to your old academy mate."), cs="cs-park-walk")]),
              C("ring", "Don't read it. Ring him.", "kind", [
                  O("He answers on the first ring and says \"FAIR\" really loudly, and then he laughs.", iff="topOfLeague",
                    fx={"fame": 3}, npc=[("rival", 6, 6)], mem=[("rival", "sent-me-his-shirt", 3)], arc={"end": "you-won-it"}, cs="cs-drive-call"),
                  O("\"Medium, I said,\" he says. \"Monday. Photos.\"", iff="arc.bet=='shirt'",
                    fx={"fame": -2, "team": 2}, npc=[("rival", 5)], arc={"end": "his-shirt"}, cs="cs-drive-call"),
                  O("He answers. You talk for an hour about nothing. Neither of you won it.",
                    fx={"team": 1}, npc=[("rival", 8, 4)], mem=[("rival", "mates-again", 3)], arc={"end": "mates-again"}, cs="cs-drive-call")])]),
        B("tr-7-again", "A season on", "Our year (again)", "home:sofa", ["home:evening"], "rival", n=7, template="text-thread", stage="phone",
          after={"beat": "tr-6-final", "seasons": [1, 1]}, size="small",
          setup=["A new season. {rival.short}: {if ended(arc-the-title-race:blocked)}\"Saw you scored Saturday. Good goal.\" The first text in a year.{/if}{if !ended(arc-the-title-race:blocked)}\"Our year. Again. Just so you know.\"{/if}"],
          choices=[C("reply", "\"Not a chance.\"", "confident", [O("He sends a trophy and a clown.", npc=[("rival", 3)])]),
                   C("nice", "\"Good luck, mate. Mean it.\"", "kind", [O("\"Mean it too.\"", npc=[("rival", 4)])])]),
    ],
    epilogue=("tr-7-again", (5, 8)),
))

# ════════════════════════════════════════════════════════════════════════════
# 10. THE ROAD BACK (rare): hurt in pre-season, back for the run-in, or not.
# ════════════════════════════════════════════════════════════════════════════
CAST = [{"slot": "physio", "pick": "physio"}, {"slot": "manager", "pick": "manager"}, {"slot": "kitman", "pick": "kitman"}]
STORIES.append(story(
    "the-road-back.json", "arc-the-road-back", "The road back", "physio",
    "Hurt early, and it's months, not weeks. {physio.short} draws the road back on a whiteboard: the gym, the pool at six, the first day on grass, and if you do it all, the bench for the run-in.",
    "medium", ["physio", "manager", "kitman"], ["hope", "grit"],
    {"chance": 0.1, "careers": 0.25, "tier": "rare", "stage": "any", "when": [EARLY, "injured"]},
    {"kind": "walk-up"},
    CAST, {"plan": "none", "pool": "none", "back": "no"},
    [("back-for-the-run-in", "Back for the run-in", "You were back for the run-in. {physio.short} keeps your whiteboard, the road back, on the physio-room wall."),
     ("next-season", "Next season", "You didn't make it back in time. {physio.short} wiped the board and wrote one word: JULY."),
     ("too-soon", "Too soon", "You rushed it, and it went again. {physio.short} doesn't say she told you so. She doesn't have to.")],
    [
        B("rb-1-board", "The whiteboard", "The physio has a plan", "club:physio-room", ["arrive:training"], "physio", n=1, rarity="common", cutscene="cs-physio-room",
          setup=["Early in the season, and you're in the physio room again. {physio.name} draws a long road on the whiteboard. At the far end: THE RUN-IN."],
          talk={"start": "p1", "nodes": {
              "p1": N("physio", ["\"Months, not weeks. Gym, then the pool, then grass. Do every bit of it and you're on the bench for the run-in. Skip bits and you're not.\""], [
                  R("all", "\"I'll do every bit. Pool at six, whatever.\"", "brave", end="all", promise="p-rb-pool"),
                  R("fast", "\"Get me back for Christmas.\"", "reckless", end="fast"),
                  R("quiet", "Look at the road on the board for a long time.", silent=True, end="quiet")])},
              "ends": {
                  "all": [O("She writes your name at the start of the road and a six o'clock next to the pool.", npc=[("physio", 6, 4)], arc={"set": {"plan": "all"}}, cs="cs-handshake")],
                  "fast": [O("\"No.\" She rubs out nothing. \"Christmas is how you end up back here in March.\"", npc=[("physio", -2, -2)], arc={"set": {"plan": "fast"}}, cs="cs-drive-past")],
                  "quiet": [O("She sits down next to you. \"It's a long road. It's also just a Tuesday, then a Wednesday.\"", npc=[("physio", 4)], arc={"set": {"plan": "quiet"}})]}}),
        B("rb-2-stand", "In the stand", "Watching from the stand", "stadium:stand", ["walkout"], "kitman", n=2,
          after=AFTER1("rb-1-board", (2, 5)), requires=ph("autumn"),
          setup=["Autumn. You're watching from the stand in your club coat. You're {season.position}. {kitman.short} brings you a tea at half-time without being asked."],
          choices=[
              C("fans", "Sit with the fans, not the directors.", "kind", [O("They're delighted. A man tells you exactly what you'd have done differently, for forty-five minutes.", fx={"fans": 4}, npc=[("kitman", 2)])]),
              C("box", "Watch from the box. Take notes.", "calm", [O("You fill three pages. The gaffer asks to see them.", fx={"boss": 3}, npc=[("manager", 2, 3)])]),
              C("home", "Go home at half-time. You can't watch.", "cold", [O("You listen to the second half on the radio in the car park.", fx={"team": -1}, npc=[("kitman", -1)], cs="cs-drive-past")])]),
        B("rb-3-pool", "The pool at six", "Christmas Eve, six o'clock", "compound:gym", ["arrive:training"], "physio", n=3,
          after=AFTER1("rb-1-board", (3, 7)), requires=ph("christmas"),
          setup=["Christmas Eve. Six in the morning. The pool. {physio.short} is there in a woolly hat with two coffees."],
          choices=[
              C("swim", "Get in.", "brave", [O("Forty lengths. The water's freezing. She counts every one out loud and gives you the coffee after.", fx={"energy": -8, "matchFitness": 4}, npc=[("physio", 6, 6)], mem=[("physio", "came-to-the-pool-on-christmas-eve", 3)], arc={"set": {"pool": "yes"}}, cs="cs-physio-room")]),
              C("skip", "Text her at five: \"It's Christmas. Tomorrow?\"", "cold", [O("\"No such thing as tomorrow on the road,\" she sends. She drinks both coffees.", npc=[("physio", -6, -4)], arc={"set": {"pool": "no"}}, pb=["p-rb-pool"], cs="cs-sofa-text")])]),
        B("rb-cs-grass", "Grass", "The first day on grass", "training:pitch", ["arrive:training"], "physio",
          after=AFTER1("rb-1-board", (5, 10)), requires=ph("january", "run-in") + ["!injured"], cutscene="cs-car-park", size="small",
          setup=["You walk out onto the training pitch in boots for the first time in months. The lads stop the drill and clap."],
          choices=[C("on", "Carry on.", "calm", [O("{physio.short} watches you jog one lap from the touchline with her arms folded, smiling at the grass.", npc=[("physio", 2)], arc={"set": {"back": "grass"}})])]),
        B("rb-4-bench", "The bench", "Back on the bench", "stadium:pitch", ["walkout"], "manager", n=4,
          after=AFTER1("rb-1-board", (6, 11)), requires=ph("run-in") + ["!phase:last-day"], stage="screen", gs="team-sheet",
          setup=["{season.gamesLeft} to go. You're {season.position}. {if injured && thisSeason}You're still in the gym. The gaffer asks anyway.{/if}{if !injured && thisSeason}You're on the team sheet for the first time since the summer. Sub.{/if}"],
          talk={"start": "m1", "nodes": {
              "m1": N("manager", ["\"If I need you today, are you ready?\""], [
                  R("ready", "\"Ready.\"", "brave", end="ready"),
                  R("week", "\"Give me one more week.\"", "honest", end="week")])},
              "ends": {
                  "ready": [O("{physio.short} steps in front of you both. \"No.\" The gaffer doesn't argue with her.", iff="injured", npc=[("physio", 2, 4), ("manager", 1)], cs="cs-physio-room"),
                            O("Seventy minutes in, he sends you on. The ground stands up before you've touched it.", fx={"fans": 6, "team": 4}, npc=[("manager", 4, 4)], arc={"set": {"back": "yes"}}, pick={"as": "bench", "matches": 2}, cs="cs-bench")],
                  "week": [O("\"One week,\" he says. {physio.short} gives you a look across the dressing room. A good one.", npc=[("physio", 4, 4), ("manager", 2)], arc={"set": {"back": "week"}}, cs="cs-physio-room")]}}),
        B("rb-5-end", "The end of the road", "The physio's board", "club:physio-room", ["season-end"], "physio", n=5,
          after=AFTER1("rb-1-board", (4, 6)),
          setup=["The season's over: {season.position}. {physio.short} is standing at the whiteboard with a cloth."],
          choices=[
              C("look", "Look at the board.", "calm", [
                  O("It went again in the spring, the week you said you were ready too soon. She doesn't say anything. She writes JULY.", iff="arc.plan=='fast' && arc.pool=='no'",
                    fx={"matchFitness": -10, "boss": -2}, npc=[("physio", -2, -2)], mem=[("physio", "rushed-it-back", 2)], arc={"end": "too-soon"}, cs="cs-quiet-moment"),
                  O("Your name has walked all the way along the road to THE RUN-IN. She won't wipe it. \"That one stays.\"", iff="!injured && arc.back=='yes'",
                    fx={"matchFitness": 10, "team": 3}, npc=[("physio", 8, 6)], mem=[("physio", "my-road-on-the-wall", 3)], arc={"end": "back-for-the-run-in"}, book=tag("the-road-on-the-wall", "lwrw", "Came back from a long injury in time for the run-in; the physio kept the whiteboard."), cs="cs-hand-over"),
                  O("Not quite there. {if arc.back=='week'}You asked for one more week, and the weeks ran out.{/if} She wipes the road off and writes JULY, and underlines it twice.",
                    fx={"matchFitness": 5}, npc=[("physio", 4, 2)], mem=[("physio", "the-july-board", 2)], arc={"end": "next-season"}, cs="cs-physio-room")]),
              C("cloth", "Take the cloth off her and wipe it yourself.", "brave", [
                  O("You wipe it. It went again in the spring. You both know why. She takes the cloth back.", iff="arc.plan=='fast' && arc.pool=='no'",
                    fx={"matchFitness": -10}, npc=[("physio", -4)], arc={"end": "too-soon"}, cs="cs-drive-past"),
                  O("You wipe all of it except your name at the far end. She laughs.", iff="!injured && arc.back=='yes'",
                    fx={"matchFitness": 10, "team": 2}, npc=[("physio", 6, 6)], arc={"end": "back-for-the-run-in"}, cs="cs-handshake"),
                  O("You wipe it and write JULY yourself. She corrects your spelling of nothing; she just nods.",
                    fx={"matchFitness": 5}, npc=[("physio", 4, 4)], arc={"end": "next-season"}, cs="cs-handshake")])]),
        B("rb-6-july", "July", "Pre-season", "club:physio-room", ["arrive:training"], "physio", n=6,
          after={"beat": "rb-5-end", "seasons": [1, 1]}, size="small",
          setup=["A new season. {physio.short} has a new whiteboard. {if ended(arc-the-road-back:back-for-the-run-in)}Yours is framed above the door.{/if}{if !ended(arc-the-road-back:back-for-the-run-in)}It says JULY at the top, in your writing, ticked.{/if}"],
          choices=[C("thanks", "\"Thanks for last year.\"", "kind", [O("\"Don't come back,\" she says, which is a physio's way of saying you're welcome.", npc=[("physio", 3)])]),
                   C("train", "Go straight out and train.", "calm", [O("She watches from the window. You can feel it.", npc=[("physio", 1)])])]),
    ],
    epilogue=("rb-6-july", (5, 8)),
    promises={"p-rb-pool": P("p-rb-pool", "physio", "Do every bit of the road back, the pool at six too",
                             {"beat": "rb-3-pool"}, {"beat": "rb-3-pool", "ends": ["swim"]}, "Every morning, till the run-in",
                             O("You said every bit, and you did the pool on Christmas Eve.", npc=[("physio", 6, 6)]),
                             O("You said every bit. You texted her at five on Christmas Eve instead.", npc=[("physio", -8, -6, 4)], mem=[("physio", "skipped-the-pool", 3)]))},
))

# ════════════════════════════════════════════════════════════════════════════
# 11. MUM'S SEASON TICKET (very rare): her first season going.
# ════════════════════════════════════════════════════════════════════════════
CAST = [{"slot": "mum", "pick": "mum"}, {"slot": "fan", "pick": "fan"}]
STORIES.append(story(
    "mums-season-ticket.json", "arc-mums-season-ticket", "Mum's season ticket", "mum",
    "Mum has bought a season ticket. Row G. She has never been to a match that wasn't yours as a kid. A season of flasks, texted match reports, the man in the next seat, and getting her there on the last day.",
    "medium", ["mum", "fan"], ["warm", "funny", "family"],
    {"chance": 0.06, "careers": 0.1, "tier": "very-rare", "stage": "any", "when": [EARLY]},
    {"kind": "phone", "ignored": "back-worse"},
    CAST, {"said": "none", "xmas": "none", "drive": "none"},
    [("renewed", "Renewed", "Mum renewed her season ticket the day the form came out. Row G, same seat, next to {fan.short}."),
     ("row-g", "Row G", "Row G adopted Mum. They have a group chat now. She's the admin."),
     ("she-gave-it-up", "She gave it up", "Mum didn't renew. She says the steps are bad for her knee. It wasn't the steps.")],
    [
        B("mst-1-text", "Guess what", "A text from Mum", "home:sofa", ["home:evening"], "mum", n=1, template="text-thread", stage="phone", rarity="common", cutscene="cs-sofa-text",
          setup=["Pre-season. Mum: \"Guess what I've done!!! Season ticket!!! Row G. Is that a good row? Don't tell your dad yet x\""],
          talk={"start": "m1", "nodes": {
              "m1": N("mum", ["\"Is it a good row?? x\""], [
                  R("best", "\"Best row in the ground, Mum.\"", "kind", end="best"),
                  R("hate", "\"Mum. You hate football.\"", "honest", end="hate"),
                  R("lounge", "\"Come in the players' lounge instead. It's warm.\"", "calm", end="lounge")])},
              "ends": {
                  "best": [O("She sends a photo of the ticket stuck to the fridge with the magnet from the seaside.", npc=[("mum", 6)], arc={"set": {"said": "best"}}, cs="cs-doorstep")],
                  "hate": [O("\"I hate football. I love you. Row G x\"", npc=[("mum", 4, 2)], arc={"set": {"said": "honest"}}, cs="cs-park-walk")],
                  "lounge": [O("\"I want to be with the PEOPLE.\" Three angry faces and a heart.", npc=[("mum", -1)], arc={"set": {"said": "lounge"}})]}}),
        B("mst-cs-rowg", "Row G", "Mum in her seat", "stadium:tunnel", ["walkout"], "mum",
          after=AFTER1("mst-1-text", (1, 4)), requires=ph("opening-day", "autumn"), cutscene="cs-tunnel", size="small",
          setup=["You walk out and look up at Row G. She's there: bobble hat, flask, waving at the wrong player."],
          choices=[C("on", "Carry on.", "calm", [O("She spots you at last and waves both arms. The man next to her waves too.", npc=[("mum", 2)])])]),
        B("mst-2-report", "Mum's match report", "Mum's match report", "home:sofa", ["after-match"], "mum", n=2, template="text-thread", stage="phone",
          after=AFTER1("mst-1-text", (2, 5)), requires=ph("autumn"),
          setup=["Autumn. After the game, Mum's report arrives in four texts. {if lastWon}\"WE WON!!!\"{/if}{if lastLost}\"The referee is a disgrace. {fan.name} said so.\"{/if}",
                 "\"The man next to me is called {fan.short}. He says we're {season.position}. He swears a lot but he's very kind. He's had a flask from me x\""],
          choices=[
              C("love", "\"Tell {fan.short} I said hello.\"", "kind", [O("\"He went red. He says hello. He says your first touch is improving x\"", npc=[("mum", 3), ("fan", 4)], mem=[("fan", "sits-next-to-your-mum", 2)])]),
              C("swear", "\"Don't learn his words, Mum.\"", "calm", [O("\"Too late,\" she sends, and then a word she's never used before.", npc=[("mum", 3)])])]),
        B("mst-3-scarves", "The scarves", "Mum's knitting", "home:kitchen", ["home:evening"], "mum", n=3,
          after=AFTER1("mst-1-text", (3, 7)), requires=ph("christmas"),
          setup=["Christmas. You go round. Mum's kitchen table is covered in wool in the club colours. She's knitting scarves for the whole of Row G. Eleven done. Nine to go."],
          choices=[
              C("help", "Sit down and do the tassels.", "kind", [O("You do the tassels all evening. She tells you who sits where and what they shout.", npc=[("mum", 8, 2)], mem=[("mum", "did-the-tassels-with-me", 3)], arc={"set": {"xmas": "tassels"}}, cs="cs-canteen")]),
              C("pay", "\"Mum, let me just buy them some.\"", "cold", [O("\"It's not the same,\" she says, and keeps knitting.", npc=[("mum", -3)], arc={"set": {"xmas": "pay"}})])]),
        B("mst-4-radio", "The phone-in", "Mum on the radio", "driving", ["driving", "arrive:training"], "mum", n=4, template="phone-call", stage="phone",
          after=AFTER1("mst-1-text", (5, 9)), requires=ph("january"), cutscene="cs-drive-call",
          setup=["January. You're driving in with the local radio on and you hear a voice you know. \"Hello, it's Row G. I'd like to talk about the manager.\""],
          choices=[
              C("listen", "Turn it up.", "brave", [O("{if inDropZone}She defends the gaffer for three minutes. The presenter can't get a word in. The gaffer hears it.{/if}{if !inDropZone}She says we're {season.position} and anyone moaning should try knitting twenty scarves.{/if}", fx={"fans": 3, "boss": 2}, npc=[("mum", 3)])]),
              C("ring", "Ring her at once.", "calm", [O("She doesn't answer. She's on the radio.", npc=[("mum", 1)])])]),
        B("mst-5-lift", "The last bus", "Mum needs a lift", "home:kitchen", ["home:evening"], "mum", n=5,
          after=AFTER1("mst-1-text", (7, 11)), requires=ph("run-in") + ["!phase:last-day"],
          setup=["{season.gamesLeft} to go. You're {season.position}. Mum, at her kitchen table: the bus company has stopped the Saturday 14 and she's never driven to the ground."],
          talk={"start": "m1", "nodes": {
              "m1": N("mum", ["\"I'll get a taxi for the last one. It's fine. It's forty pounds, but it's fine.\""], [
                  R("drive", "\"I'll take you myself. Be ready at twelve.\"", "kind", end="drive", promise="p-mst-lift"),
                  R("taxi", "\"I'll pay for the taxi.\"", "humble", end="taxi")])},
              "ends": {
                  "drive": [O("\"You can't, you're playing!\" She's delighted.", npc=[("mum", 6)], arc={"set": {"drive": "promised"}}, cs="cs-handshake")],
                  "taxi": [O("You leave forty pounds under the fruit bowl. She finds it and rings you to tell you off.", fx={"moneyWeeks": -1}, npc=[("mum", 2)], arc={"set": {"drive": "taxi"}})]}}),
        B("mst-6-last", "The last day", "Mum on the last day", "home:door", ["walkout"], "mum", n=6,
          after=AFTER1("mst-1-text", (8, 12)), requires=ph("last-day"),
          setup=["The last day. {if arc.drive=='promised'}You said you'd drive her. It's half eleven, and the gaffer wants everyone in by one.{/if}{if !arc.drive=='promised'}Mum's taxi is booked. You're {season.position}.{/if}"],
          choices=[
              C("pick", "Pick her up on the way in.", "kind", [O("She's waiting at the gate at quarter to, flask in her bag. You get her to Row G with ten minutes to spare.", npc=[("mum", 6, 2)], mem=[("mum", "drove-me-to-the-last-game", 3)], arc={"set": {"drive": "drove"}}, cs="cs-car-park")]),
              C("focus", "\"Get a taxi, Mum. I need to focus.\"", "cold", [O("\"Course, love.\" The taxi is late. She misses the first half.", npc=[("mum", -6, -2)], arc={"set": {"drive": "taxi"}}, pb=["p-mst-lift"], cs="cs-drive-past")])]),
        B("mst-7-form", "The renewal form", "The renewal form", "home:kitchen", ["season-end"], "mum", n=7,
          after=AFTER1("mst-1-text", (4, 6)),
          setup=["The season's done: {season.position}. The renewal form is on Mum's fridge, next to last year's ticket."],
          choices=[
              C("ask", "\"Are you going again?\"", "kind", [
                  O("\"The steps are bad for my knee.\" She doesn't look at you. It wasn't the steps.", iff="arc.drive=='taxi' && arc.xmas=='pay' || mum.bond<30",
                    fx={"fans": -1}, npc=[("mum", -4)], mem=[("mum", "gave-up-my-season-ticket", 2)], arc={"end": "she-gave-it-up"}, cs="cs-quiet-moment"),
                  O("Row G have a group chat now. She's the admin. {fan.short} has sent forty messages about next season.", iff="fan.bond>=45 || mem(fan,'sits-next-to-your-mum')",
                    fx={"fans": 6}, npc=[("mum", 6), ("fan", 6)], mem=[("mum", "row-g-group-chat", 3)], arc={"end": "row-g"}, book=tag("mum-in-row-g", "mrg1", "Your mum's first season ticket: Row G, and the row adopted her."), cs="cs-sofa-text"),
                  O("\"Already done it.\" She shows you: Row G, same seat. \"{fan.short} would be lost without me.\"",
                    fx={"fans": 4}, npc=[("mum", 6, 2)], mem=[("mum", "renewed-row-g", 2)], arc={"end": "renewed"}, book=tag("mums-first-season-ticket", "mrg2", "Your mum renewed her first season ticket."), cs="cs-hand-over")]),
              C("pay", "Fill it in and pay it yourself.", "humble", [
                  O("She tears it up. \"I'll pay for my own, thank you. If I go.\" She doesn't go.", iff="arc.drive=='taxi' && arc.xmas=='pay' || mum.bond<30",
                    fx={"moneyWeeks": -1}, npc=[("mum", -4)], arc={"end": "she-gave-it-up"}, cs="cs-drive-past"),
                  O("She lets you, this once. Row G, same seat.",
                    fx={"fans": 3, "moneyWeeks": -1}, npc=[("mum", 4)], arc={"end": "renewed"}, cs="cs-hand-over")])]),
        B("mst-8-new", "A season on", "Mum's new season", "home:sofa", ["home:evening"], "mum", n=8, template="text-thread", stage="phone",
          after={"beat": "mst-7-form", "seasons": [1, 1]}, size="small",
          setup=["A new season. Mum: {if ended(arc-mums-season-ticket:she-gave-it-up)}\"Listening on the radio. You were good. x\"{/if}{if !ended(arc-mums-season-ticket:she-gave-it-up)}\"Row G is BACK. {fan.short} has a new flask. x\"{/if}"],
          choices=[C("heart", "Send a heart.", "kind", [O("She sends eleven back.", npc=[("mum", 3)])]),
                   C("ring", "Ring her.", "kind", [O("She talks about Row G for half an hour. You don't mind at all.", npc=[("mum", 4)])])]),
    ],
    epilogue=("mst-8-new", (5, 8)),
    promises={"p-mst-lift": P("p-mst-lift", "mum", "Drive Mum to the last game yourself",
                              {"beat": "mst-6-last"}, {"beat": "mst-6-last", "ends": ["pick"]}, "The last day",
                              O("You said you'd take her yourself, and you did.", npc=[("mum", 6, 4)]),
                              O("You said you'd drive her. You sent her a taxi, and it was late.", npc=[("mum", -8, -4, 3)], mem=[("mum", "sent-me-a-taxi", 3)]))},
))

# ════════════════════════════════════════════════════════════════════════════
# 12. THE ANNIVERSARY SEASON (legendary): the club's 125th year.
# ════════════════════════════════════════════════════════════════════════════
CAST = [{"slot": "legend", "pick": "legend"}, {"slot": "chairman", "pick": "chairman"}, {"slot": "kitman", "pick": "kitman"}]
STORIES.append(story(
    "the-anniversary-season.json", "arc-the-anniversary-season", "The anniversary season", "legend",
    "The club's 125th season. {legend.name} is back for the opening day in the old kit. The chairman wants a speech at the anniversary dinner, the kit man has the replica shirts for the last day, and the whole town wants a present.",
    "big", ["legend", "chairman", "kitman"], ["history", "pride", "hope"],
    {"chance": 0.3, "careers": 0.03, "tier": "legendary", "stage": "established", "when": ["phase:opening-day", "seasonsAtClub>=3"]},
    {"kind": "big-day"},
    CAST, {"said": "none", "speech": "none", "kit": "none"},
    [("the-125th-title", "The 125th", "A trophy in the 125th season. Your name is the last one on the anniversary board, in gold, under a hundred and twenty-four years of other names."),
     ("the-shirt-in-the-case", "The shirt in the case", "No trophy, but your last-day shirt from the 125th season is in the museum case, next to {legend.short}'s from the old days."),
     ("the-hard-birthday", "A hard birthday", "The 125th season went down. {legend.short} came to the dressing room after and said the club had been down before. It had. It came back.")],
    [
        B("an-1-tunnel", "A hundred and twenty-five", "The legend in the tunnel", "stadium:tunnel", ["walkout"], "legend", n=1, rarity="common", cutscene="cs-tunnel",
          setup=["The opening day of the club's 125th season. In the tunnel, in the old heavy kit with the laces at the neck, is {legend.name}."],
          talk={"start": "l1", "nodes": {
              "l1": N("legend", ["\"A hundred and twenty-five years. Everyone wants a trophy for its birthday. I want you to enjoy it. Can you do both?\""], [
                  R("both", "\"Both.\"", "confident", end="both"),
                  R("honour", "\"It's an honour to be here for it.\"", "humble", end="honour"),
                  R("just", "\"It's just another season.\"", "cold", end="just")])},
              "ends": {
                  "both": [O("He shakes your hand, slow, the old way, looking you in the eye.", fx={"fans": 4}, npc=[("legend", 6, 4)], arc={"set": {"said": "both"}}, cs="cs-legend-handshake")],
                  "honour": [O("\"It is,\" he says. \"Don't forget it in February.\"", npc=[("legend", 4, 4)], arc={"set": {"said": "honour"}}, cs="cs-handshake")],
                  "just": [O("\"It isn't,\" he says, and walks out ahead of you to the noise.", npc=[("legend", -4, -2)], arc={"set": {"said": "just"}}, cs="cs-tunnel")]}}),
        B("an-2-ask", "The speech", "The chairman needs a speaker", "club:boardroom", ["arrive:training"], "chairman", n=2,
          after=AFTER1("an-1-tunnel", (2, 6)), requires=ph("autumn"),
          setup=["Autumn. You're {season.position}. The boardroom walls are covered in old photos for the anniversary. The chairman wants a player to speak at the dinner in December."],
          talk={"start": "c1", "nodes": {
              "c1": N("chairman", ["\"Five minutes. Three hundred people. The legends' table at the front. Will you do it?\""], [
                  R("yes", "\"I'll do the speech.\"", "brave", end="yes", promise="p-an-speech"),
                  R("capt", "\"Ask the captain. It's his job.\"", "humble", end="capt")])},
              "ends": {
                  "yes": [O("He gives you a folder of the club's history. It's very heavy.", npc=[("chairman", 4, 4), ("legend", 2)], arc={"set": {"speech": "yes"}}, cs="cs-hand-over")],
                  "capt": [O("\"He said ask you,\" says the chairman, unhappily.", npc=[("chairman", -2)], arc={"set": {"speech": "no"}}, cs="cs-drive-past")]}}),
        B("an-3-dinner", "The anniversary dinner", "The 125th dinner", "town:hotel", ["home:evening"], "legend", n=3, screen="dial",
          after=AFTER1("an-1-tunnel", (3, 8)), requires=ph("christmas"),
          setup=["December. The hotel ballroom, three hundred people, the old players at the front table. You're {season.position}."],
          talk={"start": "s1", "nodes": {
              "s1": N("legend", ["{if arc.speech=='yes'}The chairman taps a glass and says your name. You stand up with your folder.{/if}{if !arc.speech=='yes'}The captain speaks. Then the chairman says, \"And a few words from…\" and looks at you.{/if}"], [
                  R("humble", "\"We're just looking after it for the next lot.\"", "humble", end="humble"),
                  R("calm", "Read three names from the first team sheet, 125 years ago.", "calm", end="calm"),
                  R("confident", "\"We'll give this club a present it remembers.\"", "confident", end="confident"),
                  R("fiery", "\"125 years, and we're {season.position}. Not good enough.\"", "fiery", end="fiery")], screen="dial")},
              "ends": {
                  "humble": [O("The old players at the front table bang it with their fists. {legend.short} nods once.", fx={"fans": 6}, npc=[("legend", 6, 6)], mem=[("legend", "looked-after-it-for-the-next-lot", 3)], arc={"set": {"speech": "done"}}, cs="cs-handshake")],
                  "calm": [O("Nobody in the room knew the names. Now three hundred people do. A great-granddaughter of one of them comes to find you after.", fx={"fans": 7, "reputation": 3}, npc=[("legend", 6, 6)], mem=[("legend", "read-the-first-names", 3)], arc={"set": {"speech": "done"}}, cs="cs-quiet-moment")],
                  "confident": [O("The room goes up. The chairman writes 'PRESENT' on his napkin and circles it.", fx={"fans": 5, "fame": 3}, npc=[("chairman", 4), ("legend", 3)], arc={"set": {"speech": "done"}}, cs="cs-handshake")],
                  "fiery": [O("Silence, then a slow clap from the old players' table. The lads at your table look at their plates.", fx={"fans": 3, "team": -3}, npc=[("legend", 4, 6)], arc={"set": {"speech": "done"}}, cs="cs-drive-past")]}}),
        B("an-cs-shirts", "The old shirts", "The replica shirts", "club:kit-room", ["arrive:training"], "kitman",
          after=AFTER1("an-1-tunnel", (5, 10)), requires=ph("january"), cutscene="cs-kit-room", size="small",
          setup=["January. {kitman.name} has the shirts for the last day on the kit room table: the heavy old kit, laces at the neck, numbers sewn on by hand."],
          choices=[C("on", "Carry on.", "calm", [O("He holds yours up. Your number, his stitching. \"Took me all of Christmas,\" he says.", npc=[("kitman", 3)], arc={"set": {"kit": "seen"}})])]),
        B("an-4-runin", "The legend at training", "The legend watches training", "training:pitch", ["arrive:training"], "legend", n=4,
          after=AFTER1("an-1-tunnel", (6, 12)), requires=ph("run-in") + ["!phase:last-day"],
          setup=["{season.gamesLeft} to go. You're {season.position}. {legend.short} is leaning on the fence at training, in his coat.",
                 "{if topOfLeague || inPromotion}\"Win it for the old lot,\" he says.{/if}{if inDropZone}\"Keep us up. That's a present too.\"{/if}{if !topOfLeague && !inPromotion && !inDropZone}\"Finish strong. They remember how a season ends.\"{/if}"],
          talk={"start": "l1", "nodes": {
              "l1": N("legend", ["\"What do you need from me?\""], [
                  R("talk", "\"Talk to the lads before Saturday.\"", "humble", end="talk"),
                  R("watch", "\"Just be there.\"", "kind", end="watch")])},
              "ends": {
                  "talk": [O("He talks to the squad for two minutes about the year the floodlights failed. Nobody moves.", fx={"team": 6}, npc=[("legend", 4, 4)], cs="cs-dressing-room")],
                  "watch": [O("\"I'm always there,\" he says. He is. Row A, by the halfway line.", npc=[("legend", 4)], cs="cs-handshake")]}}),
        B("an-5-last", "The old kit", "The last day, in the old kit", "stadium:tunnel", ["walkout"], "legend", n=5,
          after=AFTER1("an-1-tunnel", (8, 14)), requires=ph("last-day"), cutscene="cs-tunnel",
          setup=["The last day of the 125th season. You walk out in the heavy old kit. You're {season.position}."],
          choices=[
              C("lace", "Do the laces at your neck the way he showed you.", "humble", [O("{legend.short} sees it from Row A and stands up.", fx={"fans": 4}, npc=[("legend", 4)], cs="cs-handshake")]),
              C("crowd", "Lift the old shirt to the crowd.", "confident", [O("Twenty thousand people in the old colours make a noise that's a hundred and twenty-five years deep.", fx={"fans": 5, "fame": 2}, cs="cs-tunnel")])]),
        B("an-6-end", "The present", "What the 125th season gave", "stadium:pitch", ["season-end"], "legend", n=6,
          after=AFTER1("an-1-tunnel", (4, 6)), size="big",
          setup=["The 125th season is over. You finished {season.position}. {legend.short} is waiting for you by the dressing-room door."],
          choices=[
              C("go", "Go to him.", "kind", [
                  O("Top. A trophy for the birthday. He walks you out to the pitch to the anniversary board, where your name goes up last, in gold.", iff="topOfLeague || inPromotion",
                    fx={"fans": 10, "fame": 6, "boss": 4}, npc=[("legend", 12, 10)], mem=[("legend", "won-it-in-the-125th", 3)], arc={"end": "the-125th-title"}, unlock="museum-case", book=tag("the-125th-season", "a125", "Won something in the club's 125th season; your name went up last on the anniversary board."), cs="cs-trophy-parade"),
                  O("Down, in the 125th season. He puts his hand on your shoulder in the doorway. \"We've been down before. We came back.\"", iff="inDropZone",
                    fx={"fans": -4, "team": 3}, npc=[("legend", 6, 4)], mem=[("legend", "stood-with-me-going-down", 3)], arc={"end": "the-hard-birthday"}, cs="cs-quiet-moment"),
                  O("No trophy. He asks for your shirt, the old heavy one. It goes in the museum case, next to his.",
                    fx={"fans": 6}, npc=[("legend", 8, 6)], mem=[("legend", "my-shirt-next-to-his", 3)], arc={"end": "the-shirt-in-the-case"}, give="item-framed-shirt", book=tag("shirt-in-the-125th-case", "a12s", "Your shirt from the 125th season is in the museum case next to the legend's."), cs="cs-hand-over")]),
              C("crowd", "Go back out to the fans first.", "brave", [
                  O("A trophy for the birthday. You carry it to Row A before anyone else. {legend.short} holds it like a baby.", iff="topOfLeague || inPromotion",
                    fx={"fans": 12, "fame": 5}, npc=[("legend", 10, 8)], mem=[("legend", "won-it-in-the-125th", 3)], arc={"end": "the-125th-title"}, unlock="museum-case", cs="cs-trophy-parade"),
                  O("Down. The fans stay anyway, singing the old song. {legend.short} sings it too, every word.", iff="inDropZone",
                    fx={"fans": 2, "team": 2}, npc=[("legend", 6, 4)], arc={"end": "the-hard-birthday"}, cs="cs-quiet-moment"),
                  O("You throw nothing. You wave the old shirt. Later {legend.short} asks for it for the case.",
                    fx={"fans": 6}, npc=[("legend", 6, 4)], arc={"end": "the-shirt-in-the-case"}, give="item-framed-shirt", cs="cs-hand-over")])]),
        B("an-7-case", "A season on", "The museum case", "club:boardroom", ["arrive:training"], "legend", n=7,
          after={"beat": "an-6-end", "seasons": [1, 1]}, size="small",
          setup=["The 126th season. The anniversary board is in reception now. {if ended(arc-the-anniversary-season:the-125th-title)}Your name is the last one in gold.{/if}{if ended(arc-the-anniversary-season:the-shirt-in-the-case)}Your old shirt is in the case.{/if}{if ended(arc-the-anniversary-season:the-hard-birthday)}Someone has written UNDER CONSTRUCTION on a sticky note.{/if}"],
          choices=[C("touch", "Touch the glass on the way past.", "humble", [O("It becomes a habit. The young lads copy you.", fx={"team": 2}, npc=[("legend", 2)])]),
                   C("walk", "Walk on. New season.", "calm", [O("{legend.short} would say the same.", npc=[("legend", 1)])])]),
    ],
    epilogue=("an-7-case", (5, 8)),
    promises={"p-an-speech": P("p-an-speech", "chairman", "Give the speech at the 125th dinner",
                               {"weeks": [4, 14]}, {"beat": "an-3-dinner", "ends": ["humble", "calm", "confident", "fiery"]}, "December",
                               O("You said you'd do the speech, and you stood up and did it.", npc=[("chairman", 6, 4)]),
                               O("You said you'd do the speech. On the night, someone else did.", npc=[("chairman", -8, -6, 4)], mem=[("chairman", "dodged-the-125th-speech", 3)]))},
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
    # Its words are older than the 25 Dec 2026 rewrite: it would put the old stories back. It needs --apply to write.
    if "--apply" not in sys.argv: sys.exit("Nothing written. The story files are right and this script is old; --apply would overwrite them.")
    names = [x for x in sys.argv[1:] if x != "--apply"]
    write(names[0] if names else None)

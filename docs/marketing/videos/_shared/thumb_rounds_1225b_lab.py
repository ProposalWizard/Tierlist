#!/usr/bin/env python3
"""Writes each video's thumb-feed.json for the second batch of 25 Dec and the pick file, then run:
    python3 thumb_rounds_1225b.py && python3 thumb_rounds_1225b_lab.py && python3 thumb_feed_lab.py thumb-feed-tabs-1225b.json
Research: thumb_research_1225b.py (free YouTube search, no subscriber counts). Counts are by hand from the sheets."""
import json, os
import thumb_rounds_1225b as R

SRC = "free YouTube search, views and age only, no subscriber counts"
T_ = lambda t, n="": {"text": t, "note": n}
picks = {}


def tab(key, name, video, note, titles, pools, per, q, sheets, findings, brief, top3, why, weakness):
    fn, slug = R.SETS[key]
    thumbs = [{"id": i, "idea": f"{rnd}: {idea}.", "text": [{"t": words}]} for i, rnd, idea, words, _f in fn()]
    d = {"tab": name, "video": video, "slug": slug, "media": f".recordings/thumbs/{slug}/lab", "note": note, "titles": titles,
         "niche": {"pools": pools, "per_pool": per, "n": 4, "search": "raw/search.json", "query": q, "at": 3, "rows": 10,
                   "sheets": sheets, "findings": findings, "brief": brief, "date": "25 Dec", "source": SRC},
         "top3": [{"id": i, "reason": r} for i, r in top3], "thumbs": thumbs, "made_by": "_shared/thumb_rounds_1225b.py"}
    path = os.path.join(R.A.VIDEOS, slug)
    json.dump(d, open(os.path.join(path, "thumb-feed.json"), "w"), indent=1, ensure_ascii=False)
    files = [f".recordings/thumbs/{slug}/recommended/{n}_{i}.png" for n, (i, _r) in enumerate(top3, 1)]
    picks[slug] = {"pick": files[0], "top3": files, "why": why, "weakness": weakness}
    return os.path.relpath(path, R.A.REPO)


paths = [
    tab("v78", "AI v AI football", "I Made ChatGPT Play Football Against Claude",
        "Our own robots and pitch, rendered from a copy of the match viewer. GAME 1 is a real frame of two untrained teams; every other robot picture is posed.",
        [T_("I Made ChatGPT Play Football Against Claude", "locked by Harry")],
        ["learns", "versus"], [30, 20], "ai learns to play football", {"learns": "AI learns to play / AI v AI, by views a day"},
        ["Top 30 of the new pull, counted by hand, roughly: an AI logo or name about 9, a real face about 11, a game picture about 17, a versus split about 8, four words or fewer about 24.",
         "GothamChess GPT v Claude: 4.8M. Orange half, teal half, big logos, shocked face.", "AI Warehouse, AI learns to play soccer: 9.1M. A clean 3D pitch, simple bodies, a counter."],
        ["Orange is Claude, teal is ChatGPT.", "Two or three big things, not six small robots.", "A face in the middle.", "The words never say the title again."],
        [("a07", "Game 1 against game 50,000 with big robots: the only picture that says they learned, the unusual part of the video. Weak: both halves are posed, and 50,000 must be true when posted."),
         ("a06", "The niche's biggest shape (face in the middle, one side each) with our robots. Weak: says nothing about learning."),
         ("a15", "Big eyes close up on the ball. Weak: the pose is staged and it says nothing about learning.")],
        "A before and after in one look (the AI Warehouse counter idea, 9.1M), big eyes, both AI marks.",
        "Both halves are posed, not frames from the matches. Do not post if the teams did not train 50,000 games."),
    tab("v79", "AI saves United", "I Gave Claude and ChatGPT the Man United Job",
        "No badge, no real player or manager. The table is the real bottom four at Christmas (concept.md). No result is claimed. The season is now played in our own game, not Football Manager.",
        [T_("I Gave Claude and ChatGPT the Man United Job", "the pick"), T_("Can AI Save Man United From Relegation?")],
        ["aifm", "fm"], [30, 20], "manchester united relegation", {"aifm": "AI manager and United relegation videos, by views a day"},
        ["Top 30: a real face about 27, red ground about 18, a United badge about 12, big words about 20, a table on screen 4.",
         "Man United bottom is this week's news: Sky 2.9M, Rio Presents 878K, Calzio 740K."],
        ["Harry's face, big.", "20TH or the bottom row: the fact a fan stops on.", "Both AI marks in their own colours.", "No badge, so red ground and the words carry United."],
        [("b15", "YOU'RE HIRED finishes the title, and the real bottom row says whose job. Weak: the most things on it of the three."),
         ("b03", "The real table: a fan reads it at once. Weak: smaller words at phone size."),
         ("b14", "Simplest: face, one huge number, two logos. Weak: 20TH is only true while they are 20th.")],
        "Two AIs get a job, and the row says it is Man United, 20th with 11 points: nearly all top videos on this use a face, big words and red.",
        "The row is the table at Christmas; after 27 Dec it can be out of date. Harry grins at a relegation job."),
    tab("v80", "AI football advert", "ChatGPT vs Claude: Who Makes the Better Football Advert?",
        "The footballers are our own poses in the v80 engine, neither AI's advert. HALFTURN is the made-up brand. Swap in real frames from the two adverts when they exist.",
        [T_("ChatGPT vs Claude: Who Makes the Better Football Advert?", "working title")],
        ["adverts", "versus"], [30, 20], "chatgpt vs claude advert", {"adverts": "AI adverts and animation, by views a day"},
        ["Top 30, roughly: a Claude or ChatGPT mark about 13, a real face about 12, three or two panels side by side about 9, an animated character about 14, three words or fewer about 17.",
         "Claude DID THIS?! panels: 1.2M. Prompt Potato GPT v Claude split: 1.1M."],
        ["Two sides, same pose, orange against teal.", "Ask the viewer to choose.", "No Nike anything."],
        [("c06", "The best picture: two overhead kicks, orange against teal, PICK ONE. Weak: busy, and no face."),
         ("c03", "Face, two sides, YOU PICK: the video asks for a vote. Weak: the players stand still."),
         ("c07", "Face off in one scene, two words. Weak: the players are small.")],
        "Two sides doing the same overhead kick is the versus split of the 1.1M Prompt Potato thumbnail, with far more action.",
        "The art is ours, not either advert. A viewer could take it for theirs: swap real frames in before posting."),
    tab("v66", "Episode 1", "I'm Making My Own Football Game (I Can't Code)",
        "Three kinds of art: real frames of the game from July (the old version, run again on 25 Dec), real frames of the game today, and our 3D man from the v64 test render (crowd and pitch), which is not a game screenshot.",
        [T_("I'm Making My Own Football Game (I Can't Code)")],
        ["devlog", "ai_games"], [30, 20], "i'm making my own football game", {"devlog": "Football game devlogs and vibe coding, by views a day"},
        ["Top 30, roughly: an AI mark about 17, a real face about 13, a game picture about 24, before / after or day counters 5, three words or fewer about 18.",
         "Claude-built game shots run 1M to 1.3M; a football devlog, 11v11 Physics, 529K."],
        ["The game full frame.", "Harry's face.", "Words the title does not already say."],
        [("d21", "The July goalkeeper was a yellow oval. Today's one dives. Both are real frames of the game, so the picture is the joke and the proof. Weak: no face, and the AI is only in the title."),
         ("d10", "IT CODES. I PLAY.: new words, the face, the AI's colour and the player. Weak: the player is a test render."),
         ("d09", "A real replay from our game. Weak: no face, and the frame is small so it is soft.")],
        "Only this one shows five months of progress in a single look, and it is funny. Before and after or day counters were 5 of the top 30 devlogs (DAY 1 / DAY 12: 306K).",
        "No face. If it loses to IT CODES. I PLAY. in Test and Compare, put Harry in the corner of the NOW half."),
    tab("v64", "AI skill move", "An AI Invented This Skill Move. I Didn't Tell the Defender.",
        "The move shown is TEST MOVE 00, not the AI's answer: redraw the frame and the ball path with the real move. Boxes marked PLACEHOLDER take real photos on filming day.",
        [T_("An AI Invented This Skill Move. I Didn't Tell the Defender.")],
        ["invent", "skill"], [30, 20], "ai invents a new skill move", {"invent": "AI invents / new skill move videos, by views a day"},
        ["Reused: the v64 saturation study (906 videos) and the Mbappé skill-explainer list.", "Skill winners: a whole body with the ball, an arrow or ball path, 0 to 3 words, bright grass.",
         "Kieran Brown's AI moves (1.2M) shows the AI's answer as a card with the move's name."],
        ["The move mid-action with the ball.", "The path in yellow.", "The defender does not know: say it in three words.", "Mikey's face once it is filmed."],
        [("e04", "The video's one idea, with room for Mikey going the wrong way. Weak: needs his photo."),
         ("e06", "Works today: the ringed man is the one who was not told. Weak: our 3D man, not real people."),
         ("e02", "Copy of the 1.2M card layout. Weak: the card needs the move's real name.")],
        "HE DOESN'T KNOW plus the move and its path is the whole video in one picture, with the space the real reaction needs.",
        "Not postable until Mikey's photo exists, and the move drawn is a test move."),
]
json.dump({"title": "Knowitball thumbnail lab: rounds of 25 Dec, part two", "out": ".recordings/thumbs/lab-1225b",
           "why": "Five long videos, 13 to 16 options each, tested at phone size among real videos of each niche.", "tabs": paths},
          open(os.path.join(R.HERE, "thumb-feed-tabs-1225b.json"), "w"), indent=1)
json.dump(picks, open(R.T + "thumbs-1225b.json", "w"), indent=1, ensure_ascii=False)
print("ok")

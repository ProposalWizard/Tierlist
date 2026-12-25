#!/usr/bin/env python3
"""Writes the lab json of the 25 Dec thumbnail rounds (four videos) from thumb_rounds_1225.py, then run:
    python3 thumb_rounds_1225_lab.py && python3 thumb_feed_lab.py thumb-feed-tabs-1225.json
Research: free YouTube search (yt_search_free.py), 25 Dec, no spend. Counts are by hand from the contact sheets."""
import json, os
import thumb_rounds_1225 as R

SRC = "free YouTube search, views and age only, no subscriber counts"


def tab(key, folder, name, video, note, titles, pools, per, search_q, sheets, findings, brief, top3):
    fn, slug, _ = R.SETS[key]
    thumbs = [{"id": i, "idea": f"{rnd}: {idea}.", "text": [{"t": words}]} for i, rnd, idea, words, _f in fn()]
    d = {"tab": name, "video": video, "slug": slug, "media": f".recordings/thumbs/{slug}/lab", "note": note, "titles": titles,
         "niche": {"pools": pools, "per_pool": per, "n": 4, "search": "raw/search.json", "query": search_q, "at": 3, "rows": 10,
                   "sheets": sheets, "findings": findings, "brief": brief, "date": "25 Dec", "source": SRC},
         "top3": [{"id": i, "reason": r} for i, r in top3], "thumbs": thumbs, "made_by": "_shared/thumb_rounds_1225.py"}
    path = os.path.join(R.VIDEOS, folder)
    os.makedirs(path, exist_ok=True)
    json.dump(d, open(os.path.join(path, "thumb-feed.json"), "w"), indent=1, ensure_ascii=False)
    return path


T = lambda t, n="": {"text": t, "note": n}
paths = [
    tab("pl", "pl-past-present-imperialism", "PL Past & Present", "Premier League Past & Present Imperialism",
        "First round. Harry's own face (real facecam stills, cut out, not altered) and our own island. Every club holds its own land, so nothing shows a result.",
        [T("Premier League PAST & PRESENT Imperialism", "Pazjor's title shape"), T("Premier League Legends vs Today: Imperialism", "")],
        ["exact", "format"], [30, 15], "premier league imperialism",
        {"exact": "Imperialism videos by views a day", "exact_views": "Imperialism videos by total views"},
        ["468 videos, median views of the 45 newest-strongest imperialism videos 874K.", "A map: 30 of the top 30.",
         "The creator's face: 23 of 30, almost always one side of the frame, mouth open or big smile.", "Arrows: 18 of 30. Four or five big lands with big badges: 13 of 30.",
         "Big words: 3 of 30 (all a team count). A league or game logo header: 3 more.", "Ground: bright sky blue in Pazjor's family (the most-viewed)."],
        ["Harry's face big on one side.", "Four big lands read on a phone; 40 small ones do not.", "PAST against NOW needs a colour change (old brown against full colour), not only words.",
         "Three words at most.", "No club bigger than another."],
        [("p10", "Past against Present reads first: brown half, colour half, same badge twice. Weak: fewer rivals look like this; the surprised face is mild."),
         ("p03", "The niche's proven layout (Pazjor, 1.18M on the PL one) with our words. Weak: the past is only in the words."),
         ("p05", "Real legend against today's stars on our island. Weak: Henry is small and tinted; Haaland and Bruno are not yet checked against FC 27 squads.")]),
    tab("ucl", "ucl-imperialism", "UCL Imperialism", "Champions League Imperialism (posts 18 Jan)",
        "First round. All 36 real league-phase clubs, or four equal ones. No winner is hinted: no crown on a club, and the cup's ribbons are made white.",
        [T("Champions League Imperialism: Last Club Standing Wins!"), T("36 Champions League Clubs, 1 Winner (Imperialism)")],
        ["ucl", "exact_views"], [23, 20], "champions league imperialism", {"ucl": "Champions League imperialism videos"},
        ["468 videos shared with the PL search; only 23 are Champions League imperialism, median 98K.", "A map: 22 of 23.", "A person's face: 11 of 23 creators.",
         "The cup: 7 of 23.", "Big words: 3 of 23.", "Rival ifTMWicR4tI (Russian): 36 badges on a map, two stars holding it, shocked host, '36 КЛУБОВ' on top."],
        ["Face on one side, map on the other.", "36 is the one number worth writing.", "Four big badges beat 36 small ones at phone size.", "Never make one club look like the winner."],
        [("u05", "Closest to the rival's 36-club shape, in English, with two stars. Weak: busy; 36 badges are dots at phone size."),
         ("u03", "Cleanest at phone size: four badges, the cup, Harry. Weak: looks like many Pazjor videos."),
         ("u16", "Night-blue ground stands out in a row of sky-blue rivals. Weak: no rival proof for dark ground.")]),
    tab("fm", "v77-gpt-vs-claude-fm27", "GPT v Claude FM27", "ChatGPT vs Claude Make Football Manager 27",
        "Layouts only for the game pictures: every PLACEHOLDER box takes a real frame after filming. No fake game screens. Models and mission may still change.",
        [T("ChatGPT vs Claude Make Football Manager 27 (Blind Tested)"), T("I Gave ChatGPT and Claude 2 Hours to Make Football Manager 27")],
        ["ai_games", "fm"], [30, 20], "chatgpt vs claude", {"ai_games": "AI-builds-a-game videos", "fm": "Football Manager and Man United relegation videos", "ai_versus_views": "AI versus AI, by total views"},
        ["536 videos. Median views: AI game videos 388K, FM / United videos 194K.", "AI games, top 30: an AI logo about 20, a game picture about 19, a real face about 14, split panels about 9.",
         "FM and United, top 30: a person's face in about 26; red is the common ground; short claims ('POINT OF NO RETURN', 'IT'S OVER').",
         "United relegation is a live news topic: 740K (Calzio), 2.1M (PedTalksSports)."],
        ["Two game pictures side by side once they exist.", "United badge tells a football fan what is at stake.", "One face, three words.", "Logos of both AIs small but clear."],
        [("f22", "Both games, both logos, Harry in the middle, and the one rule that makes it fair. No Man United: the Man United job (v79) goes out two days before with that badge, and two near-equal pictures fight each other. Weak: needs two real frames."),
         ("f15", "The video's blind test, A or B. Weak: needs two readable frames."),
         ("f20", "Usable today, no game frames: what it is in three words, both logos, a real smile. Weak: a plain ground, and it does not show a game.")]),
    tab("mb", "v56-mbappe-chop/rescue", "Mbappé chop rescue", "Why Defenders Always Fall For The Mbappé Chop (posted, 453 views)",
        "The chop happening and the man going down, from real match pictures. The broadcast pictures are soft when blown up.",
        [T("Why Defenders Always Fall For The Mbappé Chop"), T("Why Defenders Always Fall For The Mbappé Chop (It's Not What You Think)", "as posted")],
        ["skill_explain", "mbappe"], [30, 15], "mbappe chop", {"skill_explain": "Skill and dribbling explainers", "mbappe": "Mbappé videos", "fall": "Fall / ankle videos by total views"},
        ["473 videos. Median views: skill explainers 311K, Mbappé videos 126K.", "Explainers, top 30: a full body with the ball in most (about 25); words across the top common; arrows or circles about 12.",
         "A calm portrait: rare in the explainer winners.", "Every recent black-panel 'THE X / EXPLAINED' of ours got 2.0 to 2.9% (results.md)."],
        ["Show the act, not the man posing.", "Leave the black panel.", "One short line.", "Real match pictures only."],
        [("m22", "The chop mid-step, sharp, with the fall in a box. Answers 'what happens next'. Weak: Mbappé's head is out of the frame; the box is soft."),
         ("m18", "Sharpest: one real photo, both faces, four words. Weak: Konsa is crouching, not flat."),
         ("m23", "The warning makes you want the next second. Weak: no fall in the picture, and no face.")]),
]
json.dump({"title": "Knowitball thumbnail lab: rounds of 25 Dec", "out": ".recordings/thumbs/lab-1225",
           "why": "Four long videos, about 20 options each, tested at phone size among real videos of each niche.",
           "tabs": [os.path.relpath(p, R.REPO) for p in paths]},
          open(os.path.join(R.HERE, "thumb-feed-tabs-1225.json"), "w"), indent=1)
print(paths)

# FIRST STEP, before anything else (only if you are the writer of a batch, not its checker)
Run: mkdir /tmp/claude-0/s/691146089621/scratchpad/plan/claim/<yourBatchName>
If it fails because it exists, another agent has this batch: reply only "ALREADY CLAIMED" and stop.

# Job
Harry is going to go through a checklist for the football career game "Road to the Golden Ball" item by item and answer each one. For every item in your batch you prepare one card: what the problem is, what it is like NOW (with a picture), what you SUGGEST (with a picture), and one question he can answer with a tap. This is analysis and proposals only.

Work folder P = /tmp/claude-0/s/691146089621/scratchpad/plan
- P/items.json: every item (id, name, what, check, said = past team decisions, good, bad, first, picture). The texts are from about 28 Nov 2026 and may be out of date: check each against the code as it is today.
- P/now/<ID>.jpg: an existing picture, for items that have one. LOOK at it (Read tool). Many are from November and may be old, off-topic or have loud labels drawn on; replace it when a fresh one shows the problem better.
- Repo: /home/user/Tierlist (READ ONLY: do not change, commit or stash anything in it, and do not touch the database). Search the Brain first: grep brain/_index*.md for the noun, open the few notes that match; a decision already made there wins over your own idea. Other sources: STAR_ROADMAP.md, SESSION_LOG.md (grep only, it is huge), docs/everything-left/analysis/bugs.json and freshness.json.
- The game runs at http://localhost:3111 (shared, already started; never start, stop or restart a server; if it is down, wait 60 s, it restarts itself). Picture kit: `NO_PROXY=localhost timeout 170 node P/kit.mjs <yourBatchName> [--pc] [--fresh] "cmd" "cmd" ...` Commands are listed at the top of kit.mjs. Shots clear the "3D is running slowly" notice and the admin tab by themselves (KEEP_NOTICE=1 keeps them). It queues so only 5 browsers run at once (memory is tight: always use kit.mjs or a copy that keeps its lock); run ONE at a time, never two in parallel.
  - Ready careers: `save saves/arsenal.json` (fresh Premier League career, everything open), nonleague, championship, legend. Then `goto /star-dev`, `wait 4000`: this lands on Home. With no save (--fresh) you get the opening and a new career (about 10 s in the opening, "Tap to start"). In the trial there is a tester skip panel. More save builders are in scripts/star-sandbox/. You can edit a save's JSON with a script in P/tmp/<batch>/ to reach a state.
  - Single features have test pages: ls /home/user/Tierlist/app | grep dev (for example /star-gallery-dev for chances, /star-weather-dev, /star-aerials-dev, /star-dribble-dev, /star-shootout-dev, /star-loading-dev, /star-goal-clips-dev, /star-stories-dev). First visit to a page can take 30 to 60 s to compile; "goto" waits.
  - Hide developer furniture before a shot: `css nextjs-portal,[data-admin-play]{display:none!important}` and the thin side tab if it shows.

# Pictures (this is what Harry judges by)
- NOW: P/now/<ID>.jpg, phone size, of the exact screen or moment. If the thing cannot be photographed (a rule, a save check), make a simple drawn diagram as an html file in P/tmp/<batch>/ and shoot that.
- SUGGESTED: P/fix/<ID>.jpg. Best: open the real screen and change it in the page with `js`/`jsf` (edit words, move, hide, add an element in the game's own style) so it looks like the finished game. Second best: a clean drawn mock or simple diagram (390x844, big readable text, dark game look, max about 40 words). For match moments, draw simply over a real still.
- If your answer is "leave it as it is" or "already done", no SUGGESTED picture is needed: set fixPic null. Never invent a change just to have a picture.
- Look at every picture you made with the Read tool before you accept it. Broken, blank, loading, cropped or covered by a pop-up = redo it. No red boxes unless needed to point at something small.
- Do not spend more than about 4 tries to reach one screen. Fall back to a diagram and say so.

# Honesty
Say what is true today. "sure" is one of: seen (you watched it on screen), measured (you ran something that counted), reasoned (from reading only). If the item is stale, already done or already decided, say that plainly: verdict "done". If you confirm a bug say exactly what goes wrong for the player; if you could not make it happen, say so. Numbers must come from the code or a run, never made up.

# Words
Harry does not write code. Plain English, short sentences, no code words, no file names, no function names (except in "files"). No filler, no hype. The key point comes first. British spelling. Money in pounds.

# Output: write P/out/<batch>.json, a JSON array, one object per item in order:
{
 "id":"K8", "title":"short plain name (max 6 words)",
 "verdict":"fix" | "build" | "decide" | "keep" | "done" | "cut" | "later",
    // fix = something is wrong; build = something missing; decide = a taste or design call; keep = fine as is; done = already resolved; cut = remove it; later = right idea, wrong time
 "problem":"max 30 words: what is wrong or undecided, and why it matters to a player",
 "now":"max 40 words: what happens today",
 "nowPic":"now/K8.jpg" or null, "nowNote":"max 12 words: what to look at",
 "fix":"max 45 words: what you suggest, concretely",
 "fixPic":"fix/K8.jpg" or null, "fixNote":"max 12 words", "fixKind":"screen mock" | "drawing" | null,
 "plan":["2 to 4 short steps to build it"], 
 "size":"small" | "medium" | "large",   // small = one screen or one rule; medium = several screens or needs tuning; large = a whole feature
 "question":"ONE question, max 20 words, answerable by picking an option",
 "options":["2 to 4 short choices, max 8 words each, your pick first"],
 "sure":"seen" | "measured" | "reasoned", "proof":"max 25 words: how you know",
 "links":["other item ids this depends on or duplicates"], "files":["main files for whoever builds it"]
}
Validate it with python (`json.load`, every id present, every picture file exists) before you finish. Your final message: one line per item: id, verdict, and any problem getting its picture.

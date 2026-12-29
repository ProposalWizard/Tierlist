#!/usr/bin/env python3
"""Builds docs/marketing/handover/: one file per unfinished video that any AI can be given.
The words about each video live in VIDEOS below; the documents and file links are read from the repo,
so run this again after anything changes:  python3 scripts/handover/build.py"""
import pathlib, subprocess, urllib.parse

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "docs/marketing/handover"
BLOB = "https://github.com/ProposalWizard/Tierlist/blob/Harry/"
RAW = "https://raw.githubusercontent.com/ProposalWizard/Tierlist/Harry/"
HUB = "https://hub.knowitball.workers.dev/knowitball/video/"
V = "docs/marketing/videos/"
CHECKED = "29 December 2026"
BLIND = ("**Harry films this blind.** Never tell him, show him or hint at any result, score or winner, and never ask him "
         "to open a file that has one.\n\n")

VIDEOS = [
 dict(n="016", f="016-football-manager-27", t="ChatGPT vs Claude Make Football Manager 27", hub="vvpxhqemvp", due="Films Tue 29 Dec, up Wed 30 Dec",
  folder="v77-gpt-vs-claude-fm27", docs=["kit/FILM.md", "kit/START-PROMPT.md", "edit/HOW-TO-CUT.md", "kit/upload.md", "short.md", "saturation.md"],
  why="The only straight copy found was Turkish with 4,700 views; the FC 27 version of the format got 1.7 million.",
  state="Script, filming guide and teleprompter are ready. Harry films it (about 4.5 hours at the laptop), then it gets cut.",
  nxt=["Harry films, following kit/FILM.md.", "Cut it following edit/HOW-TO-CUT.md.", "Make the short from short.md.", "Titles and description from kit/upload.md; thumbnail."]),
 dict(n="015", f="015-premier-league-imperialism", t="Premier League Past & Present Imperialism", hub="v8f9r6k7ga", due="Films Wed 30 Dec, up Sat 2 Jan", blind=True,
  folder="pl-past-present-imperialism", docs=["research.md", "upload.md", "short.md"],
  why="Pazjor's Premier League Imperialism has 1.25 million views and his Past & Present World Cup one 4.5 million. Nobody keeps a past against present score.",
  state="All 40 teams were checked again and the film is being rebuilt by one of Harry's Claude chats; Harry films after that. There is no separate script: it is a live, blind reaction. Do not use the file made on 18 December.",
  nxt=["Check the newest changes in this folder on the Harry branch (the rebuild).", "Harry films one blind take on the DJI and talks when a YOUR CALL card comes up (about 50 minutes, no green screen).", "Edit, then make the short 'One civil war' AFTER he has filmed (rules in short.md).", "Titles and description from upload.md."],
  hook="Every club against its own old self. Rules by 0:15, title at 0:21, first spin 0:24, first call 0:33, first goal about 0:42. A match is on screen most of the video; a few long games, the rest about eight seconds; each club's fact under a goal; the final longest."),
 dict(n="019", f="019-football-advert", t="ChatGPT vs Claude: Who Makes the Better Football Advert?", hub="vnuqa73k2t", due="Up Tue 5 Jan",
  folder="v80-ai-football-ad", docs=["concept.md", "kit/PROMPT.md", "kit/FILM.md", "kit/upload.md", "short.md"],
  why="Nike's own AI advert is the reference. A gap, but a wildcard: nobody has proved people search for it.",
  state="Claude's advert is finished. ChatGPT's still needs Harry: download the folder (https://drive.google.com/file/d/1cHyDhrQV6kYthgw89gAG08ToB9FO0hYS/view), open it in the Codex app, paste the two messages, zip and send back.",
  nxt=["Harry makes ChatGPT's advert (15 minutes).", "Cut: six seconds of both, then each in full as Film A and Film B, half a second of near silence before each. 'Which one did ChatGPT make?'", "Short 'A or B?': sixteen seconds of each and one question, no other words."]),
 dict(n="014", f="014-champions-league-imperialism", t="Champions League Imperialism", hub="vqkjwdbhdm", due="Up Mon 18 Jan (the day before matchday 7)", blind=True,
  folder="ucl-imperialism", docs=["README.md", "upload.md", "short.md", "data/january-list.md", "video/motion-direction.md"],
  why="The Russian version of the format has 224,000 views; Pazjor's imperialism videos run past a million.",
  state="A practice version is done. It gets the new opening after the Premier League one (long 015).",
  nxt=["Finish long 015 first and reuse its opening.", "Update squads for January (data/january-list.md).", "Harry films one blind take (about 50 minutes).", "Short 'How far do they get?': the smallest club that goes on a run, cut before they meet a giant."],
  hook="36 clubs, one island, last one standing. First spin inside 30 seconds, football inside 20 seconds. A few long games, the rest over in a flash, a row of badges for a player who keeps being stolen. All 36 clubs kept, and we say so."),
 dict(n="018", f="018-man-united-job", t="I Gave Claude and ChatGPT the Man United Job", hub="v7vgd3u96v", due="No date; the story is 'bottom at Christmas', so soon",
  folder="v79-ai-saves-man-united", docs=["concept.md", "season/RULES.md", "season/PROMPT.md", "kit/FILM.md", "kit/AFTER-PROMPT.md", "kit/upload.md", "saturation.md"],
  why="Pazjor's 'save Tottenham' with five AIs got 449,000 views. Ours has a real crisis, 22 games instead of 5 and 10,000 seasons to prove who was better.",
  state="Rules are locked. Claude's plan is in and sealed. ChatGPT's plan is next.",
  nxt=["Harry: new ChatGPT chat (GPT-6.3 Astra on High), paste season/PROMPT.md, send back the whole reply and a screenshot showing the model name.", "Run the season, then he pastes the after message (kit/AFTER-PROMPT.md).", "Film using kit/FILM.md.", "Short 'The first signing': each AI gets £60 million and picks one man; ends on 'Who's your first signing?'"],
  hook="Open on the real Christmas table, camera drops to the bottom row: 'Man United are bottom. Their mission? Keep them up.' Then the number to beat: do nothing and they stay up 59 times in 100."),
 dict(n="021", f="021-devlogs", t="I'm Making My Own Football Game (I Can't Code)", hub="vfrb2cscz7", due="On hold since 25 Dec",
  folder="v81-devlog-shorts", docs=["script.md", "next-ten.md", "kit/next-ten.md", "kit/when-recordings-arrive.md", "kit/upload.md"],
  why="A devlog shows a past build as the game right now.",
  state="ON HOLD: do not film or post from the old script. The plan is now about ten devlogs up to the closed beta, and the shorts follow the episode whose build they show.",
  nxt=["Ask Harry which build the first devlog shows before writing anything."]),
 dict(n="002", f="002-born-as-ronaldo", t="What If You Were Born as Cristiano Ronaldo", hub="vvdfqgvgk2", due="Was planned for 9 Dec; not posted",
  folder="v42-born-ronaldo", docs=["script-v2.md", "research.md", "gap-research.md", "thumbnail-research.md"],
  why="'Born as' long-form life story, drawn by code.",
  state="Being made. Harry was reviewing a cut on Frame.io.",
  nxt=["Ask Harry what his last review said; the newest cut is on Frame.io.", "Rules for the series: .claude/skills/born-as-video/SKILL.md."]),
]

SHORTS_DOCS = ["docs/marketing/plans/shorts-for-the-long-videos.md", "tools/shorts3d/README.md", ".claude/skills/viral-ai-short/SKILL.md",
               ".claude/skills/youtube-upload-copy/SKILL.md", ".claude/skills/short-cover/SKILL.md", ".claude/skills/content-hub/SKILL.md"]

def tracked(path):
    return [p for p in subprocess.check_output(["git", "-C", str(ROOT), "ls-files", path], text=True).splitlines() if p]

def link(p, base=BLOB):
    return base + urllib.parse.quote(p)

def doc(rel):
    p = ROOT / rel
    if not p.exists():
        return ""
    return f"\n\n---\n\n## The file `{rel}`\n\nLink: {link(rel)}\n\n{p.read_text().strip()}\n"

def files(folder):
    rows = tracked(folder)
    return "\n".join(f"- [{r[len(folder)+1:]}]({link(r)})" for r in rows)

def brief(v):
    base = V + v["folder"]
    s = f"# Long {v['n']}: {v['t']}\n\nHand-over for another AI. Read [START]({link('docs/marketing/handover/START.md')}) first. Written {CHECKED}.\n\n"
    if v.get("blind"):
        s += BLIND
    s += f"- **When:** {v['due']}\n- **Hub page** (Harry's sign-in needed): {HUB}{v['hub']}\n- **Folder:** `{base}` on branch `Harry`\n\n"
    s += f"## Why this video\n{v['why']}\n\nResearch is as dated in the files below. It was not checked again on {CHECKED}: before filming, search YouTube for new copies of the idea.\n\n"
    if v.get("hook"):
        s += f"## How it opens\n{v['hook']}\n\n"
    s += f"## Where it stands\n{v['state']}\n\n## Next steps\n" + "".join(f"{i}. {x}\n" for i, x in enumerate(v["nxt"], 1))
    s += f"\n## Every file\n{files(base)}\n"
    s += "".join(doc(f"{base}/{d}") for d in v["docs"])
    return s

START = f"""# Start here: taking over Harry's Knowitball videos

Written {CHECKED} so another AI (Claude, ChatGPT, Codex) can carry on. Give your AI this link:
{RAW}docs/marketing/handover/START.md

## Which AI can do what
- **A plain chat (ChatGPT, Claude):** read a video's file below, then plan, script, write titles and captions.
- **A coding agent (Claude Code, Codex):** clone https://github.com/ProposalWizard/Tierlist, use branch `Harry`, and it can also build the videos, which are made by code.

## Rules (follow all of them)
1. Harry does not write code. Plain English, short sentences. Say exactly what he has to do by hand, one step at a time.
2. Nothing is posted anywhere without Harry's yes to that exact post. One yes per post.
3. Save work on the branch `Harry` only. `main` is the live website: only when Harry says push.
4. This repository is public. Never put keys, passwords, private numbers or private files in it.
5. Imperialism videos are filmed blind: never tell or show Harry a result.
6. A small ask is built small. Show pictures as you go. Say what you have not checked.
7. Harry's voice recordings never go into git.

## The videos still to make (long, YouTube), soonest first
| No. | Video | When | File |
|---|---|---|---|
""" + "".join(f"| {v['n']} | {v['t']} | {v['due']} | [open]({link('docs/marketing/handover/' + v['f'] + '.md')}) |\n" for v in VIDEOS) + f"""
Long 017 (ChatGPT vs Claude football) and long 008 (Bellingham) are being finished by Harry's other Claude chat; their notes are on their hub pages.

## Shorts and statics
[Shorts hand-over]({link('docs/marketing/handover/shorts.md')}) · [The website: what is left to build]({link('docs/marketing/handover/hub.md')})

## The hub (the one place for every video)
https://hub.knowitball.workers.dev — plan, edits with notes, ready to upload, calendar, posting, numbers. It runs on Harry's own Cloudflare; its code is in `hub/`.
An AI joins it as a connector (instructions: `hub/docs/CONNECTOR.md`); Harry makes the sign-in on the site. Without that, ask him to paste what you need.

## Tools the videos are made with
- Video, 3D and drawing code: inside each video's folder (Node, Playwright, ffmpeg).
- Voice: ElevenLabs (`ELEVENLABS_API_KEY` in the environment; never write its value down).
- How we name files and Frame.io: `docs/marketing/videos/NAMING.md`, `docs/marketing/videos/FRAMEIO_LAYOUT.md`.
- Editing style: `docs/marketing/knowitball-editing-style.md`. Per-job instructions: `.claude/skills/*/SKILL.md` (worth reading even if you are not Claude).
"""

SHORTS = f"""# Shorts hand-over

Read [START]({link('docs/marketing/handover/START.md')}) first. Written {CHECKED}.

- Finished 3D shorts (36 films made 25 Dec) are kept in Harry's Cloudflare storage; they are not in the hub yet.
- Shorts keep the stock ElevenLabs narrator unless Harry says otherwise. Every short needs a cover and a "follow for more".
- Cover: plain background, 2 to 6 big words, whole faces, never the result.
- In YouTube Studio set "Related video" to the long film by hand.
""" + "".join(doc(p) for p in SHORTS_DOCS)

HUBWORK = f"""# The hub (the website itself): what is left to build

Read [START]({link('docs/marketing/handover/START.md')}) first. Written {CHECKED}. Code is in `hub/` on branch `Harry`.
Read `hub/docs/start-here.md`, `BUILDING.md`, `TRAPS.md` and `.claude/skills/ui-house-style/SKILL.md` before changing anything.

## Harry's open asks, most wanted first
1. Put the 36 finished 3D shorts in the hub on Edits (Cloudflare bucket `kib-marketing`, folder `shorts3d-farm/out/`, read only; hub short number = 165 + episode).
2. Facebook: a NEW Page called Knowitball (never touch or automate the 7.2K personal profile). Guide him one step at a time; Meta keys are added on the site under Settings, App keys.
3. Plan page: YouTube clearly apart from short form (`FORMATS` in `hub/shared/lists.ts`), a picture on every video made or not; show him looks as pictures first.
4. Grok bot plugged in (a person makes its key on the site).
5. Harry's own profile proven with several accounts per platform; nothing crosses between profiles.

## Before and after a change
- Type checks: `npx tsc -p tsconfig.worker.json --noEmit` and `npx tsc -p tsconfig.json --noEmit`. Tests: `npx vitest run` (about 1,900).
- Practice copy: `node scripts/dev.mjs --data noon --pretend`.
- Real site: `node scripts/deploy.mjs --quick` with Harry's Cloudflare access. Not while a post is getting ready.
- Storage steps in `hub/worker/core/schema.ts` that are live never change; add new ones at the end.
"""

OUT.mkdir(parents=True, exist_ok=True)
(OUT / "hub.md").write_text(HUBWORK)
(OUT / "START.md").write_text(START)
(OUT / "shorts.md").write_text(SHORTS)
for v in VIDEOS:
    (OUT / f"{v['f']}.md").write_text(brief(v))
for p in sorted(OUT.glob("*.md")):
    print(f"{p.name}: {len(p.read_text()):,} letters")

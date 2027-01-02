# Knowitball Gaming: a chat of its own

1. **For:** Harry's new gaming chat. From: the chat "YouTube videos + uploads".
2. **The goal, in Harry's words (2 Jan 2027):** "splitting off a chat for the gaming videos that does EXACTLY what this chat does but just focused on that", with this chat's and the shorts + statics chat's context, "cos we are gonna be doing a deep research and plan into the road to golden ball devlogs and system".

## Where it stands
| What | State |
|---|---|
| Channel plan (3 series, 12 videos, first numbers) | ✓ written, Harry asked for it: hub page `d4883k52tb`. The split and launch order are not finally approved |
| The channel itself | ✗ Harry makes it: "Knowitball Gaming", @KnowitballGaming looked free on 2 Jan |
| FM27, ChatGPT v Claude (v77, long 016) | script, filming guide, scoreboard and edit kit ✓. Filming ✗. Harry may already have some |
| Football advert, ChatGPT v Claude (v80, long 019, Tue 12 Jan) | Claude's advert and kit ✓. Needs Harry's Codex advert |
| The Man United job (v79, long 018) | season engine and Claude's plan ✓. Needs ChatGPT's answer |
| Devlogs (v66, v81) | rules, ten episodes proposed, old builds run ✓. No script approved |
| Play our game, Roblox | ideas only |

## Decisions already made
- Devlogs: a past build shown as the game right now, built beside the viewer, about ten episodes to today's game and the closed beta. No then/now, no dates, no who-we-are (RUL-KIB-022, `docs/marketing/videos/DEVLOG-SERIES.md`).
- "those devlog shorts look nothing like the game": the game on screen must be the real build, run.
- Devlogs are full videos and shorts, made "in cohesion with the full knowitball repo and patch notes".
- "don't use higgsfeild for any videos". No paid spend without asking. Usage is paid per use: be economical.
- Voice: Harry's clone by default, his real voice only where he is on camera (RUL-KIB-023). His voice files never go in git.
- FM27: both AIs on High. Say "points", never "lights". Claude orange #D97757, ChatGPT teal #10A37F. Logo option D only (RUL-KIB-012).
- ChatGPT's work must really come from ChatGPT. No builder writes either AI's entry. Don't say which advert is whose before the reveal.
- Captions on long videos: short phrases, Montserrat, sentence case, key words bold. Never big yellow capitals ("horrible captions, horrible").
- Player actions always show the full body. Music and sound are in. Moving pictures, not stills with zooms.
- No remakes of other people's titles: take the angle nobody covered.

## What Harry has liked, and why it works
- Thumbnails: white background, ONE huge face left, one short line, one question in a red box; plain and big. Words must not repeat the title. Nothing busy (2 Jan: "a bit too busy"). `.claude/skills/thumbnail-lab/praise-log.md`.
- Titles: short, a name people search, a question left open. First words of the film match the title.
- Films: about 4 minutes for explainers, a real quote in the first 10 seconds, before and after, three follow pushes, room for an end screen in the last 10 seconds.
- He wants speed, plain English, pictures before claims, one decision at a time.

## Open questions (my answer first)
1. Which devlog is first? Episode 1 as in DEVLOG-SERIES, but check it against what works now: Gaffer's devlogs (86k and 56k) are the closest match.
2. Three a week or more? Three, until one recording session gives several videos.
3. Who makes gaming shorts? This new chat, cut from its own long videos.

## Next steps
1. Read: this file, the hub page, DEVLOG-SERIES, DEVLOG-BUILDS, DEVLOG-EPISODES (facts only), and v77, v79, v80 `kit/FILM.md`. Then the praise logs of `knowitball-explainer`, `thumbnail-lab`, `youtube-upload-copy`, `content-hub`.
2. Read the newest parts of both older chats (`list_events`) where a decision is missing here.
3. Deep research: game devlogs that took off (Dani, Gaffer, Juniper Dev, solo football games): hook, length, pace, how a fix is shown, how often, how they lead to a beta.
4. From that, propose the Road to the Golden Ball system: the story over ten episodes, one page per episode (hook, build, what breaks, what we fix, what is left over, short), how a build becomes footage in under an hour, and how each leads to the closed beta.
5. Bring Harry ONE page with a recommendation. No filming or building before he says yes.

## Where things are
- Branch Harry. `docs/marketing/videos/` (v66, v77, v79, v80, v81), `v77/edit/HOW-TO-CUT.md`, `roblox/grass-cutter/`, `docs/marketing/videos/_shared/`.
- Old builds: run from git history, see DEVLOG-BUILDS. Fetch single commits by name; the clone is shallow.
- Videos and recordings are NOT in git. They are in the hub, Drive and Frame.io.
- Hub: skill `content-hub`. YouTube search: `docs/marketing/videos/_shared/yt_search_free.py`.

## Watch out for
- The repository is public: no keys, voice files, client names or private plans in it.
- Nothing goes out without Harry's yes to that exact post. Deploy only when he says push.
- Never edit `lib/star/canvasEngine.ts` or `components/star/CanvasMatch.tsx`.
- Off for players today, never say live: shot power, keeper catches, match flow, team-mates running on before a shot.
- Football videos (United, Imperialism, skills, match films) stay with "YouTube videos + uploads"; football shorts and statics with "Shorts, cartoon + statics". Tell them before touching a post of theirs.

## Still running
Nothing for this channel.

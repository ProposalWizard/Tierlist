# Start here: taking over Harry's Knowitball videos

Written 29 December 2026 so another AI (Claude, ChatGPT, Codex) can carry on. Give your AI this link:
https://raw.githubusercontent.com/ProposalWizard/Tierlist/Harry/docs/marketing/handover/START.md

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
| 016 | ChatGPT vs Claude Make Football Manager 27 | Films Tue 29 Dec, up Wed 30 Dec | [open](https://github.com/ProposalWizard/Tierlist/blob/Harry/docs/marketing/handover/016-football-manager-27.md) |
| 015 | Premier League Past & Present Imperialism | Films Wed 30 Dec, up Sat 2 Jan | [open](https://github.com/ProposalWizard/Tierlist/blob/Harry/docs/marketing/handover/015-premier-league-imperialism.md) |
| 019 | ChatGPT vs Claude: Who Makes the Better Football Advert? | Up Tue 5 Jan | [open](https://github.com/ProposalWizard/Tierlist/blob/Harry/docs/marketing/handover/019-football-advert.md) |
| 014 | Champions League Imperialism | Up Mon 18 Jan (the day before matchday 7) | [open](https://github.com/ProposalWizard/Tierlist/blob/Harry/docs/marketing/handover/014-champions-league-imperialism.md) |
| 018 | I Gave Claude and ChatGPT the Man United Job | No date; the story is 'bottom at Christmas', so soon | [open](https://github.com/ProposalWizard/Tierlist/blob/Harry/docs/marketing/handover/018-man-united-job.md) |
| 021 | I'm Making My Own Football Game (I Can't Code) | On hold since 25 Dec | [open](https://github.com/ProposalWizard/Tierlist/blob/Harry/docs/marketing/handover/021-devlogs.md) |
| 002 | What If You Were Born as Cristiano Ronaldo | Was planned for 9 Dec; not posted | [open](https://github.com/ProposalWizard/Tierlist/blob/Harry/docs/marketing/handover/002-born-as-ronaldo.md) |

Long 017 (ChatGPT vs Claude football) and long 008 (Bellingham) are being finished by Harry's other Claude chat; their notes are on their hub pages.

## Shorts and statics
[Shorts hand-over](https://github.com/ProposalWizard/Tierlist/blob/Harry/docs/marketing/handover/shorts.md) · [The website: what is left to build](https://github.com/ProposalWizard/Tierlist/blob/Harry/docs/marketing/handover/hub.md)

## The hub (the one place for every video)
https://hub.knowitball.workers.dev — plan, edits with notes, ready to upload, calendar, posting, numbers. It runs on Harry's own Cloudflare; its code is in `hub/`.
An AI joins it as a connector (instructions: `hub/docs/CONNECTOR.md`); Harry makes the sign-in on the site. Without that, ask him to paste what you need.

## Tools the videos are made with
- Video, 3D and drawing code: inside each video's folder (Node, Playwright, ffmpeg).
- Voice: ElevenLabs (`ELEVENLABS_API_KEY` in the environment; never write its value down).
- How we name files and Frame.io: `docs/marketing/videos/NAMING.md`, `docs/marketing/videos/FRAMEIO_LAYOUT.md`.
- Editing style: `docs/marketing/knowitball-editing-style.md`. Per-job instructions: `.claude/skills/*/SKILL.md` (worth reading even if you are not Claude).

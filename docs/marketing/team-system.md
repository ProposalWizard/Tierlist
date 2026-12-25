# Knowitball content and team system (Harry, 11 Dec 2026)

> **Claude does NOTHING with Slack or Notion for now (Harry, 11 Dec 2026: "DO NOTHING WITH SLACK/NOTION FROM CLAUDE - right now it is linked elsewhere").** Frame.io only. The Slack/Notion steps below wait for Harry.

Harry: "notion, slack, frame + one more medium for saving any videos we want to make is the content and organisation system we need."
Goal to 1 Jan 2027: schedule as much as possible (one reel a day at least), then focus on the game and only react for content.

## The four tools, one job each
| Tool | Its one job | What lives there |
|---|---|---|
| **Frame.io** | Every cut we make, and every note on it | Harry's Account > Harry + other clients > Knowitball > `<Week>/<NNN Name>/` Long, Short, Thumbnails. Versions stack. Harry's notes are comments. |
| **The content hub** (since 25 Dec 2026, instead of Notion) | The plan, scripts, calendar, posting, numbers and the swipe file | hub.knowitball.workers.dev, for every Claude too (skill `content-hub`, FACT-KIB-024). Harry, 25 Dec: "drop notion but then rebuild all of notions capabilities in here". |
| **Slack** | Talking, plus the bot | Channels for content, game, schedule. The bot is an extra team member (plan: separate chat). |
| **Google Drive** (the 4th) | Until 25 Dec: saved videos we want to make. Now that is the hub's swipe file | What is still in the "Reference vault" folder can be saved to the swipe file by its link. |

## Frame.io rules (fixed 11 Dec, `docs/marketing/videos/_shared/frameio_kib.py`)
0. **WHERE (Harry, 11 Dec 2026: "dont ever touch 'personal' when doing knowitball stuff - obviously??").** Only Harry's Account > Harry + other clients > Knowitball. Never the Zocialgen account (that is Harry's work account) and never any "Personal" folder or project. Until 11 Dec Claude had uploaded into Zocialgen > Personal by mistake; everything was copied across and that copy deleted.
1. **Folders (Harry's own layout, seen in his Frame.io):** `<Week, e.g. December Week 2>/<NNN Name, e.g. 005 Dele Alli>/` with `Long`, `Short`, `Thumbnails` inside. `Youtube long form/` is Harry's older folder; leave it.
2. **Names:** `NNN - Title - Long|Short - vN - 16x9|9x16.mp4`. A new `vN` goes on top of the old one as a version.
3. **Thumbnails** each carry one comment, `TITLE: ...` (the title it is tested with). Reply to change it.
4. **Notes:** Harry (or anyone) comments on a cut. Claude runs `todo` to list every open comment, makes the change, re-uploads as the next version, and ticks the comment done (`done`). A ticked comment is never read again.
5. **Upload Schedule (12 Dec 2026):** Knowitball › Upload Schedule › <date>, one file per post named "HH:MM - Name - POSTED|SCHEDULED", caption as a `CAPTION:` comment (`frameio_kib.py sched`). Login from a cloud chat: see `docs/marketing/statics/SCHEDULE.md`.

## Mikey and Leo on Frame.io
- Harry invited Mikey (11 Dec). Each person's Claude chat logs in with skill `frameio-login`, then runs the same tool.
- Logging in as Harry works but every action shows as Harry. Better: each person accepts the invite and logs in as themselves (comments then show who wrote them).

## Steps, in order
1. Done: Frame.io tool, pointed at Harry's account (fixed 11 Dec).
2. Mikey: accept the invite, log in once, upload his in-progress edits with the naming above.
3. Notion: make the "Content calendar" database (needs Harry's yes on where it lives).
4. Drive: make the "Reference vault" folder, share with Mikey and Leo.
5. Slack + bot: planned in its own chat (sent 11 Dec).
6. Later: a daily job that runs `todo` and posts open notes to Slack.

## Workstream skills: one skill + one agent + one praise log each (Harry, 14 Dec 2026)
Harry: *"make an agent and skill based on the original video and whenever i have praised the output and we can update it - we shld do this for all things we are working on"*.
Rule: every marketing workstream has a skill (`.claude/skills/<name>/SKILL.md`), an agent (`.claude/agents/<name>.md`) and a praise log (`.claude/skills/<name>/praise-log.md`). Load the skill and the praise log before the work. Append Harry's praise or criticism to the praise log in the same commit as the work.

| Workstream | Skill = agent name |
|---|---|
| Explainer, short and long (Cunha formula) | `knowitball-explainer` |
| Match analysis (fast, match day) | `match-analysis-video` |
| Born as X | `born-as-video` |
| Comment follow-up (part 2 of a hit) | `comment-follow-up` |
| Football Iceberg | `football-iceberg` |
| Statics | `football-statics` |
| Short covers | `short-cover` |
| Frame.io organisation | `frameio-organise` |
| Titles, descriptions, tags, captions | `youtube-upload-copy` |
| Viral AI shorts (troll 3D, AI fables, Higgsfield) | `viral-ai-short` |
| Concepting (skill + praise log only) | `video-concepting` |
| Thumbnails / last to win | `thumbnail-lab` / `last-to-win` (owned by other chats) |
| Plan, numbers, uploads, posting and results in the content hub | `content-hub` |

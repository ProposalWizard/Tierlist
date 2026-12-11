# Slack + bot plan (Harry, 11 Dec 2026). PLAN ONLY, nothing built

Harry: "imma set up a slack with a grok bot pretty soon… basically an extra person who can do anything u need."
Part of the 4-tool system in `docs/marketing/team-system.md` (Frame.io = cuts + notes, Notion = calendar, Slack = talking + bot, Drive = reference vault).

## Answer first
- **Slack:** 6 channels, all three of you in all of them. The bot posts on its own only in `#schedule`.
- **Bot brain:** reuse what we already have (the Team room Claude bot: Brain search, £20 cap, key already on Vercel). Add Grok next to it for one job only: **"what's happening on X / in football right now"**. Grok can search X live. Claude can't.
- **Cost:** both are cheap at our use. About **£1–3 a month** each at 20–60 questions a day (reasoned, not measured). The £20 cap stays.
- **Where:** one new route on the existing Vercel app for chat. One daily job for the morning post.
- **Blocker to check first:** the Frame.io notes post needs a Frame.io login the server can keep. Today only a person's Claude chat has one.

## 1. Slack layout
| Channel | What goes there | Bot |
|---|---|---|
| `#general` | Anything; who's doing what today | answers only when @'d |
| `#content` | Talk about cuts, scripts, thumbnails | answers when @'d; Frame.io notes go here |
| `#game` | Talk about the game, bugs, builds | answers when @'d (Brain questions) |
| `#schedule` | Bot only: 08:00 UK post: tomorrow's uploads + open Frame.io notes | posts daily |
| `#ideas` | Drop any TikTok/Reel link + "save this" | saves the link to the reference vault, replies ✅ |
| `#bot` | Ask it anything, test it, see its monthly spend | answers everything, no @ needed |

- Members: Harry, Mikey, Leo in every channel. DMs to the bot work too.
- Free Slack plan is enough to start (it shows only the last 90 days of messages; that is fine because the plan lives in Notion and the cuts in Frame.io).

## 2. Grok or Claude: honest comparison
| | Grok (xAI) | Claude (what we have) |
|---|---|---|
| Live X / news search | **Yes, built in.** Best for "what's trending", "did Salah say X", video ideas from today | No live X search |
| Answers from our Brain | Same quality once we give it the notes | **Already built and tested** (`lib/teamRoom/claudeBot.ts`, cites codes) |
| Price per million words-pieces (in / out) | about $0.20 / $0.50 (Grok 4 Fast; third-party lists, xAI's own page not confirmed) | $0.10 / $0.50 (Haiku 5.5, our file) |
| Live search price | Charged extra per search; must check xAI's page | none |
| New work | New key, new spend cap, new code | Nothing new: key on Vercel, cap code done |
| Risk | Grok is looser on tone; posts from it must still sound like us | Known |

**Monthly cost at our use (reasoned):** each question = about 6,000 pieces in, 500 out (our prompt limit is 24,000 characters).
- 20 questions a day: Grok ≈ $0.85, Claude ≈ $0.50.
- 60 a day (our hard daily limit): Grok ≈ $2.60, Claude ≈ $1.50.
- X searches on top: unknown until checked; capped by the same £20.

**Recommendation:** one bot in Slack, called whatever you like ("KIB"). Behind it: Claude for Brain, Notion, Drive and Frame.io jobs; Grok only when the question needs X or today's news ("trending", "latest", "on X", or `/grok`). Same £20 cap covers both. If you want Grok for everything, that works too; it costs about 1.7× more, still under £3.

Also an option, not recommended yet: Anthropic's own "Claude in Slack" app. It is quicker to switch on, but it can't post the daily schedule or keep our £20 cap rule, and it doesn't know our Brain.

## 3. Day one: what the bot does (5 things)
1. **Answer from the Brain.** "@KIB how does the FA Cup work?" → short answer + code (e.g. FACT-…). No match = "no note yet". Uses `lib/teamRoom/brainBundle.json`, same as the Team room.
2. **Frame.io open notes, daily.** 08:00 UK in `#schedule`: every open comment (the `todo` list from `frameio_kib.py`), grouped by video, with links. Read only. It never ticks a note done.
3. **Tomorrow's upload schedule, daily.** Same 08:00 post: what posts tomorrow, on which platform. Read from the **Notion calendar** (post date), with Frame.io's `Upload Schedule` folder as the check.
4. **"Save this video".** Paste a link in `#ideas` → bot adds a row (link, who, date, your note) to a "Reference vault" sheet in the Drive folder. It saves the LINK, not the video file (other people's videos stay out of git and Frame.io; the phone upload to Drive stays as it is).
5. **Notion calendar.** "@KIB what's posting this week?" (read) and "@KIB add idea: Saka vs Rice explainer" (adds one Idea row). It never deletes or moves rows.

**Rule change needed:** RUL-TEAM-030 says a Team room bot never changes anything. Points 4 and 5 add rows. Proposed new rule: the Slack bot may only ADD rows to the reference vault sheet and the Notion calendar; it never edits, deletes, deploys or touches the repo. Needs your yes (new Brain note).

Not day one: making videos, uploading to Frame.io, ticking notes done, posting to TikTok. Those stay with a person's Claude chat.

## 4. Where it runs
- **Chat (points 1, 4, 5):** a new route `app/api/slack/events` on the existing Vercel app. Same pattern as our Discord bot (`app/api/discord/interactions`): Slack signs each message, we check it, answer.
  - Slack wants a reply within 3 seconds. The route says "got it" at once, then answers in the thread a few seconds later.
  - Live only after a push to main (Vercel deploys main only). So the bot exists after the first push you approve.
- **Daily post (points 2, 3):** a Vercel daily job (we already have 5: backup, limits, recordings). Notion part works there.
- **Frame.io part:** our tool is Python with a person's Adobe login, which runs out. Two choices: (a) get a Frame.io server login and do it on Vercel; (b) a GitHub daily job runs the Python tool with a stored login. Step 6 checks which works before building.
- No separate server. Nothing new to pay for except the AI calls.

### Settings (names only, never values)
| Name | What | Where | Who sets it |
|---|---|---|---|
| `SLACK_BOT_TOKEN` | lets the bot post | Vercel | Harry (copy from Slack app page) |
| `SLACK_SIGNING_SECRET` | proves a message came from Slack | Vercel | Harry |
| `XAI_API_KEY` | Grok | Vercel | Harry (from console.x.ai) |
| `ANTHROPIC_API_KEY` | Claude (already set) | Vercel | done |
| `NOTION_TOKEN` | Notion read/add | Vercel | Harry (Notion → integrations) |
| `NOTION_CALENDAR_ID` | which database (not secret) | Vercel | Claude, once the calendar exists |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | Drive sheet writes | Vercel | Harry (Google Cloud) or Claude with steps |
| `REFERENCE_VAULT_SHEET_ID` | which sheet (not secret) | Vercel | Claude |
| `FRAMEIO_*` (client id, secret, refresh token) | Frame.io notes | Vercel or GitHub | Harry, after step 6 |
| `CRON_SECRET` | daily job (already exists) | Vercel | done |

## 5. Steps, in order (each small)
| # | Step | Harry clicks | Claude does |
|---|---|---|---|
| 1 | Make the Slack workspace + 6 channels, invite Mikey and Leo | **yes**: slack.com → create workspace | send the channel list to paste |
| 2 | Create the Slack app "KIB" from a ready-made setup file (scopes, events, name) | **yes**: api.slack.com/apps → From manifest → paste → Install | write the manifest file |
| 3 | Copy the bot token + signing secret into Vercel | **yes** | none |
| 4 | Build the route: Brain answers in `#bot` only (Claude, existing cap). Test on a preview, then push when you say | none | build + test |
| 5 | xAI key: create, set a spend limit on xAI's side too, put in Vercel | **yes**: console.x.ai → API key; Billing → limit | add the Grok path + share the £20 cap |
| 6 | Check Frame.io server login (choice a or b above) | maybe: approve an Adobe developer app | test, report |
| 7 | Notion: calendar exists + share it with the integration | **yes**: Notion → Connections → add | read/add rows, schedule post |
| 8 | Drive: service account + share the vault folder with it | **yes**: share folder with one email address | "save this" in `#ideas` |
| 9 | 08:00 daily post in `#schedule` | none | build, one test post |
| 10 | Brain note for the bot's rules; update `team-system.md` | none | write |

About 1–2 building days after the clicks are done (estimate). Steps 4 and 5 can go live before 6–9.

## Questions for Harry (yes / no)
1. Use **Claude for normal questions and Grok only for X/news** (yes), or Grok for everything (no)?
2. One shared **£20 a month cap** across Claude and Grok together?
3. May the bot **add rows** (never edit or delete) to the Notion calendar and the reference vault sheet? (Changes RUL-TEAM-030 for the Slack bot.)
4. Reference vault: save **links in a sheet** (yes), not the video files themselves?
5. Daily post at **08:00 UK** in `#schedule`?
6. Free Slack plan to start?
7. OK to push the Slack route to main once step 4 passes on preview?

Sources for Grok prices (third-party, xAI's own page not confirmed): docs.x.ai/developers/models/grok-4-fast, requesty.ai/models-new/xai/grok-4-fast, edenai.co/models/grok-4-fast, morphllm.com/grok-api-pricing.

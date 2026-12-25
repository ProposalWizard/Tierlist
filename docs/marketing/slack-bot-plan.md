# Slack + Grok Bot + Notion plan, v2 (24 Dec 2026). PLAN ONLY, nothing built or bought

**v1 (11 Dec) is wrong, do not build it.** It planned a home-made Slack bot on the xAI API (a Vercel route, `XAI_API_KEY`, £1-3 a month). Harry meant **Grok Bot**, xAI's own product, which already works in Slack. v1 is in git history.

This repo is public: no client names, creator contact details or keys in this file.

**25 Dec 2026:** "the site" and "the Studio" in this plan is now the content hub (`hub/README.md`), with its own connector and its own messages to Slack.
How Grok gets plugged in: `grok-assistant.md`. Notion is dropped (Harry, 24 Dec): the hub has the pages, scripts and whiteboards.

## One job each
| Tool | Job | Not its job |
|---|---|---|
| The site (planned in Harry's Marketing Studio chat) | The record: videos, status, schedule, swipe file, results, per brand | Chat |
| Slack | Talking, alerts, saying yes or no | Storing anything |
| Notion | Writing: plans, briefs, how-tos, creator list | The posting calendar (that is the site's) |
| Claude | Making: videos, statics, game code | Watching all day |
| Grok Bot | Watching, chasing, reporting, finding, and posting through the site after a yes | Final videos, posting without a yes, spending |

Team chat is Slack, fans are Discord (Grok Bot works in Slack and Teams).

## Facts about Grok Bot (docs.grok.com, read 24 Dec 2026; not tested by us)
- Premium $30 a month, Super $100, Ultra $200, plus tax. Plus ($8) has no Grok Bot. Team seats cost the same, monthly only.
- Team Bots (shared, own Slack name) need a Team plan and at least two people.
- Usage is a weekly pool per seat, shared by all of that person's bots. No published size.
- Runs on a cloud computer in the US with laptops closed. Routines: on a schedule, or from Slack messages, emoji reactions, GitHub, Gmail, a webhook.
- Connects to Notion, Drive, GitHub, Gmail, Slack, custom MCP servers and APIs.
- Video: 1 to 15 second clips, 480p or 720p; docs say not for title cards or exact text and timing.
- A person's own bots share one computer and its logins. Separate bots are not a wall between businesses; separate accounts are.
- Most actions run without asking unless an "Ask first" rule is set. Privacy Mode must be on to keep data out of training.

## The bots, in order
1. **Grok, the social media assistant, first.** Plugged into the Studio: runs the day, posts after a yes, reports numbers, finds ideas and collaborations. Full design: `grok-assistant.md` (Harry, 25 Dec 2026: ideas alone were "too simple").
2. **Game, second.** Daily 5 lines: new player feedback and bugs, what changed yesterday, what rival football games shipped. Never edits code.
3. **Roblox, when there is a Roblox game in development.** Rising football games on Roblox, their updates, player counts, thumbnails, complaints. Building stays with Claude on a Mac with Roblox Studio.
4. **Outreach** starts as one of its jobs. Own bot only once lists turn into replies.

## From idea to video
Grok posts an idea in #social → someone reacts ✅ → Grok writes the brief to the site → Claude makes it with the matching workstream skill → draft on the site and Frame.io → a person approves → the site posts it.

## Slack channels
| Channel | For | Who posts |
|---|---|---|
| #general | Anything | People |
| #now | "Mikey: Real Madrid 2018, making images, posting today" | Automatic, from Claude chats through the site |
| #social | Ideas to accept or reject | Grok |
| #content | Talking about videos | People |
| #swipe | Links shared from a phone, copied to the swipe file | People |
| #game | Game talk, the daily 5 lines | People + Game bot |

Claude chats never log in to Slack: they send one line to the site, and the site posts it to Slack. So it does not matter which Slack a person's Claude is connected to.

## Rules for every bot
1. Every claim has a link. No link = "I don't know".
2. Say what was read ("Slack only, not email").
3. Ask first before: sending, posting, spending, deleting, changing a shared record.
4. One bot, one channel.
5. No addresses, passwords or private contact details in Slack.
6. Accounts belong to Knowitball, not to one person's login.
7. Never log a bot in to a social account.
8. No every-message triggers, no hourly routines. Auto top-up off.

## What this needs from the site
1. A brand on every record.
2. A status line per video (who, what, stage, posting when) a Claude chat can write.
3. A swipe file that takes a link from outside.
4. A read-only results feed (views per post per account).
5. A briefs list Grok can add to and Claude can read.

Already live to reuse: the posting queue, Library, Results and account groups (FACT-KIB-013, FACT-KIB-018).

## Keeping businesses apart
- Work: its own Google, Slack, Notion and Grok accounts. Never connected to Knowitball.
- Knowitball: own Google account, Slack, Notion, Grok team.
- Personal brand and AI content: a second brand on the site; private bots on Harry's own Knowitball seat, no extra seat.
- Browser: one Chrome profile each. Connections belong to the Claude account, not the Chrome profile, so check which Slack or Notion a chat sees before writing.

## Steps
The build order in `grok-assistant.md` replaces the 2-week Scout test. Accounts still come first: a Knowitball Google account, Slack (free), one Grok Premium seat ($30) until it goes into Slack, then a Team plan ($30 a seat).

## Not known yet
- How far a $30 seat's weekly pool goes. The read-only week in Slack measures it.
- Whether each Team Bot uses one of free Slack's 10 app slots (probably).
- Whether Grok Bot reads results from the main Facebook: it is a personal profile, so no app can; numbers go in by hand.

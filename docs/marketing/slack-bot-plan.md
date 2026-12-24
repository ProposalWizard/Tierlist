# Slack + Grok Bot + Notion plan, v2 (24 Dec 2026). PLAN ONLY, nothing built or bought

**v1 (11 Dec) is wrong, do not build it.** It planned a home-made Slack bot on the xAI API (a Vercel route, `XAI_API_KEY`, £1-3 a month). Harry meant **Grok Bot**, xAI's own product, which already works in Slack. v1 is in git history.

This repo is public: no client names, creator contact details or keys in this file.

## One job each
| Tool | Job | Not its job |
|---|---|---|
| The site (planned in Harry's Marketing Studio chat) | The record: videos, status, schedule, swipe file, results, per brand | Chat |
| Slack | Talking, alerts, saying yes or no | Storing anything |
| Notion | Writing: plans, briefs, how-tos, creator list | The posting calendar (that is the site's) |
| Claude | Making: videos, statics, game code | Watching all day |
| Grok Bot | Watching, finding, chasing, drafting | Final videos, posting, spending |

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
1. **Scout (social), first.** 08:30 daily, max 3 ideas, each with link, views, age, why it fits, which of our formats. Also: gaps in today's schedule, what our posts did yesterday, Friday list of small creators.
2. **Game, second.** Daily 5 lines: new player feedback and bugs, what changed yesterday, what rival football games shipped. Never edits code.
3. **Roblox, when there is a Roblox game in development.** Rising football games on Roblox, their updates, player counts, thumbnails, complaints. Building stays with Claude on a Mac with Roblox Studio.
4. **Outreach** starts as a Scout job. Own bot only once lists turn into replies.

## From idea to video
Scout posts an idea in #scout → someone reacts ✅ → Grok writes the brief to the site → Claude makes it with the matching workstream skill → draft on the site and Frame.io → a person approves → the site posts it.

## Slack channels
| Channel | For | Who posts |
|---|---|---|
| #general | Anything | People |
| #now | "Mikey: Real Madrid 2018, making images, posting today" | Automatic, from Claude chats through the site |
| #scout | Ideas to accept or reject | Scout |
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
| # | Step | Who |
|---|---|---|
| 1 | Knowitball Google account, Slack (free), Notion | Harry |
| 2 | One Grok Premium seat ($30) on that Google account; Privacy Mode on, auto top-up off | Harry |
| 3 | Write Scout's instructions; run it 2 weeks | Claude writes, Harry pastes |
| 4 | Pass mark: 5 ideas made from about 30, and half or less of the weekly pool used | Harry |
| 5 | Pass: Team plan (3 seats, $90 a month), Scout into Slack. Fail: cancel | Harry |
| 6 | #now line and results feed, once the site has them | Claude |
| 7 | Game bot, then creator list, then Roblox bot | Claude + Harry |

## Not known yet
- How far a $30 seat's weekly pool goes. Step 3 measures it.
- Whether each Team Bot uses one of free Slack's 10 app slots (probably).
- Whether Grok Bot reads results from the main Facebook: it is a personal profile, so no app can; numbers go in by hand.

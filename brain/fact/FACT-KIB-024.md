---
id: FACT-KIB-024
type: fact
client: kib
tags: [admin, client-kib]
status: live
date: 2026-12-25
source: "hub/README.md:3-5"
summary: The content hub, https://hub.knowitball.workers.dev, is the one place for every Knowitball video from first idea to results (plan, swipe file, scripts, whiteboards, versions with timed notes, calendar, posting, results); its own website on our own Cloudflare, separate from the game site and its admin, and every Claude and bot works in it through one connector.
---
- The way of a video: Idea, Script, Making, Review, Scheduled, Posted. It moves by itself when a file comes in, somebody says yes or a post goes out.
- Two profiles: Knowitball (Harry, Mikey, Leo) and Harry (his own). An account, a video and a key belong to one profile.
- Getting in from a chat: Settings, "Claude and other chats" shows the address for Claude (one sign-in for web, phone and Claude Code). A bot gets a key of its own with one job (helper, social, maker, game, scout, look). From a terminal: `node hub/cli/hub.mjs`.
- Nothing goes out without a yes from a person to exactly that video, those words and that time. A chat passes a yes on, it never gives one.
- YouTube, Instagram and Facebook Pages post straight from the hub; TikTok and X go through a posting service. The main Facebook profile (7.2K) is a personal profile: no app may touch it, the hub hands that post to a person.
- It replaces the plan to rebuild Admin → Marketing. Mikey's own spaces and the Publish page are untouched.
- Send a change out: `node scripts/deploy.mjs` in hub/ (needs the Cloudflare account id; never write it in this repository). Its storage steps are fixed once they are live: add a new one at the end.
- Said by: Harry, chat 24 and 25 Dec 2026 (the content hub: 'completely separate to the admin dashboard ... beginning to end'; 'GO all the way through the build'); code and docs in hub/ (hub/docs/BUILDING.md, hub/docs/DESIGN.md).

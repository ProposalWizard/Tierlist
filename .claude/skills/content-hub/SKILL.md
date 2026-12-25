---
name: content-hub
description: Knowitball's content hub (hub.knowitball.workers.dev), the one place for every video from idea to results - plan, scripts, whiteboards, versions with notes, calendar, posting, numbers, swipe file. Load WHENEVER a video, short, long or static is started, written, uploaded, reviewed, scheduled, posted or measured, a new video number is needed, a TikTok or Short is worth saving, or someone says "the hub", "what's on today", "put it on the hub".
---

Standing rules: search the Brain first (FACT-KIB-024 the hub, FACT-KIB-025 the numbers), cite codes.

# The content hub

Harry, 24 Dec 2026: *"it's very important that we work in our own Claude terminals and everything gets uploaded onto the site."* Harry, Mikey and Leo each work in their own chat; the hub is where all of it comes together.

## Is this chat connected?
Look for its tools: `today`, `find`, `open`, `save_video`, `prepare_post` (search the tool list for `prepare_post`).
- **Yes:** use them. They explain themselves; `hub/docs/CONNECTOR.md` says the rest, with what each answer costs.
- **No:** tell the person once: "Your Claude isn't connected to the hub yet. On a computer: Claude, Settings, Connectors, Add custom connector, `https://hub.knowitball.workers.dev/mcp`." Then work as before: the card in `marketing/board.json` (skill `video-board`). Say in your last message what still has to go into the hub.

## A video, from this chat
1. **Look first.** `find` the idea: somebody may be on it already.
2. **The number comes from the hub**, never from a file: `save_video` with the title, the format and the day gives it back. `docs/marketing/videos/short-codes.json` holds the ones up to short 217 and long 026 and is not added to any more.
3. **Say what you are doing** with `working` ("making the pictures, going up tonight"), and clear it when you stop.
4. **Script:** `write`. The hub's copy is the one that counts. A `script.md` in the repo is a working copy.
5. **Every cut is a new version of the same video:** `upload`. The file is called `<number> - <Title> - v<n>.mp4` (NAMING.md).
6. **Notes:** read them with `notes`, fix the cut, upload it, then answer and tick off what is really fixed.
7. **Posting:** `prepare_post`, show the person the words, the accounts and the time, and give the link. **Only a person says yes**, to exactly that.
8. **Posted by hand** (always so for the main Facebook profile): `mark_posted` with the link.

## Hard rules
- **Never say yes for somebody.** `approve` passes on their own words, just said in this chat, about exactly that post.
- **One video, one way out.** A video that the hub posts is not also posted by another tool or by hand.
- **Something the others shouldn't see yet** goes into the person's own profile in the hub. Not into the shared one, and not into this repository: it is public.
- **Frame.io stays** for Harry's own feedback until he says otherwise (skill `frameio-organise`). No private links, keys or client names in the hub or the repo.

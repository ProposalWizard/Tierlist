# Handoff: the Marketing Studio rebuild + admin clean-up (10 Dec 2026)

## For
Harry's next chat. Branch: Harry. Big, slow build: deep plan first (RUL-TEAM-009), one piece at a time.

## The goal, in Harry's words (10 Dec 2026)
- "Let's take mikey's page, improve the functionality, look and make it accessible through all of our chats."
- "in general the admin and cloudflare system hasn't been great, I think cloudflare still serves as a source but I want all of Mikeys relevant edits brought into frame.io too, we also need to create that general knowitball code."
- Then upgrade the page to have: Meta upload + analysis of data · YouTube analysis of data (if it doesn't already) · Reels (Instagram) upload/analysis · the static maker from Zocialgen built in, "using claude code not higgsfeild maybe (sounds hard)" · many accounts, not just Knowitball main: "my Personal one day", "mass marketing - linking this to remote phones", "running New faceless youtube channels".
- Admin review: "no one is using patch notes - the chat system is completely useless and should be disbanded and completely replaced with discord into functionality."
- "simplifying greatly the admin page to be centred on team board + marketing studio and then finally after every single other task here is done - quickly auditing test pages and making them functionally feel better."
- Earlier the same day, what posting should feel like: "easily link a thumbnail, see the drafted video - set a scheduling time / just post and post from here", with Frame.io as the storage.

## Where it stands (seen in the code, 10 Dec)
| Piece | State |
|---|---|
| Publish tool (Mikey) | LIVE on main: `app/admin/marketing/publish`, `lib/publish/*`, routes `app/api/admin/publish/*`. Queue + 5-min timer posts Instagram Reels, Facebook Reels, YouTube Shorts from Cloudflare R2; reads views/likes/comments; YouTube link to Discord #youtube. Brain: FACT-KIB-013, 015, 016, 017, 018, PRO-KIB-002, 003 |
| Chat access | `scripts/publish/post.mjs` with "Secret B" (PUBLISH_AGENT_TOKEN, network secret for knowitball.co.uk). NOT saved in Harry's environment; Harry declined to add it until the plan is clear |
| Spaces | football + content = Mikey's (PUBLISH_OWNER_EMAIL lock), kib = team. Secret B opens ALL spaces |
| Gaps | Shorts only (adds #Shorts); no long videos; no custom thumbnails; YouTube scheduling is the site's timer, not YouTube's publishAt; big files streamed inside a 5-min Vercel function; no Frame.io source; no TikTok |
| YouTube API facts | `docs/marketing/research/youtube-automation-and-rules-2026-12-10.md`. Key: the "private until audit" lock was lifted 2 Nov 2026 (the comment in `lib/publish/youtube.ts` is out of date); 100 uploads/day; end screens, cards and a Short's Related video are Studio-only |

## Decisions already made
- Google master key stays in Vercel, never in a chat's settings (it can't be header-injected: the hourly refresh needs it in the body). Chats get access by a header key only.
- Frame.io is the place drafts live and are previewed; Cloudflare stays as a source.
- Posting from a chat: preview page first (video, thumbnail, title, description, time), then post or schedule.

- Every upload pack carries a quiz tied to WORDS, not seconds (Harry, 10 Dec: "tell me exactly what time to put the quiz in ... factored into the auto updating"). Each video has quiz.json (show from word X, hide on the word that says the answer); `docs/marketing/youtube/quiz_time.py` turns it into times from the cut's voice timing. The Studio must re-run it on every new version and show the times next to the post button.

## Open questions (with my recommended answer)
1. One key per person, scoped to spaces? Yes: a Harry key that opens kib only, so Mikey's spaces stay his.
2. Long videos: upload straight from the chat to YouTube with a 1-hour pass from the site (avoids the 5-min limit). Yes.
3. Static maker: port from Zocialgen as a later phase; ask Harry which parts matter before building.
4. Remote phones / mass accounts: research only for now (policy risk on platforms); not phase 1.
5. Patch notes + team chat removal: needs Mikey and Leo's yes before deleting anything (RUL-UI-003 spirit).

## Next steps
1. Read `app/admin/marketing/**`, `lib/publish/**`, the Brain notes above; screenshot the current pages at phone size.
2. Deep plan as an artifact: phases, each with a picture. Suggested order: (a) chat access + Harry key + long videos + thumbnails + Frame.io source, (b) YouTube + Meta analytics, (c) Instagram Reels analytics, (d) many accounts, (e) admin simplified to Team board + Marketing Studio, team chat replaced by Discord, (f) static maker, (g) test-page audit.
3. Get Harry's yes on the plan, then build phase (a) only.
4. Tell Mikey before changing his Publish files (additive only).

## Watch out for
- Nothing goes to main until Harry says push (RUL-TEAM-001).
- Never print or commit secrets. Frame.io tokens at ~/.frameio-mcp/tokens.json stay out of git.
- `app/star-dev/page.tsx` and engine files are not part of this.

## Still running
Nothing.

# YouTube automation and rules: research for a UK football channel

Researched 10 Dec 2026. Plain English. Every claim has a link. "NOT CHECKED" means I did not confirm it from an official page.
Method note: the YouTube Data API pages were read as raw text where possible, because search summaries disagreed with each other. The raw revision history is the tie-breaker.

---

## 1. YouTube Data API v3: uploading, scheduling, thumbnails

### 1.1 The big change: the "locked private" rule has been reversed

| Date | What happened | Source |
|---|---|---|
| 28 Jul 2020 | Videos uploaded by unverified API projects created after this date were forced to private until the project passed an audit. | [Revision history](https://developers.google.com/youtube/v3/revision_history) (entry for 2 Nov 2026 quotes this) |
| **2 Nov 2026** | **Reversed.** "Videos uploaded through the videos.insert method from unverified API projects are no longer restricted to private viewing mode." If you do not set `status.privacyStatus`, the video defaults to public. Some uploads may still default to private because of creator account settings. | [Revision history](https://developers.google.com/youtube/v3/revision_history) |
| Now | The upload guide says: "Videos uploaded from unverified API projects aren't restricted to private viewing mode. You don't need an API Compliance Audit to upload public or unlisted videos." | [Upload a Video guide](https://developers.google.com/youtube/v3/guides/uploading_a_video) |

Warning: older blog posts and some translated Google pages still describe the lock. They are out of date. One consultancy page claims an 8 Jul 2026 update still had the lock ([singhamandeep.com](https://singhamandeep.com/?p=1462)); that is a third-party source and the 2 Nov 2026 entry is later. Always set `privacyStatus` explicitly so a default never surprises you.

**Do you still need an audit?** Only to get MORE quota than the default. To apply, use the "YouTube API Services - Audit and Quota Extension Form": https://support.google.com/youtube/contact/yt_api_form (periodic audit form is on the same page; appeals: https://support.google.com/youtube/contact/yt_api_appeals). Source: [Quota and compliance audits](https://developers.google.com/youtube/v3/guides/quota_and_compliance_audits). Pass criteria for the audit: NOT CHECKED (the page points to the API Services Terms and Developer Policies: https://developers.google.com/youtube/terms/developer-policies).

### 1.2 Quota maths (verified)

Since 1 Jun 2026 quota is "granular". `videos.insert` and `search.list` each have their own bucket. Everything else shares one pool. ([Revision history, 1 Jun 2026](https://developers.google.com/youtube/v3/revision_history); [Getting started](https://developers.google.com/youtube/v3/getting-started))

| Bucket | Default | Source |
|---|---|---|
| `videos.insert` (uploads) | 1 unit per call; **100 uploads per day and 100 per minute per project** | [videos.insert reference](https://developers.google.com/youtube/v3/docs/videos/insert) |
| `search.list` | 100 calls per day | [Getting started](https://developers.google.com/youtube/v3/getting-started) |
| Everything else (shared) | 10,000 units per day | [Getting started](https://developers.google.com/youtube/v3/getting-started) |
| `videos.batchGetStats` (new 3 Jun 2026) | 1 unit per call, own bucket, 10,000 per day | [Revision history](https://developers.google.com/youtube/v3/revision_history) |

Daily quota resets at midnight Pacific Time ([Determine quota cost](https://developers.google.com/youtube/v3/determine_quota_cost)).

History: an upload cost about 1,600 units until 4 Dec 2025, then about 100 ([Revision history](https://developers.google.com/youtube/v3/revision_history)). That is why older advice says "about 6 uploads a day". It no longer applies.

Costs from the quota page (shared pool) ([Determine quota cost](https://developers.google.com/youtube/v3/determine_quota_cost)):

| Call | Units |
|---|---|
| thumbnails.set | 50 |
| videos.update | 50 |
| playlistItems.insert | 50 |
| playlists.insert | 50 |
| captions.insert | 400 (from a page summary; re-check on the live table before relying on it) |
| videos.list | 1 |

**How many uploads a day?**
- Upload bucket alone: **100 a day** (1 unit each).
- Shared pool: if each video also gets a thumbnail (50) + playlist add (50), that is 100 units, so up to **100 videos a day** from the pool; with a `videos.update` as well (150) it is **about 66**. Adding captions (400) drops it to about 18.
- Realistic ceiling for a small channel: well over what is needed. Set the upload scope and a small queue; the quota is not the limit.
- Does the Analytics API use the same quota pool? NOT CHECKED.

### 1.3 Resumable upload, scheduling, metadata

| Need | How | Source |
|---|---|---|
| Upload | `videos.insert` with resumable media upload. Scope: `https://www.googleapis.com/auth/youtube.upload`. Max file 256 GiB. Accepts `video/*`. Failed uploads resume where they left off. | [Upload guide](https://developers.google.com/youtube/v3/guides/uploading_a_video), [videos.insert](https://developers.google.com/youtube/v3/docs/videos/insert) |
| Schedule | Set `status.privacyStatus = "private"` and `status.publishAt` (ISO 8601). Only works if the video is private and never published. On update you must also send `privacyStatus: private`. A time in the past publishes immediately. | [videos resource](https://developers.google.com/youtube/v3/docs/videos) |
| Title | Max 100 characters; no `<` or `>` | [videos resource](https://developers.google.com/youtube/v3/docs/videos) |
| Description | Max 5,000 characters; `00:00` timestamps make chapters | same |
| Tags | 500 characters total; silently dropped if over 100 characters, duplicate, or single-character | same |
| Category | `snippet.categoryId` (required when updating the snippet) | same |
| Made for kids | `status.selfDeclaredMadeForKids` (boolean). Must be declared for Shorts too. | same; [Shorts help](https://support.google.com/youtube/answer/10059070) |
| Altered or synthetic disclosure | `status.containsSyntheticMedia` (boolean), added 30 Oct 2024. Echoed in write responses, not returned by `videos.list`. | [videos resource](https://developers.google.com/youtube/v3/docs/videos), [Revision history](https://developers.google.com/youtube/v3/revision_history) |
| Notify subscribers | `notifySubscribers` parameter, defaults true | [videos.insert](https://developers.google.com/youtube/v3/docs/videos/insert) |
| Thumbnail | `thumbnails.set`. Max thumbnail file size raised from 2 MB to 50 MB on 14 Sep 2026. Since 3 Nov 2026 it also works for Shorts after processing. | [Revision history](https://developers.google.com/youtube/v3/revision_history) |
| Captions | `captions.insert` / `update` / `download`. Needs scope `youtube.force-ssl`. | [Revision history](https://developers.google.com/youtube/v3/revision_history) (2 Apr 2015 entries) |
| Playlists | `playlists.insert`, `playlistItems.insert` | [Quota page](https://developers.google.com/youtube/v3/determine_quota_cost) |
| Paid promotion flag | `brandPartner` part added to videos.insert/update/list on 7 Jul 2026. Use for sponsored posts. | [Revision history](https://developers.google.com/youtube/v3/revision_history) |

Rules for the "altered content" disclosure itself (what must be disclosed): NOT CHECKED (the help page I tried was the wrong article). Football match clips with real footage are likely not "synthetic", but an AI-generated realistic scene or a voice clone of a real person would be. Read YouTube's policy before the first upload.

### 1.4 Shorts through the API

| Question | Answer | Status |
|---|---|---|
| Can you upload a Short through the API? | There is no separate "Shorts" endpoint. The Shorts help page says Shorts are vertical videos up to 3 minutes ([Shorts help](https://support.google.com/youtube/answer/10059070)). Buffer's support page says it publishes Shorts to YouTube for users ([Buffer: Using YouTube Shorts](https://support.buffer.com/article/562-using-youtube-shorts-with-buffer)). The API docs say nothing about Shorts for `videos.insert`. | Mechanism NOT CHECKED officially. Test with one upload and check it appears in the Shorts feed. Do not assume. |
| Custom thumbnail on a Short | Yes since 3 Nov 2026 (`thumbnails.set` after processing; new `shortsAspectRatio` field) | [Revision history](https://developers.google.com/youtube/v3/revision_history) |
| Set "Related video" on a Short | No API field found in the Data API resource list (videos, playlists, captions, etc.) | NOT CHECKED officially; treat as Studio-only |
| End screens | No resource for them in the API reference list | [Reference nav](https://developers.google.com/youtube/v3/revision_history): resources listed are activities, captions, channelBanners, channelSections, channels, comments, playlists, search, subscriptions, thumbnails, videos, watermarks and others; no end screens or cards. Treat as Studio-only. |
| Cards | Same: no resource. The old `annotations` API is gone. | Same |
| Altered content flag | Yes: `status.containsSyntheticMedia` | See 1.3 |
| Studio-only (not in the API) | End screens, cards, Related video on Shorts, Studio-only analytics such as impressions and click-through rate (see section 2) | Inferred from the reference list. Re-check if a feature matters. |

### 1.5 OAuth: do "Testing" refresh tokens die after 7 days?

Yes. Google says a project with external user type and publishing status "Testing" is "issued a refresh token expiring in 7 days" (not applicable if you only ask for basic profile/email/OpenID). Also: tokens unused for 6 months expire, and there is a limit of 100 refresh tokens per Google Account per OAuth client; the oldest is silently invalidated. Source: [Google OAuth 2.0 expiration](https://developers.google.com/identity/protocols/oauth2#expiration).
Fix: set the consent screen to "In production". YouTube scopes are "sensitive", which can show an "unverified app" warning screen for other users. For one owner using his own account this is a click-through, but I did not verify whether Google requires app verification before "In production" works for a single-owner app. NOT CHECKED.

---

## 2. YouTube Analytics API and Reporting API

Sources: [Channel reports](https://developers.google.com/youtube/analytics/channel_reports), [Metrics list](https://developers.google.com/youtube/analytics/metrics), [Reporting API](https://developers.google.com/youtube/reporting/v1/reports). Summaries came through a page-reading tool; the first 100,000 characters of each page were read.

| What you want | Available? |
|---|---|
| Views, watch time (`estimatedMinutesWatched`), `averageViewDuration`, likes, comments, shares | Yes, core metrics |
| `subscribersGained` / `subscribersLost` | Yes |
| Traffic sources | Yes: dimensions `insightTrafficSourceType` and `insightTrafficSourceDetail` |
| Retention curve | Yes: audience retention report, dimension `elapsedVideoTimeRatio`, metrics `audienceWatchRatio`, `relativeRetentionPerformance`. Needs a single-video filter. |
| Revenue | Yes (`estimatedRevenue`, `cpm`, etc.) but only with scope `yt-analytics-monetary.readonly` and Partner Program membership; otherwise HTTP 403 |
| **Thumbnail impressions and impressions click-through rate** | **Not found as a metric.** `impressions` is not there. Only ad, card and annotation impressions. The summary tool said no general CTR metric either. NOT CHECKED beyond the metrics page; treat these two as Studio-only. |
| Shorts-specific `engagedViews` | Listed as a core metric |

Shorts views count from the moment a Short starts or replays, with no minimum watch time, since 31 Mar 2025 ([Revision history](https://developers.google.com/youtube/v3/revision_history)). Public views count from the moment a video begins to play since 27 Aug 2026 (same page).

Reporting API (bulk CSV reports):
- Create a job; reports are one Pacific-time day each, available about 2 days after the day.
- When you create a job YouTube also backfills about 30 days; standard reports stay downloadable for 60 days.
- Scope `yt-analytics.readonly` (or the monetary one for revenue).
- Source: [Reporting API](https://developers.google.com/youtube/reporting/v1/reports).

Delay for the interactive Analytics API (`reports.query`): NOT CHECKED. Typical practice is that recent days can be incomplete for a day or two; confirm before building a "today" dashboard.

---

## 3. Safe setup, and the alternatives

### 3.1 Recommended: official API + server-side refresh token

1. Create a Google Cloud project. Enable "YouTube Data API v3" and "YouTube Analytics API".
2. Make an OAuth client (web). Set the consent screen to "In production", not "Testing" (see 1.5).
3. The owner consents once, with `youtube.upload` plus `youtube.readonly` plus `yt-analytics.readonly`. Ask for the narrowest scopes. Add `youtube.force-ssl` only if captions are needed.
4. Store the refresh token as a Vercel environment variable (server-side, not `NEXT_PUBLIC_`). Same pattern the Tierlist project already uses for `TEAM_PUSH_PRIVATE_KEY` and `ANTHROPIC_API_KEY` in CLAUDE.md.
5. One small Next.js route handler swaps the refresh token for an access token and uploads. The AI assistant calls that route (with its own shared secret). It never sees the owner's Google password.
6. Always send `privacyStatus: "private"` plus `publishAt` for scheduled posts. Never rely on the default (it is public since 2 Nov 2026).
7. Watch out for Vercel function time limits and body size on large video files. Prefer uploading from the Linux container directly to YouTube using the resumable URL, with the route only issuing tokens. Limits: NOT CHECKED against the current Vercel plan.

Is it allowed? Using the API follows [YouTube API Services Developer Policies](https://developers.google.com/youtube/terms/developer-policies). A single owner automating his own channel is the normal use case.

### 3.2 Not recommended: an AI driving YouTube Studio in a cloud browser with the owner's password

| Point | Finding |
|---|---|
| ToS | YouTube's Terms bar accessing the Service "using any automated means (such as robots, botnets or scrapers)" except search engines or with YouTube's prior written permission. [YouTube Terms](https://www.youtube.com/t/terms). Studio automation is not covered by an exception. |
| Passwords | Terms say "keep your password confidential" and not to reuse it on third-party apps. The Terms have no clause about sharing passwords with a helper. [YouTube Terms](https://www.youtube.com/t/terms) |
| Practical risks (reasoned, not sourced) | Login from a data-centre IP triggers captchas and 2-step prompts. A password sitting in a cloud container is a bigger leak risk than a scoped refresh token. A flagged login can lock the account that holds the channel. Studio's screen changes without notice, so scripts break. |
| Verdict | Use the API. Use Studio by hand only for what the API cannot do (end screens, cards, Related video on Shorts). |

### 3.3 Third-party schedulers (YouTube + TikTok + Instagram)

All prices below conflict between sources; check the live page before buying.

| Tool | API for you? | YouTube | Notes and sources |
|---|---|---|---|
| Buffer | Yes. A June 2026 Buffer article says the API is on the free plan with personal keys, covering 11 channels incl. YouTube, TikTok, Instagram. Pricing-page snapshots show tiered API request quotas (about 3,000 requests a month on the $5 tier). [Buffer comparison article](https://buffer.com/resources/social-media-api-multi-platform-posting/), [Buffer pricing](https://buffer.com/pricing) | Shorts only, not long videos. 1:1 or 9:16, up to 10 GB. No custom thumbnails. [Buffer: YouTube Shorts](https://support.buffer.com/article/562-using-youtube-shorts-with-buffer) | Could the API itself schedule YouTube Shorts? NOT CHECKED. |
| Publer | API limited to eligible Business and Enterprise customers; no public API for all. Business plan "starts at $10/month with 1 social account". [Publer plans](https://publer.com/help/en/article/what-are-publers-plans-and-pricing-15h4yqh/) | NOT CHECKED | TikTok/Instagram via API: NOT CHECKED |
| Metricool | Help centre says API access is on Advanced and Custom plans; pricing page snippets list an API under Starter (about 20-25 USD a month). They conflict. [Metricool help](https://help.metricool.com/plans-add-ons-and-api-access-explained-xux1u), [pricing](https://metricool.com/en/pricing/) | NOT CHECKED | Publish endpoints: NOT CHECKED |
| Later | NOT CHECKED | NOT CHECKED | Not researched |

Reasoned take: for a one-channel small operation, the direct YouTube API costs nothing and covers YouTube fully. A scheduler is only worth it for TikTok and Instagram, where direct API approval is hard. Buffer's free API is the cheapest thing to try first.

---

## 4. Shorts per day

| Claim | Source and strength |
|---|---|
| Official: YouTube names no daily limit or ideal count in the help pages I read. | [Shorts help](https://support.google.com/youtube/answer/10059070) has no frequency guidance. |
| YouTube's Shorts product lead Todd Sherman said in a 2023 Creator Insider interview that posting 10 videos a day does not hurt performance, and that posting frequency and timing do not necessarily boost it. | Reported by [Benzinga](https://benzinga.com/z/34020532/youtube-shorts-chief-debunks-popular-myths-no-posting-10-videos-a-day-doesnt-affect-your-performance). Second-hand; I did not watch the video. |
| Penalty for many Shorts a day | No official penalty found. The risk is the monetisation policy (section 5) and the [spam policy](https://support.google.com/youtube/answer/2801973): it says "we don't allow use of these tools to flood our platform with repetitive content". |
| Creator data on 1 vs 3+ a day | NOT CHECKED. Search returned vendor blogs (vidIQ, AIR, others) that give frequency numbers but I did not verify their method or sample size. Treat any number as an opinion. Suggestion: test it on the channel itself, comparing views per Short across two weeks at each rate. |

---

## 5. Monetisation

### 5.1 Partner Program thresholds
Source: [YPP eligibility](https://support.google.com/youtube/answer/72851), read from the raw page. Both routes need **1,000 subscribers**, plus:
1. **4,000 qualified public watch hours in the last 12 months**, or
2. **10 million qualified Shorts views in the last 90 days.**

Shorts Feed watch hours do not count toward the 4,000. Meeting a threshold does not guarantee approval; a policy review follows.

The lower "fan funding" tier (500 subscribers, 3 public uploads in 90 days, 3,000 hours or 3 million Shorts views): the raw page I read did not show it. NOT CHECKED. If it matters, open the live page in Studio under Earn.

### 5.2 "Inauthentic content" (renamed from "repetitious content")
Source: [YouTube channel monetization policies](https://support.google.com/youtube/answer/1311392), read from the raw page.

- 15 Jul 2025 update: "We're making a minor update to our 'repetitious content' policy to better clarify this includes content that is repetitive or mass-produced. We are also renaming this policy from 'repetitious content' to 'inauthentic content.' This type of content has always been ineligible for monetization... There is no change to our reused content policy..."
- Core rule: content should be your original creation, and "Not be mass-produced, generic, repetitive, or manipulative. It should be made for the enjoyment or education of viewers, rather than for the sole purpose of getting views."
- A listed example of ineligible content: "AI-generated content made with generic or unoriginal templates giving the impression of mass production without adding the creator's original, authentic insights or perspective."
- Reviewers look at main theme, most-viewed videos, newest videos, biggest share of watch time, metadata and the About section.
- AI voice / faceless channels: no blanket ban. The page I read has no rule against AI voices as such. The risk is the template and mass-production wording above. A faceless channel made of near-identical template videos is the exact pattern described. The AI-persona rule applies only to sensitive topics (health, legal, financial, political), so it should not apply to football, but that is my reading.

### 5.3 Reused content and match screenshots
Same page: reused content means "channels that repurpose content that's already on YouTube or another online source without adding significant original commentary, substantive modifications, or educational or entertainment value." Reviewers consider how you created, participated in or produced the content.
- Using broadcast footage or photos with real commentary, analysis, ranking or tierlist work adds value. Re-uploading clips with a caption does not.
- That covers monetisation. Copyright is separate: NOT CHECKED. Match screenshots and broadcast clips belong to rights holders (leagues, broadcasters, photo agencies) and can bring copyright claims or strikes regardless of the monetisation policy. See [YouTube copyright basics](https://support.google.com/youtube/answer/2797466) (page NOT READ).

### 5.4 Shorts revenue sharing
Source: [Shorts monetization](https://support.google.com/youtube/answer/12504220).
- Revenue from ads between Shorts in the feed is pooled each month, and music licence costs come out of the pool.
- The remaining Creator Pool is split by each creator's share of engaged views per country.
- Creators keep **45%** of their allocated share, whether or not music was used.
- Needs the Shorts Monetization Module and 10M qualified Shorts views in 90 days (as in 5.1), or the long-form route.

---

## 6. Multiple channels

| Question | Answer | Source |
|---|---|---|
| Can one person run several channels? | Yes, one Google Account can manage several Brand Accounts / channels, and a Brand Account can have several owners and managers. The help pages mention up to 100 channels per account. | [Manage YouTube channels](https://support.google.com/youtube/answer/4642409) |
| Policy risk of cross-promotion between own channels | No rule against it found. Spam policy targets "coordinated networks of channels" and repetitive flooding, misleading metadata, and content made to push people off YouTube. Normal, honest promotion (end screen, pinned comment, description link) is not mentioned as a violation. | [Spam, deceptive practices and scams](https://support.google.com/youtube/answer/2801973) |
| Posting the same content on two channels | Risk of "repetitive" and "reused" treatment on both. Reasoned from the monetisation page above; not an explicit rule. | [Monetization policies](https://support.google.com/youtube/answer/1311392) |
| Second channel to promote browser games | My view (a judgement, not sourced): sensible only if it has its own content people want (devlogs, clips of play, challenges). A second channel that only posts links to the games is weak, slow to grow, and could look like the off-platform diversion pattern in the spam policy. Start with the one football channel and its description and pinned links. Add a games channel later only if the football audience starts asking for it. |

---

## What was NOT checked (summary)
- Audit pass criteria in detail
- Whether "In production" consent works for a single owner without Google app verification
- The "altered or synthetic" disclosure rules (which content needs the flag)
- Whether API uploads of vertical files under 3 minutes are classed as Shorts
- Related video on Shorts, end screens and cards via API (inferred "no" from the resource list only)
- Analytics API data delay and whether it shares the Data API quota
- Impressions and click-through rate from the API (not found; assumed Studio-only)
- The lower 500-subscriber YPP tier
- Copyright rules for match footage and screenshots
- Later; Publer, Metricool, Buffer YouTube/TikTok/Instagram publishing via their APIs; current live prices
- Creator data on 1 vs 3+ Shorts a day
- Vercel function limits for large uploads

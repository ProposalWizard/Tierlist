# Zernio adapter notes (API v2)

Checked 25 December 2026 against Zernio's docs, OpenAPI file, pricing and legal pages. Nothing here was tested with a real account or a real post. "Docs say" is the level of proof for everything. Unproven items are listed at the end.

- Base URL: `https://api.zernio.com/v2`
- Docs: https://docs.zernio.com/llms.txt (add `.md` to any page). Spec: https://zernio.com/openapi-v2.json
- Example ids and values below are made up. Field names are from the docs and spec.
- Platform value for X is `"twitter"`. TikTok is `"tiktok"`.

## 0. The short version

- TikTok direct posts on a new Zernio connection go out **public** (section 6). Send one real test post to prove it.
- 2 connected accounts are free. 4 accounts cost $12 a month. X API calls are extra, paid from a prepaid balance.
- Give Zernio an https link to the video. No upload step is needed.
- Always send `Idempotency-Key` on `POST /v2/posts`.

## 1. Auth, errors, idempotency, rate limits

### Auth

```
Authorization: Bearer sk_...      (full key)
Authorization: Bearer zrk_...     (restricted key)
```

Create a limited key with `POST /v2/api-keys`:

```json
{ "name": "content-hub", "expiresIn": 365, "scope": "profiles", "profileIds": ["<profileId>"],
  "permission": "read-write", "disabledResourceGroups": [] }
```

- `name` is required. `expiresIn` is in days; leave it out for no expiry.
- `scope`: `full` or `profiles`. `permission`: `read-write` or `read`.
- `disabledResourceGroups` (max 15) makes a `zrk_` key. Also: `canCreateProfiles`, `workspaceId`.
- The `201` answer holds `id`, `keyPreview`, `permission`, `scope`, `expiresAt` and `key`. `key` is shown once.
- Delete or read one: `DELETE` / `GET /v2/api-keys/{keyId}`.
- Check a key: `GET /v2/auth/verify` returns `apiKeyId`, `key{id,permission,scope,profileIds,disabledResourceGroups}`, `user`, `team{ownerId,plan}`, `workspace`, `access{readOnly,restricted,...}`, `limits{requestsPerMinute,remaining,resetAt}`.

### Errors

```json
{ "error": { "code": "invalid_field_value", "type": "invalid_request_error", "message": "...",
  "param": "scheduledFor", "issues": [], "details": {}, "requestId": "req_...", "retryable": false,
  "docUrl": "https://docs.zernio.com/v2/errors" } }
```

Branch on `code` and `type`, never on `message`. Unknown request fields are refused.

| HTTP | code | Meaning / what to do |
|---|---|---|
| 400/422 | `unknown_field`, `missing_required_field`, `invalid_field_value`, `mutually_exclusive_fields`, `invalid_json_body` | Fix the request |
| 401 | `invalid_credentials` | Bad key |
| 403 | `insufficient_permissions`, `account_read_only` | Key too limited |
| 404 | `account_not_found`, `post_not_found` | |
| 401/409 | `reconnect_required`, `account_disconnected` | Person must reconnect |
| 409 | `account_parked` | |
| 409 | `duplicate_content` | `details.existingPostId` |
| 409 | `idempotency_conflict` | Same key still running; wait `Retry-After` |
| 422 | `idempotency_key_reused` | Same key, different body |
| 422 | `account_restricted` | Platform restricted the account |
| 402 | `insufficient_balance` | `details.fundingUrl` |
| 402/403 | `payment_required` | Also `usage_limit_reached`, `workspace_billing_required` |
| 429 | `rate_limited` | Wait `Retry-After` |
| 502 or platform 4xx | `platform_api_error` | Platform refused |
| 500/503 | `internal_error`, `temporarily_unavailable` | Retry with the same key |

### Idempotency

- Header `Idempotency-Key`, max 255 characters. **Required** on `POST /v2/posts`, profile create, webhook create and external-post sync. `POST /v2/api-keys` takes none.
- Kept 24 hours. Only 2xx answers are stored. A replay has header `Idempotent-Replayed: true`.
- Separate guard: the same content and media to the same account within 24 hours gives `409 duplicate_content`. Failed and cancelled posts do not count.
- Adapter rule: one key per hub job, reused on every retry of that job.

### Rate limits

- Per workspace (all keys share): 60 requests a minute with 0 to 2 connected accounts, 600 with 3 to 1,000.
- Headers: `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` (unix seconds), `Retry-After`.
- 429 body: `code: "rate_limited"`, `details{scope,limit,window,retryAfterSeconds}`. `scope` is `minute` or `in_flight`.
- In-flight caps include: list 20, write 30, job 5.
- Posting speed: 25 posts an hour per account (held, not rejected). Daily per account: X 50; TikTok 15 videos + 15 photos (rolling 24 h, Business lane); TikTok also max 6 of each kind a minute; Instagram 100; Facebook 250; others 50.
- A workspace with **no billing set up**: keys can read, but writes return `402 workspace_billing_required`. Set billing up in the dashboard when you connect the first account.

## 2. Profiles and connecting accounts

A profile is a free folder for accounts. It can hold several TikTok accounts.

```
POST /v2/profiles          Idempotency-Key: <uuid>
{ "name": "Team", "timezone": "Europe/London" }
-> 201 { "id": "prof_1", "name": "Team", "timezone": "Europe/London", "externalId": null, ... }
```

Also `GET /v2/profiles` and `GET|PATCH|DELETE /v2/profiles/{profileId}`. `externalId` and `contentRetention` are optional on create.

### Connect (hosted link, redirect back to our site: yes)

```
POST /v2/connections
{ "platform": "tiktok", "profileId": "prof_1", "redirectUrl": "https://hub.example.com/connected" }
-> 201 { "id": "conn_1", "platform": "tiktok", "profileId": "prof_1",
         "status": "awaiting_authorization", "accountIds": [],
         "authUrl": "https://...", "createdAt": "...", "expiresAt": "..." }
```

- Send the person to `authUrl`. It is only in this answer. They have 3 hours (30 minutes behind a `welcome` screen).
- `redirectUrl` is optional; without it they land on a Zernio page. `profileId` is optional if the key reaches exactly one.
- Other options: `welcome`, `brandName`, `logoUrl`, `primaryColor`, `welcomeTheme`, `scopes` (`posting`, `analytics`, `comments`, `messaging`, `ads`), `reconnectAccountId`, `expectedUsername`, `expectedPlatformUserId`, `phoneHandoff` (not with `redirectUrl`).
- TikTok and X have no extra selection step.
- Success query parameters on our URL: `connectionId`, `connected`, `profileId`, `accountId`, `username`, `request_id`, `stage`, sometimes `missing_permissions`, `accountNotice=already_connected`, `billingNotice=x_balance_required`.
- Failure parameters: `connectionId`, `error`, `platform` (no `connected`). TikTok ones include `missing_tiktok_permissions`, `reconnect_account_mismatch`, `oauth_denied` (with `platform_error=server_error`).
- Do not trust the query string. Read `GET /v2/connections/{connectionId}`: `status` is `awaiting_authorization`, `awaiting_selection`, `connected`, `failed` (`error.code`, `error.message`) or `expired`.
- The TikTok consent screen shows Zernio's app, not ours.
- X: prepaid-balance accounts connect free; monthly-invoice accounts need a card (`402`, `details.paymentReason: "twitter_passthrough"`).
- A third account with no card gives `402 free_tier_exceeded`.

### List accounts

```
GET /v2/accounts?profileId=prof_1&platform=tiktok,twitter&status=connected&limit=50
-> 200 { "data": [ { "id": "acc_1", "platform": "tiktok", "profileId": "prof_1",
   "platformUserId": "...", "username": "teamclips", "displayName": "Team Clips",
   "profilePicture": "...", "profileUrl": "...", "status": "connected", "platformStatus": "active",
   "isActive": true, "needsReconnection": false, "tokenExpiresAt": "...", "isEnabled": true,
   "followersCount": 1200, "followersLastUpdated": "...", "xCapabilities": {...} } ],
   "pagination": { "nextCursor": null, "hasMore": false } }
```

- `status`: `connected`, `disconnected`, `parked`. `limit` 1 to 100. Also `cursor`, `include=total`.
- A past `tokenExpiresAt` is normal for TikTok and X. Do not treat it as broken.

### Lost connection

- `needsReconnection: true` or `status: "disconnected"` on the account.
- `GET /v2/account-health?profileId=&platform=&status=healthy|warning|error&include=summary`, or `GET /v2/accounts/{accountId}/health`. Fields include `status`, `needsReconnect`, `canPost`, `canFetchAnalytics`, `tokenValid`, `issues[]`, `disconnectReason`, `unhealthySince`.
- Webhooks `account.disconnected` (`disconnectionType`: `intentional` or `unintentional`), `account.restricted`, `account.recovered`.
- Scheduled posts for that account show `platforms[].hold.reason` = `account_inactive` or `account_parked`.
- Fix: `POST /v2/connections` with `reconnectAccountId`. The account id stays the same.

## 3. Media

**Yes, a public https link is enough.** Rules for `mediaItems[].url`:

- Public HTTPS that returns the file bytes with the right `Content-Type`. No HTML page, no redirect to HTML, fast host.
- Dropbox, OneDrive and iCloud links fail. A Google Drive "anyone with link" link works.

Presigned upload (if we have no public host):

```
1) POST /v2/media/uploads   { "filename": "clip.mp4", "contentType": "video/mp4", "size": 48000000 }
   -> 201 { "id": "up_1", "uploadUrl": "https://...", "url": "https://media.zernio.com/temp/...", "expiresIn": 3600 }
2) PUT <uploadUrl>   Content-Type: video/mp4   (same as step 1, no Authorization header)  -> 200
3) POST /v2/media/uploads/up_1/complete   -> 200 { "url": "https://...", "status": "completed" }
```

- Max 5 GB. Unused uploads expire after 7 days. Small files (to 4.48 MB) can go as multipart `file`.
- Dry checks: `POST /v2/media/validations`, `POST /v2/posts/validations`.

| | TikTok | X |
|---|---|---|
| Video types | MP4, MOV, WebM | MP4, MOV |
| Video size | 4 GB | 512 MB |
| Video length | 3 s to 10 min | at least 0.5 s; max is set by X per account |
| Video shape | 9:16, 1080x1920 advised, H.264, 23 to 60 fps | 32x32 to 1920x1200, 1:3 to 3:1, 60 fps, 25 Mbps |
| Per post | 1 video, or up to 35 photos (never mixed) | 1 video, or 1 GIF (15 MB), or up to 20 images (5 MB each) |
| Photos | JPEG/PNG/WebP, 20 MB each, scaled to 1080x1920 | |
| Text | caption 2,200; photo title 90 (cut off, hashtags removed); photo description 4,000 | 280 free, 25,000 Premium; a URL counts 23, an emoji 2 |

Zernio compresses files over a platform limit, but videos over 200 MB may not be compressed.

## 4. Creating a post

`POST /v2/posts` with `Authorization`, `Content-Type: application/json`, `Idempotency-Key`.

### Scheduled, different text per platform

```json
{
  "content": "Default text",
  "mediaItems": [ { "type": "video", "url": "https://media.example.com/clip.mp4" } ],
  "scheduledFor": "2026-12-27T18:00:00",
  "timezone": "Europe/London",
  "externalId": "hub-job-123",
  "platforms": [
    { "platform": "tiktok", "accountId": "acc_1", "customContent": "TikTok text #football",
      "platformOptions": { "privacyLevel": "PUBLIC_TO_EVERYONE", "allowComment": true,
        "allowDuet": true, "allowStitch": true, "videoMadeWithAi": false,
        "commercialContentType": "none", "videoCoverTimestampMs": 1500 } },
    { "platform": "twitter", "accountId": "acc_2", "customContent": "X text" }
  ]
}
```

- Answer `201` (scheduled) with `Location: /v2/posts/{id}`. Answer `202` if due now, with `Location: /v2/jobs/job_post_{id}`.
- **Post now:** drop `scheduledFor` and send `"publishNow": true` (it wins over `scheduledFor`).
- `scheduledFor` with `Z` or an offset is an exact instant. Without one it is read in `timezone`. A past time publishes at once.
- No `publishNow` and no `scheduledFor` gives a **draft**. `isDraft: true` wins over the others.
- Other body fields: `title`, `requiresApproval`, `visibility`, `tags`, `hashtags`, `mentions`, `metadata`, `recycling`, `queuedFromProfile`, `queueId`, `profileId`. `externalId` max 255.
- `mediaItems[]` also takes `thumbnail`, `title`, `altText`, `subtitles[{url,language}]`. `type`: `image`, `video`, `gif`, `document`.
- `platforms[]` also takes `customMedia[]` and its own `scheduledFor`.
- Options must be inside `platforms[].platformOptions`. `tiktokSettings`, `platformSpecificData` or snake_case give `400 unknown_field`.

### Response

```json
{ "id": "post_1", "status": "scheduled", "content": "...", "title": null, "profileId": "prof_1",
  "externalId": "hub-job-123", "scheduledFor": "...", "timezone": "Europe/London",
  "mediaItems": [ ... ],
  "platforms": [ { "id": "leg_1", "platform": "tiktok", "accountId": "acc_1", "username": "teamclips",
      "status": "pending", "scheduledFor": "...", "publishedAt": null,
      "platformPostId": null, "platformPostUrl": null, "error": null, "platformError": null,
      "publishAttempts": 0, "platformOptions": { } } ],
  "metadata": {}, "createdAt": "...", "updatedAt": "...", "warnings": [] }
```

Leg extras: `error{message,category,source}`, `platformError{code,subcode,reason,publishId,requestId,message}`, `customContent`, `removedFromPlatformAt`, `hold{reason}`, `deferral{reason: tiktok_daily_cap|tiktok_minute_cap, estimatedPublishAt, queuePosition}`.

### TikTok `platformOptions` (all optional)

| Field | Default | Notes |
|---|---|---|
| `privacyLevel` | `PUBLIC_TO_EVERYONE` | Also `MUTUAL_FOLLOW_FRIENDS`, `FOLLOWER_OF_CREATOR`, `SELF_ONLY`. Business lane videos: public only, else 400 unless `draft` |
| `allowComment` | true | Forced false if the creator turned it off |
| `allowDuet`, `allowStitch` | true | Video only. Same forcing |
| `videoCoverTimestampMs` | 1000 | Cover frame |
| `thumbnailUrl` | | JPG/PNG/WebP up to 20 MB; replaces the frame |
| `videoMadeWithAi` | false | AI label. Business lane direct photo post with `true` gives 400 |
| `commercialContentType` | `none` | `brand_organic` or `brand_content` (the latter cannot be `SELF_ONLY`) |
| `isBrandOrganicPost`, `brandPartnerPromote` | | Never set `brandPartnerPromote` false against `commercialContentType` |
| `draft` | false | Send to the creator's inbox instead of publishing |
| `contentPreviewConfirmed`, `expressConsentGiven` | `expressConsentGiven` true | |
| `description`, `photoCoverIndex` (0), `autoAddMusic` (true) | | Photo posts |
| `musicSoundInfo{musicSoundId, musicSoundVolume, musicSoundStart, musicSoundEnd}` | | Business lane only; ids from `GET /v2/accounts/{accountId}/sounds` |
| `videoOriginalSoundVolume`, `locationId` + `locationName`, `isAdsOnly` | | |

- **Photo carousel:** several `type: "image"` items, up to 35.
- **Draft / inbox:** `draft: true`. It lands in the app under Inbox > System notifications (Business lane). Video drafts carry no caption or cover. Status reads `published` at handover although nothing is public. No `platformPostUrl` until the creator posts. Max 5 pending drafts per 24 h. Needs fast-start MP4 up to 1080x1920, TikTok app 31.8+. This is not the same as post-level `isDraft`.
- **What the account allows:** `GET /v2/accounts/{accountId}/publishing-limits?mediaType=video` returns `canPostMore`, `creator{nickname,avatarUrl,isVerified}`, `privacyLevels[{value,label}]`, `postingLimits{maxVideoDurationSec,interactionSettings{allow_comment{enabled,required,default,label},allow_duet,allow_stitch}}`, `commercialContentTypes[{value,label,requires}]`.
- **Pre-check:** `POST /v2/posts/validations` (same body) returns `destinations[].tiktokDirectPost{canPublish,reason}`.

### X `platformOptions`

| Field | Notes |
|---|---|
| `threadItems[{content,mediaItems}]` | First item is the root. Top-level `content` is then NOT posted |
| `replyToTweetId` | Only your own posts, or posts that mention you |
| `quoteTweetId` | Same limit; not with media or poll |
| `replySettings` | `following`, `mentionedUsers`, `subscribers`, `verified`; leave out for everyone |
| `poll{options (2 to 4, 25 chars), durationMinutes (5 to 10080)}` | Not with media, thread or quote |
| `longVideo` | Paid X accounts only |
| `communityId`, `mediaTaggedUsers` (10, photos), `geoRestriction{countries}`, `paidPartnership`, `madeWithAi`, `sensitiveMedia{adultContent,graphicViolence,other}`, `article{title,content_state,mode,cover}` | |

X rejects duplicate text. After a rate-limit message wait 10 minutes (the wait doubles). 10 failures in an hour pauses the account.

### Other platforms, if ever

- **YouTube:** `title` (100), `visibility` public/private/unlisted (default public), `madeForKids`, `containsSyntheticMedia`, `firstComment`, `notifySubscribers`, `categoryId` (22), `playlistId`, `tags`, `thumbnailUrl`, `defaultLanguage`, `defaultAudioLanguage`, `localizations`. Vertical or square up to 3 minutes becomes a Short.
- **Instagram** (Business or Creator account): `contentType` story, `shareToFeed`, `collaborators` (3), `firstComment`, `trialParams{graduationStrategy}`, `userTags`, `productTags`, `audioName`, `audioConfiguration`, `muteAudio`, `thumbOffset`, `thumbnailUrl`, `isAiGenerated`, `isPaidPartnership`, `brandedContentSponsors`, `commentsEnabled`, `locationId`, `poll`.
- **Facebook Page:** `contentType` story or reel, `title`, `firstComment`, `isAiGenerated`, `pageId`, `albumId`, `geoRestriction`, `collaborators`, `draft`, `carouselCards`, `carouselLink`, `textFormatPresetId`.

### Edit, cancel, retry

| Action | Call | Rules |
|---|---|---|
| Edit | `PATCH /v2/posts/{postId}` | Draft, scheduled, failed, partial, cancelled. Published: only `externalId`. `mediaItems` replaces the list |
| Cancel | `DELETE /v2/posts/{postId}` -> `{"id":"...","deleted":true}` | Any unpublished post. Do it at least 1 minute before the time |
| Retry | `POST /v2/posts/{postId}/retries`, body `{"platforms":[{"platform":"tiktok","accountId":"acc_1"}]}` (optional) -> `202` job | Only `failed` or `partial`, else 409 |
| Unpublish | `POST /v2/posts/{postId}/platform-deletions` | X, Facebook, YouTube and others. **Not TikTok or Instagram** |
| Edit live text | `POST /v2/posts/{postId}/edits` | X: Premium and within 1 hour. Not TikTok |

Before retrying a TikTok post that failed with "TikTok did not confirm whether the post was published", check the account: it may be live.

## 5. Status, webhooks, polling

Post `status`: `draft`, `pending_approval`, `scheduled`, `publishing`, `published`, `partial`, `failed`, `cancelled`.
Per-account `platforms[].status`: `pending`, `processing`, `uploading`, `published`, `failed`, `cancelled`.

- The live link is `platforms[].platformPostUrl`; the platform id is `platforms[].platformPostId`.
- TikTok can stay `uploading` up to 48 hours. The link can arrive minutes after publish (event `post.tiktok.url_resolved`).
- `error.category`: `auth_expired`, `user_content`, `user_abuse`, `platform_rate_limit`, `quota_exhausted`, `account_issue`, `platform_rejected`, `platform_error`, `system_error`, `unknown`. `error.source`: `user`, `platform`, `system`.

Common TikTok messages in `platforms[].error.message`: "You have created too many posts in the last 24 hours via the API."; "TikTok flagged this post as potentially risky..."; "Duplicate content detected..."; "TikTok direct posting is at capacity right now..." (old developer-app lane only).

### Polling

- `GET /v2/posts/{postId}`
- `GET /v2/posts?status=&platform=&accountId=&profileId=&fromDate=&toDate=&externalId=&updatedSince=&sort=&limit=&cursor=&include=total&fields=`
- `GET /v2/jobs/{jobId}` -> `{ "id", "status": "queued|running|succeeded|failed", "progress": {"done","total"}, "type": "post_publish", "result": {"postId"}, "errors": [{"legId","platform","message"}], "heldUntil": [] }`. The job is `failed` if any account failed.

### Webhooks

```
POST /v2/webhooks        Idempotency-Key: <uuid>
{ "name": "hub", "url": "https://hub.example.com/zernio",
  "events": ["post.platform.published","post.platform.failed","post.partial",
             "post.tiktok.url_resolved","account.disconnected"] }
-> 201 { "id": "wh_1", "name": "hub", "url": "...", "events": [...], "isActive": true,
         "hasSecret": true, "payloadVersion": 2, "secret": "whsec_..." }
```

Optional: `secret`, `isActive`, `customHeaders`, `disabledResourceGroups`, `profileIds`, `accountIds`. Max 50. `name` 1 to 50 characters. Secret again: `GET /v2/webhooks/{id}/credentials`. Test: `POST /v2/webhooks/{id}/tests`.

Events: `post.scheduled`, `post.published`, `post.failed`, `post.partial`, `post.cancelled`, `post.pending_approval`, `post.recycled`, `post.platform.published`, `post.platform.failed`, `post.platform.deleted`, `post.tiktok.url_resolved`, `account.connected`, `account.disconnected`, `account.recovered`, `account.restricted`, `account.rate_limited`, `account.permissions_changed`, `post.external.created|updated|deleted`, `post.tracking_completed`.

Body:

```json
{ "id": "evt_1", "type": "post.platform.published", "apiVersion": 2,
  "createdAt": "...", "data": { "object": { } } }
```

`data.object` is the post or the account. Also possible: `dataTruncated`, `test`.

Signature (Standard Webhooks):

- Headers: `webhook-id`, `webhook-timestamp` (unix seconds), `webhook-signature` (`v1,<base64>`).
- Signed text: `{webhook-id}.{webhook-timestamp}.{raw body}`.
- HMAC-SHA256. Key = base64-decode of the secret after `whsec_` (a secret without that prefix is used as UTF-8 bytes).
- In a Worker use `crypto.subtle` on the raw body. Reject old timestamps.
- Do not use the v1 `X-Zernio-Signature` hex scheme.

Answer 2xx within 5 seconds. Drop repeats by `id`. Up to 7 attempts over about 51 hours; other 4xx answers are dropped at once; an endpoint failing for 3 days is disabled.

## 6. Does a TikTok post go out public?

**Yes, on a new connection, per the docs.** From https://docs.zernio.com/platforms/tiktok :

> "New connections through Zernio's TikTok app use the TikTok for Business app."

> "On an account connected through TikTok's Business app, a video direct post is public and any other level is rejected"

> "Business app accounts publish videos as public only, and [Creator Inbox drafts] are the only route to a non-public video. Photo posts keep every level the creator allows on both lanes."

> "Omitted, the post is public when the creator allows it."

https://docs.zernio.com/platforms/tiktok/fields :

> "Business app accounts publish videos as public only: another value on a video is refused with `400` unless `draft: true`."

FAQ, https://zernio.com/tiktok :

> "TikTok's Content Posting API approval can take days to weeks. With Zernio, you don't need it. Get your API key and start posting immediately."

https://zernio.com/tiktok-api : "Videos publish public, or go to drafts for any other audience."

- It goes to the inbox only if we send `draft: true`.
- The docs do not say in one sentence that a plain personal or creator account gets public posting on this lane. The FAQ page says the service works with Creator and Business accounts. Test one post.

### TikTok's own limits

- Zernio cap: 15 videos and 15 photos per account per rolling 24 h. TikTok has its own limit too.
- TikTok's developer guidelines (https://developers.tiktok.com/doc/content-sharing-guidelines) say Direct Post is "typically around 15 posts per day/ creator account", shared across apps. Those rules are for the Content Posting API, not the Business API.
- Same page: unaudited apps post only as `SELF_ONLY`, to private accounts, for up to 5 users a day. Zernio's app is past that step per its own pages. This is why an app of our own would fail.
- Privacy options offered come from the account: read `publishing-limits`. Business lane video lists only public.
- Old developer-app connections share an app-wide daily cap on posting accounts; teams with no payment method lose new slots first. Business-app connections are exempt. Reconnecting moves an account to the Business app.

## 7. Analytics

`GET /v2/metrics/posts?accountId=acc_1&fromDate=2026-12-01&toDate=2026-12-25`

- Filters: `postId`, `platformPostId` (to 100), `accountId` (to 25), `profileId`; `origin=all|zernio|external`; `metrics`, `sort`, `include=post,total,retentionCurve`; `granularity=day` (one post); `limit` 1 to 100, `cursor`, `changedSince`. Default last 90 days, max 366.

```json
{ "data": [ { "postId": "post_1", "externalPostId": "...", "accountId": "acc_1", "platform": "tiktok",
    "platformPostId": "...", "platformPostUrl": "...", "publishedAt": "...", "lastSyncedAt": "...",
    "syncStatus": "synced", "metrics": { "views": 100, "likes": 5 } } ],
  "pagination": { "nextCursor": null, "hasMore": false },
  "meta": { "stale": false, "analyticsOff": [], "syncRequestedAccountIds": [] } }
```

`postId` is null for posts not made through Zernio. `syncStatus`: `synced`, `pending`, `unavailable`.

| | TikTok | X |
|---|---|---|
| Basic | views, likes, comments, shares | impressions, likes, comments, shares (reposts + quotes), saves (bookmarks), clicks, engagementRate |
| Video | Business lane: reach, saves, averageWatchTime, totalWatchTime (ms), completionRate, retentionCurve | `views` is media views only (0 on text and images). No watch time |
| Other | profileViews, follows, clicks, websiteClicks, impressionSources, audienceTypes, audienceCountries | |

- Freshness: post numbers cached 60 minutes; numbers over 90 minutes old are queued for refresh. TikTok Business extras arrive 24 to 48 hours after publish and only for posts active in the last 7 days (a new post reads zero).
- **X analytics is off by default** on usage plans. Turn on: `PATCH /v2/accounts/{accountId}` `{"xCapabilities":{"analytics":true}}`. Reads cost $0.005 each; only the first 7 days of a post are refreshed.
- Followers: `followersCount` on the account, or `GET /v2/metrics/accounts?accountId=&metrics=followers&granularity=day` -> `data[{date,accountId,platform,profileId,username,metrics}]`.
- TikTok account detail: `GET /v2/metrics/insights?accountId=` (follower_count, likes_count, video_count, followers gained/lost, daily video_views, likes, comments, shares, profile_views). Latest day is yesterday. 120 calls an hour per account.
- Posts made outside Zernio: `GET /v2/external-posts?accountId=&platform=&fromDate=&toDate=&timezone=&includeZernioPosts=` -> `data[{id,accountId,platform,platformPostId,platformPostUrl,content,publishedAt,mediaType,thumbnailUrl}]`. Force a sync: `POST /v2/accounts/{accountId}/external-posts/syncs` (Idempotency-Key, optional `{"url"}` or `{"postId"}`) -> `202` job. Background sync about every 90 minutes.
- Extra cost: none for TikTok. X only the API reads.

## 8. Cost today

Sources: https://zernio.com/pricing, https://docs.zernio.com/pricing , /pricing/social, /pricing/balance.

| Connected accounts | Price per account per month |
|---|---|
| 1 to 2 | free (a $12 monthly credit) |
| 3 to 10 | $6 |
| 11 to 100 | $3 |
| 101+ | $1 |

Billed per account per day. Unlimited posts, all features, no contract.

| X call | Price |
|---|---|
| Create a post | $0.015 |
| Create a post with a link | $0.200 |
| Read a post | $0.005 |
| Read a DM / send a DM | $0.010 / $0.015 |

- No separate video price is listed.
- X is paid from a **prepaid balance**: minimum top-up $5, VAT where it applies, not refundable, never expires. Saved card needed to add funds. At $0 a scheduled X post waits 24 hours, then fails.
- **Auto top-up is on by default** on new accounts: under a $5 balance it charges the card back up to $20. Set a monthly limit or turn it off.
- Card needed before a third account.

| Our setup | Zernio fee | X example, 30 posts a month |
|---|---|---|
| (a) TikTok + X | $0 | $0.45 without links, $6.00 with links ($5 first top-up) |
| (b) TikTok x2 + X + 1 more | 4 x $6 - $12 = **$12** | same X costs on top |

## 9. Disconnect, delete, terms

```
DELETE /v2/accounts/{accountId}            -> 202 job { "id", "status", "progress", "type", "result", "errors" }
DELETE /v2/accounts/{accountId}?purge=true -> no grace period
```

- Without `purge` there is 1 hour of grace (`result.gracePeriodEndsAt`). Then scheduled posts are cancelled. A repeat without `purge` gives 404.
- Delete a profile with `DELETE /v2/profiles/{profileId}`.
- Privacy policy (https://zernio.com/privacy-policy): data deleted or anonymised within 30 days of account deletion or a deletion request (contact form).
- Terms (https://zernio.com/tos, updated 22 December 2026): ZERNIO SOFTWARE SL, Spain, Spanish law. They say they "may terminate or suspend your account ... immediately, without prior notice or liability, for any reason whatsoever". Fees are non-refundable except where law requires. Service is "as is". 30 days notice of material changes. A data processing agreement applies automatically.
- Content ownership: the terms cover Zernio's own rights; I found nothing that says who owns our videos.
- Platform bans still apply. Zernio sends `account.restricted`.

## 10. Alternatives

| | Zernio | Post for Me | Upload-Post | Buffer |
|---|---|---|---|---|
| 2 to 4 accounts, per month | $0 to $12, plus X calls | $10 flat (unlimited accounts, 1,000 posts) | $24 ($16 paid yearly), 5 profiles. Free plan has **no TikTok** | Free for up to 3 channels; 4 channels about $24 monthly ($6 each) or $20 paid yearly ($5 each) |
| X cost | per call | included: of 1,000 posts, 420 may go to X, 20 of them with a link (from 4 Jan 2027) | included: $0.80 a day allowance; links need a $19 add-on (50 a month) | no extra fee listed |
| TikTok public | Yes, docs say (Business app) | Yes: audited app, default `public` | Yes: `privacy_level` including public, paid plans | Automatic publishing; API has no privacy field, so public is not stated |
| API | REST, idempotency key, signed webhooks, full limits docs | REST, simple, webhooks, 5/s and 40/min; no idempotency key found | REST, large surface (ads, DMs) | GraphQL; 10 queued posts per channel on Free; 1,000 requests per channel a month; no post webhooks found; channels are connected in Buffer's site |
| Analytics | Views etc., TikTok watch time on Business lane; X reads billed | TikTok 4 counts (`tiktok`) or detailed (`tiktok_business`); X likes, comments, views, shares | Included | TikTok watch time; personal key only; free plan window 31 days |

Sources: https://www.postforme.dev/pricing , https://docs.postforme.dev/llms-full.txt , https://www.upload-post.com/pricing , https://docs.upload-post.com/llm.txt , https://buffer.com/pricing.md , https://developers.buffer.com/llms.txt .
"Late" appears to be Zernio's old name (its docs still mention `X-Late` headers), so it was not compared. Ayrshare starts at $149 a month, so it is out.

**Recommendation:** use Zernio, because it is free for TikTok + X ($12 for four accounts), takes a video link and has idempotency keys and signed webhooks. Keep Post for Me ($10 flat) as the fallback if the test post is not public or X link costs grow.

## NOT CONFIRMED

1. A plain personal or creator TikTok account gets a public post through the Business app lane in practice. Test one video first.
2. What happens when that TikTok account is set to private.
3. TikTok's own daily cap on the Business API (its docs page would not load).
4. How far back older TikTok and X posts are imported after connecting.
5. Whether X bills media upload separately.
6. Whether a new free workspace with no card counts as "billing set up" for API writes. The docs say the first 2 accounts need no card and billing is set up in the connect step.
7. Who owns uploaded content (not stated in the terms I read).
8. Alternatives were checked only on their own pages, not tested.

## Source pages

- https://docs.zernio.com/llms.txt and llms-full.txt
- https://docs.zernio.com/platforms/tiktok , /tiktok/posts , /tiktok/fields , /tiktok/media , /tiktok/analytics , /platforms/twitter
- https://docs.zernio.com/guides/connecting-accounts , /guides/media-uploads , /guides/post-lifecycle , /guides/idempotency , /guides/error-handling , /guides/rate-limits
- https://docs.zernio.com/v2/errors , /webhooks , /pricing , /pricing/social , /pricing/billing , /pricing/balance , /pricing/payment-method-required
- https://zernio.com/openapi-v2.json , /pricing , /tos , /privacy-policy , /tiktok , /tiktok-api
- https://developers.tiktok.com/doc/content-sharing-guidelines

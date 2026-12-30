# Provider notes: YouTube, Instagram, Facebook Pages

Checked against the official docs on 25 December 2026. Source URLs and their "last updated" dates are at the end.

Markers: **NOT CONFIRMED** = the docs do not say. **CONFLICT** = two official pages disagree. **(inference)** = our reasoning, not a doc statement.

## 0. Read this first

| # | Trap | Detail |
|---|------|--------|
| 1 | YouTube: the unverified-project private lock is gone, and omitting `privacyStatus` now means **public** | Always send `status.privacyStatus` |
| 2 | `videos.insert` has its own quota bucket: **100 calls/day** per project | Not the 10,000-unit pool |
| 3 | `videos.update` **clears** fields you leave out; `snippet` needs `title` + `categoryId` | Read, merge, write |
| 4 | Analytics `reports.query` needs `youtube.readonly` as well as `yt-analytics.readonly` | |
| 5 | Facebook "reach" and "impressions" metric names are dead | Use `*_media_view` names |
| 6 | Instagram publish limit: docs say 50 **and** 100 per 24 h | Read it from the API |
| 7 | An Instagram app uses Facebook Login **or** Instagram Login, not both | |
| 8 | A Meta app in Development mode: what it posts is visible only to people with a role on the app | |

Changes needed from our current code (`lib/publish/`): Graph default `v23.0` (works until 8 Oct 2027; latest is **v27.0**); `youtube.ts` scopes lack `youtube.force-ssl` (needed to edit, delete, reply); its comment about uploads being locked private is out of date; `meta.ts` maps `post_impressions_unique` to reach, and that metric has been removed.

---

# YOUTUBE

## 1. OAuth (web server flow)

Authorize (redirect the browser):

```
https://accounts.google.com/o/oauth2/v2/auth
  ?client_id=...&redirect_uri=https://hub.example.com/oauth/youtube
  &response_type=code
  &scope=<space separated>
  &access_type=offline        // needed for a refresh token
  &prompt=consent             // forces a new refresh token on re-connect
  &include_granted_scopes=true
  &state=<csrf>
```

Redirect URIs: HTTPS only (localhost excepted), no raw IPs, no fragments. Optional: `login_hint`, `enable_granular_consent`.

Exchange and refresh: `POST https://oauth2.googleapis.com/token`, form encoded.

```
code, client_id, client_secret, redirect_uri, grant_type=authorization_code
-> {"access_token":"...","expires_in":3599,"refresh_token":"...","scope":"...","token_type":"Bearer"}

client_id, client_secret, refresh_token, grant_type=refresh_token
-> {"access_token":"...","expires_in":3599,"scope":"...","token_type":"Bearer"}
```

- Users can untick scopes: compare the returned `scope` with what you asked for.
- A dead token returns `invalid_grant`: mark the account as "reconnect".

### Refresh token lifetime

| App state (External user type) | Refresh token |
|---|---|
| Testing | Expires after **7 days** (unless only name/email/profile scopes). Max 100 test users |
| In production, unverified | No 7-day expiry. "Unverified app" warning screen; cap of 100 new users over the app's lifetime |
| In production, verified | No warning. Sensitive-scope verification takes up to 10 days |

It also stops working if: revoked; unused for 6 months; time-based access expired; admin restrictions; or more than **100 live refresh tokens** exist per Google account per client id (oldest is dropped silently). A password change only matters for Gmail scopes.

There is also a "Personal mode" user type (creator's own account only). Not usable for a team.

### Scopes

| Action | Accepted scopes (any one) |
|---|---|
| Upload (`videos.insert`) | `youtube.upload`, `youtube.force-ssl`, `youtube` |
| Set thumbnail | `youtube.upload`, `youtube.force-ssl`, `youtube` |
| Edit (`videos.update`) | `youtube.force-ssl`, `youtube` (**not** `youtube.upload`) |
| Delete | `youtube.force-ssl`, `youtube` |
| Read private video status | `youtube.readonly`, `youtube.force-ssl`, `youtube` |
| Read comments | public videos: API key is enough |
| Reply to comments | **`youtube.force-ssl` only** |
| Analytics queries | `yt-analytics.readonly` **and** `youtube.readonly` |
| Reporting jobs | `yt-analytics.readonly` |

(`youtubepartner` is also accepted on several; content owners only.)

**Request these three** (full URLs `https://www.googleapis.com/auth/...`):

```
youtube.force-ssl  yt-analytics.readonly  youtube.readonly
```

The `reports.query` page says requests "now require access to the ... youtube.readonly scope". Whether `force-ssl` implies it is NOT CONFIRMED, so ask for all three. Revenue scope is not needed.

## 2. Resumable upload

### Start

```
POST https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status&notifySubscribers=false
Authorization: Bearer <token>
Content-Type: application/json; charset=UTF-8
X-Upload-Content-Length: 104857600
X-Upload-Content-Type: video/mp4

{"snippet":{"title":"...","description":"...","tags":["football"],"categoryId":"17","defaultLanguage":"en"},
 "status":{"privacyStatus":"private","publishAt":"2027-01-02T17:00:00Z",
           "selfDeclaredMadeForKids":false,"containsSyntheticMedia":false,
           "embeddable":true,"license":"youtube","publicStatsViewable":true},
 "paidProductPlacementDetails":{"hasPaidProductPlacement":false}}

-> 200 OK,  Location: <session URL>
```

If you send `paidProductPlacementDetails`, add it to `part=`. Every body object must be listed in `part`.

### Send the bytes

```
PUT <session URL>
Content-Length: 8388608
Content-Type: video/mp4
Content-Range: bytes 0-8388607/104857600

-> 308 Resume Incomplete
   Range: bytes=0-8388607
last chunk -> 201 Created + full video resource (treat 200 and 201 as success)
```

- Chunk size: a **multiple of 256 KB**, all chunks the same size except the last. Single-request upload is also allowed (and preferred by the docs).
- Send the next chunk from `Range` end + 1, not from what you sent. Ranges are contiguous only.

How much arrived:

```
PUT <session URL>
Content-Length: 0
Content-Range: bytes */104857600
-> 308 with Range: bytes=0-999999   (no Range header = nothing received)
-> or the original final response if the upload had finished
```

- Retry `500/502/503/504` with backoff (honour `Retry-After`). Other 4xx/5xx are permanent. Expired session = `404`: start again.
- Session lifetime: "finite"; **duration NOT CONFIRMED**.
- Worker gotchas (inference): use `redirect: "manual"` so 308 is not followed; a streamed PUT needs a known length (`FixedLengthStream`); read chunks from R2 with range reads.

### Fields

| Field | Rule |
|---|---|
| `snippet.title` | max 100 chars, no `<` `>` |
| `snippet.description` | max 5,000 chars, no `<` `>` |
| `snippet.tags[]` | 500 chars total; commas count; a tag with spaces counts +2 (quotes) |
| `snippet.categoryId` | `17` Sports, `24` Entertainment, `20` Gaming. These ids are not listed in the docs pages: confirm with `GET /youtube/v3/videoCategories?part=snippet&regionCode=GB` (1 unit). `17` works in our production code |
| `status.privacyStatus` | `public`, `unlisted`, `private`. Omitted = public |
| `status.publishAt` | ISO 8601. Only with `private` and only if never published. A past time publishes at once |
| `status.selfDeclaredMadeForKids` | boolean |
| `status.containsSyntheticMedia` | AI/altered disclosure (realistic person/event/scene that did not happen). Echoed on write, not returned by `videos.list` |
| `notifySubscribers` | query param, default **true** |
| `paidProductPlacementDetails.hasPaidProductPlacement` | set it explicitly; no longer defaults to false |

Max file 256 GB. Accepted types `video/*`, `application/octet-stream`.

Upload errors: `uploadLimitExceeded` (the **channel's** daily upload cap, separate from API quota; number NOT CONFIRMED), `quotaExceeded`, `invalidPublishAt`, `invalidTags`, `invalidTitle`, `invalidVideoMetadata`, `forbiddenPrivacySetting`, `youtubeSignupRequired` (account has no channel).

### Playlists

```
POST https://www.googleapis.com/youtube/v3/playlistItems?part=snippet      // 50 units; youtube or youtube.force-ssl
{"snippet":{"playlistId":"PL...","resourceId":{"kind":"youtube#video","videoId":"..."}}}
```

## Edit and delete

```
PUT https://www.googleapis.com/youtube/v3/videos?part=snippet,status        // 50 units
{"id":"VIDEO_ID",
 "snippet":{"title":"...","categoryId":"17","description":"...","tags":[...]},
 "status":{"privacyStatus":"private","publishAt":"2027-01-03T17:00:00Z"}}
-> 200 + video resource

DELETE https://www.googleapis.com/youtube/v3/videos?id=VIDEO_ID             // 50 units -> 204
```

- Changing `publishAt` requires sending `privacyStatus:"private"` too.
- For each part you send, omitted fields are cleared: `description`, `tags`; `defaultAudioLanguage` resets to `en-US`; `embeddable` and `publicStatsViewable` reset to false; `license` to `youtube`.
- Omitting `privacyStatus`, `selfDeclaredMadeForKids`, `containsSyntheticMedia`, `defaultLanguage`, `recordingDate` keeps them.
- Title edits are blocked while a Title Test & Compare is running.

## 3. Audit lock and quota

**Confirmed.** Revision history, 2 November 2026: videos uploaded with `videos.insert` from unverified projects "are no longer restricted to private viewing mode". The compliance audit page says the same. CONFLICT: Help article 7300965 still has old wording. The history also says some uploads "might default to private based on creator account settings": read `status.privacyStatus` back after upload.

| Bucket | Default per day (resets midnight Pacific) |
|---|---|
| `videos.insert` | **100 calls** (1 each), 100/min |
| `search.list` | 100 calls |
| `videos.batchGetStats` | 10,000 calls, 600/min |
| everything else | 10,000 units combined |

Costs: `videos.list`, `channels.list`, `playlistItems.list`, `commentThreads.list`, `comments.list`, `videoCategories.list` = 1. `videos.update`, `videos.delete`, `thumbnails.set`, `playlistItems.insert`, `comments.insert` = 50. Failed requests cost at least 1. More quota needs the audit form.

## 4. Thumbnails

```
POST https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=VIDEO_ID
Authorization: Bearer <token>
Content-Type: image/jpeg
<raw bytes>
-> {"kind":"youtube#thumbnailSetResponse","items":[{"default":{...},"medium":{...},"high":{...}}]}
```

- Max **50 MB** (2 MB for the Movies category), min 4 bytes. `image/jpeg`, `image/png`, `application/octet-stream`. Too big: `413 uploadTooLarge`. Too often: `429 uploadRateLimitExceeded`.
- Account must be **verified** to use custom thumbnails (Help 72431). Recommended 3840x2160, or 2160x3840 for Shorts.
- **Shorts: confirmed** since 3 November 2026, but only **after processing has finished**. Poll `videos.list?part=processingDetails` until `processingStatus == "succeeded"`, then set it. Shorts thumbnails are centre-cropped to 9:16.

## 5. Reading back

### videos.list (1 unit, up to 50 ids)

```
GET https://www.googleapis.com/youtube/v3/videos?part=snippet,status,statistics,contentDetails,processingDetails&id=a,b,c
```

- Deleted or inaccessible ids are simply missing from `items`. No paging with `id`.
- `status.uploadStatus`: `uploaded|processed|failed|rejected|deleted`; `failureReason`: `conversion|invalidFile|emptyFile|tooSmall|codec|uploadAborted`; `rejectionReason`: `copyright|inappropriate|duplicate|termsOfUse|uploaderAccountSuspended|length|claim|uploaderAccountClosed|trademark|legal`.
- `status.privacyStatus`, `status.publishAt`; `processingDetails.processingStatus`: `processing|succeeded|failed|terminated` (owner only).
- `statistics.viewCount/likeCount/commentCount` are **strings**. `contentDetails.duration` is ISO 8601 (`PT58S`).

`GET https://www.googleapis.com/youtube/v3/videos:batchGetStats?part=snippet,statistics,contentDetails&id=...` (max 50) does the same for counts from its own quota bucket; returns `snippet.publishTime`, counts, `contentDetails.duration`.

Public `viewCount` now counts a view the moment play begins and includes co-views; Analytics `engagedViews` is the stricter number.

### Short or long?

There is **no `isShort` field** in the Data API.
- Rule: uploads after 15 October 2024 that are square or vertical and up to **3 minutes** are Shorts. A Short over 1 minute with any Content ID claim is blocked worldwide.
- Official read-back: Analytics dimension `creatorContentType` (`SHORTS`, `VIDEO_ON_DEMAND`, `LIVE_STREAM`, `STORY`, `UNSPECIFIED`), e.g. `dimensions=video,creatorContentType&metrics=views&sort=-views&maxResults=200`. Lags like all Analytics data.
- Hub side (inference): decide at upload time from width, height and duration of your own file.
- The `UUSH...` playlist trick is undocumented: do not use it.

### All uploads on the channel

```
GET https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,contentDetails&mine=true
-> items[0].contentDetails.relatedPlaylists.uploads   (the "all uploads" playlist)
   items[0].statistics {viewCount, subscriberCount, hiddenSubscriberCount, videoCount}

GET https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails,status&playlistId=UU...&maxResults=50&pageToken=
```

`subscriberCount` is rounded to 3 significant figures. `videoCount` counts public videos only. `maxResults` default is 5.

## 6. Analytics API

```
GET https://youtubeanalytics.googleapis.com/v2/reports
    ?ids=channel==MINE&startDate=2026-12-01&endDate=2026-12-20
    &metrics=...&dimensions=...&filters=a==b;c==d&sort=...&maxResults=...
-> {"kind":"youtubeAnalytics#resultTable",
    "columnHeaders":[{"name":"day","columnType":"DIMENSION","dataType":"STRING"},...],
    "rows":[["2026-12-01",120,...]]}
```

`rows` is absent when there is no data. 1 quota unit per request (project limits are shown in Cloud Console; numbers NOT CONFIRMED). Unsupported combinations give `400 "The query is not supported."`

**(a) Per video, daily**

```
dimensions=day&filters=video==VIDEO_ID&sort=day
metrics=views,engagedViews,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,likes,comments,shares,subscribersGained
```

Lifetime table of many videos: `dimensions=video&sort=-views&maxResults=200` (sort and maxResults <= 200 required). `filters=video==a,b,c` takes up to 500 ids. `dimensions=video,day` in one call is NOT CONFIRMED: query per video.

**(b) Retention, one video only**

```
dimensions=elapsedVideoTimeRatio&filters=video==VIDEO_ID
metrics=audienceWatchRatio,relativeRetentionPerformance
```

100 rows, 0.01 to 1.0. `audienceWatchRatio` can be over 1 (rewatches). `relativeRetentionPerformance` 0 to 1, 0.5 = median. Optional filter `audienceType==ORGANIC`. Also `startedWatching,stoppedWatching,totalSegmentImpressions`.

**(c) Traffic sources**

```
dimensions=insightTrafficSourceType&metrics=views,engagedViews,estimatedMinutesWatched&filters=video==VIDEO_ID
```

Values include `SHORTS, YT_SEARCH, SUBSCRIBER, RELATED_VIDEO, YT_CHANNEL, YT_OTHER_PAGE, EXT_URL, NOTIFICATION, PLAYLIST, NO_LINK_OTHER, NO_LINK_EMBEDDED, END_SCREEN, HASHTAGS, SOUND_PAGE, VIDEO_REMIXES, ADVERTISING, SHORTS_CONTENT_LINKS` (treat as open-ended). Search terms: `dimensions=insightTrafficSourceDetail&filters=insightTrafficSourceType==YT_SEARCH;video==ID&sort=-views&maxResults=25`.

**(d) Content type split**

```
dimensions=creatorContentType&metrics=views,engagedViews,estimatedMinutesWatched
```

**(e) Countries, age, gender**

```
dimensions=country&metrics=views,estimatedMinutesWatched&sort=-views
dimensions=ageGroup,gender&metrics=viewerPercentage            (optional filters=video==ID)
```

`ageGroup`: `age13-17` (includes users estimated under 18), `age18-24`, `age25-34`, `age35-44`, `age45-54`, `age55-64`, `age65-`. `gender`: `female`, `male`, `user_specified`. Signed-in viewers only, percentages.

**Delay and gaps:** data lags **48 to 72 hours**; `endDate` is cut back to the last complete day. Low-traffic rows are withheld for anonymity. Deleted videos drop out of per-video reports.

## 7. Reporting API (thumbnail impressions and click rate)

The hub reads it (worker/engine/platforms/youtube-numbers.ts, `reach`). A person has to switch the API on in Google Cloud (Settings, App keys).

These are not in `reports.query`'s metric list; use the bulk Reporting API.

```
POST https://youtubereporting.googleapis.com/v1/jobs
{"reportTypeId":"channel_reach_basic_a1","name":"reach"}
-> {"id":"...","reportTypeId":"...","name":"reach","createTime":"..."}     (409 if it exists)

GET /v1/jobs
GET /v1/jobs/{jobId}/reports?createdAfter=2026-12-01T00:00:00Z&pageToken=
-> {"reports":[{"id","startTime","endTime","createTime","downloadUrl"}],"nextPageToken"}
GET <downloadUrl>   Authorization: Bearer ...   Accept-Encoding: gzip     -> CSV
```

| Report type | Columns |
|---|---|
| `channel_reach_basic_a1` | `date, channel_id, video_id, video_thumbnail_impressions, video_thumbnail_impressions_ctr` |
| `channel_reach_combined_a1` | the above plus `traffic_source_type, traffic_source_detail, operating_system, device_type` |

- Read columns by header name. One file per Pacific day (UTC-8); days without data give a header-only file.
- First report within 48 hours of creating the job (one page says 24). Backfill: 30 days before job creation.
- Downloadable for **60 days** (backfilled ones 30). A day can be regenerated: keep the newest `createTime` for each `startTime`.
- Impression = thumbnail shown over 1 s with at least 50% visible. Whether CTR is 0-1 or 0-100: **NOT CONFIRMED**, check the first file.
- Create the job when the channel is connected, or history is lost.

## 8. Comments

```
GET https://www.googleapis.com/youtube/v3/commentThreads?part=snippet,replies&videoId=ID&order=relevance&maxResults=100&textFormat=plainText
-> items[].id
   items[].snippet.topLevelComment.snippet.{textDisplay,textOriginal,authorDisplayName,authorChannelId.value,likeCount,publishedAt,updatedAt}
   items[].snippet.{totalReplyCount,canReply,isPublic}
   items[].replies.comments[]     (only a subset: for all use GET /comments?part=snippet&parentId=THREAD_ID&maxResults=100)

POST https://www.googleapis.com/youtube/v3/comments?part=snippet     // 50 units, youtube.force-ssl
{"snippet":{"parentId":"THREAD_ID","textOriginal":"Thanks!"}}
```

`order`: `time` (default) or `relevance`. `maxResults` 1-100, default 20. `403 commentsDisabled` when off.

## YouTube data policy (affects the database)

Developer Policies: statistics from authorised users may be kept over 30 days only if every 30 days you check the authorisation still works and the video still exists; other authorised data is refreshed or deleted after 30 days; on revocation delete within 30 days; do not store copies of YouTube video files; do not aggregate data across channels of different content owners.

---

# META

Current Graph API: **v27.0** (4 Nov 2026). v23.0 ends 8 Oct 2027; v24.0 18 Feb 2028; v25.0 29 Jul 2028. Pin the version in every URL.

## 1. Facebook Login

```
https://www.facebook.com/v27.0/dialog/oauth?client_id=APP_ID&redirect_uri=...&state=...&response_type=code
    &scope=pages_show_list,pages_read_engagement,...
```

Apps on "Facebook Login for Business" save the permission list as a configuration in the dashboard (our code passes it as `META_LOGIN_CONFIG_ID`). There, **all** requested permissions must be granted or none are.

```
GET https://graph.facebook.com/v27.0/oauth/access_token?client_id&client_secret&redirect_uri&code
-> {"access_token":"<short>","token_type":"bearer","expires_in":...}

GET https://graph.facebook.com/v27.0/oauth/access_token?grant_type=fb_exchange_token&client_id&client_secret&fb_exchange_token=<short>
-> {"access_token":"<long user>","token_type":"bearer","expires_in":5183944}        (about 60 days)

GET https://graph.facebook.com/v27.0/me/accounts?fields=id,name,access_token,tasks,instagram_business_account{id,username}&access_token=<long user>
-> {"data":[{"id","name","access_token":"<page token>","tasks":["ANALYZE","CREATE_CONTENT","MODERATE","MANAGE",...]}]}

GET https://graph.facebook.com/debug_token?input_token=X&access_token=<app token>   -> is_valid, expires_at, scopes
```

- A Page token made from a **long-lived** user token has no expiry, but can be invalidated (error code `190`: reconnect). Store Page tokens.
- Page tasks needed: `CREATE_CONTENT` (publish), `ANALYZE` (insights), `MODERATE` (comments).

### Permissions

| Permission | For |
|---|---|
| `pages_show_list` | list Pages and Page tokens |
| `pages_read_engagement` | read Page posts, video status; required for publishing |
| `pages_manage_posts` | publish, edit, delete posts, photos, videos, Reels |
| `pages_read_user_content` | read people's comments on Page posts |
| `pages_manage_engagement` | reply to comments; set a video thumbnail; listed as required by `video_insights` reference |
| `read_insights` | Page, post and video insights |
| `business_management` | Pages/IG held in a business portfolio (our code requests it; publishing pages do not list it as required) |
| `instagram_basic` | read linked IG account and media |
| `instagram_content_publish` | publish to IG |
| `instagram_manage_comments` | IG comments read and reply |
| `instagram_manage_insights` | IG insights |

- IG calls also need `ads_management` or `ads_read` if the person's Page role was granted through Business Manager.
- CONFLICT: the Pages "Posts" guide also lists `publish_video` for video posts; the Video API and `/videos` reference do not. Our Reels publishing works without it.

### Access level, app mode

- **Standard Access** is automatic, needs no App Review or business verification, and works for app users who have a **role** on the app (admin, developer, tester). Advanced Access (anyone else) needs App Review and Business Verification.
- **Development mode:** posts made by the app are visible only to role users; they become visible when switched to **Live**. Our production experience: Publish the app or Reels stay hidden from the public.
- Tester role: must be your employee or acting on your behalf. Most apps: max 50 testers.

## 2. Instagram API with Instagram Login (no Facebook Page)

Needs a Business-type Meta app and an Instagram professional (Business or Creator) account. Host `graph.instagram.com`. An app uses this **or** Facebook Login for Instagram, not both.

Scopes: `instagram_business_basic`, `instagram_business_content_publish`, `instagram_business_manage_comments`, `instagram_business_manage_insights`.

```
https://www.instagram.com/oauth/authorize?client_id=<INSTAGRAM app id>&redirect_uri=...&response_type=code
    &scope=instagram_business_basic,instagram_business_content_publish,...&state=...
    (optional force_reauth=true)
-> redirect_uri?code=AQB...#_          strip the trailing "#_". Code: 1 hour, single use

POST https://api.instagram.com/oauth/access_token      (form)
  client_id, client_secret=<Instagram app secret>, grant_type=authorization_code, redirect_uri, code
-> {"data":[{"access_token":"...","user_id":"...","permissions":"instagram_business_basic,..."}]}   (1 hour)

GET https://graph.instagram.com/access_token?grant_type=ig_exchange_token&client_secret=...&access_token=<short>
-> {"access_token":"...","token_type":"bearer","expires_in":5183944}                               (60 days)

GET https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=<long>
   token must be at least 24 h old and not expired; returns a new 60 days

GET https://graph.instagram.com/v27.0/me?fields=user_id,username,account_type,followers_count,media_count
   user_id = <IG_ID> used in all calls. "id" is a different, app-scoped id
```

- Run a refresh job: a token not refreshed within 60 days is dead.
- The App Dashboard "Generate token" button gives a 60-day token for your own accounts.
- Without App Review: yes, for professional accounts you own or manage **and have added to the app in the App Dashboard** (Standard Access). The exact role name to use (Instagram Tester) is NOT CONFIRMED from the pages read.
- Can: publish images, Reels, carousels, stories; read own media; comments and replies; insights.
- Cannot (vs Facebook Login): resumable upload (see CONFLICT below), `viewers`, `total_views/likes/comments`, `reposts` insight, collaborators, polls, partnership labels, audio search.

## 3. Instagram publishing

Hosts: `graph.instagram.com` (Instagram Login, IG token) or `graph.facebook.com` (Facebook Login, Page token). Page task needed: `MANAGE` or `CREATE_CONTENT`. Three steps: create container, wait, publish.

```
POST /v27.0/<IG_ID>/media
  media_type=REELS&video_url=https://...&caption=...&share_to_feed=true&cover_url=https://...
-> {"id":"<CONTAINER_ID>"}

GET /v27.0/<CONTAINER_ID>?fields=status_code,status
-> {"status_code":"IN_PROGRESS|FINISHED|ERROR|EXPIRED|PUBLISHED","status":"...","id":"..."}
   when ERROR, "status" holds the error subcode

POST /v27.0/<IG_ID>/media_publish     creation_id=<CONTAINER_ID>
-> {"id":"<MEDIA_ID>"}     may carry config_issue: CAPTION_NOT_ATTACHED | USER_TAGGING_FAILURE

GET /v27.0/<MEDIA_ID>?fields=permalink,media_product_type
```

- Poll once a minute. Docs suggest stopping at 5 minutes; our production waits up to 50 minutes.
- Container lifetime **24 hours**. Max **400 containers** per 24 h. No scheduling parameter: the hub must publish at the set time (create the container some minutes before).
- `media_type` of a published Reel reads back as `VIDEO`; use `media_product_type`.

### Parameters

| Param | Notes |
|---|---|
| `media_type` | `REELS`, `STORIES`, `CAROUSEL`; omit for a single image |
| `image_url` / `video_url` | public URL |
| `caption` | **2,200** chars, **30** hashtags, **20** @tags. Not on carousel children |
| `share_to_feed` | Reels: also show in the feed grid |
| `cover_url` | Reels cover; wins over `thumb_offset` |
| `thumb_offset` | ms, default 0 |
| `audio_name` | Reels: name your original audio, can be renamed once |
| `collaborators` | up to 3 usernames; feed image, Reels, carousel; Facebook Login only per overview |
| `trial_params` | `{"graduation_strategy":"MANUAL"}` or `"SS_PERFORMANCE"`: trial Reel (non-followers only) |
| `is_ai_generated` | AI disclosure; on the carousel container, not children |
| `alt_text` | images only, 1,000 chars |
| `location_id`, `user_tags` | `user_tags` need x,y on images |

**First comment:** no parameter. Publish, then `POST /<MEDIA_ID>/comments?message=...`.

### Image, carousel, story

```
single:   POST /<IG_ID>/media  image_url=...&caption=...
carousel: POST /<IG_ID>/media  image_url=...&is_carousel_item=true                      (per image)
          POST /<IG_ID>/media  media_type=VIDEO&video_url=...&is_carousel_item=true     (per video)
          POST /<IG_ID>/media  media_type=CAROUSEL&children=ID1,ID2&caption=...
story:    POST /<IG_ID>/media  media_type=STORIES&image_url=... (or video_url=)
```

- Carousel: up to **20** items, images and videos mixed, no Reels; all cropped to the first item's ratio; counts as one post. CONFLICT: error 2207028 text still says max 10.
- Stories: publishable, no stickers.

### Resumable alternative (send bytes instead of a URL)

`upload_type=resumable` on container creation returns `{"id","uri"}`; then `POST https://rupload.facebook.com/ig-api-upload/v27.0/<CONTAINER_ID>` with `Authorization: OAuth <token>` and either `offset: 0`, `file_size: N` + binary, or `file_url: https://...`. CONFLICT: the publishing guide limits this to Facebook Login apps.

### Specs

| Type | Rules |
|---|---|
| Image | **JPEG only**, 8 MB, ratio 4:5 to 1.91:1, width 320-1440, sRGB |
| Reel | MP4/MOV, no edit lists, moov at front; H.264 or HEVC, progressive, closed GOP, 4:2:0; 23-60 fps; width <= 1920; ratio 0.01:1 to 10:1 (9:16 advised); <= 25 Mbps; AAC <= 48 kHz, 1-2 ch, 128 kbps; **3 s to 15 min; 300 MB** |
| Reel cover | JPEG 8 MB, 9:16 (middle crop; feed shows middle 1:1) |
| Story video | same codecs; 3-60 s; 100 MB; ratio 0.1:1 to 10:1 |

### 24-hour publish limit

```
GET /v27.0/<IG_ID>/content_publishing_limit?fields=config,quota_usage
-> {"data":[{"quota_usage":2,"config":{"quota_total":50,"quota_duration":86400}}]}
```

CONFLICT: the content publishing guide says 100 posts per 24 h (and 50 elsewhere on the page); `media_publish` and `content_publishing_limit` references say 50. Use `quota_total` from the call.

### Errors worth handling

| code / subcode | Meaning |
|---|---|
| 9007 / 2207027 | not ready, wait and publish again |
| 9 / 2207042 | publish limit reached |
| 9004 / 2207052 | Instagram could not fetch the URL |
| -2 / 2207003 | download too slow |
| 24 / 2207008 | container gone: retry 1-2 times, then recreate |
| 352 / 2207026 | bad video format |
| 36003 / 2207009 | bad image ratio |
| 4 / 2207051 | flagged as spam |
| 25 / 2207050 | account restricted |

## 4. Facebook Page publishing

All with a Page token and `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`.

### Reels

```
1) POST https://graph.facebook.com/v27.0/<PAGE_ID>/video_reels   {"upload_phase":"start","access_token":"..."}
   -> {"video_id":"...","upload_url":"https://rupload.facebook.com/video-upload/..."}

2) POST https://rupload.facebook.com/video-upload/v27.0/<VIDEO_ID>
   Authorization: OAuth <page token>
   file_url: https://media.example.com/v.mp4          (or offset: 0, file_size: N + binary)
   -> {"success":true}

3) POST https://graph.facebook.com/v27.0/<PAGE_ID>/video_reels
   video_id=...&upload_phase=finish&video_state=PUBLISHED&description=...&title=...
   scheduled: video_state=SCHEDULED&scheduled_publish_time=<unix>
   -> {"success":true}   (reference also lists post_id in the return type: save it if present)

Status: GET https://graph.facebook.com/v27.0/<VIDEO_ID>?fields=status
-> {"status":{"video_status":"ready|processing|uploading|upload_complete|upload_failed|expired|error",
              "uploading_phase":{"status","bytes_transfered"},
              "processing_phase":{"status","error":{"message"}},
              "publishing_phase":{"status","publish_status":"draft|scheduled|published|error","publish_time"}}}
```

- Scheduling: more than **10 minutes** and within **29 days**.
- `video_state`: `DRAFT|SCHEDULED|PUBLISHED`. `is_ai_generated` supported.
- Video: **3-90 s** (60 s max if also a story), 9:16, min 540x960 (1080x1920 advised), 24-60 fps fixed, H.264/H.265 (VP9, AV1), closed GOP 2-5 s, 4:2:0, AAC-LC 48 kHz stereo >= 128 kbps, MP4 advised.
- Limit: **30 API-published Reels per Page per 24 h**.
- Collaborator: `POST /<VIDEO_ID>/collaborators?target_id=<PAGE_ID>` (10 per Page per 24 h).
- Our code also reads `permalink_url,published` on the video node in production; the current Video reference page is stale and does not document them.
- Cancel or reschedule a scheduled Reel: NOT CONFIRMED.
- Errors: 1363040 ratio, 1363127 resolution, 1363128 duration, 1363129 frame rate, 613 rate limit, 6000 upload problem.

### Long / normal videos

```
POST https://graph-video.facebook.com/v27.0/<PAGE_ID>/videos
  file_url=https://...&title=...&description=...&thumb=<image>
  [published=false&scheduled_publish_time=<unix>]
-> {"id":"<VIDEO_ID>"}
```

Scheduling: **10 minutes to 6 months**. (Alternative upload: `POST /<APP_ID>/uploads`, then pass `fbuploader_video_file_chunk=<handle>`.) Maximum size and length: **NOT CONFIRMED**.

### Thumbnail / cover (Reels and videos)

```
POST https://graph.facebook.com/v27.0/<VIDEO_ID>/thumbnails     multipart: source=@cover.jpg, is_preferred=true
-> {"success":true}
```

Max 10 MB, match the video's ratio. Needs `pages_read_user_content`, `pages_manage_engagement`, `pages_show_list`. There is no `cover_url` on `video_reels`.

### Photos

```
single:  POST /v27.0/<PAGE_ID>/photos   url=https://...&published=true&message=...
         -> {"id":"<photo>","post_id":"<post>"}
several: POST /v27.0/<PAGE_ID>/photos   url=...&published=false          (each; add temporary=true if scheduling)
         POST /v27.0/<PAGE_ID>/feed     message=...&attached_media[0]={"media_fbid":"ID1"}&attached_media[1]={"media_fbid":"ID2"}
         scheduled: &published=false&scheduled_publish_time=<unix>&unpublished_content_type=SCHEDULED
         -> {"id":"<post>"}
```

Photo: jpeg/bmp/png/gif/tiff, 10 MB (png 1 MB advised). Unpublished uploads are deleted after about 24 h: for a scheduled multi-photo post without `temporary=true` or far ahead, upload close to the time.

Feed scheduling window, CONFLICT: Posts guide says 10 min to **30 days**; feed reference says 10 min to **75 days**. Use 30. Read `GET /<POST_ID>?fields=is_published,permalink_url`.

## 5. Insights

### Dead names (the API returns an invalid metric error)

| Dead | Since | Use instead |
|---|---|---|
| IG `plays`, `clips_replays_count`, `ig_reels_aggregated_all_plays_count` | v22 (all versions 21 Apr 2025) | `views` |
| IG `impressions` | same (media created after 1 Jul 2024, and account) | `views` |
| IG `video_views` | 8 Jan 2025 | `views` |
| `page_impressions*`, `post_impressions*` (non-unique) | 15 Nov 2025 | `page_media_view`, `post_media_view` |
| `page_fans`, `page_fan_adds/removes`, `page_fans_city/country/locale` | 15 Nov 2025 | `page_follows`, `page_follows_city/country` |
| `page_impressions_*unique`, `page_posts_impressions*`, `post_impressions_*unique`, `page_video_views_unique`, `post_video_views_unique` (and organic/paid unique) | Graph v26.0, 29 Jul 2026, **all** versions | `page_total_media_view_unique`, `post_total_media_view_unique` |
| `total_video_impressions*`, `total_video_views_unique`, `..._organic_unique`, `..._paid_unique`, `post_impressions_unique` in `video_insights` | v26.0 | `post_total_media_view_unique` on the post |
| `total_video_consumption_rate` | early Nov 2026 | none |
| `*_video_views_10s*` | above v18 | none |

Older pages give other dates (June 15, 2025/2026) and some reference tables still list removed names. Trust the v25/v27 changelogs.

### IG media

`GET /v27.0/<MEDIA_ID>/insights?metric=a,b,c` -> `{"data":[{"name":"views","period":"lifetime","values":[{"value":123}]}]}` (some use `total_value.value`). Ask only for metrics valid for the type.

| Metric | Reel | Image/carousel (feed) | Story |
|---|---|---|---|
| `views`, `reach` | yes | yes | yes |
| `likes`, `comments`, `saved` | yes | yes | no |
| `shares` | yes | yes | yes |
| `total_interactions` | yes | yes | yes |
| `reposts` (Facebook Login only) | yes | yes | yes |
| `ig_reels_avg_watch_time`, `ig_reels_video_view_total_time` | yes | no | no |
| `reels_skip_rate` (% who leave in first 3 s) | yes | no | no |
| `follows`, `profile_visits`, `profile_activity` | **no** | yes | yes |
| `crossposted_views`, `facebook_views` (error if not shared to FB) | yes | no | no |
| `navigation`, `replies`, `link_clicks` | no | no | yes |

- **No retention graph on Instagram.** Watch-time unit is not stated (milliseconds assumed; NOT CONFIRMED).
- `viewers` (unique, Facebook Login only) is the recommended successor to the estimated `reach`.
- Not available for carousel children. Delay up to 48 h; kept 2 years; no data = empty array, not 0.
- Counts also exist as media fields: `like_count`, `comments_count`, plus `shares_count`, `saved_count`, `reposts_count` on newer media object docs.

### IG account

`GET /v27.0/<IG_ID>/insights?metric=...&period=day&metric_type=total_value&since=&until=&breakdown=`

`reach`, `views`, `accounts_engaged`, `total_interactions`, `likes`, `comments`, `shares`, `saves`, `replies`, `reposts`, `profile_links_taps`, `follows_and_unfollows` (100+ followers), `follower_count` (daily new follows, last 30 days, 100+), `online_followers`, `follower_demographics`, `engaged_audience_demographics` (`period=lifetime&timeframe=this_week|this_month&breakdown=age|city|country|gender`). `viewers`, `total_views` are Facebook Login only. Default range 24 h. Follower total: `GET /<IG_ID>?fields=followers_count`.

### Facebook Reels and videos

`GET /v27.0/<VIDEO_ID>/video_insights?metric=...` -> `{"data":[{"name","period":"lifetime","values":[{"value"}]}]}`. Omit `metric` to get all. Data: last 2 years.

| Need | Reel | Video |
|---|---|---|
| Views | `blue_reels_play_count` (no replays), `fb_reels_total_plays` (with), `fb_reels_replay_count` | `total_video_views` (3 s) |
| Watch time (ms) | `post_video_view_time` | `total_video_view_total_time` |
| Average watch (ms) | `post_video_avg_time_watched` | `total_video_avg_time_watched` |
| Retention graph | `post_video_retention_graph` | `total_video_retention_graph` (40 intervals) |
| Follows | `post_video_followers` | none listed |
| Reactions | `post_video_likes_by_reaction_type` | `total_video_reactions_by_type_total` |
| Comments + shares | `post_video_social_actions` | `total_video_stories_by_action_type` |
| Reach | not on this edge any more; use `post_total_media_view_unique` on the post | same |

- **No Facebook skip rate, saves or reposts metric is listed.**
- To get reach you need the post id: keep `post_id` from the publish response. Another way to map video id to post id is NOT CONFIRMED.
- Permissions: reference says `read_insights` + `pages_manage_engagement`; guide says `pages_read_engagement`. Request all three.

### Facebook photos and posts

`GET /v27.0/<PAGE_POST_ID>/insights?metric=post_media_view,post_total_media_view_unique,post_clicks,post_reactions_by_type_total,post_activity_by_action_type`
(`post_media_view` takes breakdowns `is_from_ads`, `is_from_followers`; period `lifetime`.)
Plain counts: `GET /<POST_ID>?fields=shares,reactions.summary(true),comments.summary(true),permalink_url`.

### Facebook Page

`GET /v27.0/<PAGE_ID>/insights?metric=...&period=day&since=&until=`

`page_media_view` (views), `page_total_media_view_unique` (unique viewers), `page_follows`, `page_daily_follows_unique`, `page_daily_unfollows_unique`, `page_post_engagements`, `page_views_total`, `page_video_views`, `page_video_view_time`, `page_actions_post_reactions_total`.

- Page Insights only for Pages with **100 or more likes**. Max **90 days** per query. Most update once a day. Needs `read_insights`, `pages_read_engagement`, `ANALYZE` task.

## Comments (Meta)

```
Instagram (same host as the token)
GET  /v27.0/<MEDIA_ID>/comments?fields=id,text,timestamp,from,like_count,hidden,replies{id,text,from,timestamp}
     -> {"data":[...]}   top level only unless "replies" asked; max 50 per query; newest first; no time filter
POST /v27.0/<COMMENT_ID>/replies?message=...     -> {"id":"..."}   (a reply to a reply lands on the top comment; no hidden comments)
POST /v27.0/<MEDIA_ID>/comments?message=...      (own comment, e.g. "first comment")

Facebook (Page token)
GET  /v27.0/<POST_OR_VIDEO_ID>/comments?fields=id,message,from,created_time,like_count,can_comment&filter=toplevel|stream&summary=true
POST /v27.0/<COMMENT_ID>/comments   message=...  -> {"id":"..."}
```

Scopes: IG `instagram_business_manage_comments`, or `instagram_manage_comments` + `instagram_basic` + `pages_read_engagement`. Facebook read `pages_read_engagement` + `pages_read_user_content`; reply `pages_manage_engagement` (Page task `MODERATE`). Meta recommends webhooks over polling.

## 6. The URL Meta fetches

| Point | Status |
|---|---|
| Public, no authentication at the time of the attempt | documented (both) |
| Protocols `http` and `https` (use HTTPS) | documented for FB Reels `file_url` |
| `robots.txt` must allow user agent `facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)`, or the file is rejected | documented (FB Reels) |
| Meta CDN (`fbcdn`) URLs rejected | documented (FB Reels) |
| US-ASCII characters in the URL | recommended (IG) |
| HEAD support, Range support, redirects, required `Content-Type` | **NOT CONFIRMED** |

Recommendation (inference): a direct 200 with no redirect, correct `Content-Type` and `Content-Length`, answering HEAD and Range, signed link valid at least 24 h (IG container lifetime). Do not put a bot challenge or WAF rule in front of it.

## 7. Rate limits at about 10 posts a day

| Limit | Value | Risk at 10/day |
|---|---|---|
| IG publishing | 50 or 100 per account per 24 h | none |
| IG containers | 400 per account per 24 h | only if retries loop |
| FB Reels | 30 per Page per 24 h | none |
| IG API calls | 4800 x impressions of that account in 24 h | a tiny or new account has a small budget |
| FB Page-token calls | 4800 x Page engaged users in 24 h | same: do not poll hard on a quiet Page |
| User/app-token calls | 200 x app daily users per hour | use Page tokens |
| YouTube uploads | 100/day per project + channel cap | none |
| YouTube units | 10,000/day; 10 videos with thumbnail, one edit, playlist add = about 1,500 | polling is the cost: batch 50 ids per call |

Watch headers `X-Business-Use-Case-Usage` and `X-App-Usage` (percentages; 100 = throttled). Error codes: `32` (user token Page limit), `80001` (Page), `80002` (Instagram), `613` (custom limit), `17`/`4` (general). Back off; do not retry at once.

---

## Facts we were not able to confirm

| Item | Status | What to do |
|---|---|---|
| YouTube resumable session lifetime | NOT CONFIRMED | restart on 404 |
| Channel daily upload cap | NOT CONFIRMED | handle `uploadLimitExceeded` |
| Category ids 17/24/20 in the docs | not listed | call `videoCategories.list` |
| Whether `force-ssl` covers the `youtube.readonly` rule for Analytics | NOT CONFIRMED | request both |
| `dimensions=video,day` in one Analytics call | NOT CONFIRMED | one call per video |
| Analytics API request limits | NOT CONFIRMED | see Cloud Console |
| CTR scale in reach CSV | NOT CONFIRMED | inspect first file |
| IG publish limit 50 or 100 | CONFLICT | read the endpoint |
| Carousel max 20 or 10 | CONFLICT | cap at 10 unless tested |
| IG resumable upload with Instagram Login | CONFLICT | use `video_url` |
| IG watch-time unit | NOT CONFIRMED | compare with the app once |
| Exact IG tester role for Instagram Login | NOT CONFIRMED | add the account in the dashboard and test |
| Whether IG posts from a Development-mode app are public | doc says test data is role-only; IG not named | switch the app to Live |
| `publish_video` needed for Page videos | CONFLICT | test without |
| Feed scheduling 30 or 75 days | CONFLICT | use 30 |
| Long video max size/length on Pages | NOT CONFIRMED | |
| Video id to post id mapping | NOT CONFIRMED | keep `post_id` at publish |
| Cancel/reschedule a scheduled Reel | NOT CONFIRMED | safest: hub holds the time and publishes itself |
| `permalink_url`, `published` on the video node | used by our code, not in current reference | keep, tolerate absence |
| HEAD, Range, redirects, content type for fetched URLs | NOT CONFIRMED | follow section 6 |

## Sources (page's own "last updated"; "none shown" = the page gives no date)

YouTube / Google (base `https://developers.google.com`)

| Path | Updated |
|---|---|
| /youtube/v3/revision_history | 2026-12-21 |
| /youtube/v3/determine_quota_cost | 2026-12-03 |
| /youtube/v3/guides/quota_and_compliance_audits | 2026-11-23 |
| /youtube/v3/guides/using_resumable_upload_protocol | 2026-12-03 |
| /youtube/v3/docs/videos , videos/insert , videos/update , videos/delete , videos/list | 2026-12-03 |
| /youtube/v3/docs/thumbnails/set , playlistItems/list , channels/list , videoCategories/list | 2026-12-03 |
| /youtube/v3/docs/commentThreads/list , comments/insert , comments/list | 2026-12-03 |
| /youtube/v3/docs/errors | 2026-12-11 |
| /identity/protocols/oauth2/web-server | 2026-12-10 |
| /identity/protocols/oauth2 | 2026-11-19 |
| /identity/protocols/oauth2/production-readiness/sensitive-scope-verification | 2026-11-18 |
| /identity/protocols/oauth2/scopes | 2026-09-14 |
| /youtube/analytics/reference/reports/query | 2026-12-18 |
| /youtube/analytics/channel_reports | 2026-12-03 |
| /youtube/analytics/dimensions | 2026-12-07 |
| /youtube/analytics/metrics | 2026-11-16 |
| /youtube/analytics/data_model | 2026-11-12 |
| /youtube/reporting/v1/reference/rest/v1/jobs/create , jobs.reports/list | 2026-12-18 |
| /youtube/reporting/v1/reports | 2026-12-18 |
| /youtube/reporting/v1/reports/channel_reports | 2026-11-12 |
| /youtube/reporting/v1/reports/metrics | 2026-11-16 |
| /youtube/reporting/revision_history | 2026-12-07 |
| /youtube/terms/developer-policies | 2026-11-06 |
| https://support.google.com/cloud/answer/15549945 , /cloud/answer/7454865 | none shown |
| https://support.google.com/youtube/answer/15424877 , 72431 , 7300965 | none shown |

Meta (base `https://developers.facebook.com`; the `/docs/...` addresses redirect to `/documentation/...`)

| Path | Updated |
|---|---|
| /docs/graph-api/changelog | 2026-10-29 |
| /docs/graph-api/changelog/version27.0 | none shown (released 2026-11-04) |
| /docs/graph-api/changelog/version26.0 | 2026-07-31 |
| /docs/graph-api/changelog/version25.0 | 2026-07-13 |
| /docs/permissions | 2026-12-17 |
| /docs/facebook-login/facebook-login-for-business | 2026-11-19 |
| /documentation/facebook-login/guides/access-tokens/get-long-lived , guides/advanced/manual-flow | none shown |
| /documentation/development/graph-api/overview/access-levels | none shown |
| /documentation/development/build-and-test/app-modes | 2025-05-05 |
| /documentation/development/build-and-test/app-roles | none shown |
| /docs/instagram-platform/changelog | 2026-12-16 |
| /docs/instagram-platform/overview | 2026-10-29 |
| /docs/instagram-platform/instagram-api-with-instagram-login/business-login | 2026-03-13 |
| /docs/instagram-platform/instagram-api-with-instagram-login/get-started | 2024-12-02 |
| /documentation/instagram-platform/app-review , reference/refresh_access_token , reference/access_token | none shown |
| /docs/instagram-platform/content-publishing | 2026-10-20 |
| /docs/instagram-platform/instagram-graph-api/reference/ig-user/media | 2026-09-28 |
| /docs/instagram-platform/instagram-graph-api/reference/ig-container , ig-user/content_publishing_limit | 2024-07-23 |
| /documentation/instagram-platform/instagram-graph-api/reference/ig-user/media_publish , error-codes , ig-media/comments , ig-comment/replies | none shown |
| /docs/instagram-platform/reference/instagram-media/insights | 2026-12-17 |
| /docs/instagram-platform/api-reference/instagram-user/insights | 2026-12-17 |
| /docs/instagram-platform/insights | 2026-12-14 |
| /docs/instagram-platform/comment-moderation | 2026-12-08 |
| /docs/video-api/guides/reels-publishing | 2026-07-30 |
| /docs/video-api/guides/publishing | 2024-06-21 |
| /documentation/video-api/guides/insights | none shown |
| /docs/graph-api/reference/page/videos , page/photos , page/feed , page/video_reels , video/thumbnails , video/video_insights | none shown |
| /docs/graph-api/reference/insights , object/comments , pagepost | none shown |
| /docs/graph-api/overview/rate-limiting | none shown |
| /docs/platforminsights/page | 2026-05-07 |
| /docs/platforminsights/page/deprecated-metrics | 2026-03-02 |
| /documentation/pages-api/posts , comments-mentions , overview | none shown |

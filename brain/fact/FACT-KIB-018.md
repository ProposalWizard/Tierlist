---
id: FACT-KIB-018
type: fact
client: kib
tags: [data, admin, team, process, client-kib]
status: live
date: 2026-11-28
source: "Mikey, chat 28 Nov 2026: put the Mikey's Brain system into the Knowitball marketing area"
summary: Admin → Marketing now has Library, Post (the guided send), Publish and Results; the library is the video files in Cloudflare (Knowitball space = the team's R2 bucket, football and content = Mikey's own bucket) plus saved captions in the table marketing_videos; a Claude chat adds words with scripts/publish/library.mjs and files with upload-library.mjs (SPACE=kib).
---
- Library (/admin/marketing/library): reads the space's bucket (lib/publish/spaceVideos.ts), joins the saved words (table marketing_videos, supabase/migrations/marketing_library.sql, RUN 28 Nov 2026), shows a "Needs details" tag for a video with no name and captions. Post this opens Publish with the words filled in.
- Post (/admin/marketing/post, 29 Nov 2026): the Brain page's flow on the site: video cards, Words (a tab per app with counters and the hashtag rules), Where, When, Send, Live per account with Take it back; Facebook and TikTok by hand; video preview beside the steps. A step ticks only when every step before it is done. Same queue and timer as Publish.
- Cover pictures: a still saved beside each video as <video key>.cover.jpg (made in the browser at upload; scripts/publish/upload-library.mjs makes one with ffmpeg); served by /api/admin/publish/cover; a video with no cover shows its first frame.
- The Brain page's nine videos with captions were copied into the Football library on 29 Nov 2026 (scripts/publish/library.mjs save football …).
- Publish (/admin/marketing/publish): numbered steps 1 to 5, Facebook by hand (Open the video, Copy the caption, ticked by default on Football), Start again, and a 10-second look while a post is on its way with a 20-second timeout (the Brain page once stuck on "Posting" because a check had no timeout).
- Results (/admin/marketing/results): totals, Needs attention (failed or partly failed posts, stuck over an hour, YouTube private, no views after a day: lib/publish/library.ts needsAttention), Views by app and Top posts bars, every post and app side by side, Refresh numbers (tick?fresh=1), What worked (table marketing_lessons).
- Tabs (29 Nov 2026): two groups, Make = Board, Client, Studio, Uploads; Post = Library, Post, Results, Accounts. Accounts is the old Publish page (connect logins, queue); its route is still /admin/marketing/publish.
- Spaces (football, content, kib) were already on main (publishing_spaces.sql): they are the account groups. football and content are Mikey's only (PUBLISH_OWNER_EMAIL); kib is every admin. A fourth group needs the space lists in lib/publish/types.ts and the two CHECK constraints changed.
- A chat: `PUBLISH_AGENT_TOKEN=… node scripts/publish/library.mjs list|save <space> …`; upload a file with `SPACE=kib node scripts/publish/upload-library.mjs …`. TikTok captions are kept for copying; TikTok is not posted from here.

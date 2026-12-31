# Brain index kib
ID | summary | tags
FACT-KIB-001 | Knowitball as a client: three mates building the best football game ever; client code KIB. | client-kib
FACT-KIB-002 | Audience: football fans 16 to 30 on TikTok, Reels and Shorts (Harry to confirm). | client-kib
FACT-KIB-003 | Video format: 1080×1920 (9:16), 30 fps, H.264, AAC stereo; v01 ran 44.7 s at -13.4 LUFS. | client-kib
FACT-KIB-004 | Safe area: captions and cards stay inside x 64–950 and y 150–1536. | client-kib
FACT-KIB-005 | End card: KNOWITBALL, the versions so far, a green knowitball.co.uk pill and "FOLLOW FOR v0.4". | client-kib
FACT-KIB-006 | [SUPERSEDED] Voice-over: Kokoro v1.0 offline, voice bm_george, speed 1.2, en-gb; the same setup as the game's commentary. | media,client-kib
FACT-KIB-007 | Learning from v01: v0.2 and v0.3 had no screenshots in the repo, so their beats had to be drawn diagrams. | client-kib
FACT-KIB-008 | Learning from v01: render frames in chunks of 250, one page per chunk; one long session crashed the page. | client-kib
FACT-KIB-009 | The one list of video ideas and the reference TikToks they came from (link, @account, what it is, style, what we made) is docs/marketing/video-ideas.md; add new references and ideas there. | client-kib
FACT-KIB-010 | Base voice for Knowitball videos is voice E: Chatterbox TTS's own built-in voice, finished with humanise.sh (mic-in-a-room). Mikey, 3 Nov 2026; replaces Kokoro bm_george and the George clone. | team,process,client-kib
FACT-KIB-011 | "Analysed like chess" videos (CH) are football first: a real pitch, every player a drawn icon with his name, the chess grades, eval bar and typed card laid on top. Never a chessboard with pieces (Mikey, 7 Nov 2026). | team,rule,client-kib
FACT-KIB-012 | Football-story videos are voiced by Hugo (ElevenLabs Voice Library, young modern London accent) on Mikey's ElevenLabs Starter plan; pauses trimmed to about 0.1 s (breath counts as silence) and the read sped up 13% with pitch kept, so it matches voice E's pace. | team,client-kib
FACT-KIB-013 | Our own posting tool (Admin → Marketing → Publish) posts a video from R2 storage to Instagram, Facebook and YouTube now or at a set time, and reads views/likes/comments; a chat posts with scripts/publish/post.mjs. YouTube posts stay private until Google approves the API audit; TikTok is not in it yet. | admin,process,client-kib
FACT-KIB-014 | The Knowitball Discord is a plan and kit: scripts/discord builds the server (10 roles, 21 channels, onboarding), Join buttons (footer, game Settings) show only once NEXT_PUBLIC_DISCORD_INVITE is set, and patch notes with a `discord` line post to #updates via DISCORD_UPDATES_WEBHOOK. | ui,process,client-kib
FACT-KIB-015 | Publish posts short-form only - Instagram Reels, Facebook Reels (3-90 s), YouTube Shorts (vertical, 3 min max, #Shorts added to the description); a Short's title is 100 characters at most, hashtags included. | client-kib
FACT-KIB-016 | "Secret B" is Mikey's name for the Publish key (PUBLISH_AGENT_TOKEN) that lets a chat post through Admin → Marketing → Publish; ask for "Secret B" by that name. | admin,team,process,client-kib
FACT-KIB-017 | The Brain page posts by itself: Send writes the post into publish_posts through Mikey's Supabase connector and the site's 5-minute timer posts Instagram and YouTube; Facebook is by hand on his profile. A video posts only if its file is in PKEY. | team,style,brain,client-kib
FACT-KIB-018 | Admin → Marketing now has Library, Post (the guided send), Publish and Results; the library is the video files in Cloudflare (Knowitball space = the team's R2 bucket, football and content = Mikey's own bucket) plus saved captions in the table marketing_videos; a Claude chat adds words with scripts/publish/library.mjs and files with upload-library.mjs (SPACE=kib). | data,admin,team,process,client-kib
FACT-KIB-019 | The "Top scorers, one season, week by week" video is a standard type; the recipe, rules and scripts are in tools/video-render/batch/SEASON_SCORERS_HANDOFF.md, made for the Premier League 2009/10 to 2026/27. | career,process,client-kib
FACT-KIB-020 | One-season top-scorer videos also exist for La Liga, Serie A, Bundesliga and Ligue 1 (2012/13 to 2026/27) and one-tournament ones for the World Cup (1966 to 2026) and Euros (1968 to 2024); recipe is Part 3 of SEASON_SCORERS_HANDOFF.md. | career,process,client-kib
FACT-KIB-021 | The "League table, week by week" video is a type; every club's place after each matchweek as flowing lines, then the full table; made for Premier League 2026/27 up to week 17, scripts pl_table.py and tally/pltable.html. | data,client-kib
FACT-KIB-022 | [SUPERSEDED] The "Matchweek, results to new table" video is a type; ten fixture cards flip to scores, then each result is applied to the table in playing order; made for Premier League 2026/27 week 17, scripts pl_table.py week and tally/plweek.html. | career,data,client-kib
FACT-KIB-023 | The matchweek results and new table video is a perfected type; Mikey only names the matchweek, the handoff in tools/video-render/batch/matchresults/README.md fetches the results and table, checks two sources, makes and ships the video. | data,team,process,client-kib
PRO-KIB-001 | Stat Twins episode for any player-season: write episodes/<player>.json, run make_episode.py, tts.py (Hugo), timeline.py, render.cjs; the format is locked to the Salah v02 cut 5 (Poster style). | career,style
PRO-KIB-002 | "Update my stats" (Mikey) = read publish_posts results from Supabase and write one doc per post into Mikey's Brain artifact database (collection stats); "post my videos" = post what he sent from Mikey's Brain with scripts/publish/post.mjs. | team,style,brain
PRO-KIB-003 | Publish has spaces - football (Mikey's Brain), content (Mikey's Brain: Content, artifact Enn1Dd9KwhEkJjvZSJNsxW), kib (team, later); each its own accounts, videos, posts; post.mjs --space; "post my content videos" / "update my content stats" use space content. | team,brain
REF-KIB-001 | Script v01, patch notes 0.1 to 0.3: the first Knowitball short, word for word with its sources. | process,client-kib
RUL-KIB-001 | Voice: short, cheeky, football-mad, numbers first ("9.8% to 47.6%"). | client-kib
RUL-KIB-002 | Real game footage only, or marked "ILLUSTRATION" on screen. | client-kib
RUL-KIB-003 | No real club badges or player photos in ads unless we have the right to use them. | client-kib
RUL-KIB-004 | Never claim a feature that is not live; every number comes from a patch note. | process,rule,style,client-kib
RUL-KIB-005 | Video endings: keep the end card on screen as it is, but the voice-over says only "Follow for more." (Mikey, 7 Nov 2026). | team,client-kib
RUL-KIB-006 | Football-story videos (like CH, analysed like chess) may use real match footage, real manager faces and real club badges; Mikey and Harry OK'd posting it (7 Nov 2026). Game ads still follow RUL-KIB-002/003. | team,client-kib
RUL-KIB-007 | Exception to RUL-KIB-003 for Mikey's Stat Twins videos only: real player faces, club badges and nation flags are allowed. | team,client-kib
RUL-KIB-008 | Stat Twins comparison cards keep the "player v his twin" framing and show the MOST IMPORTANT stats for the twin pick; never swap them for a generic "what matters for a striker" card. | rule,client-kib
RUL-KIB-009 | Race videos (points, goals, trophies, cards) hold the WINNER for about 1.2 seconds, then end; never the old 6 or 7 second ending. | rule,client-kib
RUL-KIB-010 | Season top-scorer videos come in three sets - Premier League, Big 5 leagues (league goals), and All competitions (club + country goals, season runs 20 July to 19 July). | career,client-kib
RUL-KIB-011 | Where-are-they-now for a club or country is always one real line-up photo whose players change shirts, never cards; no usable photo = do not make it and tell Mikey; cards are for award lists only. | team,rule,client-kib
RUL-KIB-012 | Matchweek results-to-new-table video pacing, the first score flips at 1.15 s (was 2.3) and the full results hold 1.35 s after the last flip (was 1.5) before the table; the default for every week. | data,client-kib

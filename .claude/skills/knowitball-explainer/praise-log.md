# Explainer praise log (short AND long)

**Update rule.** Harry, 14 Dec 2026: *"make an agent and skill based on the original video and whenever i have praised the output and we can update it - we shld do this for all things we are working on"*.
Whenever Harry praises or criticises an explainer (short or long), append it here, newest first, in the SAME commit as the work. If the method changes, change `SKILL.md` in that commit too.
Format: date · PRAISE / CRITICISM / RESULT · his exact words · which output · file or link.

**The original videos this format copies.**
- Short: the Cunha slip TikTok Harry gave on 6 Dec (https://vm.tiktok.com/ZN8QNNX9N/, breakdown `.recordings/cunha-slip-ref/index.md`), with "a mr beast progress bar".
- Long: Tifo by The Athletic (https://www.youtube.com/@Tifo/videos, Harry 8 Dec) for the look and scripting; our own v31 Cunha long (https://www.youtube.com/watch?v=clzG5u1xcMA) is now the formula (RUL-KIB-013).
- Voice and text: https://www.youtube.com/watch?v=xCXGhvPdXYc (Harry 7 Dec: "I like the text and voice here alot").

## Latest
- 30 Dec 2026 · CRITICISM · *"horrible captions, horrible"* · v86 Pochettino long: big all-capital Anton words, 3 or 4 at a time, the spoken word popping in yellow. Never use that style on a long video again. Four calm options shown instead (clean, dark glass, two weights, TV strap).
- 30 Dec 2026 · PRAISE · *"3 is good"* · the caption style for long videos now: a short phrase at a time, Montserrat, light with names, numbers and key words in extra bold, white, soft shadow, no box, no colour. Tool: `docs/marketing/videos/v86-poch-turnaround/long/cap86.py`.
- 30 Dec 2026 · REQUEST · *"I'd also like more real images that are combined in"* · v86: a real photo for every game, real cut-outs standing in the 3D ground.

## Score so far
- Cunha (v31): short 40k TikTok; long 225,784 views, 6.2% click rate, 1:29 of 3:40 watched. The proven one.
- Raphinha (v32): click rate 2.9% then 1.8%. "a failed attempt".
- Haaland (v43, 001): 2% click rate after 700 impressions.
- Dele (v50, 005): 2.3% to 3.7% click rate.

## Entries (newest first)

| Date | Kind | Harry's exact words | Output | File / link |
|---|---|---|---|---|
| 24 Dec | CRITICISM | "Hook 1 cheating ... re-look at every single video ... re-script redo the visuals" | v55 Slip Part 2 long v5 (Frame.io 008): the hook asked "is it cheating?" at 0:18 and answered it at 5:02; from 0:30 the pictures were comment and text cards on flat colour | v6: `v55-slip-part2/script.md` (the case for and against, answer in the last chapter, evidence in between), `long/film55.py` + `long/scenes6.py` (every picture a film shot); SKILL.md §8b rule 22 |
| 18 Dec | PRAISE | (voice clone test) "2 - that's really close to my voice - 3 is MILES off. Use 2 for the full mbappe video" / "ok now on paper we could make as many explainer videos and shorts as we want with this voice and it stays consistent with me being on camera - nice!" | Harry's ElevenLabs clone: 2 = eleven_multilingual_v2, 3 = eleven_v3 | SKILL.md §8b rule 21; `v56-mbappe-chop/long/vo.py --clone`, `timings.py --clone` (v7) |
| 17 Dec | CRITICISM | "show the view count on cunha, also show when you say smth like against alaves he got a yello for diving, making the same mistakes again where u are showing a cut out of bellingha instead of full body" | v55 long (v3 notes) | rule 20 in SKILL.md §8b; `v55-slip-part2/long/scenes55.py` |
| 14 Dec 2026 | CRITICISM | "Do these with max efficiency please but quality." / "my notes aren't always frame accurate, look around 3 seconds either side." | v56 long v5 → v6 | Frame.io notes on v5 |
| 14 Dec 2026 | CRITICISM | 4.6 s and 85 s: "weird audio echo"; "remove pauses and master audio perfectly" | v56 long v5 voice | Cause: two lines replayed the tail of the line before. Fixed in `timings.py` |
| 14 Dec 2026 | CRITICISM | 16.4 s: the facecam reveal is "very low res"; "we lose the Mbappé transition here" | v56 long v5 title | Back to v4's full-frame pencil title over the hero Mbappé |
| 14 Dec 2026 | CRITICISM | 104 s: "a weird Gvardiol flash" (half a transition); 113 s another half transition; 128 s "too quick"; 146 s "bad transition again" | v56 long v5 `fig_wipe` | Replaced by a whip pan (`whip`), SKILL.md rule 15 |
| 14 Dec 2026 | CRITICISM | 146 s: graphics cover the highlight; "the same visual over and over is boring" | v56 long v5 stop_it/trap | New angles: from behind and above, from in front |
| 14 Dec 2026 | REQUEST | 152 s: a cartoon bear trap snapping on Konsa, a comedic fall sound "like a Star Wars death noise" | v56 long v6 trap | Our own ElevenLabs scream, not the real recording |
| 14 Dec 2026 | REQUEST | 0.0 s: a Pro Clubs-style name tag over Mbappé's head for 3 s; no top bar for the first 9 s | v56 long v6 cold open | `name_tag`, `BAR_IN` |
| 14 Dec 2026 | CRITICISM | 24 s: player names instead of "FOLLOW"; 89 s: text on top of the players, bring back the tags; 136 s "get rid of cut off"; 141 s a word half cut; 209.5 s Ronaldo cut off | v56 long v5 | All fixed in v6 |
| 14 Dec 2026 | REQUEST | 220.5 s: the end screen should start at the last facecam, the video ends a few seconds after | v56 long v6 end screen | SKILL.md rule 17 |
| 14 Dec 2026 | CRITICISM | Necks barely changed in v5 | v56 long v5 men | `NECK_K` 0.12, SKILL.md rule 18 |
| 14 Dec | CRITICISM | (via the coordinator) "also adding a Konsa POV version of the shot mixed in with ref POV would be cool on one of the replays" | v56 long v5 | `v56-mbappe-chop/long/build.py` s_pov (L09) |
| 14 Dec | CRITICISM | "skin colours must match the real players" / "the models show too much neck" | v56 long v4 models | `build.py` SKIN, neck_fix; SKILL.md §8b rule 18 |
| 14 Dec | CRITICISM | (end screen, in his recording) "I don't like this cut out. That's like cut off at the bottom. I prefer the full screen one a lot ... a side by side of Ronaldo and Mbappé in the middle the two videos on the other side and the subscribe thing at the top" | v56 long v4 end | `build.py` s_endscreen; SKILL.md §8b rule 17 |
| 14 Dec | CRITICISM | (L25) "we've said that a couple times now ... just remove 25" | v56 long script | `lines.json` |
| 14 Dec | CRITICISM | (in his recording) "the Knowitball badge in the top left can go to either the bottom left or the bottom right and the bar at the top should be the full screen" | v56 long v4 | `build.py` top_bar; SKILL.md §8b rule 16 |
| 14 Dec | PRAISE + CRITICISM | (watching the v4 cold open while recording) "Oh, this animation is sick. We need to do this for every clip, the crowd, the colors, the transitions. We need to do this for the whole clip." / "Incredible, incredible ... oh my god, incredible" | v56 long v4 cold open | SKILL.md §8b rule 15; `build.py` draw3d (film look) + fig_wipe |
| 14 Dec | CRITICISM | (his recording, facecam) "not face cam until it says fans have given it a name ... that's when I come on the screen" / "the intro and the outro will be face cams" | v56 long v5 | SKILL.md §8b rule 19; `harry_takes.py` FACE |
| 14 Dec | CRITICISM | (Frame.io, v2/v3, still open in v4) "exaggerate the chop" ("looks like he moved it left"); "clearer explaining shot"; "top bar fills quickly then slows per chapter"; "this reveal should be better"; "exaggerate Ronaldo's movement, each has their own flair in the side by side"; "side by side: full body, central, 50/50" | v56 long v2/v3 | `chop3d.py` CUT, flair; `build.py` chop_path, s_feet, bar_x, s_reveal, s_split |
| 14 Dec | PRAISE | (on a Konsa-chop fan edit, mb-ref4) "like this angle, this pace, everything is so cool, id love if we can recreate this look at some point and make the intro super interesting" | look reference for v56 long v4 cold open | SKILL.md §8b rule 13b; `build.py` draw3d_film / film_grade / open_net / body_wipe |
| 14 Dec | CRITICISM | "yes rebuild the chop and I think we can make the zoom in/camera movement slow mo even better" | v56 long v3 (0:04-0:08) | SKILL.md §8b rule 13; `v56-mbappe-chop/long/chop3d.py`, `build.py` cine_cam |
| 14 Dec | CRITICISM | "let's make this look more like the arsenal one was on the right side of penalty box more so when konsa got sent, let's give him his shirt number, clean up the models a little but and have like a 3d slow mo animation as Mbappe does his trick with matching sound effects" | v56 long v2 (0:06) | SKILL.md §8b rule 13; `v56-mbappe-chop/long/chop3d.py` |
| 14 Dec | CRITICISM | "make him full body and give him depth like s tifo video, can give him a better effect too" / "let's show the images behind the text" | v56 long v2 (0:08, 0:09) | `v56-mbappe-chop/long/build.py` victims |
| 14 Dec | CRITICISM | "have the text enter with more motion., maybe being drawn in by a pencil or smth" | v56 long v2 (0:15) | `build.py` pencil_text |
| 14 Dec | CRITICISM | "I don't love thee static shot's we could do like a rewind of the opening shot here, then have it zoom out and have defenders watching a tv then the screen going b+w with the headline" | v56 long v2 (0:16) | `build.py` rewind_tv |
| 14 Dec | CRITICISM | "this today section could be better, I also feel the music could be more interesting and we need a ??? section that hooks people until the end ... maybe it reveals that in reality this is the RONALDO chop and that's the big reveal" | v56 long v2 (0:24) | SKILL.md §8b rules 12, 14 |
| 14 Dec | CRITICISM | "overlapping captions/graphic." / (GVARDIOL and MBAPPÉ labels overlap at 1:00) | v56 long v2 (0:37, 1:00) | `build.py` diagram |
| 14 Dec | CRITICISM | "again chop was further into the box" / "this one was more in the box, definitely didn't look the same, we shld show this one in 3d with the same slow mo mechanic" / "again update this to be the right way" | v56 long v2 (0:40, 0:58, 1:16) | SKILL.md §8b rule 13 |
| 14 Dec | PRAISE | "The cunha vid performed amazing and we need to try and understand why and build on it" | v31 long | `docs/marketing/videos/v55-slip-part2/why-cunha-worked.md` |
| 12 Dec | RESULT | "okay nice 240 impressions on Dele Allie 3.7% ctr. Not too impressed" | v50 long | `v50-dele/upload.md` |
| 12 Dec | CRITICISM | "make sure not only that every change is right, but that one clip into the next is right, the joins are right, the transitions are good(like the salt/cunha one - get creative with new ones)" | v50 long v7 | `v50-dele/build/render_v4.py` |
| 11 Dec | CRITICISM | "woahhh this edit is fucked ip after 50 seconds why is the stats getting just sped through and the captions out of place ... if smth is popping up for less than 1 second it's usually not a good idea" | v50 long v6 | SKILL.md §8b rules 9-10 |
| 11 Dec | CRITICISM | "How can the long for take so long just to be wrong everytime. From now I want it faster and I want to give quicker feedback" | v50 long | SKILL.md §8b rule 8 |
| 11 Dec | CRITICISM | "ur using an ai voice alot why? if I said best take use it - the visuals are good though - so many audio cut offs" | v50 long | `v50-dele/build/cam_takes.py` |
| 11 Dec | PRAISE + CRITICISM | "I like the musci choice thoug hand how it starts wit hno VO" / "the audio is cutting off words alot fix that and fix the audio mix to sound super proffesional" | v50 long | `v50-dele/build/vo_v4.py` |
| 11 Dec | CRITICISM | "I hate this sandpaper type nose every couple of seconds the rest of the best is perfect" | v50 long | `v50-dele/build/render_v4.py` |
| 11 Dec | PRAISE + CRITICISM | "the flownis great, the transition in and out of facecam could've been more interesting, use a real silhouette of bellingham rather then a model" | v50 long v1 | `v50-dele/script-v4.md` |
| 11 Dec | CRITICISM | "where's the 3d model, remember we are basing it off cunha, all the key moments ... we can use 3d models alot and top down tactics views" | v50 first visuals | `v50-dele/concept.md` |
| 11 Dec | CRITICISM | "all of the graphics could have more motion, we could go back to our amazing transitions ... the progress bar at the top is gone" | v50 first visuals | `v50-dele/build/visuals.py` |
| 11 Dec | PRAISE | "Although the cyra was bad I think that having ny face straight after the hook was a good play, and integrating facecam more throughout the video" | v31 long | RUL-KIB-013 |
| 10 Dec | RESULT | "Haaland vid has 2% ctr after 700 impressions we need to save this wuick" | v43 long | `v43-haaland-touches/long/YOUTUBE.md` |
| 9 Dec | PRAISE | "that intro is perfect" | v43 long intro | `v43-haaland-touches/long/scenes.py` |
| 9 Dec | CRITICISM | "I genuinely think we could also just cut out evertything from 7 seconds to 43 seconds in the intro ... it takes too long to become interesting" | v43 long | `v43-haaland-touches/long/` |
| 9 Dec | PRAISE + CRITICISM | "Okay, this is looking much better ... My face doesn't need to be in the corner of all shots ... I also have to not be clearly just reading the teleprompter ... I'm loving some of these new motion graphic changes ... what happened to all the real still pictures" | v43 long | `v43-haaland-touches/long/facecam_v43.py` |
| 9 Dec | PRAISE | "I do want to say the Haaland visuals look amazing" | v43 long | `v43-haaland-touches/long/scenes.py` |
| 9 Dec | PRAISE | "I really like some of these facecam effects" | facecam fx reference | `.recordings/ref-facecam-fx/index.md` |
| 9 Dec | CRITICISM | "the visuals here suck. It's too far forward ... have it top down and just split the screen like use the short type of visuals" / "so far there's not really been like a hook" | v43 long v1 | `v43-haaland-touches/structure.md` |
| 8 Dec | CRITICISM | "the short definetely didn't bang so let's make the next one way more like cunha than raphina - raphina vid seeming like a failed attempt although I still like the tifo style - and human voiceover needed" | v32 | RUL-KIB-013 |
| 8 Dec | PRAISE | "btw the cunha youtube vid has exploded so the next one we can go back to that formula again" | v31 long | `v31-cunha-slip/youtube-long.md` |
| 8 Dec | PRAISE | "amazing other than v5 will be done" | v32 short v4 | `v32-raphinha-explainer/build4.py` |
| 8 Dec | CRITICISM | "the transition into the video shoildn't just be the thumbnaii, that'd lazy ... I also HATE the sound effect at 5 seconds" | v32 long | `v32-raphinha-explainer/long/` |
| 8 Dec | PRAISE | "the long form video is very good" | v32 long | `v32-raphinha-explainer/long/` |
| 8 Dec | PRAISE | "right now i'm loving our short style i like the way that we use 3d models" | v31/v32 shorts | SKILL.md §1-7 |
| 8 Dec | CRITICISM | "we don't want the same transitions every single video" | v32 short | SKILL.md §2 |
| 7 Dec | CRITICISM | "you need to smoothen iut all the transitions and blurs and make sure that the music is better ... and add sound design" | v31 long | `v31-cunha-slip/long/final_v4.py` |
| 7 Dec | CRITICISM | "let's start the cunha vid with the 3d model shooting and then a snapshot of the civentry goal, the current is rlly bad, don't just stick fulls screen images for the sake of it" | v31 long | `v31-cunha-slip/long/scenes_long.py` |
| 7 Dec | PRAISE | "yes the new one is good with lesser outline" | v31 long facecam cut-out | `v31-cunha-slip/long/facecam.py` |
| 7 Dec | PRAISE | "noce I like the music, now finish the builds" | v31 short | `v31-cunha-slip/build7.py` |
| 7 Dec | PRAISE + CRITICISM | "this is great but the music is a bit too jpy, I need something a bit more curious" / "detective is good but match it to the pace of the video" | v31 short | SKILL.md §5 |
| 7 Dec | CRITICISM | "voice sounds too robotic - can we try a new elevenlabs choice for a uk one" | v31 short | `v31-cunha-slip/vo_eleven.py` |
| 6 Dec | PRAISE + CRITICISM | "this is looking good but the voice should be a but more uk ai, and also can we start with a pocture of the cunha goal vs coventry" | v31 short v1 | `v31-cunha-slip/build.py` |

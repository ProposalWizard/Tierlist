# Never judge a video by stills alone (Harry, 17 Dec 2026)

Harry's words, after the UCL Imperialism animatic came out wildly off its reference: "Why does this happen our breakdown system is clearly not working if you can get a video that wildly wrong no? Think we need to udpate the agent/skill that does this."

Rule: never judge a video by stills alone. Before showing Harry any remake or reference-based video, compare motion, brightness, pace and facecam against the reference with compare.py (scripts/screen-video/compare.py), and fix every flag or say why it differs on purpose.

What went wrong: the breakdown of Pazjor's two Imperialism videos gave cuts, a transcript and stills, and we matched the cut count. Then we judged our animatic by a contact sheet with one still every 30 s. The later review (docs/marketing/videos/ucl-imperialism/video/motion-direction.md) found what the sheets could never show: nothing moved inside our shots, our frames were half as bright, a third were near black, runs of the same background made the cuts feel slow, the facecam was a badge, and the board never zoomed in. Nothing measured ours against the reference with the same measures.

The fix: scripts/screen-video/measure.py (run on every reference, playbook C of the screen-video skill) and scripts/screen-video/compare.py (the gate, playbook D; also in tiktok-remix, video-concepting and video-board step 6). First run: docs/marketing/videos/ucl-imperialism/video/compare-v1.md.

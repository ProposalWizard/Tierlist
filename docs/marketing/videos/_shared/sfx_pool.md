# The sound effect pool

Real sounds cut from a creator's "steal my favorite SFX" TikTok (vm.tiktok.com/ZN8Ceyap1, 9.9 s). Harry, 9 Dec 2026: "just use the sounds."
Files live in `.recordings/sfx-pool/tiktok/` (third-party audio, never in git). To re-cut: download the TikTok with yt-dlp, then cut with `atrim=<start>:<end>` at these times (seconds), read off the clip's editor timeline plus silence detection:

| Sound | Start | End |
|---|---|---|
| metallic_riser | 0.00 | 1.62 |
| camera_click | 1.74 | 2.10 |
| ding | 2.22 | 2.62 |
| mouse_click | 2.73 | 2.86 |
| iphone_charging | 3.28 | 4.24 |
| mac_typing | 4.33 | 5.45 |
| gear | 5.45 | 6.15 |
| camera_shutter | 6.15 | 6.57 |
| punch_stop_riser | 6.68 | 7.48 |
| cinematic_impact | 7.56 | 9.87 |

What each sound is for: `.claude/skills/knowitball-explainer/SKILL.md` section 10.

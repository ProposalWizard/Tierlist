---
id: FACT-KIB-025
type: fact
client: kib
tags: [client-kib]
status: live
date: 2026-12-25
source: "hub/README.md:7-9"
summary: A video's code is a plain three-digit number, given out by the content hub (shorts, long videos and statics each count for themselves); a new version keeps the number, and the file is called "<code> - <Title> - v<n>.<ext>", with - FB, - IG, - TT or - YT only for a cut made for one platform.
---
- New video: make it in the hub first (`save_video`) and use the number it gives. A chat without the hub takes the next number from docs/marketing/videos/short-codes.json and says that the video still has to go into the hub under that number.
- Series, format, audience, hook and who made it are fields in the hub, so they are not in the name any more. That is what the long code of FACT-KIB-021 was for.
- Up to 25 Dec: shorts 001 to 217, long videos 001 to 026 (022 to 024 are series of shorts, not used for videos).
- Said by: Harry, 14 Dec 2026 ('EVERY single video gets its own code - in chronological order of creation ... new versions don't add a number'), docs/marketing/videos/NAMING.md; the content hub hands the numbers out since 25 Dec 2026.

---
id: FACT-DAT-020
type: fact
client: dat
tags: [career, rule, data]
status: live
date: 2026-12-25
source: "lib/star/cleanText.ts:1-11"
summary: Half an emoji or a zero character in a career makes the database refuse the whole save ("Empty or invalid json"). Every upload is cleaned; cut text with cutText, never slice.
---
Cut by position (`slice(0, 2)`, `name[0]`) can keep half an emoji. `lib/star/cleanText.ts`: `cutText` for text a player or the game shortens, `cleanSave` on every upload (`saveBodyServer.ts`).
Found 25 Dec 2026: `initialsOf` broke feed accounts named with an emoji (Football Twitter switch, admins only). 20 of 20 test careers broke at match 1 with it on, 0 of 20 with it off.
A save slot 1 failure is logged with the second try's error, which can name the wrong reason.

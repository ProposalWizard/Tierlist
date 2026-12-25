---
id: FACT-KIB-021
type: fact
client: kib
tags: [rule, client-kib]
status: superseded
superseded_by: FACT-KIB-025
date: 2026-12-10
source: "Harry, chat 10 Dec 2026 (Marketing Studio plan v4): a serious naming convention like Untamed in Zocialgen, from 001, date, format, audience, type, hook type"
summary: Every Knowitball video gets a code before it goes out, KIB-001 | 261210 | f:SH | a:CAS | t:TW | h:NUM | s:SALAH | v:AI (number, made-on date, format, audience, type, hook, subject, voice, x: test version); file form KIB-001_261210_f-SH_…; made by lib/publish/code.ts from the lists in lib/publish/codeLists.ts, never typed.
---
- Number first, starts at 001 per group (KIB Knowitball; MKF, MKC Mikey's spaces), never reused; all cuts of one idea share it.
- Required: number, date (YYMMDD, UK time), f: a: t: h:. Optional: s: subject (capitals and digits), v: voice, x: one-letter test version.
- Anything after " // " is a free note and is never read. The reader is forgiving (any case, any order, bars or underscores); checkCode is strict.
- New values: add a line in codeLists.ts. Never rename or reuse a short form (old codes keep their meaning).
- Why tagged parts: Untamed's agency names (a:, vs:, vh:) read 99% cleanly because a process makes them; Zocialgen's typed Supply Life names were 46% unstructured (Zocialgen docs/processes/ad-naming-spec.md).
- Test: npx tsx tests/star/videoCode.mts.

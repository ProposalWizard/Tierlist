---
id: FACT-3D-004
type: fact
client: 3d
tags: [three-d]
status: live
date: 2026-11-28
source: "lib/star/speedTest.ts:1-25"
summary: The speed test is one tap, then just play (free play, stops at 15 min) or guided (a checklist in any order); read a test with npx tsx scripts/perf-report.mts --session <id> or --latest.
---
Harry, 28 Nov 2026: "I want to just play the game for say 10 mins and u save all findings needed - maybe have a guided/non guided test". Start: Settings → 🛠 Dev → Start speed test (or the guided link), the admin tab's Speed test Start / Guided, or ?speedtest=free|guided. Stop: tap the red dot. It keeps per-screen frames, every hitch over 100 ms with what was tapped, loading screens, jumps between screens, quality changes, errors, memory, device; the card on the phone shows the grade (A–E), top 5 slowest moments, slowest loads. The old step-by-step Lag test stays in Settings as "Old lag test". Code: lib/star/speedTest.ts (pure), lib/star/speedTestRun.ts, components/star/SpeedTest.tsx.

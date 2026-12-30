---
id: FACT-UI-037
type: fact
client: ui
tags: [three-d, ui]
status: superseded
superseded_by: FACT-UI-070
date: 2026-12-28
source: "components/star/ThreeDNotice.tsx"
summary: The 3D notice is one small line under the main menu title (or in the gap on Home), with How to fix and a cross; steps are worded for iPhone, Android or computer. It checks 2.5 s after the game opens and every 2 minutes; on other screens it waits.
---
Card E8 (28 Dec 2026): the old box covered Continue and every menu button on a phone. Replaces FACT-UI-028. Still true from there: it shows when the browser has no WebGL or has fallen back to slow software drawing; laptop-chip GPUs (AMD Radeon(TM) Graphics, Intel UHD/Iris) open on Medium, not High; "✕" hides it for the visit. Tests: tests/star/perf3d.mts.

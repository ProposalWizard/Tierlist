---
id: FACT-UI-028
type: fact
client: ui
tags: [three-d, ui]
status: live
date: 2026-11-30
source: "components/star/ThreeDNotice.tsx; lib/star/three3d/webglProbe.ts; lib/star/three3d/quality.ts tierHintFromGpu"
summary: The 3D notice checks 2.5 s after the game opens and every 2 minutes; it shows when the browser has no WebGL OR has fallen back to slow software drawing. Laptop-chip GPUs (AMD Radeon(TM) Graphics, Intel UHD/Iris) open on Medium, not High.
---
30 Nov 2026: Mikey's HP Envy x360 13 (AMD integrated "Radeon(TM) Graphics") ran 3D, then 5-10 minutes later the garden crawled and 3D stopped; earlier the title screen had shown the flat player and switched to the 3D one by itself. Same machine as FACT-UI-027 (Chrome turned graphics acceleration off; a relaunch fixed it for a while). Reasoned, not measured: Chrome's graphics process kept failing and Chrome fell back to software drawing, then none. Changes: (1) `webglState()` reads the renderer name; SwiftShader / "Microsoft Basic Render" count as "software", and the notice says "3D is running slowly". (2) Rechecked every 2 minutes until it finds a problem; "Got it" hides it for the visit. (3) `/radeon/` matched his laptop chip as High; built-in laptop chips are now Medium (AUTO_VERSION 3 recomputes saved hints). Discrete cards (RX, RTX, GeForce) stay High. Test: tests/star/perf3d.mts.

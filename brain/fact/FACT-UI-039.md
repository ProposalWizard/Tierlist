---
id: FACT-UI-039
type: fact
client: ui
tags: [ui]
status: live
date: 2026-12-28
source: "lib/star/matchView.ts, lib/star/passCamera.ts (cards M44, M30, M45, M46)"
summary: 2D match look is final: view New, framing Zoom, 20 degrees; corners, crosses, cutbacks and tight angles stay side-on to the end; penalties upright; one match camera.
---
Replaces FACT-UI-007 and FACT-UI-008. 2D players Style A and ball New, as before. The action-fit
camera, the "New framing (test)" switch and the Wide chances setting are deleted.
After your pass the picture keeps you, the ball and the goal (lib/star/runCamera.ts). In a build-up it
keeps the man who hits a pass and the man it is for (lib/star/passCamera.ts).

---
id: FACT-UI-038
type: fact
client: ui
tags: [three-d, economy, ui]
status: superseded
superseded_by: FACT-UI-060
date: 2026-12-28
source: "components/star/menu/MenuPlayer.tsx"
summary: Every phone, Low 3D quality and slow software drawing too, makes the main menu picture of your 3D player once and keeps it; the drawn man stands in after 6 s, and stays only with no WebGL or after two page deaths. The garden, casino, 3D phone and Home player are still flat on software drawing.
---
Card E1 (28 Dec 2026). Replaces FACT-UI-029 for the main menu; the rest of 029 stands: softwareDrawing() in lib/star/three3d/webglProbe.ts, automated browsers keep 3D (?soft3d=flat tests it, ?soft3d=3d overrides). The 3D notice no longer sits by the cookie box (FACT-UI-037).

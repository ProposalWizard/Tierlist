---
id: FACT-UI-060
type: fact
client: ui
tags: [three-d, ui]
status: superseded
superseded_by: FACT-UI-071
date: 2026-12-28
source: "components/star/menu/MenuPlayer.tsx"
summary: Every phone with a graphics chip, Low 3D quality too, makes the main menu picture of your 3D player once and keeps it; the drawn man (your skin, hair, drawn face) stands in after 6 s, and stays with no WebGL, on slow software drawing, or after two page deaths.
---
Card E1 (28 Dec 2026). Replaces FACT-UI-038, which also made the picture on software drawing: measured on this shared machine with no graphics chip, that froze the menu twice for about 15 s, so it follows the rule the garden, casino, 3D phone and Home player already have (softwareDrawing() in lib/star/three3d/webglProbe.ts). Automated browsers keep 3D (?soft3d=flat tests the flat man, ?soft3d=3d overrides). Closing the page while the picture is being made is not counted as a page death.

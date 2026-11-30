---
id: FACT-UI-029
type: fact
client: ui
tags: [three-d, economy, ui]
status: live
date: 2026-11-30
source: "lib/star/three3d/webglProbe.ts softwareDrawing; components/star/{Garden3D,Casino3D,HousePhone,ToonHomePlayer,ThreeDNotice}.tsx; components/CookieConsent.tsx"
summary: When the browser draws 3D the slow software way, the garden, casino, 3D phone and the 3D player on Home/title show their flat drawn versions; automated browsers keep 3D (?soft3d=flat tests it, ?soft3d=3d overrides). The 3D notice sits above the cookie box.
---
30 Nov 2026, Mikey: "Yes, build 1 and 3". Measured here on software drawing (dev build, shared machine): garden 1 frame a second on High and on Low, so no quality tier saves it. `softwareDrawing()` is asked each time a 3D place opens; true only when the renderer name is SwiftShader / Microsoft Basic Render and the browser is not automated (navigator.webdriver), because the playtest, bench and filming tools all run on software drawing. The shop and house are reached only through the 3D garden's doors or the 3D phone, so they follow. The notice (FACT-UI-028) says "show their flat versions" in this case and lifts itself by the cookie box's height (`data-cookie-box`). Seen: flat garden on /star-garden3d-dev?soft3d=flat; notice above the cookie box. Not seen: the flat title player in a career; a real laptop on software drawing.

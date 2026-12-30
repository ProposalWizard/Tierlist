---
id: FACT-UI-070
type: fact
client: ui
tags: [three-d, ui]
status: live
date: 2026-12-30
source: "lib/star/three3d/webglProbe.ts, gentleContext.ts, autoHeal.ts, components/star/ThreeDNotice.tsx"
summary: 3D that is refused or lost is asked for again on our side (gentler options, one probe kept, rebuilt after a loss, quality down first). Only a phone with no 3D at all, or slow software drawing, plays in light mode; the line about it is calm, shown once on the menu from the second visit, and in Settings, Graphics.
---
Card E8 (Harry, 30 Dec 2026: "there has to be a fix on our side ... it's a good warning but it will put people off playing"). The line: "Playing in light mode. Want full 3D?", the steps on a tap; never the words broken, slow or off. A "no" is asked again after 4 s, a "yes" is kept 2 minutes; losses while the page is hidden do not count. What we cannot fix: hardware acceleration switched off, a blocked graphics driver, a browser with no WebGL 2, iPhone Lockdown Mode. Replaces FACT-UI-037. Tests: tests/star/lightMode.mts, perf3d.mts.

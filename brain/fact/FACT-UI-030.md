---
id: FACT-UI-030
type: fact
client: ui
tags: [career, ui]
status: live
date: 2026-12-01
source: "components/star/ui/glassLook.css:168-183"
summary: The career game's glass skin has no live blur at all: every backdrop-filter was removed and one rule turns it off for everything under .star-skin-glass, inline styles too; panels keep their dark tint over the already-blurred stadium picture.
---
Mikey, 1 Dec 2026: the blur made his HP Envy laptop lag ("same design but without
that"). The phone app has had the same rule since 13 Nov 2026 (app/globals.css,
body[data-kib-app]); the website did not. Reasoned, not measured: a live blur
behind a panel is redone every frame the game moves under it, and the stadium
behind the panels is already blurred in the picture itself (baked 19 Nov 2026), so
removing it changes the look very little. Not covered: screens outside the glass
skin (the Pitch skin, the 3D screens' own overlays, pop-ups drawn on the page body).
Measure on the laptop before claiming the lag is gone.

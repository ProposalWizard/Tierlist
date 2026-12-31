---
id: FACT-UI-072
type: fact
client: ui
tags: [three-d, ui, admin]
status: live
date: 2026-12-30
source: "lib/star/hall/, components/star/hall/, tools/hall/README.md, app/star-hall-dev/"
summary: Three new Halls of Fame wait on /star-hall-dev for Harry's pick (a 3D museum, a wall of framed shirts, turning gold cards). The game keeps its own Hall while HALL_LOOK is null; today's Hall now shows the real 3D Golden Ball, not the painted one.
---
Card E5 (Harry, 30 Dec 2026: "This dead 2d golden ball has to go, the whole hall of fame could look way better - need options"). The one switch is `HALL_LOOK` in `lib/star/hall/look.ts`: null, "museum", "wall" or "cards". What a legend shows is read from the kept career by `lib/star/hall/legend.ts`; how careers are kept did not change. A kept career has no league table, so `inHisShirt` dresses him in his main club's kit. Pictures in `public/star/hall`, made by `tools/hall`. Low quality, less motion and no 3D show stills. Tests: tests/star/hallLooks.mts.

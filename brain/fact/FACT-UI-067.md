---
id: FACT-UI-067
type: fact
client: ui
tags: [three-d, career, admin, ui]
status: live
date: 2026-12-30
source: "components/star/menu/career/CareerMenu.tsx"
summary: The main menu is your own 3D player from behind, moving, at the place your career has reached (five places), with one line of small buttons at the bottom; three layouts on /star-menu-dev, the switch is MENU_DESIGN in lib/star/menu/career/line.ts.
---
Cards E1 and E2 (30 Dec 2026). Harry, 30 Dec: "You, but the animation has to match the opening screen or use your current players model (also has to match where you are in your career)" and "bits at the bottom shouldnt take up 2 lines. mock up some new designs". Replaces FACT-UI-060: the menu of 28 Nov (plinth, banners, MenuPlayer.tsx, MainMenu.tsx) is gone.
- He is live 3D (lib/star/menu/career/you3d.ts), made while the opening holds on Tap to start, or once the menu is up; never while the game is loading. His still is kept on the device (youStill.ts) and shows first. Low 3D quality, reduced motion or software drawing: the still only. No 3D at all: the ready-made picture of him (still3d, card E8), never the old painted man.
- The bottom row stands on one line at 360, 375, 390 and 430 px (lineFits, tests/star/careerMenu.mts). Hall of Fame, How to play, Credits and Play Area are behind More in layouts 1 and 2.
- Layout 2 (two cards: Continue and Story mode) is in the game until Harry picks; 1 and 3 are on the test page only.

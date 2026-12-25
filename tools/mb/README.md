# Mo and Barry (/mb)

Mo and Barry (/mb, team and testers only) is Leo's two-player platformer, online by room code. An original game: its characters, places, art, music and sound are its own, all made in code; nothing is taken from any other game.

- Rules and movement: `lib/mb/sim.ts`. Places: `lib/mb/levels.ts`. Online: `lib/mb/duo.ts`. Picture: `lib/mb/view.ts` (puts it together), `clay.ts` (materials, shapes), `cast.ts` (characters, creatures, bosses), `garden.ts` (ground, plants, water), `glass.ts` (glow, far blur, colour, sky light). Sound: `lib/mb/sound.ts`. Voice chat: `lib/mb/voice.ts`.
- Screens: `components/mb/`. Page: `app/mb/page.tsx`.
- Tests: `npx tsx tests/mb/levels.mts [1-16] [foes [leg]]` (11 is a climb: 11a and 11b; a leg is lantern to lantern, for the long places with enemies in) `npx tsx tests/mb/duo.mts` `npx tsx tests/mb/together.mts` `npx tsx tests/mb/round3.mts` and `npx tsx tests/mb/round5.mts`. The search does not find the third seed in place 5 or the second in place 13 in time; both were collected with a hand-written walk.
- What makes a place good (general lessons, 25 Dec 2026): something new every 5 to 10 seconds; show an idea safely, then again with a twist; leave the path for a short side room full of drops, then come back a little further on; a lantern half way; hide the three seeds in three different kinds of spot; let drops point at secrets; end on something two people can do together.
- What one player does to the other (slam, pop, carry, throw) is an `x` mark: the one it happens to decides the result, so both phones agree. Lives and continues are each phone's own count, saved in `lib/mb/save.ts` (`tally`) and sent with every message.
- The look: soil and bark are photographs (`public/mb/tex`, CC0), everything else is made in code. A slow phone drops sharpness, then the glow, then shadows, by itself; a device with no graphics chip starts light. `?q=high` keeps the full picture on for screenshots. Map pictures are `public/mb/places/N.webp`: take them again after a change to the look.
- Voice goes straight between the two phones (no server of ours in between), so on some strict networks it will not connect; the game carries on without it.
- Two tabs without the server, on a dev build: `/mb?wire=local&lag=80`.

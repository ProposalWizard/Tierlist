# Moss & Bramble (/mb)

Moss & Bramble (/mb, team and testers only) is Leo's two-player platformer, online by room code. An original game: its characters, places, art, music and sound are its own, all made in code; nothing is taken from any other game.

- Rules and movement: `lib/mb/sim.ts`. Places: `lib/mb/levels.ts`. Online: `lib/mb/duo.ts`. Picture: `lib/mb/view.ts`. Sound: `lib/mb/sound.ts`.
- Screens: `components/mb/`. Page: `app/mb/page.tsx`.
- Tests: `npx tsx tests/mb/levels.mts [1-8] [foes]` and `npx tsx tests/mb/duo.mts`.
- Two tabs without the server, on a dev build: `/mb?wire=local&lag=80`.

# v51 · The last to stay wins the Premier League

Harry, 11 Dec 2026: "make the champions league last to win vid exactly but with premier league". A copy of v35 (`../v35-last-to-stay-ucl/`): same ring, one fixed 32° gap, hard sides, physics, sound design and winner card. Handoff: `docs/handoffs/2026-12-11-last-to-stay-premier-league.md`.

## What changed from v35
- **Clubs:** the 20 in `PREMIER_LEAGUE_CLUBS` (`lib/star/clubs.ts`), short names as `CLUB_SHORT_NAMES`. Badges: ESPN logo images in `.recordings/v51/badges/`.
- **Look:** purple lit behind the ring into near-black, white titles, green accent, pink-red OUT. No Premier League lion: text only. Dark crests (Spurs, Liverpool, Brentford) get a soft light halo so they show on purple.
- **Trophy:** a drawn Premier League trophy (Wikimedia Commons, transparent PNG), kept in `.recordings/v51/` only.
- **Text:** "THE LAST TO STAY / WINS THE PREMIER LEAGUE", "N CLUBS LEFT", "WIN THE PREMIER LEAGUE!".
- Badges stay 112 px with 20 clubs (Harry to confirm).
- Big six cast into the last six places (same run, badges moved only): Arsenal, Liverpool, Man City, Man United, Chelsea, Spurs; order among them is a seeded shuffle.

## Fair
Rules set first, seeds run in order 1-40, first in range taken. Range 28-36 s (the handoff's recommendation for 20 clubs; **to confirm with Harry**). **Seed 3** was first (32.7 s run, 35.5 s video). Raw winner Brighton, after casting **Arsenal**. `check_phase.py 3`: 0 overlaps. -15.0 LUFS.
Out order: Hull City, Fulham, Brighton, Coventry, Leeds, Ipswich, Aston Villa, Sunderland, Forest, Newcastle, Bournemouth, Everton, Palace, Brentford, Liverpool, Chelsea, Man United, Spurs, Man City, then Arsenal.

## Sound
No music; v35's `mix_sfx`. The cheer and confetti are stand-ins (v25 roar and a synthesised rattle) because v35's licensed files were not in this container. Swap them into `.recordings/v51/sfx/` and re-render.

## Post copy (v35's, club count changed)
- **Title:** The last to stay wins the Premier League 🏆
- **Caption:** All 20 Premier League clubs, one ring, real physics. Comment your pick BEFORE the end 👇
- **Pinned comment:** Who did you pick? 👇

Rebuild: `python3 build.py --seed 3 --cast`. Scan: `python3 build.py --scan 1 40`. Cover: `python3 cover.py`.

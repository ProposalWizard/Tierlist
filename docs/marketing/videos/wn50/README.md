# Where are they now x50 (Harry, 24-25 Dec 2026)
44 of 51 teams + Spurs 2019 v2 made and on Frame.io: Short Form/Bank/Where Are They Now (cover + caption in the comments). Higgsfield pictures: .../Higgsfield edits/<Team>.
Left: names needed from Harry for atletico14, juve17, milan07 (page "Name the players"). Image filter refused every photo of united99, united08, portugal16, juve20.
Order of work: choose.py (teams) > known.py / harry_names.json (who is who) > tm.py (latest club, Transfermarkt; put changes in plan.py UPD) > plan.py out.json <teams> (kit requests) > getedits.py > kitsheet.py (check) > picks.py > fg.py, masks.py (outlines, hints.py for stray legs) > make.py <team> (14 s video; --check = end picture) > cover.py > captions.py > upload.py; store.py keeps the Higgsfield pictures.
Lessons: check every club on Transfermarkt first (about 20 men had moved or retired since the match data); Brazilian sites print line-up order ("Em pé / Agachados"), use those before asking Harry; check the photo's match date against the year in the title.

## Swapped-in teams (25 Dec 2026)
Brazil 2002, France 2006, Iceland 2016, Real Madrid 2002 replace Man United 1999, Man United 2008, Portugal 2016 and Juventus 2020 (photos refused). England 2006 was refused too; Man City 2012 dropped (five men had no evidence of who they were).
- New team: `newfaces.py`, then `known.py`, `UPD` in `plan.py`, `KIT`/`GK` in `kits.py`. Line-up captions: equiposdefutbol2.blogspot.com prints them left to right.
- Badges: Transfermarkt crest by the club id in the transfer list (`img.a.transfermarkt.technology/wappen/head/<id>.png`). Check it is the right club.
- Kit prompts: write "First man: ...", not "1) ...". The numbers ended up on the shirts.
- `hints.py`: `MORE` = stray legs, `LAST` = front man wins, `BOX` = last word. Marks that spread onto skin do not matter; clothing does.
- Run `masks.py` one at a time (memory).

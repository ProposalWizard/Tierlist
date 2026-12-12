# v55 Squad value: Man City v Chelsea (12 Dec 2026)

Harry: "next short for today ... Mikey has attempted it but I think we can improve it and schedule for a couple of hours".
Reference: a FullStats Facebook reel, "UCL Squad Value", Barca v Man City (each XI side by side, bars and totals count up).

## What changed from Mikey's cut
- Data checked: each club's last starting XI from ESPN (City at Barcelona, CL, 8 Dec; Chelsea v Liverpool, PL, 5 Dec) and
  Transfermarkt values fetched 12 Dec (`data.json`). Mikey's City XI had Semenyo, Cherki and Dias, who did not start that game.
- Every row has both names (5 Chelsea rows had none); our own stored portraits; house fonts and purple look.
- Hook first ("WHICH XI IS WORTH MORE?"), rows land on the beat of our v53 track, verdict card at the end:
  "City's XI is worth €409M more · but Chelsea lead the PL head-to-head 27-21 · Who wins today? 5:30pm".
- The bar split is kept between 34% and 66% so the small side always fits its name and value; the numbers give the size.

## Make it
`python3 docs/marketing/videos/v55-squad-value-city-chelsea/build.py` (stills: `--still 1 6 15`). Faces must be in
`.recordings/v55-squad-value/faces/<sofifa_id>.png` (public bucket `tierlist-images/player-portraits/`).
Totals: City 980, Chelsea 571 (EUR M). 17.3 s, 1080x1920, 30 fps.

## After the 16:30 team news
Swap today's XIs into `data.json` (rows paired by formation place), change the subtitle to "TODAY'S XI", re-render.

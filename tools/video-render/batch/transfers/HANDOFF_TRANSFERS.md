# HANDOFF: "Transfer rumours" (how likely is each move?)

Give this whole file to an AI and say: "Make the Transfer rumours video for <PLAYER LIST>." It must come back with the same video we made on 15 Dec 2026 (11 players, 38.6 s), with only the players, clubs and percentages changed. Mikey checked it and said it is perfect. Do not "improve" the look, the timing or the sound.

Mikey is not a coder. Talk to him in plain English. Report honestly what you saw, measured or reasoned. Never claim you watched or listened to a video you did not.

## What is LOCKED and what you may change (Mikey, 15 Dec 2026)
This video is the perfected design. The 11 players above are only an EXAMPLE list, not the video. The same design must work for any list of players Mikey gives.

LOCKED (never change, never "improve", never drift from the screenshots):
- Canvas, 30 fps, layout, fonts, colours of the text, counter animation, glitch, title pan, logo position, crest size and dim/bright pairing.
- All timings (0.2 s intro, 3.4 s per player, glitch at 1.15 s for 0.8 s, counter 1.1 to 2.4 s, 1.0 s outro) and the whoosh sound.
- The picture treatment: cutout, 6.2 face-heights crop, old kit then new kit, unsqueeze step.
- The edit prompt wording and the model (seedream_5_5).

VARIABLE (the only things that change per video):
- Which players, and how many (length follows the formula in "What the video is").
- Per player: old club, new club, crests, club names, spotlight colour (the new club's main colour), percentage, photo, new-club kit, dx and sc nudges.
- Optionally the title words, only if Mikey asks.

If Mikey asks for a change to a LOCKED thing, say so in one line, make it as a new version, and do not overwrite this handoff until he confirms it is the new perfect version.

## What the video is
- 1080x1920, 30 fps, vertical. One slide per player, 3.4 s each. Total = 0.2 s + (players x 3.4 s) + 1.0 s. 11 players = 38.6 s.
- Each slide: a spotlight cone in the colour of the club he might join, his photo in his old kit, then at 1.15 s a 0.8 s glitch where the photo changes to the same picture with the new club's shirt. A counter rises from 0 to the percentage between 1.1 s and 2.4 s. Under it: old club crest > new club crest (old one dim, new one bright), the word LIKELY, his first name small and his last name big.
- Opening: the title TRANSFER RUMOURS pans in over the first 0.75 s. Brand logo top left (KNOWITBALL). Screenshots are in the board: title, before, glitch, after, end.
- Sound: one whoosh at each slide change, nothing else. Made in code by build5.py (numpy), identical every time.
- The drawing is tally/transfers.html (style 5). The build script is batch/transfers/v3/build5.py. Both are in the repo (branch ccr-e4ceba58-g6sz6t, folder tools/video-render/).

## The list file (this is all you change)
build5.py reads a list file: `python3 build5.py lists/<name>.json` (renders), `python3 build5.py lists/<name>.json stills 4.5,6.2` (stills only, written to out/still_<t>.jpg). Output: out/b-<name>b.mp4. Fields per player: key (cutout names out/<key>_A.png and _B.png), first, last, fromCrest and toCrest (file name in crests/ without .png), fromName and toName (text under the crests), color (spotlight, hex), pct (number from Mikey), dx (sideways nudge in px, + = right), sc (size, 1 = normal). The order of the list is the order in the video. The 15 Dec list, for reference:

{
 "title": "TRANSFER RUMOURS",
 "label": "TRANSFER PROBABILITY",
 "players": [
  {
   "key": "n_cunha",
   "first": "Matheus",
   "last": "Cunha",
   "fromCrest": "manunited",
   "fromName": "Man United",
   "toCrest": "psg",
   "toName": "PSG",
   "color": "#1c3f94",
   "pct": 17,
   "dx": 0,
   "sc": 1
  },
  {
   "key": "n_mateta",
   "first": "Jean-Philippe",
   "last": "Mateta",
   "fromCrest": "palace",
   "fromName": "Crystal Palace",
   "toCrest": "manunited",
   "toName": "Man United",
   "color": "#e2312a",
   "pct": 45,
   "dx": 0,
   "sc": 1
  },
  {
   "key": "n_osimhen",
   "first": "Victor",
   "last": "Osimhen",
   "fromCrest": "galatasaray",
   "fromName": "Galatasaray",
   "toCrest": "bayern",
   "toName": "Bayern",
   "color": "#dc052d",
   "pct": 30,
   "dx": 80,
   "sc": 1
  },
  {
   "key": "n_stones",
   "first": "John",
   "last": "Stones",
   "fromCrest": "inter",
   "fromName": "Inter",
   "toCrest": "everton",
   "toName": "Everton",
   "color": "#1b4fa8",
   "pct": 22,
   "dx": 0,
   "sc": 1
  },
  {
   "key": "n_benzema",
   "first": "Karim",
   "last": "Benzema",
   "fromCrest": "alhilal",
   "fromName": "Free agent",
   "toCrest": "lyon",
   "toName": "Lyon",
   "color": "#2a52b8",
   "pct": 65,
   "dx": 40,
   "sc": 1
  },
  {
   "key": "n_greenwood",
   "first": "Mason",
   "last": "Greenwood",
   "fromCrest": "fenerbahce",
   "fromName": "Fenerbahçe",
   "toCrest": "chelsea",
   "toName": "Chelsea",
   "color": "#0a3a8c",
   "pct": 3,
   "dx": -55,
   "sc": 1
  },
  {
   "key": "n_ramon",
   "first": "Jacobo",
   "last": "Ramón",
   "fromCrest": "como",
   "fromName": "Como",
   "toCrest": "realmadrid",
   "toName": "Real Madrid",
   "color": "#6f86c2",
   "pct": 55,
   "dx": 0,
   "sc": 1
  },
  {
   "key": "n_aitnouri",
   "first": "Rayan",
   "last": "Aït-Nouri",
   "fromCrest": "manchestercity",
   "fromName": "Man City",
   "toCrest": "manunited",
   "toName": "Man United",
   "color": "#e2312a",
   "pct": 33,
   "dx": 25,
   "sc": 1
  },
  {
   "key": "n_brown",
   "first": "Archie",
   "last": "Brown",
   "fromCrest": "fenerbahce",
   "fromName": "Fenerbahçe",
   "toCrest": "palace",
   "toName": "Crystal Palace",
   "color": "#1b458f",
   "pct": 40,
   "dx": 35,
   "sc": 1
  },
  {
   "key": "n_lepaul",
   "first": "Esteban",
   "last": "Lepaul",
   "fromCrest": "rennes",
   "fromName": "Rennes",
   "toCrest": "tottenham",
   "toName": "Spurs",
   "color": "#8a96c8",
   "pct": 18,
   "dx": 130,
   "sc": 1.3
  },
  {
   "key": "n_dke",
   "first": "Charles",
   "last": "De Ketelaere",
   "fromCrest": "atalanta",
   "fromName": "Atalanta",
   "toCrest": "brighton",
   "toName": "Brighton",
   "color": "#0057b8",
   "pct": 5,
   "dx": -25,
   "sc": 1
  }
 ]
}

## Steps for a new list
1. Get from Mikey: the players IN ORDER, the club each might join, and a percentage for each. If a percentage is missing, put a placeholder and tell Mikey in plain words (Osimhen was 30 as a placeholder). Never invent stats or quotes about real people. Check the move really is being reported (news search), and say if you could not confirm it.
2. Photo of the player (becomes picture A, old kit). Use batch/transfers/v3/harvest_t5.py: edit the queries in P, run `python3 harvest_t5.py <name>`. It pulls the main picture of recent news articles (dated Aug 2026 or later), keeps a picture only if it is at least 1000 px wide, shows exactly one face, and has room under the face. Look at every candidate yourself and pick the best (clear face, upper body, no other people). Save the pick as src/n_<name>.jpg. The label for his old club comes from the shirt in the photo or the news; say so if unconfirmed.
3. Kit of the new club (the 2026/27 home shirt). batch/transfers/v3/kits5.py searches for it (a flat picture of the shirt). Look at the pictures and pick a clean one. Say to Mikey if you could not confirm it is the 2026/27 shirt.
4. Higgsfield edit (picture B). Upload the player photo and the kit picture (media_upload, then PUT the file to the link, then media_confirm). Then generate_image with model seedream_5_5, aspect_ratio auto, both as image_references (photo first, kit second), and this exact prompt (change only the club name): "The first image is a photo of a footballer. The second image is the <CLUB> 2026/27 home shirt. Edit the first image: replace ONLY the football shirt (and its sleeves) with the exact <CLUB> shirt from the second image: same design, colours, stripes, sponsor, badge and kit maker logo. Keep the same person, face, hair, skin, body pose, lighting, framing and background exactly as in the first photo. Realistic photo, no extra text." Save the result as hfout/n_<name>.png. Look at it: the face must still be him, the shirt must be the new club's.
5. UNSQUEEZE. Higgsfield returns 4:3 (2352x1760) whatever shape the photo was, so a wide photo comes back squeezed sideways and the head looks too thin (Mikey noticed this on Mateta, Osimhen, Ait-Nouri and Lepaul). Run `python3 unsqueeze.py n_<name>` for every new player: it stretches the edit back to the photo's shape and keeps the squeezed copy in hfout_squeezed/. (Cunha, Stones and Ramon in the 15 Dec video were not stretched because Mikey had approved them as they were; do not stretch those three.)
6. Cutouts. `python3 cut3.py n_<name>` (rembg birefnet-general, keeps the biggest blob, finds the face with OpenCV, crops to 6.2 face-heights, writes out/n_<name>_A.png, _B.png and the face box into meta.json). Slow (about 1 min per player, run one at a time, in the foreground with timeout 115). If it says NO FACE, give the face box by hand: FACE=x,y,w,h python3 cut3.py n_<name>.
7. Crests. Put each club crest in crests/<club>.png (a transparent PNG; ESPN has them at a.espncdn.com/i/teamlogos/soccer/500/<espn id>.png). Pick the spotlight colour from the new club's main colour.
8. Write lists/<name>.json, render stills at each player's "after" time (0.2 + 3.4 x index + 2.6 s) and LOOK at every one.
9. Position by eye, Mikey's rule: not just the head, MOST OF THE BODY should sit in the middle of the card. If he is too far left, give dx a positive number; too far right, negative. A small player can get sc 1.3. Typical dx values were 25 to 130 px. Check again.
10. Render the whole video, then send it to Mikey (SendUserFile). Say what you checked by eye and what you did not.

## Hard rules
- Same look, timing and sound as the screenshots. Only the list changes.
- Photos, kit pictures and cutouts are other people's pictures: keep them in the git-ignored folders (src/, hfout/, hfout_squeezed/, out/, cand/, kit/), never in git. Do not commit videos.
- Do not put invented stats about real people in a video. Label every placeholder number to Mikey.
- Never use someone else's audio, faces or branding. The logo is tally/../batch/ucl/brand.png.
- Heavy jobs one at a time (flock /tmp/heavy.lock). Foreground sleep is blocked.

## Known limits
- The glitch needs the old and new photo to be the same shape, which is why step 5 matters.
- Higgsfield sometimes changes the face or crops an arm. Look at every B picture and redo one that is wrong.
- The kit year and the old-club label are read from pictures and news; say when you could not confirm them.

# Writes ../<cut>/script.md: post copy, the shot list with each line and caption, and how to fill the score.
import json,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import compose as C
cut=sys.argv[1]; extra=sys.argv[2] if len(sys.argv)>2 else ""
tl,meta=C.load(cut); caps=C.chunks(tl)
POST={
"loss":dict(title="Can Man United beat NOBODY? 😭",when="United LOSE at Newcastle",
  caption="We gave Man United a team with no players. No striker, no keeper, not even a sub. They still lost. Then Newcastle happened. Join the Discord: discord.gg/4kvXDZRBnh",
  pinned="Who did it: the keeper, Bruno or Zirkzee? 👇 Argue it out in the Knowitball Discord: discord.gg/4kvXDZRBnh"),
"draw":dict(title="Man United vs NOBODY ends 0–0 😭",when="it is a DRAW at Newcastle",
  caption="We gave Man United a team with no players. Zirkzee saved the point with his face. Join the Discord: discord.gg/4kvXDZRBnh",
  pinned="Best clearance of the season? 👇 Argue it out in the Knowitball Discord: discord.gg/4kvXDZRBnh"),
"win":dict(title="United won… but can they beat NOBODY?",when="United WIN at Newcastle",
  caption="United finally won, so we gave them a team with no players. They scraped it 1–0. Join the Discord: discord.gg/4kvXDZRBnh",
  pinned="Is this the turning point? 👇 Argue it out in the Knowitball Discord: discord.gg/4kvXDZRBnh"),
}[cut]
S=meta["shots"]; L={l["id"]:l for l in tl}
DESC={"q":"Tunnel walk-out, low front: Bruno (captain's armband) leads United out beside an EMPTY away line","q@1.9":"Side angle down the line: referees, Bruno, the keeper, the rest of the XI",
"noshow":"The away tunnel: empty, slow push in","nostriker":"Low over the empty centre circle to the far half","nomid":"Wide, empty pitch to the stand",
"nokeeper":"Empty far goal, net close, slow slide","nosub":"Empty away dugout, perspex roof","eleven":"The XI lined up in two rows, facing camera",
"concede":"Roof scoreboard: MAN UTD 0","tenmin":"Over Maguire's shoulder (5); bug clock runs 00:12 to 09:17","nobody":"Behind Bruno (8), empty half ahead, slow orbit",
"playout":"Low by the box: keeper rolls it out to Maguire","cb":"Over Maguire: he passes across the box to De Ligt","touch":"Keeper takes a touch he did not need",
"point":"Pan across Maguire, De Ligt, Dalot and the keeper pointing at empty grass","dorgu":"Tracking behind Dorgu (13) sprinting up the left","why":"Dorgu alone in the far half, looking around",
"zirk":"Zirkzee (11, tallest) jogging back into his own box","asked":"Zirkzee stood next to the keeper in the six-yard box; keeper shrugs",
"backpass":"Low behind the ball: Bruno's back pass rolls to the keeper","clear":"Side on: the keeper clears it straight into Bruno, it drops back",
"loose":"Close: the ball bobbles in the six-yard box","still":"Wide: five United players, nobody else on the pitch","panic":"Close, handheld: arms up, Zirkzee hands on head",
"hits":"Maguire's clearance hits De Ligt","rolls":"Ball's eye: the rebound rolls slowly at the goal","watch":"Wide: everyone frozen, watching it",
"getsthere":{"loss":"Goal line, ground level: it rolls in. Bug goes 0–1","draw":"Goal line: Zirkzee dives and stops it with his face","win":"Goal line: it stops right on the line"}[cut],
"lump":"Bruno hoofs it out from inside his own goal","lump@1.75":"Far end, empty net: it rolls all the way in. Bug goes 1–0",
"score":"Roof scoreboard with the NOBODY row","deeper":"Side on: United walk backwards ten yards","defeat":"Walk-off to the tunnel; bug clock to FT; FULL TIME board drops in"}
rows=[]
for s in S:
    lines=[l for l in tl if s["s"]-0.2<=l["s"]<s["e"]-0.1]
    cs=[c for c in caps if s["s"]-0.2<=c["s"]<s["e"]-0.05]
    rows.append(f"| {s['s']:.2f}–{s['e']:.2f} | {DESC.get(s['id'],s['id'])} | {' / '.join(l['text'] for l in lines)} | {' · '.join(' '.join(C.clean(w['w']) for w in c['words']) for c in cs)} |")
t3=meta["nframes"]/30
md=f"""# Matchday troll 3D · {cut.upper()} cut · Man United vs NOBODY (Newcastle v Man United, Wed 2 Dec 2026)

Post this one if **{POST['when']}**. 1080×1920, 30 fps, {L['follow']['e']+1.3:.1f} s. File: `knowitball-troll3d-{cut}.mp4`.
Contact sheet (one frame a second): `contact-sheet.jpg`. The score on the card is a **placeholder** until you run the command below.

## Fill tonight's score (one command, about 30 s)
```bash
scripts/matchday/troll3d.sh {cut} "2–1"      # Newcastle first: "Newcastle 2–1 Man United"
```

## Post copy
- **Shorts title ({len(POST['title'])} chars):** {POST['title']}
- **Caption:** {POST['caption']}
- **Hashtags (5):** #manutd #newcastle #premierleague #football #footballgame
- **Pinned comment:** {POST['pinned']}

## Beat sheet (picture, voice, captions)
Format copied from @jogaboquizo (decode: `.recordings/troll-ref/`, 67 s): low-poly 3D sim, flat AI narrator, yellow captions
2–3 words at a time with the spoken word in white, score bug top left, the other team never turns up, United concede through
their own panic. Ours: Blender 3D (built in code, `build/scene.py` + `build/shots.py`), United in red, no badges.

| time (s) | shot | voice | captions |
|---|---|---|---|
{chr(10).join(rows)}
| {t3:.2f}–{L['follow']['s']-0.15:.2f} | Score card: MEANWHILE, TONIGHT · NEWCASTLE x–x MAN UNITED · FULL TIME | {L['tonight']['text']} | (caption under the card) |
| {L['follow']['s']-0.15:.2f}–end | Discord end card (copied from v21b): logo, JOIN THE DISCORD discord.gg/4kvXDZRBnh, knowitball.co.uk/beta, FOLLOW FOR MORE | {L['follow']['text']} | none |

## Sound (RUL-KIB-010)
Voice only, like the reference: ElevenLabs "Adam" (stock flat narrator), eleven_multilingual_v2, stability 0.9, style 0, speed 1.1,
one take, loudness -14 LUFS. No music, no effects, no crowd: there are no sound effects to place, so none to check against picture.
{extra}
## Safe area (FACT-KIB-019, x 64–940, y 270–1420)
Score bug x 70–~560, y 300–354. Captions y 1300–1370, centred. FULL TIME board y 600–970. Score card y 470–1120. End card as v21b.

## Rebuild from scratch
`build/vo.py` (voice + word times) → `build/textures.py` → `blender -b -P build/shots.py -- {cut} <timing.json> <blend>` →
`build/render_all.sh <blend> <frames> <n>` → `python3 build/compose.py part1 {cut} <frames>` → `scripts/matchday/troll3d.sh {cut} "<score>"`.
"""
open(f"{C.D}/../{cut}/script.md","w").write(md); print("script.md written")

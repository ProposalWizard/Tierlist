# STORY MODE "HALF EACH": the shared page (every story-mode builder reads this first)

Harry, 25 Dec: "Make story mode separate from career. It has to be a movie-level amazing plot." "Analyze and start building the full story mode and just build it." He likes Telltale, The Sims and Alex Hunter's journey; set chances like Score Hero and Mini Soccer Star; branches. What he hated about our talks: "faces never react", "screenshots while people are talking", "weird angles", talk screen "too big", "too zoomed", "text hard to follow". And today, about a match picture: "instantly, why are the players so BRIGHT, these are things you need to look at."

**So the bar is: would this pass as a small animated film with a football game in it?**

## The story in five lines
A scout came to a Sunday league game, watched 45 minutes and signed the number nine. At half-time the number nine went to work. You're the one who put the shirt on. **"Half each"**: when you were six there was one pair of boots between the two of you, one had the first half, one the second. The crime in a child's words: "You had both." Everybody already knew, and nobody said.

Read it like a player before you build: `npx tsx scripts/story-mode/read.mts lies all`, then `… truth all chips/tell pen2/no nine/devlin club/straight fifth/marv` (each about 700 lines). Ten minutes. Everything you build serves those scenes.

## What exists (all in `lib/star/storyMode/`)
| File | What |
|---|---|
| `script/ch1.txt` … `ch8.txt` | the film script, plain text. **The lead owns the words.** Do not change a spoken line; a direction in `[brackets]` or a mark in `cast:` you may fix if it cannot work (say so in the report). |
| `parse.ts`, `book.json` | script → book. After any script change: `npx tsx scripts/story-mode/build.mts` |
| `run.ts` | plays it, pure: `startStory`, `step` → a beat (`scene`, `line`, `narr`, `dir`, `choice`, `play`, `chapter-end`, `ending`), `answer`, `played`, `nextChapter`, `afterCredits` |
| `check.ts`, `tests/star/storyMode.mts` | finds mistakes, plays it 1,500 times |

77 scenes, 33 matches (about 44 kicks a go), 81 choices, 5 endings, about 56 minutes a go (second draft, 25 Dec).

## The directions in the script (never shown to the player)
`[cam wide]` the place · `[cam marv]` a medium shot of him · `[cam close marv]` · `[cam two dad you]` both of them, the first named nearer the lens's favour · `[cam over you len]` over your shoulder at him · `[cam hands marv]` · `[cam prop newspaper]` a close shot of a thing · `[cam pov]` · `[cam wide pitch]`
`[move marv spot]` walks there · `[enter mum]` · `[exit dad]` · `[look len you]` · `[pose marv sit]` / `stand` / `lean-back` / `head-down` · `[hold len notebook]` · `[give marv you boots]` (from, to, thing) · `[clip marv strike-left]` (shirt-off, boots-off, sign, hug, tear, pass-off) · `[sound phone]` · `[wait 1.4]` seconds of nothing: **these silences are the acting, keep them** · `[slow]` the next moment is the big one: push in slowly, music drops · `[title]` the film's title drops here (once, chapter 1) · `[black]` cut to black.
A thing nobody can build yet degrades quietly: the scene never stops because a prop is missing.

## Who they are and what they look like
The same person looks the same in every scene. Use the people presets nearest to this (`lib/star/people/presets.ts`, `women*.ts`). A viewer must tell Jamie from Marv in half a second on a phone: hair colour, height, clothes.

| Id | Who | Look |
|---|---|---|
| you | Jamie Rook, 19 | short messy **dark brown** hair, light olive skin, medium build, clean-shaven. Grey hoodie and joggers at home; the club's training top at work |
| marv | Marv Devlin, 19 | **ginger**, taller, thin, freckles, big easy grin. Ch 1: the old navy Feathers shirt, soaked; then a wet T-shirt, socks and sliders. Car wash: dark green polo and apron. After the debut: an amber scarf |
| dad | Tony "Tone" Rook, 48 | dark hair going thin, grey stubble, big old navy coat he never takes off |
| mum | Dee Rook, 46 | dark hair clipped up, a hairdresser's black tunic |
| cass | Cass Devlin, 26 | ginger ponytail, green parka, lanyard |
| len | Len Purvis, 71 | white hair, flat cap, glasses, long beige mac; a tartan flask |
| vic | Vic Amadi, 55, the gaffer | Black, greying short beard, club coat zipped to the chin, always a bit cold and tired |
| ellis | Ellis Crane, 20 | very neat: side parting, everything zipped, pressed, lined up |
| garrity | Stu Garrity, 36, captain | bald, big beard, big man, knee strap |
| nicky | Nicky Pell, agent | shiny blue suit, slicked hair, sunglasses on his head, always eating |
| clive | Clive Renner, chairman, 60s | silver hair, camel coat, club tie |
| tull | Ray Tull, Stanmere | long black padded coat, moustache |
| keith, baz | landlord, car-wash boss | stout, polo shirt; cap and apron |
| rep1, rep2, ref, steward | press, referee, steward | smart casual; black kit; orange hi-vis |

Colours: **Kingsmoor City** (yours) amber shirt, black shorts, your number 39. **Stanmere United** red and white. **Tarnwick** white. **Ashcombe Town** green. **The Feathers** faded navy, no sponsor, number 9. **The Red Lion** dark red. No real club, person or brand anywhere, on any sign.

## The look
- Use the soft light everywhere: `createDirector(el, script, { light: "soft" })` (new option, 25 Dec). The old light made the pub a dark orange murk with black corners. **Faces must be readable without effort in every scene, night scenes too**: a night has a street lamp, a shop window or a dashboard on the face, never black.
- Real, slightly shabby, British, lived in. Small things tell the story: the window stuck an inch down, the glovebox that will not shut, tape on boots, a phone in a freezer bag.
- Every place has one colour idea, so a viewer knows where he is before he reads: Rec = grey-green rain, then gold in chapter 6; cage = one cold white light in blue dark; car wash = wet concrete, yellow price board; kitchen = warm yellow, steam; bus stop = chip-shop orange and wet black road; van = grey rain, green dashboard; Vic's office = cold strip light, brown; terrace street = orange lamp, blue night.
- Upright phone first (390x844), then 844x390, 1440x900, 1920x1080. On an upright phone the camera keeps the top fifth free for the bubble and the bottom third for the answers.

## Speed (it has to run on a cheap phone)
- One place in memory at a time plus the next one. No loading screen between scenes: the next place builds during the last lines of this one, behind the picture; a cut to black covers the swap.
- A place: at most about 60 draw calls and 60k triangles without people at Medium, merged meshes, shared materials, canvas textures 512 or smaller, no new file over 300 KB, nothing downloaded for one use. Check against `lib/star/places/placeBudgets.json` and `lib/star/three3d/quality.ts`.
- Everything made is let go (`dispose`), tested by walking through 20 scenes and reading the counts.

## The light viewer: pictures of a place without running the website
`flock -w 600 /home/user/wt/gl.lock nice -n 10 node scripts/story-mode/setbench/shoot.mjs --set=pub --cast=you@chair.you,marv@bar --size=390x844,1440x900 --out=<scratch>/pub` (about 30 s, 0.5 GB instead of 3; `--cam="x,y,z>x,y,z:lens;…"` for more spots, `--marks` prints the marks, `--mood`, `--opt=key:value`, `--set=a,b,c`). **Use this, not a Next site, for places and props.** Add to it if you need more.

## Working together
Four builders: **6a screens and stage**, **6b places outside**, **6c places inside and props**, **6d the matches**. The lead merges often. Only touch your own files. Commit early: others build on your marks and props.

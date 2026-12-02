---
id: RUL-KIB-010
type: ruling
client: kib
tags: [rule, client-kib]
status: live
date: 2026-12-02
source: "Harry, chat 2 Dec 2026: \"there's certain set of sound effects which are clearly ai, transition noises, crowd cheers, random noises that are so annoyingly AI. Use the listening skill from zocialgen repo, link sound effects to specific scenes and use eleven labs to make sound effects if needed\""
summary: No stock "AI video" sound effects (whooshes on every cut, risers, synth hits, generic crowd cheers, random dings); every sound effect must belong to something on screen, made with ElevenLabs sound effects if we have none, and checked with the listen skill.
---
Every Knowitball video:
1. **Banned:** a whoosh or swish on every cut, risers, synth booms and "hits" with nothing hitting, drum rolls, generic
   crowd cheers or groans laid over non-match pictures, coin/ding/pop on every text card, clock ticks as filler.
2. **Each sound has a source on screen.** A stamp lands = a real rubber stamp on paper. A photo slides = paper on a desk.
   A name card is pulled off = paper torn or a card flicked. A table row lights = nothing, or one soft click.
   Crowd only over real match pictures, and it must match the moment (a groan for a miss, not a cheer).
3. **Fewer, not more.** Most cuts get no effect at all. The voice and the music carry the cut.
4. **Make what we lack:** ElevenLabs sound effects (`POST https://api.elevenlabs.io/v1/sound-generation`,
   key ELEVENLABS_API_KEY, describe a real recorded object: "a rubber stamp pressed hard onto paper on a wooden desk,
   close mic, dry"). No synth words in the prompt ("whoosh", "impact", "cinematic", "riser").
5. **Check with listen** (Zocialgen repo: `.claude/skills/listen/SKILL.md`,
   `python3 /home/user/zocial-gen-operations/scripts/listen/listen.py <mp4> <outdir>`): list every effect with its
   time and the picture event it belongs to (within about 60 ms) in the video's script.md. An effect with no event
   is cut.

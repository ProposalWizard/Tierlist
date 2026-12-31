# The filter, made again (Harry, 31 Dec 2026)
The gold bar filter shorts were our best of Aug to Oct 2025 (Arsenal relegated 187K, Liverpool 175K). `filter_*` makes them again: same question, "????", bar, funnel, year,
streamers and running table, with Harry's own ElevenLabs voice. Layout measured off the YouTube stills; the speed ramp is a best guess (YouTube refused the page, nobody has checked it against an original).
1. `filter_sim.py 0 4000` finds games that end well. 2. `filter_jobs.py` writes `jobs/fNN.json` (the 20 best, in order of views). 3. `filter.py jobs/fNN.json` draws. 4. `filter_sound.py fNN` voice + sound. 5. `filter_cover.py fNN`.
Films land in `.recordings/coin/filter/`. `sim.py`, `draw.py`, `voice.py`: an arcade version with drums and flippers and a face behind it (not used).
AI face: Harry said the first test (Intone) was "too ai looking"; five other models tried 31 Dec, his pick goes here.

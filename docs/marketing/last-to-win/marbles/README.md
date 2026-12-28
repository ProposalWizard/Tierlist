# Marble race (Harry, 27 Dec 2026: "a marble race (aprox 59 seconds) really amazingly done"; 28 Dec: "I want a photo finish")
1. `python3 tex.py` marble skins. 2. `blender -b -P sim.py -- <seed>` the physics (try many seeds, read gaps and lead changes).
3. Set `seed` and `CAST` (finishing order) in cams.py. 4. `blender -b -P scene.py -- <seed> frames=a:b size=720 sm=6` pictures; `photo=pc` the photo finish and cover shot.
5. `python3 post.py` names, live table, photo finish, sound. gant.py leaves out signs the camera would hit: look at the whole video for black moments.
First one: seed 22, Arsenal beat Man City by 15% of a marble.

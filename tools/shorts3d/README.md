# The 3D shorts studio
Makes 9:16 animated shorts (Zack D style true stories, "why" shorts, what-ifs, block-world) with our own cast from the game (`public/star/people3d`). Everything runs in the cloud container, no credits.

| File | What it does |
|---|---|
| `setup.sh` | once per container: Blender, the plain copies of our cast, every move sampled to `clips.npz` |
| `dress.py` + `faces.py` | paints any kit, name, number, hair, skin and expression onto a body |
| `prepaint.py` | paints many looks at once before Blender starts |
| `kib.py` | the studio inside Blender: `Man` (101 moves), camera, lights, fog, shapes |

Working files: `.recordings/shorts3d/` (never in git). Voice: ElevenLabs "Eric". Rules: RUL-KIB-010 (no whooshes, risers or stock hits), RUL-KIB-015 (re-render only the shot that changed), real people are played by our cast (hair, skin, kit), never a realistic copy of a face.

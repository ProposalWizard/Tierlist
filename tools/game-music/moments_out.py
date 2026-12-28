# The finished pieces into the game: python3 moments_out.py [name ...]  (reads CUES_OUT, writes public/star/music)
# Each is set to the level of the tracks already there (they sit between -18.4 and -22.4 LUFS), so the
# same volume in the game sounds the same. Prints the line lib/star/gameMusic.ts CUES needs, and measures the mp3.
import sys, os, json, subprocess
import numpy as np, soundfile as sf, pyloudnorm as pl
from themes_check import read, SR, HERE
OUT = os.environ.get('CUES_OUT', os.path.join(HERE, 'cues')); GAME = os.path.join(HERE, '../../public/star/music')
# name: (the render, level in LUFS, kbit/s)
SET = {'12-under-the-lights': ('theme-d-floodlights', -20.4, 112), '13-home': (0, -23, 80), '14-training': (0, -21.4, 80), '15-shop': (0, -23, 80), '16-garden': (0, -23, 80), '17-casino': (0, -23, 80),
       '18-signing': (0, -24.4, 80), '19-signed': (0, -19.4, 96), '20-trophy': (0, -18.4, 112), '21-matchday': (0, -20.4, 96), '22-cup-final': (0, -19.4, 96), '23-golden-ball-night': (0, -22.4, 80),
       '24-golden-ball': (0, -18.4, 112), '25-promotion': (0, -18.9, 96), '26-relegation': (0, -22.4, 80), '27-retirement': (0, -21.4, 80)}
for name in sys.argv[1:] or SET:
    src, lufs, kb = SET[name]; src = os.path.join(OUT, (src or name) + '.wav'); m = json.load(open(src[:-4] + '.json')); y, _ = sf.read(src, always_2d=True)
    y = y * 10 ** ((lufs - pl.Meter(SR).integrated_loudness(y)) / 20); mp3 = os.path.join(GAME, name + '.mp3')
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f64le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', f'{kb}k', '-joint_stereo', '1', '-map_metadata', '-1', mp3], input=y.astype('<f8').tobytes(), check=True)
    z = read(mp3); L = int(round(m['len'] * SR)); i = int(m['pre'] * SR); note = ''
    if m['loop']:   # the join as the game plays it: loopEnd straight back to loopStart
        two = np.concatenate([z[:, i:i + L], z[:, i:i + L]], 1); d = np.abs(np.diff(two, n=2, axis=1)); note = f"join {d[:, L - 6:L + 6].max() / np.percentile(d[:, L - SR:L + SR], 99.9):.2f}"
    print(f'  "{name}": {{ loop: {str(m["loop"]).lower()}, pre: {m["pre"]}, len: {m["len"]} }},  // {os.path.getsize(mp3) // 1000} KB, {pl.Meter(SR).integrated_loudness(z.T):.1f} LUFS, peak {20 * np.log10(np.abs(z).max()):.1f} dB {note}', flush=True)

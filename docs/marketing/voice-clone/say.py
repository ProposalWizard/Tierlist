#!/usr/bin/env python3
"""Harry's approved voice (28 Dec 2026, RUL-KIB-023). One script in, the best take out.

  python3 docs/marketing/voice-clone/say.py lines.txt out.mp3 [--takes 6] [--note "[flat, understated, quick]"]

lines.txt: one spoken line per row. Writes out.mp3 and out.json (start and end of every line).
Makes several takes in ONE read each and keeps the one closest to his on-camera voice
(130 Hz, about 12 semitones of movement). Needs ELEVENLABS_API_KEY, parselmouth, numpy, ffmpeg.
Then: check the words with a transcript, and let Harry hear it before anything goes out.
"""
import argparse, base64, json, os, subprocess, sys, tempfile, urllib.request
VOICE = 'NCPfSStnNUHip7Uya6Vh'          # clone G, made from the 36.6 min on-camera core set
MODEL = 'eleven_v4'
SETTINGS = dict(stability=.5, similarity_boost=.95)
NOTES = ['[flat, understated, quick]', '[flat, low voice, understated, quick]']

def take(text, seed):
    rq = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_192',
        data=json.dumps(dict(text=text, model_id=MODEL, voice_settings=SETTINGS, seed=seed)).encode(),
        headers={'xi-api-key': os.environ['ELEVENLABS_API_KEY'], 'Content-Type': 'application/json'})
    r = json.loads(urllib.request.urlopen(rq, timeout=300).read())
    return base64.b64decode(r['audio_base64']), r['alignment']

def pitch(mp3):
    import numpy as np, parselmouth
    raw = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', mp3, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True).stdout
    p = parselmouth.Sound(np.frombuffer(raw, np.float32).astype(float), 16000).to_pitch_ac(time_step=.02, pitch_floor=65, pitch_ceiling=350).selected_array['frequency']
    q = p[p > 0]; st = 12 * np.log2(q)
    return float(np.median(q)), float(np.percentile(st, 95) - np.percentile(st, 5))

def line_times(al, note, lines):
    ch, a, b = al['characters'], al['character_start_times_seconds'], al['character_end_times_seconds']
    full = ''.join(ch); pos = full.find(lines[0][:12]); pos = max(pos, 0); out = []
    for n, l in enumerate(lines, 1):
        i = full.index(l, pos); pos = i + len(l)
        out.append(dict(n=n, start=round(a[i], 2), end=round(b[pos - 1], 2), text=l))
    return out

if __name__ == '__main__':
    p = argparse.ArgumentParser(); p.add_argument('lines'); p.add_argument('out'); p.add_argument('--takes', type=int, default=6); p.add_argument('--note')
    o = p.parse_args(); L = [x.strip() for x in open(o.lines) if x.strip()]; best = None
    for i in range(o.takes):
        note = o.note or NOTES[i % len(NOTES)]; mp3, al = take(note + ' ' + ' '.join(L), 21 + i)
        with tempfile.NamedTemporaryFile(suffix='.mp3', delete=False) as t: t.write(mp3)
        f0, rng = pitch(t.name); os.unlink(t.name); score = abs(f0 - 130) / 10 + max(0, rng - 14) / 4
        print(f'take {i + 1}: {f0:.0f} Hz, moves {rng:.0f} semitones, {al["character_end_times_seconds"][-1]:.1f} s, score {score:.2f}  {note}', flush=True)
        if best is None or score < best[0]: best = (score, i + 1, mp3, al, note)
    open(o.out, 'wb').write(best[2])
    json.dump(dict(voice='G', model=MODEL, note=best[4], lines=line_times(best[3], best[4], L)), open(os.path.splitext(o.out)[0] + '.json', 'w'), indent=1)
    print(f'kept take {best[1]} -> {o.out}')

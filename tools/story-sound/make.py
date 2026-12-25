"""Makes the story mode's sounds into public/sfx/.

    VSCO_DIR=/path/to/VSCO-2-CE nice -n 10 python3 tools/story-sound/make.py places            all the places
    ... make.py places story-van story-wind        only these
    ... make.py objects                            the things and the one-off sounds of a place
    ... make.py places --wav DIR                   raw files in DIR instead (to look at, before anything is stored)

VSCO 2 CE is a free (CC0) library of real instruments and a few real objects: github.com/sgossner/VSCO-2-CE.
Needs python3 with numpy, scipy and Pillow, and ffmpeg.
"""
import os, sys, time
import kit


def one_shots(table, only, wav):
    for name, (make, kbps, peak, takes) in table.items():
        if only and name not in only:
            continue
        t0 = time.time(); x = kit.to_peak(make(), peak)
        if wav:
            os.makedirs(wav, exist_ok=True); kit.write_wav(os.path.join(wav, name + ".wav"), x)
            print(f"{name:22} {len(x) / kit.SR:6.2f} s  x{takes}  made in {time.time() - t0:.1f} s", flush=True)
        else:
            p = kit.mp3(x, name, kbps)
            print(f"{name:22} {len(x) / kit.SR:6.2f} s  x{takes}  {os.path.getsize(p) / 1024:6.1f} KB", flush=True)


def run(table, only, wav, loops):
    for name, spec in table.items():
        if only and name not in only:
            continue
        t0 = time.time()
        made = spec[0]()
        x, sec = made if loops else (made, None)
        x = kit.to_lufs(x, spec[2], -6.0)
        if wav:
            os.makedirs(wav, exist_ok=True); kit.write_wav(os.path.join(wav, name + ".wav"), x)
            print(f"{name:22} {len(x) / kit.SR:6.2f} s  made in {time.time() - t0:.1f} s")
        else:
            p = kit.mp3_loop(x, name, spec[1], rate=spec[3])
            print(f"{name:22} {len(x) / kit.SR:6.2f} s  {os.path.getsize(p) / 1024:6.1f} KB")


if __name__ == "__main__":
    a = sys.argv[1:]
    wav = None
    if "--wav" in a:
        i = a.index("--wav"); wav = a[i + 1]; del a[i:i + 2]
    what, only = a[0], set(a[1:])
    if what == "places":
        import places
        run(places.PLACES, only, wav, True)
    if what == "objects":
        import objects
        one_shots(objects.OBJECTS, only, wav)

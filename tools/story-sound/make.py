"""Makes the story mode's sounds into public/sfx/.

    VSCO_DIR=/path/to/VSCO-2-CE nice -n 10 python3 tools/story-sound/make.py places            all the places
    ... make.py places story-van story-wind        only these
    ... make.py objects                            the things and the one-off sounds of a place
    ... make.py tune                               the music
    ... make.py places --wav DIR                   raw files in DIR instead (to look at, before anything is stored)
    ... make.py list                               write them all into public/sfx/manifest.json, from soundFiles.ts

VSCO 2 CE is a free (CC0) library of real instruments and a few real objects: github.com/sgossner/VSCO-2-CE.
Needs python3 with numpy, scipy and Pillow, and ffmpeg.
"""
import json, os, re, sys, time
import kit


def one_shots(table, only, wav):
    for name, (make, kbps, rate, peak, takes) in table.items():
        if only and name not in only:
            continue
        t0 = time.time(); x = kit.to_peak(make(), peak)
        if wav:
            os.makedirs(wav, exist_ok=True); kit.write_wav(os.path.join(wav, name + ".wav"), x)
            print(f"{name:22} {len(x) / kit.SR:6.2f} s  x{takes}  made in {time.time() - t0:.1f} s", flush=True)
        else:
            p = kit.mp3(x, name, kbps, rate=rate)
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


def write_list():
    """manifest.json: one entry a file, its words from lib/star/storyMode/soundFiles.ts, its size from the file."""
    table = open(os.path.join(kit.ROOT, "lib", "star", "storyMode", "soundFiles.ts"), encoding="utf-8").read()
    path = os.path.join(kit.OUT, "manifest.json")
    m = json.load(open(path, encoding="utf-8"))
    m["sounds"] = [x for x in m["sounds"] if not x["name"].startswith("story-")]
    part = {"place": "places", "thing": "objects", "music": "tune"}
    for name, kind, secs, label in re.findall(r'^  "(story-[a-z-]+)": (place|thing|music)\(([\d.]+), "([^"]+)"', table, re.M):
        kb = os.path.getsize(os.path.join(kit.OUT, name + ".mp3")) / 1024
        m["sounds"].append({"name": name, "file": f"/sfx/{name}.mp3", "duration": float(secs), "kb": round(kb, 1), "purpose": f"Story mode: {label if label.split()[0].isupper() and len(label.split()[0]) > 1 else label[0].lower() + label[1:]}", "prompt": f"Made in code: tools/story-sound/make.py {part[kind]} {name} (public/sfx/STORY-LICENSE.txt)"})
    with open(path, "w", encoding="utf-8") as f:
        f.write(json.dumps(m, indent=2, ensure_ascii=False) + "\n")
    print(sum(x["name"].startswith("story-") for x in m["sounds"]), "in manifest.json")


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
    if what == "tune":
        import tune
        tune.make(only, wav)
    if what == "list":
        write_list()

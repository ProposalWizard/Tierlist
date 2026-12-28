"""Episode 1's words and voice. The words are locked in ../kit/prompter.json: nothing here changes them.

    python3 build/lines.py            makes the guide voice for every line and prints the lengths

Harry's own read always wins: .recordings/v66-ep1/harry/<line>.wav (voice) or <line>.mp4 (to camera, live). take.py cuts them.
No file for a line = the guide voice reads it (Kokoro, offline and free, bm_george at 1.2), and the film says GUIDE VOICE.
"""
import hashlib, json, os, sys
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.append("/home/user/Tierlist/docs/marketing/videos/v81-devlog-shorts/build")
import voice as V   # the shorts' voice: same voice, same level, same trim
SR = V.SR; REC = "/home/user/Tierlist/.recordings/v66-ep1"
ROWS = json.load(open(f"{HERE}/../kit/prompter.json", encoding="utf8")); TEXT = {r["k"]: r["t"] for r in ROWS}
CAMERA = ("E02", "E03", "E03b", "E10", "E16", "E17", "E18", "E18b", "E19"); LIVE = ("E14", "E15")
GUIDE = {"E05": lambda t: t.replace("Ballon d'Or", "Balon Dore")}   # how the guide voice has to spell it to say it right
CAPS = json.load(open(f"{HERE}/captions.json", encoding="utf8"))
for k, c in CAPS.items(): assert c.replace("|", " ").replace("*", "") == TEXT[k], ("the caption is not the line", k, c, TEXT[k])


def own(k, kinds=("wav", "m4a", "mp3", "mp4", "mov", "aac", "flac")):
    for e in kinds:
        p = f"{REC}/harry/{k}.{e}"
        if os.path.exists(p): return p


def voices():
    """-> {line: {wav, sec, who, video}}"""
    os.makedirs(REC + "/voice", exist_ok=True); o = {}
    for k, t in TEXT.items():
        w = f"{REC}/voice/{k}.wav"; mine = own(k); say = GUIDE.get(k, lambda x: x)(t); key = f"harry {mine} {os.path.getmtime(mine)}" if mine else "guide " + hashlib.md5((say + json.dumps(V.CFG["voice"])).encode()).hexdigest(); kf = w + ".key"
        if not (os.path.exists(w) and os.path.exists(kf) and open(kf).read() == key):
            if mine:
                import subprocess; x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", mine, "-vn", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).copy()
                x = V.level(x if mine.endswith((".mp4", ".mov")) else V.trim(x))   # a film with him in it keeps its own length, or his lips and his words come apart
            else: x = V.level(V.trim(V.kokoro(say)))
            sf.write(w, x, SR); open(kf, "w").write(key)
        o[k] = {"wav": w, "sec": sf.info(w).duration, "who": "Harry" if mine else "guide", "video": own(k, ("mp4", "mov"))}
    return o


if __name__ == "__main__":
    v = voices()
    for k, r in v.items(): print(f"{k:5} {r['sec']:5.2f} s  {r['who']:5}  {TEXT[k]}")
    print(f"{sum(r['sec'] for r in v.values()):.1f} s of talking")

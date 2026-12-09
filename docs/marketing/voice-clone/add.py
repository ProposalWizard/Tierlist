"""Add recordings of Harry to the voice-clone bank (.recordings/voice-bank, never git). See README.md.
  python3 add.py <file> [<file> ...]   -> cleans each into voice-bank/clean/, prints the running total
  python3 add.py --total"""
import os, sys, shutil, subprocess, datetime

BANK = "/home/user/Tierlist/.recordings/voice-bank"
os.makedirs(BANK + "/raw", exist_ok=True); os.makedirs(BANK + "/clean", exist_ok=True)
CHAIN = "highpass=f=70,silenceremove=stop_periods=-1:stop_duration=0.6:stop_threshold=-40dB,loudnorm=I=-18"

def dur(f):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).decode() or 0)

for src in [a for a in sys.argv[1:] if a != "--total"]:
    name = datetime.date.today().isoformat() + "_" + os.path.splitext(os.path.basename(src))[0].replace(" ", "-")
    shutil.copy(src, f"{BANK}/raw/{name}{os.path.splitext(src)[1]}")
    out = f"{BANK}/clean/{name}.wav"
    subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-y", "-i", src, "-vn", "-af", CHAIN, "-ar", "44100", "-ac", "1", out], check=True)
    print(f"added {name}: {dur(out) / 60:.1f} min")

tot = sum(dur(os.path.join(BANK, "clean", f)) for f in os.listdir(BANK + "/clean") if f.endswith(".wav"))
print(f"bank total: {tot / 60:.1f} min clean ({tot / 60 / 30 * 100:.0f}% of the 30 min needed for a professional clone)")

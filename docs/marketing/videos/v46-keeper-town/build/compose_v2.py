# v46 v2: patch the re-rendered shots (true 30 fps JPGs in v2fr/) over v1, re-burn their captions, freeze the new
# last frame 0.6 s, keep v1's black tail, and remix the sound with the v2 effect times.
#   python3 compose_v2.py
import os, sys, glob, subprocess, importlib.util
D = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("c1", D + "/compose.py"); c1 = importlib.util.module_from_spec(spec); spec.loader.exec_module(c1)
W = c1.WORK; FPS = 30
V1 = f"{W}/v46 - The keeper town - v1 - 9x16.mp4"
NAME = "v46 - The keeper town - v2 - 9x16"
RANGES = [55, 530, 1181, 2440]            # first frame of each re-rendered run (runs are contiguous in v2fr/)

def main():
    ass = W + "/captions.ass"; c1.captions(ass)
    wav = W + "/mix.wav"; c1.audio(wav)
    ins = ["-i", V1]
    fc = ["[0:v]null[b0]"]
    for k, f0 in enumerate(RANGES):
        ins += ["-framerate", str(FPS), "-start_number", str(f0), "-i", f"{W}/v2fr/f%05d.jpg"]
        last = k == len(RANGES) - 1
        chain = f"[{k + 1}:v]scale=1080:1920:flags=lanczos,setpts=PTS+{f0 / FPS:.4f}/TB"
        if last: chain += f",tpad=stop_mode=clone:stop_duration={c1.FREEZE}"
        chain += f",subtitles={ass}:fontsdir={c1.FONTS}[p{k}]"
        fc.append(chain)
        fc.append(f"[b{k}][p{k}]overlay=eof_action=pass[b{k + 1}]")
    fc.append(f"[b{len(RANGES)}]format=yuv420p[v]")
    mp4 = f"{W}/{NAME}.mp4"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", *ins, "-i", wav, "-filter_complex", ";".join(fc), "-map", "[v]",
                    "-map", f"{len(RANGES) + 1}:a", "-r", "30", "-c:v", "libx264", "-crf", "19", "-preset", "medium", "-c:a", "aac",
                    "-b:a", "192k", "-t", f"{c1.T_ALL:.2f}", "-movflags", "+faststart", mp4], check=True)
    sd = W + "/sheet"; os.makedirs(sd, exist_ok=True)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", mp4, "-vf", "fps=0.5,scale=216:384", f"{sd}/s%03d.jpg"], check=True)
    from PIL import Image, ImageDraw
    fs = sorted(glob.glob(sd + "/*.jpg")); cols = 11; rows = (len(fs) + cols - 1) // cols
    cs = Image.new("RGB", (cols * 216, rows * 404), (12, 12, 12)); d = ImageDraw.Draw(cs)
    for i, fp in enumerate(fs):
        x, y = (i % cols) * 216, (i // cols) * 404; t = i * 2
        cs.paste(Image.open(fp), (x, y + 20)); d.text((x + 4, y + 3), f"{t // 60}:{t % 60:02d}", fill=(255, 220, 0))
    cs.save(f"{W}/{NAME} - contact sheet.jpg", quality=85)
    for x in fs: os.remove(x)
    os.rmdir(sd); os.remove(wav); os.remove(ass)
    print("FINAL", mp4, round(c1.T_ALL, 2))

if __name__ == "__main__":
    main()

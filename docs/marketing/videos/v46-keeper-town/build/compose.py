# v46 The keeper town: join the rendered segments, one-word captions, freeze + cut to black, and the sound mix.
#   python3 compose.py            -> .recordings/v46-keeper-town/v46 - The keeper town - v1 - 9x16.mp4 + contact sheet
import re, json, os, subprocess, glob, re
from PIL import Image, ImageDraw
WORK = "/home/user/Tierlist/.recordings/v46-keeper-town"
NAME = os.environ.get("V46_NAME", "v46 - The keeper town - v1 - 9x16")
FONTS = "/home/user/Tierlist/.recordings/fonts"
FPS = 30
TL = json.load(open(os.environ.get("V46_TIMING", WORK + "/vo/timing_paced.json")))
SH = json.load(open(os.environ.get("V46_SHOTS", WORK + "/shots.json")))
FREEZE, BLACK = 0.6, 0.5
T_PIC = SH["nframes"] / FPS               # last rendered frame
T_ALL = T_PIC + FREEZE + BLACK

def run(*a): subprocess.run(list(a), check=True)

def ass_time(t):
    t = max(0, t); h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f"{h}:{m:02d}:{s:05.2f}"

def captions(path):
    words = [w for l in TL for w in l["words"]]
    ev = []
    for i, w in enumerate(words):
        s = w["s"] - 0.04
        nxt = words[i + 1]["s"] - 0.04 if i + 1 < len(words) else T_PIC + FREEZE
        e = min(nxt, max(w["e"] + 0.35, s + 0.25)) if i + 1 < len(words) else nxt
        txt = w["w"].replace('"', "").replace("“", "").replace("”", "")
        ev.append(f"Dialogue: 0,{ass_time(s)},{ass_time(e)},W,,0,0,0,,{{\\fscx78\\fscy78\\t(0,90,\\fscx100\\fscy100)}}{txt}")
    head = f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: W,Montserrat ExtraBold,134,&H0078F2FF,&H0078F2FF,&H00101010,&H90000000,0,0,0,0,100,100,0,0,1,10,5,2,60,60,640,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    open(path, "w").write(head + "\n".join(ev) + "\n")

def lufs(path, ss=5, t=85):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-ss", str(ss), "-t", str(t), "-i", path, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r)[-1])

def duck_expr(dip_db=5.0):
    """music dips dip_db while each line is spoken (0.15 s in, 0.3 s out), the reference's ride"""
    k = 1 - 10 ** (-dip_db / 20)
    terms = "+".join("clip((t-%.2f)/0.15,0,1)*clip((%.2f-t)/0.3,0,1)" % (l["s"] - 0.15, l["e"] + 0.3) for l in TL)
    return "1-%.3f*min(1,%s)" % (k, terms)

def audio(out):
    vo = os.environ.get("V46_VO", WORK + "/vo/vo_paced.wav"); mu = os.environ.get("V46_MUSIC", WORK + "/vo/music.mp3"); sx = WORK + "/sfx/"
    global MU_GAIN
    lv, lm = lufs(vo), lufs(mu)
    MU_GAIN = 10 ** ((lv - 14.0 - lm) / 20)        # the bed sits 14 dB under the voice between lines
    print("LUFS voice %.1f music %.1f -> music gain %.3f" % (lv, lm, MU_GAIN))
    ins = ["-i", vo, "-i", mu, "-i", sx + "crowd.mp3"]
    fc = ["[0:a]aresample=48000,highpass=f=70,apad=whole_dur=%.2f[vo]" % T_ALL,
          "[1:a]aresample=48000,volume=%.4f,volume='%s':eval=frame,atrim=0:%.2f,afade=t=in:d=1.2,afade=t=out:st=%.2f:d=0.35[mu]" % (MU_GAIN, duck_expr(), T_ALL, T_PIC + FREEZE - 0.05),
          "[vo]anull[vo1]",
          "[2:a]aresample=48000,volume=0.16,atrim=0:6,afade=t=in:d=0.4,afade=t=out:st=4.5:d=1.5[cr]"]
    mix = ["[vo1]", "[mu]", "[cr]"]
    VOL = {"thud": 0.9, "kick": 0.55, "hush": 0.5, "whoosh": 0.45}
    for k, (name, t) in enumerate(SH["events"]):
        i = 3 + k; ins += ["-i", sx + name + ".mp3"]
        d = int(max(0, t) * 1000)
        fc.append(f"[{i}:a]aresample=48000,volume={VOL[name]},adelay={d}|{d}[e{k}]"); mix.append(f"[e{k}]")
    fc.append("".join(mix) + f"amix=inputs={len(mix)}:normalize=0:duration=first,atrim=0:{T_ALL:.2f}[pre]")
    tmp = WORK + "/mix_pre.wav"
    run("ffmpeg", "-loglevel", "error", "-y", *ins, "-filter_complex", ";".join(fc), "-map", "[pre]", "-ac", "2", tmp)
    pr = subprocess.run(["ffmpeg", "-hide_banner", "-i", tmp, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
                        capture_output=True, text=True).stderr
    m = json.loads(pr[pr.rindex("{"):pr.rindex("}") + 1])
    run("ffmpeg", "-loglevel", "error", "-y", "-i", tmp, "-af",
        f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true,aresample=48000",
        "-ar", "48000", out)
    os.remove(tmp)

def main():
    segs = sorted(glob.glob(os.environ.get("V46_RENDER", WORK + "/render") + "/seg_*.mp4"))
    lst = WORK + "/segs.txt"; open(lst, "w").write("".join(f"file '{s}'\n" for s in segs))
    ass = WORK + "/captions.ass"; captions(ass)
    wav = WORK + "/mix.wav"; audio(wav)
    mp4 = f"{WORK}/{NAME}.mp4"
    vf = (f"tpad=stop_mode=clone:stop_duration={FREEZE},tpad=stop_mode=add:stop_duration={BLACK}:color=black,"
          f"subtitles={ass}:fontsdir={FONTS},format=yuv420p")
    run("ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-i", wav, "-vf", vf,
        "-map", "0:v", "-map", "1:a", "-r", "30", "-c:v", "libx264", "-crf", "19", "-preset", "medium", "-c:a", "aac", "-b:a", "192k",
        "-t", f"{T_ALL:.2f}", "-movflags", "+faststart", mp4)
    # contact sheet: one frame every 2 s
    sd = WORK + "/sheet"; os.makedirs(sd, exist_ok=True)
    for x in glob.glob(sd + "/*.jpg"): os.remove(x)
    run("ffmpeg", "-loglevel", "error", "-y", "-i", mp4, "-vf", "fps=0.5,scale=216:384", f"{sd}/s%03d.jpg")
    fs = sorted(glob.glob(sd + "/*.jpg")); cols = 11; rows = (len(fs) + cols - 1) // cols
    cs = Image.new("RGB", (cols * 216, rows * 404), (12, 12, 12)); d = ImageDraw.Draw(cs)
    for i, fp in enumerate(fs):
        x, y = (i % cols) * 216, (i // cols) * 404; t = i * 2
        cs.paste(Image.open(fp), (x, y + 20)); d.text((x + 4, y + 3), f"{t // 60}:{t % 60:02d}", fill=(255, 220, 0))
    cs.save(f"{WORK}/{NAME} - contact sheet.jpg", quality=85)
    for x in glob.glob(sd + "/*.jpg"): os.remove(x)
    os.rmdir(sd); os.remove(wav)
    print("FINAL", mp4, round(T_ALL, 2))

if __name__ == "__main__":
    main()

"""Guide voice for the v54 long video (12 Dec 2026): the offline Kokoro voice reads script-v6 so the picture can be
built and timed before Harry records. NOT for upload: Harry's own voice replaces every file.

  python3 guide_voice.py            writes .recordings/v54-live/guide/<stem>.wav (and <stem>.mp4 for facecam slots)

build.py looks for Harry's real file first (.recordings/v54-live/<stem>.mp4|mov|m4a|wav|mp3...) and only falls back to
guide/<stem>.* when his is missing. So Harry's recordings drop in with the same names, no code change:
  open      facecam, cold open (section 1)          vo_m1 vo_m5 vo_m6   point 1 (voice over the 3D)
  vo_stats  over the numbers card (section 4)        vo_m2 vo_doku vo_m3 vo_m4   point 2 (vo_doku = over the Doku card)
  vo_m7     point 3 (section 6)                      end   facecam, verdict (section 8)   outro  facecam, end question (9)
"""
import os, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(HERE + "/../../../..")
LIVE = os.environ.get("V54_LIVE", REPO + "/.recordings/v54-live"); OUT = LIVE + "/guide"
MODEL = REPO + "/.recordings/kokoro"   # kokoro-v1.0.onnx + voices-v1.0.bin
VOICE, LANG, SPEED = "bm_george", "en-gb", 1.1
FACECAM = {"open", "end", "outro"}

# script-v6.md, spoken lines only, split by where they sit on screen. Numbers written as Harry says them.
LINES = {
    "open": ["Alonso found Maresca's weak spot tonight, and it's this man here, the one nobody in a City shirt is watching.",
             "City had sixty-eight per cent of the ball, sixteen shots and thirteen corners, and Chelsea scored with all three of their shots on target.",
             "Donnarumma didn't make a single save.",
             "So how does Alonso get a draw at the Etihad with a third of the ball?",
             "It happened three times, and I'll show you all three. Let's take a look."],
    "vo_m1": ["All three Chelsea goals start the same way.",
              "The ball goes into a crowd in City's box, and the man who scores is the one nobody is looking at.",
              "Now look at Palmer, because this is the bit I want you to see.",
              "It's a deep free kick on twenty minutes, and he's standing right next to Donnarumma before it's even kicked.",
              "So what does that do?",
              "The keeper can't come for it cleanly, it turns into a scramble, and the second ball goes out to Chavarría, then to Neto, and Neto cuts it back.",
              "And if you look at Colwill, a centre back, he's free in the six-yard box, because every City shirt is watching the ball."],
    "vo_m5": ["Then there was nothing for fifty-four minutes, because Chelsea didn't have another shot on target until the seventy-fourth.",
              "Neto takes a corner, and watch Rogers.",
              "He starts in the middle of the crowd, and when the ball is struck he gets across his man to the near post,",
              "so it's one touch, across Donnarumma, and it's two-two."],
    "vo_m6": ["Four minutes later, the third one.",
              "Estêvão goes down on the edge of the box with Guéhi, the ball is loose in a pile of bodies, and look at Palmer.",
              "He stays out of the pile, and the ball comes to him.",
              "Left foot, bottom corner.",
              "Then VAR checks him for offside, for what felt like forever, and it stands.",
              "Two of those goals look like they were planned on the training ground. A man on the keeper, a run to the near post.",
              "The third was chaos. But in all three, City lost the man who wasn't in the first fight for the ball.",
              "And this was the week Alonso stood in front of the cameras and called Palmer and Rogers a private matter.",
              "They scored two of the three."],
    "vo_stats": ["Add it all up and City had the ball sixty-eight to thirty-two, sixteen shots to seven, six on target to three, and thirteen corners to five.",
                 "Martínez made four saves. Donnarumma made none."],
    "vo_m2": ["And to be fair to Maresca, most of what City did tonight worked.",
              "The first big chance of the night was theirs.",
              "Watch Haaland on thirty minutes, one touch from goal, and he hits it straight at Martínez.",
              "Lavia throws himself in front of the rebound."],
    "vo_doku": ["So what changed at half time?",
                "Maresca took Semenyo off and put Ndiaye on, and you can see where City's chances came from after that.",
                "In the first half Doku didn't set up a single shot. In the second he set up three in nineteen minutes."],
    "vo_m3": ["Watch Colwill. Doku takes Palestra on at the byline and pulls it back.",
              "Colwill is watching the ball, and Haaland drifts off his shoulder towards the penalty spot.",
              "Twenty-two minutes after the miss, he doesn't miss this one."],
    "vo_m4": ["Ten minutes later it's two-one, and it's the man Maresca sent on.",
              "City win a corner, Chelsea clear it, City keep the ball, and Anderson's ball across goal is going wide.",
              "Watch Ndiaye. He's gambled on the far post, and Palestra is a step behind him.",
              "So City scored from a second ball too.",
              "The difference is that City had thirteen corners to find one, and Chelsea needed five."],
    "vo_m7": ["At three-two down, City went back to what they'd done all game.",
              "They work it into the right side of the box, the ball is fizzed across the six-yard box, Martínez gets a glove to it, and it drops in off Colwill on the line. Three-three.",
              "Colwill scored Chelsea's first, he was the man Haaland got away from for City's first, and he put City's third in his own net.",
              "Then the two moments that kept it level.",
              "Five minutes into stoppage time Ndiaye shoots from the middle of the box, and Martínez gets down to his left.",
              "And in the hundredth minute the ball falls to Haaland in the middle of the box, left foot, and it goes high and wide.",
              "He missed the first big chance of the night, and the last one."],
    "end": ["The hero for me is Doku.",
            "Nothing in the first half, three chances made in nineteen minutes after the break, and Haaland's goal.",
            "So the villain is City's box when the ball is loose,",
            "because with thirteen corners and sixty-eight per cent of the ball they still lost the free man three times."],
    "outro": ["Is this a set-piece problem Maresca can coach out of City, or does it come with playing this way?",
              "And as always, if I've left anything out, drop it below."],
}
SLOT = {"open": "COLD OPEN (section 1)", "end": "VERDICT: HERO + VILLAIN (section 8)", "outro": "END QUESTION (section 9)"}

def facecam_card(stem, path, W=1920, H=1080):
    sys.path.insert(0, HERE); import play3d as P3
    from PIL import Image, ImageDraw
    im = Image.new("RGB", (W, H), (34, 36, 46)); d = ImageDraw.Draw(im)
    d.rectangle([40, 40, W - 40, H - 40], outline=(255, 214, 60), width=10)
    d.text((W / 2, H * 0.30), "HARRY FACECAM", font=P3.font("Anton-Regular", 190), fill=(255, 214, 60), anchor="mm")
    d.text((W / 2, H * 0.47), SLOT[stem], font=P3.font("Poppins-ExtraBold", 54), fill=(255, 255, 255), anchor="mm")
    d.text((W / 2, H * 0.56), f"placeholder + guide voice: drop .recordings/v54-live/{stem}.mp4 to replace",
           font=P3.font("Poppins-ExtraBold", 32), fill=(190, 190, 205), anchor="mm")
    im.save(path)

def main():
    import soundfile as sf
    from kokoro_onnx import Kokoro
    os.makedirs(OUT, exist_ok=True)
    k = Kokoro(MODEL + "/kokoro-v1.0.onnx", MODEL + "/voices-v1.0.bin")
    only = sys.argv[1:]
    for stem, lines in LINES.items():
        if only and stem not in only: continue
        parts = []; sr = 24000
        for ln in lines:
            a, sr = k.create(ln, voice=VOICE, speed=SPEED, lang=LANG)
            parts += [np.asarray(a, np.float32), np.zeros(int(sr * (0.18 if ln.endswith(",") else 0.32)), np.float32)]
        wav = f"{OUT}/{stem}.wav"; sf.write(wav, np.concatenate(parts), sr)
        if stem in FACECAM:
            png = f"{OUT}/{stem}.png"; facecam_card(stem, png)
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-loop", "1", "-framerate", "30", "-i", png, "-i", wav, "-c:v", "libx264",
                            "-preset", "veryfast", "-tune", "stillimage", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", f"{OUT}/{stem}.mp4"], check=True)
            os.remove(png); os.remove(wav)
            print(f"{OUT}/{stem}.mp4")
        else: print(wav)

if __name__ == "__main__":
    main()

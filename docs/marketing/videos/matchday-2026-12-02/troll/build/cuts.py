#!/usr/bin/env python3
"""The three matchday troll cuts (Newcastle v Man United, 2 Dec 2026).

python3 cuts.py <loss|win|draw> "<score>" <workdir>
  writes <workdir>/timeline.json (what compose.html draws at each t) and
  <workdir>/mix.wav (the real game sound of every take, placed where its
  picture is). Every picture is real match-engine footage (takes/*.mp4,
  filmed by film.mjs on /star-troll-dev = EnginePlay, the one engine).
"""
import json, subprocess, sys, wave, os
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
FPS = 30
SR = 48000

# Each take's edit: frame ranges kept (take frames at 30 fps).
# aim/drag 30-68, run-up tail, a third of a second of the game's strike screen, then flight + result.
EDITS = {
    "p_wide": [(34, 68), (114, 140), (140, 150), (158, 222)],
    "p_over": [(34, 68), (114, 140), (140, 150), (159, 218)],
    "p_post": [(38, 68), (118, 140), (140, 150), (159, 230)],
    "p_goal": [(34, 68), (114, 140), (140, 150), (158, 222)],
    "o_wide": [(34, 68), (68, 78), (86, 152)],
}
# Where the "after" caption lands when the result screen comes later than the moment itself (the post: ball hits it at ~frame 181).
AFTER_AT = {"p_post": 183}

CUTS = {
    "loss": {
        "bait": "Who should United sack next? 👇",
        "hook": ["Can Man United score", "against a team with", "NO players?"],
        "takes": [
            ("p_wide", "Penalty. No keeper.", "Wide."),
            ("o_wide", "Fine. Open play.", "Wide. Again."),
            ("p_post", "Last chance.", "The post."),
        ],
        "board": ("MAN UTD", "0–0", "NOBODY"),
        "board_line": "❤️ if you saw this coming",
        "ft_lead": "TONIGHT",
        "ft_line": "Even nobody got a point off them.",
        "sample": "2–0",
    },
    "win": {
        "bait": "Fluke or turning point? 👇",
        "hook": ["United finally won…", "can they beat a team", "with NO players?"],
        "takes": [
            ("p_wide", "Penalty. No keeper.", "Wide."),
            ("p_over", "Again.", "Over."),
            ("p_goal", "Third time lucky?", "IT'S IN."),
        ],
        "board": ("MAN UTD", "1–0", "NOBODY"),
        "board_line": "❤️ if it's two in a row",
        "ft_lead": "TONIGHT",
        "ft_line": "Enjoy it. Seriously.",
        "sample": "0–1",
    },
    "draw": {
        "bait": "Point gained or two dropped? 👇",
        "hook": ["A draw…", "so can United beat a", "team with NO players?"],
        "takes": [
            ("p_over", "Penalty. No keeper.", "Over."),
            ("p_post", "One more go.", "The post."),
        ],
        "board": ("MAN UTD", "0–0", "NOBODY"),
        "board_line": "❤️ if you'd take the point",
        "ft_lead": "TONIGHT",
        "ft_line": "Can't even beat nobody.",
        "sample": "1–1",
    },
}

HOOK_S = 2.4      # the question over the empty pitch
NOBODY_S = 1.5    # no keeper / no defenders / nobody
BOARD_S = 2.2
FT_S = 2.4
END_S = 2.4


def phases(take):
    return json.load(open(os.path.join(HERE, "takes", take + ".phases.json")))


def take_audio(take):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", os.path.join(HERE, "takes", take + ".mp4"),
                          "-f", "s16le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.int16).reshape(-1, 2).astype(np.float32) / 32768


def build(variant, score, work):
    c = CUTS[variant]
    segs, caps, boards = [], [], []
    t = 0.0
    # 1. the question over the empty penalty box (first take's first frame, slow push in)
    first = c["takes"][0][0]
    segs.append({"kind": "still", "take": first, "frame": 34, "t0": t, "t1": t + HOOK_S + NOBODY_S, "zoom": [1.0, 1.08]})
    n = len(c["hook"])
    for i, line in enumerate(c["hook"]):
        caps.append({"t0": t + i * 0.55 - (0.25 if i == 0 else 0), "t1": t + HOOK_S, "text": line, "row": i, "rows": n, "big": i == n - 1})
    t += HOOK_S
    for i, w in enumerate(["No keeper.", "No defenders.", "Nobody."]):
        caps.append({"t0": t + i * 0.5, "t1": t + (i + 1) * 0.5, "text": w, "row": 0, "rows": 1, "big": i == 2})
    t += NOBODY_S
    # 2. the takes
    audio_places = []
    for take, before, after in c["takes"]:
        ph = phases(take)
        frames = [f for a, b in EDITS[take] for f in range(a, b)]
        t0 = t
        t1 = t + len(frames) / FPS
        segs.append({"kind": "clip", "take": take, "frames": frames, "t0": t0, "t1": t1})
        # caption before the kick: on until the strike screen; after: from the result
        res = next(i for i, p in enumerate(ph) if p and p.get("ph") == "result")
        res = AFTER_AT.get(take, res)
        k_res = frames.index(res) if res in frames else len(frames) - 30
        caps.append({"t0": t0 + 0.1, "t1": t0 + 1.6, "text": before, "row": 0, "rows": 1, "big": False})
        caps.append({"t0": t0 + k_res / FPS + 0.15, "t1": t1, "text": after, "row": 0, "rows": 1, "big": True})
        audio_places.append((take, frames, t0))
        t = t1
    # 3. the board, over the last frame
    last_take, last_frames = c["takes"][-1][0], EDITS[c["takes"][-1][0]]
    segs.append({"kind": "still", "take": last_take, "frame": last_frames[-1][1] - 1, "t0": t, "t1": t + BOARD_S, "zoom": [1.0, 1.04], "dark": 0.55})
    boards.append({"t0": t, "t1": t + BOARD_S, "home": c["board"][0], "score": c["board"][1], "away": c["board"][2], "line": c["board_line"]})
    t += BOARD_S
    # 4. tonight's real score (the placeholder troll.sh fills)
    segs.append({"kind": "ft", "t0": t, "t1": t + FT_S, "lead": c["ft_lead"], "score": score or c["sample"], "line": c["ft_line"],
                 "take": last_take, "frame": last_frames[-1][1] - 1})
    t += FT_S
    # 5. end card (v21b's, RUL-KIB-009)
    segs.append({"kind": "end", "t0": t, "t1": t + END_S})
    t += END_S
    tl = {"variant": variant, "total": round(t, 3), "bait": c["bait"], "segs": segs, "caps": caps, "boards": boards}
    os.makedirs(work, exist_ok=True)
    json.dump(tl, open(os.path.join(work, "timeline.json"), "w"), ensure_ascii=False, indent=1)

    # sound: each take's own game sound for exactly the frames shown (kick, post, net). Nothing else (RUL-KIB-010).
    mix = np.zeros((int(t * SR) + SR, 2), np.float32)
    events = []
    for take, frames, t0 in audio_places:
        a = take_audio(take)
        for i, f in enumerate(frames):
            src0 = int(f / FPS * SR); dst0 = int((t0 + i / FPS) * SR); n = SR // FPS
            chunk = a[src0:src0 + n]
            mix[dst0:dst0 + len(chunk)] += chunk
            if len(chunk) and np.abs(chunk).max() > 0.05 and (not events or dst0 / SR - events[-1][1] > 0.25):
                events.append((take, round(dst0 / SR, 3), f))
    peak = np.abs(mix).max() or 1
    mix *= min(1.0, 0.7 / peak)
    w = wave.open(os.path.join(work, "mix.wav"), "wb")
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(mix[: int(t * SR)], -1, 1) * 32767).astype(np.int16).tobytes()); w.close()
    json.dump(events, open(os.path.join(work, "sound-events.json"), "w"))
    print(f"{variant}: {t:.2f}s, {len(segs)} segments, sounds at {[e[1] for e in events]}")


if __name__ == "__main__":
    build(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else "", sys.argv[3])

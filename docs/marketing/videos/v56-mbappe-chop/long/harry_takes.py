"""v56 long v5: Harry's real voice. Which take of each line to use, as windows (seconds) in his facecam recording
(.recordings/mb-facecam/video.mp4, 580.9 s). Harry's take list from the coordinator, 14 Dec 2026; refined by the word
times (faster_whisper small.en, words.json) and by loudness: the window only has to hold the line's words and nothing else,
timings.py cuts on silence inside it. L25 is removed (Harry: "just remove 25").
Times only: the recording itself never goes in git."""
SRC = "/home/user/Tierlist/.recordings/mb-facecam/video.mp4"
TAKES = {   # key: (window start, window end)
 "L01": (98.3, 102.66), "L02": (102.58, 107.0),
 "L03": (173.17, 180.5),                       # facecam from "Fans" on
 "L04": (191.57, 198.5), "L05": (198.6, 203.0),     # cut BEFORE "but stay to the end"
 "L06": (219.42, 226.2),
 "L07": (226.78, 230.3), "L08": (230.5, 236.58), "L09": (236.55, 241.9),
 "L10": (262.0, 268.4), "L11": (268.9, 271.45),  # L10 = the 2nd take ("That was" at 262.5: the loudness says so, not 257.6)
 "L12": (272.22, 282.3),
 "L13": (294.4, 304.8),                         # "He got a hat-trick" starts at 294.6 (silence from 285.9 to 294.5)
 "L14": (304.9, 307.0), "L15": (306.95, 312.5), "L16": (312.6, 317.95), "L17": (318.5, 322.37), "L18": (322.37, 325.95), "L19": (326.4, 329.9),
 "L20": (368.0, 373.42), "L21": (373.5, 378.5), "L22": (378.6, 385.2), "L23": (385.5, 391.25), "L24": (391.5, 394.85),
 "L26": (440.7, 446.8), "L27": (447.2, 451.0), "L28": (451.6, 457.6), "L29": (458.0, 462.8), "L30": (462.9, 466.8), "L31": (467.2, 470.95),   # v6: L26 ends 446.8 ("career" ran to 446.7; Harry 141 s: the word half cut)
 "L32": (490.5, 496.62), "L33": (497.0, 501.7), "L34": (502.8, 510.3), "L35": (511.3, 519.3),
 "L36": (544.35, 549.2), "L37": (550.1, 558.5),
 "L38": (559.2, 564.1),                         # facecam (the outro)
}
FACE = {"L38": "If"}          # v6: the L03 facecam is gone (Harry 16.4 s: "very low res"), a full-frame title instead           # facecam lines: from this word to the end of the line, his face (no pause trimmed inside)

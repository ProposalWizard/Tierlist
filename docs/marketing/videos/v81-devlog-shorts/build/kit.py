"""v81: writes the kit from lines.json and config.json, so the day number is right everywhere.

    python3 build/kit.py          kit/teleprompter.html, kit/prompter.json, kit/upload.md, and the tables in script.md
make.py runs this too, before every render.
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import voice

KIT = os.path.join(os.path.dirname(voice.HERE), "kit"); HERE = os.path.dirname(os.path.abspath(__file__))
DISCORD = "discord.gg/4kvXDZRBnh"

UPLOAD = {
    "s1": {
        "fb": ["You hit a long shot, it's a good one, and your own player is stood in the way of it.",
               "That was one in three long shots in the football game I'm making. He moves now.",
               "Should your own man ever be able to block your shot, or is that just football?"],
        "fb_tags": "#football #footballgames #gaming",
        "yt": "Day {D}: My Own Team-mates Were Blocking My Shots #Shorts",
        "yt_desc": ["One in three of my long shots were hitting my own player. Here's why he stood there and what I changed.", "What's the worst thing your team-mates do in a football game?"],
        "yt_tags": "#Shorts #gamedev #football",
        "pin": "Long shots are sorted. From a tight angle he's still in the way one time in 80. What should I fix next?",
        "tags": "football game devlog, making a football game, indie football game, football career game, day 1 of making a game, gamedev shorts, football game bugs, new star soccer, knowitball",
    },
    "s2": {
        "fb": ["24 goals, Golden Boot, and he's a centre-back.",
               "It happened in the football game I'm making. You could score 23 up front all season and lose it to the man marking you.",
               "Which real defender would get the most goals if you stuck him up front for a year?"],
        "fb_tags": "#football #premierleague #footballgames",
        "yt": "Day {D}: A Centre-back Won the Golden Boot #Shorts",
        "yt_desc": ["A defender finished top scorer in my football game. The squad builder had called him a striker, so he scored like one. He won it in 63 of 2,098 test seasons.", "Which defender would you put up front?"],
        "yt_tags": "#Shorts #gamedev #football",
        "pin": "Checked 19 seasons since and it's an attacker every time. Which defender are you sticking up front?",
        "tags": "football game devlog, golden boot, making a football game, football career game, football game bugs, indie football game, gamedev shorts, football manager, knowitball",
    },
    "s3": {
        "fb": ["You dive full stretch, you make the save, and there's no pitch to land on.",
               "We built a whole goalkeeper mode and forgot to draw the grass. The bug report said it looked like an ice rink.",
               "What feels better, a full-stretch save or a goal?"],
        "fb_tags": "#football #goalkeeper #footballgames",
        "yt": "Day {D}: We Forgot to Draw the Grass #Shorts",
        "yt_desc": ["We made a goalkeeper mode with no pitch in it. The grass was there the whole time, five centimetres from the camera.", "Would you play in goal if a game let you?"],
        "yt_tags": "#Shorts #gamedev #goalkeeper",
        "pin": "The grass is in. Would you go in goal, or are you always up front?",
        "tags": "football game devlog, goalkeeper game, making a football game, game dev bugs, indie football game, be a goalkeeper, gamedev shorts, football game, knowitball",
    },
}


def esc(s): return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def prompter():
    rows = []
    for n, s in enumerate(("s1", "s2", "s3"), 1):
        day = voice.day_of(s); c = f"SHORT {n} · DAY {day} · {voice.CFG['shorts'][s]['title']}"
        for l in voice.LINES[s]: rows.append({"k": f"{n}.{l['id'][1:]}", "c": c, "q": l["cue"], "t": l["say"].replace("|", " ").replace("{DAY}", voice.day_words(day))})
    words = sum(len(r["t"].split()) for r in rows); tpl = open(f"{HERE}/teleprompter.template.html", encoding="utf8").read()
    help_ = f"<b>Day N shorts · 3 shorts · {len(rows)} lines · about {words} words, voice only.</b> Yellow = what to do, never read out. Say each short in one go, a 1-second pause between lines. Fluffed one? Pause and say the whole line again. Space = start/stop · ↑↓ = speed · ←→ = line back/next."
    out = tpl.replace("__TITLE__", "Day N shorts").replace("__HELP__", help_).replace("__LINES__", json.dumps(rows, ensure_ascii=False).replace("</", "<\\/"))
    open(f"{KIT}/teleprompter.html", "w", encoding="utf8").write(out); open(f"{KIT}/prompter.json", "w", encoding="utf8").write("[\n" + ",\n".join(json.dumps(r, ensure_ascii=False, indent=0) for r in rows) + "\n]\n"); return len(rows), words


def upload():
    o = ["# v81 upload words: one file, two sets of words", "",
         "Same video file on both. Facebook does not know the series, so the caption opens on the football complaint and ends on an argument. YouTube gets the day in the title.",
         "The day number comes from `config.json`. Change it there and run `python3 build/kit.py`; do not type it in here.", "",
         "**YouTube, all three:** Related video = Episode 1, \"I'm Making My Own Football Game (I Can't Code)\" (v66). Leave it empty until episode 1 is up.",
         "**Never post a guide-voice version.** Only post the file that `take.py --make` made from Harry's own recording: its name is the last line it prints, and it is the highest number for that short.",
         "Covers: `.recordings/v81-devlog-shorts/covers/`, one per short. They carry the day number too: `python3 build/covers.py` makes them again after a change.", ""]
    for n, s in enumerate(("s1", "s2", "s3"), 1):
        u, d, c = UPLOAD[s], voice.day_of(s), voice.CFG["shorts"][s]; t = u["yt"].replace("{D}", str(d)); assert len(t) <= 100, t
        o += [f"## Short {n}: {c['title']} (Day {d}, planned {c['post']})", "", "**Facebook caption**", "```", *("\n\n".join(u["fb"]).split("\n")), "", u["fb_tags"], DISCORD, "```", "**YouTube title**", "```", t, "```", "**YouTube description**", "```", *("\n\n".join(u["yt_desc"]).split("\n")), "", "Play it free: knowitball.co.uk", f"Discord: {DISCORD}", "", u["yt_tags"], "```", "**Pinned comment (both)**", "```", u["pin"], DISCORD, "```", "**YouTube tags**", "```", u["tags"], "```", ""]
    open(f"{KIT}/upload.md", "w", encoding="utf8").write("\n".join(o))


def fill(md, key, body):
    a, b = f"<!-- {key} -->", f"<!-- /{key} -->"; i, j = md.index(a) + len(a), md.index(b); return md[:i] + "\n" + body + "\n" + md[j:]


def timed(s):
    """the timeline the last render of this short used (make.py writes it)"""
    p = f"{HERE}/times.json"; d = json.load(open(p)) if os.path.exists(p) else {}; return d.get(s)


def script():
    """the tables in script.md: words, pictures and sources from lines.json, times from the last render"""
    p = os.path.join(os.path.dirname(KIT), "script.md"); md = open(p, encoding="utf8").read(); snd = ["| Short | Time | Sound | What it belongs to |", "|---|---|---|---|"]
    for n, s in enumerate(("s1", "s2", "s3"), 1):
        T = timed(s); day = voice.day_of(s); o = [f"Day {day}. {T['total']:.1f} s with the {'guide voice' if T['voice'] == 'guide' else 'recorded voice'}." if T else f"Day {day}. Not rendered yet.", "", "| Time | Voice | On screen | Real? | Source |", "|---|---|---|---|---|"]
        for l in voice.LINES[s]:
            t = f"{T['on'][l['id']]:.1f}" if T else ""; say = l["say"].replace("|", " ").replace("{DAY}", voice.day_words(day)); o.append(f"| {t} | {say} | {l['pic']} | {l['real']} | {l['src']} |")
        md = fill(md, f"table {s}", "\n".join(o))
        for name, t, why in sorted((T or {}).get("sounds", []), key=lambda e: e[1]): snd.append(f"| {n} | {t:.2f} | `{name}` | {why} |")
        for a, b in (T or {}).get("crowd", []): snd.append(f"| {n} | {a:.1f} to {b:.1f} | `match-crowd`, very low | the real match picture is up |")
    md = fill(md, "sounds", "\n".join(snd)); cp = []
    for n, s in enumerate(("s1", "s2", "s3"), 1): u = UPLOAD[s]; cp += [f"**Short {n}, caption:** {' '.join(u['fb'])} {DISCORD}", "", f"**Short {n}, pinned comment:** {u['pin']} {DISCORD}", ""]
    open(p, "w", encoding="utf8").write(fill(md, "captions", "\n".join(cp).rstrip()))


def write(): os.makedirs(KIT, exist_ok=True); r = prompter(); upload(); script(); return r


if __name__ == "__main__": print("%d lines, %d words" % write())
